"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import {
  COLOR_SCHEME_EVENT,
  COLOR_SCHEME_STORAGE_KEY,
  applyThemePreference,
  parseThemePreference,
  readStoredThemePreference,
  resolveEffectiveTheme,
  syncMetaColorScheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";
const SERVER_SNAPSHOT = "system:light";

function getClientSnapshot(): string {
  const pref = readStoredThemePreference();
  let systemDark = false;
  try {
    systemDark = window.matchMedia(DARK_MEDIA_QUERY).matches;
  } catch {
    systemDark = false;
  }
  return `${pref}:${systemDark ? "dark" : "light"}`;
}

function subscribeThemeStore(onStoreChange: () => void): () => void {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === COLOR_SCHEME_STORAGE_KEY) {
      syncMetaColorScheme(readStoredThemePreference());
      onStoreChange();
    }
  };

  const handleCustomChange = () => {
    onStoreChange();
  };

  const handleMediaChange = () => {
    syncMetaColorScheme(readStoredThemePreference());
    onStoreChange();
  };

  let mediaQuery: MediaQueryList | null = null;
  try {
    mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
  } catch {
    mediaQuery = null;
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(COLOR_SCHEME_EVENT, handleCustomChange);
  mediaQuery?.addEventListener("change", handleMediaChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(COLOR_SCHEME_EVENT, handleCustomChange);
    mediaQuery?.removeEventListener("change", handleMediaChange);
  };
}

function parseSnapshot(snapshot: string): {
  preference: ThemePreference;
  systemTheme: ResolvedTheme;
} {
  const [rawPref, rawSystem] = snapshot.split(":");
  return {
    preference: parseThemePreference(rawPref),
    systemTheme: rawSystem === "dark" ? "dark" : "light",
  };
}

interface ThemeToggleProps {
  variant?: "popover" | "segmented";
  align?: "left" | "right";
  compact?: boolean;
}

export function ThemeToggle({
  variant = "popover",
  align = "right",
  compact = false,
}: ThemeToggleProps) {
  const snapshot = useSyncExternalStore(
    subscribeThemeStore,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );
  const { preference, systemTheme } = parseSnapshot(snapshot);
  const effectiveTheme = resolveEffectiveTheme(preference, systemTheme === "dark");

  // Re-apply stored preference on dev StrictMode remount before paint
  useLayoutEffect(() => {
    syncMetaColorScheme(readStoredThemePreference());
  }, []);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const systemSubtitle =
    systemTheme === "dark" ? "বর্তমানে ডার্ক" : "বর্তমানে লাইট";

  const options: Array<{
    id: ThemePreference;
    label: string;
    subtitle: string;
    icon: typeof Monitor;
  }> = [
    {
      id: "system",
      label: "সিস্টেম সেটিং",
      subtitle: `ডিভাইস অনুযায়ী (${systemSubtitle})`,
      icon: Monitor,
    },
    {
      id: "light",
      label: "লাইট মোড",
      subtitle: "উজ্জ্বল ও পরিষ্কার থিম",
      icon: Sun,
    },
    {
      id: "dark",
      label: "ডার্ক মোড",
      subtitle: "চোখের আরামদায়ক থিম",
      icon: Moon,
    },
  ];

  function selectPreference(next: ThemePreference) {
    applyThemePreference(next);
    setOpen(false);
  }

  if (variant === "segmented") {
    return (
      <div className="space-y-1.5">
        <div
          role="radiogroup"
          aria-label="থিম মোড নির্বাচন করুন"
          className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800/90"
        >
          {options.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => selectPreference(opt.id)}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-white text-orange-700 shadow-xs ring-1 ring-orange-200 dark:bg-slate-900 dark:text-orange-300 dark:ring-orange-500/40"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{opt.id === "system" ? "সিস্টেম" : opt.id === "light" ? "লাইট" : "ডার্ক"}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {preference === "system"
            ? `সিস্টেম অনুসরণ করছে (${systemSubtitle})`
            : preference === "dark"
              ? "ডার্ক মোড চালু আছে"
              : "লাইট মোড চালু আছে"}
        </p>
      </div>
    );
  }

  const ActiveTriggerIcon =
    preference === "system"
      ? Monitor
      : effectiveTheme === "dark"
        ? Moon
        : Sun;

  const activeShortLabel =
    preference === "system"
      ? "সিস্টেম"
      : preference === "dark"
        ? "ডার্ক"
        : "লাইট";

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="dialog"
        aria-label={`থিম মোড পরিবর্তন করুন (বর্তমান: ${activeShortLabel})`}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 shadow-2xs transition hover:border-orange-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-orange-500/50 dark:hover:bg-slate-700/80 ${
          compact ? "min-h-[36px] px-2.5 py-1.5" : "min-h-[40px] px-3 py-2"
        }`}
      >
        <ActiveTriggerIcon
          className={`h-4 w-4 shrink-0 ${
            effectiveTheme === "dark"
              ? "text-amber-400"
              : "text-orange-600 dark:text-orange-400"
          }`}
          aria-hidden="true"
        />
        <span className="hidden md:inline">{activeShortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-500 transition-transform dark:text-slate-400 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="dialog"
          aria-label="থিম মোড সেটিংস"
          className={`absolute top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10 ${
            align === "left" ? "left-0" : "right-0"
          }`}
        >
          <div className="mb-1.5 px-2.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            থিম মোড নির্বাচন
          </div>
          <div
            role="radiogroup"
            aria-label="থিম মোড"
            className="space-y-1"
          >
            {options.map((opt) => {
              const Icon = opt.icon;
              const active = preference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectPreference(opt.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-orange-200 bg-orange-50/90 text-orange-900 dark:border-orange-500/40 dark:bg-orange-950/50 dark:text-orange-100"
                      : "border-transparent text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? "bg-orange-600 text-white dark:bg-orange-500"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="text-xs font-bold leading-tight">
                        {opt.label}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {opt.subtitle}
                      </div>
                    </div>
                  </div>
                  {active && (
                    <Check
                      className="h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
