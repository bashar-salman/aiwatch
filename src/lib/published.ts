import { bundledAlerts } from "../data/published-fallback";
import type { HardwareMeasurement } from "../data/types";
import type { CalibrationReport, CalibrationSlice, RuntimeCalibration } from "./calibration";

/*
 * Client for the static data layer.
 *
 * The scheduled workflow publishes validated JSON next to the app. The app
 * fetches that snapshot at runtime and falls back to a small bundled snapshot
 * when the network is unavailable. No account, key or telemetry is involved.
 */

export type PublishedAlertKind = "model" | "release" | "news" | "security" | "measurement";
export type Confidence = "A" | "B" | "C";

export interface PublishedProvenance {
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  verifiedAt: string;
  confidence: Confidence;
}

export interface PublishedAlert {
  id: string;
  kind: PublishedAlertKind;
  title: string;
  url: string;
  summary?: string;
  sourceId: string;
  sourceName: string;
  publishedAt: string;
  tags: string[];
  provenance: PublishedProvenance;
}

export interface PublishedSourceStatus {
  id: string;
  name: string;
  url: string;
  ok: boolean;
  count: number;
  fetchedAt: string;
  durationMs: number;
  confidence: Confidence;
  error?: string;
}

export interface PublishedStatusDocument {
  schemaVersion: 1;
  generatedAt: string;
  sources: PublishedSourceStatus[];
  freshness: {
    newestItemAt: string | null;
    oldestItemAt: string | null;
    stale: boolean;
  };
}

export interface PublishedManifest {
  schemaVersion: 1;
  generatedAt: string;
  generator: string;
  retentionDays: number;
  staleAfterHours: number;
  counts: {
    alerts: number;
    models: number;
    stories: number;
    releases: number;
    security: number;
    measurements?: number;
  };
  sources: { id: string; name: string; ok: boolean; count: number }[];
}

export type PublishedMeasurement = HardwareMeasurement;
export type PublishedCalibration = CalibrationReport;

export interface PublishedBundle {
  alerts: PublishedAlert[];
  measurements: PublishedMeasurement[];
  calibration: PublishedCalibration | null;
  status: PublishedStatusDocument;
  manifest: PublishedManifest;
  mode: "live" | "bundled";
  stale: boolean;
  loadedAt: string;
}

