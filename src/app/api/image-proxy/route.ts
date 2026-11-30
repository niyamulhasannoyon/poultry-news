import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import {
  ExternalImageError,
  fetchExternalImage,
} from "@/lib/external-image";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";

const PROXY_WINDOW_SECONDS = 5 * 60; // 5 minutes
const MAX_PROXY_REQUESTS_PER_WINDOW = 60;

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

  try {
    const result = await fetchExternalImage(rawUrl);
    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof ExternalImageError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to fetch external image" }, { status: 502 });
  }
}
