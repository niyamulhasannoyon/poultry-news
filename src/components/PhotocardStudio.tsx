"use client";

import React, { useEffect, useRef, useState } from "react";
import { domToPng } from "modern-screenshot";
import {
  Download,
  Upload,
  RefreshCw,
  RotateCcw,
  Square,
  RectangleVertical,
  Newspaper,
  TrendingUp,
  Save,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Move,
  X,
} from "lucide-react";
import {
  PhotocardCanvas,
  type PhotocardAspect,
  type PhotocardBrandData,
  type PhotocardMarketData,
  type PhotocardNewsData,
  type PhotocardTemplate,
} from "@/components/PhotocardCanvas";
import { formatBengaliDate, splitHeadlineForPhotocard } from "@/lib/bengali";
import { SOURCE_PRESETS } from "@/lib/categories";
import { normalizeExternalImageUrl } from "@/lib/image-url";

export interface StudioArticleOption {
  id: string;
  title: string;
  photocardLine1: string | null;
  photocardLine2: string | null;
  photocardSubtitle: string | null;
  sourceName: string;
  featuredImage: string;
  publishedAt: string | null;
  createdAt: string;
}

interface PhotocardStudioProps {
  articles: StudioArticleOption[];
  initialArticleId?: string;
  initialTemplate?: PhotocardTemplate;
  latestMarketRate: PhotocardMarketData;
  initialBrand: PhotocardBrandData & { defaultPillText: string };
}

function buildNewsFromArticle(
  article: StudioArticleOption,
  defaultPillText: string
): PhotocardNewsData {
  const split = splitHeadlineForPhotocard(article.title);
  const dateSource = article.publishedAt || article.createdAt;
  return {
    sourceName: article.sourceName || "আখি পোল্ট্রি ডেস্ক",
    dateLabelBn: formatBengaliDate(dateSource),
    imageUrl: article.featuredImage || "",
    panX: 0,
    panY: 0,
    zoom: 1,
    showPill: true,
    pillText: defaultPillText || "বিস্তারিত কমেন্টে",
    headlineLine1: article.photocardLine1 || split.line1,
    headlineLine2: article.photocardLine2 || split.line2,
    subtitle: article.photocardSubtitle || "",
    line1Size: 48,
    line2Size: 48,
  };
}

