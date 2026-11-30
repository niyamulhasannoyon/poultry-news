import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionCookieOptions, signAdminToken } from "@/lib/auth";
import { GOOGLE_OAUTH_PASSWORD_SENTINEL } from "@/lib/auth-shared";
import {
  getGoogleClientConfig,
  getGoogleOAuthCookieOptions,
  getRequestOrigin,
  GOOGLE_OAUTH_COOKIE_NAME,
  isAllowedGoogleAdminEmail,
  timingSafeEqualStrings,
  verifyGoogleIdToken,
  verifyGoogleOAuthTransaction,
} from "@/lib/google-auth";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitAttempt,
  resetRateLimit,
} from "@/lib/rate-limit";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const WINDOW_SECONDS = 15 * 60;
const MAX_ATTEMPTS_PER_IP = 20;

interface GoogleTokenResponse {
  id_token?: string;
  access_token?: string;
  error?: string;
}

function redirectToLoginError(
  origin: string,
  errorCode: string,
  redirectTo?: string
): NextResponse {
  const loginUrl = new URL("/admin/login", origin);
  loginUrl.searchParams.set("error", errorCode);
  if (redirectTo && redirectTo !== "/admin") {
    loginUrl.searchParams.set("redirect", redirectTo);
  }
  const response = NextResponse.redirect(loginUrl);
  const clearOpts = getGoogleOAuthCookieOptions(0);
  response.cookies.set(clearOpts.name, "", clearOpts);
  return response;
}

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const clientConfig = getGoogleClientConfig();
  if (!clientConfig) {
    return redirectToLoginError(origin, "google_not_configured");
  }

  const ip = getClientIp(request);
  const rateLimitKey = `google_oauth:ip:${ip}`;
  const rateCheck = await checkRateLimit(
    rateLimitKey,
    MAX_ATTEMPTS_PER_IP,
    WINDOW_SECONDS
  );
  if (!rateCheck.allowed) {
    return redirectToLoginError(origin, "google_rate_limited");
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    const code =
      oauthError === "access_denied" ? "google_cancelled" : "google_auth_failed";
    return redirectToLoginError(origin, code);
  }

  const code = request.nextUrl.searchParams.get("code")?.trim();
  const state = request.nextUrl.searchParams.get("state")?.trim();
  const txCookie = request.cookies.get(GOOGLE_OAUTH_COOKIE_NAME)?.value;
  const tx = await verifyGoogleOAuthTransaction(txCookie);

  if (!code || !state || !tx || !timingSafeEqualStrings(state, tx.state)) {
    await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
    return redirectToLoginError(origin, "google_state_invalid", tx?.redirectTo);
  }

  try {
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: clientConfig.clientId,
        client_secret: clientConfig.clientSecret,
        redirect_uri: tx.redirectUri,
        grant_type: "authorization_code",
        code_verifier: tx.codeVerifier,
      }).toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!tokenRes.ok) {
      const errorText = await tokenRes.text().catch(() => "");
      console.error("Google token exchange failed:", tokenRes.status, errorText);
      await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
      return redirectToLoginError(origin, "google_auth_failed", tx.redirectTo);
    }

    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenJson.id_token) {
      await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
      return redirectToLoginError(origin, "google_auth_failed", tx.redirectTo);
    }

    const identity = await verifyGoogleIdToken(
      tokenJson.id_token,
      tx.nonce,
      clientConfig.clientId
    );
    if (!identity) {
      await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
      return redirectToLoginError(origin, "google_auth_failed", tx.redirectTo);
    }

    if (!identity.emailVerified) {
      await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
      return redirectToLoginError(origin, "google_unverified_email", tx.redirectTo);
    }

    if (!isAllowedGoogleAdminEmail(identity.email)) {
      await recordRateLimitAttempt(rateLimitKey, MAX_ATTEMPTS_PER_IP, WINDOW_SECONDS);
      return redirectToLoginError(
        origin,
        "google_unauthorized_email",
        tx.redirectTo
      );
    }

    await resetRateLimit(rateLimitKey);

    const admin = await prisma.adminUser.upsert({
      where: { email: identity.email },
      update: {},
      create: {
        email: identity.email,
        name: identity.name,
        passwordHash: GOOGLE_OAUTH_PASSWORD_SENTINEL,
        role: "ADMIN",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tokenVersion: true,
      },
    });

    const sessionToken = await signAdminToken({
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      tv: admin.tokenVersion,
    });

    const response = NextResponse.redirect(new URL(tx.redirectTo, origin));
    const clearOpts = getGoogleOAuthCookieOptions(0);
    response.cookies.set(clearOpts.name, "", clearOpts);

    const sessionCookieOpts = getSessionCookieOptions();
    response.cookies.set(sessionCookieOpts.name, sessionToken, sessionCookieOpts);
    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return redirectToLoginError(origin, "google_auth_failed", tx.redirectTo);
  }
}
