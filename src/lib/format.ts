import type { Locale } from "../i18n";

const localeTag = (locale: Locale) => (locale === "ar" ? "ar-EG" : "en-US");

/**
 * Parse an ISO date. Date-only values are treated as local calendar dates, so
 * "2025-05-06" never renders as the previous day in western time zones.
 */
export function parseDate(iso: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  return new Date(iso);
}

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
    }).format(parseDate(iso));
  } catch {
    return iso;
  }
}

export function fmtRelative(iso: string, locale: Locale): string {
  const thenDate = parseDate(iso);
  const nowDate = new Date();
  // Compare calendar days, not elapsed hours, so a date-only value does not
  // flip to "yesterday" after noon.
  const then = new Date(thenDate.getFullYear(), thenDate.getMonth(), thenDate.getDate()).getTime();
  const now = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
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

/** "Proprietary" is a category, not a product name, so it is translated. */
export function licenseLabel(
  license: string,
  translate: (key: "models.proprietary") => string,
): string {
  return license === "Proprietary" ? translate("models.proprietary") : license;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}
