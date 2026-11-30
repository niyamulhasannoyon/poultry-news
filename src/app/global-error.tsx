"use client";

import React, { useEffect } from "react";
import { COLOR_SCHEME_INIT_SCRIPT } from "@/lib/theme";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  const handleRetry = () => {
    reset();
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" suppressHydrationWarning />
        <script
          dangerouslySetInnerHTML={{
            __html: COLOR_SCHEME_INIT_SCRIPT,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
        <div className="w-full max-w-lg space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/akhi-logo-mark.png"
            alt="আখি পোল্ট্রি ফার্ম"
            width={52}
            height={52}
            className="mx-auto h-13 w-13 object-contain dark:rounded-xl dark:border dark:border-[#D7774A]/60 dark:bg-[#F5F4EF] dark:p-1.5"
          />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            ওয়েবসাইটে সাময়িক সমস্যা দেখা দিয়েছে
          </h1>
          <p className="text-pretty text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            অপ্রত্যাশিত ত্রুটির কারণে পৃষ্ঠাটি প্রদর্শন করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </body>
    </html>
  );
}
