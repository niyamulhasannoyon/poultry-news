import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { normalizeDatabaseUrl } from "../src/lib/prisma";
import { seedPublicContent } from "../prisma/seed-content";

function isLocalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

export function deriveDirectUrl(
  databaseUrl: string,
  explicitDirectUrl: string | undefined
): string {
  const trimmedDirect = explicitDirectUrl?.trim();
  if (trimmedDirect) {
    return trimmedDirect;
  }

  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.toLowerCase();
    // Convert Supabase PgBouncer Transaction mode (:6543) to Session mode (:5432) for Prisma migrations
    if (host.includes("pooler.supabase.com") && parsed.port === "6543") {
      parsed.port = "5432";
    }
    parsed.searchParams.delete("pgbouncer");
    parsed.searchParams.delete("connection_limit");
    parsed.searchParams.delete("pool_timeout");
    return parsed.toString();
  } catch {
    return databaseUrl;
  }
}

async function main() {
  const force = process.argv.includes("--force");
  const isProductionVercel =
    process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production";

  if (!isProductionVercel && !force) {
    if (process.env.VERCEL === "1") {
      console.log(
        `[vercel-db-init] Skipping automatic migrations/seeding for VERCEL_ENV=${process.env.VERCEL_ENV ?? "preview"}.`
      );
    }
    return;
  }

  const rawDbUrl = process.env.DATABASE_URL?.trim();
  if (!rawDbUrl || isLocalUrl(rawDbUrl)) {
    console.log("[vercel-db-init] Skipping: no remote DATABASE_URL configured.");
    return;
  }

  const directUrl = deriveDirectUrl(rawDbUrl, process.env.DIRECT_URL);
  const pooledUrl = normalizeDatabaseUrl(rawDbUrl, { isServerless: true }) ?? rawDbUrl;

  try {
    console.log("[vercel-db-init] Running prisma migrate deploy...");
    execFileSync("npx", ["prisma", "migrate", "deploy"], {
      stdio: "inherit",
      timeout: 60_000,
      env: {
        ...process.env,
        DATABASE_URL: pooledUrl,
        DIRECT_URL: directUrl,
      },
    });
  } catch (err) {
    console.error(
      "[vercel-db-init] prisma migrate deploy FAILED during production build:",
      err instanceof Error ? err.message : err
    );
    throw err;
  }

  const prisma = new PrismaClient({
    datasourceUrl: pooledUrl,
  });

  try {
    await seedPublicContent(prisma, { onlyIfEmpty: true });

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    if (adminEmail && adminPassword) {
      const existingAdmin = await prisma.adminUser.count();
      if (existingAdmin === 0) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await prisma.adminUser.create({
          data: {
            email: adminEmail,
            name: process.env.ADMIN_NAME?.trim() || "আখি পোল্ট্রি এডিটর",
            passwordHash,
            role: "ADMIN",
          },
        });
      }
    }

    const [articleCount, rateCount, settingsCount] = await Promise.all([
      prisma.article.count(),
      prisma.marketRate.count(),
      prisma.studioSettings.count(),
    ]);
    console.log(
      `[vercel-db-init] Database ready (articles=${articleCount}, marketRates=${rateCount}, settings=${settingsCount}).`
    );
  } catch (err) {
    console.warn(
      "[vercel-db-init] Could not verify/seed database during build:",
      err instanceof Error ? err.message : err
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[vercel-db-init] Fatal error:", err);
    process.exit(1);
  });
}
