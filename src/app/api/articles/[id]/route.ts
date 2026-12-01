import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { CACHE_TAGS } from "@/lib/data";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/sanitize";
import {
  estimateReadingTimeMinutes,
  generateSlug,
  sanitizeSlugInput,
} from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { getArticleHref } from "@/lib/site";
import { updateArticleSchema } from "@/lib/validations";

async function ensureUniqueSlug(baseSlug: string, excludeId: string): Promise<string> {
  const cleanBase = sanitizeSlugInput(baseSlug) || `news-${Date.now().toString(36)}`;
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const article = await prisma.article.findUnique({
      where: { id },
    });

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    if (!article.published) {
      const session = await getVerifiedAdminSessionFromRequest(request);
      if (!session) {
        return NextResponse.json({ error: "Article not found" }, { status: 404 });
      }
    }

    return NextResponse.json({ article });
  } catch (error) {
    console.error("Get article error:", error);
    return NextResponse.json(
      { error: "সংবাদ লোড করা যায়নি।" },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateArticleSchema.safeParse(rawBody);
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
    const title = input.title ?? existing.title;
    const rawContent = input.content ?? existing.content;
    const sourceName = input.sourceName ?? existing.sourceName;
    const featuredImage = input.featuredImage ?? existing.featuredImage;
    const category = input.category ?? existing.category;

    const sanitizedContent = sanitizeArticleHtml(rawContent);
    const plainText = htmlToPlainText(sanitizedContent);
    if (!plainText) {
      return NextResponse.json(
        { error: "সংবাদের মূল বিবরণ খালি রাখা যাবে না।" },
        { status: 400 }
      );
    }

    let uniqueSlug = existing.slug;
    if (existing.newsNumber === null) {
      const rawSlug =
        input.slug !== undefined && input.slug !== null
          ? input.slug
          : existing.slug || generateSlug(title, "english");
      uniqueSlug = await ensureUniqueSlug(rawSlug, id);
    }

    const excerpt =
      input.excerpt !== undefined
        ? input.excerpt ||
          plainText.slice(0, 180) + (plainText.length > 180 ? "…" : "")
        : existing.excerpt;

    const sourceUrl =
      input.sourceUrl !== undefined ? input.sourceUrl : existing.sourceUrl;

    const published = input.published ?? existing.published;
    const featured = input.featured ?? existing.featured;

    let publishedAt = existing.publishedAt;
    if (input.publishedAt !== undefined) {
      publishedAt = input.publishedAt;
    } else if (published && !publishedAt) {
      publishedAt = new Date();
    }

    const readingTimeMinutes = estimateReadingTimeMinutes(plainText);

    const updated = await prisma.$transaction(async (tx) => {
      if (featured && published) {
        await tx.article.updateMany({
          where: { featured: true, id: { not: id } },
          data: { featured: false },
        });
      }
      return tx.article.update({
        where: { id },
        data: {
          title,
          photocardLine1:
            input.photocardLine1 === undefined
              ? existing.photocardLine1
              : input.photocardLine1,
          photocardLine2:
            input.photocardLine2 === undefined
              ? existing.photocardLine2
              : input.photocardLine2,
          photocardSubtitle:
            input.photocardSubtitle === undefined
              ? existing.photocardSubtitle
              : input.photocardSubtitle,
          slug: uniqueSlug,
          excerpt,
          content: sanitizedContent,
          category,
          sourceName,
          sourceUrl,
          featuredImage,
          imageCaption:
            input.imageCaption === undefined
              ? existing.imageCaption
              : input.imageCaption,
          published,
          featured,
          readingTimeMinutes,
          publishedAt,
        },
      });
    });

    const oldHref = getArticleHref(existing);
    const newHref = getArticleHref(updated);

    revalidateTag(CACHE_TAGS.articles, { expire: 0 });
    revalidatePath("/");
    revalidatePath(oldHref);
    if (newHref !== oldHref) {
      revalidatePath(newHref);
    }
    revalidatePath(`/category/${CATEGORY_BY_KEY[existing.category].slug}`);
    if (updated.category !== existing.category) {
      revalidatePath(`/category/${CATEGORY_BY_KEY[updated.category].slug}`);
    }
    revalidatePath("/sitemap.xml");
    revalidatePath("/rss.xml");

    return NextResponse.json({ article: updated });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "এই স্লাগটি ইতিমধ্যে ব্যবহৃত হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
        { status: 409 }
      );
    }
    console.error("Update article error:", error);
    return NextResponse.json(
      { error: "সংবাদ আপডেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.article.delete({
      where: { id },
    });

    revalidateTag(CACHE_TAGS.articles, { expire: 0 });
    revalidatePath("/");
    revalidatePath(getArticleHref(deleted));
    revalidatePath(`/category/${CATEGORY_BY_KEY[deleted.category].slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/rss.xml");

    return NextResponse.json({ success: true });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    console.error("Delete article error:", error);
    return NextResponse.json(
      { error: "সংবাদ মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }
}
