import { CATEGORY_BY_SLUG } from "@/lib/categories";

export const GOOGLE_OAUTH_PASSWORD_SENTINEL = "!google-oauth-only";

const GOOGLE_AUTH_ERROR_MESSAGES: Record<string, string> = {
  google_unauthorized_email:
    "এই গুগল ইমেইলটি অ্যাডমিন প্যানেলে প্রবেশের জন্য অনুমোদিত নয়। কেবল অনুমোদিত অ্যাডমিন ইমেইল দিয়ে লগইন করুন।",
  google_unverified_email:
    "আপনার গুগল অ্যাকাউন্টের ইমেইলটি ভেরিফায়েড নয়, তাই লগইন করা যায়নি।",
  google_cancelled: "গুগল সাইন-ইন বাতিল করা হয়েছে।",
  google_state_invalid:
    "নিরাপত্তা যাচাইয়ের সময়সীমা শেষ হয়েছে বা অনুরোধটি বৈধ নয়। অনুগ্রহ করে আবার চেষ্টা করুন।",
  google_not_configured:
    "সার্ভারে গুগল সাইন-ইন সঠিকভাবে কনফিগার করা হয়নি।",
  google_rate_limited:
    "অনেকবার গুগল লগইন চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  google_auth_failed:
    "গুগল দিয়ে লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
};

export function getGoogleAuthErrorMessage(code?: string | null): string | null {
  if (!code) return null;
  return GOOGLE_AUTH_ERROR_MESSAGES[code] ?? null;
}

export function getSafeAdminRedirectTarget(rawRedirect?: string | null): string {
  const trimmed = rawRedirect?.trim() || "";
  if (
    !trimmed ||
    /[\r\n\t\0\u0000-\u001f\u007f]/.test(trimmed) ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://")
  ) {
    return "/admin";
  }
  const cleanPath = trimmed.split(/[?#]/)[0] || "";
  const segments = cleanPath.split("/").filter(Boolean);
  const isCategoryArticlePath =
    segments.length === 2 &&
    Boolean(CATEGORY_BY_SLUG[segments[0]]) &&
    /^\d+$/.test(segments[1]);

  if (
    trimmed.startsWith("/admin") ||
    trimmed.startsWith("/news/") ||
    isCategoryArticlePath
  ) {
    return trimmed;
  }
  return "/admin";
}

export function hasLocalPasswordHash(passwordHash?: string | null): boolean {
  return Boolean(passwordHash && passwordHash.startsWith("$2"));
}
