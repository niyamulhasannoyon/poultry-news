import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStorageStatus } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error("Health check DB connectivity error:", error);
    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        schema: "unknown",
        code: "DB_CONNECTION_FAILED",
      },
      { status: 503 }
    );
  }

  try {
    const [articles, marketRates, settings] = await Promise.all([
      prisma.article.count(),
      prisma.marketRate.count(),
      prisma.studioSettings.count(),
    ]);

    const storageStatus = getStorageStatus();

    return NextResponse.json(
      {
        status: "ok",
        db: "connected",
        schema: "ready",
        storage: {
          configured: storageStatus.configured,
          mode: storageStatus.mode,
          provider: storageStatus.provider,
        },
        counts: {
          articles,
          marketRates,
          settings,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Health check schema readiness error:", error);
    const prismaCode =
      error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined;
    const isMissingTable = prismaCode === "P2021" || prismaCode === "P2022";

    return NextResponse.json(
      {
        status: "error",
        db: "connected",
        schema: isMissingTable ? "missing" : "error",
        code: prismaCode || "SCHEMA_CHECK_FAILED",
      },
      { status: 503 }
    );
  }
}
