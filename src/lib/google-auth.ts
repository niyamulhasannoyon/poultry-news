import crypto from "node:crypto";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import type { NextRequest } from "next/server";
import { getAuthSecretKey } from "@/lib/auth";
import { getSafeAdminRedirectTarget } from "@/lib/auth-shared";
import { getSiteUrl } from "@/lib/site";

export const DEFAULT_ALLOWED_GOOGLE_ADMIN_EMAILS = [
  "niyamulhasanbd@gmail.com",
  "niyamulhasan1089@gmail.com",
] as const;

export const GOOGLE_OAUTH_COOKIE_NAME = "akhi_google_oauth_tx";
const GOOGLE_OAUTH_TX_TTL_SECONDS = 10 * 60; // 10 minutes
const GOOGLE_JWKS_URL = new URL("https://www.googleapis.com/oauth2/v3/certs");
const googleJwks = createRemoteJWKSet(GOOGLE_JWKS_URL);

export interface GoogleClientConfig {
  clientId: string;
  clientSecret: string;
}

export interface GoogleOAuthTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  redirectUri: string;
  redirectTo: string;
}

export interface VerifiedGoogleIdentity {
  email: string;
  emailVerified: boolean;
  name: string;
}

export function getGoogleClientConfig(): GoogleClientConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

let warnedMissingAllowedEmails = false;

export function isGoogleAuthEnabled(): boolean {
  return getGoogleClientConfig() !== null && getAllowedGoogleAdminEmails().length > 0;
}

export function getAllowedGoogleAdminEmails(): string[] {
  const configured = process.env.GOOGLE_ALLOWED_EMAILS?.trim();
  const parsed = configured
    ? configured
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
    : [];

  if (parsed.length > 0) {
    return Array.from(new Set(parsed));
  }

  if (process.env.NODE_ENV === "production") {
    if (!warnedMissingAllowedEmails && getGoogleClientConfig() !== null) {
      warnedMissingAllowedEmails = true;
      console.error(
        "[google-auth] GOOGLE_ALLOWED_EMAILS must be explicitly set in production when Google OAuth is enabled."
      );
    }
    return [];
  }

  return [...DEFAULT_ALLOWED_GOOGLE_ADMIN_EMAILS];
}

export function isAllowedGoogleAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAllowedGoogleAdminEmails().includes(normalized);
}

export function generateOAuthToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getRequestOrigin(request: NextRequest): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProtoRaw = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const hostHeader = request.headers.get("host")?.trim();

  const reqProto = request.nextUrl.protocol.replace(":", "").toLowerCase();
  const proto =
    forwardedProtoRaw === "https" || forwardedProtoRaw === "http"
      ? forwardedProtoRaw
      : reqProto === "https" || reqProto === "http"
        ? reqProto
        : "https";

  const candidateHost = forwardedHost || hostHeader;
  if (candidateHost && !/[\s/\\@]/.test(candidateHost)) {
    try {
      return new URL(`${proto}://${candidateHost}`).origin;
    } catch {
      // fall through
    }
  }

  if (request.nextUrl.origin && request.nextUrl.origin !== "null") {
    return request.nextUrl.origin;
  }

  return getSiteUrl();
}

export function getGoogleOAuthRedirectUri(request: NextRequest): string {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }
  return `${getRequestOrigin(request)}/api/auth/google/callback`;
}

export async function signGoogleOAuthTransaction(
  payload: GoogleOAuthTransaction
): Promise<string> {
  return new SignJWT({
    state: payload.state,
    nonce: payload.nonce,
    codeVerifier: payload.codeVerifier,
    redirectUri: payload.redirectUri,
    redirectTo: getSafeAdminRedirectTarget(payload.redirectTo),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${GOOGLE_OAUTH_TX_TTL_SECONDS}s`)
    .sign(getAuthSecretKey());
}

export async function verifyGoogleOAuthTransaction(
  token: string | undefined
): Promise<GoogleOAuthTransaction | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey());
    if (
      typeof payload.state !== "string" ||
      typeof payload.nonce !== "string" ||
      typeof payload.codeVerifier !== "string" ||
      typeof payload.redirectUri !== "string"
    ) {
      return null;
    }

    return {
      state: payload.state,
      nonce: payload.nonce,
      codeVerifier: payload.codeVerifier,
      redirectUri: payload.redirectUri,
      redirectTo: getSafeAdminRedirectTarget(
        typeof payload.redirectTo === "string" ? payload.redirectTo : "/admin"
      ),
    };
  } catch {
    return null;
  }
}

export function getGoogleOAuthCookieOptions(maxAge = GOOGLE_OAUTH_TX_TTL_SECONDS) {
  return {
    name: GOOGLE_OAUTH_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge,
  };
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedNonce: string,
  clientId: string
): Promise<VerifiedGoogleIdentity | null> {
  try {
    const { payload } = await jwtVerify(idToken, googleJwks, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
    });

    if (typeof payload.nonce !== "string" || !timingSafeEqualStrings(payload.nonce, expectedNonce)) {
      return null;
    }

    if (typeof payload.email !== "string" || !payload.email.trim()) {
      return null;
    }

    const email = payload.email.trim().toLowerCase();
    const emailVerified = payload.email_verified === true;
    const rawName = typeof payload.name === "string" ? payload.name.trim() : "";
    const name = rawName ? rawName.slice(0, 80) : email.split("@")[0] || "Admin";

    return { email, emailVerified, name };
  } catch (error) {
    console.error("Google ID token verification failed:", error);
    return null;
  }
}
