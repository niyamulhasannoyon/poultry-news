import React from "react";
import Link from "next/link";
import { Menu, Search, PhoneCall, Shield } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";
import { FacebookIcon } from "@/components/FacebookIcon";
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
    <header className="site-header sticky top-0 z-40 border-b border-slate-200 bg-white shadow-2xs">
      {/* Top Emerald Utility Bar */}
      <div className="bg-[#065F46] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-xs sm:px-6">
          <div className="flex items-center gap-2 font-medium text-emerald-50">
            <span className="inline-block h-2 w-2 rounded-full bg-orange-400" aria-hidden="true" />
            <span>{todayBn} | ঢাকা</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-100 hover:text-white"
            >
              <FacebookIcon className="h-3.5 w-3.5 text-sky-300" />
              <span>ফেসবুক পেজ</span>
            </a>
            <Link
              href="/#contact"
              className="hidden items-center gap-1 font-semibold text-emerald-100 hover:text-white sm:inline-flex"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>খামারি সেবা ও যোগাযোগ</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-md bg-emerald-800/80 px-2 py-0.5 font-semibold text-emerald-50 hover:bg-emerald-700"
            >
              <Shield className="h-3 w-3 text-orange-300" aria-hidden="true" />
              <span>নিউজরুম</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Masthead + Search + Mobile Menu Trigger */}
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <AkhiLogo size={42} />
            <div>
              <div className="font-heading text-xl font-bold leading-none tracking-tight text-slate-900 sm:text-2xl">
                {brandName}
              </div>
              <div className="mt-1 text-xs font-semibold text-orange-600">
                {brandTagline}
              </div>
            </div>
          </Link>

          <div className="flex flex-1 items-center justify-end gap-2.5">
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
                  className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pl-4 pr-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-orange-500 focus:bg-white"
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

            {/* Mobile Popover Menu Trigger (Native Popover API) */}
            <button
              type="button"
              popoverTarget="mobile-portal-menu"
              popoverTargetAction="toggle"
              aria-controls="mobile-portal-menu"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 sm:hidden"
            >
              <Menu className="h-4 w-4 text-orange-600" aria-hidden="true" />
              <span>মেনু</span>
            </button>

            <div
              id="mobile-portal-menu"
              popover="auto"
              className="fixed inset-x-4 top-28 m-0 w-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:hidden"
            >
              <search className="mb-3 sm:hidden">
                <form action="/search" method="GET" className="relative">
                  <label htmlFor="portal-search-mobile" className="visually-hidden">
                    সংবাদ খুঁজুন
                  </label>
                  <input
                    id="portal-search-mobile"
                    type="search"
                    name="q"
                    defaultValue={initialQuery}
                    enterKeyHint="search"
                    placeholder="সংবাদ খুঁজুন..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900"
                  />
                  <button
                    type="submit"
                    aria-label="খুঁজুন"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-orange-600 p-1.5 text-white"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </search>

              <ul className="space-y-1">
                <li>
                  <Link
                    href="/"
                    aria-current={!activeCategorySlug ? "page" : undefined}
                    className={`block rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                      !activeCategorySlug
                        ? "bg-orange-50 text-orange-700"
                        : "text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    সব খবর (প্রচ্ছদ)
                  </Link>
                </li>
                {CATEGORIES.map((cat) => {
                  const isCurrent = activeCategorySlug === cat.slug;
                  return (
                    <li key={cat.key}>
                      <Link
                        href={`/category/${cat.slug}`}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`block rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                          isCurrent
                            ? "bg-orange-50 text-orange-700"
                            : "text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        {cat.labelBn}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Category Navigation Bar */}
      <nav
        aria-label="সংবাদের বিভাগ"
        className="border-t border-slate-100 bg-slate-50/80"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          <Link
            href="/"
            aria-current={!activeCategorySlug ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${
              !activeCategorySlug
                ? "bg-orange-600 text-white shadow-2xs"
                : "text-slate-700 hover:bg-white hover:text-orange-700"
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
                    : "text-slate-700 hover:bg-white hover:text-orange-700"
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
