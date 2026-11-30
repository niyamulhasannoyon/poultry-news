"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Newspaper,
  PlusCircle,
  TrendingUp,
  Image as ImageIcon,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  User,
  BarChart3,
} from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AdminNavProps {
  adminName?: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "সংবাদ তালিকা", icon: Newspaper, exact: true },
  { href: "/admin/articles/new", label: "নতুন সংবাদ", icon: PlusCircle, exact: false },
  { href: "/admin/market-rates", label: "বাজার দর", icon: TrendingUp, exact: false },
  { href: "/admin/photocard", label: "ফটোকার্ড স্টুডিও", icon: ImageIcon, exact: false },
  { href: "/admin/analytics", label: "ভিজিটর বিশ্লেষণ", icon: BarChart3, exact: false },
  { href: "/admin/settings", label: "সেটিংস", icon: Settings, exact: false },
];

export function AdminNav({ adminName = "এডিটর" }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const headerRef = useRef<HTMLElement>(null);
  const navRowRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const lastCollapsedWidthRef = useRef<number>(0);

  const [isWide, setIsWide] = useState(false);

  const activeItem =
    NAV_ITEMS.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  useLayoutEffect(() => {
    const headerEl = headerRef.current;
    const navRowEl = navRowRef.current;
    const menuEl = menuRef.current;
    if (!headerEl || !navRowEl || !menuEl) return;

    let rafId = 0;

    const measureLayout = (force = false) => {
      const currentWidth = navRowEl.clientWidth;
      const currentlyWide = headerEl.classList.contains("is-wide");

      // While collapsed, only re-measure when width has grown (avoids layout thrashing)
      if (!force && !currentlyWide && currentWidth <= lastCollapsedWidthRef.current) {
        return;
      }

      let wasOpen = false;
      try {
        wasOpen = menuEl.matches(":popover-open");
      } catch {
        wasOpen = false;
      }

      headerEl.classList.add("is-measuring", "is-wide");
      menuEl.removeAttribute("popover");

      const fits = navRowEl.scrollWidth <= navRowEl.clientWidth + 1;

      if (!fits) {
        headerEl.classList.remove("is-wide");
        menuEl.setAttribute("popover", "auto");
        lastCollapsedWidthRef.current = currentWidth;
        if (wasOpen) {
          try {
            menuEl.showPopover?.();
          } catch {
            // Ignore if popover cannot be reopened immediately
          }
        }
      } else {
        lastCollapsedWidthRef.current = 0;
      }

      setIsWide(fits);

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        headerEl.classList.remove("is-measuring");
      });
    };

    measureLayout(true);

    const observer = new ResizeObserver(() => {
      measureLayout(false);
    });
    observer.observe(headerEl);
    observer.observe(menuEl);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => measureLayout(true)).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function closePopoverIfCollapsed() {
    const menuEl = menuRef.current;
    if (!menuEl || isWide) return;
    try {
      if (menuEl.matches(":popover-open")) {
        menuEl.hidePopover?.();
      }
    } catch {
      // Ignore if popover API is unavailable
    }
  }

  return (
    <header
      ref={headerRef}
      className={`admin-header sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-2xs backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 ${
        isWide ? "is-wide" : ""
      }`}
    >
      {/* Subtle Brand Accent Strip */}
      <div
        className="h-1 w-full bg-gradient-to-r from-[#065F46] via-emerald-600 to-[#EA580C]"
        aria-hidden="true"
      />

      {/* Top Masthead: Brand + User Identity & Quick Actions */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <Link
          href="/admin"
          className="flex min-w-0 shrink-0 items-center gap-3 rounded-xl py-0.5"
        >
          <AkhiLogo size={38} />
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-bold leading-none text-slate-900 dark:text-slate-100 sm:text-lg">
                আখি পোল্ট্রি ফার্ম
              </span>
              <span className="hidden rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-950/80 dark:text-emerald-300 dark:ring-emerald-700/60 sm:inline-block">
                নিউজরুম
              </span>
            </div>
            <div className="mt-0.5 hidden text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:block sm:text-xs">
              সম্পাদনা ও ফটোকার্ড স্টুডিও
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:inline-flex">
            <User className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>{adminName}</span>
          </div>

          <span
            className="hidden h-5 w-px bg-slate-200 dark:bg-slate-700 md:inline-block"
            aria-hidden="true"
          />

          <ThemeToggle variant="popover" align="right" compact />

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300 sm:px-3"
          >
            <span className="sm:hidden">পোর্টাল</span>
            <span className="hidden sm:inline">পোর্টাল দেখুন</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-red-800 dark:hover:bg-red-950/50 dark:hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* Bottom Navigation Bar: Single Semantic Tree (Inline on Wide, Popover on Narrow) */}
      <div className="border-t border-slate-200/80 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/80">
        <div
          ref={navRowRef}
          className="admin-nav-row mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6"
        >
          <nav aria-label="অ্যাডমিন নেভিগেশন" className="flex items-center gap-3">
            <button
              type="button"
              popoverTarget="admin-nav-menu"
              popoverTargetAction="toggle"
              aria-controls="admin-nav-menu"
              className="admin-menu-button inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Menu className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>মেনু</span>
            </button>

            <ul
              id="admin-nav-menu"
              ref={menuRef}
              popover={isWide ? undefined : "auto"}
              className="admin-site-menu"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={closePopoverIfCollapsed}
                      className={`admin-nav-link inline-flex min-h-[38px] w-full items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                        active
                          ? "border-orange-200 bg-white text-orange-700 dark:border-orange-500/40 dark:bg-slate-800 dark:text-orange-300"
                          : "border-transparent text-slate-600 hover:bg-white/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-orange-600 dark:text-orange-400" : "text-slate-500 dark:text-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            {!isWide && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                বর্তমান:{" "}
                <span className="text-orange-700 dark:text-orange-400">{activeItem.label}</span>
              </span>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
