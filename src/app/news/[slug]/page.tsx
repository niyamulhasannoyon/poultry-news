import React from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getArticleBySlug,
  getRelatedArticles,
  getStudioSettings,
} from "@/lib/data";
import { getArticleHref } from "@/lib/site";
import { buildArticleMetadata } from "@/lib/article-metadata";
import { ArticleDetailView } from "@/components/ArticleDetailView";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const articles = await prisma.article.findMany({
      where: { published: true, newsNumber: null },
      select: { slug: true },
      orderBy: [{ publishedAt: "desc" }],
      take: 50,
    });
    return articles.map((article) => ({ slug: article.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  let article: Awaited<ReturnType<typeof getArticleBySlug>> = null;
  try {
    article = await getArticleBySlug(slug);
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

  if (article.newsNumber !== null) {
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
