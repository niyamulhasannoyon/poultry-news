import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import {
  getGoogleAuthErrorMessage,
  getSafeAdminRedirectTarget,
} from "@/lib/auth-shared";
import { isGoogleAuthEnabled } from "@/lib/google-auth";
import { AkhiLogo } from "@/components/AkhiLogo";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string; reason?: string }>;
}) {
  const { redirect: redirectTo, error: errorCode } = await searchParams;
  const session = await getVerifiedAdminSession();
  if (session) {
    redirect(getSafeAdminRedirectTarget(redirectTo));
  }

  const initialError = getGoogleAuthErrorMessage(errorCode);
  const googleAuthEnabled = isGoogleAuthEnabled();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 px-4 py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle variant="popover" align="right" compact />
      </div>

      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-800 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-orange-500/30 bg-emerald-900 px-7 py-6 text-white dark:bg-[#044E3B]">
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
          <AdminLoginForm
            redirectTo={redirectTo}
            initialError={initialError}
            googleAuthEnabled={googleAuthEnabled}
          />

          <div className="mt-6 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
            <Link
              href="/"
              className="text-xs font-bold text-slate-500 hover:text-orange-700 dark:text-slate-400 dark:hover:text-orange-400"
            >
              ← পাবলিক নিউজ পোর্টালে ফিরে যান
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
