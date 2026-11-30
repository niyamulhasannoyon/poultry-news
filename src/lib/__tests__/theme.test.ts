import { describe, expect, it } from "vitest";
import {
  COLOR_SCHEME_INIT_SCRIPT,
  parseThemePreference,
  resolveEffectiveTheme,
  toMetaColorSchemeContent,
} from "@/lib/theme";

describe("theme preference helpers", () => {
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

  it("includes safe FOUC-prevention script referencing color-scheme storage", () => {
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("color-scheme");
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("try{");
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain("catch(e)");
  });
});