export function PhotocardStudio({
  articles,
  initialArticleId,
  initialTemplate = "news",
  latestMarketRate,
  initialBrand,
}: PhotocardStudioProps) {
  const matchedInitial =
    articles.find((a) => a.id === initialArticleId) ?? articles[0];

  const [template, setTemplate] = useState<PhotocardTemplate>(initialTemplate);
  const [aspect, setAspect] = useState<PhotocardAspect>("1080x1080");
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    matchedInitial?.id ?? ""
  );

  const [news, setNews] = useState<PhotocardNewsData>(() =>
    matchedInitial
      ? buildNewsFromArticle(matchedInitial, initialBrand.defaultPillText)
      : {
          sourceName: "আখি পোল্ট্রি ডেস্ক",
          dateLabelBn: formatBengaliDate(new Date()),
          imageUrl: "",
          panX: 0,
          panY: 0,
          zoom: 1,
          showPill: true,
          pillText: initialBrand.defaultPillText || "বিস্তারিত কমেন্টে",
          headlineLine1: "",
          headlineLine2: "",
          subtitle: "",
          line1Size: 48,
          line2Size: 48,
        }
  );

  const [market, setMarket] = useState<PhotocardMarketData>(latestMarketRate);
  const [brand, setBrand] = useState<PhotocardBrandData>({
    brandName: initialBrand.brandName,
    badge1Text: initialBrand.badge1Text,
    badge2Text: initialBrand.badge2Text,
    badge3Text: initialBrand.badge3Text,
  });

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"success" | "error">("success");

  function showStatus(message: string, tone: "success" | "error" = "success") {
    setStatusTone(tone);
    setStatusMessage(message);
  }

  const cardRef = useRef<HTMLDivElement | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.5);

  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;

    const updateScale = () => {
      const availWidth = el.clientWidth;
      if (availWidth > 0) {
        setPreviewScale(Math.min(1, availWidth / 1080));
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function handleSelectArticle(articleId: string) {
    setSelectedArticleId(articleId);
    const found = articles.find((a) => a.id === articleId);
    if (found) {
      setNews(buildNewsFromArticle(found, initialBrand.defaultPillText));
      setTemplate("news");
      setStatusMessage("সংবাদের তথ্য ফটোকার্ডে লোড করা হয়েছে।");
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    setStatusMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "আপলোড ব্যর্থ হয়েছে");
      }
      setNews((prev) => ({
        ...prev,
        imageUrl: data.url,
        panX: 0,
        panY: 0,
        zoom: 1,
      }));
      setImageLoadError(false);
      showStatus("ছবি আপলোড সম্পন্ন হয়েছে।", "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "ছবি আপলোড করা যায়নি।";
      setUploadError(message);
      showStatus(message, "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSyncLatestMarketRate() {
    try {
      const res = await fetch("/api/market-rates");
      const data = await res.json();
      if (data?.rate) {
        setMarket((prev) => ({
          priceMode: prev.priceMode,
          dateLabelBn: data.rate.dateLabelBn,
          marketLocation: data.rate.marketLocation,
          redEggPrice: data.rate.redEggPrice,
          redEggRetailPrice: data.rate.redEggRetailPrice || data.rate.redEggPrice,
          whiteEggPrice: data.rate.whiteEggPrice,
          whiteEggRetailPrice:
            data.rate.whiteEggRetailPrice || data.rate.whiteEggPrice,
          eggUnit: data.rate.eggUnit,
          broilerPrice: data.rate.broilerPrice,
          broilerRetailPrice:
            data.rate.broilerRetailPrice || data.rate.broilerPrice,
          sonaliPrice: data.rate.sonaliPrice,
          sonaliRetailPrice:
            data.rate.sonaliRetailPrice || data.rate.sonaliPrice,
          cockPrice: data.rate.cockPrice,
          cockRetailPrice: data.rate.cockRetailPrice || data.rate.cockPrice,
          chickenUnit: data.rate.chickenUnit,
          note: data.rate.note || "",
        }));
        showStatus("সর্বশেষ বাজারদর সিঙ্ক করা হয়েছে।", "success");
      } else {
        showStatus("এখনো কোনো সক্রিয় বাজারদর প্রকাশিত হয়নি।", "error");
      }
    } catch {
      showStatus("বাজারদর সিঙ্ক করতে সমস্যা হয়েছে।", "error");
    }
  }

  async function handleSaveBrandDefaults() {
    setSavingSettings(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...brand,
          defaultPillText: news.pillText,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      showStatus("ফুটার ব্যাজ ও ব্র্যান্ড সেটিংস সেভ করা হয়েছে।", "success");
    } catch {
      showStatus("সেটিংস সেভ করা যায়নি।", "error");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleDownloadPng() {
    const node = cardRef.current;
    if (!node) return;
    setExporting(true);
    setStatusMessage(null);

    try {
      await document.fonts.ready;
      const imgs = Array.from(node.querySelectorAll("img"));
      await Promise.all(
        imgs.map(async (img) => {
          if (img.complete) {
            try {
              await img.decode();
            } catch {
              // ignore decode rejections if already painted
            }
          }
        })
      );

      const cardHeight = aspect === "1080x1350" ? 1350 : 1080;
      const dataUrl = await domToPng(node, {
        width: 1080,
        height: cardHeight,
        scale: 2,
        quality: 1,
        backgroundColor: "#000000",
        fetch: {
          requestInit: {
            mode: "cors",
            credentials: "same-origin",
          },
        },
      });

      const link = document.createElement("a");
      const timestamp = new Date().toISOString().slice(0, 10);
      const prefix = template === "market-rate" ? "akhi-market-rate" : "akhi-photocard";
      link.download = `${prefix}-${aspect}-${timestamp}.png`;
      link.href = dataUrl;
      link.click();

      showStatus("হাই-রেজোলিউশন (2x) PNG ফটোকার্ড ডাউনলোড সম্পন্ন হয়েছে!", "success");
    } catch (err) {
      console.error("PNG export error:", err);
      showStatus(
        "PNG এক্সপোর্ট করতে সমস্যা হয়েছে। অনুগ্রহ করে লোকাল আপলোডকৃত ছবি ব্যবহার করুন।",
        "error"
      );
    } finally {
      setExporting(false);
    }
  }

  const cardHeight = aspect === "1080x1350" ? 1350 : 1080;
  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";
  const marketInputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";
  const marketRetailInputClass =
    "w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 dark:border-emerald-700/70 dark:bg-slate-800 dark:text-slate-100";

  return (
    <div className="space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTemplate("news")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              template === "news"
                ? "bg-slate-900 text-white dark:bg-orange-600"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Newspaper className="h-4 w-4" aria-hidden="true" />
            <span>সংবাদ ফটোকার্ড</span>
          </button>

          <button
            type="button"
            onClick={() => setTemplate("market-rate")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              template === "market-rate"
                ? "bg-emerald-800 text-white dark:bg-emerald-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            <span>আজকের বাজারদর কার্ড</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setAspect("1080x1080")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                aspect === "1080x1080"
                  ? "bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-300"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>১০৮০×১০৮০ (১:১)</span>
            </button>
            <button
              type="button"
              onClick={() => setAspect("1080x1350")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                aspect === "1080x1350"
                  ? "bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-300"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>১০৮০×১৩৫০ (৪:৫)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {exporting ? "তৈরি হচ্ছে..." : "Download High-Res PNG (2x)"}
            </span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role={statusTone === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            statusTone === "error"
              ? "border-red-200 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
          }`}
        >
          {statusTone === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Split Workspace: Controls Left + Live Canvas Preview Right */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-5 lg:col-span-5">
          {template === "news" ? (
            <>
              {/* Article Auto-populate Selector */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <label
                  htmlFor="article-picker"
                  className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200"
                >
                  প্রকাশিত সংবাদ থেকে অটো-লোড করুন
                </label>
                <select
                  id="article-picker"
                  value={selectedArticleId}
                  onChange={(e) => handleSelectArticle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">-- কাস্টম ফটোকার্ড তৈরি করুন --</option>
                  {articles.map((art) => (
                    <option key={art.id} value={art.id}>
                      [{art.sourceName}] {art.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Header & Headline Controls */}
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                  <Sliders className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  <span>হেডার ও শিরোনাম কন্ট্রোল</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pc-source"
                      className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      সোর্সের নাম
                    </label>
                    <input
                      id="pc-source"
                      type="text"
                      value={news.sourceName}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, sourceName: e.target.value }))
                      }
                      list="source-presets"
                      className={inputClass}
                    />
                    <datalist id="source-presets">
                      {SOURCE_PRESETS.map((src) => (
                        <option key={src} value={src} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label
                      htmlFor="pc-date"
                      className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      তারিখ (বাংলা)
                    </label>
                    <input
                      id="pc-date"
                      type="text"
                      value={news.dateLabelBn}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, dateLabelBn: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="pc-line1"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      লাইন ১ (সাদা বোল্ড টেক্সট)
                    </label>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {news.line1Size}px
                    </span>
                  </div>
                  <input
                    id="pc-line1"
                    type="text"
                    placeholder="সংবাদের শিরোনামের প্রথম অংশ লিখুন..."
                    value={news.headlineLine1}
                    onChange={(e) =>
                      setNews((p) => ({ ...p, headlineLine1: e.target.value }))
                    }
                    className={`${inputClass} font-semibold`}
                  />
                  <input
                    type="range"
                    aria-label="লাইন ১ ফন্ট সাইজ"
                    min={32}
                    max={64}
                    value={news.line1Size}
                    onChange={(e) =>
                      setNews((p) => ({
                        ...p,
                        line1Size: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full accent-orange-600"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="pc-line2"
                      className="text-xs font-bold text-orange-700 dark:text-orange-400"
                    >
                      লাইন ২ (কমলা হাইলাইট টেক্সট)
                    </label>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {news.line2Size}px
                    </span>
                  </div>
                  <input
                    id="pc-line2"
                    type="text"
                    placeholder="শিরোনামের মূল বা হাইলাইট অংশ লিখুন..."
                    value={news.headlineLine2}
                    onChange={(e) =>
                      setNews((p) => ({ ...p, headlineLine2: e.target.value }))
                    }
                    className={`${inputClass} font-semibold`}
                  />
                  <input
                    type="range"
                    aria-label="লাইন ২ ফন্ট সাইজ"
                    min={32}
                    max={66}
                    value={news.line2Size}
                    onChange={(e) =>
                      setNews((p) => ({
                        ...p,
                        line2Size: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full accent-orange-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pc-subtitle"
                    className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    লাইন ৩ (ঐচ্ছিক উপ-শিরোনাম / বক্তা)
                  </label>
                  <input
                    id="pc-subtitle"
                    type="text"
                    placeholder="যেমন: — মৎস্য ও প্রাণিসম্পদ উপদেষ্টা"
                    value={news.subtitle}
                    onChange={(e) =>
                      setNews((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                {/* Floating Pill Toggle & Input */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="pc-show-pill"
                      className="text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      ফ্লোটিং লাল পিল ব্যাজ দেখান
                    </label>
                    <input
                      id="pc-show-pill"
                      type="checkbox"
                      checked={news.showPill}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, showPill: e.target.checked }))
                      }
                      className="h-4 w-4 accent-red-600"
                    />
                  </div>
                  {news.showPill && (
                    <input
                      type="text"
                      aria-label="পিল ব্যাজ টেক্সট"
                      value={news.pillText}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, pillText: e.target.value }))
                      }
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  )}
                </div>
              </div>

              {/* Photo Framing Controls */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <Move className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                    ছবি ও ফ্রেমিং (প্যান / জুম)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNews((p) => ({ ...p, panX: 0, panY: 0, zoom: 1 }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-orange-700 dark:text-slate-300 dark:hover:text-orange-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>রিসেট</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-800 hover:bg-orange-100 dark:border-orange-700/60 dark:bg-orange-950/60 dark:text-orange-300 dark:hover:bg-orange-900/60">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploading ? "আপলোড হচ্ছে..." : "ছবি আপলোড করুন"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    inputMode="url"
                    spellCheck={false}
                    autoCapitalize="none"
                    aria-label="অথবা ছবির URL দিন"
                    placeholder="ছবির বা Pexels পেজের URL পেস্ট করুন"
                    value={news.imageUrl}
                    onChange={(e) => {
                      setImageLoadError(false);
                      setNews((p) => ({ ...p, imageUrl: e.target.value }));
                    }}
                    onBlur={(e) => {
                      const normalized = normalizeExternalImageUrl(e.target.value);
                      if (normalized && normalized !== e.target.value) {
                        setNews((p) => ({ ...p, imageUrl: normalized }));
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                {uploadError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                  >
                    {uploadError}
                  </p>
                )}

                {imageLoadError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                  >
                    লিংকটি থেকে ছবি লোড করা যায়নি। সরাসরি ছবির লিংক (.jpg/.png/.webp), Pexels ফটো লিংক দিন অথবা “ছবি আপলোড করুন” ব্যবহার করুন।
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2.5 pt-1">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span>ডান-বাম পজিশন (Pan X)</span>
                      <span>{news.panX.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={news.panX}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, panX: Number(e.target.value) }))
                      }
                      className="w-full accent-orange-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span>উপর-নিচ পজিশন (Pan Y)</span>
                      <span>{news.panY.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={news.panY}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, panY: Number(e.target.value) }))
                      }
                      className="w-full accent-orange-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span>জুম (Zoom)</span>
                      <span>{news.zoom.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.05}
                      value={news.zoom}
                      onChange={(e) =>
                        setNews((p) => ({ ...p, zoom: Number(e.target.value) }))
                      }
                      className="w-full accent-orange-600"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Market Rate Card Controls */
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  আজকের বাজারদর কার্ড ডাটা
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setMarket((p) => ({
                        ...p,
                        redEggPrice: "",
                        redEggRetailPrice: "",
                        whiteEggPrice: "",
                        whiteEggRetailPrice: "",
                        broilerPrice: "",
                        broilerRetailPrice: "",
                        sonaliPrice: "",
                        sonaliRetailPrice: "",
                        cockPrice: "",
                        cockRetailPrice: "",
                        note: "",
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>সব খালি করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncLatestMarketRate}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>সর্বশেষ দর সিঙ্ক</span>
                  </button>
                </div>
              </div>

              <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300">
                যেকোনো পণ্য বা দর খালি রাখলে সেটি ফটোকার্ডে আসবে না এবং ডিজাইন স্বয়ংক্রিয়ভাবে মানিয়ে নেবে।
              </p>

              <div>
                <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  কার্ডে কোন দর দেখাবেন?
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {(
                    [
                      { id: "both", label: "পাইকারি ও খুচরা" },
                      { id: "wholesale", label: "শুধু পাইকারি" },
                      { id: "retail", label: "শুধু খুচরা" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        setMarket((p) => ({ ...p, priceMode: mode.id }))
                      }
                      className={`rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                        market.priceMode === mode.id
                          ? "bg-white text-emerald-900 shadow-xs dark:bg-slate-900 dark:text-emerald-300"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    তারিখ
                  </label>
                  <input
                    type="text"
                    value={market.dateLabelBn}
                    onChange={(e) =>
                      setMarket((p) => ({ ...p, dateLabelBn: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    বাজার / অঞ্চল
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: ঢাকা ও স্থানীয় বাজার"
                    value={market.marketLocation}
                    onChange={(e) =>
                      setMarket((p) => ({ ...p, marketLocation: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-orange-200/80 bg-orange-50/40 p-2.5 dark:border-orange-800/60 dark:bg-orange-950/25">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-800 dark:text-orange-300">
                      লাল ডিম
                    </span>
                    {(market.redEggPrice.trim() || market.redEggRetailPrice.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setMarket((p) => ({
                            ...p,
                            redEggPrice: "",
                            redEggRetailPrice: "",
                          }))
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        পাইকারি
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.redEggPrice}
                        onChange={(e) =>
                          setMarket((p) => ({ ...p, redEggPrice: e.target.value }))
                        }
                        className={marketInputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                        খুচরা
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.redEggRetailPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            redEggRetailPrice: e.target.value,
                          }))
                        }
                        className={marketRetailInputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-700 dark:bg-slate-800/50">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      সাদা ডিম
                    </span>
                    {(market.whiteEggPrice.trim() || market.whiteEggRetailPrice.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setMarket((p) => ({
                            ...p,
                            whiteEggPrice: "",
                            whiteEggRetailPrice: "",
                          }))
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        পাইকারি
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.whiteEggPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            whiteEggPrice: e.target.value,
                          }))
                        }
                        className={marketInputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                        খুচরা
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.whiteEggRetailPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            whiteEggRetailPrice: e.target.value,
                          }))
                        }
                        className={marketRetailInputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/25">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      ব্রয়লার
                    </span>
                    {(market.broilerPrice.trim() || market.broilerRetailPrice.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setMarket((p) => ({
                            ...p,
                            broilerPrice: "",
                            broilerRetailPrice: "",
                          }))
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        পাইকারি
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.broilerPrice}
                        onChange={(e) =>
                          setMarket((p) => ({ ...p, broilerPrice: e.target.value }))
                        }
                        className={marketInputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                        খুচরা
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.broilerRetailPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            broilerRetailPrice: e.target.value,
                          }))
                        }
                        className={marketRetailInputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/25">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      সোনালী
                    </span>
                    {(market.sonaliPrice.trim() || market.sonaliRetailPrice.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setMarket((p) => ({
                            ...p,
                            sonaliPrice: "",
                            sonaliRetailPrice: "",
                          }))
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        পাইকারি
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.sonaliPrice}
                        onChange={(e) =>
                          setMarket((p) => ({ ...p, sonaliPrice: e.target.value }))
                        }
                        className={marketInputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                        খুচরা
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.sonaliRetailPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            sonaliRetailPrice: e.target.value,
                          }))
                        }
                        className={marketRetailInputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/25">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      কক / ককরেল
                    </span>
                    {(market.cockPrice.trim() || market.cockRetailPrice.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setMarket((p) => ({
                            ...p,
                            cockPrice: "",
                            cockRetailPrice: "",
                          }))
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        পাইকারি
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.cockPrice}
                        onChange={(e) =>
                          setMarket((p) => ({ ...p, cockPrice: e.target.value }))
                        }
                        className={marketInputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                        খুচরা
                      </label>
                      <input
                        type="text"
                        placeholder="খালি রাখতে পারেন"
                        value={market.cockRetailPrice}
                        onChange={(e) =>
                          setMarket((p) => ({
                            ...p,
                            cockRetailPrice: e.target.value,
                          }))
                        }
                        className={marketRetailInputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  বিশেষ নোট
                </label>
                <textarea
                  rows={2}
                  value={market.note}
                  onChange={(e) =>
                    setMarket((p) => ({ ...p, note: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* Branded Footer Trust Badges Editor */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ফুটার ব্র্যান্ডিং ও ট্রাস্ট ব্যাজ
              </span>
              <button
                type="button"
                onClick={handleSaveBrandDefaults}
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingSettings ? "সেভ হচ্ছে..." : "ডিফল্ট সেভ"}</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                ফার্মের নাম
              </label>
              <input
                type="text"
                value={brand.brandName}
                onChange={(e) =>
                  setBrand((p) => ({ ...p, brandName: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  ব্যাজ ১
                </label>
                <input
                  type="text"
                  value={brand.badge1Text}
                  onChange={(e) =>
                    setBrand((p) => ({ ...p, badge1Text: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  ব্যাজ ২
                </label>
                <input
                  type="text"
                  value={brand.badge2Text}
                  onChange={(e) =>
                    setBrand((p) => ({ ...p, badge2Text: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  ব্যাজ ৩
                </label>
                <input
                  type="text"
                  value={brand.badge3Text}
                  onChange={(e) =>
                    setBrand((p) => ({ ...p, badge3Text: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Photocard Preview Column */}
        <div className="lg:col-span-7">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-slate-900/5 p-4 dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                লাইভ প্রিভিউ ({aspect === "1080x1350" ? "১০৮০ × ১৩৫০ পোর্ট্রেট" : "১০৮০ × ১০৮০ স্কয়ার"})
              </span>
              {template === "news" && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  টিপস: ছবির উপর ড্র্যাগ করে পজিশন ঠিক করুন
                </span>
              )}
            </div>

            <div
              ref={previewWrapRef}
              className="mx-auto w-full max-w-[580px] overflow-hidden rounded-xl shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/10"
              style={{
                height: `${Math.round(cardHeight * previewScale)}px`,
              }}
            >
              <div
                style={{
                  width: "1080px",
                  height: `${cardHeight}px`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: "top left",
                }}
              >
                <PhotocardCanvas
                  cardRef={cardRef}
                  template={template}
                  aspect={aspect}
                  news={news}
                  market={market}
                  brand={brand}
                  onImageLoad={() => setImageLoadError(false)}
                  onImageError={() => setImageLoadError(true)}
                  onPointerPan={(dx, dy) =>
                    setNews((p) => ({
                      ...p,
                      panX: Math.max(-40, Math.min(40, p.panX + dx)),
                      panY: Math.max(-40, Math.min(40, p.panY + dy)),
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
