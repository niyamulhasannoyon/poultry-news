import { afterEach, describe, expect, it } from "vitest";
import {
  COLOR_SCHEME_INIT_SCRIPT,
  parseThemePreference,
  resolveEffectiveTheme,
  syncMetaColorScheme,
  toMetaColorSchemeContent,
} from "@/lib/theme";

describe("theme preference helpers", () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalDocument === undefined) {
      delete (globalThis as { document?: Document }).document;
    } else {
      (globalThis as { document?: Document }).document = originalDocument;
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: Window }).window;
    } else {
      (globalThis as { window?: Window }).window = originalWindow;
    }
  });

  it("parses valid stored preferences and falls back to system", () => {
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
    expect(parseThemePreference(undefined)).toBe("system");
    expect(parseThemePreference("invalid")).toBe("system");
  });

  it("maps theme preferences to meta color-scheme values", () => {
    expect(toMetaColorSchemeContent("system")).toBe("light dark");
    expect(toMetaColorSchemeContent("light")).toBe("light");
    expect(toMetaColorSchemeContent("dark")).toBe("dark");
  });

  it("resolves effective theme from preference and OS state", () => {
    expect(resolveEffectiveTheme("system", false)).toBe("light");
    expect(resolveEffectiveTheme("system", true)).toBe("dark");
    expect(resolveEffectiveTheme("light", true)).toBe("light");
    expect(resolveEffectiveTheme("dark", false)).toBe("dark");
  });

  it("includes safe FOUC-prevention script toggling .dark/.light and meta color-scheme", () => {
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("color-scheme");
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain('classList.add("dark")');
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain('classList.add("light")');
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("try{");
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("catch(e)");
  });

  it("syncMetaColorScheme toggles .dark/.light root classes alongside meta color-scheme", () => {
    const classSet = new Set<string>();
    const metaMock = { name: "color-scheme", content: "light dark" };
    let osDark = true;

    (globalThis as { document: unknown }).document = {
      querySelector: () => metaMock,
      head: null,
      documentElement: {
        classList: {
          add: (c: string) => classSet.add(c),
          remove: (c: string) => classSet.delete(c),
        },
      },
    };
    (globalThis as { window: unknown }).window = {
      matchMedia: () => ({ matches: osDark }),
    };

    syncMetaColorScheme("system");
    expect(metaMock.content).toBe("light dark");
    expect(classSet.has("dark")).toBe(true);
    expect(classSet.has("light")).toBe(false);

    syncMetaColorScheme("light");
    expect(metaMock.content).toBe("light");
    expect(classSet.has("dark")).toBe(false);
    expect(classSet.has("light")).toBe(true);

    osDark = false;
    syncMetaColorScheme("dark");
    expect(metaMock.content).toBe("dark");
    expect(classSet.has("dark")).toBe(true);
    expect(classSet.has("light")).toBe(false);
  });
});
