import { CATEGORY_BY_SLUG } from "@/lib/categories";
import { toBengaliNumber } from "@/lib/bengali";

export type DeviceCategory = "mobile" | "tablet" | "desktop";

export interface ParsedUserAgent {
  deviceType: DeviceCategory;
  browser: string;
  os: string;
}

const BOT_UA_PATTERN =
  /googlebot|bingbot|yandexbot|baiduspider|duckduckbot|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|slurp|twitterbot|linkedinbot|facebookexternalhit|facebot|telegrambot|discordbot|pinterestbot|slackbot|whatsapp\/|bytespider|gptbot|claudebot|anthropic-ai|ccbot|amazonbot|uptimerobot|pingdom|headlesschrome|lighthouse|pagespeed|gtmetrix|scrapy|curl\/|wget\/|python-requests|aiohttp|httpx|go-http-client|node-fetch|undici|axios\/|postmanruntime|insomnia/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return BOT_UA_PATTERN.test(ua);
}

export function parseUserAgent(ua: string | null | undefined): ParsedUserAgent {
  const raw = (ua || "").trim();
  if (!raw) {
    return { deviceType: "desktop", browser: "Unknown", os: "Unknown" };
  }

  const lower = raw.toLowerCase();

  // Device detection
  let deviceType: DeviceCategory = "desktop";
  if (
    /ipad|tablet|playbook|silk|kindle/i.test(raw) ||
    (/android/i.test(raw) && !/mobile|fban\/fb4a|orca-android/i.test(raw))
  ) {
    deviceType = "tablet";
  } else if (
    /mobi|iphone|ipod|android.*mobile|fban\/fb4a|orca-android|windows phone|blackberry|opera mini|iemobile|ucbrowser/i.test(
      raw
    )
  ) {
    deviceType = "mobile";
  }

  // OS detection
  let os = "Other";
  if (/iphone|ipad|ipod/i.test(raw)) {
    os = "iOS";
  } else if (/android/i.test(raw)) {
    os = "Android";
  } else if (/windows nt|win32|win64/i.test(raw)) {
    os = "Windows";
  } else if (/mac os x|macintosh/i.test(raw)) {
    os = "macOS";
  } else if (/cros/i.test(raw)) {
    os = "ChromeOS";
  } else if (/linux/i.test(raw)) {
    os = "Linux";
  }

  // Browser detection (most specific first)
  let browser = "Other";
  if (/messengerforios|orca-android/i.test(raw)) {
    browser = "Messenger";
  } else if (/fban|fbav|fb_iab/i.test(raw)) {
    browser = "Facebook App";
  } else if (/instagram/i.test(raw)) {
    browser = "Instagram App";
  } else if (/bytedancewebview|musical_ly|tiktok/i.test(raw)) {
    browser = "TikTok";
  } else if (/gsa\//i.test(raw)) {
    browser = "Google App";
  } else if (/samsungbrowser/i.test(raw)) {
    browser = "Samsung Internet";
  } else if (/ucbrowser/i.test(raw)) {
    browser = "UC Browser";
  } else if (/edg\/|edga\/|edgios\//i.test(raw)) {
    browser = "Edge";
  } else if (/opr\/|opera/i.test(raw)) {
    browser = "Opera";
  } else if (/firefox|fxios/i.test(raw)) {
    browser = "Firefox";
  } else if (/chrome|crios/i.test(raw) && !/edg|opr/i.test(raw)) {
    browser = "Chrome";
  } else if (/safari/i.test(raw) && !/chrome|crios|android/i.test(lower)) {
    browser = "Safari";
  }

  return { deviceType, browser, os };
}

export function maskIpAddress(ip: string | null | undefined): string | null {
  const raw = (ip || "").trim();
  if (!raw || raw === "unknown") return null;

  if (raw === "::1" || raw === "127.0.0.1") {
    return "Localhost";
  }

  // Handle IPv4-mapped IPv6 like ::ffff:103.112.10.45
  const cleanIp = raw.startsWith("::ffff:") ? raw.slice(7) : raw;

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleanIp)) {
    const parts = cleanIp.split(".");
    return `${parts[0]}.${parts[1]}.x.${parts[3]}`;
  }

  if (cleanIp.includes(":")) {
    const groups = cleanIp.split(":").filter(Boolean);
    if (groups.length >= 2) {
      return `${groups[0]}:${groups[1]}:••••:${groups[groups.length - 1]}`;
    }
    return "IPv6";
  }

  return null;
}

