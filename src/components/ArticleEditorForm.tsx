"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ArticleCategory } from "@prisma/client";
import {
  Save,
  Upload,
  ArrowLeft,
  Calendar,
  ExternalLink,
  AlertCircle,
  Eye,
  Loader2,
  ImageIcon,
  X,
  Link2,
} from "lucide-react";
import { CATEGORIES, CATEGORY_BY_KEY, SOURCE_PRESETS } from "@/lib/categories";
import {
  formatBengaliDate,
  generateSlug,
} from "@/lib/bengali";
import { getArticleHref } from "@/lib/site";
import { normalizeExternalImageUrl } from "@/lib/image-url";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  FacebookHelperDialog,
  type FacebookHelperArticle,
} from "@/components/FacebookHelperDialog";

export interface EditableArticle {
  id: string;
  title: string;
  photocardLine1: string | null;
  photocardLine2: string | null;
  photocardSubtitle: string | null;
  slug: string;
  newsNumber?: number | null;
  excerpt: string;
  content: string;
  category: ArticleCategory;
  sourceName: string;
  sourceUrl: string | null;
  featuredImage: string;
  imageCaption: string | null;
  published: boolean;
  featured: boolean;
  publishedAt: string | null;
}

interface ArticleEditorFormProps {
  mode: "create" | "edit";
  initialArticle?: EditableArticle;
  siteUrl: string;
}

function formatDhakaDateInput(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const map = new Map(parts.map((p) => [p.type, p.value]));
  return `${map.get("year")}-${map.get("month")}-${map.get("day")}`;
}

function toDateInputValue(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return formatDhakaDateInput(new Date());
  return formatDhakaDateInput(d);
}

