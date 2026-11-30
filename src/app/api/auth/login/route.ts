import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionCookieOptions,
  signAdminToken,
  verifyPassword,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { hasLocalPasswordHash } from "@/lib/auth-shared";
import { loginSchema } from "@/lib/validations";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitAttempt,
  resetRateLimit,
} from "@/lib/rate-limit";

const WINDOW_SECONDS = 15 * 60; // 15 minutes
const MAX_ATTEMPTS_PER_IP_EMAIL = 5;
const MAX_ATTEMPTS_PER_IP = 15;
// Valid bcrypt hash ($2b$12$) used when user is not found to equalize login response timing
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V/1vT8q/8aH4V.wT9rY/k8zW2yK8pC";

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ইমেইল এবং পাসওয়ার্ড দুটিই প্রদান করুন।" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const ip = getClientIp(request);
    const ipEmailKey = `login:ip_email:${ip}:${email}`;
    const ipKey = `login:ip:${ip}`;

    const [ipEmailCheck, ipCheck] = await Promise.all([
      checkRateLimit(ipEmailKey, MAX_ATTEMPTS_PER_IP_EMAIL, WINDOW_SECONDS),
      checkRateLimit(ipKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS),
    ]);

    if (!ipEmailCheck.allowed || !ipCheck.allowed) {
      const retryAfter = Math.max(
        ipEmailCheck.retryAfterSeconds,
        ipCheck.retryAfterSeconds
      );
      return NextResponse.json(
        {
          error:
            "অনেকবার ভুল লগইন চেষ্টা করা হয়েছে। নিরাপত্তার স্বার্থে ১৫ মিনিট পর আবার চেষ্টা করুন।",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    const admin = await prisma.adminUser.findUnique({
      where: { email },
    });

    const hasLocalPassword = hasLocalPasswordHash(admin?.passwordHash);
    const valid = await verifyPassword(
      password,
      hasLocalPassword ? admin!.passwordHash : DUMMY_BCRYPT_HASH
    );

    if (!admin || !hasLocalPassword || !valid) {
      await Promise.all([
        recordRateLimitAttempt(ipEmailKey, MAX_ATTEMPTS_PER_IP_EMAIL, WINDOW_SECONDS),
        recordRateLimitAttempt(ipKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS),
      ]);
      return NextResponse.json(
        { error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    await resetRateLimit(ipEmailKey);

    const token = await signAdminToken({
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      tv: admin.tokenVersion,
    });

    const response = NextResponse.json({
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });

    const cookieOpts = getSessionCookieOptions();
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "লগইন প্রক্রিয়ায় ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
