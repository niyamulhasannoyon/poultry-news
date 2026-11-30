import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  classifyReferrer,
  extractArticleSlugFromPath,
  extractGeoFromHeaders,
  isBotUserAgent,
  maskIpAddress,
  parseUserAgent,
} from "@/lib/analytics";
import { verifySameOrigin } from "@/lib/csrf";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import { trackVisitSchema } from "@/lib/validations";

const RATE_LIMIT_WINDOW_SECONDS = 5 * 60;
const MAX_EVENTS_PER_IP = 150;

function computeIpHash(ip: string): string | null {
  if (!ip || ip === "unknown") return null;
  const salt =
    process.env.AUTH_SECRET?.trim() || "akhi-poultry-analytics-salt-2026";
  return crypto
    .createHmac("sha256", salt)
    .update(ip)
    .digest("hex")
    .slice(0, 16);
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ua = request.headers.get("user-agent") || "";
  if (isBotUserAgent(ua)) {
    return NextResponse.json({ ok: true, tracked: false });
  }

  const ip = getClientIp(request);
  const rate = await recordRateLimitAttempt(
    `analytics:ip:${ip}`,
    MAX_EVENTS_PER_IP,
    RATE_LIMIT_WINDOW_SECONDS
  );
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, tracked: false }, { status: 429 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = trackVisitSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, tracked: false }, { status: 400 });
    }

    const data = parsed.data;
    if (data.path.startsWith("/admin") || data.path.startsWith("/api")) {
      return NextResponse.json({ ok: true, tracked: false });
    }

    const { deviceType, browser, os } = parseUserAgent(ua);
    const { country, region, city } = extractGeoFromHeaders(request.headers);
    const currentHost =
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host");

    const { referrerSource, cleanReferrerUrl } = classifyReferrer({
      referrerUrl: data.referrerUrl,
      currentHost,
      utmSource: data.utmSource,
      hasFbclid: data.hasFbclid,
    });

    const articleSlug = extractArticleSlugFromPath(data.path);

    await prisma.pageVisit.create({
      data: {
        visitorId: data.visitorId,
        sessionId: data.sessionId,
        path: data.path,
        pageTitle: data.pageTitle,
        articleSlug,
        referrerUrl: cleanReferrerUrl,
        referrerSource,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        deviceType,
        browser,
        os,
        country,
        region,
        city,
        maskedIp: maskIpAddress(ip),
        ipHash: computeIpHash(ip),
        screenSize: data.screenSize,
        viewportSize: data.viewportSize,
        language: data.language,
        timezone: data.timezone,
      },
    });

    return NextResponse.json({ ok: true, tracked: true }, { status: 201 });
  } catch (error) {
    console.error("Track visit error:", error);
    return NextResponse.json({ ok: false, tracked: false }, { status: 500 });
  }
}
