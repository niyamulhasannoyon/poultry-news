import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { CACHE_TAGS } from "@/lib/data";
import { updateMarketRateSchema } from "@/lib/validations";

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
    const existing = await prisma.marketRate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Market rate not found" }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateMarketRateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "বাজারদরের তথ্য সঠিকভাবে পূরণ করুন।",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const rate = await prisma.$transaction(async (tx) => {
      if (input.isActive === true) {
        await tx.marketRate.updateMany({
          where: { isActive: true, id: { not: id } },
          data: { isActive: false },
        });
      }

      return tx.marketRate.update({
        where: { id },
        data: {
          dateLabelBn: input.dateLabelBn ?? existing.dateLabelBn,
          redEggPrice: input.redEggPrice ?? existing.redEggPrice,
          redEggRetailPrice: input.redEggRetailPrice ?? existing.redEggRetailPrice,
          whiteEggPrice: input.whiteEggPrice ?? existing.whiteEggPrice,
          whiteEggRetailPrice: input.whiteEggRetailPrice ?? existing.whiteEggRetailPrice,
          eggUnit: input.eggUnit ?? existing.eggUnit,
          broilerPrice: input.broilerPrice ?? existing.broilerPrice,
          broilerRetailPrice: input.broilerRetailPrice ?? existing.broilerRetailPrice,
          sonaliPrice: input.sonaliPrice ?? existing.sonaliPrice,
          sonaliRetailPrice: input.sonaliRetailPrice ?? existing.sonaliRetailPrice,
          cockPrice: input.cockPrice ?? existing.cockPrice,
          cockRetailPrice: input.cockRetailPrice ?? existing.cockRetailPrice,
          chickenUnit: input.chickenUnit ?? existing.chickenUnit,
          marketLocation: input.marketLocation ?? existing.marketLocation,
          note: input.note === undefined ? existing.note : input.note,
          isActive: input.isActive ?? existing.isActive,
        },
      });
    });

    revalidateTag(CACHE_TAGS.marketRates, { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/category/market-rate");
    revalidatePath("/admin/photocard");
    revalidatePath("/admin/market-rates");

    return NextResponse.json({ rate });
  } catch (error) {
    console.error("Update market rate error:", error);
    return NextResponse.json(
      { error: "বাজার দর আপডেট করা যায়নি।" },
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
    const existing = await prisma.marketRate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Market rate not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.marketRate.delete({ where: { id } });

      if (existing.isActive) {
        const latest = await tx.marketRate.findFirst({
          orderBy: [{ rateDate: "desc" }, { createdAt: "desc" }],
        });
        if (latest) {
          await tx.marketRate.update({
            where: { id: latest.id },
            data: { isActive: true },
          });
        }
      }
    });

    revalidateTag(CACHE_TAGS.marketRates, { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/category/market-rate");
    revalidatePath("/admin/photocard");
    revalidatePath("/admin/market-rates");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete market rate error:", error);
    return NextResponse.json(
      { error: "বাজার দর মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }
}
