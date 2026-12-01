import type { PrismaClient } from "@prisma/client";

export const DEFAULT_PUBLIC_SETTINGS = {
  id: "default",
  brandName: "আখি পোল্ট্রি ফার্ম",
  brandTagline: "পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
  badge1Text: "বিশ্বস্ত তথ্য",
  badge2Text: "সঠিক বিশ্লেষণ",
  badge3Text: "খামারির সাফল্য",
  defaultPillText: "বিস্তারিত কমেন্টে",
  promoTitle: "আখি পোল্ট্রি ফার্ম — মানসম্মত বাচ্চা, ফিড ও খামারি সেবা",
  promoDescription:
    "একদিনের সুস্থ ব্রয়লার ও সোনালী বাচ্চা, বিশ্বস্ত ফিড পরামর্শ এবং দৈনিক পাইকারি ডিম ও মুরগি সরবরাহে আখি পোল্ট্রি ফার্ম আপনার নির্ভরযোগ্য সহযোগী।",
  contactPhone: "+8801733919156",
  contactWhatsapp: "8801733919156",
  contactLocation: "জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340",
} as const;

export async function seedPublicContent(prisma: PrismaClient) {
  await prisma.studioSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { ...DEFAULT_PUBLIC_SETTINGS },
  });
}
