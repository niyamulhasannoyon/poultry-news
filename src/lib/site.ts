import type { ArticleCategory } from "@prisma/client";
import { CATEGORY_BY_KEY } from "@/lib/categories";

export const FACEBOOK_PAGE_URL = "https://www.facebook.com/akhipoultryfarm/";

export const PRODUCTION_FALLBACK_SITE_URL = "https://akhipoultrynews.vercel.app";

export interface ArticleUrlTarget {
  slug: string;
  category: ArticleCategory;
  newsNumber?: number | null;
}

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
 * Resolve the canonical relative href for an article.
 * - Articles with a numeric newsNumber use `/<category-slug>/<newsNumber>`
 * - Legacy articles (`newsNumber == null`) stay on `/news/<slug>`
 */
export function getArticleHref(article: ArticleUrlTarget): string {
  if (
    typeof article.newsNumber === "number" &&
    Number.isInteger(article.newsNumber) &&
    article.newsNumber > 0
  ) {
    const categoryMeta = CATEGORY_BY_KEY[article.category];
    if (categoryMeta) {
      return `/${categoryMeta.slug}/${article.newsNumber}`;
    }
  }
  return `/news/${article.slug}`;
}

/**
 * Resolve the fully-qualified canonical URL for an article.
 */
export function getArticleUrl(article: ArticleUrlTarget): string {
  return `${getSiteUrl()}${getArticleHref(article)}`;
}

/**
 * Convert a relative path or absolute URL into a fully-qualified URL for OG/JSON-LD.
 */
export function resolveSiteAssetUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) {
    return `${getSiteUrl()}/images/akhi-logo-og.png`;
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
