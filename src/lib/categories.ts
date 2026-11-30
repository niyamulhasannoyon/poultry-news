import type { ArticleCategory } from "@prisma/client";

export interface CategoryMeta {
  key: ArticleCategory;
  slug: string;
  labelBn: string;
  descriptionBn: string;
  badgeClass: string;
  accentHex: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: "POULTRY_NEWS",
    slug: "poultry-news",
    labelBn: "পোল্ট্রি নিউজ",
    descriptionBn: "দেশের পোল্ট্রি শিল্প, উৎপাদন, নীতিমালা ও সর্বশেষ প্রবণতা।",
    badgeClass:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/85 dark:text-orange-300 dark:border-orange-800/70",
    accentHex: "#EA580C",
  },
  {
    key: "MARKET_RATE",
    slug: "market-rate",
    labelBn: "বাজার দর",
    descriptionBn: "ঢাকা ও সারাদেশের ডিম, ব্রয়লার, সোনালী ও ককরেল মুরগির আজকের পাইকারি ও খুচরা বাজারদর।",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/85 dark:text-emerald-300 dark:border-emerald-800/70",
    accentHex: "#065F46",
  },
  {
    key: "FARMER_STORY",
    slug: "farmer-story",
    labelBn: "খামারি গল্প",
    descriptionBn: "সফল পোল্ট্রি খামারিদের অভিজ্ঞতা, উদ্যোগ ও লাভজনক খামার ব্যবস্থাপনা।",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/85 dark:text-amber-300 dark:border-amber-800/70",
    accentHex: "#D97706",
  },
  {
    key: "DISEASE_ADVICE",
    slug: "disease-advice",
    labelBn: "রোগ ও পরামর্শ",
    descriptionBn: "বায়োসিকিউরিটি, ভ্যাকসিন সূচি, ফিড ও পোল্ট্রি রোগ প্রতিরোধে বিশেষজ্ঞ পরামর্শ।",
    badgeClass:
      "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/85 dark:text-rose-300 dark:border-rose-800/70",
    accentHex: "#DC2626",
  },
  {
    key: "GOVT_INITIATIVE",
    slug: "govt-initiative",
    labelBn: "সরকারি উদ্যোগ",
    descriptionBn: "প্রাণিসম্পদ অধিদপ্তরের প্রকল্প, খামারি ঋণ, ভর্তুকি ও নীতিগত সিদ্ধান্ত।",
    badgeClass:
      "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800/90 dark:text-slate-200 dark:border-slate-700",
    accentHex: "#0F172A",
  },
];

export const CATEGORY_BY_KEY = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c])
) as Record<ArticleCategory, CategoryMeta>;

export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
) as Record<string, CategoryMeta>;

export const SOURCE_PRESETS = [
  "সমকাল",
  "বাসস",
  "প্রথম আলো",
  "এগ্রিকালচার নিউজ",
  "যুগান্তর",
  "কালের কণ্ঠ",
  "আখি পোল্ট্রি ডেস্ক",
] as const;
