import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ArticleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/sanitize";
import { estimateReadingTimeMinutes, generateSlug } from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";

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

function isValidCategory(value: unknown): value is ArticleCategory {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(CATEGORY_BY_KEY, value)
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const scope = searchParams.get("scope");

  if (scope === "all") {
    const session = await getAdminSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const articles = await prisma.article.findMany({
      orderBy: [{ createdAt: "desc" }],
    });
    return NextResponse.json({ articles });
  }

  const articles = await prisma.article.findMany({
    where: { published: true },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ articles });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const rawContent = typeof body?.content === "string" ? body.content : "";
    const sourceName = typeof body?.sourceName === "string" ? body.sourceName.trim() : "";
    const featuredImage = typeof body?.featuredImage === "string" ? body.featuredImage.trim() : "";
    const category = isValidCategory(body?.category) ? body.category : ArticleCategory.POULTRY_NEWS;

    if (!title || !sourceName || !featuredImage) {
      return NextResponse.json(
        { error: "শিরোনাম, সোর্সের নাম এবং ফিচার্ড ছবি অবশ্যই দিতে হবে।" },
        { status: 400 }
      );
    }

    const sanitizedContent = sanitizeArticleHtml(rawContent);
    const plainText = htmlToPlainText(sanitizedContent);
    if (!plainText) {
      return NextResponse.json(
        { error: "সংবাদের মূল বিবরণ খালি রাখা যাবে না।" },
        { status: 400 }
      );
    }

    const rawSlug = typeof body?.slug === "string" && body.slug.trim()
      ? body.slug.trim()
      : generateSlug(title, "english");
    const uniqueSlug = await ensureUniqueSlug(
      rawSlug.replace(/\s+/g, "-").replace(/^-|-$/g, "")
    );

    const excerptInput = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const excerpt = excerptInput || plainText.slice(0, 180) + (plainText.length > 180 ? "…" : "");

    const sourceUrl =
      typeof body?.sourceUrl === "string" && body.sourceUrl.trim()
        ? body.sourceUrl.trim()
        : null;
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      return NextResponse.json(
        { error: "মূল সোর্স লিংকটি অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।" },
        { status: 400 }
      );
    }

    const published = Boolean(body?.published);
    const featured = Boolean(body?.featured);
    const publishedAt = published
      ? body?.publishedAt
        ? new Date(body.publishedAt)
        : new Date()
      : null;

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
          title,
          photocardLine1:
            typeof body?.photocardLine1 === "string" && body.photocardLine1.trim()
              ? body.photocardLine1.trim()
              : null,
          photocardLine2:
            typeof body?.photocardLine2 === "string" && body.photocardLine2.trim()
              ? body.photocardLine2.trim()
              : null,
          photocardSubtitle:
            typeof body?.photocardSubtitle === "string" && body.photocardSubtitle.trim()
              ? body.photocardSubtitle.trim()
              : null,
          slug: uniqueSlug,
          excerpt,
          content: sanitizedContent,
          category,
          sourceName,
          sourceUrl,
          featuredImage,
          imageCaption:
            typeof body?.imageCaption === "string" && body.imageCaption.trim()
              ? body.imageCaption.trim()
              : null,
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

    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    console.error("Create article error:", error);
    return NextResponse.json(
      { error: "সংবাদ সংরক্ষণে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
