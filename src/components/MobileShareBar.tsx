"use client";

import React, { useState } from "react";
import { Share2, MessageCircle, Link2, Check, AlertCircle } from "lucide-react";
import { copyTextWithFallback } from "@/lib/clipboard";

interface MobileShareBarProps {
  title: string;
  url: string;
}

export function MobileShareBar({ title, url }: MobileShareBarProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    url
  )}`;
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${title}\n${url}`
  )}`;

  async function handleCopy() {
    const ok = await copyTextWithFallback(url);
    setCopyStatus(ok ? "copied" : "error");
    setTimeout(() => setCopyStatus("idle"), 2400);
  }

  return (
    <>
      {/* Inline Desktop & Tablet Share Strip */}
      <div className="hidden flex-wrap items-center gap-2.5 sm:flex">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">শেয়ার করুন:</span>
        <a
          href={fbShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ফেসবুক</span>
        </a>
        <a
          href={waShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>হোয়াটসঅ্যাপ</span>
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          {copyStatus === "copied" ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>লিংক কপি হয়েছে</span>
            </>
          ) : copyStatus === "error" ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
              <span>কপি হয়নি</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>লিংক কপি</span>
            </>
          )}
        </button>
      </div>

      {/* Sticky Bottom Mobile Share Bar (Facebook In-App Browser Optimized) */}
      <div
        role="region"
        aria-label="মোবাইল শেয়ার বার"
        className="pb-safe-share fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pt-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] sm:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
          <a
            href={fbShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-2 text-xs font-bold text-white"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Facebook</span>
          </a>

          <a
            href={waShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-2 text-xs font-bold text-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {copyStatus === "copied" ? (
              <>
                <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <span>কপি হয়েছে</span>
              </>
            ) : copyStatus === "error" ? (
              <>
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                <span>কপি হয়নি</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>লিংক কপি</span>
              </>
            )}
          </button>
        </div>
        <div role="status" aria-live="polite" className="visually-hidden">
          {copyStatus === "copied"
            ? "সংবাদের লিংক কপি করা হয়েছে"
            : copyStatus === "error"
              ? "লিংক কপি করা যায়নি"
              : ""}
        </div>
      </div>
    </>
  );
}
