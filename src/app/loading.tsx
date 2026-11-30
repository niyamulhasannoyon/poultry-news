import React from "react";

export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Header skeleton */}
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-8 bg-[#065F46] dark:bg-[#044E3B]" />
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="h-10 w-52 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="hidden h-9 w-64 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800 sm:block" />
        </div>
        <div className="mx-auto flex max-w-7xl gap-2 border-t border-slate-100 px-4 py-2.5 dark:border-slate-800 sm:px-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-7 w-24 shrink-0 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      </div>

      {/* Main grid skeleton */}
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div className="aspect-[16/9] w-full animate-pulse bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-3 p-6">
              <div className="h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-8 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
            <div className="h-16 bg-[#065F46]/80 dark:bg-[#044E3B]" />
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="h-36 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[16/10] w-full animate-pulse bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2.5 p-4">
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-6 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
