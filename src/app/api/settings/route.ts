import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { CACHE_TAGS, getStudioSettings } from "@/lib/data";
import { updateSettingsSchema } from "@/lib/validations";

export async function GET() {
  try {
    const settings = await getStudioSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Fetch settings error:", error);
    return NextResponse.json(
      { error: "সেটিংস লোড করা যায়নি।" },
      { status: 503 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "সেটিংস তথ্য সঠিকভাবে পূরণ করুন।",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const current = await getStudioSettings();

    const merged = {
      brandName: input.brandName ?? current.brandName,
      brandTagline: input.brandTagline ?? current.brandTagline,
      badge1Text: input.badge1Text ?? current.badge1Text,
      badge2Text: input.badge2Text ?? current.badge2Text,
      badge3Text: input.badge3Text ?? current.badge3Text,
      defaultPillText: input.defaultPillText ?? current.defaultPillText,
      promoTitle: input.promoTitle ?? current.promoTitle,
      promoDescription: input.promoDescription ?? current.promoDescription,
      contactPhone: input.contactPhone ?? current.contactPhone,
      contactWhatsapp: input.contactWhatsapp ?? current.contactWhatsapp,
      contactLocation: input.contactLocation ?? current.contactLocation,
    };

    const settings = await prisma.studioSettings.upsert({
      where: { id: "default" },
      update: merged,
      create: {
        id: "default",
        ...merged,
      },
    });

    revalidateTag(CACHE_TAGS.settings, { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/admin/photocard");
    revalidatePath("/admin/settings");

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json(
      { error: "সেটিংস সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
