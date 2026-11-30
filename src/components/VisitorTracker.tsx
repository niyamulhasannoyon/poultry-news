"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const VISITOR_STORAGE_KEY = "akhi_vid";
const SESSION_STORAGE_KEY = "akhi_sid";

function generateAnonymousId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

function getOrCreateStorageId(storage: Storage | undefined, key: string, prefix: string): string {
  if (!storage) return generateAnonymousId(prefix);
  try {
    const existing = storage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{4,80}$/.test(existing)) {
      return existing;
    }
    const created = generateAnonymousId(prefix);
    storage.setItem(key, created);
    return created;
  } catch {
    return generateAnonymousId(prefix);
  }
}

export function VisitorTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedRef = useRef<{ key: string; at: number } | null>(null);

  // Extract meaningful query params (search & pagination) so query navigation is tracked
  // while ignoring noisy marketing/tracking parameters in the dedup path key.
  const qParam = searchParams?.get("q")?.trim() || "";
  const pageParam = searchParams?.get("page")?.trim() || "";
  const previewParam = searchParams?.get("preview") || "";
  const utmSource = searchParams?.get("utm_source")?.slice(0, 100) || null;
  const utmMedium = searchParams?.get("utm_medium")?.slice(0, 100) || null;
  const utmCampaign = searchParams?.get("utm_campaign")?.slice(0, 120) || null;
  const hasFbclid = Boolean(searchParams?.has("fbclid"));

  const meaningfulParams = new URLSearchParams();
  if (qParam) meaningfulParams.set("q", qParam.slice(0, 120));
  if (pageParam && pageParam !== "1") meaningfulParams.set("page", pageParam.slice(0, 12));
  const meaningfulQs = meaningfulParams.toString();
  const trackedPath = pathname
    ? (meaningfulQs ? `${pathname}?${meaningfulQs}` : pathname).slice(0, 400)
    : "";

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || previewParam === "true") {
      return;
    }

    const now = Date.now();
    if (
      lastTrackedRef.current &&
      lastTrackedRef.current.key === trackedPath &&
      now - lastTrackedRef.current.at < 2500
    ) {
      return;
    }
    lastTrackedRef.current = { key: trackedPath, at: now };

    let cancelled = false;
    let timeoutId: number | undefined;
    let idleId: number | undefined;

    const sendTelemetry = () => {
      if (cancelled) return;
      try {
        const visitorId = getOrCreateStorageId(
          window.localStorage,
          VISITOR_STORAGE_KEY,
          "v"
        );
        const sessionId = getOrCreateStorageId(
          window.sessionStorage,
          SESSION_STORAGE_KEY,
          "s"
        );

        const payload = {
          path: trackedPath,
          pageTitle: document.title ? document.title.slice(0, 220) : null,
          referrerUrl: document.referrer ? document.referrer.slice(0, 600) : null,
          utmSource,
          utmMedium,
          utmCampaign,
          hasFbclid,
          visitorId,
          sessionId,
          screenSize:
            window.screen?.width && window.screen?.height
              ? `${window.screen.width}x${window.screen.height}`
              : null,
          viewportSize:
            window.innerWidth && window.innerHeight
              ? `${window.innerWidth}x${window.innerHeight}`
              : null,
          language: navigator.language ? navigator.language.slice(0, 32) : null,
          timezone:
            Intl.DateTimeFormat().resolvedOptions().timeZone?.slice(0, 64) ||
            null,
        };

        void fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {
          // Non-blocking telemetry
        });
      } catch {
        // Ignore storage or telemetry failures
      }
    };

    const schedule = () => {
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(sendTelemetry, { timeout: 1500 });
      } else {
        timeoutId = window.setTimeout(sendTelemetry, 180);
      }
    };

    schedule();

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      const w = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== undefined && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
    };
  }, [pathname, trackedPath, previewParam, utmSource, utmMedium, utmCampaign, hasFbclid]);

  return null;
}
