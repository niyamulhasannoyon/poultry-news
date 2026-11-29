import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { ArticleEditorForm } from "@/components/ArticleEditorForm";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-slate-900">
            নতুন পোল্ট্রি সংবাদ যোগ করুন
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            সংবাদ প্রকাশ করার সাথে সাথেই ফেসবুক ক্যাপশন, কমেন্ট লিংক এবং ফটোকার্ড জেনারেটর পাওয়া যাবে।
          </p>
        </div>

        <ArticleEditorForm mode="create" siteUrl={siteUrl} />
      </main>
    </div>
  );
}
