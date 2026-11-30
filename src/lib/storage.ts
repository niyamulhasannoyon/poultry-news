import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type AllowedImageExtension = "jpg" | "png" | "webp";
export type StorageProvider = "cloudinary" | "supabase" | "local";

export interface StorageUploadResult {
  url: string;
  provider: StorageProvider;
}

export interface StorageStatus {
  configured: boolean;
  provider: StorageProvider | "none";
  mode: "cloud" | "local-fallback" | "unconfigured";
  missingHints: string[];
}

export class StorageConfigError extends Error {
  readonly missingHints: string[];

  constructor(message: string, missingHints: string[] = []) {
    super(message);
    this.name = "StorageConfigError";
    this.missingHints = missingHints;
  }
}

export class StorageProviderError extends Error {
  readonly provider: "cloudinary" | "supabase";
  readonly statusCode?: number;

  constructor(
    provider: "cloudinary" | "supabase",
    message: string,
    statusCode?: number
  ) {
    super(message);
    this.name = "StorageProviderError";
    this.provider = provider;
    this.statusCode = statusCode;
  }
}

const MIME_BY_EXT: Record<AllowedImageExtension, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const MAX_BUCKET_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

interface SupabaseStorageConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  bucket: string;
}

function parseCloudinaryConfig(): {
  config: CloudinaryConfig | null;
  missingHints: string[];
} {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    return {
      config: { cloudName, apiKey, apiSecret },
      missingHints: [],
    };
  }

  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (
        parsed.protocol === "cloudinary:" &&
        parsed.username &&
        parsed.password &&
        parsed.hostname
      ) {
        return {
          config: {
            cloudName: decodeURIComponent(parsed.hostname),
            apiKey: decodeURIComponent(parsed.username),
            apiSecret: decodeURIComponent(parsed.password),
          },
          missingHints: [],
        };
      }
    } catch {
      // fall through to hint reporting
    }
    return {
      config: null,
      missingHints: ["CLOUDINARY_URL (cloudinary://api_key:api_secret@cloud_name)"],
    };
  }

  const missingHints: string[] = [];
  if (cloudName || apiKey || apiSecret) {
    if (!cloudName) missingHints.push("CLOUDINARY_CLOUD_NAME");
    if (!apiKey) missingHints.push("CLOUDINARY_API_KEY");
    if (!apiSecret) missingHints.push("CLOUDINARY_API_SECRET");
  }

  return { config: null, missingHints };
}

function isLikelyPublishableSupabaseKey(key: string): boolean {
  if (key.startsWith("sb_publishable_")) return true;
  if (!key.startsWith("eyJ")) return false;
  try {
    const parts = key.split(".");
    if (parts.length < 2) return false;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8")
    ) as { role?: string };
    return payload.role === "anon";
  } catch {
    return false;
  }
}

function parseSupabaseStorageConfig(): {
  config: SupabaseStorageConfig | null;
  missingHints: string[];
} {
  const rawUrl = (
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  )?.trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "news-images").trim();

  let validUrl: string | null = null;
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        validUrl = rawUrl.replace(/\/+$/, "");
      }
    } catch {
      validUrl = null;
    }
  }

  const missingHints: string[] = [];
  if (rawUrl && !validUrl) {
    missingHints.push("SUPABASE_URL (valid https:// URL)");
  }

  if (validUrl && serviceRoleKey) {
    if (isLikelyPublishableSupabaseKey(serviceRoleKey)) {
      missingHints.push(
        "SUPABASE_SERVICE_ROLE_KEY (service_role/secret key required, anon/publishable key detected)"
      );
      return { config: null, missingHints };
    }
    return {
      config: { supabaseUrl: validUrl, serviceRoleKey, bucket },
      missingHints: [],
    };
  }

  if (rawUrl || serviceRoleKey) {
    if (!rawUrl) missingHints.push("SUPABASE_URL");
    if (!serviceRoleKey) missingHints.push("SUPABASE_SERVICE_ROLE_KEY");
  }

  return { config: null, missingHints };
}

export function isServerlessRuntime(): boolean {
  return (
    process.env.VERCEL === "1" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    Boolean(process.env.NETLIFY)
  );
}

export function isLocalUploadFallbackAllowed(): boolean {
  if (isServerlessRuntime()) return false;
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_LOCAL_UPLOADS?.trim() === "true"
  );
}

/**
 * Inspect active image storage configuration without exposing any secret values.
 */
export function getStorageStatus(): StorageStatus {
  const cloudinary = parseCloudinaryConfig();
  if (cloudinary.config) {
    return {
      configured: true,
      provider: "cloudinary",
      mode: "cloud",
      missingHints: [],
    };
  }

  const supabase = parseSupabaseStorageConfig();
  if (supabase.config) {
    return {
      configured: true,
      provider: "supabase",
      mode: "cloud",
      missingHints: [],
    };
  }

  const partialHints = [...cloudinary.missingHints, ...supabase.missingHints];
  const defaultHints =
    partialHints.length > 0
      ? partialHints
      : [
          "CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET (or CLOUDINARY_URL)",
          "SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY",
        ];

  if (isLocalUploadFallbackAllowed()) {
    return {
      configured: true,
      provider: "local",
      mode: "local-fallback",
      missingHints: partialHints,
    };
  }

  return {
    configured: false,
    provider: "none",
    mode: "unconfigured",
    missingHints: defaultHints,
  };
}

