import React from "react";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { ArticleEditorForm } from "@/components/ArticleEditorForm";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const siteUrl = getSiteUrl();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            নতুন পোল্ট্রি সংবাদ যোগ করুন
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            সংবাদের শিরোনাম, বিবরণ এবং তৈরি করা ফটোকার্ড বা ফিচার্ড ছবি আপলোড/লিংক দিয়ে সংবাদ প্রকাশ করুন।
          </p>
        </div>

        <ArticleEditorForm mode="create" siteUrl={siteUrl} />
      </main>
    </div>
  );
}
