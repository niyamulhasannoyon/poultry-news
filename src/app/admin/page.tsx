import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle, TrendingUp, Image as ImageIcon, BarChart3 } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { getVerifiedAdminSession } from "@/lib/auth";
import { getDhakaStartOfTodayUtc } from "@/lib/analytics-data";
import { prisma } from "@/lib/prisma";
import { getActiveMarketRate } from "@/lib/data";
import { getSiteUrl } from "@/lib/site";
import { AdminNav } from "@/components/AdminNav";
import {
  AdminArticleList,
  type AdminArticleRow,
} from "@/components/AdminArticleList";
import { Pagination } from "@/components/Pagination";
import { toBengaliNumber } from "@/lib/bengali";

export const dynamic = "force-dynamic";

const ADMIN_PAGE_SIZE = 20;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { page: pageParam = "1", status: statusParam = "all", q: qParam = "" } =
    await searchParams;

  const statusFilter: "all" | "published" | "draft" =
    statusParam === "published" || statusParam === "draft" ? statusParam : "all";
  const query = qParam.trim();
  const parsedPage = Number.parseInt(pageParam, 10);
  const requestedPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const listWhere: Prisma.ArticleWhereInput = {
    ...(statusFilter === "published"
      ? { published: true }
      : statusFilter === "draft"
        ? { published: false }
        : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { sourceName: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const todayStart = getDhakaStartOfTodayUtc();
  const activeCutoff = new Date(Date.now() - 15 * 60 * 1000);

  const [
    totalCount,
    publishedCount,
    filteredCount,
    activeRate,
    todayVisitsCount,
    totalVisitsCount,
    todayUniqueRows,
    activeNowRows,
  ] = await Promise.all([
    prisma.article.count(),
    prisma.article.count({ where: { published: true } }),
    prisma.article.count({ where: listWhere }),
    getActiveMarketRate(),
    prisma.pageVisit.count({ where: { visitedAt: { gte: todayStart } } }),
    prisma.pageVisit.count(),
    prisma.$queryRaw<Array<{ cnt: number }>>`
      SELECT COUNT(DISTINCT visitor_id)::int AS cnt
      FROM page_visits
      WHERE visited_at >= ${todayStart}
    `,
    prisma.$queryRaw<Array<{ cnt: number }>>`
      SELECT COUNT(DISTINCT visitor_id)::int AS cnt
      FROM page_visits
      WHERE visited_at >= ${activeCutoff}
    `,
  ]);

  const todayUniqueCount = todayUniqueRows[0]?.cnt ?? 0;
  const activeNowCount = activeNowRows[0]?.cnt ?? 0;

  const totalPages = Math.max(1, Math.ceil(filteredCount / ADMIN_PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const articles = await prisma.article.findMany({
    where: listWhere,
    orderBy: [{ createdAt: "desc" }],
    skip: (currentPage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    select: {
      id: true,
      title: true,
      slug: true,
      newsNumber: true,
      excerpt: true,
      category: true,
      sourceName: true,
      featuredImage: true,
      published: true,
      featured: true,
      publishedAt: true,
      createdAt: true,
    },
  });

  const serialized: AdminArticleRow[] = articles.map((a) => ({
    ...a,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  }));

  const draftCount = totalCount - publishedCount;
  const siteUrl = getSiteUrl();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Top Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              সংবাদ ব্যবস্থাপনা ড্যাশবোর্ড
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              পোল্ট্রি নিউজ তৈরি, প্রকাশনা, বাজারদর আপডেট এবং ফেসবুক ফটোকার্ড পরিচালনা করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/market-rates"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>বাজারদর আপডেট</span>
            </Link>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <BarChart3 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>ভিজিটর বিশ্লেষণ</span>
            </Link>
            <Link
              href="/admin/photocard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <ImageIcon className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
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
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">মোট সংবাদ</div>
            <div className="mt-1 text-3xl font-bold text-slate-900 tabular-nums-bn dark:text-slate-100">
              {toBengaliNumber(totalCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">প্রকাশিত</div>
            <div className="mt-1 text-3xl font-bold text-emerald-900 tabular-nums-bn dark:text-emerald-200">
              {toBengaliNumber(publishedCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">খসড়া (Draft)</div>
            <div className="mt-1 text-3xl font-bold text-slate-700 tabular-nums-bn dark:text-slate-200">
              {toBengaliNumber(draftCount)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              আজকের ব্রয়লার / লাল ডিম
            </div>
            <div className="mt-1 text-base font-bold text-emerald-800 tabular-nums-bn dark:text-emerald-300">
              {activeRate
                ? `৳${activeRate.broilerPrice} | ডিম ৳${activeRate.redEggPrice}`
                : "তথ্য নেই"}
            </div>
          </div>

          <div className="col-span-2 rounded-2xl border border-orange-200 bg-orange-50/70 p-4 shadow-xs dark:border-orange-800/60 dark:bg-orange-950/40 lg:col-span-1">
            <div className="flex items-center justify-between text-xs font-bold text-orange-900 dark:text-orange-200">
              <span>আজকের ভিজিট / মোট</span>
              <Link
                href="/admin/analytics"
                className="underline hover:text-orange-700 dark:hover:text-orange-300"
              >
                বিস্তারিত →
              </Link>
            </div>
            <div className="mt-1 text-2xl font-bold text-orange-700 tabular-nums-bn dark:text-orange-300">
              {toBengaliNumber(todayVisitsCount)}{" "}
              <span className="text-sm font-semibold text-orange-900/75 dark:text-orange-200/75">
                / {toBengaliNumber(totalVisitsCount)}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-orange-900/80 tabular-nums-bn dark:text-orange-200/80">
              <span>ইউনিক: {toBengaliNumber(todayUniqueCount)}</span>
              <span>•</span>
              <span>লাইভ: {toBengaliNumber(activeNowCount)} জন</span>
            </div>
          </div>
        </div>

        <AdminArticleList
          key={`${statusFilter}:${query}`}
          articles={serialized}
          siteUrl={siteUrl}
          initialStatus={statusFilter}
          initialQuery={query}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          basePath="/admin"
          queryParams={{
            status: statusFilter !== "all" ? statusFilter : undefined,
            q: query || undefined,
          }}
        />
      </main>
    </div>
  );
}
