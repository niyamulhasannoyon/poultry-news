import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionCookieOptions,
  getVerifiedAdminSessionFromRequest,
  hashPassword,
  signAdminToken,
  verifyPassword,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { hasLocalPasswordHash } from "@/lib/auth-shared";
import { changePasswordSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "বর্তমান ও নতুন পাসওয়ার্ড সঠিকভাবে দিন।",
        },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ড থেকে ভিন্ন হতে হবে।" },
        { status: 400 }
      );
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: session.sub },
    });
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasLocalPasswordHash(admin.passwordHash)) {
      return NextResponse.json(
        { error: "গুগল সাইন-ইন অ্যাকাউন্টের পাসওয়ার্ড এখান থেকে পরিবর্তন করা যায় না।" },
        { status: 400 }
      );
    }

    const matches = await verifyPassword(currentPassword, admin.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: "বর্তমান পাসওয়ার্ডটি সঠিক নয়।" },
        { status: 400 }
      );
    }

    const nextHash = await hashPassword(newPassword);
    const updated = await prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        passwordHash: nextHash,
        tokenVersion: { increment: 1 },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tokenVersion: true,
      },
    });

    const token = await signAdminToken({
      sub: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      tv: updated.tokenVersion,
    });

    const response = NextResponse.json({ success: true });
    const cookieOpts = getSessionCookieOptions();
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json(
      { error: "পাসওয়ার্ড পরিবর্তন করা যায়নি।" },
      { status: 500 }
    );
  }
}
