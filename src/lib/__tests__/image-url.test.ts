import { describe, expect, it } from "vitest";
import {
  extractMetaImageUrlFromHtml,
  normalizeExternalImageUrl,
} from "@/lib/image-url";

describe("normalizeExternalImageUrl", () => {
  it("converts Pexels photo page URLs (with or without scheme/locale) into direct CDN JPEG URLs", () => {
    expect(
      normalizeExternalImageUrl(
        "https://www.pexels.com/photo/chicks-inside-the-cage-12995533/"
      )
    ).toBe(
      "https://images.pexels.com/photos/12995533/pexels-photo-12995533.jpeg?auto=compress&cs=tinysrgb&w=1600"
    );

    expect(
      normalizeExternalImageUrl("www.pexels.com/bn-bd/photo/12995533")
    ).toBe(
      "https://images.pexels.com/photos/12995533/pexels-photo-12995533.jpeg?auto=compress&cs=tinysrgb&w=1600"
    );
  });

  it("converts Wikimedia File, Google Drive, Google Images, and Dropbox share links", () => {
    expect(
      normalizeExternalImageUrl(
        "https://commons.wikimedia.org/wiki/File:Chicken_farm.jpg"
      )
    ).toBe("https://commons.wikimedia.org/wiki/Special:FilePath/Chicken_farm.jpg");

    expect(
      normalizeExternalImageUrl(
        "https://drive.google.com/file/d/1AbCDefGhIjkLmNoPq/view?usp=sharing"
      )
    ).toBe("https://lh3.googleusercontent.com/d/1AbCDefGhIjkLmNoPq=w1600");

    expect(
      normalizeExternalImageUrl(
        "https://drive.google.com/uc?export=view&id=1AbCDefGhIjkLmNoPq"
      )
    ).toBe("https://lh3.googleusercontent.com/d/1AbCDefGhIjkLmNoPq=w1600");

    expect(
      normalizeExternalImageUrl(
        '"https://www.google.com/imgres?imgurl=https%3A%2F%2Fexample.com%2Fhen.jpg&imgrefurl=https%3A%2F%2Fexample.com"'
      )
    ).toBe("https://example.com/hen.jpg");

    expect(
      normalizeExternalImageUrl("https://www.dropbox.com/s/xyz/pic.jpg?dl=0")
    ).toBe("https://www.dropbox.com/s/xyz/pic.jpg?raw=1");
  });

  it("preserves local paths, data/blob URLs, and direct CDN image URLs", () => {
    expect(normalizeExternalImageUrl("/images/seed/broiler-farm-bd.jpg")).toBe(
      "/images/seed/broiler-farm-bd.jpg"
    );
    expect(normalizeExternalImageUrl("data:image/png;base64,abc")).toBe(
      "data:image/png;base64,abc"
    );
    expect(
      normalizeExternalImageUrl(
        "https://images.pexels.com/photos/12995533/pexels-photo-12995533.jpeg"
      )
    ).toBe(
      "https://images.pexels.com/photos/12995533/pexels-photo-12995533.jpeg"
    );
    expect(normalizeExternalImageUrl("javascript:alert(1)")).toBe(
      "javascript:alert(1)"
    );
  });
});

describe("extractMetaImageUrlFromHtml", () => {
  it("extracts og:image and twitter:image meta tags and resolves relative URLs", () => {
    const html = `
      <html><head>
        <meta property="og:title" content="Test" />
        <meta content="/assets/hero.jpg?w=1200&amp;q=80" property="og:image" />
      </head></html>
    `;
    expect(
      extractMetaImageUrlFromHtml(html, "https://example.com/news/1")
    ).toBe("https://example.com/assets/hero.jpg?w=1200&q=80");

    const twitterHtml = `<meta name="twitter:image" content="https://cdn.example.com/pic.webp" />`;
    expect(
      extractMetaImageUrlFromHtml(twitterHtml, "https://example.com/")
    ).toBe("https://cdn.example.com/pic.webp");
  });

  it("ignores non-http(s) meta image URLs", () => {
    const html = `<meta property="og:image" content="javascript:alert(1)" />`;
    expect(
      extractMetaImageUrlFromHtml(html, "https://example.com/")
    ).toBeNull();
  });
});
