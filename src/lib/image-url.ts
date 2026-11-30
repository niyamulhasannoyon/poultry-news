/**
 * Normalize pasted image/photo-page URLs into direct image URLs where possible
 * (e.g., Pexels photo pages, Wikimedia File pages, Google Drive/Dropbox links,
 * or protocol-less domain URLs).
 */
export function normalizeExternalImageUrl(rawUrl: string): string {
  let trimmed = rawUrl.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  if (!trimmed) return "";

  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//")
  ) {
    return trimmed;
  }

  if (/^(?:data|blob):/i.test(trimmed)) {
    return trimmed;
  }

  let candidate = trimmed;
  if (candidate.startsWith("//")) {
    candidate = `https:${candidate}`;
  } else if (
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate) &&
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#:]|$)/i.test(candidate)
  ) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return trimmed;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return trimmed;
  }

  const host = parsed.hostname.toLowerCase();

  // Google Images / Google redirect links -> extract inner target URL
  if (host === "google.com" || host === "www.google.com" || host.startsWith("www.google.")) {
    if (parsed.pathname === "/imgres") {
      const imgUrl = parsed.searchParams.get("imgurl");
      if (imgUrl) {
        return normalizeExternalImageUrl(imgUrl);
      }
    }
    if (parsed.pathname === "/url") {
      const targetUrl = parsed.searchParams.get("url") || parsed.searchParams.get("q");
      if (targetUrl && /^https?:\/\//i.test(targetUrl)) {
        return normalizeExternalImageUrl(targetUrl);
      }
    }
  }

  // Pexels photo page: https://www.pexels.com/photo/chicks-inside-the-cage-12995533/
  // or localized: https://www.pexels.com/bn-bd/photo/12995533/
  if (host === "pexels.com" || host === "www.pexels.com") {
    const match = parsed.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?photo\/(?:.*-)?(\d+)\/?$/i);
    if (match?.[1]) {
      const id = match[1];
      return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1600`;
    }
  }

  // Wikimedia Commons file page: https://commons.wikimedia.org/wiki/File:Example.jpg
  if (host === "commons.wikimedia.org") {
    const wikiMatch = parsed.pathname.match(/^\/wiki\/File:(.+)$/i);
    if (wikiMatch?.[1]) {
      return `https://commons.wikimedia.org/wiki/Special:FilePath/${wikiMatch[1]}`;
    }
  }

  // Google Drive share/view/open/uc/thumbnail links -> direct FIFE CDN URL
  // (drive.google.com/uc?export=view breaks in <img> due to cross-origin/cookie/XFO restrictions)
  if (host === "drive.google.com" || host === "drive.usercontent.google.com") {
    const fileMatch = parsed.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
    const idParam = parsed.searchParams.get("id");
    const fileId = fileMatch?.[1] || (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam) ? idParam : null);
    if (fileId) {
      return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1600`;
    }
  }

  // Dropbox share link: https://www.dropbox.com/...?...&dl=0 -> raw=1
  if (host === "dropbox.com" || host === "www.dropbox.com") {
    const nextUrl = new URL(parsed.toString());
    nextUrl.searchParams.delete("dl");
    nextUrl.searchParams.set("raw", "1");
    return nextUrl.toString();
  }

  return parsed.toString();
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function extractAttr(tag: string, attrName: string): string | null {
  const regex = new RegExp(
    `\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + "`" + `]+))`,
    "i"
  );
  const match = tag.match(regex);
  const raw = match?.[1] ?? match?.[2] ?? match?.[3];
  return raw ? decodeBasicHtmlEntities(raw.trim()) : null;
}

/**
 * Extract an OpenGraph/Twitter preview image URL from an HTML document
 * (used when an admin pastes a webpage URL such as Unsplash or a news article).
 */
export function extractMetaImageUrlFromHtml(
  html: string,
  baseUrl: string
): string | null {
  const targetMetaKeys = new Set([
    "og:image",
    "og:image:secure_url",
    "og:image:url",
    "twitter:image",
    "twitter:image:src",
  ]);

  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const key = (extractAttr(tag, "property") || extractAttr(tag, "name") || "").toLowerCase();
    if (!targetMetaKeys.has(key)) continue;
    const content = extractAttr(tag, "content");
    if (!content) continue;
    try {
      const resolved = new URL(content, baseUrl);
      if (resolved.protocol === "https:" || resolved.protocol === "http:") {
        return resolved.toString();
      }
    } catch {
      // ignore invalid meta content URL
    }
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const rel = (extractAttr(tag, "rel") || "").toLowerCase();
    if (rel !== "image_src") continue;
    const href = extractAttr(tag, "href");
    if (!href) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.protocol === "https:" || resolved.protocol === "http:") {
        return resolved.toString();
      }
    } catch {
      // ignore invalid href
    }
  }

  for (const tag of metaTags) {
    const itemProp = (extractAttr(tag, "itemprop") || "").toLowerCase();
    if (itemProp !== "image") continue;
    const content = extractAttr(tag, "content");
    if (!content) continue;
    try {
      const resolved = new URL(content, baseUrl);
      if (resolved.protocol === "https:" || resolved.protocol === "http:") {
        return resolved.toString();
      }
    } catch {
      // ignore invalid itemprop URL
    }
  }

  return null;
}
