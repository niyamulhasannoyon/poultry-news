import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSessionFromRequest } from "@/lib/auth";
import {
  exportVisitorLogsCsv,
  getVisitorAnalyticsDashboard,
  getVisitorJourney,
  parseAnalyticsRange,
} from "@/lib/analytics-data";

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
    const format = sp.get("format")?.trim().toLowerCase();

    if (format === "csv") {
      const csv = await exportVisitorLogsCsv({
        range,
        device,
        source,
        query,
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
