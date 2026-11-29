import { prisma } from "@/lib/prisma";
import { ArticleCategory } from "@prisma/client";

export async function getPublishedArticles(options?: {
  category?: ArticleCategory;
  query?: string;
  limit?: number;
}) {
  const { category, query, limit } = options ?? {};

  return prisma.article.findMany({
    where: {
      published: true,
      ...(category ? { category } : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { excerpt: { contains: query, mode: "insensitive" } },
              { sourceName: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    ...(limit ? { take: limit } : {}),
  });
}

export async function getArticleBySlug(slug: string) {
  // Decode percent-encoded Bengali slugs cleanly if coming from URL params
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    decoded = slug;
  }

  return prisma.article.findFirst({
    where: {
      OR: [{ slug }, { slug: decoded }],
      published: true,
    },
  });
}

export async function getRelatedArticles(currentId: string, category: ArticleCategory, limit = 3) {
  const sameCategory = await prisma.article.findMany({
    where: {
      published: true,
      id: { not: currentId },
      category,
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
  });

  if (sameCategory.length >= limit) {
    return sameCategory;
  }

  const excludedIds = [currentId, ...sameCategory.map((a) => a.id)];
  const fallback = await prisma.article.findMany({
    where: {
      published: true,
      id: { notIn: excludedIds },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit - sameCategory.length,
  });

  return [...sameCategory, ...fallback];
}

export async function getActiveMarketRate() {
  const active = await prisma.marketRate.findFirst({
    where: { isActive: true },
    orderBy: [{ rateDate: "desc" }, { updatedAt: "desc" }],
  });
  if (active) return active;

  return prisma.marketRate.findFirst({
    orderBy: [{ rateDate: "desc" }, { updatedAt: "desc" }],
  });
}

export async function getStudioSettings() {
  const existing = await prisma.studioSettings.findUnique({
    where: { id: "default" },
  });
  if (existing) return existing;

  return prisma.studioSettings.create({
    data: { id: "default" },
  });
}
