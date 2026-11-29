import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { getStudioSettings } from "@/lib/data";

export async function GET() {
  const settings = await getStudioSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const pick = (key: string, fallback: string) =>
      typeof body?.[key] === "string" && body[key].trim() ? body[key].trim() : fallback;

    const current = await getStudioSettings();
    const settings = await prisma.studioSettings.upsert({
      where: { id: "default" },
      update: {
        brandName: pick("brandName", current.brandName),
        brandTagline: pick("brandTagline", current.brandTagline),
        badge1Text: pick("badge1Text", current.badge1Text),
        badge2Text: pick("badge2Text", current.badge2Text),
        badge3Text: pick("badge3Text", current.badge3Text),
        defaultPillText: pick("defaultPillText", current.defaultPillText),
        promoTitle: pick("promoTitle", current.promoTitle),
        promoDescription: pick("promoDescription", current.promoDescription),
        contactPhone: pick("contactPhone", current.contactPhone),
        contactWhatsapp: pick("contactWhatsapp", current.contactWhatsapp),
        contactLocation: pick("contactLocation", current.contactLocation),
      },
      create: {
        id: "default",
        brandName: pick("brandName", current.brandName),
        brandTagline: pick("brandTagline", current.brandTagline),
        badge1Text: pick("badge1Text", current.badge1Text),
        badge2Text: pick("badge2Text", current.badge2Text),
        badge3Text: pick("badge3Text", current.badge3Text),
        defaultPillText: pick("defaultPillText", current.defaultPillText),
        promoTitle: pick("promoTitle", current.promoTitle),
        promoDescription: pick("promoDescription", current.promoDescription),
        contactPhone: pick("contactPhone", current.contactPhone),
        contactWhatsapp: pick("contactWhatsapp", current.contactWhatsapp),
        contactLocation: pick("contactLocation", current.contactLocation),
      },
    });

    revalidatePath("/");
    revalidatePath("/admin/photocard");

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json(
      { error: "সেটিংস সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
