"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Filter,
  Globe,
  Laptop,
  MapPin,
  Monitor,
  Radio,
  RefreshCw,
  Search,
  Share2,
  ShieldAlert,
  Smartphone,
  Tablet,
  Timer,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { formatDurationBn, formatRelativeTimeBn } from "@/lib/analytics";
import type {
  ActivePageStat,
  AnalyticsCleanupMode,
  AnalyticsRange,
  BreakdownItem,
  DailySeriesPoint,
  HourlyPoint,
  SerializedPageVisit,
  TopArticleStat,
  TopPageStat,
  VisitorJourneyResult,
} from "@/lib/analytics-data";
import { formatBengaliDate, toBengaliNumber } from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import type { ArticleCategory } from "@prisma/client";

export interface VisitorAnalyticsPayload {
  range: AnalyticsRange;
  generatedAt: string;
  excludeLocalhost: boolean;
  localhostRowsCount: number;
  summary: {
    totalViews: number;
    uniqueVisitors: number;
    totalSessions: number;
    activeNow: number;
    activeSessionsNow: number;
    todayViews: number;
    todayUnique: number;
    avgPagesPerSession: number;
    mobileSharePct: number;
    avgDurationSeconds: number;
    avgScrollPct: number;
    bounceRatePct: number;
    newVisitors: number;
    returningVisitors: number;
    viewsDeltaPct: number | null;
    uniqueDeltaPct: number | null;
    internalNavCount: number;
  };
  dailySeries: DailySeriesPoint[];
  hourlyDistribution: HourlyPoint[];
  breakdowns: {
    devices: BreakdownItem[];
    browsers: BreakdownItem[];
    operatingSystems: BreakdownItem[];
    sources: BreakdownItem[];
    locations: BreakdownItem[];
  };
  activePages: ActivePageStat[];
  topArticles: TopArticleStat[];
  topPages: TopPageStat[];
  recentVisits: {
    items: SerializedPageVisit[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

interface VisitorAnalyticsDashboardProps {
  initialData: VisitorAnalyticsPayload;
}

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "today", label: "আজ" },
  { value: "7d", label: "গত ৭ দিন" },
  { value: "30d", label: "গত ৩০ দিন" },
  { value: "all", label: "সব সময়" },
];

function getSourceBadgeClass(source: string): string {
  switch (source) {
    case "Facebook":
      return "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-200";
    case "Google":
      return "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200";
    case "WhatsApp":
      return "border-green-200 bg-green-50 text-green-800 dark:border-green-800/60 dark:bg-green-950/60 dark:text-green-200";
    case "YouTube":
      return "border-red-200 bg-red-50 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-200";
    case "Telegram":
      return "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-200";
    case "Internal":
      return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
    default:
      return "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800/60 dark:bg-orange-950/60 dark:text-orange-200";
  }
}

function DeltaPill({ delta }: { delta: number | null }) {
  if (delta === null) return null;
  if (delta === 0) {
    return (
      <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        ০%
      </span>
    );
  }
  const positive = delta > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums-bn ${
        positive
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
          : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
      }`}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
      )}
      {positive ? "+" : ""}
      {toBengaliNumber(delta)}%
    </span>
  );
}

function DeviceIcon({ deviceType }: { deviceType: string }) {
  if (deviceType === "mobile") {
    return <Smartphone className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />;
  }
  if (deviceType === "tablet") {
    return <Tablet className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />;
  }
  return <Monitor className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />;
}

function BreakdownCard({
  title,
  icon,
  items,
  emptyText,
  barColorClass = "bg-emerald-600 dark:bg-emerald-500",
  footerNote,
}: {
  title: string;
  icon: React.ReactNode;
  items: BreakdownItem[];
  emptyText: string;
  barColorClass?: string;
  footerNote?: string | null;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        {icon}
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.key ?? item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                <span className="shrink-0 font-bold text-slate-700 tabular-nums-bn dark:text-slate-300">
                  {toBengaliNumber(item.count)}{" "}
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    ({toBengaliNumber(item.pct)}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
                  style={{ width: `${Math.max(3, Math.min(100, item.pct))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {footerNote && (
        <p className="mt-auto border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {footerNote}
        </p>
      )}
    </section>
  );
}

function DailyTrafficChart({ series }: { series: DailySeriesPoint[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxViews = useMemo(
    () => Math.max(1, ...series.map((d) => d.views)),
    [series]
  );

  const activePoint =
    hoveredIndex !== null && series[hoveredIndex]
      ? series[hoveredIndex]
      : series[series.length - 1] ?? null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              দৈনিক ট্রাফিক প্রবণতা
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              মোট পেজ ভিউ ও ইউনিক ভিজিটরের তুলনামূলক চিত্র (বাংলাদেশ সময়)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" />
            পেজ ভিউ
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />
            ইউনিক ভিজিটর
          </span>
        </div>
      </div>

      {activePoint && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-700/80 dark:bg-slate-800/70">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            তারিখ: {activePoint.labelBn} ({activePoint.date})
          </span>
          <div className="flex items-center gap-4 tabular-nums-bn">
            <span className="font-bold text-emerald-800 dark:text-emerald-300">
              পেজ ভিউ: {toBengaliNumber(activePoint.views)}
            </span>
            <span className="font-bold text-orange-700 dark:text-orange-300">
              ইউনিক ভিজিটর: {toBengaliNumber(activePoint.uniqueVisitors)}
            </span>
          </div>
        </div>
      )}

      <div className="relative flex gap-2 pt-2">
        {/* Y-axis scale */}
        <div className="flex h-40 flex-col justify-between pb-6 text-right text-[10px] font-semibold text-slate-400 tabular-nums-bn dark:text-slate-500">
          <span>{toBengaliNumber(maxViews)}</span>
          <span>{toBengaliNumber(Math.round(maxViews / 2))}</span>
          <span>০</span>
        </div>

        <div className="relative flex-1 overflow-x-auto">
          {/* Guide lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-slate-200 dark:border-slate-800" />
            <div className="border-t border-dashed border-slate-200 dark:border-slate-800" />
            <div className="border-t border-slate-200 dark:border-slate-800" />
          </div>

          <div className="relative flex h-48 items-end gap-1.5 pb-1">
            {series.map((point, idx) => {
              const viewsPct = Math.round((point.views / maxViews) * 100);
              const uniquePct = Math.round((point.uniqueVisitors / maxViews) * 100);
              const isHovered = hoveredIndex === idx;
              const showLabel =
                series.length <= 10 ||
                idx === 0 ||
                idx === series.length - 1 ||
                idx % Math.ceil(series.length / 7) === 0;

              return (
                <button
                  key={point.date}
                  type="button"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  aria-label={`${point.labelBn}: ${point.views} ভিউ, ${point.uniqueVisitors} ইউনিক ভিজিটর`}
                  className={`group flex h-full min-w-[20px] flex-1 flex-col items-center justify-end gap-1.5 rounded-lg px-0.5 transition ${
                    isHovered ? "bg-slate-100/80 dark:bg-slate-800/60" : ""
                  }`}
                >
                  <div className="flex h-40 w-full max-w-[34px] items-end justify-center gap-0.5">
                    <div
                      className="w-1/2 rounded-t-md bg-emerald-600 transition-all group-hover:bg-emerald-500 dark:bg-emerald-500"
                      style={{ height: `${point.views > 0 ? Math.max(6, viewsPct) : 2}%` }}
                    />
                    <div
                      className="w-1/2 rounded-t-md bg-orange-500 transition-all group-hover:bg-orange-400"
                      style={{
                        height: `${point.uniqueVisitors > 0 ? Math.max(6, uniquePct) : 2}%`,
                      }}
                    />
                  </div>
                  <span className="h-4 whitespace-nowrap text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {showLabel ? point.labelBn : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function HourlyChart({ hours }: { hours: HourlyPoint[] }) {
  const maxViews = useMemo(
    () => Math.max(1, ...hours.map((h) => h.views)),
    [hours]
  );

  const peakHour = useMemo(
    () =>
      hours.reduce(
        (best, curr) => (curr.views > best.views ? curr : best),
        hours[0] ?? { hour: 0, labelBn: "12 AM", views: 0 }
      ),
    [hours]
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              ঘণ্টাভিত্তিক পাঠক সক্রিয়তা
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {peakHour.views > 0
                ? `সর্বোচ্চ পাঠক সময়: ${peakHour.labelBn} (${toBengaliNumber(peakHour.views)} ভিউ)`
                : "পাঠকের সময়ভিত্তিক তথ্য এখনো আসেনি"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex h-48 items-end gap-1 pt-4">
        {hours.map((h) => {
          const pct = Math.round((h.views / maxViews) * 100);
          return (
            <div
              key={h.hour}
              title={`${h.labelBn}: ${h.views} ভিউ`}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <div className="flex h-36 w-full items-end justify-center">
                <div
                  className={`w-full max-w-[14px] rounded-t-sm transition-all ${
                    h.views === peakHour.views && h.views > 0
                      ? "bg-orange-600 dark:bg-orange-500"
                      : "bg-slate-300 hover:bg-emerald-600 dark:bg-slate-700 dark:hover:bg-emerald-500"
                  }`}
                  style={{ height: `${h.views > 0 ? Math.max(8, pct) : 3}%` }}
                />
              </div>
              <span className="h-4 text-[9px] font-semibold text-slate-500 tabular-nums-bn dark:text-slate-400">
                {h.hour % 4 === 0 ? toBengaliNumber(h.hour) : ""}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function VisitorAnalyticsDashboard({
  initialData,
}: VisitorAnalyticsDashboardProps) {
  const [data, setData] = useState<VisitorAnalyticsPayload>(initialData);
  const [range, setRange] = useState<AnalyticsRange>(initialData.range);
  const [device, setDevice] = useState<string>("all");
  const [source, setSource] = useState<string>("all");
  const [excludeLocalhost, setExcludeLocalhost] = useState<boolean>(
    initialData.excludeLocalhost
  );
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedQuery, setAppliedQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [purging, setPurging] = useState<boolean>(false);
  const [confirmResetAll, setConfirmResetAll] = useState<boolean>(false);

  // Visitor journey modal & cleanup confirmation modal state
  const dialogRef = useRef<HTMLDialogElement>(null);
  const purgeDialogRef = useRef<HTMLDialogElement>(null);
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);
  const [journey, setJourney] = useState<VisitorJourneyResult | null>(null);
  const [journeyLoading, setJourneyLoading] = useState<boolean>(false);

  const loadAnalytics = useCallback(
    async (opts: {
      range: AnalyticsRange;
      device: string;
      source: string;
      query: string;
      excludeLocalhost: boolean;
      page: number;
      silent?: boolean;
    }) => {
      if (!opts.silent) setLoading(true);
      setFetchError(null);
      try {
        const params = new URLSearchParams({
          range: opts.range,
          device: opts.device,
          source: opts.source,
          excludeLocalhost: String(opts.excludeLocalhost),
          page: String(opts.page),
        });
        if (opts.query) params.set("q", opts.query);

        const res = await fetch(`/api/analytics?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("ডাটা লোড করা যায়নি।");
        }
        const json = (await res.json()) as VisitorAnalyticsPayload;
        setData(json);
      } catch (err) {
        setFetchError(
          err instanceof Error ? err.message : "ভিজিটর বিশ্লেষণ লোড ব্যর্থ হয়েছে।"
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Auto-refresh every 30s when enabled
  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadAnalytics({
        range,
        device,
        source,
        query: appliedQuery,
        excludeLocalhost,
        page,
        silent: true,
      });
    }, 30_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, range, device, source, appliedQuery, excludeLocalhost, page, loadAnalytics]);

  function handleRangeChange(nextRange: AnalyticsRange) {
    setRange(nextRange);
    setPage(1);
    void loadAnalytics({
      range: nextRange,
      device,
      source,
      query: appliedQuery,
      excludeLocalhost,
      page: 1,
    });
  }

  function handleDeviceChange(nextDevice: string) {
    setDevice(nextDevice);
    setPage(1);
    void loadAnalytics({
      range,
      device: nextDevice,
      source,
      query: appliedQuery,
      excludeLocalhost,
      page: 1,
    });
  }

  function handleSourceChange(nextSource: string) {
    setSource(nextSource);
    setPage(1);
    void loadAnalytics({
      range,
      device,
      source: nextSource,
      query: appliedQuery,
      excludeLocalhost,
      page: 1,
    });
  }

  function handleToggleExcludeLocalhost(nextVal: boolean) {
    setExcludeLocalhost(nextVal);
    setPage(1);
    void loadAnalytics({
      range,
      device,
      source,
      query: appliedQuery,
      excludeLocalhost: nextVal,
      page: 1,
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setAppliedQuery(trimmed);
    setPage(1);
    void loadAnalytics({
      range,
      device,
      source,
      query: trimmed,
      excludeLocalhost,
      page: 1,
    });
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    void loadAnalytics({
      range,
      device,
      source,
      query: appliedQuery,
      excludeLocalhost,
      page: nextPage,
    });
  }

  async function openVisitorJourney(visitorId: string) {
    setSelectedVisitorId(visitorId);
    setJourney(null);
    setJourneyLoading(true);
    dialogRef.current?.showModal();

    try {
      const res = await fetch(
        `/api/analytics?visitorId=${encodeURIComponent(visitorId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as VisitorJourneyResult;
        setJourney(json);
      }
    } finally {
      setJourneyLoading(false);
    }
  }

  function closeVisitorModal() {
    dialogRef.current?.close();
    setSelectedVisitorId(null);
    setJourney(null);
  }

  function closePurgeModal() {
    setConfirmResetAll(false);
    purgeDialogRef.current?.close();
  }

  async function handleCleanupData(mode: AnalyticsCleanupMode) {
    setPurging(true);
    setFetchError(null);
    setStatusMessage(null);
    try {
      const url =
        mode === "older"
          ? "/api/analytics?mode=older&olderThanDays=90"
          : `/api/analytics?mode=${mode}`;
      const res = await fetch(url, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => null)) as {
        deletedCount?: number;
        error?: string;
      } | null;

      if (!res.ok) {
        throw new Error(json?.error || "ভিজিটর লগ পরিষ্কার করা যায়নি।");
      }

      const deleted = json?.deletedCount ?? 0;
      closePurgeModal();

      if (mode === "demo") {
        setStatusMessage(
          deleted > 0
            ? `${toBengaliNumber(deleted)}টি ডেমো / লোকালহোস্ট টেস্ট রেকর্ড সফলভাবে মুছে ফেলা হয়েছে।`
            : "কোনো ডেমো বা লোকালহোস্ট টেস্ট রেকর্ড পাওয়া যায়নি।"
        );
      } else if (mode === "all") {
        setStatusMessage(
          deleted > 0
            ? `মোট ${toBengaliNumber(deleted)}টি ভিজিটর রেকর্ড মুছে নতুন করে রিয়েল ডাটা সংগ্রহ শুরু হয়েছে।`
            : "ডাটাবেসে মুছে ফেলার মতো কোনো ভিজিটর রেকর্ড নেই।"
        );
      } else {
        setStatusMessage(
          deleted > 0
            ? `৯০ দিনের বেশি পুরোনো ${toBengaliNumber(deleted)}টি ভিজিটর লগ সফলভাবে পরিষ্কার করা হয়েছে।`
            : "৯০ দিনের বেশি পুরোনো কোনো লগ পাওয়া যায়নি।"
        );
      }

      setPage(1);
      await loadAnalytics({
        range,
        device,
        source,
        query: appliedQuery,
        excludeLocalhost,
        page: 1,
      });
    } catch (err) {
      closePurgeModal();
      setFetchError(
        err instanceof Error ? err.message : "ভিজিটর লগ পরিষ্কার করা যায়নি।"
      );
    } finally {
      setPurging(false);
    }
  }

  const csvExportHref = useMemo(() => {
    const params = new URLSearchParams({
      format: "csv",
      range,
      device,
      source,
      excludeLocalhost: String(excludeLocalhost),
    });
    if (appliedQuery) params.set("q", appliedQuery);
    return `/api/analytics?${params.toString()}`;
  }, [range, device, source, excludeLocalhost, appliedQuery]);

  const availableSources = useMemo(() => {
    const set = new Set<string>([
      "Direct",
      "Facebook",
      "Google",
      "WhatsApp",
      "YouTube",
      "Telegram",
      "TikTok",
      "Internal",
      "Search",
      "Referral",
    ]);
    for (const s of data.breakdowns.sources) {
      set.add(s.label);
    }
    return Array.from(set);
  }, [data.breakdowns.sources]);

  const totalAudienceForLoyalty =
    data.summary.newVisitors + data.summary.returningVisitors;
  const newVisitorPct =
    totalAudienceForLoyalty > 0
      ? Math.round((data.summary.newVisitors / totalAudienceForLoyalty) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              ভিজিটর ও ট্রাফিক বিশ্লেষণ
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              </span>
              এখন সক্রিয়: {toBengaliNumber(data.summary.activeNow)} জন
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            সম্পূর্ণ রিয়েল পাঠক ডাটা — পেজ ভিউ, পাঠ সময়, স্ক্রল গভীরতা, ট্রাফিক সোর্স এবং লাইভ কার্যক্রম।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="সময়সীমা নির্বাচন"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs dark:border-slate-700 dark:bg-slate-900"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleRangeChange(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  range === opt.value
                    ? "bg-emerald-800 text-white dark:bg-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            aria-pressed={autoRefresh}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              autoRefresh
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{autoRefresh ? "অটো-রিফ্রেশ চালু" : "অটো-রিফ্রেশ"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void loadAnalytics({
                range,
                device,
                source,
                query: appliedQuery,
                excludeLocalhost,
                page,
              })
            }
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>রিফ্রেশ</span>
          </button>

          <a
            href={csvExportHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-500"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV এক্সপোর্ট</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setConfirmResetAll(false);
              purgeDialogRef.current?.showModal();
            }}
            disabled={purging}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 shadow-2xs hover:bg-red-100 disabled:opacity-60 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ডাটা পরিষ্কার</span>
          </button>
        </div>
      </div>

      {/* Localhost Test Traffic Banner (when present) */}
      {data.localhostRowsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs dark:border-amber-800/60 dark:bg-amber-950/40">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <Filter className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span className="font-semibold">
              ডাটাবেসে {toBengaliNumber(data.localhostRowsCount)}টি লোকালহোস্ট (Localhost) টেস্ট ভিজিট পাওয়া গেছে।
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleExcludeLocalhost(!excludeLocalhost)}
              className={`rounded-lg border px-3 py-1 font-bold transition ${
                excludeLocalhost
                  ? "border-emerald-300 bg-emerald-700 text-white"
                  : "border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
              }`}
            >
              {excludeLocalhost ? "লোকালহোস্ট লুকানো আছে (সব দেখুন)" : "লোকালহোস্ট লুকান"}
            </button>
            <button
              type="button"
              onClick={() => void handleCleanupData("demo")}
              disabled={purging}
              className="rounded-lg border border-red-200 bg-red-600 px-3 py-1 font-bold text-white hover:bg-red-700 disabled:opacity-60"
            >
              লোকালহোস্ট/টেস্ট ডাটা মুছুন
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          {statusMessage}
        </div>
      )}

