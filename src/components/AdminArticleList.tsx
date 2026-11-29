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
} from "lucide-react";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { formatBengaliDate } from "@/lib/bengali";
import {
  FacebookHelperDialog,
  type FacebookHelperArticle,
} from "@/components/FacebookHelperDialog";

export interface AdminArticleRow {
  id: string;
  title: string;
  slug: string;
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
}

export function AdminArticleList({ articles, siteUrl }: AdminArticleListProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [fbArticle, setFbArticle] = useState<FacebookHelperArticle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticleRow | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const filtered = articles.filter((a) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "published" && a.published) ||
      (statusFilter === "draft" && !a.published);
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.sourceName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/articles/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter & Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <search className="relative min-w-[240px] flex-1 max-w-md">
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
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm"
          />
        </search>

        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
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
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Table / List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            কোনো সংবাদ পাওয়া যায়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filtered.map((article) => {
              const cat = CATEGORY_BY_KEY[article.category];
              const dateBn = formatBengaliDate(
                article.publishedAt || article.createdAt
              );

              return (
                <div
                  key={article.id}
                  className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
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
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {article.published ? "প্রকাশিত" : "খসড়া"}
                        </span>
                        {article.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800">
                            <Star className="h-3 w-3 fill-orange-600" aria-hidden="true" />
                            প্রধান
                          </span>
                        )}
                        <span className="text-xs font-semibold text-orange-700">
                          সোর্স: {article.sourceName}
                        </span>
                      </div>

                      <h3 className="line-clamp-2 text-base font-bold text-slate-900">
                        {article.title}
                      </h3>

                      <div className="text-xs text-slate-500">
                        {dateBn} •{" "}
                        <span className="font-mono text-[11px]">
                          /news/{article.slug}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                          excerpt: article.excerpt,
                          category: article.category,
                          sourceName: article.sourceName,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>FB শেয়ার</span>
                    </button>

                    <Link
                      href={`/admin/articles/${article.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>সম্পাদনা</span>
                    </Link>

                    {article.published && (
                      <Link
                        href={`/news/${article.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="পোর্টালে দেখুন"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-emerald-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(article)}
                      aria-label="সংবাদ মুছুন"
                      className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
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
        className="m-auto w-[min(92vw,440px)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
      >
        <h1 id="delete-confirm-title" className="text-lg font-bold text-slate-900">
          সংবাদটি স্থায়ীভাবে মুছে ফেলবেন?
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          “{deleteTarget?.title}” সংবাদটি ডাটাবেস থেকে মুছে ফেলা হবে। এই কাজটি আর ফিরিয়ে আনা যাবে না।
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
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
