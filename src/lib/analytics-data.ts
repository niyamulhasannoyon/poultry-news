import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getHumanPathLabel } from "@/lib/analytics";
import { toBengaliNumber } from "@/lib/bengali";

export type AnalyticsRange = "today" | "7d" | "30d" | "all";

export interface AnalyticsQueryOptions {
  range?: AnalyticsRange;
  device?: string;
  source?: string;
  query?: string;
  page?: number;
  pageSize?: number;
}

export interface BreakdownItem {
  label: string;
  key?: string;
  count: number;
  pct: number;
}

export interface DailySeriesPoint {
  date: string;
  labelBn: string;
  views: number;
  uniqueVisitors: number;
}

export interface HourlyPoint {
  hour: number;
  labelBn: string;
  views: number;
}

export interface TopArticleStat {
  slug: string;
  title: string;
  category: string | null;
  views: number;
  uniqueVisitors: number;
  published: boolean;
  exists: boolean;
}

export interface TopPageStat {
  path: string;
  label: string;
  views: number;
  uniqueVisitors: number;
}

export interface SerializedPageVisit {
  id: string;
  visitorId: string;
  sessionId: string;
  path: string;
  resolvedLabel: string;
  pageTitle: string | null;
  articleSlug: string | null;
  referrerUrl: string | null;
  referrerSource: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  deviceType: string;
  browser: string;
  os: string;
  country: string | null;
  region: string | null;
  city: string | null;
  maskedIp: string | null;
  screenSize: string | null;
  viewportSize: string | null;
  language: string | null;
  timezone: string | null;
  visitedAt: string;
}

