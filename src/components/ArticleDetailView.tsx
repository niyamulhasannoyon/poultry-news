import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Article, StudioSettings } from "@prisma/client";
import {
  Clock,
  Newspaper,
  ExternalLink,
  Calendar,
  ChevronRight,
  Eye,
  Edit3,
} from "lucide-react";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { formatBengaliDate, formatReadingTimeBn } from "@/lib/bengali";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import {
  getArticleUrl,
  getSiteUrl,
  isOptimizableImageSrc,
  resolveSiteAssetUrl,
} from "@/lib/site";
import { PortalHeader } from "@/components/PortalHeader";
import { MobileShareBar } from "@/components/MobileShareBar";
import {
  ArticleCard,
  type PublicArticleSummary,
} from "@/components/ArticleCard";
import { PortalFooter } from "@/components/PortalFooter";

interface ArticleDetailViewProps {
  article: Article;
  relatedArticles: PublicArticleSummary[];
  settings: StudioSettings;
  isPreview?: boolean;
}

export function ArticleDetailView({
  article,
  relatedArticles,
  settings,
  isPreview = false,
}: ArticleDetailViewProps) {
  const cat = CATEGORY_BY_KEY[article.category];
  const dateLabelBn = formatBengaliDate(
    article.publishedAt ?? article.createdAt,
    { includeWeekday: true }
  );
  const safeHtml = sanitizeArticleHtml(article.content);
  const siteUrl = getSiteUrl();
  const articleUrl = getArticleUrl(article);
  const ogImageUrl = resolveSiteAssetUrl(article.featuredImage);
  const publishedIso = (article.publishedAt ?? article.createdAt).toISOString();
  const modifiedIso = article.updatedAt.toISOString();
  const canOptimize = isOptimizableImageSrc(article.featuredImage);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: article.title,
      description: article.excerpt,
      image: [ogImageUrl],
      datePublished: publishedIso,
      dateModified: modifiedIso,
      inLanguage: "bn-BD",
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": articleUrl,
      },
      author: {
        "@type": "Organization",
        name: article.sourceName,
      },
      publisher: {
        "@type": "Organization",
        name: settings.brandName,
        logo: {
          "@type": "ImageObject",
          url: resolveSiteAssetUrl("/images/akhi-logo.png"),
        },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "প্রচ্ছদ",
          item: siteUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: cat.labelBn,
          item: `${siteUrl}/category/${cat.slug}`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: article.title,
          item: articleUrl,
        },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-16 dark:bg-[#0B1120] sm:pb-0">
      {!isPreview && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}

      {isPreview && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-100 px-4 py-2.5 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/80 dark:text-amber-100"
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 text-xs font-bold sm:text-sm">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-amber-800 dark:text-amber-300" aria-hidden="true" />
              <span>
                {article.published
                  ? "অ্যাডমিন প্রিভিউ মোড (প্রকাশিত সংবাদ)"
                  : "খসড়া প্রিভিউ (অপ্রকাশিত) — এই সংবাদটি এখনো সাধারণ পাঠকদের জন্য উন্মুক্ত নয়"}
              </span>
            </div>
            <Link
              href={`/admin/articles/${article.id}/edit`}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-1 text-xs font-bold text-white hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>সম্পাদনায় ফিরুন</span>
            </Link>
          </div>
        </div>
      )}

      <PortalHeader
        activeCategorySlug={cat.slug}
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Breadcrumb */}
        <nav
          aria-label="ব্রেডক্রাম্ব"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400"
        >
          <Link href="/" className="hover:text-orange-700 dark:hover:text-orange-400">
            প্রচ্ছদ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href={`/category/${cat.slug}`} className="hover:text-orange-700 dark:hover:text-orange-400">
            {cat.labelBn}
          </Link>
        </nav>

        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="p-5 sm:p-8">
            {/* Category + Source Attribution */}
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/category/${cat.slug}`}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${cat.badgeClass}`}
              >
                {cat.labelBn}
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800 dark:border-orange-800/70 dark:bg-orange-950/60 dark:text-orange-300">
                <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                সোর্স: {article.sourceName}
              </span>
            </div>

            {/* Editorial Headline */}
            <h1 className="editorial-heading text-2xl font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-4xl">
              {article.title}
            </h1>

            {/* Meta Info & Desktop Share */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-slate-100 py-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  {dateLabelBn}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  {formatReadingTimeBn(article.readingTimeMinutes)}
                </span>
              </div>

              <MobileShareBar title={article.title} url={articleUrl} />
            </div>

            {/* Featured Image */}
            <figure className="mt-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                <Image
                  src={article.featuredImage}
                  alt={article.title}
                  fill
                  sizes="(max-width: 896px) 100vw, 840px"
                  preload
                  unoptimized={!canOptimize}
                  className="object-cover"
                />
              </div>
              {article.imageCaption && (
                <figcaption className="mt-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  {article.imageCaption}
                </figcaption>
              )}
            </figure>

            {/* Lead Excerpt Callout */}
            <p className="font-body mt-6 rounded-2xl border-l-4 border-emerald-700 bg-emerald-50/60 px-4 py-3 text-[17px] font-medium leading-relaxed text-slate-800 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-slate-200 sm:text-[18px]">
              {article.excerpt}
            </p>

            {/* Formatted Article Body (Sanitized HTML, 17-18px Noto Sans Bengali) */}
            <div
              className="article-prose mt-6"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />

            {/* Source Attribution & Original Source Link */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/70">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                তথ্যসূত্র:{" "}
                <span className="font-bold text-orange-700 dark:text-orange-400">
                  {article.sourceName}
                </span>
              </div>

              {article.sourceUrl && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 dark:border-orange-500/40 dark:bg-slate-900 dark:text-orange-300 dark:hover:bg-orange-950/40"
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
              className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              <span
                className="inline-block h-6 w-1.5 rounded-full bg-emerald-700 dark:bg-emerald-500"
                aria-hidden="true"
              />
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
