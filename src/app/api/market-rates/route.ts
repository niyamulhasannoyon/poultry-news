import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { CACHE_TAGS } from "@/lib/data";
import { formatBengaliDate } from "@/lib/bengali";
import { createMarketRateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const history = request.nextUrl.searchParams.get("history") === "true";

    const latest = await prisma.marketRate.findFirst({
      where: { isActive: true },
      orderBy: [{ rateDate: "desc" }, { updatedAt: "desc" }],
    });

    if (!history) {
      return NextResponse.json({ rate: latest });
    }

    const rates = await prisma.marketRate.findMany({
      orderBy: [{ rateDate: "desc" }, { createdAt: "desc" }],
      take: 15,
    });

    return NextResponse.json({ rate: latest, rates });
  } catch (error) {
    console.error("Fetch market rates error:", error);
    return NextResponse.json(
      { error: "বাজারদর তথ্য লোড করা যায়নি।" },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = createMarketRateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "লাল/সাদা ডিম এবং ব্রয়লার, সোনালী ও কক মুরগির দর অবশ্যই লিখুন।",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const now = new Date();
    const dateLabelBn = input.dateLabelBn || formatBengaliDate(now);

    const rate = await prisma.$transaction(async (tx) => {
      await tx.marketRate.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });

      return tx.marketRate.create({
        data: {
          rateDate: now,
          dateLabelBn,
          redEggPrice: input.redEggPrice,
          redEggRetailPrice: input.redEggRetailPrice || input.redEggPrice,
          whiteEggPrice: input.whiteEggPrice,
          whiteEggRetailPrice: input.whiteEggRetailPrice || input.whiteEggPrice,
          eggUnit: input.eggUnit || "টাকা / পিস",
          broilerPrice: input.broilerPrice,
          broilerRetailPrice: input.broilerRetailPrice || input.broilerPrice,
          sonaliPrice: input.sonaliPrice,
          sonaliRetailPrice: input.sonaliRetailPrice || input.sonaliPrice,
          cockPrice: input.cockPrice,
          cockRetailPrice: input.cockRetailPrice || input.cockPrice,
          chickenUnit: input.chickenUnit || "টাকা / কেজি",
          marketLocation:
            input.marketLocation || "ঢাকা ও সারাদেশের বাজার গড়",
          note: input.note ?? null,
          isActive: true,
        },
      });
    });

    revalidateTag(CACHE_TAGS.marketRates, { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/category/market-rate");
    revalidatePath("/admin/photocard");
    revalidatePath("/admin/market-rates");

    return NextResponse.json({ rate }, { status: 201 });
  } catch (error) {
    console.error("Create market rate error:", error);
    return NextResponse.json(
      { error: "বাজার দর সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
