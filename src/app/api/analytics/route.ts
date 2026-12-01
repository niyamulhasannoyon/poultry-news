import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import {
  deleteVisitorAnalyticsData,
  exportVisitorLogsCsv,
  getVisitorAnalyticsDashboard,
  getVisitorJourney,
  parseAnalyticsRange,
} from "@/lib/analytics-data";

const purgeAnalyticsQuerySchema = z.object({
  mode: z.enum(["older", "demo", "all"]).default("older"),
  olderThanDays: z.coerce
    .number()
    .int("দিনসংখ্যা অবশ্যই পূর্ণসংখ্যা হতে হবে।")
    .min(7, "কমপক্ষে ৭ দিনের পুরোনো লগ পরিষ্কার করা যাবে।")
    .max(365, "সর্বোচ্চ ৩৬৫ দিন পর্যন্ত নির্বাচন করা যাবে।")
    .default(90),
});

export async function GET(request: NextRequest) {
  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const visitorId = sp.get("visitorId")?.trim();

    if (visitorId) {
      const journey = await getVisitorJourney(visitorId);
      if (!journey) {
        return NextResponse.json(
          { error: "ভিজিটর তথ্য পাওয়া যায়নি।" },
          { status: 404 }
        );
      }
      return NextResponse.json(journey);
    }

    const range = parseAnalyticsRange(sp.get("range"));
    const device = sp.get("device")?.trim() || "all";
    const source = sp.get("source")?.trim() || "all";
    const query = sp.get("q")?.trim() || "";
    const excludeLocalhost = sp.get("excludeLocalhost") === "true";
    const format = sp.get("format")?.trim().toLowerCase();

    if (format === "csv") {
      const csv = await exportVisitorLogsCsv({
        range,
        device,
        source,
        query,
        excludeLocalhost,
      });
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="akhi-visitor-analytics-${range}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const pageParam = Number.parseInt(sp.get("page") || "1", 10);
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

    const data = await getVisitorAnalyticsDashboard({
      range,
      device,
      source,
      query,
      excludeLocalhost,
      page,
      pageSize: 25,
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Analytics GET error:", error);
    return NextResponse.json(
      { error: "ভিজিটর বিশ্লেষণ লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getVerifiedAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const rawMode = sp.get("mode");
    const rawDays = sp.get("olderThanDays");

    const parsed = purgeAnalyticsQuerySchema.safeParse({
      mode: rawMode === null || rawMode === "" ? undefined : rawMode,
      olderThanDays: rawDays === null || rawDays === "" ? undefined : rawDays,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "অবৈধ প্যারামিটার দেওয়া হয়েছে।",
        },
        { status: 400 }
      );
    }

    const result = await deleteVisitorAnalyticsData({
      mode: parsed.data.mode,
      olderThanDays: parsed.data.olderThanDays,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    console.error("Analytics DELETE error:", error);
    return NextResponse.json(
      { error: "ভিজিটর লগ পরিষ্কার করা যায়নি।" },
      { status: 500 }
    );
  }
}
