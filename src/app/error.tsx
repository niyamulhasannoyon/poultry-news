"use client";

import React, { useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw, Home, PhoneCall } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  const handleRetry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center bg-[#F8FAFC] px-4 py-16 text-center dark:bg-[#0B1120]">
      <div className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div className="mx-auto flex items-center justify-center gap-3">
          <AkhiLogo size={44} />
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="editorial-heading text-2xl font-bold text-slate-900 dark:text-slate-100">
            সাময়িক কারিগরি ত্রুটি হয়েছে
          </h1>
          <p className="font-body text-pretty text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            পৃষ্ঠাটি লোড করতে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleRetry}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-700 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isPending ? "লোড হচ্ছে..." : "আবার চেষ্টা করুন"}</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>প্রচ্ছদে ফিরুন</span>
          </Link>
        </div>

        <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <a
            href="tel:+8801733919156"
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>জরুরি খামারি সহায়তা: +8801733919156</span>
          </a>
        </div>
      </div>
    </div>
  );
}
