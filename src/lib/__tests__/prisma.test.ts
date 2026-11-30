import { describe, it, expect } from "vitest";
import { normalizeDatabaseUrl } from "@/lib/prisma";

describe("normalizeDatabaseUrl", () => {
  it("returns undefined for empty inputs", () => {
    expect(normalizeDatabaseUrl(undefined)).toBeUndefined();
    expect(normalizeDatabaseUrl("   ")).toBeUndefined();
  });

  it("adds pgbouncer=true and connection_limit=1 for Supabase pooler URLs", () => {
    const raw =
      "postgresql://postgres.abcd:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: true });
    expect(normalized).toBeDefined();
    const parsed = new URL(normalized!);
    expect(parsed.searchParams.get("pgbouncer")).toBe("true");
    expect(parsed.searchParams.get("connection_limit")).toBe("1");
  });

  it("preserves explicit pgbouncer and connection_limit parameters", () => {
    const raw =
      "postgresql://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech:5432/neondb?pgbouncer=false&connection_limit=5";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: true });
    const parsed = new URL(normalized!);
    expect(parsed.searchParams.get("pgbouncer")).toBe("false");
    expect(parsed.searchParams.get("connection_limit")).toBe("5");
  });

  it("leaves local direct Postgres URLs untouched when not serverless", () => {
    const raw = "postgresql://postgres:password@localhost:5432/akhi_poultry_news?schema=public";
    const normalized = normalizeDatabaseUrl(raw, { isServerless: false });
    expect(normalized).toBe(raw);
  });
});
