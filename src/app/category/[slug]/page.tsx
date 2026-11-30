import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY_BY_SLUG } from "@/lib/categories";
import {
  getActiveMarketRate,
  getPaginatedPublishedArticles,
  getStudioSettings,
} from "@/lib/data";
import { getSiteUrl } from "@/lib/site";
import { PortalHeader } from "@/components/PortalHeader";
import { MarketRateTicker } from "@/components/MarketRateTicker";
import { ArticleCard } from "@/components/ArticleCard";
import { Pagination } from "@/components/Pagination";
import { PortalFooter } from "@/components/PortalFooter";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = CATEGORY_BY_SLUG[slug];
  if (!cat) return { title: "বিভাগ পাওয়া যায়নি" };

  const canonicalUrl = `${getSiteUrl()}/category/${cat.slug}`;
  return {
    title: cat.labelBn,
    description: cat.descriptionBn,
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ slug }, { page: pageParam }] = await Promise.all([params, searchParams]);
  const cat = CATEGORY_BY_SLUG[slug];
  if (!cat) {
    notFound();
  }

  const parsedPage = Number.parseInt(pageParam || "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [paginated, marketRate, settings] = await Promise.all([
    getPaginatedPublishedArticles({
      category: cat.key,
      page: currentPage,
      pageSize: 12,
    }),
    getActiveMarketRate(),
    getStudioSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <PortalHeader
        activeCategorySlug={cat.slug}
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />
      <MarketRateTicker rate={marketRate} />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-7 w-2 rounded-full"
              style={{ backgroundColor: cat.accentHex }}
              aria-hidden="true"
            />
            <h1 className="editorial-heading text-2xl font-bold text-slate-900 sm:text-3xl">
              {cat.labelBn}
            </h1>
          </div>
          <p className="font-body mt-2 text-base text-slate-600">
            {cat.descriptionBn}
          </p>
        </div>

        {paginated.articles.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-600">
              এই বিভাগে এখনো কোনো সংবাদ প্রকাশিত হয়নি।
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
            >
              প্রচ্ছদে ফিরে যান
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paginated.articles.map((article, idx) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  priority={idx === 0}
                />
              ))}
            </div>

            <Pagination
              currentPage={paginated.page}
              totalPages={paginated.totalPages}
              basePath={`/category/${cat.slug}`}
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
