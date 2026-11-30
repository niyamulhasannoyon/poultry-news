import React from "react";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMarketRate, getStudioSettings } from "@/lib/data";
import { AdminNav } from "@/components/AdminNav";
import {
  PhotocardStudio,
  type StudioArticleOption,
} from "@/components/PhotocardStudio";
import { formatBengaliDate } from "@/lib/bengali";

export const dynamic = "force-dynamic";

const STUDIO_ARTICLE_SELECT = {
  id: true,
  title: true,
  photocardLine1: true,
  photocardLine2: true,
  photocardSubtitle: true,
  sourceName: true,
  featuredImage: true,
  publishedAt: true,
  createdAt: true,
} as const;

export default async function PhotocardStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ articleId?: string; template?: string }>;
}) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { articleId, template } = await searchParams;

  const [requestedArticle, recentArticles, marketRate, settings] = await Promise.all([
    articleId
      ? prisma.article.findUnique({
          where: { id: articleId },
          select: STUDIO_ARTICLE_SELECT,
        })
      : Promise.resolve(null),
    prisma.article.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 50,
      select: STUDIO_ARTICLE_SELECT,
    }),
    getActiveMarketRate(),
    getStudioSettings(),
  ]);

  const mergedArticles = requestedArticle
    ? [
        requestedArticle,
        ...recentArticles.filter((item) => item.id !== requestedArticle.id),
      ]
    : recentArticles;

  const serializedArticles: StudioArticleOption[] = mergedArticles.map((a) => ({
    ...a,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  }));

  const initialMarketData = {
    priceMode: "both" as const,
    dateLabelBn: marketRate?.dateLabelBn || formatBengaliDate(new Date()),
    marketLocation:
      marketRate?.marketLocation || "তেজগাঁও, কাপ্তানবাজার ও সারাদেশের গড়",
    redEggPrice: marketRate?.redEggPrice || "১১.৫০",
    redEggRetailPrice: marketRate?.redEggRetailPrice || "১২.৫০",
    whiteEggPrice: marketRate?.whiteEggPrice || "১১.০০",
    whiteEggRetailPrice: marketRate?.whiteEggRetailPrice || "১২.০০",
    eggUnit: marketRate?.eggUnit || "টাকা / পিস",
    broilerPrice: marketRate?.broilerPrice || "১৭৫ - ১৮০",
    broilerRetailPrice: marketRate?.broilerRetailPrice || "১৯৫ - ২০০",
    sonaliPrice: marketRate?.sonaliPrice || "২৯৫ - ৩১০",
    sonaliRetailPrice: marketRate?.sonaliRetailPrice || "৩২০ - ৩৩৫",
    cockPrice: marketRate?.cockPrice || "২৬০ - ২৭৫",
    cockRetailPrice: marketRate?.cockRetailPrice || "২৮৫ - ৩০০",
    chickenUnit: marketRate?.chickenUnit || "টাকা / কেজি",
    note: marketRate?.note || "",
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            ফটোকার্ড জেনারেটর স্টুডিও
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            ফেসবুকের জন্য হাই-রেজোলিউশন (2x PNG) এডিটোরিয়াল ফটোকার্ড ও আজকের বাজারদর কার্ড তৈরি করুন।
          </p>
        </div>

        <PhotocardStudio
          articles={serializedArticles}
          initialArticleId={articleId}
          initialTemplate={template === "market-rate" ? "market-rate" : "news"}
          latestMarketRate={initialMarketData}
          initialBrand={{
            brandName: settings.brandName,
            badge1Text: settings.badge1Text,
            badge2Text: settings.badge2Text,
            badge3Text: settings.badge3Text,
            defaultPillText: settings.defaultPillText,
          }}
        />
      </main>
    </div>
  );
}
