import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ArticleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/sanitize";
import { estimateReadingTimeMinutes, generateSlug } from "@/lib/bengali";
import { CATEGORY_BY_KEY } from "@/lib/categories";

function isValidCategory(value: unknown): value is ArticleCategory {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(CATEGORY_BY_KEY, value)
  );
}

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

    const body = await request.json();
    const title = typeof body?.title === "string" ? body.title.trim() : existing.title;
    const rawContent = typeof body?.content === "string" ? body.content : existing.content;
    const sourceName =
      typeof body?.sourceName === "string" ? body.sourceName.trim() : existing.sourceName;
    const featuredImage =
      typeof body?.featuredImage === "string" ? body.featuredImage.trim() : existing.featuredImage;
    const category = isValidCategory(body?.category) ? body.category : existing.category;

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

    const rawSlug =
      typeof body?.slug === "string" && body.slug.trim()
        ? body.slug.trim()
        : existing.slug || generateSlug(title, "english");
    const uniqueSlug = await ensureUniqueSlug(
      rawSlug.replace(/\s+/g, "-").replace(/^-|-$/g, ""),
      id
    );

    const excerptInput = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const excerpt = excerptInput || plainText.slice(0, 180) + (plainText.length > 180 ? "…" : "");

    const sourceUrl =
      body?.sourceUrl === null || body?.sourceUrl === ""
        ? null
        : typeof body?.sourceUrl === "string"
          ? body.sourceUrl.trim()
          : existing.sourceUrl;
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      return NextResponse.json(
        { error: "মূল সোর্স লিংকটি অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।" },
        { status: 400 }
      );
    }

    const published =
      typeof body?.published === "boolean" ? body.published : existing.published;
    const featured =
      typeof body?.featured === "boolean" ? body.featured : existing.featured;

    let publishedAt = existing.publishedAt;
    if (body?.publishedAt) {
      publishedAt = new Date(body.publishedAt);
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
            body?.photocardLine1 === undefined
              ? existing.photocardLine1
              : typeof body.photocardLine1 === "string" && body.photocardLine1.trim()
                ? body.photocardLine1.trim()
                : null,
          photocardLine2:
            body?.photocardLine2 === undefined
              ? existing.photocardLine2
              : typeof body.photocardLine2 === "string" && body.photocardLine2.trim()
                ? body.photocardLine2.trim()
                : null,
          photocardSubtitle:
            body?.photocardSubtitle === undefined
              ? existing.photocardSubtitle
              : typeof body.photocardSubtitle === "string" && body.photocardSubtitle.trim()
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
            body?.imageCaption === undefined
              ? existing.imageCaption
              : typeof body.imageCaption === "string" && body.imageCaption.trim()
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
    revalidatePath(`/news/${existing.slug}`);
    revalidatePath(`/news/${updated.slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[existing.category].slug}`);
    revalidatePath(`/category/${CATEGORY_BY_KEY[updated.category].slug}`);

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

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete article error:", error);
    return NextResponse.json(
      { error: "সংবাদ মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }
}
