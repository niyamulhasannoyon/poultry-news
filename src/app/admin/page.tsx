import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle, TrendingUp, Image as ImageIcon } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMarketRate } from "@/lib/data";
import { AdminNav } from "@/components/AdminNav";
import {
  AdminArticleList,
  type AdminArticleRow,
} from "@/components/AdminArticleList";
import { toBengaliNumber } from "@/lib/bengali";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [articles, activeRate] = await Promise.all([
    prisma.article.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        category: true,
        sourceName: true,
        featuredImage: true,
        published: true,
        featured: true,
        publishedAt: true,
        createdAt: true,
      },
    }),
    getActiveMarketRate(),
  ]);

  const serialized: AdminArticleRow[] = articles.map((a) => ({
    ...a,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  }));

  const totalCount = articles.length;
  const publishedCount = articles.filter((a) => a.published).length;
  const draftCount = totalCount - publishedCount;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminNav adminName={session.name} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Top Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              সংবাদ ব্যবস্থাপনা ড্যাশবোর্ড
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              পোল্ট্রি নিউজ তৈরি, প্রকাশনা, বাজারদর আপডেট এবং ফেসবুক ফটোকার্ড পরিচালনা করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/market-rates"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>বাজারদর আপডেট</span>
            </Link>
            <Link
              href="/admin/photocard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <ImageIcon className="h-4 w-4 text-orange-600" aria-hidden="true" />
              <span>ফটোকার্ড স্টুডিও</span>
            </Link>
            <Link
              href="/admin/articles/new"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-700"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>নতুন সংবাদ লিখুন</span>
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-500">মোট সংবাদ</div>
            <div className="mt-1 text-3xl font-bold text-slate-900 tabular-nums-bn">
              {toBengaliNumber(totalCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
            <div className="text-xs font-bold text-emerald-800">প্রকাশিত</div>
            <div className="mt-1 text-3xl font-bold text-emerald-900 tabular-nums-bn">
              {toBengaliNumber(publishedCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-500">খসড়া (Draft)</div>
            <div className="mt-1 text-3xl font-bold text-slate-700 tabular-nums-bn">
              {toBengaliNumber(draftCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 shadow-xs">
            <div className="text-xs font-bold text-orange-900">
              আজকের ব্রয়লার / লাল ডিম
            </div>
            <div className="mt-1 text-lg font-bold text-orange-700 tabular-nums-bn">
              {activeRate
                ? `৳${activeRate.broilerPrice} | ডিম ৳${activeRate.redEggPrice}`
                : "তথ্য নেই"}
            </div>
          </div>
        </div>

        <AdminArticleList articles={serialized} siteUrl={siteUrl} />
      </main>
    </div>
  );
}
