"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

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
  const lastTrackedRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) {
      return;
    }

    const search = typeof window !== "undefined" ? window.location.search : "";
    const params = new URLSearchParams(search);
    if (params.get("preview") === "true") {
      return;
    }

    const trackKey = `${pathname}${search}`;
    const now = Date.now();
    if (
      lastTrackedRef.current &&
      lastTrackedRef.current.key === trackKey &&
      now - lastTrackedRef.current.at < 2500
    ) {
      return;
    }
    lastTrackedRef.current = { key: trackKey, at: now };

    const timer = window.setTimeout(() => {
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
          path: pathname.slice(0, 400),
          pageTitle: document.title ? document.title.slice(0, 220) : null,
          referrerUrl: document.referrer ? document.referrer.slice(0, 600) : null,
          utmSource: params.get("utm_source")?.slice(0, 100) || null,
          utmMedium: params.get("utm_medium")?.slice(0, 100) || null,
          utmCampaign: params.get("utm_campaign")?.slice(0, 120) || null,
          hasFbclid: params.has("fbclid"),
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
    }, 180);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
