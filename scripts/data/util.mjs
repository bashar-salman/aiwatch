/* Small, dependency-free helpers shared by normalizers and validators. */

export function isoNow() {
  return new Date().toISOString();
}

export function parseTime(value) {
  if (typeof value !== "string" || value.length === 0) return 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

export function isIsoDate(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function clip(value, length = 240) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

export function plainText(value, length = 600) {
  const text = String(value ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, " ")
    .replace(/[*_`~]+/g, "")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clip(text, length);
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "news.ycombinator.com";
  }
}

export function isHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function toIso(value, fallback = isoNow()) {
  if (typeof value !== "string" || value.length === 0) return fallback;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
}

export function isRecent(iso, days, now = Date.now()) {
  const time = parseTime(iso);
  if (!time) return false;
  return now - time <= days * 86_400_000;
}

export function sortByDateDesc(items, field) {
  return [...items].sort((a, b) => parseTime(b[field]) - parseTime(a[field]));
}

export function dedupeById(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function uniqueTags(tags, limit = 8) {
  const result = [];
  for (const tag of tags ?? []) {
    const value = String(tag ?? "")
      .trim()
      .toLowerCase();
    if (!value || result.includes(value)) continue;
    result.push(value.slice(0, 60));
    if (result.length >= limit) break;
  }
  return result;
}

export function categoryTags(model) {
  const tags = new Set();
  for (const tag of model.tags ?? []) {
    const value = String(tag).toLowerCase();
    if (
      value.includes("code") ||
      value.includes("reason") ||
      value.includes("math") ||
      value.includes("vision") ||
      value.includes("audio") ||
      value.includes("embedding") ||
      value.includes("guard") ||
      value.includes("safety") ||
      value.includes("tool")
    ) {
      tags.add(value);
    }
  }
  return uniqueTags([...tags, model.pipeline], 8);
}

export function severity(value) {
  const normalized = String(value ?? "").toLowerCase();
  if (["critical", "high", "medium", "low"].includes(normalized)) return normalized;
  return "unknown";
}
