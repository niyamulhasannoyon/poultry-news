import React from "react";
import { notFound, redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { ArticleEditorForm } from "@/components/ArticleEditorForm";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const article = await prisma.article.findUnique({
    where: { id },
  });

  if (!article) {
    notFound();
  }

  const siteUrl = getSiteUrl();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            সংবাদ সম্পাদনা করুন
          </h1>
        </div>

        <ArticleEditorForm
          mode="edit"
          siteUrl={siteUrl}
          initialArticle={{
            id: article.id,
            title: article.title,
            photocardLine1: article.photocardLine1,
            photocardLine2: article.photocardLine2,
            photocardSubtitle: article.photocardSubtitle,
            slug: article.slug,
            newsNumber: article.newsNumber,
            excerpt: article.excerpt,
            content: article.content,
            category: article.category,
            sourceName: article.sourceName,
            sourceUrl: article.sourceUrl,
            featuredImage: article.featuredImage,
            imageCaption: article.imageCaption,
            published: article.published,
            featured: article.featured,
            publishedAt: article.publishedAt
              ? article.publishedAt.toISOString()
              : null,
          }}
        />
      </main>
    </div>
  );
}
