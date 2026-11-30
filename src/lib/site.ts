export const FACEBOOK_PAGE_URL = "https://www.facebook.com/akhipoultryfarm/";

export const PRODUCTION_FALLBACK_SITE_URL = "https://akhipoultrynews.vercel.app";

/**
 * Resolve the canonical public site URL safely across local dev and Vercel deployments.
 * Priority: NEXT_PUBLIC_SITE_URL -> VERCEL_PROJECT_PRODUCTION_URL -> VERCEL_URL -> production fallback / localhost
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const withProtocol = /^https?:\/\//i.test(vercelProd)
      ? vercelProd
      : `https://${vercelProd}`;
    return withProtocol.replace(/\/+$/, "");
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    const withProtocol = /^https?:\/\//i.test(vercelPreview)
      ? vercelPreview
      : `https://${vercelPreview}`;
    return withProtocol.replace(/\/+$/, "");
  }

  return process.env.NODE_ENV === "production"
    ? PRODUCTION_FALLBACK_SITE_URL
    : "http://localhost:3000";
}

/**
 * Convert a relative path or absolute URL into a fully-qualified URL for OG/JSON-LD.
 */
export function resolveSiteAssetUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) {
    return `${getSiteUrl()}/images/seed/broiler-farm-bd.jpg`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${getSiteUrl()}${cleanPath}`;
}

/**
 * Check whether an image source is allowed by next.config.ts remotePatterns
 * (local public paths, Cloudinary, or Supabase Storage).
 */
export function isOptimizableImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "res.cloudinary.com" || host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}
