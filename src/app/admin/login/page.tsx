import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { AkhiLogo } from "@/components/AkhiLogo";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const { redirect: redirectTo } = await searchParams;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-800 bg-white shadow-2xl">
        <div className="border-b border-orange-500/30 bg-emerald-900 px-7 py-6 text-white">
          <div className="flex items-center gap-3">
            <AkhiLogo size={44} variant="light" />
            <div>
              <h1 className="text-xl font-bold leading-tight">
                আখি পোল্ট্রি ফার্ম
              </h1>
              <p className="text-xs font-medium text-emerald-100">
                নিউজরুম এডিটর ও ফটোকার্ড স্টুডিও লগইন
              </p>
            </div>
          </div>
        </div>

        <div className="p-7">
          <AdminLoginForm redirectTo={redirectTo} />

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-bold text-slate-500 hover:text-orange-700"
            >
              ← পাবলিক নিউজ পোর্টালে ফিরে যান
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
