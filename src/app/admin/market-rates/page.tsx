import React from "react";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import {
  MarketRateManager,
  type MarketRateRow,
} from "@/components/MarketRateManager";

export const dynamic = "force-dynamic";

export default async function AdminMarketRatesPage() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const rates = await prisma.marketRate.findMany({
    orderBy: [{ rateDate: "desc" }, { createdAt: "desc" }],
    take: 15,
  });

  const serialized: MarketRateRow[] = rates.map((r) => ({
    ...r,
    rateDate: r.rateDate.toISOString(),
  }));

  const activeRate = serialized.find((r) => r.isActive) ?? serialized[0] ?? null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            দৈনিক ডিম ও মুরগির বাজারদর ম্যানেজার
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            প্রতিদিনের পাইকারি ও খুচরা ডিম (লাল/সাদা) ও মুরগির (ব্রয়লার, সোনালী, কক) বাজারদর হালনাগাদ করুন।
          </p>
        </div>

        <MarketRateManager activeRate={activeRate} history={serialized} />
      </main>
    </div>
  );
}
