import { describe, it, expect } from "vitest";
import { normalizeDatabaseUrl } from "@/lib/prisma";
import { deriveDirectUrl } from "../../../scripts/vercel-db-init";

describe("normalizeDatabaseUrl", () => {
  it("returns undefined for empty inputs", () => {
    expect(normalizeDatabaseUrl(undefined)).toBeUndefined();
    expect(normalizeDatabaseUrl("   ")).toBeUndefined();
  });

  it("adds pgbouncer=true, connection_limit=3, and pool_timeout=20 for Supabase pooler URLs", () => {
    const raw =
      "postgresql://postgres.abcd:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: true });
    expect(normalized).toBeDefined();
    const parsed = new URL(normalized!);
    expect(parsed.searchParams.get("pgbouncer")).toBe("true");
    expect(parsed.searchParams.get("connection_limit")).toBe("3");
    expect(parsed.searchParams.get("pool_timeout")).toBe("20");
  });

  it("preserves explicit pgbouncer, connection_limit, and pool_timeout parameters", () => {
    const raw =
      "postgresql://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech:5432/neondb?pgbouncer=false&connection_limit=5&pool_timeout=30";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: true });
    const parsed = new URL(normalized!);
    expect(parsed.searchParams.get("pgbouncer")).toBe("false");
    expect(parsed.searchParams.get("connection_limit")).toBe("5");
    expect(parsed.searchParams.get("pool_timeout")).toBe("30");
  });

  it("leaves local direct Postgres URLs untouched when not serverless", () => {
    const raw = "postgresql://postgres:password@localhost:5432/akhi_poultry_news?schema=public";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: false });
    expect(normalized).toBe(raw);
  });
});

describe("deriveDirectUrl", () => {
  it("uses explicit DIRECT_URL when provided", () => {
    expect(
      deriveDirectUrl(
        "postgresql://user:pass@aws-0.pooler.supabase.com:6543/postgres",
        "postgresql://user:pass@db.xyz.supabase.co:5432/postgres"
      )
    ).toBe("postgresql://user:pass@db.xyz.supabase.co:5432/postgres");
  });

  it("derives session mode :5432 URL without pooler params when DIRECT_URL is absent", () => {
    const derived = deriveDirectUrl(
      "postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=3&pool_timeout=20",
      undefined
    );
    const parsed = new URL(derived);
    expect(parsed.port).toBe("5432");
    expect(parsed.searchParams.has("pgbouncer")).toBe(false);
    expect(parsed.searchParams.has("connection_limit")).toBe(false);
    expect(parsed.searchParams.has("pool_timeout")).toBe(false);
  });
});
