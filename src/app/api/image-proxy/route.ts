import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import { isPrivateIp } from "@/lib/ssrf";

const MAX_PROXY_BYTES = 8 * 1024 * 1024; // 8 MB
const PROXY_WINDOW_SECONDS = 5 * 60; // 5 minutes
const MAX_PROXY_REQUESTS_PER_WINDOW = 60;

const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }
  // WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return true;
  }
  // GIF87a / GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return true;
  }
  // AVIF (ISO BMFF ftyp box)
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return true;
    }
  }

  return false;
}

async function readStreamWithLimit(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
  controller: AbortController
): Promise<Buffer | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      controller.abort();
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks, total);
}

export async function GET(request: NextRequest) {
  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = await recordRateLimitAttempt(
    `image-proxy:${session.sub}:${getClientIp(request)}`,
    MAX_PROXY_REQUESTS_PER_WINDOW,
    PROXY_WINDOW_SECONDS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many proxy requests" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const rawUrl = request.nextUrl.searchParams.get("url")?.trim();
  if (!rawUrl || rawUrl.length > 2048) {
    return NextResponse.json({ error: "Invalid or missing url" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  if (target.protocol !== "https:" && target.protocol !== "http:") {
    return NextResponse.json({ error: "Unsupported protocol" }, { status: 400 });
  }

  const rawHostname = target.hostname.toLowerCase();
  const hostname = rawHostname.replace(/^\[|\]$/g, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return NextResponse.json({ error: "Forbidden host" }, { status: 403 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    if (net.isIP(hostname)) {
      if (isPrivateIp(hostname)) {
        return NextResponse.json({ error: "Forbidden IP" }, { status: 403 });
      }
    } else {
      const resolved = await dns.lookup(hostname, { all: true });
      if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
        return NextResponse.json({ error: "Forbidden host" }, { status: 403 });
      }
    }

    const upstream = await fetch(target.toString(), {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
      },
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      return NextResponse.json(
        { error: "Upstream redirects are not permitted" },
        { status: 400 }
      );
    }

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Upstream image error" }, { status: 502 });
    }

    const contentType = (upstream.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
      return NextResponse.json({ error: "Unsupported image format" }, { status: 415 });
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_PROXY_BYTES) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const buffer = await readStreamWithLimit(
      upstream.body,
      MAX_PROXY_BYTES,
      controller
    );
    if (!buffer) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    if (!hasValidImageMagicBytes(buffer)) {
      return NextResponse.json({ error: "Invalid image payload" }, { status: 415 });
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Upstream request timed out" }, { status: 504 });
    }
    return NextResponse.json({ error: "Failed to fetch external image" }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
