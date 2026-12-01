"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ArticleCategory } from "@prisma/client";
import {
  Edit3,
  Trash2,
  Image as ImageIcon,
  Share2,
  ExternalLink,
  Search,
  Star,
  Eye,
  AlertCircle,
  CheckCircle2,
  FileEdit,
  PlusCircle,
  Newspaper,
} from "lucide-react";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { formatBengaliDate } from "@/lib/bengali";
import { getArticleHref } from "@/lib/site";
import {
  FacebookHelperDialog,
  type FacebookHelperArticle,
} from "@/components/FacebookHelperDialog";

export interface AdminArticleRow {
  id: string;
  title: string;
  slug: string;
  newsNumber?: number | null;
  excerpt: string;
  category: ArticleCategory;
  sourceName: string;
  featuredImage: string;
  published: boolean;
  featured: boolean;
  publishedAt: string | null;
  createdAt: string;
}

interface AdminArticleListProps {
  articles: AdminArticleRow[];
  siteUrl: string;
  initialStatus?: "all" | "published" | "draft";
  initialQuery?: string;
}

export function AdminArticleList({
  articles,
  siteUrl,
  initialStatus = "all",
  initialQuery = "",
}: AdminArticleListProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const statusFilter = initialStatus;
  const [fbArticle, setFbArticle] = useState<FacebookHelperArticle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticleRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  function navigateWithFilters(
    nextStatus: "all" | "published" | "draft",
    nextQuery: string
  ) {
    const params = new URLSearchParams();
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const qs = params.toString();
    router.push(qs ? `/admin?${qs}` : "/admin");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateWithFilters(statusFilter, query);
  }

  async function toggleArticleFlag(
    article: AdminArticleRow,
    patch: { published?: boolean; featured?: boolean }
  ) {
    setUpdatingId(article.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "সংবাদ আপডেট করা যায়নি।");
      }
      router.refresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "সংবাদ আপডেট করতে সমস্যা হয়েছে।"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/articles/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "সংবাদ মুছে ফেলা যায়নি।");
      }
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "সংবাদ মুছে ফেলতে সমস্যা হয়েছে।"
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-bold underline"
          >
            বন্ধ করুন
          </button>
        </div>
      )}
      {/* Filter & Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <search className="min-w-[240px] flex-1 max-w-md">
          <form onSubmit={handleSearchSubmit} className="relative flex gap-2">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="সংবাদ খুঁজুন"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="শিরোনাম বা সোর্স দিয়ে খুঁজুন..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-500"
            >
              খুঁজুন
            </button>
          </form>
        </search>

        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: "all", label: "সব" },
              { id: "published", label: "প্রকাশিত" },
              { id: "draft", label: "খসড়া" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                navigateWithFilters(tab.id, query);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Table / List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Newspaper className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {initialQuery || statusFilter !== "all"
                  ? "এই ফিল্টারে কোনো সংবাদ পাওয়া যায়নি।"
                  : "এখনো কোনো সংবাদ তৈরি করা হয়নি।"}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {initialQuery || statusFilter !== "all"
                  ? "অনুসন্ধান শব্দ বা ফিল্টার পরিবর্তন করে আবার দেখুন।"
                  : "নতুন পোল্ট্রি সংবাদ লিখতে ও প্রকাশ করতে নিচের বাটনে ক্লিক করুন।"}
              </p>
            </div>
            {!initialQuery && statusFilter === "all" && (
              <Link
                href="/admin/articles/new"
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-orange-700"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>নতুন সংবাদ লিখুন</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {articles.map((article) => {
              const cat = CATEGORY_BY_KEY[article.category];
              const articleHref = getArticleHref(article);
              const dateBn = formatBengaliDate(
                article.publishedAt || article.createdAt
              );

              return (
                <div
                  key={article.id}
                  className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={article.featuredImage}
                        alt={article.title}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cat.badgeClass}`}
                        >
                          {cat.labelBn}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            article.published
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {article.published ? "প্রকাশিত" : "খসড়া"}
                        </span>
                        {article.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-950/80 dark:text-orange-300">
                            <Star className="h-3 w-3 fill-orange-600 dark:fill-orange-400" aria-hidden="true" />
                            প্রধান
                          </span>
                        )}
                        <span className="text-xs font-semibold text-orange-700 dark:text-orange-400">
                          সোর্স: {article.sourceName}
                        </span>
                      </div>

                      <h3 className="line-clamp-2 text-base font-bold text-slate-900 dark:text-slate-100">
                        {article.title}
                      </h3>

                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {dateBn} •{" "}
                        <span className="font-mono text-[11px]">
                          {articleHref}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/photocard?articleId=${article.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ফটোকার্ড</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setFbArticle({
                          id: article.id,
                          title: article.title,
                          slug: article.slug,
                          newsNumber: article.newsNumber ?? null,
                          excerpt: article.excerpt,
                          category: article.category,
                          sourceName: article.sourceName,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>FB শেয়ার</span>
                    </button>

                    <button
                      type="button"
                      disabled={updatingId === article.id}
                      onClick={() =>
                        toggleArticleFlag(article, {
                          published: !article.published,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                        article.published
                          ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          : "border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-600"
                      }`}
                      title={
                        article.published
                          ? "খসড়ায় ফিরিয়ে নিন"
                          : "সরাসরি প্রকাশ করুন"
                      }
                    >
                      {article.published ? (
                        <>
                          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>খসড়া করুন</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>প্রকাশ করুন</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={updatingId === article.id}
                      onClick={() =>
                        toggleArticleFlag(article, {
                          featured: !article.featured,
                          ...(article.featured ? {} : { published: true }),
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                        article.featured
                          ? "border-orange-300 bg-orange-100 text-orange-800 hover:bg-orange-200 dark:border-orange-600/50 dark:bg-orange-950/60 dark:text-orange-300 dark:hover:bg-orange-900/60"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      }`}
                      title={
                        article.featured
                          ? "প্রধান সংবাদ থেকে সরান"
                          : "প্রধান সংবাদ হিসেবে সেট করুন"
                      }
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          article.featured ? "fill-orange-600 text-orange-600 dark:fill-orange-400 dark:text-orange-400" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>{article.featured ? "প্রধান" : "প্রধান করুন"}</span>
                    </button>

                    <Link
                      href={`/admin/articles/${article.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>সম্পাদনা</span>
                    </Link>

                    {article.published ? (
                      <Link
                        href={articleHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="পোর্টালে দেখুন"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-emerald-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <Link
                        href={`${articleHref}?preview=true`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="খসড়া প্রিভিউ দেখুন"
                        title="খসড়া প্রিভিউ"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>প্রিভিউ</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(article)}
                      aria-label="সংবাদ মুছুন"
                      className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Facebook Helper Modal */}
      <FacebookHelperDialog
        article={fbArticle}
        siteUrl={siteUrl}
        onClose={() => setFbArticle(null)}
      />

      {/* Native Delete Confirmation <dialog> */}
      <dialog
        ref={deleteDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="delete-confirm-title"
        onClose={() => {
          if (deleteDialogRef.current) deleteDialogRef.current.returnValue = "";
          setDeleteTarget(null);
        }}
        className="m-auto w-[min(92vw,440px)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <h1 id="delete-confirm-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
          সংবাদটি স্থায়ীভাবে মুছে ফেলবেন?
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          “{deleteTarget?.title}” সংবাদটি ডাটাবেস থেকে মুছে ফেলা হবে। এই কাজটি আর ফিরিয়ে আনা যাবে না।
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              বাতিল করুন
            </button>
          </form>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={deleting}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছে ফেলুন"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