/**
 * Upload a validated image buffer to Cloudinary (default), Supabase Storage,
 * or local `public/uploads` in non-serverless local development.
 */
export async function uploadImageToStorage(
  buffer: Buffer,
  ext: AllowedImageExtension
): Promise<StorageUploadResult> {
  const cloudinary = parseCloudinaryConfig();
  if (cloudinary.config) {
    return uploadToCloudinary({
      buffer,
      ext,
      ...cloudinary.config,
    });
  }

  const supabase = parseSupabaseStorageConfig();
  if (supabase.config) {
    return uploadToSupabase({
      buffer,
      ext,
      ...supabase.config,
    });
  }

  const status = getStorageStatus();
  if (status.mode === "local-fallback") {
    if (status.missingHints.length > 0) {
      console.warn(
        `[storage] Partial cloud storage env vars (${status.missingHints.join(", ")}); falling back to local public/uploads.`
      );
    }
    return uploadToLocalDisk(buffer, ext);
  }

  throw new StorageConfigError(
    `STORAGE_NOT_CONFIGURED: Configure ${status.missingHints.join(" or ")}.`,
    status.missingHints
  );
}

async function uploadToLocalDisk(
  buffer: Buffer,
  ext: AllowedImageExtension
): Promise<StorageUploadResult> {
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  const destination = path.join(uploadDir, filename);
  await writeFile(destination, buffer);
  return {
    url: `/uploads/${filename}`,
    provider: "local",
  };
}

async function uploadToCloudinary(params: {
  buffer: Buffer;
  ext: AllowedImageExtension;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}): Promise<StorageUploadResult> {
  const { buffer, ext, cloudName, apiKey, apiSecret } = params;
  const folder = (process.env.CLOUDINARY_FOLDER || "akhi-poultry-news").trim();
  const publicId = randomUUID();
  const timestamp = Math.floor(Date.now() / 1000);

  // Cloudinary signed upload signature: sorted key=value pairs joined by '&' + api_secret
  const signParams: Record<string, string | number> = {
    folder,
    public_id: publicId,
    timestamp,
  };
  const paramString = Object.keys(signParams)
    .sort()
    .map((key) => `${key}=${signParams[key]}`)
    .join("&");
  const signature = createHash("sha1")
    .update(`${paramString}${apiSecret}`)
    .digest("hex");

  const mime = MIME_BY_EXT[ext];
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mime });
  formData.append("file", blob, `${publicId}.${ext}`);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("public_id", publicId);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(15_000),
    }
  );

  const data = (await response.json().catch(() => null)) as
    | { secure_url?: string; error?: { message?: string } }
    | null;

  if (!response.ok || !data?.secure_url) {
    throw new StorageProviderError(
      "cloudinary",
      data?.error?.message || `Cloudinary upload failed (${response.status})`,
      response.status
    );
  }

  return {
    url: data.secure_url,
    provider: "cloudinary",
  };
}

function buildSupabaseAuthHeaders(serviceRoleKey: string): Record<string, string> {
  if (serviceRoleKey.startsWith("sb_secret_")) {
    return { apikey: serviceRoleKey };
  }
  return {
    Authorization: `Bearer ${serviceRoleKey}`,
    apikey: serviceRoleKey,
  };
}

async function ensureSupabaseBucket(params: {
  baseUrl: string;
  serviceRoleKey: string;
  bucket: string;
}): Promise<void> {
  const { baseUrl, serviceRoleKey, bucket } = params;
  const response = await fetch(`${baseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      ...buildSupabaseAuthHeaders(serviceRoleKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
      file_size_limit: MAX_BUCKET_FILE_BYTES,
      allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok && response.status !== 409) {
    const errText = await response.text().catch(() => "");
    throw new StorageProviderError(
      "supabase",
      `Supabase Storage bucket creation failed (${response.status}): ${errText}`,
      response.status
    );
  }
}

async function uploadToSupabase(params: {
  buffer: Buffer;
  ext: AllowedImageExtension;
  supabaseUrl: string;
  serviceRoleKey: string;
  bucket: string;
}): Promise<StorageUploadResult> {
  const { buffer, ext, supabaseUrl, serviceRoleKey, bucket } = params;
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const now = new Date();
  const objectPath = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
  const mime = MIME_BY_EXT[ext];

  const uploadEndpoint = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;
  const doUpload = () =>
    fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        ...buildSupabaseAuthHeaders(serviceRoleKey),
        "Content-Type": mime,
        "cache-control": "max-age=31536000",
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(15_000),
    });

  let response = await doUpload();
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    const isBucketMissing =
      response.status === 404 ||
      (response.status === 400 && /bucket.*not found/i.test(errText));

    if (isBucketMissing) {
      await ensureSupabaseBucket({ baseUrl, serviceRoleKey, bucket });
      response = await doUpload();
      if (!response.ok) {
        const retryErr = await response.text().catch(() => "");
        throw new StorageProviderError(
          "supabase",
          `Supabase Storage upload failed (${response.status}): ${retryErr}`,
          response.status
        );
      }
    } else {
      throw new StorageProviderError(
        "supabase",
        `Supabase Storage upload failed (${response.status}): ${errText}`,
        response.status
      );
    }
  }

  const publicUrl = `${baseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
  return {
    url: publicUrl,
    provider: "supabase",
  };
}
