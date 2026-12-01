import { z } from "zod";
import { ArticleCategory } from "@prisma/client";
import { sanitizeSlugInput } from "@/lib/bengali";

const CATEGORY_VALUES = [
  ArticleCategory.POULTRY_NEWS,
  ArticleCategory.MARKET_RATE,
  ArticleCategory.FARMER_STORY,
  ArticleCategory.DISEASE_ADVICE,
  ArticleCategory.GOVT_INITIATIVE,
] as const;

export function isSafeFeaturedImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `সর্বোচ্চ ${max} অক্ষরের মধ্যে হতে হবে।`)
    .optional()
    .nullable()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      return val;
    });

const featuredImageSchema = z
  .string()
  .trim()
  .min(1, "ফিচার্ড ছবির লিংক বা পাথ অবশ্যই দিতে হবে।")
  .max(2048, "ছবির লিংক অত্যন্ত দীর্ঘ।")
  .refine(isSafeFeaturedImageUrl, {
    message: "ফিচার্ড ছবিটি অবশ্যই / পাথ অথবা https:// দিয়ে শুরু হতে হবে।",
  });

const optionalSourceUrlSchema = z
  .string()
  .trim()
  .max(1000, "সোর্স লিংক অত্যন্ত দীর্ঘ।")
  .optional()
  .nullable()
  .refine((val) => !val || isSafeHttpUrl(val), {
    message: "মূল সোর্স লিংকটি অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।",
  })
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    return val;
  });

const optionalPublishedAtSchema = z
  .union([z.string(), z.date()])
  .optional()
  .nullable()
  .refine(
    (val) => {
      if (val === undefined || val === null || val === "") return true;
      const parsed = val instanceof Date ? val : new Date(val);
      return !Number.isNaN(parsed.getTime());
    },
    { message: "প্রকাশের তারিখটি সঠিক নয়।" }
  )
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    return val instanceof Date ? val : new Date(val);
  });

const optionalSlugSchema = z
  .string()
  .trim()
  .max(160, "স্লাগ সর্বোচ্চ ১৬০ অক্ষরের মধ্যে হতে হবে।")
  .optional()
  .nullable()
  .refine(
    (val) => {
      if (val === undefined || val === null || val === "") return true;
      // Reject path traversal, URL delimiters, backslashes, or control characters
      if (/[/?#%\\\u0000-\u001f\u007f]/.test(val)) return false;
      return sanitizeSlugInput(val).length > 0;
    },
    {
      message: "স্লাগে অবৈধ চিহ্ন (/, ?, #, %, \\) ব্যবহার করা যাবে না।",
    }
  )
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    return sanitizeSlugInput(val);
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "ইমেইল প্রদান করুন।")
    .max(254, "ইমেইল অত্যন্ত দীর্ঘ।")
    .email("সঠিক ইমেইল ঠিকানা দিন।")
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(1, "পাসওয়ার্ড প্রদান করুন।")
    .max(200, "পাসওয়ার্ড অত্যন্ত দীর্ঘ।"),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "বর্তমান পাসওয়ার্ড প্রদান করুন।")
    .max(200, "পাসওয়ার্ড অত্যন্ত দীর্ঘ।"),
  newPassword: z
    .string()
    .min(8, "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।")
    .max(200, "নতুন পাসওয়ার্ড সর্বোচ্চ ২০০ অক্ষরের মধ্যে হতে হবে।")
    .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
      message: "নতুন পাসওয়ার্ডে কমপক্ষে একটি ইংরেজি অক্ষর এবং একটি সংখ্যা থাকতে হবে।",
    }),
});

export const createArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "শিরোনাম কমপক্ষে ৩ অক্ষরের হতে হবে।")
    .max(300, "শিরোনাম সর্বোচ্চ ৩০০ অক্ষরের মধ্যে হতে হবে।"),
  slug: optionalSlugSchema,
  excerpt: optionalTrimmedString(600),
  content: z
    .string()
    .min(1, "সংবাদের মূল বিবরণ খালি রাখা যাবে না।")
    .max(200_000, "সংবাদের বিবরণ অনুমোদিত সীমার চেয়ে বেশি।"),
  category: z.enum(CATEGORY_VALUES).default(ArticleCategory.POULTRY_NEWS),
  sourceName: z
    .string()
    .trim()
    .min(1, "সোর্সের নাম অবশ্যই দিতে হবে।")
    .max(120, "সোর্সের নাম সর্বোচ্চ ১২০ অক্ষরের মধ্যে হতে হবে।"),
  sourceUrl: optionalSourceUrlSchema,
  featuredImage: featuredImageSchema,
  imageCaption: optionalTrimmedString(300),
  photocardLine1: optionalTrimmedString(180),
  photocardLine2: optionalTrimmedString(180),
  photocardSubtitle: optionalTrimmedString(200),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  publishedAt: optionalPublishedAtSchema,
});

export const updateArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "শিরোনাম কমপক্ষে ৩ অক্ষরের হতে হবে।")
    .max(300, "শিরোনাম সর্বোচ্চ ৩০০ অক্ষরের মধ্যে হতে হবে।")
    .optional(),
  slug: optionalSlugSchema,
  excerpt: optionalTrimmedString(600),
  content: z
    .string()
    .max(200_000, "সংবাদের বিবরণ অনুমোদিত সীমার চেয়ে বেশি।")
    .optional(),
  category: z.enum(CATEGORY_VALUES).optional(),
  sourceName: z
    .string()
    .trim()
    .min(1, "সোর্সের নাম খালি রাখা যাবে না।")
    .max(120, "সোর্সের নাম সর্বোচ্চ ১২০ অক্ষরের মধ্যে হতে হবে।")
    .optional(),
  sourceUrl: optionalSourceUrlSchema,
  featuredImage: featuredImageSchema.optional(),
  imageCaption: optionalTrimmedString(300),
  photocardLine1: optionalTrimmedString(180),
  photocardLine2: optionalTrimmedString(180),
  photocardSubtitle: optionalTrimmedString(200),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  publishedAt: optionalPublishedAtSchema,
});

