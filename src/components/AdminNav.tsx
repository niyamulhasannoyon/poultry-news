"use client";

import React from "react";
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
} from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";

interface AdminNavProps {
  adminName?: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "সংবাদ তালিকা", icon: Newspaper, exact: true },
  { href: "/admin/articles/new", label: "নতুন সংবাদ", icon: PlusCircle, exact: false },
  { href: "/admin/market-rates", label: "বাজার দর", icon: TrendingUp, exact: false },
  { href: "/admin/photocard", label: "ফটোকার্ড স্টুডিও", icon: ImageIcon, exact: false },
  { href: "/admin/settings", label: "সেটিংস", icon: Settings, exact: false },
];

export function AdminNav({ adminName = "এডিটর" }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="flex items-center gap-2.5">
            <AkhiLogo size={36} />
            <div>
              <div className="text-base font-bold leading-tight text-slate-900">
                আখি পোল্ট্রি ফার্ম
              </div>
              <div className="text-xs font-medium text-emerald-700">
                নিউজরুম ও ফটোকার্ড স্টুডিও
              </div>
            </div>
          </Link>
        </div>

        <nav
          aria-label="অ্যাডমিন নেভিগেশন"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-orange-50 text-orange-700 ring-1 ring-orange-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-slate-500 lg:inline">
            স্বাগতম, <strong className="text-slate-700">{adminName}</strong>
          </span>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
          >
            <span>পোর্টাল দেখুন</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* Mobile horizontal admin nav */}
      <nav
        aria-label="মোবাইল অ্যাডমিন নেভিগেশন"
        className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                active
                  ? "bg-orange-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
