/*
 * Community hardware measurements.
 *
 * There is no backend and no account. People send a measurement through the
 * GitHub issue form or a pull request, a maintainer reviews it, and the
 * reviewed entries live in data/measurements/submissions.json. This module
 * normalizes that reviewed file into the same shape the published snapshot
 * uses, so the app, CLI and MCP server all read one documented format.
 */

export const MEASUREMENT_SOURCE_ID = "community-measurements";
export const MEASUREMENT_SOURCE_NAME = "Community measurements";
export const MEASUREMENT_SOURCE_URL = "https://github.com/bashar-salman/aiwatch/issues/new";

const OSES = ["linux", "windows", "macos", "android"];
const FORMATS = ["gguf", "safetensors", "mlx", "awq", "gptq", "fp8"];

function text(value, max, fallback = "") {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : fallback;
}

function positive(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function iso(value, fallback) {
  if (typeof value === "string" && Number.isFinite(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  return fallback;
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function normalizeOne(entry, ctx, generatedAt) {
  if (!entry || typeof entry !== "object") return null;
  const modelSlug = text(entry.modelSlug, 120);
  const gpu = text(entry.gpu, 120);
  const runtime = text(entry.runtime, 40);
  const quant = text(entry.quant, 40);
  const tokensPerSec = positive(entry.tokensPerSec);
  const sourceUrl = text(entry.sourceUrl, 400);
  if (!modelSlug || !gpu || !runtime || !quant || !tokensPerSec) return null;
  if (!/^https?:\/\//.test(sourceUrl)) return null;

  const verified = entry.verified === true;
  const deviceId = text(entry.deviceId, 80);
  const os = OSES.includes(entry.os) ? entry.os : "linux";
  const contextTokens = Math.min(
    Math.max(Math.round(Number(entry.contextTokens) || 8192), 512),
    2_000_000,
  );
  const id =
    text(entry.id, 120) ||
    `m:${modelSlug}:${deviceId || slug(gpu)}:${slug(quant)}:${slug(runtime)}`;
  const submittedAt = iso(entry.submittedAt, generatedAt);
  const ttftMs = positive(entry.ttftMs);
  const memoryUsedGb = positive(entry.memoryUsedGb);

  return {
    id,
    modelSlug,
    ...(deviceId ? { deviceId } : {}),
    gpu,
    os,
    runtime,
    quant,
    ...(FORMATS.includes(entry.format) ? { format: entry.format } : {}),
    contextTokens,
    tokensPerSec: +tokensPerSec.toFixed(1),
    ...(ttftMs ? { ttftMs: Math.round(ttftMs) } : {}),
    ...(memoryUsedGb ? { memoryUsedGb: +memoryUsedGb.toFixed(1) } : {}),
    submittedAt,
    sourceUrl,
    sourceName: text(entry.sourceName, 120, MEASUREMENT_SOURCE_NAME),
    verified,
    // A measurement is grade A only after a maintainer confirms the source.
    confidence: verified ? "A" : "B",
    ...(text(entry.notes, 600) ? { notes: text(entry.notes, 600) } : {}),
  };
}

export function normalizeMeasurements(raw, ctx = {}) {
  const generatedAt = iso(ctx.generatedAt, new Date().toISOString());
  const items = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
  const byKey = new Map();
  for (const entry of items) {
    const item = normalizeOne(entry, ctx, generatedAt);
    if (!item) continue;
    // One report per model/device/quant/runtime/context combination keeps the
    // dataset readable; the newest report wins unless an older one is verified.
    const key = `${item.modelSlug}|${item.deviceId ?? slug(item.gpu)}|${item.quant}|${item.runtime}|${item.contextTokens}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      continue;
    }
    const newer = Date.parse(item.submittedAt) > Date.parse(existing.submittedAt);
    if (item.verified && !existing.verified) byKey.set(key, item);
    else if (newer && !existing.verified) byKey.set(key, item);
  }
  return [...byKey.values()].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export function buildMeasurementAlerts(items, generatedAt, slices = []) {
  const isoDate = iso(generatedAt, new Date().toISOString());
  const sliceByMeasurement = new Map();
  for (const slice of slices) {
    for (const id of slice.measurementIds ?? []) sliceByMeasurement.set(id, slice);
  }
  return items.map((item) => {
    const slice = sliceByMeasurement.get(item.id);
    const accuracy =
      slice && Number.isFinite(slice.errorPct)
        ? ` · model error ${slice.errorPct > 0 ? "+" : ""}${slice.errorPct.toFixed(1)}%`
        : "";
    return {
      id: `measurement:${item.id}`,
      kind: "measurement",
      title: `${item.modelSlug} · ${item.tokensPerSec} tok/s on ${item.gpu}`,
      url: item.sourceUrl,
      summary: `${item.quant} · ${item.runtime} · ${item.contextTokens} ctx · ${
        item.confidence === "A" ? "verified" : "community"
      } measurement${accuracy}`,
      sourceId: MEASUREMENT_SOURCE_ID,
      sourceName: MEASUREMENT_SOURCE_NAME,
      publishedAt: item.submittedAt,
      tags: ["measurement", item.modelSlug, item.runtime].slice(0, 12),
      provenance: {
        sourceId: MEASUREMENT_SOURCE_ID,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        fetchedAt: item.submittedAt,
        verifiedAt: isoDate,
        confidence: item.confidence,
      },
    };
  });
}

export async function readSubmissions(readFile) {
  try {
    return JSON.parse(await readFile("data/measurements/submissions.json", "utf8"));
  } catch {
    return { schemaVersion: 1, items: [] };
  }
}
