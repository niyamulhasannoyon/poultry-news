import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "akhi_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  tv: number;
}

const DEV_FALLBACK_AUTH_SECRET =
  "akhi-poultry-farm-local-dev-secret-change-in-production-2026";

export function getAuthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set to a strong random string of at least 32 characters in production."
      );
    }
    return new TextEncoder().encode(secret);
  }

  return new TextEncoder().encode(secret || DEV_FALLBACK_AUTH_SECRET);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signAdminToken(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
    tv: payload.tv,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecretKey());
}

export async function verifyAdminToken(token: string | undefined): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey());
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Admin",
      role: typeof payload.role === "string" ? payload.role : "ADMIN",
      tv: typeof payload.tv === "number" && Number.isFinite(payload.tv) ? payload.tv : 0,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function getAdminSessionFromRequest(req: NextRequest): Promise<AdminSessionPayload | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

/**
 * Verify that the JWT session belongs to an existing AdminUser whose tokenVersion
 * has not been revoked (e.g. via password change).
 */
export async function verifyActiveAdminSession(
  session: AdminSessionPayload | null
): Promise<AdminSessionPayload | null> {
  if (!session) return null;
  const admin = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, role: true, tokenVersion: true },
  });
  if (!admin || admin.tokenVersion !== session.tv) {
    return null;
  }
  return {
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    tv: admin.tokenVersion,
  };
}

export async function getVerifiedAdminSession(): Promise<AdminSessionPayload | null> {
  const session = await getAdminSession();
  return verifyActiveAdminSession(session);
}

export async function getVerifiedAdminSessionFromRequest(
  req: NextRequest
): Promise<AdminSessionPayload | null> {
  const session = await getAdminSessionFromRequest(req);
  return verifyActiveAdminSession(session);
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
