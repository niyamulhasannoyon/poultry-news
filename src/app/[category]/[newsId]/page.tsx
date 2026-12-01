import React from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getArticleByNewsNumber,
  getRelatedArticles,
  getStudioSettings,
} from "@/lib/data";
import { CATEGORY_BY_KEY, CATEGORY_BY_SLUG } from "@/lib/categories";
import { getArticleHref } from "@/lib/site";
import { buildArticleMetadata } from "@/lib/article-metadata";
import { ArticleDetailView } from "@/components/ArticleDetailView";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

function parseValidCategoryAndNewsId(
  category: string,
  newsId: string
): number | null {
  if (!CATEGORY_BY_SLUG[category] || !/^\d+$/.test(newsId)) {
    return null;
  }
  const newsNumber = Number(newsId);
  if (!Number.isSafeInteger(newsNumber) || newsNumber <= 0) {
    return null;
  }
  return newsNumber;
}

export async function generateStaticParams() {
  try {
    const articles = await prisma.article.findMany({
      where: { published: true, newsNumber: { not: null } },
      select: { category: true, newsNumber: true },
      orderBy: [{ publishedAt: "desc" }],
      take: 50,
    });
    return articles
      .filter(
        (a): a is { category: typeof a.category; newsNumber: number } =>
          a.newsNumber !== null
      )
      .map((article) => ({
        category: CATEGORY_BY_KEY[article.category].slug,
        newsId: String(article.newsNumber),
      }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; newsId: string }>;
}): Promise<Metadata> {
  const { category, newsId } = await params;
  const newsNumber = parseValidCategoryAndNewsId(category, newsId);
  if (newsNumber === null) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
    };
  }

  let article: Awaited<ReturnType<typeof getArticleByNewsNumber>> = null;
  try {
    article = await getArticleByNewsNumber(newsNumber);
  } catch (error) {
    console.error("Failed to generate article metadata:", error);
  }
  if (!article) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
    };
  }

  return buildArticleMetadata(article);
}

export default async function CategoryNewsArticlePage({
  params,
}: {
  params: Promise<{ category: string; newsId: string }>;
}) {
  const { category, newsId } = await params;
  const newsNumber = parseValidCategoryAndNewsId(category, newsId);
  if (newsNumber === null) {
    notFound();
  }

  const article = await getArticleByNewsNumber(newsNumber);
  if (!article) {
    notFound();
  }

  const currentCategorySlug = CATEGORY_BY_KEY[article.category].slug;
  if (currentCategorySlug !== category) {
    permanentRedirect(getArticleHref(article));
  }

  const [relatedArticles, settings] = await Promise.all([
    getRelatedArticles(article.id, article.category, 3),
    getStudioSettings(),
  ]);

  return (
    <ArticleDetailView
      article={article}
      relatedArticles={relatedArticles}
      settings={settings}
    />
  );
}
