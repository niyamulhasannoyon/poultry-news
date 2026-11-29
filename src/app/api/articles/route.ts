import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/sanitize";
import { estimateReadingTimeMinutes, generateSlug } from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { createArticleSchema } from "@/lib/validations";

const ARTICLE_LIST_SELECT = {
  id: true,
  title: true,
  photocardLine1: true,
  photocardLine2: true,
  photocardSubtitle: true,
  slug: true,
  excerpt: true,
  category: true,
  sourceName: true,
  sourceUrl: true,
  featuredImage: true,
  imageCaption: true,
  published: true,
  featured: true,
  readingTimeMinutes: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  const cleanBase = baseSlug || `news-${Date.now().toString(36)}`;
  let candidate = cleanBase;
  let counter = 2;

  while (true) {
    const existing = await prisma.article.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${cleanBase}-${counter}`;
    counter += 1;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const scope = searchParams.get("scope");
  const pageParam = Number.parseInt(searchParams.get("page") || "1", 10);
  const limitParam = Number.parseInt(searchParams.get("limit") || "20", 10);
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const take =
    Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 20;
  const skip = (page - 1) * take;

  if (scope === "all") {
    const session = await getAdminSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        orderBy: [{ createdAt: "desc" }],
        select: ARTICLE_LIST_SELECT,
        skip,
        take,
      }),
      prisma.article.count(),
    ]);
    return NextResponse.json({
      articles,
      pagination: {
        page,
        limit: take,
        total,
        totalPages: Math.max(1, Math.ceil(total / take)),
      },
    });
  }

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      select: ARTICLE_LIST_SELECT,
      skip,
      take,
    }),
    prisma.article.count({ where: { published: true } }),
  ]);

  return NextResponse.json({
    articles,
    pagination: {
      page,
      limit: take,
      total,
      totalPages: Math.max(1, Math.ceil(total / take)),
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = createArticleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "শিরোনাম, সোর্সের নাম এবং ফিচার্ড ছবি সঠিকভাবে দিন।",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const sanitizedContent = sanitizeArticleHtml(input.content);
    const plainText = htmlToPlainText(sanitizedContent);
    if (!plainText) {
      return NextResponse.json(
        { error: "সংবাদের মূল বিবরণ খালি রাখা যাবে না।" },
        { status: 400 }
      );
    }

    const rawSlug = input.slug || generateSlug(input.title, "english");
    const uniqueSlug = await ensureUniqueSlug(
      rawSlug.replace(/\s+/g, "-").replace(/^-|-$/g, "")
    );

    const excerpt =
      input.excerpt ||
      plainText.slice(0, 180) + (plainText.length > 180 ? "…" : "");

    const published = input.published;
    const featured = input.featured;
    const publishedAt = published ? input.publishedAt ?? new Date() : null;
    const readingTimeMinutes = estimateReadingTimeMinutes(plainText);

    const article = await prisma.$transaction(async (tx) => {
      if (featured && published) {
        await tx.article.updateMany({
          where: { featured: true },
          data: { featured: false },
        });
      }
      return tx.article.create({
        data: {
          title: input.title,
          photocardLine1: input.photocardLine1 ?? null,
          photocardLine2: input.photocardLine2 ?? null,
          photocardSubtitle: input.photocardSubtitle ?? null,
          slug: uniqueSlug,
          excerpt,
          content: sanitizedContent,
          category: input.category,
          sourceName: input.sourceName,
          sourceUrl: input.sourceUrl ?? null,
          featuredImage: input.featuredImage,
          imageCaption: input.imageCaption ?? null,
          published,
          featured,
          readingTimeMinutes,
          publishedAt,
        },
      });
    });

    revalidatePath("/");
    revalidatePath(`/news/${article.slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[article.category].slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    console.error("Create article error:", error);
    return NextResponse.json(
      { error: "সংবাদ সংরক্ষণে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