export const createMarketRateSchema = z.object({
  dateLabelBn: optionalTrimmedString(80),
  redEggPrice: z
    .string()
    .trim()
    .min(1, "লাল ডিমের পাইকারি দর লিখুন।")
    .max(40, "লাল ডিমের দর সর্বোচ্চ ৪০ অক্ষর।"),
  redEggRetailPrice: optionalTrimmedString(40),
  whiteEggPrice: z
    .string()
    .trim()
    .min(1, "সাদা ডিমের পাইকারি দর লিখুন।")
    .max(40, "সাদা ডিমের দর সর্বোচ্চ ৪০ অক্ষর।"),
  whiteEggRetailPrice: optionalTrimmedString(40),
  eggUnit: optionalTrimmedString(40),
  broilerPrice: z
    .string()
    .trim()
    .min(1, "ব্রয়লার মুরগির পাইকারি দর লিখুন।")
    .max(40, "ব্রয়লার দর সর্বোচ্চ ৪০ অক্ষর।"),
  broilerRetailPrice: optionalTrimmedString(40),
  sonaliPrice: z
    .string()
    .trim()
    .min(1, "সোনালী মুরগির পাইকারি দর লিখুন।")
    .max(40, "সোনালী দর সর্বোচ্চ ৪০ অক্ষর।"),
  sonaliRetailPrice: optionalTrimmedString(40),
  cockPrice: z
    .string()
    .trim()
    .min(1, "কক মুরগির পাইকারি দর লিখুন।")
    .max(40, "কক দর সর্বোচ্চ ৪০ অক্ষর।"),
  cockRetailPrice: optionalTrimmedString(40),
  chickenUnit: optionalTrimmedString(40),
  marketLocation: optionalTrimmedString(150),
  note: optionalTrimmedString(500),
});

export const updateMarketRateSchema = z.object({
  dateLabelBn: z.string().trim().min(1).max(80).optional(),
  redEggPrice: z.string().trim().min(1).max(40).optional(),
  redEggRetailPrice: z.string().trim().min(1).max(40).optional(),
  whiteEggPrice: z.string().trim().min(1).max(40).optional(),
  whiteEggRetailPrice: z.string().trim().min(1).max(40).optional(),
  eggUnit: z.string().trim().min(1).max(40).optional(),
  broilerPrice: z.string().trim().min(1).max(40).optional(),
  broilerRetailPrice: z.string().trim().min(1).max(40).optional(),
  sonaliPrice: z.string().trim().min(1).max(40).optional(),
  sonaliRetailPrice: z.string().trim().min(1).max(40).optional(),
  cockPrice: z.string().trim().min(1).max(40).optional(),
  cockRetailPrice: z.string().trim().min(1).max(40).optional(),
  chickenUnit: z.string().trim().min(1).max(40).optional(),
  marketLocation: z.string().trim().min(1).max(150).optional(),
  note: optionalTrimmedString(500),
  isActive: z.boolean().optional(),
});

export const updateSettingsSchema = z.object({
  brandName: z.string().trim().min(1, "ব্র্যান্ডের নাম দিন।").max(100).optional(),
  brandTagline: z.string().trim().min(1, "ট্যাগলাইন দিন।").max(160).optional(),
  badge1Text: z.string().trim().min(1).max(60).optional(),
  badge2Text: z.string().trim().min(1).max(60).optional(),
  badge3Text: z.string().trim().min(1).max(60).optional(),
  defaultPillText: z.string().trim().min(1).max(80).optional(),
  promoTitle: z.string().trim().min(1).max(200).optional(),
  promoDescription: z.string().trim().min(1).max(600).optional(),
  contactPhone: z.string().trim().min(1).max(40).optional(),
  contactWhatsapp: z.string().trim().min(1).max(40).optional(),
  contactLocation: z.string().trim().min(1).max(140).optional(),
});

const optionalAnalyticsStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((val) => {
      if (!val) return null;
      return val;
    });

export const trackVisitSchema = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(400)
    .refine((val) => val.startsWith("/") && !val.startsWith("//"), {
      message: "Invalid path",
    }),
  pageTitle: optionalAnalyticsStr(220),
  referrerUrl: optionalAnalyticsStr(600),
  utmSource: optionalAnalyticsStr(100),
  utmMedium: optionalAnalyticsStr(100),
  utmCampaign: optionalAnalyticsStr(120),
  hasFbclid: z.boolean().optional().default(false),
  hasGclid: z.boolean().optional().default(false),
  visitorId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  sessionId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  screenSize: optionalAnalyticsStr(32),
  viewportSize: optionalAnalyticsStr(32),
  language: optionalAnalyticsStr(32),
  timezone: optionalAnalyticsStr(64),
});

export const trackEngagementSchema = z.object({
  type: z.literal("engagement"),
  visitId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  visitorId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  sessionId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  durationSeconds: z.coerce.number().int().min(0).max(3600),
  maxScrollPct: z.coerce.number().int().min(0).max(100),
});
