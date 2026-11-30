import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import {
  ExternalImageError,
  fetchExternalImage,
  mimeToUploadExtension,
  parseBase64DataImageUrl,
} from "@/lib/external-image";
import { getClientIp, recordRateLimitAttempt } from "@/lib/rate-limit";
import {
  getStorageStatus,
  StorageConfigError,
  StorageProviderError,
  uploadImageToStorage,
} from "@/lib/storage";

const RESOLVE_WINDOW_SECONDS = 5 * 60;
const MAX_RESOLVE_REQUESTS_PER_WINDOW = 60;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function toBengaliExternalError(err: ExternalImageError): string {
  switch (err.status) {
    case 400:
      return "সঠিক ছবির লিংক দিন।";
    case 403:
      return "এই লিংকটি নিরাপত্তা নীতিমালার কারণে অনুমোদিত নয়।";
    case 413:
      return "ছবির ফাইল সাইজ অত্যন্ত বড় (সর্বোচ্চ ৮ MB)।";
    case 415:
      return "লিংকটি থেকে কোনো বৈধ ছবি পাওয়া যায়নি। সরাসরি ছবির লিংক দিন অথবা ছবি আপলোড করুন।";
    case 504:
      return "ছবির সার্ভার থেকে সাড়া পেতে বেশি সময় লাগছে। অন্য লিংক দিন বা ছবি আপলোড করুন।";
    default:
      return "লিংকটি থেকে ছবি আনা যায়নি (সার্ভার ব্লক বা সংযোগ সমস্যা)। ছবিটি ডাউনলোড করে আপলোড করুন।";
  }
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = await recordRateLimitAttempt(
    `image-resolve:${session.sub}:${getClientIp(request)}`,
    MAX_RESOLVE_REQUESTS_PER_WINDOW,
    RESOLVE_WINDOW_SECONDS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "অনেকগুলো অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    url?: unknown;
    importToStorage?: unknown;
  } | null;

  const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
  const importToStorage = body?.importToStorage === true;
  if (!rawUrl) {
    return NextResponse.json({ error: "ছবির লিংক দিন।" }, { status: 400 });
  }

  const storageStatus = getStorageStatus();

  // Handle pasted base64 data:image/... URLs by uploading them to storage
  if (/^data:image\//i.test(rawUrl)) {
    if (!storageStatus.configured) {
      return NextResponse.json(
        {
          error:
            "Base64 ডেটা ইমেজ সংরক্ষণ করতে ক্লাউড স্টোরেজ সেটআপ থাকা প্রয়োজন। অনুগ্রহ করে https:// ছবির লিংক দিন অথবা ফাইল আপলোড করুন।",
          storageConfigured: false,
        },
        { status: 422 }
      );
    }

    try {
      const parsedData = parseBase64DataImageUrl(rawUrl, MAX_UPLOAD_BYTES);
      const uploaded = await uploadImageToStorage(parsedData.buffer, parsedData.ext);
      return NextResponse.json({
        url: uploaded.url,
        resolvedUrl: uploaded.url,
        imported: true,
        storageConfigured: true,
      });
    } catch (error) {
      if (error instanceof ExternalImageError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof StorageConfigError || error instanceof StorageProviderError) {
        return NextResponse.json({ error: error.message }, { status: 502 });
      }
      return NextResponse.json(
        { error: "ডেটা ইমেজ আপলোড করা যায়নি।" },
        { status: 500 }
      );
    }
  }

  if (rawUrl.length > 2048) {
    return NextResponse.json(
      { error: "ছবির লিংক অত্যন্ত দীর্ঘ (সর্বোচ্চ ২০৪৮ অক্ষর)।" },
      { status: 400 }
    );
  }

  try {
    const result = await fetchExternalImage(rawUrl);
    const mustMirrorToStorage =
      importToStorage ||
      result.finalUrl.startsWith("http://") ||
      result.finalUrl.length > 2048;

    if (mustMirrorToStorage) {
      if (!storageStatus.configured) {
        if (result.finalUrl.startsWith("http://")) {
          return NextResponse.json(
            {
              error:
                "লিংকটি অনিরাপদ http:// প্রোটোকলের হওয়ায় এবং ক্লাউড স্টোরেজ কনফিগার না থাকায় সরাসরি ব্যবহার করা যাচ্ছে না। https:// লিংক দিন।",
              storageConfigured: false,
            },
            { status: 422 }
          );
        }
        return NextResponse.json({
          url: result.finalUrl,
          resolvedUrl: result.finalUrl,
          imported: false,
          storageConfigured: false,
        });
      }

      const ext = mimeToUploadExtension(result.detectedMime);
      if (!ext) {
        if (!importToStorage && result.finalUrl.startsWith("https://")) {
          return NextResponse.json({
            url: result.finalUrl,
            resolvedUrl: result.finalUrl,
            imported: false,
            storageConfigured: true,
          });
        }
        return NextResponse.json(
          {
            error:
              "ছবিটি JPG, PNG বা WebP ফরম্যাটের না হওয়ায় সার্ভারে সংরক্ষণ করা যায়নি।",
          },
          { status: 415 }
        );
      }

      if (result.buffer.length > MAX_UPLOAD_BYTES) {
        if (!importToStorage && result.finalUrl.startsWith("https://")) {
          return NextResponse.json({
            url: result.finalUrl,
            resolvedUrl: result.finalUrl,
            imported: false,
            storageConfigured: true,
          });
        }
        return NextResponse.json(
          { error: "ছবির সাইজ ৫ মেগাবাইটের বেশি হওয়ায় সংরক্ষণ করা যায়নি।" },
          { status: 413 }
        );
      }

      const uploaded = await uploadImageToStorage(result.buffer, ext);
      return NextResponse.json({
        url: uploaded.url,
        resolvedUrl: uploaded.url,
        imported: true,
        storageConfigured: true,
      });
    }

    return NextResponse.json({
      url: result.finalUrl,
      resolvedUrl: result.finalUrl,
      imported: false,
      storageConfigured: storageStatus.configured,
    });
  } catch (error) {
    if (error instanceof ExternalImageError) {
      return NextResponse.json(
        { error: toBengaliExternalError(error) },
        { status: error.status }
      );
    }
    if (error instanceof StorageConfigError || error instanceof StorageProviderError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return NextResponse.json(
      { error: "ছবির লিংকটি যাচাই করা যায়নি।" },
      { status: 502 }
    );
  }
}
