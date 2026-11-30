"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Trash2,
  X,
} from "lucide-react";
import { formatBengaliDate } from "@/lib/bengali";

export interface MarketRateRow {
  id: string;
  rateDate: string;
  dateLabelBn: string;
  redEggPrice: string;
  redEggRetailPrice: string;
  whiteEggPrice: string;
  whiteEggRetailPrice: string;
  eggUnit: string;
  broilerPrice: string;
  broilerRetailPrice: string;
  sonaliPrice: string;
  sonaliRetailPrice: string;
  cockPrice: string;
  cockRetailPrice: string;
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingIsActive, setEditingIsActive] = useState<boolean>(false);

  const [dateLabelBn, setDateLabelBn] = useState(
    formatBengaliDate(new Date())
  );
  const [redEggPrice, setRedEggPrice] = useState(activeRate?.redEggPrice ?? "১১.৫০");
  const [redEggRetailPrice, setRedEggRetailPrice] = useState(
    activeRate?.redEggRetailPrice ?? "১২.৫০"
  );
  const [whiteEggPrice, setWhiteEggPrice] = useState(activeRate?.whiteEggPrice ?? "১১.০০");
  const [whiteEggRetailPrice, setWhiteEggRetailPrice] = useState(
    activeRate?.whiteEggRetailPrice ?? "১২.০০"
  );
  const [eggUnit, setEggUnit] = useState(activeRate?.eggUnit ?? "টাকা / পিস");
  const [broilerPrice, setBroilerPrice] = useState(activeRate?.broilerPrice ?? "১৭৫ - ১৮০");
  const [broilerRetailPrice, setBroilerRetailPrice] = useState(
    activeRate?.broilerRetailPrice ?? "১৯৫ - ২০০"
  );
  const [sonaliPrice, setSonaliPrice] = useState(activeRate?.sonaliPrice ?? "২৯৫ - ৩১০");
  const [sonaliRetailPrice, setSonaliRetailPrice] = useState(
    activeRate?.sonaliRetailPrice ?? "৩২০ - ৩৩৫"
  );
  const [cockPrice, setCockPrice] = useState(activeRate?.cockPrice ?? "২৬০ - ২৭৫");
  const [cockRetailPrice, setCockRetailPrice] = useState(
    activeRate?.cockRetailPrice ?? "২৮৫ - ৩০০"
  );
  const [chickenUnit, setChickenUnit] = useState(activeRate?.chickenUnit ?? "টাকা / কেজি");
  const [marketLocation, setMarketLocation] = useState(
    activeRate?.marketLocation ?? "তেজগাঁও, কাপ্তানবাজার ও সারাদেশের গড়"
  );
  const [note, setNote] = useState(activeRate?.note ?? "");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function startEdit(item: MarketRateRow) {
    setEditingId(item.id);
    setEditingIsActive(item.isActive);
    setDateLabelBn(item.dateLabelBn);
    setRedEggPrice(item.redEggPrice);
    setRedEggRetailPrice(item.redEggRetailPrice);
    setWhiteEggPrice(item.whiteEggPrice);
    setWhiteEggRetailPrice(item.whiteEggRetailPrice);
    setEggUnit(item.eggUnit);
    setBroilerPrice(item.broilerPrice);
    setBroilerRetailPrice(item.broilerRetailPrice);
    setSonaliPrice(item.sonaliPrice);
    setSonaliRetailPrice(item.sonaliRetailPrice);
    setCockPrice(item.cockPrice);
    setCockRetailPrice(item.cockRetailPrice);
    setChickenUnit(item.chickenUnit);
    setMarketLocation(item.marketLocation);
    setNote(item.note ?? "");
    setSuccessMsg(null);
    setErrorMsg(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingIsActive(false);
    setDateLabelBn(formatBengaliDate(new Date()));
    setRedEggPrice(activeRate?.redEggPrice ?? "১১.৫০");
    setRedEggRetailPrice(activeRate?.redEggRetailPrice ?? "১২.৫০");
    setWhiteEggPrice(activeRate?.whiteEggPrice ?? "১১.০০");
    setWhiteEggRetailPrice(activeRate?.whiteEggRetailPrice ?? "১২.০০");
    setEggUnit(activeRate?.eggUnit ?? "টাকা / পিস");
    setBroilerPrice(activeRate?.broilerPrice ?? "১৭৫ - ১৮০");
    setBroilerRetailPrice(activeRate?.broilerRetailPrice ?? "১৯৫ - ২০০");
    setSonaliPrice(activeRate?.sonaliPrice ?? "২৯৫ - ৩১০");
    setSonaliRetailPrice(activeRate?.sonaliRetailPrice ?? "৩২০ - ৩৩৫");
    setCockPrice(activeRate?.cockPrice ?? "২৬০ - ২৭৫");
    setCockRetailPrice(activeRate?.cockRetailPrice ?? "২৮৫ - ৩০০");
    setChickenUnit(activeRate?.chickenUnit ?? "টাকা / কেজি");
    setMarketLocation(
      activeRate?.marketLocation ?? "তেজগাঁও, কাপ্তানবাজার ও সারাদেশের গড়"
    );
    setNote(activeRate?.note ?? "");
    setErrorMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const endpoint = editingId
        ? `/api/market-rates/${editingId}`
        : "/api/market-rates";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateLabelBn,
          redEggPrice,
          redEggRetailPrice,
          whiteEggPrice,
          whiteEggRetailPrice,
          eggUnit,
          broilerPrice,
          broilerRetailPrice,
          sonaliPrice,
          sonaliRetailPrice,
          cockPrice,
          cockRetailPrice,
          chickenUnit,
          marketLocation,
          note,
          ...(editingId ? { isActive: editingIsActive } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "সংরক্ষণ করা যায়নি");

      if (editingId) {
        setEditingId(null);
        setSuccessMsg("বাজারদর সফলভাবে সংশোধন করা হয়েছে!");
      } else {
        setSuccessMsg("আজকের বাজারদর সফলভাবে হালনাগাদ করা হয়েছে!");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ত্রুটি হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/market-rates/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "মুছে ফেলা যায়নি।");
      if (editingId === id) {
        cancelEdit();
      }
      setConfirmDeleteId(null);
      setSuccessMsg("বাজারদরের এন্ট্রিটি মুছে ফেলা হয়েছে।");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setDeletingId(null);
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
              {editingId
                ? "সংরক্ষিত বাজারদর সংশোধন করুন"
                : "আজকের পাইকারি ও খুচরা বাজারদর আপডেট করুন"}
            </h2>
            <p className="text-xs text-slate-500">
              সংরক্ষণের সাথে সাথেই পোর্টালের টিকার ও ফটোকার্ড স্টুডিওতে আপডেট হবে।
            </p>
          </div>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>বাতিল</span>
              </button>
            )}
            <Link
              href="/admin/photocard?template=market-rate"
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-800 hover:bg-orange-100"
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>বাজারদর ফটোকার্ড বানান</span>
            </Link>
          </div>
        </div>

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>{successMsg}</span>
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
            ডিমের পাইকারি ও খুচরা দর
          </legend>
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-orange-200/80 bg-white/80 p-3">
                <div className="mb-2 text-xs font-bold text-orange-800">লাল ডিম</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="mr-red-egg"
                      className="mb-1 block text-[11px] font-bold text-slate-700"
                    >
                      পাইকারি <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-red-egg"
                      type="text"
                      required
                      value={redEggPrice}
                      onChange={(e) => setRedEggPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mr-red-egg-retail"
                      className="mb-1 block text-[11px] font-bold text-emerald-800"
                    >
                      খুচরা <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-red-egg-retail"
                      type="text"
                      required
                      value={redEggRetailPrice}
                      onChange={(e) => setRedEggRetailPrice(e.target.value)}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white/80 p-3">
                <div className="mb-2 text-xs font-bold text-slate-800">সাদা ডিম</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="mr-white-egg"
                      className="mb-1 block text-[11px] font-bold text-slate-700"
                    >
                      পাইকারি <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-white-egg"
                      type="text"
                      required
                      value={whiteEggPrice}
                      onChange={(e) => setWhiteEggPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mr-white-egg-retail"
                      className="mb-1 block text-[11px] font-bold text-emerald-800"
                    >
                      খুচরা <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-white-egg-retail"
                      type="text"
                      required
                      value={whiteEggRetailPrice}
                      onChange={(e) => setWhiteEggRetailPrice(e.target.value)}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="mr-egg-unit"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                ডিমের একক (Unit)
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
            মুরগির পাইকারি ও খুচরা দর
          </legend>
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200/80 bg-white/80 p-3">
                <div className="mb-2 text-xs font-bold text-slate-800">ব্রয়লার</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="mr-broiler"
                      className="mb-1 block text-[11px] font-bold text-slate-700"
                    >
                      পাইকারি <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-broiler"
                      type="text"
                      required
                      value={broilerPrice}
                      onChange={(e) => setBroilerPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mr-broiler-retail"
                      className="mb-1 block text-[11px] font-bold text-emerald-800"
                    >
                      খুচরা <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-broiler-retail"
                      type="text"
                      required
                      value={broilerRetailPrice}
                      onChange={(e) => setBroilerRetailPrice(e.target.value)}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-white/80 p-3">
                <div className="mb-2 text-xs font-bold text-slate-800">সোনালী</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="mr-sonali"
                      className="mb-1 block text-[11px] font-bold text-slate-700"
                    >
                      পাইকারি <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-sonali"
                      type="text"
                      required
                      value={sonaliPrice}
                      onChange={(e) => setSonaliPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mr-sonali-retail"
                      className="mb-1 block text-[11px] font-bold text-emerald-800"
                    >
                      খুচরা <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-sonali-retail"
                      type="text"
                      required
                      value={sonaliRetailPrice}
                      onChange={(e) => setSonaliRetailPrice(e.target.value)}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-white/80 p-3">
                <div className="mb-2 text-xs font-bold text-slate-800">কক / ককরেল</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="mr-cock"
                      className="mb-1 block text-[11px] font-bold text-slate-700"
                    >
                      পাইকারি <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-cock"
                      type="text"
                      required
                      value={cockPrice}
                      onChange={(e) => setCockPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mr-cock-retail"
                      className="mb-1 block text-[11px] font-bold text-emerald-800"
                    >
                      খুচরা <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="mr-cock-retail"
                      type="text"
                      required
                      value={cockRetailPrice}
                      onChange={(e) => setCockRetailPrice(e.target.value)}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-2 py-2 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="mr-chicken-unit"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                মুরগির একক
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

        {editingId && (
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
            <label
              htmlFor="mr-active-toggle"
              className="text-xs font-bold text-slate-800"
            >
              পোর্টালে সক্রিয় বাজারদর হিসেবে দেখান
            </label>
            <input
              id="mr-active-toggle"
              type="checkbox"
              checked={editingIsActive}
              onChange={(e) => setEditingIsActive(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>
            {saving
              ? "হালনাগাদ হচ্ছে..."
              : editingId
                ? "পরিবর্তন সংরক্ষণ করুন"
                : "আজকের বাজারদর প্রকাশ করুন"}
          </span>
        </button>
      </form>

      {/* Rate History */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
        <h2 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-900">
          সাম্প্রতিক বাজারদর ইতিহাস
        </h2>
        <div className="divide-y divide-slate-100">
          {history.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              এখনো কোনো বাজারদরের ইতিহাস নেই।
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`py-3 text-xs ${
                  editingId === item.id ? "rounded-xl bg-orange-50/70 px-2.5" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {item.dateLabelBn}
                    </span>
                    {item.isActive && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        বর্তমানে সক্রিয়
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      <span>সম্পাদনা</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {deletingId === item.id ? "মুছছে..." : "নিশ্চিত"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label="বাজারদর মুছুন"
                        className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 grid grid-cols-1 gap-1 text-slate-700 tabular-nums-bn sm:grid-cols-2">
                  <div>লাল ডিম: ৳{item.redEggPrice} (খুচরা ৳{item.redEggRetailPrice})</div>
                  <div>সাদা ডিম: ৳{item.whiteEggPrice} (খুচরা ৳{item.whiteEggRetailPrice})</div>
                  <div>ব্রয়লার: ৳{item.broilerPrice} (খুচরা ৳{item.broilerRetailPrice})</div>
                  <div>সোনালী: ৳{item.sonaliPrice} (খুচরা ৳{item.sonaliRetailPrice})</div>
                  <div>কক: ৳{item.cockPrice} (খুচরা ৳{item.cockRetailPrice})</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