export function ArticleEditorForm({
  mode,
  initialArticle,
  siteUrl,
}: ArticleEditorFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [slug, setSlug] = useState(initialArticle?.slug ?? "");
  const [slugMode, setSlugMode] = useState<"english" | "bengali">("english");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialArticle?.slug)
  );
  const [category, setCategory] = useState<ArticleCategory>(
    initialArticle?.category ?? "POULTRY_NEWS"
  );
  const [sourceName, setSourceName] = useState(
    initialArticle?.sourceName ?? ""
  );
  const [sourceUrl, setSourceUrl] = useState(initialArticle?.sourceUrl ?? "");
  const [featuredImage, setFeaturedImage] = useState(
    initialArticle?.featuredImage ?? ""
  );
  const [imageCaption, setImageCaption] = useState(
    initialArticle?.imageCaption ?? ""
  );
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt ?? "");
  const [content, setContent] = useState(initialArticle?.content ?? "");
  const [published, setPublished] = useState(initialArticle?.published ?? true);
  const [featured, setFeatured] = useState(initialArticle?.featured ?? false);
  const [publishDate, setPublishDate] = useState(
    toDateInputValue(initialArticle?.publishedAt)
  );

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<{
    configured: boolean;
    mode: "cloud" | "local-fallback" | "unconfigured";
    missingHints?: string[];
  } | null>(null);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [imageLinkError, setImageLinkError] = useState<string | null>(null);
  const [resolvingImageLink, setResolvingImageLink] = useState(false);
  const [fallbackProxyPreviewUrl, setFallbackProxyPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fbHelperArticle, setFbHelperArticle] =
    useState<FacebookHelperArticle | null>(null);

  const resolvedUrlsRef = useRef<Set<string>>(new Set());
  const importedUrlsRef = useRef<Set<string>>(new Set());
  const loadedPreviewUrlRef = useRef<string | null>(null);
  const resolveAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/upload", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.mode === "string") {
          setStorageInfo(data);
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
      resolveAbortRef.current?.abort();
    };
  }, []);

  const resolveImageFromLink = useCallback(
    async (
      rawInput: string,
      options: { importToStorage?: boolean } = {}
    ): Promise<{ url: string; imported: boolean; storageConfigured: boolean }> => {
      resolveAbortRef.current?.abort();
      const controller = new AbortController();
      resolveAbortRef.current = controller;

      setResolvingImageLink(true);
      setImageLinkError(null);

      try {
        const res = await fetch("/api/image-resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            url: rawInput,
            importToStorage: Boolean(options.importToStorage),
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          url?: string;
          imported?: boolean;
          storageConfigured?: boolean;
          error?: string;
        } | null;

        if (!res.ok || !data?.url) {
          throw new Error(
            data?.error ||
              "ছবির লিংকটি থেকে ছবি পাওয়া যায়নি। সরাসরি ছবির লিংক দিন অথবা ছবি আপলোড করুন।"
          );
        }

        return {
          url: data.url,
          imported: Boolean(data.imported),
          storageConfigured: Boolean(data.storageConfigured),
        };
      } finally {
        if (resolveAbortRef.current === controller) {
          resolveAbortRef.current = null;
          setResolvingImageLink(false);
        }
      }
    },
    []
  );

  // Automatically convert http:// or pasted data:image/... URLs into hosted HTTPS/local URLs
  useEffect(() => {
    const normalized = normalizeExternalImageUrl(featuredImage);
    if (!normalized) return;
    if (!normalized.startsWith("http://") && !normalized.startsWith("data:image/")) {
      return;
    }
    if (importedUrlsRef.current.has(normalized)) return;

    const timer = setTimeout(() => {
      importedUrlsRef.current.add(normalized);
      resolveImageFromLink(normalized, { importToStorage: true })
        .then((result) => {
          setImagePreviewError(false);
          setImageLinkError(null);
          setFallbackProxyPreviewUrl(null);
          setFeaturedImage(result.url);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setImagePreviewError(true);
          setImageLinkError(
            err instanceof Error
              ? err.message
              : "ছবির লিংকটি থেকে ছবি লোড করা যায়নি।"
          );
        });
    }, 350);

    return () => clearTimeout(timer);
  }, [featuredImage, resolveImageFromLink]);

  const isLegacyEdit =
    mode === "edit" &&
    !(
      typeof initialArticle?.newsNumber === "number" &&
      initialArticle.newsNumber > 0
    );
  const hasNewsNumber =
    mode === "edit" &&
    typeof initialArticle?.newsNumber === "number" &&
    initialArticle.newsNumber > 0;

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (isLegacyEdit && !slugManuallyEdited) {
      setSlug(generateSlug(nextTitle, slugMode));
    }
  }

  function handleRegenerateSlug(nextMode: "english" | "bengali") {
    setSlugMode(nextMode);
    setSlugManuallyEdited(false);
    setSlug(generateSlug(title, nextMode));
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    resolveAbortRef.current?.abort();
    setUploading(true);
    setUploadError(null);
    setImageLinkError(null);
    setFallbackProxyPreviewUrl(null);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setFeaturedImage(data.url);
      setImagePreviewError(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "ছবি আপলোড করতে ব্যর্থ হয়েছে।";
      setUploadError(message);
      setErrorMsg(message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handlePreviewImageError() {
    const normalized = normalizeExternalImageUrl(featuredImage);
    if (!normalized || normalized.startsWith("/") || fallbackProxyPreviewUrl) {
      setImagePreviewError(true);
      return;
    }

    if (!normalized.startsWith("https://")) {
      return;
    }

    // First failure: resolve webpage og:image / redirects on server
    if (!resolvedUrlsRef.current.has(normalized)) {
      resolvedUrlsRef.current.add(normalized);
      try {
        const result = await resolveImageFromLink(normalized, {
          importToStorage: false,
        });
        if (result.url && result.url !== normalized) {
          setImagePreviewError(false);
          setImageLinkError(null);
          setFeaturedImage(result.url);
          return;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setImagePreviewError(true);
        setImageLinkError(
          err instanceof Error
            ? err.message
            : "ছবির লিংকটি থেকে প্রিভিউ লোড করা যায়নি।"
        );
        return;
      }
    }

    // Second failure (or direct URL blocked by hotlink/CORP/Drive): mirror to storage
    if (!importedUrlsRef.current.has(normalized)) {
      importedUrlsRef.current.add(normalized);
      if (storageInfo?.mode !== "unconfigured") {
        try {
          const imported = await resolveImageFromLink(normalized, {
            importToStorage: true,
          });
          if (imported.imported && imported.url) {
            setImagePreviewError(false);
            setImageLinkError(null);
            setFallbackProxyPreviewUrl(null);
            setFeaturedImage(imported.url);
            return;
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setImagePreviewError(true);
          setImageLinkError(
            err instanceof Error
              ? err.message
              : "ছবির লিংকটি থেকে ছবি আনা যায়নি।"
          );
          return;
        }
      }

      // Unconfigured storage fallback: preview via admin proxy with warning
      setFallbackProxyPreviewUrl(
        `/api/image-proxy?url=${encodeURIComponent(normalized)}`
      );
      setImagePreviewError(true);
      setImageLinkError(
        "এই ছবির সার্ভার সরাসরি লোড ব্লক করছে (Hotlink/CORS)। পাবলিক পেজে দেখাতে ছবিটি ডাউনলোড করে আপলোড করুন অথবা ক্লাউড স্টোরেজ সেট করুন।"
      );
      return;
    }

    setImagePreviewError(true);
  }

  async function handleManualResolveLink() {
    const normalized = normalizeExternalImageUrl(featuredImage);
    if (!normalized || normalized.startsWith("/")) return;
    resolvedUrlsRef.current.delete(normalized);
    importedUrlsRef.current.delete(normalized);
    setFallbackProxyPreviewUrl(null);
    setImagePreviewError(false);
    setImageLinkError(null);

    try {
      const result = await resolveImageFromLink(normalized, {
        importToStorage:
          normalized.startsWith("http://") || normalized.startsWith("data:image/"),
      });
      setFeaturedImage(result.url);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setImagePreviewError(true);
      setImageLinkError(
        err instanceof Error ? err.message : "ছবির লিংকটি যাচাই করা যায়নি।"
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      let finalFeaturedImage =
        normalizeExternalImageUrl(featuredImage) || featuredImage.trim();

      if (!finalFeaturedImage) {
        throw new Error("ফিচার্ড ছবির লিংক বা আপলোড অবশ্যই দিতে হবে।");
      }

      const isUnverifiedExternalHttps =
        /^https:\/\//i.test(finalFeaturedImage) &&
        loadedPreviewUrlRef.current !== finalFeaturedImage;

      const needsServerResolve =
        finalFeaturedImage.startsWith("http://") ||
        finalFeaturedImage.startsWith("data:image/") ||
        imagePreviewError ||
        Boolean(imageLinkError) ||
        isUnverifiedExternalHttps;

      if (needsServerResolve && !finalFeaturedImage.startsWith("/")) {
        const shouldImport =
          finalFeaturedImage.startsWith("http://") ||
          finalFeaturedImage.startsWith("data:image/") ||
          imagePreviewError ||
          Boolean(imageLinkError);

        const resolved = await resolveImageFromLink(finalFeaturedImage, {
          importToStorage: shouldImport,
        });
        finalFeaturedImage = resolved.url;
        setFeaturedImage(resolved.url);
        setImagePreviewError(false);
        setImageLinkError(null);
        setFallbackProxyPreviewUrl(null);
      }

      const isValidLocalPath =
        finalFeaturedImage.startsWith("/") && !finalFeaturedImage.startsWith("//");
      const isValidHttps = /^https:\/\//i.test(finalFeaturedImage);
      if (!isValidLocalPath && !isValidHttps) {
        throw new Error(
          "ফিচার্ড ছবিটি অবশ্যই / পাথ অথবা https:// দিয়ে শুরু হতে হবে।"
        );
      }

      const endpoint =
        mode === "create"
          ? "/api/articles"
          : `/api/articles/${initialArticle?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          ...(isLegacyEdit ? { slug } : {}),
          category,
          sourceName,
          sourceUrl,
          featuredImage: finalFeaturedImage,
          imageCaption,
          excerpt,
          content,
          published,
          featured,
          publishedAt: published
            ? new Date(`${publishDate}T09:00:00+06:00`).toISOString()
            : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "সংবাদ সেভ করা যায়নি।");
      }

      const saved = data.article;
      router.refresh();

      if (saved.published) {
        setFbHelperArticle({
          id: saved.id,
          title: saved.title,
          slug: saved.slug,
          newsNumber: saved.newsNumber ?? null,
          excerpt: saved.excerpt,
          category: saved.category,
          sourceName: saved.sourceName,
        });
      } else {
        router.push("/admin");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "সংরক্ষণে সমস্যা হয়েছে।"
      );
    } finally {
      setSaving(false);
    }
  }

  const formattedBnDate = formatBengaliDate(
    new Date(`${publishDate}T09:00:00+06:00`)
  );

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সংবাদ তালিকায় ফিরুন</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "edit" && initialArticle && (
              <Link
                href={`${getArticleHref(initialArticle)}?preview=true`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>প্রিভিউ</span>
              </Link>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {saving
                  ? "সংরক্ষণ হচ্ছে..."
                  : published
                    ? "প্রকাশ করুন ও শেয়ার হেল্পার খুলুন"
                    : "খসড়া হিসেবে সেভ করুন"}
              </span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Content Column */}
          <div className="space-y-5 lg:col-span-8">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div>
                <label
                  htmlFor="article-title"
                  className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200"
                >
                  সংবাদের শিরোনাম <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="article-title"
                  name="title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="যেমন: শীতের আগে ব্রয়লার ও ফিডের বাজারে স্বস্তি..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* URL Preview / Legacy Slug Control */}
              {isLegacyEdit ? (
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="article-slug"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      লিগ্যাসি URL স্লাগ (`/news/{slug || "..."}`)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRegenerateSlug("english")}
                        className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                          slugMode === "english"
                            ? "bg-slate-900 text-white dark:bg-orange-600"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        ইংরেজি অটো-স্লাগ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRegenerateSlug("bengali")}
                        className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                          slugMode === "bengali"
                            ? "bg-slate-900 text-white dark:bg-orange-600"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        বাংলা ইউনিকোড স্লাগ
                      </button>
                    </div>
                  </div>
                  <input
                    id="article-slug"
                    name="slug"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setSlug(e.target.value);
                    }}
                    spellCheck={false}
                    autoCapitalize="none"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      সংবাদের স্থায়ী লিংক (Clean News URL)
                    </span>
                    <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-emerald-600">
                      {hasNewsNumber
                        ? `আইডি #${initialArticle?.newsNumber}`
                        : "স্বয়ংক্রিয় আইডি"}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                    /{CATEGORY_BY_KEY[category].slug}/
                    {hasNewsNumber ? initialArticle?.newsNumber : "<স্বয়ংক্রিয় আইডি>"}
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                    {hasNewsNumber
                      ? "সংবাদটি প্রকাশিত ক্যাটাগরি ও ইউনিক ৬-সংখ্যার আইডি অনুযায়ী স্থায়ীভাবে সংরক্ষিত আছে।"
                      : "সেভ করার সাথে সাথে স্বয়ংক্রিয়ভাবে ৬-সংখ্যার ইউনিক আইডি (যেমন 100001) বরাদ্দ হবে।"}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="article-excerpt"
                  className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200"
                >
                  সংক্ষিপ্ত সারসংক্ষেপ (টিজার ও OpenGraph বিবরণ)
                </label>
                <textarea
                  id="article-excerpt"
                  name="excerpt"
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="খালি রাখলে মূল সংবাদ থেকে স্বয়ংক্রিয়ভাবে তৈরি হবে..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
                  সংবাদের বিস্তারিত বিবরণ <span className="text-red-600 dark:text-red-400">*</span>
                </span>
                <RichTextEditor value={content} onChange={setContent} />
              </div>
            </div>
          </div>

          {/* Sidebar Metadata Column */}
          <div className="space-y-5 lg:col-span-4">
            {/* Publish Status & Date */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                প্রকাশনা সেটিংস
              </h2>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div>
                  <label
                    htmlFor="publish-switch"
                    className="block text-sm font-bold text-slate-900 dark:text-slate-100"
                  >
                    {published ? "সরাসরি প্রকাশিত" : "খসড়া (Draft)"}
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    পোর্টালে পাঠকদের জন্য দৃশ্যমান হবে
                  </span>
                </div>
                <input
                  id="publish-switch"
                  type="checkbox"
                  {...({ switch: "" } as Record<string, string>)}
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="h-5 w-5"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div>
                  <label
                    htmlFor="featured-switch"
                    className="block text-sm font-bold text-slate-900 dark:text-slate-100"
                  >
                    হিরো / প্রধান সংবাদ
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    হোমপেজের শীর্ষে বড় কার্ডে দেখান
                  </span>
                </div>
                <input
                  id="featured-switch"
                  type="checkbox"
                  {...({ switch: "" } as Record<string, string>)}
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-5 w-5"
                />
              </div>

              <div>
                <label
                  htmlFor="publish-date"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  প্রকাশের তারিখ
                </label>
                <input
                  id="publish-date"
                  type="date"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>বাংলা ফরম্যাট: {formattedBnDate}</span>
                </div>
              </div>
            </div>

            {/* Category & Source Attribution */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                বিভাগ ও সোর্স তথ্য
              </h2>

              <div>
                <label
                  htmlFor="article-category"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  সংবাদের বিভাগ <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <select
                  id="article-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ArticleCategory)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.labelBn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="article-source"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  সোর্সের নাম <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="article-source"
                  type="text"
                  required
                  placeholder="সোর্স লিখুন বা নিচ থেকে বাছাই করুন"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SOURCE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSourceName(preset)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                        sourceName === preset
                          ? "border-orange-400 bg-orange-50 text-orange-800 dark:border-orange-600 dark:bg-orange-950/60 dark:text-orange-300"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="article-source-url"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  মূল সোর্স লিংক (ঐচ্ছিক)
                </label>
                <div className="relative">
                  <input
                    id="article-source-url"
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://samakal.com/..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-8 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  <ExternalLink
                    className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Featured / Photocard Image */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 pb-2 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ফটোকার্ড / ফিচার্ড ছবি <span className="text-red-600 dark:text-red-400">*</span>
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  তৈরি করা ফটোকার্ড বা সংবাদের ছবি আপলোড করুন অথবা ছবির লিংক দিন।
                </p>
              </div>

              {(() => {
                const normalizedPreview = normalizeExternalImageUrl(featuredImage);
                const previewSrc =
                  fallbackProxyPreviewUrl ||
                  (normalizedPreview && !normalizedPreview.startsWith("http://")
                    ? normalizedPreview
                    : "");

                return (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    {previewSrc ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewSrc}
                          alt="ফটোকার্ড / ফিচার্ড ছবি প্রিভিউ"
                          onLoad={() => {
                            if (!fallbackProxyPreviewUrl) {
                              loadedPreviewUrlRef.current = previewSrc;
                              setImagePreviewError(false);
                              setImageLinkError(null);
                            }
                          }}
                          onError={() => {
                            void handlePreviewImageError();
                          }}
                          className="h-full w-full object-cover"
                        />
                      </>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-slate-400 dark:text-slate-500">
                        <ImageIcon className="h-7 w-7" aria-hidden="true" />
                        <span className="text-xs font-semibold">
                          ছবি আপলোড করুন অথবা নিচে ছবির লিংক পেস্ট করুন
                        </span>
                      </div>
                    )}

                    {resolvingImageLink && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 backdrop-blur-[1px]">
                        <div className="inline-flex items-center gap-2 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-bold text-white shadow">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>লিংক থেকে ছবি আনা হচ্ছে...</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {(imagePreviewError || imageLinkError) && !resolvingImageLink && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {imageLinkError ||
                    "ছবির লিংকটি থেকে প্রিভিউ লোড করা যায়নি। সরাসরি ছবির লিংক দিন অথবা ছবি আপলোড করুন।"}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploading ? "আপলোড হচ্ছে..." : "ফটোকার্ড / ছবি আপলোড"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  JPG, PNG, WebP (সর্বোচ্চ ৫ MB)
                </span>
              </div>

              {uploadError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {uploadError}
                </p>
              )}

              {storageInfo?.mode === "unconfigured" && !uploadError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                  প্রোডাকশনে ফাইল আপলোডের জন্য ক্লাউড স্টোরেজ (Cloudinary বা Supabase Storage) এনভায়রনমেন্ট ভ্যারিয়েবল সেট করুন। আপাতত নিচে সরাসরি ছবির লিংক ব্যবহার করতে পারেন।
                </div>
              )}

              {storageInfo?.mode === "local-fallback" && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  লোকাল ডেভ মোড: আপলোডকৃত ছবি স্থানীয়ভাবে <code className="font-mono">/uploads/</code> ফোল্ডারে সংরক্ষিত হবে।
                </p>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="article-image-url"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    অথবা ছবির লিংক / পাথ
                  </label>
                  {featuredImage && (
                    <button
                      type="button"
                      onClick={() => {
                        resolveAbortRef.current?.abort();
                        setFeaturedImage("");
                        setImagePreviewError(false);
                        setImageLinkError(null);
                        setFallbackProxyPreviewUrl(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      <span>মুছুন</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="article-image-url"
                    type="text"
                    inputMode="url"
                    spellCheck={false}
                    autoCapitalize="none"
                    required
                    value={featuredImage}
                    placeholder="https://... ছবির বা ড্রাইভ/নিউজ লিংক পেস্ট করুন"
                    onChange={(e) => {
                      resolveAbortRef.current?.abort();
                      setImagePreviewError(false);
                      setImageLinkError(null);
                      setFallbackProxyPreviewUrl(null);
                      setFeaturedImage(e.target.value);
                    }}
                    onBlur={(e) => {
                      const normalized = normalizeExternalImageUrl(e.target.value);
                      if (normalized && normalized !== e.target.value) {
                        setFeaturedImage(normalized);
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  {featuredImage.trim() && !featuredImage.trim().startsWith("/") && (
                    <button
                      type="button"
                      disabled={resolvingImageLink}
                      onClick={() => {
                        void handleManualResolveLink();
                      }}
                      title="লিংক থেকে ছবি আনুন"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {resolvingImageLink ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>আনুন</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="article-image-caption"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  ছবির ক্যাপশন / ক্রেডিট
                </label>
                <input
                  id="article-image-caption"
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  placeholder="যেমন: ছবি: আখি পোল্ট্রি ডেস্ক"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      <FacebookHelperDialog
        article={fbHelperArticle}
        siteUrl={siteUrl}
        onClose={() => {
          setFbHelperArticle(null);
          router.push("/admin");
        }}
      />
    </>
  );
}
