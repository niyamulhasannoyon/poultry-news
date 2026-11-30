import { NextRequest, NextResponse } from "next/server";
import { getSafeAdminRedirectTarget } from "@/lib/auth-shared";
import {
  createPkcePair,
  generateOAuthToken,
  getGoogleClientConfig,
  getGoogleOAuthCookieOptions,
  getGoogleOAuthRedirectUri,
  getRequestOrigin,
  isGoogleAuthEnabled,
  signGoogleOAuthTransaction,
} from "@/lib/google-auth";

const GOOGLE_AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const clientConfig = getGoogleClientConfig();
  if (!clientConfig || !isGoogleAuthEnabled()) {
    const errorUrl = new URL("/admin/login", origin);
    errorUrl.searchParams.set("error", "google_not_configured");
    return NextResponse.redirect(errorUrl);
  }

  const redirectTo = getSafeAdminRedirectTarget(
    request.nextUrl.searchParams.get("redirect")
  );
  const state = generateOAuthToken();
  const nonce = generateOAuthToken();
  const { codeVerifier, codeChallenge } = createPkcePair();
  const redirectUri = getGoogleOAuthRedirectUri(request);

  const txToken = await signGoogleOAuthTransaction({
    state,
    nonce,
    codeVerifier,
    redirectUri,
    redirectTo,
  });

  const authUrl = new URL(GOOGLE_AUTHORIZE_URL);
  authUrl.searchParams.set("client_id", clientConfig.clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("nonce", nonce);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authUrl);
  const cookieOpts = getGoogleOAuthCookieOptions();
  response.cookies.set(cookieOpts.name, txToken, cookieOpts);
  return response;
}
