import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { getArticleUrl, getSiteUrl, resolveSiteAssetUrl } from "@/lib/site";

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function inferImageMimeType(url: string): string {
  const clean = url.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".gif")) return "image/gif";
  if (clean.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const feedUrl = `${siteUrl}/rss.xml`;

  let articles: Array<{
    title: string;
    slug: string;
    newsNumber: number | null;
    excerpt: string;
    category: keyof typeof CATEGORY_BY_KEY;
    sourceName: string;
    featuredImage: string;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  try {
    articles = await prisma.article.findMany({
      where: { published: true },
      select: {
        title: true,
        slug: true,
        newsNumber: true,
        excerpt: true,
        category: true,
        sourceName: true,
        featuredImage: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 30,
    });
  } catch (error) {
    console.error("RSS feed DB error:", error);
  }

  const lastBuildDate = (articles[0]?.updatedAt ?? new Date()).toUTCString();

  const itemsXml = articles
    .map((article) => {
      const link = encodeURI(getArticleUrl(article));
      const pubDate = (article.publishedAt ?? article.createdAt).toUTCString();
      const catLabel = CATEGORY_BY_KEY[article.category]?.labelBn ?? "পোল্ট্রি সংবাদ";
      const imageUrl = resolveSiteAssetUrl(article.featuredImage);
      const imageMime = inferImageMimeType(imageUrl);

      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(catLabel)}</category>`,
        `      <dc:creator>${escapeXml(article.sourceName)}</dc:creator>`,
        `      <description>${escapeXml(article.excerpt)}</description>`,
        `      <enclosure url="${escapeXml(imageUrl)}" length="0" type="${imageMime}" />`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>আখি পোল্ট্রি ফার্ম — পোল্ট্রি সংবাদ ও দৈনিক বাজারদর</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>বাংলাদেশের নির্ভরযোগ্য পোল্ট্রি নিউজ পোর্টাল — দৈনিক ডিম ও মুরগির পাইকারি ও খুচরা বাজারদর, খামারি সফলতার গল্প এবং রোগ ও পরামর্শ।</description>
    <language>bn</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
