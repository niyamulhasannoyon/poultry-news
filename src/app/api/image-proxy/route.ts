import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import {
  extractMetaImageUrlFromHtml,
  normalizeExternalImageUrl,
} from "@/lib/image-url";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import { isPrivateIp } from "@/lib/ssrf";

const MAX_PROXY_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_HTML_BYTES = 512 * 1024; // 512 KB for og:image extraction
const MAX_REDIRECTS = 4;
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

function detectImageMimeFromMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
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
    return "image/png";
  }
  // WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  // GIF87a / GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return "image/gif";
  }
  // AVIF (ISO BMFF ftyp box)
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }

  return null;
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

class SsrfBlockError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function assertSafeExternalUrl(target: URL): Promise<void> {
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    throw new SsrfBlockError("Unsupported protocol", 400);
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
    throw new SsrfBlockError("Forbidden host", 403);
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new SsrfBlockError("Forbidden IP", 403);
    }
    return;
  }

  const resolved = await dns.lookup(hostname, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
    throw new SsrfBlockError("Forbidden host", 403);
  }
}

async function fetchWithSafeRedirects(
  startUrl: URL,
  controller: AbortController
): Promise<{ response: Response; finalUrl: URL }> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertSafeExternalUrl(currentUrl);

    const response = await fetch(currentUrl.toString(), {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AkhiPoultryNews/1.0; +https://akhipoultrynews.vercel.app)",
        Accept:
          "image/avif,image/webp,image/png,image/jpeg,text/html;q=0.9,*/*;q=0.8",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location")?.trim();
      await response.body?.cancel().catch(() => {});
      if (!location) {
        throw new SsrfBlockError("Invalid redirect response", 502);
      }
      if (hop === MAX_REDIRECTS) {
        throw new SsrfBlockError("Too many redirects", 400);
      }
      try {
        currentUrl = new URL(location, currentUrl);
      } catch {
        throw new SsrfBlockError("Malformed redirect URL", 400);
      }
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new SsrfBlockError("Too many redirects", 400);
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

  const normalizedUrl = normalizeExternalImageUrl(rawUrl);
  let target: URL;
  try {
    target = new URL(normalizedUrl);
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const initialFetch = await fetchWithSafeRedirects(target, controller);
    let upstream = initialFetch.response;
    const finalUrl = initialFetch.finalUrl;

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Upstream image error" }, { status: 502 });
    }

    let contentType = (upstream.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();

    // If the pasted URL was a webpage (e.g. Unsplash, Pixabay, or news article),
    // extract its og:image / twitter:image meta tag and fetch that image.
    if (contentType === "text/html" || contentType === "application/xhtml+xml") {
      const htmlBuffer = await readStreamWithLimit(
        upstream.body,
        MAX_HTML_BYTES,
        controller
      );
      if (!htmlBuffer) {
        return NextResponse.json({ error: "Unsupported image format" }, { status: 415 });
      }
      const html = htmlBuffer.toString("utf8");
      const metaImageUrl = extractMetaImageUrlFromHtml(html, finalUrl.toString());
      if (!metaImageUrl) {
        return NextResponse.json(
          { error: "No preview image found at the provided webpage URL" },
          { status: 415 }
        );
      }

      const normalizedMetaUrl = normalizeExternalImageUrl(metaImageUrl);
      let metaTarget: URL;
      try {
        metaTarget = new URL(normalizedMetaUrl);
      } catch {
        return NextResponse.json({ error: "Invalid extracted image URL" }, { status: 400 });
      }

      const nextFetch = await fetchWithSafeRedirects(metaTarget, controller);
      upstream = nextFetch.response;
      if (!upstream.ok || !upstream.body) {
        return NextResponse.json({ error: "Upstream image error" }, { status: 502 });
      }
      contentType = (upstream.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
    }

    const isGenericBinary =
      contentType === "" ||
      contentType === "application/octet-stream" ||
      contentType === "binary/octet-stream";

    if (!ALLOWED_CONTENT_TYPES.has(contentType) && !isGenericBinary) {
      await upstream.body.cancel().catch(() => {});
      return NextResponse.json({ error: "Unsupported image format" }, { status: 415 });
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_PROXY_BYTES) {
      await upstream.body.cancel().catch(() => {});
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

    const detectedMime = detectImageMimeFromMagicBytes(buffer);
    if (!detectedMime) {
      return NextResponse.json({ error: "Invalid image payload" }, { status: 415 });
    }

    const responseContentType = ALLOWED_CONTENT_TYPES.has(contentType)
      ? contentType
      : detectedMime;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": responseContentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof SsrfBlockError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Upstream request timed out" }, { status: 504 });
    }
    return NextResponse.json({ error: "Failed to fetch external image" }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
