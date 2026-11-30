const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

const BENGALI_WEEKDAYS = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
] as const;

const BENGALI_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

/** Convert ASCII digits in a string or number to Bengali numerals. */
export function toBengaliNumber(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

/** Convert Bengali numerals (০-৯) in a string to ASCII digits (0-9). */
export function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BENGALI_DIGITS.indexOf(ch as (typeof BENGALI_DIGITS)[number]);
    return idx >= 0 ? String(idx) : ch;
  });
}

/** Build a safe tel: href supporting both Bengali and ASCII numerals. */
export function formatTelHref(phone: string): string {
  const normalized = toAsciiDigits(phone).replace(/[^\d+]/g, "");
  return `tel:${normalized || "+8801733919156"}`;
}

/** Build a safe wa.me href supporting both Bengali and ASCII numerals. */
export function formatWhatsAppHref(whatsapp: string): string {
  const digits = toAsciiDigits(whatsapp).replace(/\D/g, "");
  return `https://wa.me/${digits || "8801733919156"}`;
}

/**
 * Format a Date into natural Bangladeshi Bengali format in Asia/Dhaka timezone,
 * e.g., "শনিবার, ২৮ নভেম্বর ২০২৬".
 */
export function formatBengaliDate(
  dateInput: Date | string | number = new Date(),
  options: { includeWeekday?: boolean; includeTime?: boolean } = {}
): string {
  const { includeWeekday = true, includeTime = false } = options;
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  // Extract Dhaka wall-clock date components reliably regardless of server timezone
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = new Map(parts.map((p) => [p.type, p.value]));
  const year = Number(map.get("year"));
  const monthIdx = Number(map.get("month")) - 1;
  const day = Number(map.get("day"));
  const weekdayShort = map.get("weekday") ?? "";

  const weekdayMap: Record<string, string> = {
    Sun: BENGALI_WEEKDAYS[0],
    Mon: BENGALI_WEEKDAYS[1],
    Tue: BENGALI_WEEKDAYS[2],
    Wed: BENGALI_WEEKDAYS[3],
    Thu: BENGALI_WEEKDAYS[4],
    Fri: BENGALI_WEEKDAYS[5],
    Sat: BENGALI_WEEKDAYS[6],
  };

  const weekdayBn = weekdayMap[weekdayShort] ?? BENGALI_WEEKDAYS[date.getDay()];
  const monthBn = BENGALI_MONTHS[monthIdx] ?? "";
  const datePart = `${toBengaliNumber(day)} ${monthBn} ${toBengaliNumber(year)}`;
  const fullDate = includeWeekday ? `${weekdayBn}, ${datePart}` : datePart;

  if (!includeTime) {
    return fullDate;
  }

  const rawHour = Number(map.get("hour") ?? 0) % 24;
  const minute = map.get("minute") ?? "00";
  const period =
    rawHour < 6
      ? "ভোর"
      : rawHour < 12
        ? "সকাল"
        : rawHour < 15
          ? "দুপুর"
          : rawHour < 18
            ? "বিকাল"
            : rawHour < 20
              ? "সন্ধ্যা"
              : "রাত";
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${fullDate} • ${period} ${toBengaliNumber(hour12)}:${toBengaliNumber(minute)}`;
}

/** Format reading time in Bengali, e.g., "৩ মিনিট পাঠ". */
export function formatReadingTimeBn(minutes: number): string {
  const safeMinutes = Math.max(1, Math.round(minutes));
  return `${toBengaliNumber(safeMinutes)} মিনিট পাঠ`;
}

/** Estimate reading time in minutes from plain Bengali/English text (~170 wpm). */
export function estimateReadingTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 170));
}

// Phonetic Bengali-to-Latin transliteration map for clean English URL slugs
const BENGALI_TO_LATIN_MAP: Record<string, string> = {
  অ: "o", আ: "a", ই: "i", ঈ: "ee", উ: "u", ঊ: "oo", ঋ: "ri",
  এ: "e", ঐ: "oi", ও: "o", ঔ: "ou",
  "া": "a", "ি": "i", "ী": "ee", "ু": "u", "ূ": "oo", "ৃ": "ri",
  "ে": "e", "ৈ": "oi", "ো": "o", "ৌ": "ou", "্": "",
  ক: "k", খ: "kh", গ: "g", ঘ: "gh", ঙ: "ng",
  চ: "ch", ছ: "chh", জ: "j", ঝ: "jh", ঞ: "n",
  ট: "t", ঠ: "th", ড: "d", ঢ: "dh", ণ: "n",
  ত: "t", থ: "th", দ: "d", ধ: "dh", ন: "n",
  প: "p", ফ: "f", ব: "b", ভ: "bh", ম: "m",
  য: "j", র: "r", ল: "l", শ: "sh", ষ: "sh", স: "s", হ: "h",
  ড়: "r", ঢ়: "rh", য়: "y", ৎ: "t", "ং": "ng", "ঃ": "h", "ঁ": "n",
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

/**
 * Sanitize a user-provided or generated URL slug so it contains only
 * Unicode letters, combining marks (for Bengali matras/conjuncts), numbers, and single hyphens
 * (never /, ?, #, %, \, or control chars).
 */
export function sanitizeSlugInput(raw: string): string {
  const normalized = raw.trim().normalize("NFC").toLowerCase();
  if (!normalized) return "";
  return normalized
    .replace(/[^\p{L}\p{M}\p{N}-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/** Generate either an English transliterated slug or a clean Bengali Unicode slug. */
export function generateSlug(title: string, mode: "english" | "bengali" = "english"): string {
  const normalized = title.trim().normalize("NFC");
  if (!normalized) return "";

  if (mode === "bengali") {
    return sanitizeSlugInput(normalized).slice(0, 90);
  }

  // Transliterate Bengali script into readable ASCII slug
  let ascii = "";
  for (const ch of normalized) {
    if (BENGALI_TO_LATIN_MAP[ch] !== undefined) {
      ascii += BENGALI_TO_LATIN_MAP[ch];
    } else {
      ascii += ch;
    }
  }

  const slug = ascii
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return slug || `poultry-news-${Date.now().toString(36)}`;
}

/**
 * Split a Bengali headline into two balanced editorial lines for Photocard Studio:
 * Line 1 (White) and Line 2 (Orange highlight).
 */
export function splitHeadlineForPhotocard(title: string): { line1: string; line2: string } {
  const clean = title.trim().replace(/\s+/g, " ");
  if (!clean) {
    return { line1: "", line2: "" };
  }

  // Prefer natural colon or dash break if balanced
  for (const sep of [":", "—", "|"]) {
    const idx = clean.indexOf(sep);
    if (idx > 6 && idx < clean.length - 6) {
      return {
        line1: clean.slice(0, idx + 1).trim(),
        line2: clean.slice(idx + 1).trim(),
      };
    }
  }

  const words = clean.split(" ");
  if (words.length <= 2) {
    return { line1: clean, line2: "" };
  }

  const midpoint = Math.ceil(words.length / 2);
  return {
    line1: words.slice(0, midpoint).join(" "),
    line2: words.slice(midpoint).join(" "),
  };
}
