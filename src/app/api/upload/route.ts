import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import {
  getStorageStatus,
  StorageConfigError,
  StorageProviderError,
  uploadImageToStorage,
  type AllowedImageExtension,
} from "@/lib/storage";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOAD_WINDOW_SECONDS = 10 * 60; // 10 minutes
const MAX_UPLOADS_PER_WINDOW = 30;

function detectImageExtension(buffer: Buffer): AllowedImageExtension | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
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
    return "png";
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export async function GET(request: NextRequest) {
  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(getStorageStatus(), { status: 200 });
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateKey = `upload:${session.sub}:${getClientIp(request)}`;
  const rate = await recordRateLimitAttempt(
    rateKey,
    MAX_UPLOADS_PER_WINDOW,
    UPLOAD_WINDOW_SECONDS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "অনেকগুলো ছবি আপলোড হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "কোনো ছবি নির্বাচন করা হয়নি।" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "খালি ফাইল আপলোড করা যাবে না।" }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "ছবির সাইজ ৫ মেগাবাইটের বেশি হতে পারবে না।" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = detectImageExtension(buffer);

    if (!ext) {
      return NextResponse.json(
        { error: "শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।" },
        { status: 400 }
      );
    }

    const result = await uploadImageToStorage(buffer, ext);

    return NextResponse.json(
      { url: result.url, provider: result.provider },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof StorageConfigError) {
      console.error("Storage configuration missing:", error.message);
      return NextResponse.json(
        {
          code: "STORAGE_NOT_CONFIGURED",
          missingHints: error.missingHints,
          error:
            "ক্লাউড স্টোরেজ (Cloudinary বা Supabase Storage) কনফিগার করা হয়নি। অনুগ্রহ করে এনভায়রনমেন্ট ভ্যারিয়েবল সেট করুন।",
        },
        { status: 503 }
      );
    }

    if (error instanceof StorageProviderError) {
      console.error("Cloud storage provider error:", error.provider, error.message);
      return NextResponse.json(
        {
          code: "STORAGE_PROVIDER_ERROR",
          provider: error.provider,
          error:
            "ক্লাউড স্টোরেজে ছবি সংরক্ষণ করা যায়নি। অনুগ্রহ করে স্টোরেজ কী ও বাকেট কনফিগারেশন যাচাই করুন।",
        },
        { status: 502 }
      );
    }

    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "ছবি আপলোড করতে ব্যর্থ হয়েছে।" },
      { status: 500 }
    );
  }
}
