import type { MetadataRoute } from "next";
import type { ArticleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CATEGORIES } from "@/lib/categories";
import { getArticleUrl, getSiteUrl } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  let articles: Array<{
    slug: string;
    newsNumber: number | null;
    category: ArticleCategory;
    updatedAt: Date;
    publishedAt: Date | null;
  }> = [];

  try {
    articles = await prisma.article.findMany({
      where: { published: true },
      select: {
        slug: true,
        newsNumber: true,
        category: true,
        updatedAt: true,
        publishedAt: true,
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      take: 5000,
    });
  } catch (error) {
    console.error("Sitemap DB query failed, falling back to static entries:", error);
  }

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: articles[0]?.updatedAt ?? now,
      changeFrequency: "hourly",
      priority: 1,
    },
    ...CATEGORIES.map((cat) => ({
      url: `${siteUrl}/category/${cat.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  const articleEntries: MetadataRoute.Sitemap = articles.map((article) => ({
    url: encodeURI(getArticleUrl(article)),
    lastModified: article.updatedAt ?? article.publishedAt ?? now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticEntries, ...articleEntries];
}
