import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Newspaper, ExternalLink, Calendar, ChevronRight } from "lucide-react";
import {
  getArticleBySlug,
  getRelatedArticles,
  getStudioSettings,
  getActiveMarketRate,
} from "@/lib/data";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { formatBengaliDate, formatReadingTimeBn } from "@/lib/bengali";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { PortalHeader } from "@/components/PortalHeader";
import { MarketRateTicker } from "@/components/MarketRateTicker";
import { MobileShareBar } from "@/components/MobileShareBar";
import { ArticleCard } from "@/components/ArticleCard";
import { PortalFooter } from "@/components/PortalFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
    };
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const canonicalUrl = `${siteUrl}/news/${article.slug}`;
  const ogImageUrl = article.featuredImage.startsWith("http")
    ? article.featuredImage
    : `${siteUrl}${article.featuredImage.startsWith("/") ? "" : "/"}${article.featuredImage}`;

  return {
    title: article.title,
    description: article.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonicalUrl,
      title: article.title,
      description: article.excerpt,
      siteName: "আখি পোল্ট্রি ফার্ম",
      publishedTime: (article.publishedAt ?? article.createdAt).toISOString(),
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 675,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
      images: [ogImageUrl],
    },
  };
}

export default async function SingleArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const [relatedArticles, settings, marketRate] = await Promise.all([
    getRelatedArticles(article.id, article.category, 3),
    getStudioSettings(),
    getActiveMarketRate(),
  ]);

  const cat = CATEGORY_BY_KEY[article.category];
  const dateLabelBn = formatBengaliDate(
    article.publishedAt ?? article.createdAt,
    { includeWeekday: true }
  );
  const safeHtml = sanitizeArticleHtml(article.content);
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const articleUrl = `${siteUrl}/news/${article.slug}`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-16 sm:pb-0">
      <PortalHeader
        activeCategorySlug={cat.slug}
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />

      <MarketRateTicker rate={marketRate} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Breadcrumb */}
        <nav
          aria-label="ব্রেডক্রাম্ব"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500"
        >
          <Link href="/" className="hover:text-orange-700">
            প্রচ্ছদ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href={`/category/${cat.slug}`} className="hover:text-orange-700">
            {cat.labelBn}
          </Link>
        </nav>

        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5 sm:p-8">
            {/* Category + Source Attribution */}
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/category/${cat.slug}`}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${cat.badgeClass}`}
              >
                {cat.labelBn}
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">
                <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                সোর্স: {article.sourceName}
              </span>
            </div>

            {/* Editorial Headline */}
            <h1 className="editorial-heading text-2xl font-bold leading-snug text-slate-900 sm:text-4xl">
              {article.title}
            </h1>

            {/* Meta Info & Desktop Share */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-slate-100 py-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-orange-600" aria-hidden="true" />
                  {dateLabelBn}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  {formatReadingTimeBn(article.readingTimeMinutes)}
                </span>
              </div>

              <MobileShareBar title={article.title} url={articleUrl} />
            </div>

            {/* Featured Image */}
            <figure className="mt-6">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.featuredImage}
                  alt={article.title}
                  width={1200}
                  height={750}
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
              </div>
              {article.imageCaption && (
                <figcaption className="mt-2 text-center text-xs font-medium text-slate-500">
                  {article.imageCaption}
                </figcaption>
              )}
            </figure>

            {/* Lead Excerpt Callout */}
            <p className="font-body mt-6 rounded-2xl border-l-4 border-emerald-700 bg-emerald-50/60 px-4 py-3 text-[17px] font-medium leading-relaxed text-slate-800 sm:text-[18px]">
              {article.excerpt}
            </p>

            {/* Formatted Article Body (Sanitized HTML, 17-18px Noto Sans Bengali) */}
            <div
              className="article-prose mt-6"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />

            {/* Source Attribution & Original Source Link */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-sm font-semibold text-slate-700">
                তথ্যসূত্র:{" "}
                <span className="font-bold text-orange-700">
                  {article.sourceName}
                </span>
              </div>

              {article.sourceUrl && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50"
                >
                  <span>মূল সোর্স পড়ুন</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </article>

        {/* Related News Section */}
        {relatedArticles.length > 0 && (
          <section aria-labelledby="related-news-heading" className="mt-10 space-y-4">
            <h2
              id="related-news-heading"
              className="flex items-center gap-2 text-xl font-bold text-slate-900"
            >
              <span className="inline-block h-6 w-1.5 rounded-full bg-emerald-700" aria-hidden="true" />
              <span>আরও পড়ুন</span>
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {relatedArticles.map((rel) => (
                <ArticleCard key={rel.id} article={rel} />
              ))}
            </div>
          </section>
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