const KINDS: PublishedAlertKind[] = ["model", "release", "news", "security", "measurement"];
const CONFIDENCES: Confidence[] = ["A", "B", "C"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isString(value: unknown, min = 1): value is string {
  return typeof value === "string" && value.trim().length >= min;
}

function isHttpUrl(value: unknown): value is string {
  if (!isString(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isIsoDate(value: unknown): value is string {
  return isString(value) && Number.isFinite(Date.parse(value));
}

function isProvenance(value: unknown): value is PublishedProvenance {
  if (!isRecord(value)) return false;
  return (
    isString(value.sourceId) &&
    isString(value.sourceName) &&
    isHttpUrl(value.sourceUrl) &&
    isIsoDate(value.fetchedAt) &&
    isIsoDate(value.verifiedAt) &&
    CONFIDENCES.includes(value.confidence as Confidence)
  );
}

export function isPublishedAlert(value: unknown): value is PublishedAlert {
  if (!isRecord(value)) return false;
  return (
    isString(value.id, 3) &&
    KINDS.includes(value.kind as PublishedAlertKind) &&
    isString(value.title) &&
    isHttpUrl(value.url) &&
    (value.summary === undefined || typeof value.summary === "string") &&
    isString(value.sourceId) &&
    isString(value.sourceName) &&
    isIsoDate(value.publishedAt) &&
    Array.isArray(value.tags) &&
    value.tags.every((tag) => typeof tag === "string") &&
    isProvenance(value.provenance)
  );
}

export function parseAlertsDocument(value: unknown): { items: PublishedAlert[] } | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isIsoDate(value.generatedAt)) {
    return null;
  }
  if (!Array.isArray(value.items)) return null;
  return { items: value.items.filter(isPublishedAlert) };
}

export function parseManifest(value: unknown): PublishedManifest | null {
  if (!isRecord(value) || value.schemaVersion !== 1) return null;
  if (!isIsoDate(value.generatedAt) || !isString(value.generator)) return null;
  if (!isRecord(value.counts) || !Array.isArray(value.sources)) return null;
  const counts = value.counts;
  for (const key of ["alerts", "models", "stories", "releases", "security"]) {
    if (typeof counts[key] !== "number" || counts[key] < 0) return null;
  }
  if (counts.measurements !== undefined) {
    if (typeof counts.measurements !== "number" || counts.measurements < 0) return null;
  }
  return value as unknown as PublishedManifest;
}

export function isPublishedMeasurement(value: unknown): value is PublishedMeasurement {
  if (!isRecord(value)) return false;
  return (
    isString(value.id, 3) &&
    isString(value.modelSlug, 2) &&
    isString(value.gpu, 2) &&
    ["linux", "windows", "macos", "android"].includes(value.os as string) &&
    isString(value.runtime) &&
    isString(value.quant) &&
    typeof value.contextTokens === "number" &&
    value.contextTokens >= 512 &&
    typeof value.tokensPerSec === "number" &&
    value.tokensPerSec > 0 &&
    isIsoDate(value.submittedAt) &&
    isHttpUrl(value.sourceUrl) &&
    isString(value.sourceName) &&
    typeof value.verified === "boolean" &&
    (value.confidence === "A" || value.confidence === "B") &&
    (value.ttftMs === undefined || typeof value.ttftMs === "number")
  );
}

export function parseMeasurementsDocument(
  value: unknown,
): { items: PublishedMeasurement[] } | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isIsoDate(value.generatedAt)) {
    return null;
  }
  if (!Array.isArray(value.items)) return null;
  return { items: value.items.filter(isPublishedMeasurement) };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRuntimeCalibration(value: unknown): value is RuntimeCalibration {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.name) &&
    isFiniteNumber(value.factor) &&
    value.factor >= 0.75 &&
    value.factor <= 1.25 &&
    typeof value.applied === "boolean" &&
    isFiniteNumber(value.samples) &&
    isFiniteNumber(value.meanErrorPct) &&
    isFiniteNumber(value.biasPct) &&
    CONFIDENCES.includes(value.confidence as Confidence) &&
    isFiniteNumber(value.slices)
  );
}

function isCalibrationSlice(value: unknown): value is CalibrationSlice {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.modelSlug) &&
    isString(value.modelName) &&
    isString(value.quant) &&
    isString(value.runtime) &&
    isString(value.device) &&
    isString(value.os) &&
    isFiniteNumber(value.measuredTps) &&
    isFiniteNumber(value.modelledTps) &&
    isFiniteNumber(value.errorPct) &&
    isFiniteNumber(value.ratio) &&
    isFiniteNumber(value.samples) &&
    (value.confidence === "A" || value.confidence === "B") &&
    Array.isArray(value.measurementIds) &&
    value.measurementIds.every((id) => isString(id))
  );
}

export function isPublishedCalibration(value: unknown): value is PublishedCalibration {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== 1 || !isIsoDate(value.generatedAt)) return false;
  if (!isString(value.methodologyVersion)) return false;
  if (!isRecord(value.summary)) return false;
  const summary = value.summary;
  if (
    !isFiniteNumber(summary.slices) ||
    !isFiniteNumber(summary.samples) ||
    !isFiniteNumber(summary.meanErrorPct) ||
    !isFiniteNumber(summary.biasPct) ||
    !isFiniteNumber(summary.maeTps) ||
    !isFiniteNumber(summary.coveragePct) ||
    !isFiniteNumber(summary.unresolved) ||
    !CONFIDENCES.includes(summary.confidence as Confidence)
  ) {
    return false;
  }
  return (
    Array.isArray(value.runtimes) &&
    value.runtimes.every(isRuntimeCalibration) &&
    Array.isArray(value.slices) &&
    value.slices.every(isCalibrationSlice)
  );
}

export function parseCalibrationDocument(value: unknown): PublishedCalibration | null {
  return isPublishedCalibration(value) ? value : null;
}

export function parseStatus(value: unknown): PublishedStatusDocument | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isIsoDate(value.generatedAt)) {
    return null;
  }
  if (!Array.isArray(value.sources)) return null;
  const sources = value.sources.filter((source): source is PublishedSourceStatus => {
    if (!isRecord(source)) return false;
    return (
      isString(source.id) &&
      isString(source.name) &&
      isHttpUrl(source.url) &&
      typeof source.ok === "boolean" &&
      typeof source.count === "number" &&
      isIsoDate(source.fetchedAt) &&
      typeof source.durationMs === "number" &&
      CONFIDENCES.includes(source.confidence as Confidence)
    );
  });
  if (sources.length !== value.sources.length) return null;
  return { ...(value as unknown as PublishedStatusDocument), sources };
}

