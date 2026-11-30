"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#F8FAFC] px-4 py-16 text-center dark:bg-[#0B1120]">
      <div className="max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          <AkhiLogo size={42} />
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          সাময়িক কারিগরি ত্রুটি হয়েছে
        </h1>
        <p className="font-body text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          পৃষ্ঠাটি লোড করতে সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>প্রচ্ছদে ফিরুন</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
