import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { formatBengaliDate } from "@/lib/bengali";

export async function GET(request: NextRequest) {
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
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const redEggPrice = typeof body?.redEggPrice === "string" ? body.redEggPrice.trim() : "";
    const whiteEggPrice = typeof body?.whiteEggPrice === "string" ? body.whiteEggPrice.trim() : "";
    const broilerPrice = typeof body?.broilerPrice === "string" ? body.broilerPrice.trim() : "";
    const sonaliPrice = typeof body?.sonaliPrice === "string" ? body.sonaliPrice.trim() : "";
    const cockPrice = typeof body?.cockPrice === "string" ? body.cockPrice.trim() : "";

    if (!redEggPrice || !whiteEggPrice || !broilerPrice || !sonaliPrice || !cockPrice) {
      return NextResponse.json(
        { error: "লাল/সাদা ডিম এবং ব্রয়লার, সোনালী ও কক মুরগির দর অবশ্যই লিখুন।" },
        { status: 400 }
      );
    }

    const now = new Date();
    const dateLabelBn =
      typeof body?.dateLabelBn === "string" && body.dateLabelBn.trim()
        ? body.dateLabelBn.trim()
        : formatBengaliDate(now);

    const rate = await prisma.$transaction(async (tx) => {
      await tx.marketRate.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });

      return tx.marketRate.create({
        data: {
          rateDate: now,
          dateLabelBn,
          redEggPrice,
          whiteEggPrice,
          eggUnit:
            typeof body?.eggUnit === "string" && body.eggUnit.trim()
              ? body.eggUnit.trim()
              : "টাকা / পিস",
          broilerPrice,
          sonaliPrice,
          cockPrice,
          chickenUnit:
            typeof body?.chickenUnit === "string" && body.chickenUnit.trim()
              ? body.chickenUnit.trim()
              : "টাকা / কেজি",
          marketLocation:
            typeof body?.marketLocation === "string" && body.marketLocation.trim()
              ? body.marketLocation.trim()
              : "ঢাকা ও সারাদেশের পাইকারি গড়",
          note:
            typeof body?.note === "string" && body.note.trim() ? body.note.trim() : null,
          isActive: true,
        },
      });
    });

    revalidatePath("/");
    revalidatePath("/admin/photocard");

    return NextResponse.json({ rate }, { status: 201 });
  } catch (error) {
    console.error("Create market rate error:", error);
    return NextResponse.json(
      { error: "বাজার দর সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
