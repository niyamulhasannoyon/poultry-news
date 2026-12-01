import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthSecretKey } from "@/lib/auth";
import {
  classifyReferrer,
  extractArticleNewsNumberFromPath,
  extractArticleSlugFromPath,
  extractGeoFromHeaders,
  isBotUserAgent,
  maskIpAddress,
  parseUserAgent,
} from "@/lib/analytics";
import { verifySameOrigin } from "@/lib/csrf";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import { trackEngagementSchema, trackVisitSchema } from "@/lib/validations";

const RATE_LIMIT_WINDOW_SECONDS = 5 * 60;
const MAX_EVENTS_PER_IP = 240;

function computeIpHash(ip: string): string | null {
  if (!ip || ip === "unknown") return null;
  return crypto
    .createHmac("sha256", getAuthSecretKey())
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

    // Handle engagement heartbeat / exit beacon updates
    if (
      rawBody &&
      typeof rawBody === "object" &&
      (rawBody as Record<string, unknown>).type === "engagement"
    ) {
      const parsedEng = trackEngagementSchema.safeParse(rawBody);
      if (!parsedEng.success) {
        return NextResponse.json({ ok: false, tracked: false }, { status: 400 });
      }
      const { visitId, visitorId, sessionId, durationSeconds, maxScrollPct } = parsedEng.data;
      await prisma.$executeRaw(
        Prisma.sql`
          UPDATE page_visits
          SET
            duration_seconds = GREATEST(duration_seconds, ${durationSeconds}),
            max_scroll_pct = GREATEST(max_scroll_pct, ${maxScrollPct})
          WHERE id = ${visitId}
            AND visitor_id = ${visitorId}
            AND session_id = ${sessionId}
        `
      );
      return NextResponse.json({ ok: true, updated: true });
    }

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
      hasGclid: data.hasGclid,
    });

    let articleSlug = extractArticleSlugFromPath(data.path);
    const newsNumber = extractArticleNewsNumberFromPath(data.path);
    if (newsNumber !== null) {
      const matched = await prisma.article
        .findUnique({
          where: { newsNumber },
          select: { slug: true },
        })
        .catch(() => null);
      if (matched?.slug) {
        articleSlug = matched.slug;
      }
    }

    const created = await prisma.pageVisit.create({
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
      select: { id: true },
    });

    return NextResponse.json(
      { ok: true, tracked: true, visitId: created.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Track visit error:", error);
    return NextResponse.json({ ok: false, tracked: false }, { status: 500 });
  }
}
