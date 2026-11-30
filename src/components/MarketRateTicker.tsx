import React from "react";
import Link from "next/link";
import { TrendingUp, Clock } from "lucide-react";

interface MarketRateTickerProps {
  rate: {
    dateLabelBn: string;
    redEggPrice: string;
    redEggRetailPrice: string;
    whiteEggPrice: string;
    whiteEggRetailPrice: string;
    eggUnit: string;
    broilerPrice: string;
    broilerRetailPrice: string;
    sonaliPrice: string;
    sonaliRetailPrice: string;
    cockPrice: string;
    cockRetailPrice: string;
    chickenUnit: string;
    updatedAt: Date | string;
  } | null;
}

export function MarketRateTicker({ rate }: MarketRateTickerProps) {
  if (!rate) return null;

  return (
    <section
      aria-label="আজকের পোল্ট্রি বাজারদর"
      className="border-b border-orange-200/80 bg-gradient-to-r from-orange-50 via-amber-50/70 to-emerald-50"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-2.5 py-1 text-xs font-bold text-white">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>আজকের বাজারদর</span>
          </span>
          <span className="hidden items-center gap-1 text-xs font-medium text-slate-600 md:inline-flex">
            <Clock className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>হালনাগাদ: {rate.dateLabelBn}</span>
          </span>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-start gap-2 overflow-x-auto py-0.5 text-xs font-bold text-slate-900 tabular-nums-bn md:flex-wrap md:justify-end md:overflow-visible">
          <span className="shrink-0 rounded-full border border-orange-200 bg-white px-3 py-1">
            লাল ডিম: <strong className="text-orange-700">৳{rate.redEggPrice}</strong>{" "}
            <span className="font-semibold text-emerald-800">/ খুচরা ৳{rate.redEggRetailPrice}</span>
          </span>
          <span className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1">
            সাদা ডিম: <strong className="text-slate-900">৳{rate.whiteEggPrice}</strong>{" "}
            <span className="font-semibold text-emerald-800">/ খুচরা ৳{rate.whiteEggRetailPrice}</span>
          </span>
          <span className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1">
            ব্রয়লার: <strong className="text-emerald-800">৳{rate.broilerPrice}</strong>{" "}
            <span className="font-semibold text-orange-700">/ খুচরা ৳{rate.broilerRetailPrice}</span>
          </span>
          <span className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1">
            সোনালী: <strong className="text-emerald-800">৳{rate.sonaliPrice}</strong>{" "}
            <span className="font-semibold text-orange-700">/ খুচরা ৳{rate.sonaliRetailPrice}</span>
          </span>
          <span className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1">
            কক: <strong className="text-slate-900">৳{rate.cockPrice}</strong>{" "}
            <span className="font-semibold text-orange-700">/ খুচরা ৳{rate.cockRetailPrice}</span>
          </span>
          <Link
            href="/#market-board"
            className="shrink-0 text-xs font-bold text-orange-700 underline underline-offset-2 hover:text-orange-800"
          >
            বিস্তারিত →
          </Link>
        </div>
      </div>
    </section>
  );
}