export interface VisitorJourneyResult {
  visitorId: string;
  totalViews: number;
  totalSessions: number;
  firstSeen: string;
  lastSeen: string;
  devices: string[];
  locations: string[];
  sources: string[];
  visits: SerializedPageVisit[];
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const BENGALI_SHORT_MONTHS = [
  "জানু",
  "ফেব্রু",
  "মার্চ",
  "এপ্রি",
  "মে",
  "জুন",
  "জুলা",
  "আগ",
  "সেপ্টে",
  "অক্টো",
  "নভে",
  "ডিসে",
] as const;

export function parseAnalyticsRange(raw?: string | null): AnalyticsRange {
  if (raw === "today" || raw === "7d" || raw === "30d" || raw === "all") {
    return raw;
  }
  return "7d";
}

export function getDhakaStartOfTodayUtc(now = new Date()): Date {
  const dhakaNow = new Date(now.getTime() + DHAKA_OFFSET_MS);
  const startDhakaUtcMs = Date.UTC(
    dhakaNow.getUTCFullYear(),
    dhakaNow.getUTCMonth(),
    dhakaNow.getUTCDate()
  );
  return new Date(startDhakaUtcMs - DHAKA_OFFSET_MS);
}

export function getRangeStartDate(range: AnalyticsRange, now = new Date()): Date | null {
  const todayStart = getDhakaStartOfTodayUtc(now);
  switch (range) {
    case "today":
      return todayStart;
    case "7d":
      return new Date(todayStart.getTime() - 6 * DAY_MS);
    case "30d":
      return new Date(todayStart.getTime() - 29 * DAY_MS);
    case "all":
      return null;
  }
}

function formatDhakaDateKey(date: Date): string {
  const dhaka = new Date(date.getTime() + DHAKA_OFFSET_MS);
  const y = dhaka.getUTCFullYear();
  const m = String(dhaka.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dhaka.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDhakaDateBn(isoDate: string): string {
  const [, monthStr, dayStr] = isoDate.split("-");
  const monthIdx = Number(monthStr) - 1;
  const dayNum = Number(dayStr);
  const monthLabel = BENGALI_SHORT_MONTHS[monthIdx] ?? monthStr;
  return `${toBengaliNumber(dayNum)} ${monthLabel}`;
}

function formatHourBn(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? "AM" : "PM";
  return `${toBengaliNumber(h12)} ${period}`;
}

function toPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 1000) / 10;
}

const DEVICE_LABELS_BN: Record<string, string> = {
  mobile: "মোবাইল",
  desktop: "ডেস্কটপ",
  tablet: "ট্যাবলেট",
};

async function buildArticleTitleMap(slugs: string[]): Promise<Record<string, string>> {
  const uniqueSlugs = Array.from(new Set(slugs.filter(Boolean)));
  if (uniqueSlugs.length === 0) return {};

  const articles = await prisma.article.findMany({
    where: { slug: { in: uniqueSlugs } },
    select: { slug: true, title: true },
  });

  const map: Record<string, string> = {};
  for (const a of articles) {
    map[a.slug] = a.title;
  }
  return map;
}

export async function getVisitorAnalyticsDashboard(options: AnalyticsQueryOptions = {}) {
  const now = new Date();
  const range = parseAnalyticsRange(options.range);
  const since = getRangeStartDate(range, now);
  const todayStart = getDhakaStartOfTodayUtc(now);
  const activeCutoff = new Date(now.getTime() - 15 * 60 * 1000);

  const deviceFilter =
    options.device && options.device !== "all" ? options.device.trim().toLowerCase() : undefined;
  const sourceFilter =
    options.source && options.source !== "all" ? options.source.trim() : undefined;
  const query = options.query?.trim() || "";

  const requestedPage =
    typeof options.page === "number" && Number.isFinite(options.page) && options.page > 0
      ? Math.floor(options.page)
      : 1;
  const pageSize =
    typeof options.pageSize === "number" &&
    Number.isFinite(options.pageSize) &&
    options.pageSize > 0
      ? Math.min(Math.floor(options.pageSize), 100)
      : 25;

  const rangeWhere: Prisma.PageVisitWhereInput = since
    ? { visitedAt: { gte: since } }
    : {};

  const tableWhere: Prisma.PageVisitWhereInput = {
    ...rangeWhere,
    ...(deviceFilter ? { deviceType: deviceFilter } : {}),
    ...(sourceFilter ? { referrerSource: sourceFilter } : {}),
    ...(query
      ? {
          OR: [
            { path: { contains: query, mode: "insensitive" } },
            { pageTitle: { contains: query, mode: "insensitive" } },
            { visitorId: { contains: query, mode: "insensitive" } },
            { city: { contains: query, mode: "insensitive" } },
            { country: { contains: query, mode: "insensitive" } },
            { browser: { contains: query, mode: "insensitive" } },
            { os: { contains: query, mode: "insensitive" } },
            { maskedIp: { contains: query, mode: "insensitive" } },
            { referrerSource: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const sinceFilterSql = since
    ? Prisma.sql`WHERE visited_at >= ${since}`
    : Prisma.empty;

  const sinceCondSql = since
    ? Prisma.sql`visited_at >= ${since}`
    : Prisma.sql`TRUE`;

  const outerCutoff = since
    ? new Date(
        Math.min(since.getTime(), todayStart.getTime(), activeCutoff.getTime())
      )
    : null;
  const outerSinceSql = outerCutoff
    ? Prisma.sql`WHERE visited_at >= ${outerCutoff}`
    : Prisma.empty;

  const trendSince =
    since ?? new Date(todayStart.getTime() - 29 * DAY_MS);

  const [
    kpiRows,
    breakdownRows,
    dailyRawRows,
    hourlyRawRows,
    topArticleRawRows,
    topPageRawRows,
    tableTotalCount,
  ] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        total_views: number;
        today_views: number;
        unique_visitors: number;
        total_sessions: number;
        today_unique: number;
        active_now: number;
        mobile_count: number;
      }>
    >(
      Prisma.sql`
        SELECT
          COUNT(*) FILTER (WHERE ${sinceCondSql})::int AS total_views,
          COUNT(*) FILTER (WHERE visited_at >= ${todayStart})::int AS today_views,
          COUNT(DISTINCT visitor_id) FILTER (WHERE ${sinceCondSql})::int AS unique_visitors,
          COUNT(DISTINCT session_id) FILTER (WHERE ${sinceCondSql})::int AS total_sessions,
          COUNT(DISTINCT visitor_id) FILTER (WHERE visited_at >= ${todayStart})::int AS today_unique,
          COUNT(DISTINCT visitor_id) FILTER (WHERE visited_at >= ${activeCutoff})::int AS active_now,
          COUNT(*) FILTER (WHERE ${sinceCondSql} AND device_type = 'mobile')::int AS mobile_count
        FROM page_visits
        ${outerSinceSql}
      `
    ),
    prisma.$queryRaw<
      Array<{
        kind: "device" | "browser" | "os" | "source" | "location";
        device_type: string | null;
        browser: string | null;
        os: string | null;
        referrer_source: string | null;
        country: string | null;
        city: string | null;
        cnt: number;
      }>
    >(
      Prisma.sql`
        SELECT
          CASE
            WHEN GROUPING(device_type) = 0 THEN 'device'
            WHEN GROUPING(browser) = 0 THEN 'browser'
            WHEN GROUPING(os) = 0 THEN 'os'
            WHEN GROUPING(referrer_source) = 0 THEN 'source'
            ELSE 'location'
          END AS kind,
          device_type,
          browser,
          os,
          referrer_source,
          country,
          city,
          COUNT(*)::int AS cnt
        FROM page_visits
        ${sinceFilterSql}
        GROUP BY GROUPING SETS (
          (device_type),
          (browser),
          (os),
          (referrer_source),
          (country, city)
        )
        ORDER BY cnt DESC
      `
    ),
    prisma.$queryRaw<
      Array<{ day_key: string; views: number; unique_visitors: number }>
    >(
      Prisma.sql`
        SELECT
          TO_CHAR(visited_at AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD') AS day_key,
          COUNT(*)::int AS views,
          COUNT(DISTINCT visitor_id)::int AS unique_visitors
        FROM page_visits
        WHERE visited_at >= ${trendSince}
        GROUP BY day_key
        ORDER BY day_key ASC
      `
    ),
    prisma.$queryRaw<Array<{ hour_num: number; views: number }>>(
      Prisma.sql`
        SELECT
          EXTRACT(HOUR FROM visited_at AT TIME ZONE 'Asia/Dhaka')::int AS hour_num,
          COUNT(*)::int AS views
        FROM page_visits
        ${sinceFilterSql}
        GROUP BY hour_num
        ORDER BY hour_num ASC
      `
    ),
    prisma.$queryRaw<
      Array<{
        article_slug: string;
        views: number;
        unique_visitors: number;
        article_title: string | null;
        article_category: string | null;
        article_published: boolean;
        article_exists: boolean;
      }>
    >(
      Prisma.sql`
        SELECT
          pv.article_slug,
          COUNT(*)::int AS views,
          COUNT(DISTINCT pv.visitor_id)::int AS unique_visitors,
          a.title AS article_title,
          a.category::text AS article_category,
          COALESCE(a.published, false) AS article_published,
          (a.id IS NOT NULL) AS article_exists
        FROM page_visits pv
        LEFT JOIN articles a ON a.slug = pv.article_slug
        WHERE pv.article_slug IS NOT NULL
          AND pv.article_slug <> ''
          AND pv.article_slug !~* '\.(php|env|txt|xml|json|js|css|map|ico|png|jpe?g|webp|gif|svg)$'
          AND POSITION('..' IN pv.article_slug) = 0
          ${since ? Prisma.sql`AND pv.visited_at >= ${since}` : Prisma.empty}
        GROUP BY pv.article_slug, a.id, a.title, a.category, a.published
        ORDER BY views DESC
        LIMIT 8
      `
    ),
    prisma.$queryRaw<
      Array<{ path: string; views: number; unique_visitors: number }>
    >(
      Prisma.sql`
        SELECT
          path,
          COUNT(*)::int AS views,
          COUNT(DISTINCT visitor_id)::int AS unique_visitors
        FROM page_visits
        ${sinceFilterSql}
        GROUP BY path
        ORDER BY views DESC
        LIMIT 8
      `
    ),
    prisma.pageVisit.count({ where: tableWhere }),
  ]);

  const totalPages = Math.max(1, Math.ceil(tableTotalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  const recentRows = await prisma.pageVisit.findMany({
    where: tableWhere,
    orderBy: [{ visitedAt: "desc" }],
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  // Collect article slugs referenced in topPages and recentRows (topArticles already joined!)
  const pageAndRecentSlugs = [
    ...topPageRawRows
      .filter((p) => p.path.startsWith("/news/"))
      .map((p) => p.path.slice("/news/".length).split("/")[0] || ""),
    ...recentRows.map((r) => r.articleSlug || ""),
  ];

  const articleTitleMap = await buildArticleTitleMap(pageAndRecentSlugs);
  for (const row of topArticleRawRows) {
    if (row.article_title) {
      articleTitleMap[row.article_slug] = row.article_title;
    }
  }

  const kpi = kpiRows[0];
  const totalViews = kpi?.total_views ?? 0;
  const todayViews = kpi?.today_views ?? 0;
  const uniqueVisitors = kpi?.unique_visitors ?? 0;
  const totalSessions = kpi?.total_sessions ?? 0;
  const todayUnique = kpi?.today_unique ?? 0;
  const activeNow = kpi?.active_now ?? 0;
  const mobileCount = kpi?.mobile_count ?? 0;

  const deviceGroups = breakdownRows.filter((r) => r.kind === "device" && r.device_type !== null);
  const browserGroups = breakdownRows.filter((r) => r.kind === "browser" && r.browser !== null).slice(0, 7);
  const osGroups = breakdownRows.filter((r) => r.kind === "os" && r.os !== null).slice(0, 7);
  const sourceGroups = breakdownRows.filter((r) => r.kind === "source" && r.referrer_source !== null).slice(0, 8);
  const locationRows = breakdownRows.filter((r) => r.kind === "location").slice(0, 8);

  // Build continuous daily series
  const dailyMap = new Map(dailyRawRows.map((r) => [r.day_key, r]));
  const totalDays = range === "today" ? 1 : range === "7d" ? 7 : 30;
  const dailySeries: DailySeriesPoint[] = [];
  const startDayMs = todayStart.getTime() - (totalDays - 1) * DAY_MS;
  for (let i = 0; i < totalDays; i++) {
    const dayDate = new Date(startDayMs + i * DAY_MS);
    const key = formatDhakaDateKey(dayDate);
    const hit = dailyMap.get(key);
    dailySeries.push({
      date: key,
      labelBn: formatShortDhakaDateBn(key),
      views: hit?.views ?? 0,
      uniqueVisitors: hit?.unique_visitors ?? 0,
    });
  }

  // Build full 24-hour distribution
  const hourlyMap = new Map(hourlyRawRows.map((r) => [r.hour_num, r.views]));
  const hourlyDistribution: HourlyPoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    labelBn: formatHourBn(hour),
    views: hourlyMap.get(hour) ?? 0,
  }));

  const devices: BreakdownItem[] = deviceGroups.map((g) => {
    const key = g.device_type ?? "desktop";
    return {
      key,
      label: DEVICE_LABELS_BN[key] ?? key,
      count: g.cnt,
      pct: toPercent(g.cnt, totalViews),
    };
  });

  const browsers: BreakdownItem[] = browserGroups.map((g) => ({
    label: g.browser ?? "Unknown",
    count: g.cnt,
    pct: toPercent(g.cnt, totalViews),
  }));

  const operatingSystems: BreakdownItem[] = osGroups.map((g) => ({
    label: g.os ?? "Unknown",
    count: g.cnt,
    pct: toPercent(g.cnt, totalViews),
  }));

  const sources: BreakdownItem[] = sourceGroups.map((g) => ({
    label: g.referrer_source ?? "Direct",
    count: g.cnt,
    pct: toPercent(g.cnt, totalViews),
  }));

  const locations: BreakdownItem[] = locationRows.map((r) => {
    const label = r.city && r.country
      ? `${r.city}, ${r.country}`
      : r.country
        ? r.country
        : "লোকাল / অজানা";
    return {
      label,
      count: r.cnt,
      pct: toPercent(r.cnt, totalViews),
    };
  });

  const topArticles: TopArticleStat[] = topArticleRawRows.map((r) => ({
    slug: r.article_slug,
    title: r.article_title ?? r.article_slug,
    category: r.article_category ?? null,
    views: r.views,
    uniqueVisitors: r.unique_visitors,
    published: Boolean(r.article_published),
    exists: Boolean(r.article_exists),
  }));

  const topPages: TopPageStat[] = topPageRawRows.map((r) => ({
    path: r.path,
    label: getHumanPathLabel(r.path, articleTitleMap),
    views: r.views,
    uniqueVisitors: r.unique_visitors,
  }));

  const items: SerializedPageVisit[] = recentRows.map((row) => ({
    id: row.id,
    visitorId: row.visitorId,
    sessionId: row.sessionId,
    path: row.path,
    resolvedLabel: getHumanPathLabel(row.path, articleTitleMap),
    pageTitle: row.pageTitle,
    articleSlug: row.articleSlug,
    referrerUrl: row.referrerUrl,
    referrerSource: row.referrerSource,
    utmSource: row.utmSource,
    utmMedium: row.utmMedium,
    utmCampaign: row.utmCampaign,
    deviceType: row.deviceType,
    browser: row.browser,
    os: row.os,
    country: row.country,
    region: row.region,
    city: row.city,
    maskedIp: row.maskedIp,
    screenSize: row.screenSize,
    viewportSize: row.viewportSize,
    language: row.language,
    timezone: row.timezone,
    visitedAt: row.visitedAt.toISOString(),
  }));

  return {
    range,
    generatedAt: now.toISOString(),
    summary: {
      totalViews,
      uniqueVisitors,
      totalSessions,
      activeNow,
      todayViews,
      todayUnique,
      avgPagesPerSession:
        totalSessions > 0 ? Math.round((totalViews / totalSessions) * 10) / 10 : 0,
      mobileSharePct: toPercent(mobileCount, totalViews),
    },
    dailySeries,
    hourlyDistribution,
    breakdowns: {
      devices,
      browsers,
      operatingSystems,
      sources,
      locations,
    },
    topArticles,
    topPages,
    recentVisits: {
      items,
      total: tableTotalCount,
      page: currentPage,
      pageSize,
      totalPages,
    },
  };
}

export async function getVisitorJourney(visitorId: string): Promise<VisitorJourneyResult | null> {
  const cleanId = visitorId.trim();
  if (!cleanId) return null;

  const visits = await prisma.pageVisit.findMany({
    where: { visitorId: cleanId },
    orderBy: [{ visitedAt: "desc" }],
    take: 50,
  });

  if (visits.length === 0) return null;

  const [totalViews, aggRows, titleMap] = await Promise.all([
    prisma.pageVisit.count({ where: { visitorId: cleanId } }),
    prisma.$queryRaw<
      Array<{ total_sessions: number; first_seen: Date; last_seen: Date }>
    >(
      Prisma.sql`
        SELECT
          COUNT(DISTINCT session_id)::int AS total_sessions,
          MIN(visited_at) AS first_seen,
          MAX(visited_at) AS last_seen
        FROM page_visits
        WHERE visitor_id = ${cleanId}
      `
    ),
    buildArticleTitleMap(visits.map((v) => v.articleSlug || "")),
  ]);

  const devices = Array.from(
    new Set(visits.map((v) => `${v.deviceType} • ${v.os} • ${v.browser}`))
  );
  const locations = Array.from(
    new Set(
      visits
        .map((v) =>
          v.city && v.country
            ? `${v.city}, ${v.country}`
            : v.country || v.maskedIp || "লোকাল / অজানা"
        )
        .filter(Boolean)
    )
  );
  const sources = Array.from(new Set(visits.map((v) => v.referrerSource)));

  const serializedVisits: SerializedPageVisit[] = visits.map((row) => ({
    id: row.id,
    visitorId: row.visitorId,
    sessionId: row.sessionId,
    path: row.path,
    resolvedLabel: getHumanPathLabel(row.path, titleMap),
    pageTitle: row.pageTitle,
    articleSlug: row.articleSlug,
    referrerUrl: row.referrerUrl,
    referrerSource: row.referrerSource,
    utmSource: row.utmSource,
    utmMedium: row.utmMedium,
    utmCampaign: row.utmCampaign,
    deviceType: row.deviceType,
    browser: row.browser,
    os: row.os,
    country: row.country,
    region: row.region,
    city: row.city,
    maskedIp: row.maskedIp,
    screenSize: row.screenSize,
    viewportSize: row.viewportSize,
    language: row.language,
    timezone: row.timezone,
    visitedAt: row.visitedAt.toISOString(),
  }));

  const agg = aggRows[0];
  return {
    visitorId: cleanId,
    totalViews,
    totalSessions: agg?.total_sessions ?? 1,
    firstSeen: (agg?.first_seen ?? visits[visits.length - 1].visitedAt).toISOString(),
    lastSeen: (agg?.last_seen ?? visits[0].visitedAt).toISOString(),
    devices,
    locations,
    sources,
    visits: serializedVisits,
  };
}

export function escapeCsvCell(value: string | null | undefined): string {
  const raw = String(value ?? "");
  const sanitized = /^\s*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r\t]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export async function purgeOldPageVisits(olderThanDays = 90): Promise<{
  deletedCount: number;
  olderThanDays: number;
  cutoffIso: string;
}> {
  const safeDays = Math.min(365, Math.max(7, Math.floor(olderThanDays)));
  const cutoff = new Date(Date.now() - safeDays * DAY_MS);
  const result = await prisma.pageVisit.deleteMany({
    where: { visitedAt: { lt: cutoff } },
  });
  return {
    deletedCount: result.count,
    olderThanDays: safeDays,
    cutoffIso: cutoff.toISOString(),
  };
}

export async function exportVisitorLogsCsv(options: AnalyticsQueryOptions = {}): Promise<string> {
  const range = parseAnalyticsRange(options.range);
  const since = getRangeStartDate(range);
  const deviceFilter =
    options.device && options.device !== "all" ? options.device.trim().toLowerCase() : undefined;
  const sourceFilter =
    options.source && options.source !== "all" ? options.source.trim() : undefined;
  const query = options.query?.trim() || "";

  const rows = await prisma.pageVisit.findMany({
    where: {
      ...(since ? { visitedAt: { gte: since } } : {}),
      ...(deviceFilter ? { deviceType: deviceFilter } : {}),
      ...(sourceFilter ? { referrerSource: sourceFilter } : {}),
      ...(query
        ? {
            OR: [
              { path: { contains: query, mode: "insensitive" } },
              { pageTitle: { contains: query, mode: "insensitive" } },
              { visitorId: { contains: query, mode: "insensitive" } },
              { city: { contains: query, mode: "insensitive" } },
              { country: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ visitedAt: "desc" }],
    take: 2000,
  });

  const headers = [
    "Visited At (ISO)",
    "Visitor ID",
    "Session ID",
    "Path",
    "Page Title",
    "Source",
    "Referrer URL",
    "Device",
    "OS",
    "Browser",
    "Country",
    "City",
    "Masked IP",
    "Screen",
    "Language",
    "Timezone",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.visitedAt.toISOString(),
        r.visitorId,
        r.sessionId,
        r.path,
        r.pageTitle,
        r.referrerSource,
        r.referrerUrl,
        r.deviceType,
        r.os,
        r.browser,
        r.country,
        r.city,
        r.maskedIp,
        r.screenSize,
        r.language,
        r.timezone,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  return lines.join("\n");
}
