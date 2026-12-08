import type { Locale } from "../i18n";

const localeTag = (locale: Locale) => (locale === "ar" ? "ar-EG" : "en-US");

export function fmtNum(n: number, locale: Locale, digits = 0): string {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(localeTag(locale), {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n);
}

export function fmtCompact(n: number, locale: Locale): string {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function fmtDate(iso: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(localeTag(locale), {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function fmtRelative(iso: string, locale: Locale): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const days = Math.round((now - then) / 86_400_000);
  if (days <= 0) return locale === "ar" ? "اليوم" : "today";
  if (days === 1) return locale === "ar" ? "أمس" : "yesterday";
  if (days < 30) return locale === "ar" ? `قبل ${days} يوماً` : `${days} days ago`;
  if (days < 365) {
    const months = Math.round(days / 30);
    return locale === "ar" ? `قبل ${months} شهراً` : `${months} months ago`;
  }
  const years = Math.round(days / 365);
  return locale === "ar" ? `قبل ${years} سنة` : `${years} years ago`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}