async function fetchJson(root: URL, name: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(new URL(`${name}.json`, root), {
    signal,
    headers: { Accept: "application/json" },
    cache: "no-cache",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${name}.json`);
  return response.json();
}

export function isStale(generatedAt: string, staleAfterHours: number, now = Date.now()): boolean {
  const time = Date.parse(generatedAt);
  if (!Number.isFinite(time)) return true;
  return now - time > staleAfterHours * 3_600_000;
}

async function fetchSnapshot(root: URL, signal?: AbortSignal): Promise<PublishedBundle> {
  const [alertsRaw, manifestRaw, statusRaw, measurementsRaw, calibrationRaw] = await Promise.all([
    fetchJson(root, "alerts", signal),
    fetchJson(root, "manifest", signal),
    fetchJson(root, "status", signal),
    // Measurements and calibration are additive: an older snapshot without
    // them must still work.
    fetchJson(root, "measurements", signal).catch(() => null),
    fetchJson(root, "calibration", signal).catch(() => null),
  ]);

  const alerts = parseAlertsDocument(alertsRaw);
  const manifest = parseManifest(manifestRaw);
  const status = parseStatus(statusRaw);
  const measurements = measurementsRaw ? parseMeasurementsDocument(measurementsRaw) : { items: [] };
  const calibration = calibrationRaw ? parseCalibrationDocument(calibrationRaw) : null;
  if (!alerts || !manifest || !status) throw new Error("Published data failed validation");

  return {
    alerts: alerts.items,
    measurements: measurements?.items ?? [],
    calibration,
    manifest,
    status,
    mode: "live",
    stale: isStale(manifest.generatedAt, manifest.staleAfterHours),
    loadedAt: new Date().toISOString(),
  };
}

/**
 * Packaged builds can point at the published snapshot so a desktop or Android
 * install sees fresh data between app releases. Falls back to the bundled
 * copy when offline. Web builds keep using their own origin.
 */
export async function fetchPublished(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<PublishedBundle> {
  const remote = (import.meta.env.VITE_REMOTE_DATA as string | undefined)?.trim();
  if (remote) {
    try {
      return await fetchSnapshot(new URL(remote, window.location.href), signal);
    } catch {
      /* offline or the remote snapshot is unavailable */
    }
  }
  const local = new URL("data/", new URL(baseUrl || "./", window.location.origin));
  return fetchSnapshot(local, signal);
}

export function bundledBundle(loadedAt = new Date().toISOString()): PublishedBundle {
  const alerts = bundledAlerts;
  const generatedAt = alerts[0]?.publishedAt ?? loadedAt;
  const dates = alerts.map((alert) => Date.parse(alert.publishedAt)).filter(Number.isFinite);
  const newestItemAt = dates.length ? new Date(Math.max(...dates)).toISOString() : null;
  const oldestItemAt = dates.length ? new Date(Math.min(...dates)).toISOString() : null;
  const counts = {
    alerts: alerts.length,
    models: 0,
    stories: 0,
    releases: 0,
    security: 0,
  };
  const sources: PublishedSourceStatus[] = [
    {
      id: "bundled",
      name: "AIWatch seed",
      url: "https://github.com/bashar-salman/aiwatch",
      ok: true,
      count: alerts.length,
      fetchedAt: generatedAt,
      durationMs: 0,
      confidence: "C",
    },
  ];

  return {
    alerts,
    measurements: [],
    calibration: null,
    status: {
      schemaVersion: 1,
      generatedAt,
      sources,
      freshness: { newestItemAt, oldestItemAt, stale: true },
    },
    manifest: {
      schemaVersion: 1,
      generatedAt,
      generator: "aiwatch-data/1.0.0",
      retentionDays: 30,
      staleAfterHours: 24,
      counts,
      sources: sources.map((source) => ({
        id: source.id,
        name: source.name,
        ok: source.ok,
        count: source.count,
      })),
    },
    mode: "bundled",
    stale: true,
    loadedAt,
  };
}
