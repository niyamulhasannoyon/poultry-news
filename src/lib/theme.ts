export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
export type MetaColorScheme = "light dark" | "light" | "dark";

export const COLOR_SCHEME_STORAGE_KEY = "color-scheme";
export const COLOR_SCHEME_EVENT = "akhi:color-scheme-change";

/**
 * Synchronous inline script placed immediately after <meta name="color-scheme">
 * to apply any stored override before first paint (prevents FOUC).
 */
export const COLOR_SCHEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("${COLOR_SCHEME_STORAGE_KEY}");if(s==="light"||s==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=s}}catch(e){}})();`;

export function parseThemePreference(
  raw: string | null | undefined
): ThemePreference {
  if (raw === "light" || raw === "dark") {
    return raw;
  }
  return "system";
}

export function toMetaColorSchemeContent(
  pref: ThemePreference
): MetaColorScheme {
  return pref === "system" ? "light dark" : pref;
}

export function resolveEffectiveTheme(
  pref: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (pref === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return pref;
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    return parseThemePreference(
      window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)
    );
  } catch {
    return "system";
  }
}

export function syncMetaColorScheme(pref: ThemePreference): void {
  if (typeof document === "undefined") return;
  const content = toMetaColorSchemeContent(pref);
  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]'
  );
  if (!meta && document.head) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.prepend(meta);
  }
  if (meta && meta.content !== content) {
    meta.content = content;
  }
}

export function applyThemePreference(pref: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    if (pref === "system") {
      window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, pref);
    }
  } catch {
    // Ignore storage write errors (e.g., private browsing or blocked storage)
  }

  syncMetaColorScheme(pref);
  window.dispatchEvent(new CustomEvent(COLOR_SCHEME_EVENT, { detail: pref }));
}
