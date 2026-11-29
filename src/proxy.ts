import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Handle authenticated draft previews at /news/[slug]?preview=true without opting /news/[slug] out of ISR
  if (pathname.startsWith("/news/") && searchParams.get("preview") === "true") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifyAdminToken(token);
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}?preview=true`);
      return NextResponse.redirect(loginUrl);
    }
    const slug = pathname.slice("/news/".length);
    if (slug && !slug.includes("/")) {
      return NextResponse.rewrite(new URL(`/admin/preview/${slug}`, request.url));
    }
    return NextResponse.next();
  }

  // Allow login page and auth API routes without session
  if (pathname === "/admin/login" || pathname.startsWith("/api/auth/")) {
    if (pathname === "/admin/login") {
      const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      const session = await verifyAdminToken(token);
      if (session) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    }
    return NextResponse.next();
  }

  // Protect all /admin routes
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifyAdminToken(token);
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    {
      source: "/news/:path*",
      has: [{ type: "query", key: "preview", value: "true" }],
    },
  ],
};
