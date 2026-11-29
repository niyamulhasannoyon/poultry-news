"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save, Image as ImageIcon, CheckCircle2, AlertCircle } from "lucide-react";
import { formatBengaliDate } from "@/lib/bengali";

export interface MarketRateRow {
  id: string;
  rateDate: string;
  dateLabelBn: string;
  redEggPrice: string;
  whiteEggPrice: string;
  eggUnit: string;
  broilerPrice: string;
  sonaliPrice: string;
  cockPrice: string;
  chickenUnit: string;
  marketLocation: string;
  note: string | null;
  isActive: boolean;
}

interface MarketRateManagerProps {
  activeRate: MarketRateRow | null;
  history: MarketRateRow[];
}

export function MarketRateManager({ activeRate, history }: MarketRateManagerProps) {
  const router = useRouter();
  const [dateLabelBn, setDateLabelBn] = useState(
    formatBengaliDate(new Date())
  );
  const [redEggPrice, setRedEggPrice] = useState(activeRate?.redEggPrice ?? "১১.৫০");
  const [whiteEggPrice, setWhiteEggPrice] = useState(activeRate?.whiteEggPrice ?? "১১.০০");
  const [eggUnit, setEggUnit] = useState(activeRate?.eggUnit ?? "টাকা / পিস");
  const [broilerPrice, setBroilerPrice] = useState(activeRate?.broilerPrice ?? "১৭৫ - ১৮০");
  const [sonaliPrice, setSonaliPrice] = useState(activeRate?.sonaliPrice ?? "২৯৫ - ৩১০");
  const [cockPrice, setCockPrice] = useState(activeRate?.cockPrice ?? "২৬০ - ২৭৫");
  const [chickenUnit, setChickenUnit] = useState(activeRate?.chickenUnit ?? "টাকা / কেজি");
  const [marketLocation, setMarketLocation] = useState(
    activeRate?.marketLocation ?? "তেজগাঁও, কাপ্তানবাজার ও গাজীপুর পাইকারি গড়"
  );
  const [note, setNote] = useState(activeRate?.note ?? "");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/market-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateLabelBn,
          redEggPrice,
          whiteEggPrice,
          eggUnit,
          broilerPrice,
          sonaliPrice,
          cockPrice,
          chickenUnit,
          marketLocation,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "সংরক্ষণ করা যায়নি");
      setSuccess(true);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ত্রুটি হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              আজকের পাইকারি বাজারদর আপডেট করুন
            </h2>
            <p className="text-xs text-slate-500">
              সংরক্ষণের সাথে সাথেই পোর্টালের টিকার ও ফটোকার্ড স্টুডিওতে আপডেট হবে।
            </p>
          </div>
          <Link
            href="/admin/photocard?template=market-rate"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-800 hover:bg-orange-100"
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>বাজারদর ফটোকার্ড বানান</span>
          </Link>
        </div>

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>আজকের বাজারদর সফলভাবে হালনাগাদ করা হয়েছে!</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800"
          >
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="mr-date"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              তারিখ (বাংলা)
            </label>
            <input
              id="mr-date"
              type="text"
              required
              value={dateLabelBn}
              onChange={(e) => setDateLabelBn(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
          </div>

          <div>
            <label
              htmlFor="mr-location"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              বাজার / আড়তের তথ্য
            </label>
            <input
              id="mr-location"
              type="text"
              required
              value={marketLocation}
              onChange={(e) => setMarketLocation(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Egg Prices */}
        <fieldset className="rounded-xl border border-orange-200 bg-orange-50/40 p-4">
          <legend className="px-2 text-xs font-bold text-orange-800">
            ডিমের পাইকারি দর
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="mr-red-egg"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                লাল ডিম <span className="text-red-600">*</span>
              </label>
              <input
                id="mr-red-egg"
                type="text"
                required
                value={redEggPrice}
                onChange={(e) => setRedEggPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mr-white-egg"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                সাদা ডিম <span className="text-red-600">*</span>
              </label>
              <input
                id="mr-white-egg"
                type="text"
                required
                value={whiteEggPrice}
                onChange={(e) => setWhiteEggPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mr-egg-unit"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                একক (Unit)
              </label>
              <select
                id="mr-egg-unit"
                value={eggUnit}
                onChange={(e) => setEggUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                <option value="টাকা / পিস">টাকা / পিস</option>
                <option value="টাকা / হালি">টাকা / হালি</option>
                <option value="টাকা / ১০০ পিস">টাকা / ১০০ পিস</option>
                <option value="টাকা / ডজন">টাকা / ডজন</option>
              </select>
            </div>
          </div>
        </fieldset>

        {/* Poultry Prices */}
        <fieldset className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <legend className="px-2 text-xs font-bold text-emerald-900">
            মুরগির পাইকারি দর
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label
                htmlFor="mr-broiler"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                ব্রয়লার <span className="text-red-600">*</span>
              </label>
              <input
                id="mr-broiler"
                type="text"
                required
                value={broilerPrice}
                onChange={(e) => setBroilerPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mr-sonali"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                সোনালী <span className="text-red-600">*</span>
              </label>
              <input
                id="mr-sonali"
                type="text"
                required
                value={sonaliPrice}
                onChange={(e) => setSonaliPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mr-cock"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                কক / ককরেল <span className="text-red-600">*</span>
              </label>
              <input
                id="mr-cock"
                type="text"
                required
                value={cockPrice}
                onChange={(e) => setCockPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mr-chicken-unit"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                একক
              </label>
              <input
                id="mr-chicken-unit"
                type="text"
                value={chickenUnit}
                onChange={(e) => setChickenUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="mr-note"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            বাজার পরিস্থিতি নোট (ঐচ্ছিক)
          </label>
          <textarea
            id="mr-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="যেমন: সরবরাহ স্বাভাবিক থাকায় দাম স্থিতিশীল রয়েছে।"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "হালনাগাদ হচ্ছে..." : "আজকের বাজারদর প্রকাশ করুন"}</span>
        </button>
      </form>

      {/* Rate History */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
        <h2 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-900">
          সাম্প্রতিক বাজারদর ইতিহাস
        </h2>
        <div className="divide-y divide-slate-100">
          {history.map((item) => (
            <div key={item.id} className="py-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{item.dateLabelBn}</span>
                {item.isActive && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    বর্তমানে সক্রিয়
                  </span>
                )}
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-slate-700 tabular-nums-bn">
                <div>লাল ডিম: ৳{item.redEggPrice}</div>
                <div>সাদা ডিম: ৳{item.whiteEggPrice}</div>
                <div>ব্রয়লার: ৳{item.broilerPrice}</div>
                <div>সোনালী: ৳{item.sonaliPrice}</div>
                <div>কক: ৳{item.cockPrice}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
