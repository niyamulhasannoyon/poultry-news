import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getGoogleAuthErrorMessage,
  getSafeAdminRedirectTarget,
  GOOGLE_OAUTH_PASSWORD_SENTINEL,
  hasLocalPasswordHash,
} from "@/lib/auth-shared";
import {
  createPkcePair,
  getAllowedGoogleAdminEmails,
  isAllowedGoogleAdminEmail,
  signGoogleOAuthTransaction,
  verifyGoogleOAuthTransaction,
} from "@/lib/google-auth";

describe("google auth helpers", () => {
  const originalAllowed = process.env.GOOGLE_ALLOWED_EMAILS;

  afterEach(() => {
    vi.unstubAllEnvs();
    if (originalAllowed === undefined) {
      delete process.env.GOOGLE_ALLOWED_EMAILS;
    } else {
      process.env.GOOGLE_ALLOWED_EMAILS = originalAllowed;
    }
  });

  it("allows only niyamulhasanbd@gmail.com and niyamulhasan1089@gmail.com by default", () => {
    delete process.env.GOOGLE_ALLOWED_EMAILS;
    expect(getAllowedGoogleAdminEmails()).toEqual([
      "niyamulhasanbd@gmail.com",
      "niyamulhasan1089@gmail.com",
    ]);

    expect(isAllowedGoogleAdminEmail("niyamulhasanbd@gmail.com")).toBe(true);
    expect(isAllowedGoogleAdminEmail(" NiyamulHasanBD@Gmail.com ")).toBe(true);
    expect(isAllowedGoogleAdminEmail("niyamulhasan1089@gmail.com")).toBe(true);

    expect(isAllowedGoogleAdminEmail("other@gmail.com")).toBe(false);
    expect(isAllowedGoogleAdminEmail("niyamulhasanbd@yahoo.com")).toBe(false);
    expect(isAllowedGoogleAdminEmail("")).toBe(false);
    expect(isAllowedGoogleAdminEmail(null)).toBe(false);
  });

  it("respects GOOGLE_ALLOWED_EMAILS override when explicitly set", () => {
    process.env.GOOGLE_ALLOWED_EMAILS = " One@Example.com , two@example.com ";
    expect(getAllowedGoogleAdminEmails()).toEqual([
      "one@example.com",
      "two@example.com",
    ]);
    expect(isAllowedGoogleAdminEmail("one@example.com")).toBe(true);
    expect(isAllowedGoogleAdminEmail("niyamulhasanbd@gmail.com")).toBe(false);
  });

  it("signs and verifies OAuth PKCE transaction tokens safely", async () => {
    const token = await signGoogleOAuthTransaction({
      state: "state-123",
      nonce: "nonce-456",
      codeVerifier: "verifier-789",
      redirectUri: "http://localhost:3002/api/auth/google/callback",
      redirectTo: "/admin/articles/new",
    });

    const verified = await verifyGoogleOAuthTransaction(token);
    expect(verified).toEqual({
      state: "state-123",
      nonce: "nonce-456",
      codeVerifier: "verifier-789",
      redirectUri: "http://localhost:3002/api/auth/google/callback",
      redirectTo: "/admin/articles/new",
    });

    expect(await verifyGoogleOAuthTransaction("invalid.jwt.token")).toBeNull();
    expect(await verifyGoogleOAuthTransaction(undefined)).toBeNull();
  });

  it("generates matching PKCE S256 verifier and challenge", () => {
    const { codeVerifier, codeChallenge } = createPkcePair();
    const expected = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    expect(codeChallenge).toBe(expected);
  });

  it("fails closed in production when GOOGLE_ALLOWED_EMAILS is unset", () => {
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.GOOGLE_ALLOWED_EMAILS;
    expect(getAllowedGoogleAdminEmails()).toEqual([]);
    expect(isAllowedGoogleAdminEmail("niyamulhasanbd@gmail.com")).toBe(false);

    process.env.GOOGLE_ALLOWED_EMAILS = "admin@akhipoultrynews.vercel.app";
    expect(getAllowedGoogleAdminEmails()).toEqual(["admin@akhipoultrynews.vercel.app"]);
    expect(isAllowedGoogleAdminEmail("admin@akhipoultrynews.vercel.app")).toBe(true);
  });

  it("sanitizes redirect targets, error messages, and password hash detection", () => {
    expect(getSafeAdminRedirectTarget("/admin/settings")).toBe("/admin/settings");
    expect(getSafeAdminRedirectTarget("/news/test?preview=true")).toBe(
      "/news/test?preview=true"
    );
    expect(getSafeAdminRedirectTarget("/poultry-news/100001?preview=true")).toBe(
      "/poultry-news/100001?preview=true"
    );
    expect(getSafeAdminRedirectTarget("/unknown-cat/100001?preview=true")).toBe(
      "/admin"
    );
    expect(getSafeAdminRedirectTarget("https://evil.example")).toBe("/admin");
    expect(getSafeAdminRedirectTarget("//evil.example")).toBe("/admin");
    expect(getSafeAdminRedirectTarget("/admin\r\nSet-Cookie: a=b")).toBe("/admin");
    expect(getSafeAdminRedirectTarget("/admin\tfoo")).toBe("/admin");
    expect(getSafeAdminRedirectTarget("/admin\0foo")).toBe("/admin");

    expect(getGoogleAuthErrorMessage("google_unauthorized_email")).toContain(
      "অনুমোদিত নয়"
    );
    expect(getGoogleAuthErrorMessage("unknown_xss_<script>")).toBeNull();

    expect(hasLocalPasswordHash(GOOGLE_OAUTH_PASSWORD_SENTINEL)).toBe(false);
    expect(hasLocalPasswordHash("$2b$12$abcdefghijklmnopqrstuv")).toBe(true);
  });
});
