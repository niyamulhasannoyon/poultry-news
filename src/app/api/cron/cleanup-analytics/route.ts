import { NextRequest, NextResponse } from "next/server";
import { purgeOldPageVisits } from "@/lib/analytics-data";
import { timingSafeEqualStrings } from "@/lib/google-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const prefix = "Bearer ";
  const token = authHeader.startsWith(prefix)
    ? authHeader.slice(prefix.length).trim()
    : "";

  if (!token || !timingSafeEqualStrings(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await purgeOldPageVisits(90);
    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    console.error("Cron cleanup-analytics error:", error);
    return NextResponse.json(
      { error: "Failed to clean up old analytics logs." },
      { status: 500 }
    );
  }
}
