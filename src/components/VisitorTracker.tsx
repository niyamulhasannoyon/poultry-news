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

function computeScrollPct(): number {
  try {
    const docEl = document.documentElement;
    const scrollHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight ?? 0);
    if (scrollHeight <= 0) return 0;
    const viewedBottom = window.scrollY + window.innerHeight;
    return Math.min(100, Math.max(0, Math.round((viewedBottom / scrollHeight) * 100)));
  } catch {
    return 0;
  }
}

interface ActiveVisitState {
  visitId: string | null;
  visitorId: string;
  sessionId: string;
  visibleStartedAt: number | null;
  accumulatedMs: number;
  maxScrollPct: number;
  lastSentDuration: number;
  lastSentScroll: number;
}

export function VisitorTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedRef = useRef<{ key: string; at: number } | null>(null);
  const previousUrlRef = useRef<string | null>(null);
  const activeVisitRef = useRef<ActiveVisitState | null>(null);

  // Extract meaningful query params (search & pagination) so query navigation is tracked
  // while ignoring noisy marketing/tracking parameters in the dedup path key.
  const qParam = searchParams?.get("q")?.trim() || "";
  const pageParam = searchParams?.get("page")?.trim() || "";
  const previewParam = searchParams?.get("preview") || "";
  const utmSource = searchParams?.get("utm_source")?.slice(0, 100) || null;
  const utmMedium = searchParams?.get("utm_medium")?.slice(0, 100) || null;
  const utmCampaign = searchParams?.get("utm_campaign")?.slice(0, 120) || null;
  const hasFbclid = Boolean(searchParams?.has("fbclid"));
  const hasGclid = Boolean(searchParams?.has("gclid"));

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

    // Skip automated headless crawlers/drivers
    if (typeof navigator !== "undefined" && navigator.webdriver === true) {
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

    const isInternalSpaNav = previousUrlRef.current !== null;
    const effectiveReferrer = isInternalSpaNav
      ? previousUrlRef.current
      : document.referrer
        ? document.referrer.slice(0, 600)
        : null;
    previousUrlRef.current = `${window.location.origin}${trackedPath}`;

    let cancelled = false;
    let timeoutId: number | undefined;
    let idleId: number | undefined;
    let scrollTimerId: number | undefined;

    const flushEngagement = () => {
      const active = activeVisitRef.current;
      if (!active || !active.visitId) return;

      const currentElapsedMs =
        active.accumulatedMs +
        (active.visibleStartedAt !== null ? Date.now() - active.visibleStartedAt : 0);
      const durationSeconds = Math.min(3600, Math.max(0, Math.round(currentElapsedMs / 1000)));
      const maxScrollPct = Math.min(100, Math.max(0, active.maxScrollPct));

      if (
        durationSeconds <= active.lastSentDuration &&
        maxScrollPct <= active.lastSentScroll
      ) {
        return;
      }

      active.lastSentDuration = durationSeconds;
      active.lastSentScroll = maxScrollPct;

      const body = JSON.stringify({
        type: "engagement",
        visitId: active.visitId,
        visitorId: active.visitorId,
        sessionId: active.sessionId,
        durationSeconds,
        maxScrollPct,
      });

      try {
        if (typeof navigator.sendBeacon === "function") {
          const blob = new Blob([body], { type: "application/json" });
          const queued = navigator.sendBeacon("/api/analytics/track", blob);
          if (queued) return;
        }
        void fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {
          // Non-blocking engagement beacon
        });
      } catch {
        // Ignore telemetry flush errors
      }
    };

    const handleVisibilityChange = () => {
      const active = activeVisitRef.current;
      if (!active) return;
      if (document.visibilityState === "hidden") {
        if (active.visibleStartedAt !== null) {
          active.accumulatedMs += Math.max(0, Date.now() - active.visibleStartedAt);
          active.visibleStartedAt = null;
        }
        flushEngagement();
      } else if (document.visibilityState === "visible") {
        if (active.visibleStartedAt === null) {
          active.visibleStartedAt = Date.now();
        }
      }
    };

    const handlePageHide = () => {
      const active = activeVisitRef.current;
      if (active && active.visibleStartedAt !== null) {
        active.accumulatedMs += Math.max(0, Date.now() - active.visibleStartedAt);
        active.visibleStartedAt = null;
      }
      flushEngagement();
    };

    const handleScroll = () => {
      if (scrollTimerId !== undefined) return;
      scrollTimerId = window.setTimeout(() => {
        scrollTimerId = undefined;
        const active = activeVisitRef.current;
        if (!active) return;
        const pct = computeScrollPct();
        if (pct > active.maxScrollPct) {
          active.maxScrollPct = pct;
        }
      }, 250);
    };

    const sendTelemetry = async () => {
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

        activeVisitRef.current = {
          visitId: null,
          visitorId,
          sessionId,
          visibleStartedAt:
            document.visibilityState === "visible" ? Date.now() : null,
          accumulatedMs: 0,
          maxScrollPct: computeScrollPct(),
          lastSentDuration: 0,
          lastSentScroll: 0,
        };

        const payload = {
          path: trackedPath,
          pageTitle: document.title ? document.title.slice(0, 220) : null,
          referrerUrl: effectiveReferrer,
          utmSource: isInternalSpaNav ? null : utmSource,
          utmMedium: isInternalSpaNav ? null : utmMedium,
          utmCampaign: isInternalSpaNav ? null : utmCampaign,
          hasFbclid: isInternalSpaNav ? false : hasFbclid,
          hasGclid: isInternalSpaNav ? false : hasGclid,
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

        const res = await fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });

        if (!cancelled && res.ok) {
          const json = (await res.json().catch(() => null)) as {
            tracked?: boolean;
            visitId?: string;
          } | null;
          if (json?.tracked && json.visitId && activeVisitRef.current) {
            activeVisitRef.current.visitId = json.visitId;
          }
        }
      } catch {
        // Non-blocking telemetry
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("scroll", handleScroll, { passive: true });

    const schedule = () => {
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(() => void sendTelemetry(), { timeout: 1200 });
      } else {
        timeoutId = window.setTimeout(() => void sendTelemetry(), 150);
      }
    };

    schedule();

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      if (scrollTimerId !== undefined) {
        window.clearTimeout(scrollTimerId);
      }
      const w = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== undefined && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("scroll", handleScroll);

      // Flush final reading time for this route before moving to the next route
      if (activeVisitRef.current?.visibleStartedAt !== null && activeVisitRef.current) {
        activeVisitRef.current.accumulatedMs += Math.max(
          0,
          Date.now() - activeVisitRef.current.visibleStartedAt
        );
        activeVisitRef.current.visibleStartedAt = null;
      }
      flushEngagement();
      activeVisitRef.current = null;
    };
  }, [
    pathname,
    trackedPath,
    previewParam,
    utmSource,
    utmMedium,
    utmCampaign,
    hasFbclid,
    hasGclid,
  ]);

  return null;
}
