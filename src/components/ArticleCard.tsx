import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { ArticleCategory } from "@prisma/client";
import { Clock, Newspaper } from "lucide-react";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { formatBengaliDate, formatReadingTimeBn } from "@/lib/bengali";
import { getArticleHref, isOptimizableImageSrc } from "@/lib/site";

export interface PublicArticleSummary {
  id: string;
  title: string;
  slug: string;
  newsNumber?: number | null;
  excerpt: string;
  category: ArticleCategory;
  sourceName: string;
  featuredImage: string;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  createdAt: Date;
}

interface ArticleCardProps {
  article: PublicArticleSummary;
  priority?: boolean;
}

export function ArticleCard({ article, priority = false }: ArticleCardProps) {
  const cat = CATEGORY_BY_KEY[article.category];
  const dateLabel = formatBengaliDate(article.publishedAt ?? article.createdAt, {
    includeWeekday: false,
  });
  const canOptimize = isOptimizableImageSrc(article.featuredImage);
  const articleHref = getArticleHref(article);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-500/50 dark:hover:shadow-lg dark:hover:shadow-black/30">
      <Link
        href={articleHref}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800"
      >
        <Image
          src={article.featuredImage}
          alt={article.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
          preload={priority ? true : undefined}
          unoptimized={!canOptimize}
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-xs backdrop-blur-xs ${cat.badgeClass}`}
        >
          {cat.labelBn}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 text-orange-700 dark:text-orange-400">
              <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
              সোর্স: {article.sourceName}
            </span>
            <span aria-hidden="true">•</span>
            <span>{dateLabel}</span>
          </div>

          <h3 className="editorial-heading text-lg font-bold leading-snug text-slate-900 group-hover:text-orange-700 dark:text-slate-100 dark:group-hover:text-orange-400">
            <Link href={articleHref}>{article.title}</Link>
          </h3>

          <p className="font-body mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            {formatReadingTimeBn(article.readingTimeMinutes)}
          </span>
          <Link
            href={articleHref}
            className="font-bold text-emerald-800 group-hover:text-orange-700 dark:text-emerald-400 dark:group-hover:text-orange-400"
          >
            বিস্তারিত পড়ুন →
          </Link>
        </div>
      </div>
    </article>
  );
}
