import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY_BY_SLUG } from "@/lib/categories";
import {
  getActiveMarketRate,
  getPaginatedPublishedArticles,
  getRecentMarketRates,
  getStudioSettings,
} from "@/lib/data";
import { getSiteUrl } from "@/lib/site";
import { PortalHeader } from "@/components/PortalHeader";
import { MarketRateShowcase } from "@/components/MarketRateShowcase";
import { ArticleCard } from "@/components/ArticleCard";
import { Pagination } from "@/components/Pagination";
import { PortalFooter } from "@/components/PortalFooter";

export const revalidate = 60;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const [{ slug }, { page: pageParam }] = await Promise.all([params, searchParams]);
  const cat = CATEGORY_BY_SLUG[slug];
  if (!cat) return { title: "বিভাগ পাওয়া যায়নি" };

  const parsedPage = Number.parseInt(pageParam || "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;
  const siteUrl = getSiteUrl();
  const canonicalUrl =
    currentPage > 1
      ? `${siteUrl}/category/${cat.slug}?page=${currentPage}`
      : `${siteUrl}/category/${cat.slug}`;
  const ogTitle =
    currentPage > 1
      ? `${cat.labelBn} (পৃষ্ঠা ${currentPage}) | আখি পোল্ট্রি ফার্ম`
      : `${cat.labelBn} | আখি পোল্ট্রি ফার্ম`;

  return {
    title: currentPage > 1 ? `${cat.labelBn} (পৃষ্ঠা ${currentPage})` : cat.labelBn,
    description: cat.descriptionBn,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      url: canonicalUrl,
      siteName: "আখি পোল্ট্রি ফার্ম",
      title: ogTitle,
      description: cat.descriptionBn,
      images: [
        {
          url: "/images/akhi-logo-og.png",
          width: 1200,
          height: 630,
          alt: cat.labelBn,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: cat.descriptionBn,
      images: ["/images/akhi-logo-og.png"],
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

  if (cat.key === "MARKET_RATE") {
    const [activeRate, rateHistory, settings] = await Promise.all([
      getActiveMarketRate(),
      getRecentMarketRates(10),
      getStudioSettings(),
    ]);

    return (
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
        <PortalHeader
          activeCategorySlug={cat.slug}
          brandName={settings.brandName}
          brandTagline={settings.brandTagline}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <MarketRateShowcase
            activeRate={activeRate}
            history={rateHistory}
            settings={settings}
          />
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

  const parsedPage = Number.parseInt(pageParam || "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [paginated, settings] = await Promise.all([
    getPaginatedPublishedArticles({
      category: cat.key,
      page: currentPage,
      pageSize: 12,
    }),
    getStudioSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <PortalHeader
        activeCategorySlug={cat.slug}
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-7 w-2 rounded-full"
              style={{ backgroundColor: cat.accentHex }}
              aria-hidden="true"
            />
            <h1 className="editorial-heading text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
              {cat.labelBn}
            </h1>
          </div>
          <p className="font-body mt-2 text-base text-slate-600 dark:text-slate-300">
            {cat.descriptionBn}
          </p>
        </div>

        {paginated.articles.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
              {paginated.unavailable
                ? "সার্ভার থেকে এই বিভাগের সংবাদ সাময়িকভাবে লোড করা যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"
                : "এই বিভাগে এখনো কোনো সংবাদ প্রকাশিত হয়নি।"}
            </p>
            <Link
              href={paginated.unavailable ? `/category/${cat.slug}` : "/"}
              className="mt-4 inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
            >
              {paginated.unavailable ? "পুনরায় চেষ্টা করুন" : "প্রচ্ছদে ফিরে যান"}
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
