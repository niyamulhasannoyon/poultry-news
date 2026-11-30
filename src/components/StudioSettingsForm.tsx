"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  CheckCircle2,
  AlertCircle,
  Building2,
  Phone,
  Sparkles,
} from "lucide-react";

export interface StudioSettingsData {
  brandName: string;
  brandTagline: string;
  badge1Text: string;
  badge2Text: string;
  badge3Text: string;
  defaultPillText: string;
  promoTitle: string;
  promoDescription: string;
  contactPhone: string;
  contactWhatsapp: string;
  contactLocation: string;
}

interface StudioSettingsFormProps {
  initialSettings: StudioSettingsData;
}

export function StudioSettingsForm({
  initialSettings,
}: StudioSettingsFormProps) {
  const router = useRouter();

  const [brandName, setBrandName] = useState(initialSettings.brandName);
  const [brandTagline, setBrandTagline] = useState(initialSettings.brandTagline);
  const [promoTitle, setPromoTitle] = useState(initialSettings.promoTitle);
  const [promoDescription, setPromoDescription] = useState(
    initialSettings.promoDescription
  );
  const [contactPhone, setContactPhone] = useState(initialSettings.contactPhone);
  const [contactWhatsapp, setContactWhatsapp] = useState(
    initialSettings.contactWhatsapp
  );
  const [contactLocation, setContactLocation] = useState(
    initialSettings.contactLocation
  );
  const [defaultPillText, setDefaultPillText] = useState(
    initialSettings.defaultPillText
  );
  const [badge1Text, setBadge1Text] = useState(initialSettings.badge1Text);
  const [badge2Text, setBadge2Text] = useState(initialSettings.badge2Text);
  const [badge3Text, setBadge3Text] = useState(initialSettings.badge3Text);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName,
          brandTagline,
          promoTitle,
          promoDescription,
          contactPhone,
          contactWhatsapp,
          contactLocation,
          defaultPillText,
          badge1Text,
          badge2Text,
          badge3Text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "সেটিংস সংরক্ষণ করা যায়নি।");
      }
      setSuccess(true);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "সেটিংস সংরক্ষণে ত্রুটি হয়েছে।"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <span>সাইট ও ফটোকার্ড স্টুডিও সেটিংস সফলভাবে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Brand & Promo Section */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Building2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              পোর্টাল ব্র্যান্ডিং ও পরিচিতি
            </h2>
          </div>

          <div>
            <label
              htmlFor="set-brand-name"
              className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              ব্র্যান্ডের নাম <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="set-brand-name"
              type="text"
              required
              maxLength={100}
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="set-brand-tagline"
              className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              ট্যাগলাইন <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="set-brand-tagline"
              type="text"
              required
              maxLength={160}
              value={brandTagline}
              onChange={(e) => setBrandTagline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="set-promo-title"
              className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              হোমপেজ প্রোমো ব্যানার শিরোনাম <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="set-promo-title"
              type="text"
              required
              maxLength={200}
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="set-promo-desc"
              className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              প্রোমো ব্যানার বিবরণ <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <textarea
              id="set-promo-desc"
              rows={3}
              required
              maxLength={600}
              value={promoDescription}
              onChange={(e) => setPromoDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </section>

        {/* Contact & Photocard Badges */}
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Phone className="h-5 w-5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                যোগাযোগ তথ্য
              </h2>
            </div>

            <div>
              <label
                htmlFor="set-phone"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ফোন নম্বর (প্রদর্শনের জন্য) <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="set-phone"
                type="text"
                required
                maxLength={40}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="set-whatsapp"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                হোয়াটসঅ্যাপ নম্বর (দেশের কোডসহ, যেমন 8801733919156){" "}
                <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="set-whatsapp"
                type="text"
                required
                maxLength={40}
                value={contactWhatsapp}
                onChange={(e) => setContactWhatsapp(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="set-location"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ঠিকানা / অবস্থান <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="set-location"
                type="text"
                required
                maxLength={140}
                value={contactLocation}
                onChange={(e) => setContactLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Sparkles className="h-5 w-5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                ফটোকার্ড স্টুডিও ও ট্রাস্ট ব্যাজ
              </h2>
            </div>

            <div>
              <label
                htmlFor="set-pill"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ডিফল্ট পিল ব্যাজ টেক্সট <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="set-pill"
                type="text"
                required
                maxLength={80}
                value={defaultPillText}
                onChange={(e) => setDefaultPillText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="set-badge-1"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  ব্যাজ ১ <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="set-badge-1"
                  type="text"
                  required
                  maxLength={60}
                  value={badge1Text}
                  onChange={(e) => setBadge1Text(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="set-badge-2"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  ব্যাজ ২ <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="set-badge-2"
                  type="text"
                  required
                  maxLength={60}
                  value={badge2Text}
                  onChange={(e) => setBadge2Text(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="set-badge-3"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  ব্যাজ ৩ <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="set-badge-3"
                  type="text"
                  required
                  maxLength={60}
                  value={badge3Text}
                  onChange={(e) => setBadge3Text(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "সংরক্ষণ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}</span>
        </button>
      </div>
    </form>
  );
}