      {fetchError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
        >
          {fetchError}
        </div>
      )}

      {/* Executive KPI Strip (6 Cards) */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>মোট পেজ ভিউ</span>
            <Eye className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 tabular-nums-bn dark:text-slate-100">
              {toBengaliNumber(data.summary.totalViews)}
            </span>
            <DeltaPill delta={data.summary.viewsDeltaPct} />
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500 tabular-nums-bn dark:text-slate-400">
            আজ: {toBengaliNumber(data.summary.todayViews)} ভিউ
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <span>ইউনিক ভিজিটর</span>
            <Users className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-950 tabular-nums-bn dark:text-emerald-100">
              {toBengaliNumber(data.summary.uniqueVisitors)}
            </span>
            <DeltaPill delta={data.summary.uniqueDeltaPct} />
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-800/85 tabular-nums-bn dark:text-emerald-300/85">
            আজ: {toBengaliNumber(data.summary.todayUnique)} জন
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>সেশন ও বাউন্স রেট</span>
            <BarChart3 className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-slate-900 tabular-nums-bn dark:text-slate-100">
            {toBengaliNumber(data.summary.totalSessions)}
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500 tabular-nums-bn dark:text-slate-400">
            গড় {toBengaliNumber(data.summary.avgPagesPerSession)} পেজ • বাউন্স {toBengaliNumber(data.summary.bounceRatePct)}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>গড় পাঠ সময়</span>
            <Timer className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums-bn dark:text-slate-100 sm:text-3xl">
            {formatDurationBn(data.summary.avgDurationSeconds)}
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500 tabular-nums-bn dark:text-slate-400">
            গড় স্ক্রল গভীরতা: {toBengaliNumber(data.summary.avgScrollPct)}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>মোবাইল পাঠক</span>
            <Smartphone className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-slate-900 tabular-nums-bn dark:text-slate-100">
            {toBengaliNumber(data.summary.mobileSharePct)}%
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500 tabular-nums-bn dark:text-slate-400">
            নতুন {toBengaliNumber(data.summary.newVisitors)} • নিয়মিত {toBengaliNumber(data.summary.returningVisitors)}
          </div>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 shadow-2xs dark:border-orange-800/60 dark:bg-orange-950/40">
          <div className="flex items-center justify-between text-xs font-bold text-orange-900 dark:text-orange-200">
            <span>লাইভ পাঠক (১৫মি.)</span>
            <Activity className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-orange-700 tabular-nums-bn dark:text-orange-300">
            {toBengaliNumber(data.summary.activeNow)}
          </div>
          <div className="mt-1 text-xs font-medium text-orange-900/80 dark:text-orange-200/80">
            {toBengaliNumber(data.summary.activeSessionsNow)} সেশন • {formatRelativeTimeBn(data.generatedAt)}
          </div>
        </div>
      </div>

      {/* Active Readers Right Now Strip */}
      {data.activePages.length > 0 && (
        <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
            <Radio className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>এই মুহূর্তে পাঠকেরা যে পেজগুলো পড়ছেন (গত ১৫ মিনিট)</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {data.activePages.map((ap) => (
              <Link
                key={ap.path}
                href={ap.path}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-white px-3 py-2 text-xs transition hover:border-orange-300 dark:border-emerald-800/60 dark:bg-slate-900"
              >
                <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                  {ap.label}
                </span>
                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums-bn dark:bg-emerald-900/70 dark:text-emerald-200">
                  {toBengaliNumber(ap.activeReaders)} জন
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DailyTrafficChart series={data.dailySeries} />
        </div>
        <div className="lg:col-span-4">
          <HourlyChart hours={data.hourlyDistribution} />
        </div>
      </div>

      {/* Breakdowns Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <BreakdownCard
          title="প্রবেশ ট্রাফিক সোর্স"
          icon={<Share2 className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />}
          items={data.breakdowns.sources}
          emptyText="বাহ্যিক সোর্স তথ্য এখনো নেই"
          barColorClass="bg-orange-600 dark:bg-orange-500"
          footerNote={
            data.summary.internalNavCount > 0
              ? `সাইটের অভ্যন্তরীণ নেভিগেশন: ${toBengaliNumber(data.summary.internalNavCount)} ভিউ`
              : null
          }
        />

        {/* Devices + New vs Returning */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <UserCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ডিভাইস ও পাঠকের ধরন
            </h2>
          </div>

          {totalAudienceForLoyalty > 0 && (
            <div className="mb-4 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-emerald-800 dark:text-emerald-300">
                  নতুন: {toBengaliNumber(data.summary.newVisitors)} ({toBengaliNumber(newVisitorPct)}%)
                </span>
                <span className="text-orange-700 dark:text-orange-300">
                  নিয়মিত: {toBengaliNumber(data.summary.returningVisitors)}
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-orange-200 dark:bg-orange-950">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${newVisitorPct}%` }}
                />
              </div>
            </div>
          )}

          {data.breakdowns.devices.length === 0 ? (
            <p className="py-6 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
              ডিভাইস তথ্য এখনো নেই
            </p>
          ) : (
            <ul className="space-y-3">
              {data.breakdowns.devices.map((item) => (
                <li key={item.key ?? item.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <span className="shrink-0 font-bold text-slate-700 tabular-nums-bn dark:text-slate-300">
                      {toBengaliNumber(item.count)}{" "}
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        ({toBengaliNumber(item.pct)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                      style={{ width: `${Math.max(3, Math.min(100, item.pct))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <BreakdownCard
          title="ব্রাউজার"
          icon={<Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />}
          items={data.breakdowns.browsers}
          emptyText="ব্রাউজার তথ্য এখনো নেই"
          barColorClass="bg-blue-600 dark:bg-blue-500"
        />
        <BreakdownCard
          title="অপারেটিং সিস্টেম"
          icon={<Laptop className="h-4 w-4 text-slate-700 dark:text-slate-300" aria-hidden="true" />}
          items={data.breakdowns.operatingSystems}
          emptyText="OS তথ্য এখনো নেই"
          barColorClass="bg-slate-700 dark:bg-slate-400"
        />
        <BreakdownCard
          title="অবস্থান (শহর/দেশ)"
          icon={<MapPin className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />}
          items={data.breakdowns.locations}
          emptyText="অবস্থান তথ্য এখনো নেই"
          barColorClass="bg-rose-600 dark:bg-rose-500"
        />
      </div>

      {/* Top Articles & Top Pages */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              সর্বাধিক পঠিত সংবাদ
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              শীর্ষ ৮টি
            </span>
          </div>

          {data.topArticles.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              এই সময়ের মধ্যে কোনো সংবাদ পাঠ রেকর্ড হয়নি।
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.topArticles.map((art, index) => {
                const cat = art.category
                  ? CATEGORY_BY_KEY[art.category as ArticleCategory]
                  : null;
                return (
                  <div
                    key={art.slug}
                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700 tabular-nums-bn dark:bg-slate-800 dark:text-slate-200">
                        {toBengaliNumber(index + 1)}
                      </span>
                      <div className="min-w-0">
                        {art.exists ? (
                          <Link
                            href={art.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="line-clamp-2 text-sm font-bold text-slate-900 hover:text-orange-700 dark:text-slate-100 dark:hover:text-orange-400"
                          >
                            {art.title}
                          </Link>
                        ) : (
                          <span className="line-clamp-2 text-sm font-bold text-slate-600 dark:text-slate-300">
                            {art.title}
                          </span>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {art.published ? (
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              প্রকাশিত
                            </span>
                          ) : art.exists ? (
                            <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              খসড়া
                            </span>
                          ) : (
                            <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              অজানা পাথ
                            </span>
                          )}
                          {cat && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {cat.labelBn}
                            </span>
                          )}
                          {art.avgDurationSeconds > 0 && (
                            <span className="font-semibold text-blue-700 dark:text-blue-300">
                              গড় পাঠ: {formatDurationBn(art.avgDurationSeconds)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums-bn">
                      <div className="text-sm font-bold text-emerald-800 dark:text-emerald-400">
                        {toBengaliNumber(art.views)} ভিউ
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {toBengaliNumber(art.uniqueVisitors)} জন পাঠক
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              জনপ্রিয় পেজসমূহ
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              সকল পাবলিক রুট
            </span>
          </div>

          {data.topPages.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              এখনো কোনো পেজ ভিজিট রেকর্ড হয়নি।
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.topPages.map((item, index) => (
                <div
                  key={item.path}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700 tabular-nums-bn dark:bg-slate-800 dark:text-slate-200">
                      {toBengaliNumber(index + 1)}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.label}
                      </div>
                      <div className="flex items-center gap-2 truncate text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">{item.path}</span>
                        {item.avgDurationSeconds > 0 && (
                          <span className="shrink-0 font-semibold text-blue-700 dark:text-blue-300">
                            • {formatDurationBn(item.avgDurationSeconds)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right tabular-nums-bn">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {toBengaliNumber(item.views)} ভিউ
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {toBengaliNumber(item.uniqueVisitors)} জন
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Detailed Visitor Activity Log Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              বিস্তারিত ভিজিটর লগ ({toBengaliNumber(data.recentVisits.total)}টি রেকর্ড)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              যেকোনো ভিজিটর আইডিতে ক্লিক করলে তার সম্পূর্ণ ভ্রমণ ইতিহাস (Journey) দেখতে পাবেন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="পেজ, শহর, ব্রাউজার, IP..."
                  aria-label="ভিজিটর লগে খুঁজুন"
                  className="w-48 rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:w-56"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900 dark:bg-emerald-700"
              >
                খুঁজুন
              </button>
            </form>

            <select
              aria-label="ডিভাইস ফিল্টার"
              value={device}
              onChange={(e) => handleDeviceChange(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">সব ডিভাইস</option>
              <option value="mobile">মোবাইল</option>
              <option value="desktop">ডেস্কটপ</option>
              <option value="tablet">ট্যাবলেট</option>
            </select>

            <select
              aria-label="সোর্স ফিল্টার"
              value={source}
              onChange={(e) => handleSourceChange(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">সব সোর্স</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>
        </div>

        {data.recentVisits.items.length === 0 ? (
          <div className="p-10 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            কোনো রিয়েল ভিজিটর রেকর্ড এখনো পাওয়া যায়নি। পাবলিক পোর্টালের যেকোনো পেজ ভিজিট করলে এখানে রিয়েল-টাইমে তথ্য যুক্ত হবে।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">সময়</th>
                  <th className="px-4 py-3">ভিজিটর</th>
                  <th className="px-4 py-3">ভিজিট করা পেজ</th>
                  <th className="px-4 py-3">এনগেজমেন্ট</th>
                  <th className="px-4 py-3">ট্রাফিক সোর্স</th>
                  <th className="px-4 py-3">ডিভাইস ও ব্রাউজার</th>
                  <th className="px-4 py-3">অবস্থান ও নেটওয়ার্ক</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentVisits.items.map((visit) => (
                  <tr
                    key={visit.id}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {formatRelativeTimeBn(visit.visitedAt)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {formatBengaliDate(visit.visitedAt, {
                          includeWeekday: false,
                          includeTime: true,
                        })}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => void openVisitorJourney(visit.visitorId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                      >
                        <span>#{visit.visitorId.slice(-8)}</span>
                      </button>
                      <div className="mt-1 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        সেশন: {visit.sessionId.slice(-6)}
                      </div>
                    </td>

                    <td className="max-w-[260px] px-4 py-3 align-top">
                      <Link
                        href={visit.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1 font-bold text-slate-900 hover:text-orange-700 dark:text-slate-100 dark:hover:text-orange-400"
                      >
                        <span className="line-clamp-2">{visit.resolvedLabel}</span>
                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                      </Link>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {visit.path}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-top tabular-nums-bn">
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        {visit.durationSeconds > 0
                          ? formatDurationBn(visit.durationSeconds)
                          : "—"}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                            style={{ width: `${Math.min(100, Math.max(0, visit.maxScrollPct))}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {toBengaliNumber(visit.maxScrollPct)}%
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getSourceBadgeClass(
                          visit.referrerSource
                        )}`}
                      >
                        {visit.referrerSource}
                      </span>
                      {visit.utmCampaign && (
                        <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                          Campaign: {visit.utmCampaign}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <DeviceIcon deviceType={visit.deviceType} />
                        <span>
                          {visit.os} • {visit.browser}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {visit.screenSize || "—"}
                        {visit.language ? ` • ${visit.language}` : ""}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {visit.locationLabel}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {visit.maskedIp || "—"}
                        {visit.timezone ? ` • ${visit.timezone}` : ""}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data.recentVisits.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs dark:border-slate-800">
            <span className="font-semibold text-slate-600 tabular-nums-bn dark:text-slate-400">
              পৃষ্ঠা {toBengaliNumber(data.recentVisits.page)} /{" "}
              {toBengaliNumber(data.recentVisits.totalPages)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={data.recentVisits.page <= 1 || loading}
                onClick={() => handlePageChange(data.recentVisits.page - 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                ← আগের পৃষ্ঠা
              </button>
              <button
                type="button"
                disabled={
                  data.recentVisits.page >= data.recentVisits.totalPages || loading
                }
                onClick={() => handlePageChange(data.recentVisits.page + 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                পরের পৃষ্ঠা →
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Visitor Journey Native Modal */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          closeVisitorModal();
        }}
        className="m-auto w-[min(94vw,44rem)] rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/70">
          <div>
            <h3 className="text-base font-bold">
              ভিজিটর বিস্তারিত ভ্রমণ ইতিহাস (Journey)
            </h3>
            {selectedVisitorId && (
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                ID: {selectedVisitorId}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeVisitorModal}
            aria-label="বন্ধ করুন"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
          {journeyLoading ? (
            <div className="py-10 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
              ভিজিটরের বিস্তারিত তথ্য লোড হচ্ছে...
            </div>
          ) : journey ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    মোট ভিউ
                  </div>
                  <div className="mt-1 text-xl font-bold tabular-nums-bn">
                    {toBengaliNumber(journey.totalViews)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    সেশন ও গড় সময়
                  </div>
                  <div className="mt-1 text-sm font-bold tabular-nums-bn">
                    {toBengaliNumber(journey.totalSessions)} সেশন • {formatDurationBn(journey.avgDurationSeconds)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    প্রথম ভিজিট
                  </div>
                  <div className="mt-1 text-xs font-bold">
                    {formatRelativeTimeBn(journey.firstSeen)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    সর্বশেষ ভিজিট
                  </div>
                  <div className="mt-1 text-xs font-bold">
                    {formatRelativeTimeBn(journey.lastSeen)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 p-4 text-xs dark:border-slate-800 sm:grid-cols-3">
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400">
                    ডিভাইসসমূহ
                  </div>
                  <div className="mt-1 font-semibold">{journey.devices.join(", ")}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400">
                    অবস্থান / IP
                  </div>
                  <div className="mt-1 font-semibold">{journey.locations.join(", ")}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400">
                    ট্রাফিক সোর্স
                  </div>
                  <div className="mt-1 font-semibold">{journey.sources.join(", ")}</div>
                </div>
              </div>

              <div>
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  ভিজিট করা পেজের ক্রম ({toBengaliNumber(journey.visits.length)}টি সাম্প্রতিক)
                </h4>
                <ol className="space-y-2.5 border-l-2 border-emerald-200 pl-4 dark:border-emerald-800">
                  {journey.visits.map((v) => (
                    <li key={v.id} className="relative text-xs">
                      <span
                        className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={v.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-slate-900 hover:text-orange-700 dark:text-slate-100 dark:hover:text-orange-400"
                        >
                          {v.resolvedLabel}
                        </Link>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {formatBengaliDate(v.visitedAt, {
                            includeWeekday: false,
                            includeTime: true,
                          })}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{v.path}</span>
                        <span>•</span>
                        <span>{v.referrerSource}</span>
                        {v.durationSeconds > 0 && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-blue-700 dark:text-blue-300">
                              পাঠ: {formatDurationBn(v.durationSeconds)}
                            </span>
                          </>
                        )}
                        {v.maxScrollPct > 0 && (
                          <>
                            <span>•</span>
                            <span>স্ক্রল: {toBengaliNumber(v.maxScrollPct)}%</span>
                          </>
                        )}
                        {v.viewportSize && (
                          <>
                            <span>•</span>
                            <span>Viewport: {v.viewportSize}</span>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              ভিজিটরের তথ্য পাওয়া যায়নি।
            </div>
          )}
        </div>
      </dialog>

      {/* Visitor Data Cleanup & Reset <dialog> */}
      <dialog
        ref={purgeDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="purge-logs-title"
        onCancel={(e) => {
          e.preventDefault();
          closePurgeModal();
        }}
        className="m-auto w-[min(94vw,490px)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="purge-logs-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ভিজিটর ডাটা ব্যবস্থাপনা ও পরিষ্কার
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              ডেমো বা টেস্ট রেকর্ড বাদ দিয়ে শুধুমাত্র প্রকৃত (Original) ভিজিটর ডাটা সংরক্ষণ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={closePurgeModal}
            aria-label="বন্ধ করুন"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/30">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ১. ডেমো ও লোকালহোস্ট টেস্ট রেকর্ড মুছুন
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Localhost IP এবং demo_/test_/seed_ আইডিযুক্ত পরীক্ষামূলক ভিজিটর লগগুলো মুছে ফেলা হবে।
            </p>
            <button
              type="button"
              onClick={() => void handleCleanupData("demo")}
              disabled={purging}
              className="mt-2.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {purging ? "প্রক্রিয়াধীন..." : "ডেমো / টেস্ট ডাটা মুছুন"}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ২. ৯০ দিনের পুরোনো লগ পরিষ্কার করুন
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              সাম্প্রতিক ৯০ দিনের রিয়েল ভিজিটর ডাটা রেখে এর চেয়ে পুরোনো লগগুলো মুছে ডাটাবেস হালকা রাখুন।
            </p>
            <button
              type="button"
              onClick={() => void handleCleanupData("older")}
              disabled={purging}
              className="mt-2.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900 disabled:opacity-60 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              {purging ? "প্রক্রিয়াধীন..." : "৯০+ দিনের লগ মুছুন"}
            </button>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 dark:border-red-800/60 dark:bg-red-950/30">
            <div className="flex items-center gap-1.5 text-sm font-bold text-red-800 dark:text-red-300">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>৩. সকল ভিজিটর লগ রিসেট করুন</span>
            </div>
            <p className="mt-0.5 text-xs text-red-700/90 dark:text-red-300/80">
              ডাটাবেসের সকল ভিজিটর রেকর্ড স্থায়ীভাবে মুছে একদম শূন্য থেকে নতুন রিয়েল ডাটা সংগ্রহ শুরু হবে।
            </p>
            {!confirmResetAll ? (
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                disabled={purging}
                className="mt-2.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 dark:border-red-700 dark:bg-slate-900 dark:text-red-300"
              >
                সব ডাটা রিসেট করতে চাই...
              </button>
            ) : (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCleanupData("all")}
                  disabled={purging}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {purging ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, সব ভিজিটর লগ স্থায়ীভাবে মুছুন"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(false)}
                  disabled={purging}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  বাতিল
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
