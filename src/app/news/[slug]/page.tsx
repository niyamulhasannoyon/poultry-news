import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getArticleBySlug,
  getRelatedArticles,
  getStudioSettings,
  getActiveMarketRate,
} from "@/lib/data";
import { getSiteUrl, resolveSiteAssetUrl } from "@/lib/site";
import { ArticleDetailView } from "@/components/ArticleDetailView";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const articles = await prisma.article.findMany({
      where: { published: true },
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
  const article = await getArticleBySlug(slug);
  if (!article) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/news/${article.slug}`;
  const ogImageUrl = resolveSiteAssetUrl(article.featuredImage);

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
      modifiedTime: article.updatedAt.toISOString(),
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

  return (
    <ArticleDetailView
      article={article}
      relatedArticles={relatedArticles}
      settings={settings}
      marketRate={marketRate}
    />
  );
}
