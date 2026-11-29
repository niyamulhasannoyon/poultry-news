import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/sanitize";
import { estimateReadingTimeMinutes, generateSlug } from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";
import { updateArticleSchema } from "@/lib/validations";

async function ensureUniqueSlug(baseSlug: string, excludeId: string): Promise<string> {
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getAdminSessionFromRequest(request);

  const article = await prisma.article.findUnique({
    where: { id },
  });

  if (!article || (!article.published && !session)) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  return NextResponse.json({ article });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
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

    const rawSlug =
      input.slug !== undefined && input.slug !== null
        ? input.slug
        : existing.slug || generateSlug(title, "english");
    const uniqueSlug = await ensureUniqueSlug(
      rawSlug.replace(/\s+/g, "-").replace(/^-|-$/g, ""),
      id
    );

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

    revalidatePath("/");
    revalidatePath(`/news/${existing.slug}`);
    revalidatePath(`/news/${updated.slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[existing.category].slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[updated.category].slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ article: updated });
  } catch (error) {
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
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.article.delete({
      where: { id },
    });

    revalidatePath("/");
    revalidatePath(`/news/${deleted.slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[deleted.category].slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete article error:", error);
    return NextResponse.json(
      { error: "সংবাদ মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }
}
