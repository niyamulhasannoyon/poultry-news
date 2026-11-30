import React from "react";

export default function ArticleLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-8 bg-[#065F46] dark:bg-[#044E3B]" />
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="h-10 w-52 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="hidden h-9 w-64 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800 sm:block" />
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-4 h-4 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-3 flex gap-2">
            <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-6 w-28 animate-pulse rounded-full bg-orange-100 dark:bg-orange-950/60" />
          </div>
          <div className="h-10 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-2 h-8 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />

          <div className="mt-6 aspect-[16/10] w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />

          <div className="mt-6 space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
      </main>
    </div>
  );
}