export function extractArticleSlugFromPath(path: string): string | null {
  const cleanPath = (path.split(/[?#]/)[0] || "").trim();
  if (!cleanPath.startsWith("/")) return null;

  if (cleanPath.startsWith("/news/")) {
    const raw = cleanPath.slice("/news/".length).split("/")[0]?.trim() || "";
    if (!raw) return null;
    try {
      return decodeURIComponent(raw).slice(0, 160);
    } catch {
      return raw.slice(0, 160);
    }
  }

  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length === 2) {
    const [categorySlug, newsId] = segments;
    if (CATEGORY_BY_SLUG[categorySlug] && /^\d+$/.test(newsId)) {
      return newsId.slice(0, 160);
    }
  }

  return null;
}

export function extractArticleNewsNumberFromPath(path: string): number | null {
  const cleanPath = (path.split(/[?#]/)[0] || "").trim();
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length !== 2) return null;
  const [categorySlug, newsId] = segments;
  if (!CATEGORY_BY_SLUG[categorySlug] || !/^\d+$/.test(newsId)) return null;
  const parsed = Number(newsId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function classifyReferrer(input: {
  referrerUrl?: string | null;
  currentHost?: string | null;
  utmSource?: string | null;
  hasFbclid?: boolean;
  hasGclid?: boolean;
}): { referrerSource: string; cleanReferrerUrl: string | null } {
  const utm = (input.utmSource || "").trim().toLowerCase();
  const refRaw = (input.referrerUrl || "").trim();

  let cleanReferrerUrl: string | null = null;
  let refHost = "";

  if (refRaw) {
    try {
      const parsed = new URL(refRaw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        refHost = parsed.hostname.toLowerCase();
        cleanReferrerUrl = `${parsed.origin}${parsed.pathname}`.slice(0, 500);
      }
    } catch {
      cleanReferrerUrl = null;
    }
  }

  if (input.hasFbclid || utm === "facebook" || utm === "fb" || utm === "ig" || utm === "instagram") {
    return { referrerSource: "Facebook", cleanReferrerUrl };
  }
  if (utm === "whatsapp" || utm === "wa") {
    return { referrerSource: "WhatsApp", cleanReferrerUrl };
  }
  if (input.hasGclid || utm === "google") {
    return { referrerSource: "Google", cleanReferrerUrl };
  }
  if (utm === "youtube" || utm === "yt") {
    return { referrerSource: "YouTube", cleanReferrerUrl };
  }
  if (utm === "telegram" || utm === "tg") {
    return { referrerSource: "Telegram", cleanReferrerUrl };
  }
  if (utm === "tiktok") {
    return { referrerSource: "TikTok", cleanReferrerUrl };
  }

  if (!refHost) {
    return { referrerSource: "Direct", cleanReferrerUrl: null };
  }

  const normalizedCurrentHost = (input.currentHost || "").trim().toLowerCase().split(":")[0];
  if (normalizedCurrentHost && refHost === normalizedCurrentHost) {
    return { referrerSource: "Internal", cleanReferrerUrl };
  }

  if (
    refHost === "facebook.com" ||
    refHost.endsWith(".facebook.com") ||
    refHost === "fb.com" ||
    refHost.endsWith(".fb.com") ||
    refHost === "instagram.com" ||
    refHost.endsWith(".instagram.com")
  ) {
    return { referrerSource: "Facebook", cleanReferrerUrl };
  }

  if (refHost === "google.com" || refHost.includes(".google.") || refHost === "news.google.com") {
    return { referrerSource: "Google", cleanReferrerUrl };
  }

  if (
    refHost === "youtube.com" ||
    refHost.endsWith(".youtube.com") ||
    refHost === "youtu.be"
  ) {
    return { referrerSource: "YouTube", cleanReferrerUrl };
  }

  if (
    refHost === "whatsapp.com" ||
    refHost.endsWith(".whatsapp.com") ||
    refHost === "wa.me"
  ) {
    return { referrerSource: "WhatsApp", cleanReferrerUrl };
  }

  if (refHost === "t.me" || refHost === "telegram.org" || refHost.endsWith(".telegram.org")) {
    return { referrerSource: "Telegram", cleanReferrerUrl };
  }

  if (refHost === "tiktok.com" || refHost.endsWith(".tiktok.com")) {
    return { referrerSource: "TikTok", cleanReferrerUrl };
  }

  if (refHost === "t.co" || refHost === "x.com" || refHost.endsWith("twitter.com")) {
    return { referrerSource: "X / Twitter", cleanReferrerUrl };
  }

  if (
    refHost.includes("bing.com") ||
    refHost.includes("duckduckgo.com") ||
    refHost.includes("yahoo.com")
  ) {
    return { referrerSource: "Search", cleanReferrerUrl };
  }

  return { referrerSource: "Referral", cleanReferrerUrl };
}

export function extractGeoFromHeaders(headers: Headers): {
  country: string | null;
  region: string | null;
  city: string | null;
} {
  const decodeHeader = (val: string | null): string | null => {
    const trimmed = val?.trim();
    if (!trimmed) return null;
    try {
      return decodeURIComponent(trimmed).slice(0, 100);
    } catch {
      return trimmed.slice(0, 100);
    }
  };

  const country =
    decodeHeader(headers.get("x-vercel-ip-country")) ??
    decodeHeader(headers.get("cf-ipcountry"));
  const region =
    decodeHeader(headers.get("x-vercel-ip-country-region")) ??
    decodeHeader(headers.get("cf-region"));
  const city =
    decodeHeader(headers.get("x-vercel-ip-city")) ??
    decodeHeader(headers.get("cf-ipcity"));

  return {
    country: country && country !== "XX" ? country : null,
    region,
    city,
  };
}

let cachedRegionDisplayNames: Intl.DisplayNames | null | undefined;

export function formatCountryName(countryCode: string | null | undefined): string | null {
  const raw = countryCode?.trim();
  if (!raw) return null;
  if (/^[A-Za-z]{2}$/.test(raw)) {
    try {
      if (cachedRegionDisplayNames === undefined) {
        cachedRegionDisplayNames = new Intl.DisplayNames(["bn", "en"], { type: "region" });
      }
      const localized = cachedRegionDisplayNames?.of(raw.toUpperCase());
      if (localized && localized !== raw.toUpperCase()) {
        return localized;
      }
    } catch {
      // Fallback to raw code
    }
  }
  return raw;
}

export function formatLocationLabel(
  country?: string | null,
  city?: string | null
): string {
  const countryLabel = formatCountryName(country);
  const cleanCity = city?.trim() || null;
  if (cleanCity && countryLabel) {
    return `${cleanCity}, ${countryLabel}`;
  }
  if (countryLabel) return countryLabel;
  if (cleanCity) return cleanCity;
  return "লোকাল / অজানা";
}

export function formatDurationBn(seconds: number | null | undefined): string {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  if (safe < 60) {
    return `${toBengaliNumber(safe)} সে.`;
  }
  const mins = Math.floor(safe / 60);
  const remSec = safe % 60;
  if (mins < 60) {
    return remSec > 0
      ? `${toBengaliNumber(mins)} মি. ${toBengaliNumber(remSec)} সে.`
      : `${toBengaliNumber(mins)} মি.`;
  }
  const hrs = Math.floor(mins / 60);
  const remMin = mins % 60;
  return remMin > 0
    ? `${toBengaliNumber(hrs)} ঘ. ${toBengaliNumber(remMin)} মি.`
    : `${toBengaliNumber(hrs)} ঘ.`;
}

export function getHumanPathLabel(
  path: string,
  articleTitles?: Record<string, string>
): string {
  const [rawPath, rawQuery = ""] = path.split("?");
  const cleanPath = rawPath.split("#")[0] || "/";
  const params = rawQuery ? new URLSearchParams(rawQuery) : null;
  const pageParam = params?.get("page");
  const pageSuffix =
    pageParam && pageParam !== "1" && /^\d+$/.test(pageParam)
      ? ` (পৃষ্ঠা ${toBengaliNumber(Number(pageParam))})`
      : "";

  if (cleanPath === "/") return "প্রচ্ছদ (হোমপেজ)";
  if (cleanPath === "/search") {
    const q = params?.get("q")?.trim();
    return q
      ? `অনুসন্ধান: “${q.slice(0, 60)}”${pageSuffix}`
      : `সংবাদ অনুসন্ধান${pageSuffix}`;
  }

  if (cleanPath.startsWith("/category/")) {
    const slug = cleanPath.slice("/category/".length).split("/")[0] || "";
    const cat = CATEGORY_BY_SLUG[slug];
    if (cat) return `${cat.labelBn}${pageSuffix}`;
  }

  const newsNumber = extractArticleNewsNumberFromPath(cleanPath);
  if (newsNumber !== null) {
    const numKey = String(newsNumber);
    if (articleTitles?.[numKey]) {
      return articleTitles[numKey];
    }
    const catSlug = cleanPath.split("/").filter(Boolean)[0] || "";
    const cat = CATEGORY_BY_SLUG[catSlug];
    return cat
      ? `${cat.labelBn} • সংবাদ #${toBengaliNumber(newsNumber)}`
      : `সংবাদ #${toBengaliNumber(newsNumber)}`;
  }

  const extractedSlug = extractArticleSlugFromPath(cleanPath);
  if (extractedSlug) {
    if (articleTitles?.[extractedSlug]) {
      return articleTitles[extractedSlug];
    }
    return `সংবাদ: ${extractedSlug}`;
  }

  if (cleanPath.startsWith("/news/")) {
    return "সংবাদ প্রতিবেদন";
  }

  return path;
}

export function formatRelativeTimeBn(dateInput: Date | string, now = new Date()): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffSeconds < 60) return "এইমাত্র";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${toBengaliNumber(diffMinutes)} মিনিট আগে`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${toBengaliNumber(diffHours)} ঘণ্টা আগে`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${toBengaliNumber(diffDays)} দিন আগে`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${toBengaliNumber(diffMonths)} মাস আগে`;
}
