import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMarketRate, getStudioSettings } from "@/lib/data";
import { AdminNav } from "@/components/AdminNav";
import {
  PhotocardStudio,
  type StudioArticleOption,
} from "@/components/PhotocardStudio";
import { formatBengaliDate } from "@/lib/bengali";

export const dynamic = "force-dynamic";

export default async function PhotocardStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ articleId?: string; template?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { articleId, template } = await searchParams;

  const [articles, marketRate, settings] = await Promise.all([
    prisma.article.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        photocardLine1: true,
        photocardLine2: true,
        photocardSubtitle: true,
        sourceName: true,
        featuredImage: true,
        publishedAt: true,
        createdAt: true,
      },
    }),
    getActiveMarketRate(),
    getStudioSettings(),
  ]);

  const serializedArticles: StudioArticleOption[] = articles.map((a) => ({
    ...a,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  }));

  const initialMarketData = {
    dateLabelBn: marketRate?.dateLabelBn || formatBengaliDate(new Date()),
    marketLocation:
      marketRate?.marketLocation || "ঢাকা ও সারাদেশের পাইকারি গড়",
    redEggPrice: marketRate?.redEggPrice || "১১.৫০",
    whiteEggPrice: marketRate?.whiteEggPrice || "১১.০০",
    eggUnit: marketRate?.eggUnit || "টাকা / পিস",
    broilerPrice: marketRate?.broilerPrice || "১৭৫ - ১৮০",
    sonaliPrice: marketRate?.sonaliPrice || "২৯৫ - ৩১০",
    cockPrice: marketRate?.cockPrice || "২৬০ - ২৭৫",
    chickenUnit: marketRate?.chickenUnit || "টাকা / কেজি",
    note: marketRate?.note || "",
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-slate-900">
            ফটোকার্ড জেনারেটর স্টুডিও
          </h1>
          <p className="mt-1 text-sm text-slate-600">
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
