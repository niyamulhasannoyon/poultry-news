import { describe, it, expect } from "vitest";
import {
  formatBengaliDate,
  formatTelHref,
  formatWhatsAppHref,
  generateSlug,
  sanitizeSlugInput,
  splitHeadlineForPhotocard,
  toAsciiDigits,
  toBengaliNumber,
} from "@/lib/bengali";

describe("bengali utilities", () => {
  it("converts ASCII digits to Bengali numerals", () => {
    expect(toBengaliNumber(2026)).toBe("২০২৬");
    expect(toBengaliNumber("175 - 180")).toBe("১৭৫ - ১৮০");
  });

  it("converts Bengali digits to ASCII and builds tel:/wa.me hrefs", () => {
    expect(toAsciiDigits("+৮৮০ ১৭৩৩-৯১৯১৫৬")).toBe("+880 1733-919156");
    expect(formatTelHref("+৮৮০ ১৭৩৩-৯১৯১৫৬")).toBe("tel:+8801733919156");
    expect(formatWhatsAppHref("+8801733919156")).toBe("https://wa.me/8801733919156");
  });

  it("formats dates consistently in Asia/Dhaka timezone", () => {
    // 2026-11-28T20:00:00Z is 2026-11-29T02:00:00+06:00 (Sunday in Dhaka)
    const formatted = formatBengaliDate("2026-11-28T20:00:00.000Z", {
      includeWeekday: true,
    });
    expect(formatted).toBe("রবিবার, ২৯ নভেম্বর ২০২৬");
  });

  it("sanitizes slugs cleanly without delimiters or control chars", () => {
    expect(sanitizeSlugInput("  Hello World!! 2026  ")).toBe("hello-world-2026");
    expect(sanitizeSlugInput("ব্রয়লার---বাজার/২৬?x=1")).toBe(
      "ব্রয়লার-বাজার-২৬-x-1".normalize("NFC")
    );
    expect(sanitizeSlugInput("---///---")).toBe("");
  });

  it("generates transliterated English slugs from Bengali titles", () => {
    const slug = generateSlug("ব্রয়লার ও ডিমের বাজারদর ২০২৬", "english");
    expect(slug).toMatch(/^[a-z0-9-]+$/);
    expect(slug).toContain("2026");
  });

  it("splits photocard headlines cleanly across two lines", () => {
    expect(splitHeadlineForPhotocard("শীতের সতর্কতা: ব্রুডিং ঘরে উষ্ণতা বজায় রাখুন")).toEqual({
      line1: "শীতের সতর্কতা:",
      line2: "ব্রুডিং ঘরে উষ্ণতা বজায় রাখুন",
    });
    expect(splitHeadlineForPhotocard("এক দুই তিন চার পাঁচ")).toEqual({
      line1: "এক দুই তিন",
      line2: "চার পাঁচ",
    });
  });
});
