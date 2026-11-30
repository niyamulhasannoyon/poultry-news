import React from "react";
import Link from "next/link";
import type { MarketRate, StudioSettings } from "@prisma/client";
import {
  TrendingUp,
  Calendar,
  MapPin,
  Clock,
  Info,
  PhoneCall,
  MessageCircle,
  Egg,
  Bird,
  History,
} from "lucide-react";
import {
  formatBengaliDate,
  formatTelHref,
  formatWhatsAppHref,
} from "@/lib/bengali";

interface MarketRateShowcaseProps {
  activeRate: MarketRate | null;
  history: MarketRate[];
  settings: StudioSettings;
}

export function MarketRateShowcase({
  activeRate,
  history,
  settings,
}: MarketRateShowcaseProps) {
  if (!activeRate) {
    return (
      <section className="space-y-6">
        <div className="rounded-3xl border border-emerald-900/15 bg-gradient-to-br from-[#065F46] to-[#064E3B] p-6 text-white shadow-sm dark:border-emerald-700/30 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-3 py-1 text-xs font-bold">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>দৈনিক পাইকারি ও খুচরা বাজারদর</span>
          </div>
          <h1 className="editorial-heading mt-3 text-2xl font-bold sm:text-3xl">
            আজকের পোল্ট্রি ও ডিমের বাজারদর
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-100 sm:text-base">
            ঢাকা ও সারাদেশের ডিম, ব্রয়লার, সোনালী এবং ককরেল মুরগির সর্বশেষ পাইকারি ও খুচরা বাজারদর।
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
            আজকের বাজারদর এখনো হালনাগাদ করা হয়নি। শীঘ্রই নতুন দর প্রকাশ করা হবে।
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
          >
            প্রচ্ছদে ফিরে যান
          </Link>
        </div>
      </section>
    );
  }

  const updatedLabel = formatBengaliDate(activeRate.updatedAt, {
    includeWeekday: false,
    includeTime: true,
  });

  const eggItems = [
    {
      name: "লাল ডিম (ফার্ম)",
      category: "ডিম",
      unit: activeRate.eggUnit,
      wholesale: activeRate.redEggPrice,
      retail: activeRate.redEggRetailPrice,
      accentBorder: "border-orange-200 dark:border-orange-800/60",
      headerBg: "bg-orange-50/80 dark:bg-orange-950/40",
      badgeText: "text-orange-800 dark:text-orange-300",
    },
    {
      name: "সাদা ডিম (ফার্ম)",
      category: "ডিম",
      unit: activeRate.eggUnit,
      wholesale: activeRate.whiteEggPrice,
      retail: activeRate.whiteEggRetailPrice,
      accentBorder: "border-slate-200 dark:border-slate-800",
      headerBg: "bg-slate-50 dark:bg-slate-800/70",
      badgeText: "text-slate-800 dark:text-slate-100",
    },
  ];

  const chickenItems = [
    {
      name: "ব্রয়লার মুরগি",
      category: "মুরগি",
      unit: activeRate.chickenUnit,
      wholesale: activeRate.broilerPrice,
      retail: activeRate.broilerRetailPrice,
      wholesaleColor: "text-emerald-800 dark:text-emerald-400",
      accentBorder: "border-emerald-200 dark:border-emerald-800/60",
      headerBg: "bg-emerald-50/70 dark:bg-emerald-950/40",
    },
    {
      name: "সোনালী মুরগি",
      category: "মুরগি",
      unit: activeRate.chickenUnit,
      wholesale: activeRate.sonaliPrice,
      retail: activeRate.sonaliRetailPrice,
      wholesaleColor: "text-orange-700 dark:text-orange-400",
      accentBorder: "border-orange-200 dark:border-orange-800/60",
      headerBg: "bg-orange-50/70 dark:bg-orange-950/40",
    },
    {
      name: "কক / ককরেল মুরগি",
      category: "মুরগি",
      unit: activeRate.chickenUnit,
      wholesale: activeRate.cockPrice,
      retail: activeRate.cockRetailPrice,
      wholesaleColor: "text-slate-900 dark:text-slate-100",
      accentBorder: "border-slate-200 dark:border-slate-800",
      headerBg: "bg-slate-100/70 dark:bg-slate-800/70",
    },
  ];

  const allRateRows = [
    ...eggItems.map((item) => ({
      name: item.name,
      category: item.category,
      unit: item.unit,
      wholesale: item.wholesale,
      retail: item.retail,
    })),
    ...chickenItems.map((item) => ({
      name: item.name,
      category: item.category,
      unit: item.unit,
      wholesale: item.wholesale,
      retail: item.retail,
    })),
  ];

  const comparisonTableVars = {
    "--col-2": '"শ্রেণি"',
    "--col-3": '"একক"',
    "--col-4": '"পাইকারি দর"',
    "--col-5": '"খুচরা দর"',
  } as React.CSSProperties;

  const historyTableVars = {
    "--col-2": '"লাল ডিম"',
    "--col-3": '"সাদা ডিম"',
    "--col-4": '"ব্রয়লার"',
    "--col-5": '"সোনালী"',
    "--col-6": '"কক"',
  } as React.CSSProperties;

  return (
    <div className="space-y-8">
      {/* Executive Market Banner */}
      <section className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-gradient-to-br from-[#065F46] via-[#064E3B] to-slate-950 text-white shadow-sm dark:border-emerald-700/30">
        <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>পাইকারি ও খুচরা বাজারদর</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3 py-1 text-xs font-semibold text-emerald-100">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                সর্বশেষ সক্রিয় দর
              </span>
            </div>

            <h1 className="editorial-heading text-2xl font-bold leading-snug sm:text-3xl">
              আজকের পোল্ট্রি ও ডিমের বাজারদর
            </h1>
            <p className="font-body max-w-2xl text-sm leading-relaxed text-emerald-100 sm:text-base">
              ঢাকা ও সারাদেশের প্রধান আড়ত ও খুচরা বাজার অনুযায়ী ডিম, ব্রয়লার, সোনালী ও কক মুরগির দৈনিক পাইকারি এবং খুচরা মূল্য তালিকা।
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/15 bg-black/25 p-4 text-xs sm:grid-cols-3 lg:w-auto lg:min-w-[340px] lg:grid-cols-1">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
              <div>
                <div className="text-[11px] font-medium text-emerald-200">বাজারদরের তারিখ</div>
                <div className="font-bold text-white">{activeRate.dateLabelBn}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
              <div>
                <div className="text-[11px] font-medium text-emerald-200">বাজার / আড়ত</div>
                <div className="font-bold text-white">{activeRate.marketLocation}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
              <div>
                <div className="text-[11px] font-medium text-emerald-200">সর্বশেষ হালনাগাদ</div>
                <div className="font-bold text-white">{updatedLabel}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Egg Market Cards */}
      <section aria-labelledby="egg-rates-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
          <h2
            id="egg-rates-heading"
            className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/80 dark:text-orange-400">
              <Egg className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>ডিমের পাইকারি ও খুচরা দর</span>
          </h2>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            একক: {activeRate.eggUnit}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {eggItems.map((egg) => (
            <article
              key={egg.name}
              className={`overflow-hidden rounded-2xl border bg-white shadow-2xs dark:bg-slate-900 ${egg.accentBorder}`}
            >
              <div className={`flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 ${egg.headerBg}`}>
                <h3 className={`text-base font-bold ${egg.badgeText}`}>{egg.name}</h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{egg.unit}</span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-slate-100 p-4 dark:divide-slate-800 sm:p-5">
                <div className="pr-4">
                  <div className="inline-flex items-center rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                    পাইকারি দর
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums-bn dark:text-slate-100 sm:text-3xl">
                    ৳ {egg.wholesale}
                  </div>
                </div>

                <div className="pl-4">
                  <div className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    খুচরা দর
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-emerald-800 tabular-nums-bn dark:text-emerald-400 sm:text-3xl">
                    ৳ {egg.retail}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Chicken Market Cards */}
      <section aria-labelledby="chicken-rates-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
          <h2
            id="chicken-rates-heading"
            className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400">
              <Bird className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>মুরগির পাইকারি ও খুচরা দর</span>
          </h2>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            একক: {activeRate.chickenUnit}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {chickenItems.map((bird) => (
            <article
              key={bird.name}
              className={`overflow-hidden rounded-2xl border bg-white shadow-2xs dark:bg-slate-900 ${bird.accentBorder}`}
            >
              <div className={`flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 ${bird.headerBg}`}>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{bird.name}</h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{bird.unit}</span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-slate-100 p-4 dark:divide-slate-800 sm:p-5">
                <div className="pr-3">
                  <div className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    পাইকারি দর
                  </div>
                  <div className={`mt-2 text-xl font-extrabold tabular-nums-bn sm:text-2xl ${bird.wholesaleColor}`}>
                    ৳ {bird.wholesale}
                  </div>
                </div>

                <div className="pl-3">
                  <div className="inline-flex items-center rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                    খুচরা দর
                  </div>
                  <div className="mt-2 text-xl font-extrabold text-slate-900 tabular-nums-bn dark:text-slate-100 sm:text-2xl">
                    ৳ {bird.retail}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Structured Comparison Table */}
      <section aria-labelledby="comparison-table-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="comparison-table-heading"
            className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl"
          >
            <span className="inline-block h-6 w-1.5 rounded-full bg-orange-600" aria-hidden="true" />
            <span>এক নজরে সম্পূর্ণ পাইকারি ও খুচরা তালিকা</span>
          </h2>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="market-rate-table-caption"
            className="market-table-wrapper"
          >
            <table
              className="market-rate-table text-left text-sm"
              style={comparisonTableVars}
            >
              <caption
                id="market-rate-table-caption"
                className="visually-hidden"
              >
                {activeRate.dateLabelBn} তারিখের ডিম ও মুরগির পাইকারি ও খুচরা বাজারদরের সম্পূর্ণ তালিকা
              </caption>
              <thead>
                <tr className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  <th
                    scope="col"
                    className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 first:rounded-tl-xl dark:border-slate-700/80 dark:bg-slate-800"
                  >
                    পণ্য / আইটেম
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700/80 dark:bg-slate-800"
                  >
                    শ্রেণি
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700/80 dark:bg-slate-800"
                  >
                    একক
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 text-emerald-900 dark:border-slate-700/80 dark:bg-slate-800 dark:text-emerald-300"
                  >
                    পাইকারি দর
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 text-orange-800 last:rounded-tr-xl dark:border-slate-700/80 dark:bg-slate-800 dark:text-orange-300"
                  >
                    খুচরা দর
                  </th>
                </tr>
              </thead>
              <tbody>
                {allRateRows.map((row) => (
                  <tr
                    key={row.name}
                    className="group transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <th
                      scope="row"
                      className="border-b border-slate-100 bg-white px-4 py-3.5 font-bold text-slate-900 transition-colors group-hover:bg-slate-50 group-last:border-b-0 dark:border-slate-800/80 dark:bg-slate-900 dark:text-slate-100 dark:group-hover:bg-[#162033]"
                    >
                      {row.name}
                    </th>
                    <td className="border-b border-slate-100 px-4 py-3.5 text-slate-600 group-last:border-b-0 dark:border-slate-800/80 dark:text-slate-300">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {row.category}
                      </span>
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3.5 text-xs font-semibold text-slate-600 group-last:border-b-0 dark:border-slate-800/80 dark:text-slate-300">
                      {row.unit}
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3.5 font-extrabold text-emerald-800 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80 dark:text-emerald-400">
                      ৳ {row.wholesale}
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3.5 font-extrabold text-orange-700 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80 dark:text-orange-400">
                      ৳ {row.retail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Market Note / Advisory */}
      {activeRate.note && (
        <section
          aria-labelledby="market-note-heading"
          className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 shadow-2xs dark:border-amber-800/60 dark:bg-amber-950/40"
        >
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <h2
                id="market-note-heading"
                className="text-sm font-bold text-amber-950 dark:text-amber-200"
              >
                বাজার পরিস্থিতি ও পর্যবেক্ষণ
              </h2>
              <p className="font-body mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-100/90 sm:text-base">
                {activeRate.note}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Recent Market Rate History */}
      {history.length > 1 && (
        <section aria-labelledby="rate-history-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="rate-history-heading"
              className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl"
            >
              <History className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>সাম্প্রতিক বাজারদরের ইতিহাস</span>
            </h2>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="market-history-table-caption"
              className="market-table-wrapper"
            >
              <table
                className="market-rate-table text-left text-xs sm:text-sm"
                style={historyTableVars}
              >
                <caption
                  id="market-history-table-caption"
                  className="visually-hidden"
                >
                  সাম্প্রতিক দিনের পাইকারি ও খুচরা পোল্ট্রি বাজারদরের ইতিহাস
                </caption>
                <thead>
                  <tr className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 first:rounded-tl-xl dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      তারিখ
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      লাল ডিম (পাইকারি / খুচরা)
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      সাদা ডিম (পাইকারি / খুচরা)
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      ব্রয়লার (পাইকারি / খুচরা)
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      সোনালী (পাইকারি / খুচরা)
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-3.5 py-3 last:rounded-tr-xl dark:border-slate-700/80 dark:bg-slate-800"
                    >
                      কক (পাইকারি / খুচরা)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => {
                    const isActive = item.id === activeRate.id;
                    return (
                      <tr
                        key={item.id}
                        className={
                          isActive
                            ? "group bg-emerald-50/40 dark:bg-emerald-950/30"
                            : "group transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }
                      >
                        <th
                          scope="row"
                          className={`border-b border-slate-100 px-3.5 py-3 font-bold text-slate-900 transition-colors group-last:border-b-0 dark:border-slate-800/80 dark:text-slate-100 ${
                            isActive
                              ? "bg-[#f3fbf7] dark:bg-[#082422]"
                              : "bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-[#162033]"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{item.dateLabelBn}</span>
                            {isActive && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-300">
                                বর্তমান
                              </span>
                            )}
                          </div>
                        </th>
                        <td className="border-b border-slate-100 px-3.5 py-3 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80">
                          <span className="font-bold text-slate-900 dark:text-slate-100">৳{item.redEggPrice}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">/ খুচরা ৳{item.redEggRetailPrice}</span>
                        </td>
                        <td className="border-b border-slate-100 px-3.5 py-3 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80">
                          <span className="font-bold text-slate-900 dark:text-slate-100">৳{item.whiteEggPrice}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">/ খুচরা ৳{item.whiteEggRetailPrice}</span>
                        </td>
                        <td className="border-b border-slate-100 px-3.5 py-3 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80">
                          <span className="font-bold text-emerald-800 dark:text-emerald-400">৳{item.broilerPrice}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">/ খুচরা ৳{item.broilerRetailPrice}</span>
                        </td>
                        <td className="border-b border-slate-100 px-3.5 py-3 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80">
                          <span className="font-bold text-orange-700 dark:text-orange-400">৳{item.sonaliPrice}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">/ খুচরা ৳{item.sonaliRetailPrice}</span>
                        </td>
                        <td className="border-b border-slate-100 px-3.5 py-3 tabular-nums-bn group-last:border-b-0 dark:border-slate-800/80">
                          <span className="font-bold text-slate-900 dark:text-slate-100">৳{item.cockPrice}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">/ খুচরা ৳{item.cockRetailPrice}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Wholesale & Farmer Inquiry Banner */}
      <section
        aria-labelledby="wholesale-contact-heading"
        className="flex flex-col justify-between gap-4 rounded-3xl border border-emerald-800/20 bg-gradient-to-r from-[#065F46] to-[#064E3B] p-6 text-white shadow-sm dark:border-emerald-700/30 md:flex-row md:items-center"
      >
        <div className="space-y-1">
          <h2
            id="wholesale-contact-heading"
            className="editorial-heading text-lg font-bold sm:text-xl"
          >
            {settings.brandName} — পাইকারি ডিম, মুরগি ও খামারি সেবা
          </h2>
          <p className="text-xs text-emerald-100 sm:text-sm">
            দৈনিক পাইকারি অর্ডার, বাচ্চা ও ফিড পরামর্শের জন্য সরাসরি যোগাযোগ করুন ({settings.contactLocation})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={formatTelHref(settings.contactPhone)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-500 sm:text-sm"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>কল করুন: {settings.contactPhone}</span>
          </a>
          <a
            href={formatWhatsAppHref(settings.contactWhatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300/40 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span>হোয়াটসঅ্যাপ</span>
          </a>
        </div>
      </section>
    </div>
  );
}
