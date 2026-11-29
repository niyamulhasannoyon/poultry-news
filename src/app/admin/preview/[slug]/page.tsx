import React from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import {
  getArticleBySlug,
  getRelatedArticles,
  getStudioSettings,
  getActiveMarketRate,
} from "@/lib/data";
import { ArticleDetailView } from "@/components/ArticleDetailView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "খসড়া প্রিভিউ",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDraftPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  const article = await getArticleBySlug(slug, { includeDrafts: true });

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
      isPreview
    />
  );
}
