import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { getSiteUrl, resolveSiteAssetUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const feedUrl = `${siteUrl}/rss.xml`;

  let articles: Array<{
    title: string;
    slug: string;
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
      const link = `${siteUrl}/news/${encodeURIComponent(article.slug)}`;
      const pubDate = (article.publishedAt ?? article.createdAt).toUTCString();
      const catLabel = CATEGORY_BY_KEY[article.category]?.labelBn ?? "পোল্ট্রি সংবাদ";
      const imageUrl = resolveSiteAssetUrl(article.featuredImage);

      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(catLabel)}</category>`,
        `      <author>${escapeXml(article.sourceName)}</author>`,
        `      <description>${escapeXml(article.excerpt)}</description>`,
        `      <enclosure url="${escapeXml(imageUrl)}" type="image/jpeg" />`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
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
