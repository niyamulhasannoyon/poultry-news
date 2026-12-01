import React from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import {
  getArticleByNewsNumber,
  getArticleBySlug,
  getRelatedArticles,
  getStudioSettings,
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
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  let article = null;
  if (/^\d+$/.test(slug)) {
    const newsNumber = Number(slug);
    if (Number.isSafeInteger(newsNumber) && newsNumber > 0) {
      article = await getArticleByNewsNumber(newsNumber, { includeDrafts: true });
    }
  }
  if (!article) {
    article = await getArticleBySlug(slug, { includeDrafts: true });
  }

  if (!article) {
    notFound();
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
      isPreview
    />
  );
}
