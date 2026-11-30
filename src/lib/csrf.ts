import { NextResponse, type NextRequest } from "next/server";
import { getSiteUrl } from "@/lib/site";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Verify that mutating browser requests originate from the same host.
 * Returns a 403 NextResponse if a cross-origin mismatch is detected, or null when safe.
 */
export function verifySameOrigin(request: NextRequest): NextResponse | null {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return null;
  }

  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  const allowedHosts = new Set<string>();
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const hostHeader = request.headers.get("host")?.trim().toLowerCase();
  if (forwardedHost) allowedHosts.add(forwardedHost);
  if (hostHeader) allowedHosts.add(hostHeader);

  try {
    allowedHosts.add(new URL(getSiteUrl()).host.toLowerCase());
  } catch {
    // ignore malformed env URL
  }

  const origin = request.headers.get("origin")?.trim();
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (!allowedHosts.has(originHost)) {
        return NextResponse.json(
          { error: "Invalid request origin." },
          { status: 403 }
        );
      }
      return null;
    } catch {
      return NextResponse.json(
        { error: "Malformed Origin header." },
        { status: 403 }
      );
    }
  }

  const referer = request.headers.get("referer")?.trim();
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      if (!allowedHosts.has(refererHost)) {
        return NextResponse.json(
          { error: "Invalid request referer." },
          { status: 403 }
        );
      }
      return null;
    } catch {
      return NextResponse.json(
        { error: "Malformed Referer header." },
        { status: 403 }
      );
    }
  }

  return null;
}
