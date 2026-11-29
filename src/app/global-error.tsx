"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="bn">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center text-[#0F172A]">
        <div className="max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/akhi-logo-mark.png"
            alt="আখি পোল্ট্রি ফার্ম"
            width={52}
            height={52}
            className="mx-auto h-13 w-13 object-contain"
          />
          <h1 className="text-2xl font-bold text-slate-900">
            ওয়েবসাইটে সাময়িক সমস্যা দেখা দিয়েছে
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            অপ্রত্যাশিত ত্রুটির কারণে পৃষ্ঠাটি প্রদর্শন করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </body>
    </html>
  );
}
