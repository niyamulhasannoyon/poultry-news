import type { Metadata } from "next";
import type { Article } from "@prisma/client";
import { getArticleUrl, resolveSiteAssetUrl } from "@/lib/site";

export function buildArticleMetadata(article: Article): Metadata {
  const canonicalUrl = getArticleUrl(article);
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
