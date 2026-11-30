import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  getPaginatedPublishedArticles,
  getStudioSettings,
} from "@/lib/data";
import { PortalHeader } from "@/components/PortalHeader";
import { ArticleCard } from "@/components/ArticleCard";
import { Pagination } from "@/components/Pagination";
import { PortalFooter } from "@/components/PortalFooter";
import { toBengaliNumber } from "@/lib/bengali";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const { q = "" } = await searchParams;
  const trimmed = q.trim();

  return {
    title: trimmed ? `“${trimmed}” অনুসন্ধান` : "সংবাদ অনুসন্ধান",
    description:
      "আখি পোল্ট্রি ফার্ম পোর্টালে পোল্ট্রি সংবাদ ও দৈনিক বাজারদর অনুসন্ধান করুন।",
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q = "", page: pageParam = "1" } = await searchParams;
  const trimmed = q.trim();
  const parsedPage = Number.parseInt(pageParam, 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [paginated, settings] = await Promise.all([
    getPaginatedPublishedArticles({
      query: trimmed || undefined,
      page: currentPage,
      pageSize: 12,
    }),
    getStudioSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <PortalHeader
        initialQuery={trimmed}
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Search className="h-5 w-5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <h1 className="editorial-heading text-xl font-bold sm:text-2xl">
              {trimmed
                ? `“${trimmed}” অনুসন্ধানের ফলাফল (${toBengaliNumber(paginated.total)}টি)`
                : "সংবাদ অনুসন্ধান"}
            </h1>
          </div>

          <search className="mt-4 max-w-xl">
            <form action="/search" method="GET" className="flex gap-2">
              <label htmlFor="search-page-input" className="visually-hidden">
                সংবাদ খুঁজুন
              </label>
              <input
                id="search-page-input"
                type="search"
                name="q"
                defaultValue={trimmed}
                enterKeyHint="search"
                placeholder="যেমন: ব্রয়লার, ডিম, সোনালী, ভ্যাকসিন..."
                className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
              >
                খুঁজুন
              </button>
            </form>
          </search>
        </div>

        {paginated.articles.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
              {paginated.unavailable
                ? "অনুসন্ধান সেবা সাময়িকভাবে অনুপলব্ধ। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"
                : "দুঃখিত, এই বিষয়ে কোনো সংবাদ পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখুন।"}
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              {paginated.unavailable ? "প্রচ্ছদে ফিরে যান" : "সব সংবাদ দেখুন"}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paginated.articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            <Pagination
              currentPage={paginated.page}
              totalPages={paginated.totalPages}
              basePath="/search"
              queryParams={trimmed ? { q: trimmed } : undefined}
            />
          </>
        )}
      </main>

      <PortalFooter
        brandName={settings.brandName}
        contactPhone={settings.contactPhone}
        contactWhatsapp={settings.contactWhatsapp}
        contactLocation={settings.contactLocation}
      />
    </div>
  );
}
