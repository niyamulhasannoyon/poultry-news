import { describe, it, expect } from "vitest";
import { htmlToPlainText, sanitizeArticleHtml } from "@/lib/sanitize";

describe("article HTML sanitizer", () => {
  it("strips scripts, event handlers, and dangerous URLs", () => {
    const dirty = `
      <p onclick="alert(1)">স্বাগতম</p>
      <script>alert('xss')</script>
      <img src="x" onerror="fetch('https://evil.com')" />
      <a href="javascript:alert(1)">Click</a>
    `;
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<p>স্বাগতম</p>");
  });

  it("preserves editorial HTML and enforces safe anchor attributes", () => {
    const editorial =
      '<h2>শিরোনাম</h2><p>বিস্তারিত <strong>তথ্য</strong> ও <a href="https://samakal.com">মূল সোর্স</a></p><blockquote>উদ্ধৃতি</blockquote>';
    const clean = sanitizeArticleHtml(editorial);
    expect(clean).toContain("<h2>শিরোনাম</h2>");
    expect(clean).toContain("<strong>তথ্য</strong>");
    expect(clean).toContain("<blockquote>উদ্ধৃতি</blockquote>");
    expect(clean).toContain('target="_blank"');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it("extracts collapsed plain text cleanly", () => {
    expect(htmlToPlainText("<p>হ্যালো   <strong>বিশ্ব</strong></p>")).toBe("হ্যালো বিশ্ব");
  });
});
