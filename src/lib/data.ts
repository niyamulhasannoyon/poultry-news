import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ArticleCategory, type Prisma } from "@prisma/client";
import { CATEGORIES } from "@/lib/categories";

export const DEFAULT_STUDIO_SETTINGS = {
  id: "default",
  brandName: "আখি পোল্ট্রি ফার্ম",
  brandTagline: "পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
  badge1Text: "বিশ্বস্ত তথ্য",
  badge2Text: "সঠিক বিশ্লেষণ",
  badge3Text: "খামারির সাফল্য",
  defaultPillText: "বিস্তারিত কমেন্টে",
  promoTitle: "আখি পোল্ট্রি ফার্ম — মানসম্মত বাচ্চা, ফিড ও খামারি সেবা",
  promoDescription:
    "একদিনের সুস্থ ব্রয়লার ও সোনালী বাচ্চা, বিশ্বস্ত ফিড পরামর্শ এবং দৈনিক পাইকারি ডিম ও মুরগি সরবরাহে আখি পোল্ট্রি ফার্ম আপনার নির্ভরযোগ্য সহযোগী।",
  contactPhone: "+8801733919156",
  contactWhatsapp: "8801733919156",
  contactLocation: "জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340",
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
} as const;

export const CACHE_TAGS = {
  articles: "articles",
  marketRates: "market-rates",
  settings: "settings",
} as const;

export const PUBLIC_ARTICLE_SUMMARY_SELECT = {
  id: true,
  title: true,
  slug: true,
  newsNumber: true,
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

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function toOptionalDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

function hydrateArticleSummary<
  T extends { publishedAt: Date | string | null; createdAt: Date | string },
>(item: T): T & { publishedAt: Date | null; createdAt: Date } {
  return {
    ...item,
    publishedAt: toOptionalDate(item.publishedAt),
    createdAt: toDate(item.createdAt),
  };
}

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

async function queryPaginatedPublishedArticles(options: {
  category?: ArticleCategory;
  query?: string;
  page: number;
  pageSize: number;
}) {
  const { category, query, page, pageSize } = options;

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

  const [total, initialArticles] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      select: PUBLIC_ARTICLE_SUMMARY_SELECT,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);

  const articles =
    currentPage === page
      ? initialArticles
      : await prisma.article.findMany({
          where,
          select: PUBLIC_ARTICLE_SUMMARY_SELECT,
          orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
          skip: (currentPage - 1) * pageSize,
          take: pageSize,
        });

  return {
    articles,
    total,
    page: currentPage,
    pageSize,
    totalPages,
  };
}

const getCachedPaginatedCategoryArticlesRaw = unstable_cache(
  async (category: ArticleCategory | "ALL", page: number, pageSize: number) => {
    return queryPaginatedPublishedArticles({
      category: category === "ALL" ? undefined : category,
      page,
      pageSize,
    });
  },
  ["paginated-category-articles"],
  { tags: [CACHE_TAGS.articles], revalidate: 60 }
);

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

  try {
    if (!query) {
      const cached = await getCachedPaginatedCategoryArticlesRaw(
        category ?? "ALL",
        safePage,
        safePageSize
      );
      return {
        ...cached,
        articles: cached.articles.map(hydrateArticleSummary),
        unavailable: false,
      };
    }

    const res = await queryPaginatedPublishedArticles({
      category,
      query,
      page: safePage,
      pageSize: safePageSize,
    });
    return {
      ...res,
      unavailable: false,
    };
  } catch (error) {
    console.error("Failed to load paginated articles:", error);
    return {
      articles: [] as PublicArticleSummaryItem[],
      total: 0,
      page: safePage,
      pageSize: safePageSize,
      totalPages: 1,
      unavailable: true,
    };
  }
}

const getCachedHomepageArticlesRaw = unstable_cache(
  async () => {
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
  },
  ["homepage-articles"],
  { tags: [CACHE_TAGS.articles], revalidate: 60 }
);

export async function getHomepageArticles() {
  try {
    const cached = await getCachedHomepageArticlesRaw();
    return {
      heroArticle: cached.heroArticle ? hydrateArticleSummary(cached.heroArticle) : null,
      latestArticles: cached.latestArticles.map(hydrateArticleSummary),
      byCategory: cached.byCategory.map((entry) => ({
        category: entry.category,
        articles: entry.articles.map(hydrateArticleSummary),
      })),
      unavailable: false,
    };
  } catch (error) {
    console.error("Failed to load homepage articles:", error);
    return {
      heroArticle: null as PublicArticleSummaryItem | null,
      latestArticles: [] as PublicArticleSummaryItem[],
      byCategory: [] as Array<{
        category: (typeof CATEGORIES)[number];
        articles: PublicArticleSummaryItem[];
      }>,
      unavailable: true,
    };
  }
}

