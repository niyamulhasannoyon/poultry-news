"use client";

import React, { useState } from "react";
import { KeyRound, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";

interface ChangePasswordCardProps {
  hasLocalPassword?: boolean;
  adminEmail?: string;
}

export function ChangePasswordCard({
  hasLocalPassword = true,
  adminEmail,
}: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!hasLocalPassword) {
    return (
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              গুগল সাইন-ইন অ্যাকাউন্ট
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {adminEmail
                ? `${adminEmail} অ্যাকাউন্টটি গুগল ওথেনটিকেশনের মাধ্যমে সুরক্ষিত।`
                : "এই অ্যাকাউন্টটি গুগল ওথেনটিকেশনের মাধ্যমে সুরক্ষিত।"}
            </p>
          </div>
        </div>
        <p className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          আপনার অ্যাডমিন লগইন গুগলের মাধ্যমে পরিচালিত হচ্ছে। পাসওয়ার্ড বা টু-ফ্যাক্টর নিরাপত্তা পরিবর্তন করতে আপনার গুগল অ্যাকাউন্ট সেটিংস ব্যবহার করুন।
        </p>
      </section>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(false);
    setErrorMsg(null);

    if (newPassword !== confirmPassword) {
      setErrorMsg("নতুন পাসওয়ার্ড দুটি মিলছে না।");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
      }
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "পাসওয়ার্ড পরিবর্তনে ত্রুটি হয়েছে।"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              পাসওয়ার্ড পরিবর্তন
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              পাসওয়ার্ড পরিবর্তন করলে আগের সব সক্রিয় সেশন স্বয়ংক্রিয়ভাবে বাতিল হবে।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {showPasswords ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>লুকান</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>দেখুন</span>
            </>
          )}
        </button>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <span>পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="pw-current"
            className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            বর্তমান পাসওয়ার্ড <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <input
            id="pw-current"
            type={showPasswords ? "text" : "password"}
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="pw-new"
            className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            নতুন পাসওয়ার্ড <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <input
            id="pw-new"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর + সংখ্যা)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="pw-confirm"
            className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            নতুন পাসওয়ার্ড নিশ্চিত করুন <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <input
            id="pw-confirm"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="sm:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-slate-800 disabled:opacity-60 dark:bg-orange-600 dark:hover:bg-orange-500"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "পরিবর্তন হচ্ছে..." : "পাসওয়ার্ড আপডেট করুন"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
