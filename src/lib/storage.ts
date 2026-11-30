import { createHash, randomUUID } from "node:crypto";

export type AllowedImageExtension = "jpg" | "png" | "webp";

export interface StorageUploadResult {
  url: string;
  provider: "cloudinary" | "supabase";
}

const MIME_BY_EXT: Record<AllowedImageExtension, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Upload a validated image buffer to Cloudinary (default) or Supabase Storage.
 * Never writes to local filesystem so serverless deployments remain stateless.
 */
export async function uploadImageToStorage(
  buffer: Buffer,
  ext: AllowedImageExtension
): Promise<StorageUploadResult> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && cloudinaryApiKey && cloudinaryApiSecret) {
    return uploadToCloudinary({
      buffer,
      ext,
      cloudName,
      apiKey: cloudinaryApiKey,
      apiSecret: cloudinaryApiSecret,
    });
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && supabaseServiceKey) {
    return uploadToSupabase({
      buffer,
      ext,
      supabaseUrl,
      serviceRoleKey: supabaseServiceKey,
    });
  }

  throw new Error(
    "STORAGE_NOT_CONFIGURED: Configure CLOUDINARY_* or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY."
  );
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
    throw new Error(
      data?.error?.message || `Cloudinary upload failed (${response.status})`
    );
  }

  return {
    url: data.secure_url,
    provider: "cloudinary",
  };
}

async function uploadToSupabase(params: {
  buffer: Buffer;
  ext: AllowedImageExtension;
  supabaseUrl: string;
  serviceRoleKey: string;
}): Promise<StorageUploadResult> {
  const { buffer, ext, supabaseUrl, serviceRoleKey } = params;
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "news-images").trim();
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const now = new Date();
  const objectPath = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
  const mime = MIME_BY_EXT[ext];

  const uploadEndpoint = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;
  const response = await fetch(uploadEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      "Content-Type": mime,
      "x-upsert": "false",
    },
    body: new Uint8Array(buffer),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Supabase Storage upload failed (${response.status}): ${errText}`);
  }

  const publicUrl = `${baseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
  return {
    url: publicUrl,
    provider: "supabase",
  };
}