const getCachedPublishedArticleBySlugRaw = unstable_cache(
  async (slug: string, decoded: string) => {
    return prisma.article.findFirst({
      where: {
        OR: [{ slug }, { slug: decoded }],
        published: true,
      },
    });
  },
  ["published-article-by-slug"],
  { tags: [CACHE_TAGS.articles], revalidate: 60 }
);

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

  if (options?.includeDrafts) {
    return prisma.article.findFirst({
      where: {
        OR: [{ slug }, { slug: decoded }],
      },
    });
  }

  const cached = await getCachedPublishedArticleBySlugRaw(slug, decoded);
  if (!cached) return null;

  return {
    ...cached,
    publishedAt: toOptionalDate(cached.publishedAt),
    createdAt: toDate(cached.createdAt),
    updatedAt: toDate(cached.updatedAt),
  };
}

const getCachedPublishedArticleByNewsNumberRaw = unstable_cache(
  async (newsNumber: number) => {
    return prisma.article.findFirst({
      where: {
        newsNumber,
        published: true,
      },
    });
  },
  ["published-article-by-news-number"],
  { tags: [CACHE_TAGS.articles], revalidate: 60 }
);

export async function getArticleByNewsNumber(
  newsNumber: number,
  options?: { includeDrafts?: boolean }
) {
  if (!Number.isSafeInteger(newsNumber) || newsNumber <= 0) {
    return null;
  }

  if (options?.includeDrafts) {
    return prisma.article.findUnique({
      where: { newsNumber },
    });
  }

  const cached = await getCachedPublishedArticleByNewsNumberRaw(newsNumber);
  if (!cached) return null;

  return {
    ...cached,
    publishedAt: toOptionalDate(cached.publishedAt),
    createdAt: toDate(cached.createdAt),
    updatedAt: toDate(cached.updatedAt),
  };
}

const getCachedRelatedArticlesRaw = unstable_cache(
  async (currentId: string, category: ArticleCategory, limit: number) => {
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
  },
  ["related-articles"],
  { tags: [CACHE_TAGS.articles], revalidate: 60 }
);

export async function getRelatedArticles(
  currentId: string,
  category: ArticleCategory,
  limit = 3
) {
  try {
    const cached = await getCachedRelatedArticlesRaw(currentId, category, limit);
    return cached.map(hydrateArticleSummary);
  } catch (error) {
    console.error("Failed to load related articles:", error);
    return [];
  }
}

const getCachedActiveMarketRateRaw = unstable_cache(
  async () => {
    const active = await prisma.marketRate.findFirst({
      where: { isActive: true },
      orderBy: [{ rateDate: "desc" }, { updatedAt: "desc" }],
    });
    if (active) return active;

    return prisma.marketRate.findFirst({
      orderBy: [{ rateDate: "desc" }, { updatedAt: "desc" }],
    });
  },
  ["active-market-rate"],
  { tags: [CACHE_TAGS.marketRates], revalidate: 60 }
);

export async function getActiveMarketRate() {
  try {
    const cached = await getCachedActiveMarketRateRaw();
    if (!cached) return null;

    return {
      ...cached,
      rateDate: toDate(cached.rateDate),
      createdAt: toDate(cached.createdAt),
      updatedAt: toDate(cached.updatedAt),
    };
  } catch (error) {
    console.error("Failed to load active market rate:", error);
    return null;
  }
}

const getCachedRecentMarketRatesRaw = unstable_cache(
  async (limit: number) => {
    return prisma.marketRate.findMany({
      orderBy: [{ isActive: "desc" }, { rateDate: "desc" }, { updatedAt: "desc" }],
      take: limit,
    });
  },
  ["recent-market-rates"],
  { tags: [CACHE_TAGS.marketRates], revalidate: 60 }
);

export async function getRecentMarketRates(limit = 10) {
  try {
    const cached = await getCachedRecentMarketRatesRaw(limit);
    return cached.map((item) => ({
      ...item,
      rateDate: toDate(item.rateDate),
      createdAt: toDate(item.createdAt),
      updatedAt: toDate(item.updatedAt),
    }));
  } catch (error) {
    console.error("Failed to load recent market rates:", error);
    return [];
  }
}

const getCachedStudioSettingsRaw = unstable_cache(
  async () => {
    return prisma.studioSettings.findUnique({
      where: { id: "default" },
    });
  },
  ["studio-settings"],
  { tags: [CACHE_TAGS.settings], revalidate: 60 }
);

export async function getStudioSettings() {
  try {
    const cached = await getCachedStudioSettingsRaw();
    if (!cached) {
      return { ...DEFAULT_STUDIO_SETTINGS };
    }
    return {
      ...cached,
      updatedAt: toDate(cached.updatedAt),
    };
  } catch (error) {
    console.error("Failed to load studio settings, using defaults:", error);
    return { ...DEFAULT_STUDIO_SETTINGS };
  }
}
