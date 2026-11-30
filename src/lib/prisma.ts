import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Ensure serverless/PgBouncer pooler URLs (e.g. Supabase port 6543)
 * always disable prepared statements via `?pgbouncer=true`.
 */
export function normalizeDatabaseUrl(
  rawUrl: string | undefined,
  options?: { isServerless?: boolean }
): string | undefined {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
      return trimmed;
    }

    const hostname = parsed.hostname.toLowerCase();
    const isPooler =
      parsed.port === "6543" ||
      hostname.includes("pooler.") ||
      hostname.includes("-pooler.");

    if (isPooler && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }

    const isServerless = options?.isServerless ?? Boolean(process.env.VERCEL);
    if (isPooler || isServerless) {
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "3");
      }
      if (!parsed.searchParams.has("pool_timeout")) {
        parsed.searchParams.set("pool_timeout", "20");
      }
    }

    return parsed.toString();
  } catch {
    return trimmed;
  }
}

const datasourceUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;
