"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { FacebookIcon } from "@/components/FacebookIcon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FACEBOOK_PAGE_URL } from "@/lib/site";

interface MobilePortalMenuProps {
  activeCategorySlug?: string;
  initialQuery?: string;
}

export function MobilePortalMenu({
  activeCategorySlug,
  initialQuery = "",
}: MobilePortalMenuProps) {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const open = openForPath === pathname;
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenForPath(null);
    }

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenForPath(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative sm:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-portal-menu"
        aria-label={open ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
        onClick={() =>
          setOpenForPath((prev) => (prev === pathname ? null : pathname))
        }
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        {open ? (
          <X className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
        )}
        <span>{open ? "বন্ধ" : "মেনু"}</span>
      </button>

      {open && (
        <div
          id="mobile-portal-menu"
          className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-7rem)] w-[min(21rem,calc(100vw-3rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          <search className="mb-3">
            <form
              action="/search"
              method="GET"
              onSubmit={() => setOpenForPath(null)}
              className="relative"
            >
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
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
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
                onClick={() => setOpenForPath(null)}
                aria-current={!activeCategorySlug ? "page" : undefined}
                className={`block rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                  !activeCategorySlug
                    ? "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                    : "text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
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
                    onClick={() => setOpenForPath(null)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`block rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                      isCurrent
                        ? "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                        : "text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {cat.labelBn}
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-slate-100 pt-2 dark:border-slate-800">
              <div className="mb-1.5 px-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                ডিসপ্লে থিম
              </div>
              <ThemeToggle variant="segmented" />
            </li>
            <li className="border-t border-slate-100 pt-2 dark:border-slate-800">
              <a
                href={FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpenForPath(null)}
                className="flex items-center gap-2 rounded-xl bg-[#1877F2]/10 px-3.5 py-2.5 text-sm font-bold text-[#1877F2] dark:bg-[#1877F2]/20 dark:text-sky-300"
              >
                <FacebookIcon className="h-4 w-4" />
                <span>ফেসবুক পেজ ভিজিট করুন</span>
              </a>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
