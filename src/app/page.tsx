import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Clock,
  Newspaper,
  TrendingUp,
  PhoneCall,
  MessageCircle,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  getActiveMarketRate,
  getHomepageArticles,
  getStudioSettings,
} from "@/lib/data";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import {
  formatBengaliDate,
  formatReadingTimeBn,
  formatTelHref,
  formatWhatsAppHref,
} from "@/lib/bengali";
import {
  FACEBOOK_PAGE_URL,
  getArticleHref,
  getSiteUrl,
  isOptimizableImageSrc,
  resolveSiteAssetUrl,
} from "@/lib/site";
import { PortalHeader } from "@/components/PortalHeader";
import { ArticleCard } from "@/components/ArticleCard";
import { PortalFooter } from "@/components/PortalFooter";
import { FacebookIcon } from "@/components/FacebookIcon";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ heroArticle, latestArticles, byCategory, unavailable }, marketRate, settings] =
    await Promise.all([
      getHomepageArticles(),
      getActiveMarketRate(),
      getStudioSettings(),
    ]);

  const siteUrl = getSiteUrl();
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: settings.brandName,
      url: siteUrl,
      logo: resolveSiteAssetUrl("/images/akhi-logo.png"),
      telephone: settings.contactPhone,
      sameAs: [FACEBOOK_PAGE_URL],
      address: {
        "@type": "PostalAddress",
        streetAddress: settings.contactLocation,
        addressLocality: "শিবগঞ্জ, চাঁপাই নবাবগঞ্জ",
        postalCode: "6340",
        addressCountry: "BD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: settings.brandName,
      url: siteUrl,
      inLanguage: "bn-BD",
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <PortalHeader
        brandName={settings.brandName}
        brandTagline={settings.brandTagline}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Lead Story + Daily Market Rate Board */}
        <section
          aria-label="প্রধান সংবাদ ও আজকের বাজারদর"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Featured Hero Card */}
          <div className="lg:col-span-8">
            {heroArticle ? (
              (() => {
                const heroHref = getArticleHref(heroArticle);
                return (
              <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <Link
                  href={heroHref}
                  className="relative block aspect-[16/9] w-full overflow-hidden bg-slate-900"
                >
                  <Image
                    src={heroArticle.featuredImage}
                    alt={heroArticle.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 800px"
                    preload
                    unoptimized={!isOptimizableImageSrc(heroArticle.featuredImage)}
                    className="object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                      শীর্ষ সংবাদ
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold shadow-sm backdrop-blur-xs ${
                        CATEGORY_BY_KEY[heroArticle.category].badgeClass
                      }`}
                    >
                      {CATEGORY_BY_KEY[heroArticle.category].labelBn}
                    </span>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-1 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                        <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                        সোর্স: {heroArticle.sourceName}
                      </span>
                      <span>
                        {formatBengaliDate(
                          heroArticle.publishedAt ?? heroArticle.createdAt
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatReadingTimeBn(heroArticle.readingTimeMinutes)}
                      </span>
                    </div>

                    <h1 className="editorial-heading text-2xl font-bold leading-snug text-slate-900 group-hover:text-orange-700 dark:text-slate-100 dark:group-hover:text-orange-400 sm:text-3xl">
                      <Link href={heroHref}>
                        {heroArticle.title}
                      </Link>
                    </h1>

                    <p className="font-body mt-3 text-[17px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {heroArticle.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Link
                      href={heroHref}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600 dark:bg-orange-600 dark:hover:bg-orange-500"
                    >
                      <span>পুরো প্রতিবেদন পড়ুন</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
                );
              })()
            ) : unavailable ? (
              <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-amber-200 bg-amber-50/70 p-10 text-center dark:border-amber-800/60 dark:bg-amber-950/30">
                <h1 className="editorial-heading text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
                  সংবাদ তথ্য সাময়িকভাবে লোড করা যাচ্ছে না
                </h1>
                <p className="font-body mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  সার্ভার বা ডেটাবেস সংযোগে সাময়িক সমস্যার কারণে প্রতিবেদনগুলো দেখানো যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর পৃষ্ঠাটি রিলোড করুন।
                </p>
                <Link
                  href="/"
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
                >
                  পুনরায় লোড করুন
                </Link>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-[#F5F4EF] p-1 shadow-xs dark:border-slate-700">
                      <Image
                        src="/images/akhi-logo.png"
                        alt={`${settings.brandName} লোগো`}
                        width={56}
                        height={56}
                        className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                      />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                        <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{settings.brandName} নিউজ ডেস্ক</span>
                      </span>
                      <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {settings.brandTagline}
                      </div>
                    </div>
                  </div>

                  <h1 className="editorial-heading pt-2 text-2xl font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-3xl">
                    নতুন পোল্ট্রি সংবাদ শীঘ্রই প্রকাশিত হচ্ছে
                  </h1>

                  <p className="font-body max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                    দেশের পোল্ট্রি শিল্পের নির্ভরযোগ্য খবর, ডিম ও মুরগির দৈনিক পাইকারি-খুচরা বাজার বিশ্লেষণ, সফল খামারিদের অভিজ্ঞতা এবং বিশেষজ্ঞ ভেটেরিনারি পরামর্শ নিয়মিত এখানে প্রকাশিত হয়।
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <Link
                    href="/category/market-rate"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#065F46] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    <TrendingUp className="h-4 w-4 text-orange-300" aria-hidden="true" />
                    <span>বাজারদর বিভাগ দেখুন</span>
                  </Link>
                  <a
                    href={FACEBOOK_PAGE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <FacebookIcon className="h-4 w-4 text-[#1877F2]" />
                    <span>ফেসবুক পেজে যুক্ত থাকুন</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Daily Market Rate Board Widget */}
          <aside
            id="market-board"
            aria-label="আজকের পাইকারি ও খুচরা বাজারদর বোর্ড"
            className="flex scroll-mt-36 flex-col overflow-hidden rounded-3xl border border-emerald-900/15 bg-white shadow-sm dark:border-emerald-800/40 dark:bg-slate-900 sm:scroll-mt-40 lg:col-span-4"
          >
            <div className="bg-[#065F46] px-5 py-4 text-white dark:bg-[#044E3B]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-orange-400" aria-hidden="true" />
                  <h2 className="editorial-heading text-lg font-bold">আজকের বাজারদর</h2>
                </div>
                <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] font-bold">
                  পাইকারি ও খুচরা
                </span>
              </div>
              {marketRate && (
                <p className="mt-1 text-xs font-medium text-emerald-100">
                  {marketRate.dateLabelBn} • {marketRate.marketLocation}
                </p>
              )}
            </div>

            {marketRate ? (
              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-4">
                  {/* Eggs */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>ডিমের বাজার</span>
                      <span>({marketRate.eggUnit})</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          label: "লাল ডিম",
                          wholesale: marketRate.redEggPrice,
                          retail: marketRate.redEggRetailPrice,
                          cardClass:
                            "border-orange-200 bg-orange-50/70 dark:border-orange-800/60 dark:bg-orange-950/35",
                          priceClass: "text-orange-700 dark:text-orange-400",
                        },
                        {
                          label: "সাদা ডিম",
                          wholesale: marketRate.whiteEggPrice,
                          retail: marketRate.whiteEggRetailPrice,
                          cardClass:
                            "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70",
                          priceClass: "text-slate-900 dark:text-slate-100",
                        },
                      ].map((egg) => (
                        <div
                          key={egg.label}
                          className={`rounded-2xl border p-3 ${egg.cardClass}`}
                        >
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {egg.label}
                          </div>
                          <div className={`mt-1 text-lg font-bold tabular-nums-bn ${egg.priceClass}`}>
                            <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              পাইকারি
                            </span>
                            ৳ {egg.wholesale}
                          </div>
                          <div className="mt-1.5 border-t border-slate-200/80 pt-1 text-sm font-bold text-emerald-800 tabular-nums-bn dark:border-slate-700/80 dark:text-emerald-400">
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              খুচরা:{" "}
                            </span>
                            ৳ {egg.retail}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Chickens */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>মুরগির বাজার</span>
                      <span>({marketRate.chickenUnit})</span>
                    </div>
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/70 dark:divide-slate-700/80 dark:border-slate-700 dark:bg-slate-800/60">
                      {[
                        {
                          label: "ব্রয়লার মুরগি",
                          wholesale: marketRate.broilerPrice,
                          retail: marketRate.broilerRetailPrice,
                          wholesaleClass: "text-emerald-800 dark:text-emerald-400",
                        },
                        {
                          label: "সোনালী মুরগি",
                          wholesale: marketRate.sonaliPrice,
                          retail: marketRate.sonaliRetailPrice,
                          wholesaleClass: "text-orange-700 dark:text-orange-400",
                        },
                        {
                          label: "কক / ককরেল",
                          wholesale: marketRate.cockPrice,
                          retail: marketRate.cockRetailPrice,
                          wholesaleClass: "text-slate-900 dark:text-slate-100",
                        },
                      ].map((bird) => (
                        <div
                          key={bird.label}
                          className="flex items-center justify-between gap-2 px-4 py-2.5"
                        >
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            {bird.label}
                          </span>
                          <div className="text-right tabular-nums-bn">
                            <div className={`text-sm font-bold ${bird.wholesaleClass}`}>
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                পাইকারি:{" "}
                              </span>
                              ৳ {bird.wholesale}
                            </div>
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                খুচরা:{" "}
                              </span>
                              ৳ {bird.retail}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {marketRate.note && (
                    <p className="rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
                      <strong>নোট:</strong> {marketRate.note}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 text-center dark:border-slate-800">
                  <Link
                    href="/category/market-rate"
                    className="text-xs font-bold text-emerald-800 hover:text-orange-700 dark:text-emerald-400 dark:hover:text-orange-400"
                  >
                    বিস্তারিত পাইকারি ও খুচরা দর দেখুন →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-between p-6 text-center">
                <div className="my-auto space-y-3 py-6">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <TrendingUp className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    আজকের বাজারদর এখনো হালনাগাদ হয়নি
                  </h3>
                  <p className="mx-auto max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    ডিম ও মুরগির দৈনিক পাইকারি ও খুচরা বাজারদর প্রকাশিত হওয়ার সাথে সাথেই এখানে প্রদর্শিত হবে।
                  </p>
                </div>
                <div className="w-full border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    href="/category/market-rate"
                    className="text-xs font-bold text-emerald-800 hover:text-orange-700 dark:text-emerald-400 dark:hover:text-orange-400"
                  >
                    বাজারদর পাতা দেখুন →
                  </Link>
                </div>
              </div>
            )}
          </aside>
        </section>

        {/* Latest News Grid */}
        {latestArticles.length > 0 && (
          <section aria-labelledby="latest-news-heading" className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-slate-200 pb-2.5 dark:border-slate-800">
              <h2
                id="latest-news-heading"
                className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl"
              >
                <span className="inline-block h-6 w-1.5 rounded-full bg-orange-600" aria-hidden="true" />
                সর্বশেষ পোল্ট্রি সংবাদ
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </section>
        )}

        {/* Akhi Poultry Farm Services Promotional Banner */}
        <section
          id="contact"
          aria-labelledby="akhi-promo-heading"
          className="scroll-mt-36 overflow-hidden rounded-3xl border border-emerald-800/20 bg-gradient-to-br from-[#065F46] via-[#064E3B] to-slate-950 text-white shadow-md dark:border-emerald-700/30 sm:scroll-mt-40"
        >
          <div className="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#F5F4EF] shadow-md">
                  <Image
                    src="/images/akhi-logo.png"
                    alt={`${settings.brandName} লোগো`}
                    width={72}
                    height={72}
                    className="h-16 w-16 object-contain sm:h-[72px] sm:w-[72px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white">
                    <span>আখি পোল্ট্রি ফার্ম সেবা</span>
                  </div>
                  <h2
                    id="akhi-promo-heading"
                    className="editorial-heading text-2xl font-bold leading-snug sm:text-3xl"
                  >
                    {settings.promoTitle}
                  </h2>
                </div>
              </div>
              <p className="font-body max-w-2xl text-base leading-relaxed text-emerald-100">
                {settings.promoDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-emerald-100">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  মানসম্মত ব্রয়লার ও সোনালী বাচ্চা
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  খামার ব্যবস্থাপনা ও ভ্যাকসিন পরামর্শ
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  পাইকারি ডিম ও মুরগি সরবরাহ
                </span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-black/20 px-3.5 py-2 text-xs font-semibold text-emerald-50">
                <MapPin className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
                <span>ঠিকানা: {settings.contactLocation}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-4 lg:flex-col">
              <a
                href={formatTelHref(settings.contactPhone)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-500"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>কল করুন: {settings.contactPhone}</span>
              </a>
              <a
                href={formatWhatsAppHref(settings.contactWhatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>হোয়াটসঅ্যাপ: {settings.contactPhone}</span>
              </a>
              <a
                href={FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#166FE5]"
              >
                <FacebookIcon className="h-4 w-4" />
                <span>ফেসবুক পেজ ভিজিট করুন</span>
              </a>
            </div>
          </div>
        </section>

        {/* Category-wise Editorial Blocks */}
        <section aria-label="বিভাগভিত্তিক সংবাদ" className="space-y-8">
          {byCategory.map(({ category: cat, articles: catArticles }) => (
            <div key={cat.key} className="space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-200 pb-2 dark:border-slate-800">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
                  <span
                    className="inline-block h-5 w-1.5 rounded-full"
                    style={{ backgroundColor: cat.accentHex }}
                    aria-hidden="true"
                  />
                  <span>{cat.labelBn}</span>
                </h2>
                <Link
                  href={`/category/${cat.slug}`}
                  className="text-xs font-bold text-orange-700 hover:underline dark:text-orange-400"
                >
                  সব {cat.labelBn} →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {catArticles.map((art) => (
                  <ArticleCard key={art.id} article={art} />
                ))}
              </div>
            </div>
          ))}
        </section>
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
