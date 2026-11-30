import React from "react";
import Link from "next/link";
import { Search, PhoneCall, Shield } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";
import { FacebookIcon } from "@/components/FacebookIcon";
import { MobilePortalMenu } from "@/components/MobilePortalMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CATEGORIES } from "@/lib/categories";
import { formatBengaliDate } from "@/lib/bengali";
import { FACEBOOK_PAGE_URL } from "@/lib/site";

interface PortalHeaderProps {
  activeCategorySlug?: string;
  initialQuery?: string;
  brandName?: string;
  brandTagline?: string;
}

export function PortalHeader({
  activeCategorySlug,
  initialQuery = "",
  brandName = "আখি পোল্ট্রি ফার্ম",
  brandTagline = "পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
}: PortalHeaderProps) {
  const todayBn = formatBengaliDate(new Date(), { includeWeekday: true });

  return (
    <header className="site-header sticky top-0 z-40 border-b border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      {/* Top Emerald Utility Bar */}
      <div className="bg-[#065F46] text-white dark:border-b dark:border-emerald-800/60 dark:bg-[#044E3B]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:gap-3 sm:px-6 sm:text-xs">
          <div className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-50 sm:gap-2">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-orange-400" aria-hidden="true" />
            <span className="truncate">{todayBn} | ঢাকা</span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-emerald-100 hover:text-white"
            >
              <FacebookIcon className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              <span>ফেসবুক পেজ</span>
            </a>
            <Link
              href="/#contact"
              className="hidden items-center gap-1 whitespace-nowrap font-semibold text-emerald-100 hover:text-white sm:inline-flex"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>খামারি সেবা ও যোগাযোগ</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-800/80 px-2 py-0.5 font-semibold text-emerald-50 hover:bg-emerald-700"
            >
              <Shield className="h-3 w-3 shrink-0 text-orange-300" aria-hidden="true" />
              <span>নিউজরুম</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Masthead + Search + Theme Toggle + Mobile Menu Trigger */}
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <AkhiLogo size={40} priority />
            <div className="min-w-0">
              <div className="font-heading truncate text-lg font-bold leading-none tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                {brandName}
              </div>
              <div className="mt-1 truncate text-[11px] font-semibold text-orange-600 dark:text-orange-400 sm:text-xs">
                {brandTagline}
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:flex-1 sm:gap-2.5">
            <search className="hidden w-full max-w-xs sm:block">
              <form action="/search" method="GET" className="relative">
                <label htmlFor="portal-search-desktop" className="visually-hidden">
                  সংবাদ খুঁজুন
                </label>
                <input
                  id="portal-search-desktop"
                  type="search"
                  name="q"
                  defaultValue={initialQuery}
                  enterKeyHint="search"
                  placeholder="সংবাদ বা বাজারদর খুঁজুন..."
                  className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pl-4 pr-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-orange-400 dark:focus:bg-slate-800"
                />
                <button
                  type="submit"
                  aria-label="খুঁজুন"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-orange-600 p-1.5 text-white hover:bg-orange-700"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </search>

            <div className="hidden sm:block">
              <ThemeToggle variant="popover" align="right" />
            </div>

            {/* Mobile Navigation Drawer (Facebook In-App WebView friendly) */}
            <MobilePortalMenu
              activeCategorySlug={activeCategorySlug}
              initialQuery={initialQuery}
            />
          </div>
        </div>
      </div>

      {/* Category Navigation Bar */}
      <nav
        aria-label="সংবাদের বিভাগ"
        className="border-t border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60"
      >
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          <Link
            href="/"
            aria-current={!activeCategorySlug ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${
              !activeCategorySlug
                ? "bg-orange-600 text-white shadow-2xs"
                : "text-slate-700 hover:bg-white hover:text-orange-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-orange-400"
            }`}
          >
            প্রচ্ছদ
          </Link>

          {CATEGORIES.map((cat) => {
            const isCurrent = activeCategorySlug === cat.slug;
            return (
              <Link
                key={cat.key}
                href={`/category/${cat.slug}`}
                aria-current={isCurrent ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${
                  isCurrent
                    ? "bg-orange-600 text-white shadow-2xs"
                    : "text-slate-700 hover:bg-white hover:text-orange-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-orange-400"
                }`}
              >
                {cat.labelBn}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
