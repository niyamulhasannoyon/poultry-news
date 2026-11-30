import React from "react";
import Link from "next/link";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <PortalHeader />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="rounded-full bg-orange-100 px-3.5 py-1 text-xs font-bold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
          ৪০৪ — পৃষ্ঠা পাওয়া যায়নি
        </span>
        <h1 className="mt-4 text-3xl font-bold text-slate-900 dark:text-slate-100">
          দুঃখিত, এই সংবাদ বা পাতাটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="font-body mt-2 text-base text-slate-600 dark:text-slate-300">
          লিংকটি পরিবর্তিত হতে পারে অথবা সংবাদটি সরিয়ে নেওয়া হয়েছে।
        </p>
        <Link
          href="/"
          className="mt-6 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
        >
          মূল পাতায় ফিরে যান
        </Link>
      </main>
      <PortalFooter />
    </div>
  );
}
