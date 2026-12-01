"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Image as ImageIcon, X, Share2, ExternalLink, AlertCircle } from "lucide-react";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { copyTextWithFallback } from "@/lib/clipboard";
import { FACEBOOK_PAGE_URL, getArticleHref } from "@/lib/site";
import type { ArticleCategory } from "@prisma/client";

export interface FacebookHelperArticle {
  id: string;
  title: string;
  slug: string;
  newsNumber?: number | null;
  excerpt: string;
  category: ArticleCategory;
  sourceName: string;
}

interface FacebookHelperDialogProps {
  article: FacebookHelperArticle | null;
  siteUrl: string;
  onClose: () => void;
}

function FacebookHelperBody({
  article,
  siteUrl,
}: {
  article: FacebookHelperArticle;
  siteUrl: string;
}) {
  const catLabel = CATEGORY_BY_KEY[article.category]?.labelBn || "পোল্ট্রি নিউজ";
  const normalizedBase = siteUrl.replace(/\/+$/, "");
  const articleUrl = `${normalizedBase}${getArticleHref(article)}`;

  const [captionText, setCaptionText] = useState(
    () =>
      `${article.title}\n\n${article.excerpt}\n\nসোর্স: ${article.sourceName}\n\n#আখি_পোল্ট্রি_ফার্ম #${catLabel.replace(/\s+/g, "_")} #পোল্ট্রি_নিউজ #ডিম_মুরগির_বাজারদর`
  );
  const [commentText, setCommentText] = useState(
    () => `বিস্তারিত পড়ুন: ${articleUrl}`
  );
  const [copiedField, setCopiedField] = useState<"caption" | "comment" | null>(
    null
  );
  const [copyError, setCopyError] = useState(false);

  async function copyToClipboard(text: string, field: "caption" | "comment") {
    setCopyError(false);
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2200);
    } else {
      setCopyError(true);
      setTimeout(() => setCopyError(false), 3000);
    }
  }

  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      <div className="flex items-start justify-between gap-4 bg-emerald-900 px-6 py-4 text-white dark:bg-[#044E3B]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
            <Share2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id="fb-helper-title" className="text-lg font-bold">
              ফেসবুক শেয়ার হেল্পার প্যানেল
            </h1>
            <p className="text-xs text-emerald-100">
              পোস্ট ক্যাপশন, কমেন্ট লিংক এবং ফটোকার্ড এক ক্লিকেই প্রস্তুত
            </p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="বন্ধ করুন"
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-800 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="space-y-5 p-6">
        {copyError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>স্বয়ংক্রিয়ভাবে কপি করা যায়নি। অনুগ্রহ করে বক্স থেকে টেক্সট কপি করুন।</span>
          </div>
        )}
        {/* 1. Facebook Post Caption */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="fb-caption-box"
              className="text-sm font-bold text-slate-800 dark:text-slate-200"
            >
              ১. ফেসবুক পোস্ট ক্যাপশন (Copy Ready)
            </label>
            <button
              type="button"
              onClick={() => copyToClipboard(captionText, "caption")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-500"
            >
              {copiedField === "caption" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>কপি হয়েছে!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ক্যাপশন কপি</span>
                </>
              )}
            </button>
          </div>
          <textarea
            id="fb-caption-box"
            rows={5}
            value={captionText}
            onChange={(e) => setCaptionText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* 2. Facebook Comment Text */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="fb-comment-box"
              className="text-sm font-bold text-slate-800 dark:text-slate-200"
            >
              ২. কমেন্টে দেওয়ার টেক্সট (বিস্তারিত লিংক)
            </label>
            <button
              type="button"
              onClick={() => copyToClipboard(commentText, "comment")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 dark:hover:bg-emerald-600"
            >
              {copiedField === "comment" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                  <span>কপি হয়েছে!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>কমেন্ট কপি</span>
                </>
              )}
            </button>
          </div>
          <input
            id="fb-comment-box"
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* 3. Direct Button to Photocard Studio */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-800/60 dark:bg-orange-950/40">
          <div>
            <div className="text-sm font-bold text-orange-950 dark:text-orange-200">
              এই সংবাদের এডিটোরিয়াল ফটোকার্ড বানান
            </div>
            <div className="text-xs text-orange-800 dark:text-orange-300">
              শিরোনাম, সোর্স, তারিখ ও ছবি স্বয়ংক্রিয়ভাবে স্টুডিওতে লোড হবে।
            </div>
          </div>
          <Link
            href={`/admin/photocard?articleId=${article.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-orange-700"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span>Generate Photocard for this News</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-6 py-3 dark:bg-slate-950/60">
        <a
          href={FACEBOOK_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-sm font-bold text-white hover:bg-[#166FE5]"
        >
          <span>ফেসবুক পেজ খুলুন</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
        <form method="dialog">
          <button
            type="submit"
            autoFocus
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            বন্ধ করুন
          </button>
        </form>
      </div>
    </div>
  );
}

export function FacebookHelperDialog({
  article,
  siteUrl,
  onClose,
}: FacebookHelperDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (article) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [article]);

  // Fallback light-dismiss for browsers without closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="fb-helper-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      className="m-auto w-[min(94vw,640px)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {article && (
        <FacebookHelperBody
          key={article.id}
          article={article}
          siteUrl={siteUrl}
        />
      )}
    </dialog>
  );
}
