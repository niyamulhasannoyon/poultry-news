import { prisma } from "@/lib/prisma";
import { ArticleCategory, type Prisma } from "@prisma/client";
import { CATEGORIES } from "@/lib/categories";

export const PUBLIC_ARTICLE_SUMMARY_SELECT = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  category: true,
  sourceName: true,
  featuredImage: true,
  readingTimeMinutes: true,
  publishedAt: true,
  createdAt: true,
} satisfies Prisma.ArticleSelect;

export type PublicArticleSummaryItem = Prisma.ArticleGetPayload<{
  select: typeof PUBLIC_ARTICLE_SUMMARY_SELECT;
}>;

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
    select: PUBLIC_ARTICLE_SUMMARY_SELECT,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    ...(limit ? { take: limit } : {}),
  });
}

export async function getPaginatedPublishedArticles(options: {
  category?: ArticleCategory;
  query?: string;
  page?: number;
  pageSize?: number;
}) {
  const { category, query, page = 1, pageSize = 12 } = options;
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const safePageSize =
    Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 50) : 12;

  const where: Prisma.ArticleWhereInput = {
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
  };

  const total = await prisma.article.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const currentPage = Math.min(safePage, totalPages);

  const articles = await prisma.article.findMany({
    where,
    select: PUBLIC_ARTICLE_SUMMARY_SELECT,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    skip: (currentPage - 1) * safePageSize,
    take: safePageSize,
  });

  return {
    articles,
    total,
    page: currentPage,
    pageSize: safePageSize,
    totalPages,
  };
}

export async function getHomepageArticles() {
  const [topArticles, ...categoryLists] = await Promise.all([
    prisma.article.findMany({
      where: { published: true },
      select: PUBLIC_ARTICLE_SUMMARY_SELECT,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      take: 7,
    }),
    ...CATEGORIES.map((cat) =>
      prisma.article.findMany({
        where: {
          published: true,
          category: cat.key,
        },
        select: PUBLIC_ARTICLE_SUMMARY_SELECT,
        orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
        take: 3,
      })
    ),
  ]);

  const heroArticle = topArticles[0] ?? null;
  const latestArticles = topArticles.slice(1, 7);

  const byCategory = CATEGORIES.map((cat, idx) => ({
    category: cat,
    articles: categoryLists[idx] ?? [],
  })).filter((entry) => entry.articles.length > 0);

  return {
    heroArticle,
    latestArticles,
    byCategory,
  };
}

export async function getArticleBySlug(
  slug: string,
  options?: { includeDrafts?: boolean }
) {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    decoded = slug;
  }

  return prisma.article.findFirst({
    where: {
      OR: [{ slug }, { slug: decoded }],
      ...(options?.includeDrafts ? {} : { published: true }),
    },
  });
}

export async function getRelatedArticles(
  currentId: string,
  category: ArticleCategory,
  limit = 3
) {
  const sameCategory = await prisma.article.findMany({
    where: {
      published: true,
      id: { not: currentId },
      category,
    },
    select: PUBLIC_ARTICLE_SUMMARY_SELECT,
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
    select: PUBLIC_ARTICLE_SUMMARY_SELECT,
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
