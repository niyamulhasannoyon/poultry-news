import dns from "node:dns/promises";
import net from "node:net";
import {
  extractMetaImageUrlFromHtml,
  normalizeExternalImageUrl,
} from "@/lib/image-url";
import { isPrivateIp } from "@/lib/ssrf";
import type { AllowedImageExtension } from "@/lib/storage";

export const MAX_EXTERNAL_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_HTML_BYTES = 512 * 1024; // 512 KB for og:image extraction
const MAX_REDIRECTS = 5;

const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export class ExternalImageError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ExternalImageError";
    this.status = status;
  }
}

export function detectImageMimeFromMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  // WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  // GIF87a / GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return "image/gif";
  }
  // AVIF (ISO BMFF ftyp box)
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }

  return null;
}

export function mimeToUploadExtension(mime: string): AllowedImageExtension | null {
  switch (mime.toLowerCase()) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}

export function parseBase64DataImageUrl(
  dataUrl: string,
  maxBytes: number = 5 * 1024 * 1024
): { buffer: Buffer; mime: string; ext: AllowedImageExtension } {
  const match = dataUrl
    .trim()
    .match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new ExternalImageError(
      "শুধুমাত্র JPG, PNG অথবা WebP ডেটা ইমেজ সমর্থিত।",
      415
    );
  }

  const base64Payload = match[2].replace(/\s+/g, "");
  const estimatedBytes = Math.ceil((base64Payload.length * 3) / 4);
  if (estimatedBytes > maxBytes + 64) {
    throw new ExternalImageError("ছবির সাইজ ৫ মেগাবাইটের বেশি হতে পারবে না।", 413);
  }

  const buffer = Buffer.from(base64Payload, "base64");
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new ExternalImageError("ছবির সাইজ ৫ মেগাবাইটের বেশি হতে পারবে না।", 413);
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  const ext = detectedMime ? mimeToUploadExtension(detectedMime) : null;
  if (!detectedMime || !ext) {
    throw new ExternalImageError("অবৈধ ছবির ডেটা।", 415);
  }

  return { buffer, mime: detectedMime, ext };
}

async function readStreamWithLimit(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
  controller: AbortController
): Promise<Buffer | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      controller.abort();
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks, total);
}

async function assertSafeExternalUrl(target: URL): Promise<void> {
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    throw new ExternalImageError("Unsupported protocol", 400);
  }

  const rawHostname = target.hostname.toLowerCase();
  const hostname = rawHostname.replace(/^\[|\]$/g, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new ExternalImageError("Forbidden host", 403);
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new ExternalImageError("Forbidden IP", 403);
    }
    return;
  }

  const resolved = await dns.lookup(hostname, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
    throw new ExternalImageError("Forbidden host", 403);
  }
}

async function fetchWithSafeRedirects(
  startUrl: URL,
  controller: AbortController
): Promise<{ response: Response; finalUrl: URL }> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertSafeExternalUrl(currentUrl);

    const response = await fetch(currentUrl.toString(), {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept:
          "image/avif,image/webp,image/png,image/jpeg,text/html;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,bn;q=0.8",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location")?.trim();
      await response.body?.cancel().catch(() => {});
      if (!location) {
        throw new ExternalImageError("Invalid redirect response", 502);
      }
      if (hop === MAX_REDIRECTS) {
        throw new ExternalImageError("Too many redirects", 400);
      }
      try {
        currentUrl = new URL(location, currentUrl);
      } catch {
        throw new ExternalImageError("Malformed redirect URL", 400);
      }
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new ExternalImageError("Too many redirects", 400);
}

export interface FetchedExternalImage {
  buffer: Buffer;
  contentType: string;
  detectedMime: string;
  finalUrl: string;
}

/**
 * Safely fetch an external image (or extract and fetch the og:image from a webpage URL)
 * with SSRF validation, redirect limits, byte limits, and magic-byte verification.
 */
export async function fetchExternalImage(
  rawUrl: string
): Promise<FetchedExternalImage> {
  const normalizedUrl = normalizeExternalImageUrl(rawUrl);
  let target: URL;
  try {
    target = new URL(normalizedUrl);
  } catch {
    throw new ExternalImageError("Invalid URL", 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const initialFetch = await fetchWithSafeRedirects(target, controller);
    let upstream = initialFetch.response;
    let finalUrl = initialFetch.finalUrl;

    if (!upstream.ok || !upstream.body) {
      throw new ExternalImageError("Upstream image error", 502);
    }

    let contentType = (upstream.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();

    // If the pasted URL was a webpage (e.g. Unsplash, Pixabay, ImgBB, or news article),
    // extract its og:image / twitter:image meta tag and fetch that image.
    if (contentType === "text/html" || contentType === "application/xhtml+xml") {
      const htmlBuffer = await readStreamWithLimit(
        upstream.body,
        MAX_HTML_BYTES,
        controller
      );
      if (!htmlBuffer) {
        throw new ExternalImageError("Unsupported image format", 415);
      }
      const html = htmlBuffer.toString("utf8");
      const metaImageUrl = extractMetaImageUrlFromHtml(html, finalUrl.toString());
      if (!metaImageUrl) {
        throw new ExternalImageError(
          "No preview image found at the provided webpage URL",
          415
        );
      }

      const normalizedMetaUrl = normalizeExternalImageUrl(metaImageUrl);
      let metaTarget: URL;
      try {
        metaTarget = new URL(normalizedMetaUrl);
      } catch {
        throw new ExternalImageError("Invalid extracted image URL", 400);
      }

      const nextFetch = await fetchWithSafeRedirects(metaTarget, controller);
      upstream = nextFetch.response;
      finalUrl = nextFetch.finalUrl;
      if (!upstream.ok || !upstream.body) {
        throw new ExternalImageError("Upstream image error", 502);
      }
      contentType = (upstream.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
    }

    const isGenericBinary =
      contentType === "" ||
      contentType === "application/octet-stream" ||
      contentType === "binary/octet-stream";

    if (!ALLOWED_CONTENT_TYPES.has(contentType) && !isGenericBinary) {
      await upstream.body.cancel().catch(() => {});
      throw new ExternalImageError("Unsupported image format", 415);
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_EXTERNAL_IMAGE_BYTES) {
      await upstream.body.cancel().catch(() => {});
      throw new ExternalImageError("Image too large", 413);
    }

    const buffer = await readStreamWithLimit(
      upstream.body,
      MAX_EXTERNAL_IMAGE_BYTES,
      controller
    );
    if (!buffer) {
      throw new ExternalImageError("Image too large", 413);
    }

    const detectedMime = detectImageMimeFromMagicBytes(buffer);
    if (!detectedMime) {
      throw new ExternalImageError("Invalid image payload", 415);
    }

    const responseContentType = ALLOWED_CONTENT_TYPES.has(contentType)
      ? contentType
      : detectedMime;

    return {
      buffer,
      contentType: responseContentType,
      detectedMime,
      finalUrl: finalUrl.toString(),
    };
  } catch (error) {
    if (error instanceof ExternalImageError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new ExternalImageError("Upstream request timed out", 504);
    }
    throw new ExternalImageError("Failed to fetch external image", 502);
  } finally {
    clearTimeout(timeout);
  }
}
