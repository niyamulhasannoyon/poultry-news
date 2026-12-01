import { describe, expect, it } from "vitest";
import {
  classifyReferrer,
  extractArticleNewsNumberFromPath,
  extractArticleSlugFromPath,
  formatDurationBn,
  formatLocationLabel,
  getHumanPathLabel,
  isBotUserAgent,
  maskIpAddress,
  parseUserAgent,
} from "@/lib/analytics";
import { trackEngagementSchema, trackVisitSchema } from "@/lib/validations";
import { escapeCsvCell } from "@/lib/analytics-data";

describe("visitor analytics helpers", () => {
  it("parses mobile, tablet, and desktop user agents accurately", () => {
    expect(
      parseUserAgent(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
      )
    ).toEqual({
      deviceType: "mobile",
      browser: "Chrome",
      os: "Android",
    });

    expect(
      parseUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
      )
    ).toEqual({
      deviceType: "mobile",
      browser: "Safari",
      os: "iOS",
    });

    expect(
      parseUserAgent(
        "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
      )
    ).toEqual({
      deviceType: "tablet",
      browser: "Safari",
      os: "iOS",
    });

    expect(
      parseUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0"
      )
    ).toEqual({
      deviceType: "desktop",
      browser: "Edge",
      os: "Windows",
    });

    expect(
      parseUserAgent(
        "Mozilla/5.0 (Linux; Android 13; SM-A536B) AppleWebKit/537.36 [FBAN/FB4A;FBAV/440.0.0;]"
      )
    ).toEqual({
      deviceType: "mobile",
      browser: "Facebook App",
      os: "Android",
    });
  });

  it("detects crawler bots while allowing real browsers", () => {
    expect(
      isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")
    ).toBe(true);
    expect(isBotUserAgent("facebookexternalhit/1.1")).toBe(true);
    expect(
      isBotUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36")
    ).toBe(false);
  });

  it("masks IPv4, IPv6, and localhost addresses safely", () => {
    expect(maskIpAddress("103.112.45.78")).toBe("103.112.x.78");
    expect(maskIpAddress("::ffff:103.112.45.78")).toBe("103.112.x.78");
    expect(maskIpAddress("127.0.0.1")).toBe("Localhost");
    expect(maskIpAddress("::1")).toBe("Localhost");
    expect(maskIpAddress("2400:cb00:2048:1::6814:155")).toBe("2400:cb00:••••:155");
    expect(maskIpAddress("unknown")).toBeNull();
  });

  it("classifies traffic sources from referrers, UTM params, and fbclid", () => {
    expect(
      classifyReferrer({
        referrerUrl: "",
        currentHost: "akhipoultry.com",
      }).referrerSource
    ).toBe("Direct");

    expect(
      classifyReferrer({
        referrerUrl: "https://l.facebook.com/",
        currentHost: "akhipoultry.com",
      }).referrerSource
    ).toBe("Facebook");

    expect(
      classifyReferrer({
        referrerUrl: null,
        currentHost: "akhipoultry.com",
        hasFbclid: true,
      }).referrerSource
    ).toBe("Facebook");

    expect(
      classifyReferrer({
        referrerUrl: "https://www.google.com/search?q=broiler+rate",
        currentHost: "akhipoultry.com",
      }).referrerSource
    ).toBe("Google");

    expect(
      classifyReferrer({
        referrerUrl: "https://akhipoultry.com/category/poultry-news",
        currentHost: "akhipoultry.com",
      }).referrerSource
    ).toBe("Internal");
  });

  it("extracts article slugs and human-readable path labels", () => {
    expect(extractArticleSlugFromPath("/news/winter-broiler-feed")).toBe(
      "winter-broiler-feed"
    );
    expect(extractArticleSlugFromPath("/poultry-news/100001")).toBe("100001");
    expect(extractArticleSlugFromPath("/market-rate/100002?fbclid=123")).toBe(
      "100002"
    );
    expect(extractArticleSlugFromPath("/category/market-rate")).toBeNull();
    expect(extractArticleSlugFromPath("/category/poultry-news")).toBeNull();
    expect(extractArticleSlugFromPath("/admin/123")).toBeNull();
    expect(extractArticleSlugFromPath("/poultry-news/not-numeric")).toBeNull();

    expect(getHumanPathLabel("/")).toBe("প্রচ্ছদ (হোমপেজ)");
    expect(getHumanPathLabel("/category/market-rate")).toBe("বাজার দর");
    expect(extractArticleSlugFromPath("/news/winter-broiler-feed?fbclid=123")).toBe(
      "winter-broiler-feed"
    );
    expect(getHumanPathLabel("/category/market-rate?page=2")).toBe("বাজার দর (পৃষ্ঠা ২)");
    expect(getHumanPathLabel("/search?q=broiler")).toBe("অনুসন্ধান: “broiler”");
    expect(
      getHumanPathLabel("/news/test-slug", { "test-slug": "পোল্ট্রি সংবাদ শিরোনাম" })
    ).toBe("পোল্ট্রি সংবাদ শিরোনাম");
    expect(
      getHumanPathLabel("/poultry-news/100001", { "100001": "পোল্ট্রি খামারিদের নতুন সুখবর" })
    ).toBe("পোল্ট্রি খামারিদের নতুন সুখবর");
    expect(getHumanPathLabel("/market-rate/100002")).toBe(
      "বাজার দর • সংবাদ #১০০০০২"
    );
  });

  it("neutralizes CSV formula injection payloads even with leading whitespace", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell("  =HYPERLINK(\"http://evil\")")).toBe(
      "\"'  =HYPERLINK(\"\"http://evil\"\")\""
    );
    expect(escapeCsvCell("\t=1+1")).toBe("\"'	=1+1\"");
    expect(escapeCsvCell("\r+1")).toBe("\"'\\r+1\"".replace("\\r", "\r"));
    expect(escapeCsvCell("Dhaka, Bangladesh")).toBe("\"Dhaka, Bangladesh\"");
    expect(escapeCsvCell("Normal value")).toBe("Normal value");
    expect(escapeCsvCell(null)).toBe("");
  });

  it("validates trackVisitSchema payloads and rejects unsafe paths", () => {
    expect(
      trackVisitSchema.safeParse({
        path: "/news/winter-broiler-feed",
        visitorId: "v_1234567890abcdef",
        sessionId: "s_1234567890abcdef",
        screenSize: "390x844",
      }).success
    ).toBe(true);

    expect(
      trackVisitSchema.safeParse({
        path: "//evil.com",
        visitorId: "v_1234567890abcdef",
        sessionId: "s_1234567890abcdef",
      }).success
    ).toBe(false);

    expect(
      trackVisitSchema.safeParse({
        path: "/",
        visitorId: "bad id with spaces!",
        sessionId: "s_1234",
      }).success
    ).toBe(false);
  });

  it("handles numeric category article URLs, engagement schema, bots, and Bengali formatting", () => {
    expect(extractArticleNewsNumberFromPath("/poultry-news/100001")).toBe(100001);
    expect(extractArticleNewsNumberFromPath("/category/poultry-news")).toBeNull();
    expect(
      getHumanPathLabel("/poultry-news/100001", { "100001": "নতুন পোল্ট্রি সংবাদ" })
    ).toBe("নতুন পোল্ট্রি সংবাদ");
    expect(getHumanPathLabel("/poultry-news/100001")).toBe("পোল্ট্রি সংবাদ • সংবাদ #১০০০০১");

    expect(isBotUserAgent("Mozilla/5.0 HeadlessChrome/125.0.0.0")).toBe(true);
    expect(isBotUserAgent("GPTBot/1.0")).toBe(true);

    expect(
      parseUserAgent("Mozilla/5.0 (Linux; Android 14) [FB_IAB/FB4A;MessengerForiOS]")
    ).toMatchObject({ browser: "Messenger" });

    expect(
      classifyReferrer({
        referrerUrl: null,
        currentHost: "akhipoultry.com",
        hasGclid: true,
      }).referrerSource
    ).toBe("Google");

    expect(
      classifyReferrer({
        referrerUrl: "https://t.me/akhipoultry",
        currentHost: "akhipoultry.com",
      }).referrerSource
    ).toBe("Telegram");

    expect(formatDurationBn(45)).toBe("৪৫ সে.");
    expect(formatDurationBn(90)).toBe("১ মি. ৩০ সে.");
    expect(formatLocationLabel("BD", "Dhaka")).toContain("Dhaka,");

    expect(
      trackEngagementSchema.safeParse({
        type: "engagement",
        visitId: "clx1234567890",
        visitorId: "v_1234567890abcdef",
        sessionId: "s_1234567890abcdef",
        durationSeconds: 75,
        maxScrollPct: 82,
      }).success
    ).toBe(true);

    expect(
      trackEngagementSchema.safeParse({
        type: "engagement",
        visitId: "clx1234567890",
        visitorId: "v_1234567890abcdef",
        sessionId: "s_1234567890abcdef",
        durationSeconds: 9999,
        maxScrollPct: 120,
      }).success
    ).toBe(false);
  });
});
