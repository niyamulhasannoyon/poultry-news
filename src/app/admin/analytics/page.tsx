import React from "react";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { getVisitorAnalyticsDashboard } from "@/lib/analytics-data";
import { AdminNav } from "@/components/AdminNav";
import { VisitorAnalyticsDashboard } from "@/components/VisitorAnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const initialData = await getVisitorAnalyticsDashboard({
    range: "7d",
    page: 1,
    pageSize: 25,
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <VisitorAnalyticsDashboard initialData={initialData} />
      </main>
    </div>
  );
}
