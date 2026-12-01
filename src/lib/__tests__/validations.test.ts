import { describe, it, expect } from "vitest";
import {
  changePasswordSchema,
  createArticleSchema,
  createMarketRateSchema,
  isSafeFeaturedImageUrl,
  isSafeHttpUrl,
  updateMarketRateSchema,
} from "@/lib/validations";

describe("validation schemas & URL guards", () => {
  it("accepts valid relative or https featuredImage URLs and rejects unsafe schemes", () => {
    expect(isSafeFeaturedImageUrl("/images/akhi-logo-og.png")).toBe(true);
    expect(isSafeFeaturedImageUrl("https://res.cloudinary.com/demo/image/upload/v1/a.jpg")).toBe(true);
    expect(
      isSafeFeaturedImageUrl(`https://cdn.example.com/photo.jpg?token=${"a".repeat(1200)}`)
    ).toBe(true);
    expect(isSafeFeaturedImageUrl("//evil.com/x.jpg")).toBe(false);
    expect(isSafeFeaturedImageUrl("http://insecure.example/x.jpg")).toBe(false);
    expect(isSafeFeaturedImageUrl("javascript:alert(1)")).toBe(false);
  });

  it("validates http/https source URLs and rejects javascript:/data:", () => {
    expect(isSafeHttpUrl("https://samakal.com/article")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>")).toBe(false);
  });

  it("rejects slug injection attempts with /, ?, #, %, backslash, or control chars", () => {
    const basePayload = {
      title: "পোল্ট্রি বাজার প্রতিবেদন",
      content: "<p>বিস্তারিত সংবাদ বিবরণ</p>",
      sourceName: "সমকাল",
      featuredImage: "/images/akhi-logo-og.png",
    };

    for (const badSlug of [
      "../admin",
      "news/test",
      "test?preview=true",
      "test#frag",
      "test%20slug",
      "test\\slug",
      "test\u0000slug",
    ]) {
      const result = createArticleSchema.safeParse({ ...basePayload, slug: badSlug });
      expect(result.success).toBe(false);
    }

    const withoutSlug = createArticleSchema.safeParse(basePayload);
    expect(withoutSlug.success).toBe(true);

    const good = createArticleSchema.safeParse({
      ...basePayload,
      slug: "Broiler Market 2026",
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.slug).toBe("broiler-market-2026");
    }
  });

  it("validates wholesale + retail market rate schemas", () => {
    const created = createMarketRateSchema.safeParse({
      redEggPrice: "১১.৫০",
      redEggRetailPrice: "১২.৫০",
      whiteEggPrice: "১১.০০",
      whiteEggRetailPrice: "১২.০০",
      broilerPrice: "১৭৫ - ১৮০",
      broilerRetailPrice: "১৯৫ - ২০০",
      sonaliPrice: "২৯৫ - ৩১০",
      sonaliRetailPrice: "৩২০ - ৩৩৫",
      cockPrice: "২৬০ - ২৭৫",
      cockRetailPrice: "২৮৫ - ৩০০",
    });
    expect(created.success).toBe(true);

    const updated = updateMarketRateSchema.safeParse({
      redEggRetailPrice: "১৩.০০",
      isActive: true,
    });
    expect(updated.success).toBe(true);
  });

  it("enforces strong password rules in changePasswordSchema", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "old",
        newPassword: "short",
      }).success
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "old",
        newPassword: "onlyletters",
      }).success
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "oldPassword1",
        newPassword: "NewPassword123",
      }).success
    ).toBe(true);
  });
});
