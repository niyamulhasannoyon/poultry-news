import React from "react";
import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth";
import { hasLocalPasswordHash } from "@/lib/auth-shared";
import { getStudioSettings } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { StudioSettingsForm } from "@/components/StudioSettingsForm";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [settings, adminUser] = await Promise.all([
    getStudioSettings(),
    prisma.adminUser.findUnique({
      where: { id: session.sub },
      select: { passwordHash: true },
    }),
  ]);
  const hasLocalPassword = hasLocalPasswordHash(adminUser?.passwordHash);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      <AdminNav adminName={session.name} />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            পোর্টাল ও ফটোকার্ড স্টুডিও সেটিংস
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            পোর্টালের ব্র্যান্ড নাম, যোগাযোগ নম্বর, প্রোমো ব্যানার এবং ফটোকার্ড ট্রাস্ট ব্যাজ আপডেট করুন।
          </p>
        </div>

        <StudioSettingsForm
          initialSettings={{
            brandName: settings.brandName,
            brandTagline: settings.brandTagline,
            badge1Text: settings.badge1Text,
            badge2Text: settings.badge2Text,
            badge3Text: settings.badge3Text,
            defaultPillText: settings.defaultPillText,
            promoTitle: settings.promoTitle,
            promoDescription: settings.promoDescription,
            contactPhone: settings.contactPhone,
            contactWhatsapp: settings.contactWhatsapp,
            contactLocation: settings.contactLocation,
          }}
        />

        <ChangePasswordCard
          hasLocalPassword={hasLocalPassword}
          adminEmail={session.email}
        />
      </main>
    </div>
  );
}
