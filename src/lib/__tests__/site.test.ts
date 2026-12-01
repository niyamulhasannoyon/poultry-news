import { afterEach, describe, expect, it, vi } from "vitest";
import { ArticleCategory } from "@prisma/client";
import { CATEGORIES } from "@/lib/categories";
import {
  getArticleHref,
  getArticleUrl,
  PRODUCTION_FALLBACK_SITE_URL,
} from "@/lib/site";

describe("article URL helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns /news/<slug> for legacy articles without a newsNumber", () => {
    for (const cat of CATEGORIES) {
      expect(
        getArticleHref({
          slug: "winter-broiler-feed",
          category: cat.key,
          newsNumber: null,
        })
      ).toBe("/news/winter-broiler-feed");

      expect(
        getArticleHref({
          slug: "legacy-story",
          category: cat.key,
        })
      ).toBe("/news/legacy-story");
    }
  });

  it("returns /<category-slug>/<newsNumber> across all categories for numbered articles", () => {
    const cases: Array<{ category: ArticleCategory; expectedPrefix: string; id: number }> = [
      { category: ArticleCategory.POULTRY_NEWS, expectedPrefix: "poultry-news", id: 100001 },
      { category: ArticleCategory.MARKET_RATE, expectedPrefix: "market-rate", id: 100002 },
      { category: ArticleCategory.FARMER_STORY, expectedPrefix: "farmer-story", id: 100003 },
      { category: ArticleCategory.DISEASE_ADVICE, expectedPrefix: "disease-advice", id: 100004 },
      { category: ArticleCategory.GOVT_INITIATIVE, expectedPrefix: "govt-initiative", id: 100005 },
    ];

    for (const item of cases) {
      expect(
        getArticleHref({
          slug: String(item.id),
          category: item.category,
          newsNumber: item.id,
        })
      ).toBe(`/${item.expectedPrefix}/${item.id}`);
    }
  });

  it("falls back to /news/<slug> if newsNumber is invalid (zero or negative)", () => {
    expect(
      getArticleHref({
        slug: "fallback-slug",
        category: ArticleCategory.POULTRY_NEWS,
        newsNumber: 0,
      })
    ).toBe("/news/fallback-slug");

    expect(
      getArticleHref({
        slug: "fallback-slug",
        category: ArticleCategory.MARKET_RATE,
        newsNumber: -5,
      })
    ).toBe("/news/fallback-slug");
  });

  it("builds full canonical URLs with getArticleUrl()", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", PRODUCTION_FALLBACK_SITE_URL);

    expect(
      getArticleUrl({
        slug: "old-bangla-article",
        category: ArticleCategory.FARMER_STORY,
        newsNumber: null,
      })
    ).toBe("https://akhipoultrynews.vercel.app/news/old-bangla-article");

    expect(
      getArticleUrl({
        slug: "100001",
        category: ArticleCategory.POULTRY_NEWS,
        newsNumber: 100001,
      })
    ).toBe("https://akhipoultrynews.vercel.app/poultry-news/100001");
  });
});
