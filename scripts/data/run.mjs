import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GENERATOR, MAX_ITEMS, RETENTION_DAYS, SCHEMA_VERSION } from "./config.mjs";
import { collectSources } from "./fetch-sources.mjs";
import { buildAlerts, buildManifest, buildStatus, retain } from "./normalize.mjs";
import {
  buildMeasurementAlerts,
  MEASUREMENT_SOURCE_ID,
  MEASUREMENT_SOURCE_NAME,
  MEASUREMENT_SOURCE_URL,
  normalizeMeasurements,
  readSubmissions,
} from "./measurements.mjs";
import { crossValidate, validateDocument } from "./validate.mjs";
import { isoNow, isRecent } from "./util.mjs";
import { loadTs } from "../run-ts.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const OUT_DIR = join(ROOT, "data", "published");
const SOURCE_ORDER = ["huggingface", "hacker-news", "github-discovery", "github-advisories"];

async function readPrevious(name) {
  try {
    const text = await readFile(join(OUT_DIR, `${name}.json`), "utf8");
    const parsed = JSON.parse(text);
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

function mergeFailedSource(previous, sourceId) {
  return previous.filter((item) => item.provenance?.sourceId === sourceId);
}

async function main() {
  const startedAt = Date.now();
  const fetchStartedAt = new Date();

  const [previousModels, previousStories, previousReleases, previousSecurity] = await Promise.all([
    readPrevious("models"),
    readPrevious("stories"),
    readPrevious("releases"),
    readPrevious("security"),
  ]);

  const collected = await collectSources(fetchStartedAt);
  const generatedAt = isoNow();
  const now = Date.parse(generatedAt);

  // Reviewed community measurements are part of the snapshot but not of the
  // network fetch, so they survive a degraded pipeline run.
  const submissions = await readSubmissions((file) => readFile(join(ROOT, file), "utf8"));
  const measurements = normalizeMeasurements(submissions, { generatedAt }).slice(
    0,
    MAX_ITEMS.measurements,
  );
  // Accuracy needs the real engine, so it is built from the same TypeScript
  // module the web app, CLI and MCP server use.
  const { buildCalibration } = await loadTs("src/lib/calibration.ts", { cwd: ROOT });
  const calibration = buildCalibration(measurements, { generatedAt });

  const previous = {
    models: previousModels,
    stories: previousStories,
    releases: previousReleases,
    security: previousSecurity,
  };

  const statuses = [];
  let models = collected.models;
  let stories = collected.stories;
  let releases = collected.releases;
  let security = collected.security;

  for (const status of collected.statuses) {
    statuses.push({ ...status });
  }
  statuses.push({
    id: MEASUREMENT_SOURCE_ID,
    name: MEASUREMENT_SOURCE_NAME,
    url: MEASUREMENT_SOURCE_URL,
    ok: true,
    count: measurements.length,
    fetchedAt: generatedAt,
    durationMs: 0,
    confidence: "B",
  });

  // Keep the last good records for a source that failed during this run. This
  // is what makes one broken endpoint harmless: the data is stale, not gone,
  // and status.json says exactly which source is degraded.
  for (const status of statuses) {
    if (status.ok) continue;
    if (status.id === "huggingface") {
      models = mergeFailedSource(previous.models, status.id);
      status.count = models.length;
    } else if (status.id === "hacker-news") {
      stories = mergeFailedSource(previous.stories, status.id);
      status.count = stories.length;
    } else if (status.id === "github-advisories") {
      security = mergeFailedSource(previous.security, status.id);
      status.count = security.length;
    } else if (status.id.startsWith("github:")) {
      const repo = status.id.slice("github:".length);
      const kept = previous.releases.filter((release) => release.repo === repo);
      releases = [...releases, ...kept];
      status.count = kept.length;
    }
  }

  models = retain(models, "createdAt", RETENTION_DAYS.models, now);
  stories = retain(stories, "createdAt", RETENTION_DAYS.stories, now);
  releases = retain(releases, "publishedAt", RETENTION_DAYS.releases, now);
  security = retain(security, "publishedAt", RETENTION_DAYS.security, now);

  const releaseIds = new Set();
  releases = releases.filter((release) => {
    if (releaseIds.has(release.id)) return false;
    releaseIds.add(release.id);
    return true;
  });

  // Recompute counts after retention so status and manifest stay in lockstep.
  for (const status of statuses) {
    if (status.id === "huggingface") status.count = models.length;
    if (status.id === "hacker-news") status.count = stories.length;
    if (status.id === "github-advisories") status.count = security.length;
    if (status.id.startsWith("github:")) {
      const repo = status.id.slice("github:".length);
      status.count = releases.filter((release) => release.repo === repo).length;
    }
  }

  const alerts = buildAlerts({ models, stories, releases, security }, now);
  const measurementAlerts = buildMeasurementAlerts(measurements, generatedAt, calibration.slices);
  const allAlerts = [...alerts, ...measurementAlerts]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, MAX_ITEMS.alerts);
  const orderedStatuses = [...statuses].sort((a, b) => {
    const indexA = SOURCE_ORDER.indexOf(a.id);
    const indexB = SOURCE_ORDER.indexOf(b.id);
    if (indexA !== -1 || indexB !== -1) {
      return (indexA === -1 ? 99 : indexA) - (indexB === -1 ? 99 : indexB);
    }
    return a.id.localeCompare(b.id);
  });

  const counts = {
    alerts: allAlerts.length,
    models: models.length,
    stories: stories.length,
    releases: releases.length,
    security: security.length,
    measurements: measurements.length,
  };

  const manifest = buildManifest({
    generatedAt,
    counts,
    sources: orderedStatuses,
    retentionDays: RETENTION_DAYS.stories,
  });
  manifest.generator = GENERATOR;

  const status = buildStatus({
    generatedAt,
    sources: orderedStatuses,
    items: [{ items: models }, { items: stories }, { items: releases }, { items: security }],
    now,
  });

  const docs = {
    alerts: { schemaVersion: SCHEMA_VERSION, generatedAt, items: allAlerts },
    models: { schemaVersion: SCHEMA_VERSION, generatedAt, items: models },
    stories: { schemaVersion: SCHEMA_VERSION, generatedAt, items: stories },
    releases: { schemaVersion: SCHEMA_VERSION, generatedAt, items: releases },
    security: { schemaVersion: SCHEMA_VERSION, generatedAt, items: security },
    measurements: { schemaVersion: SCHEMA_VERSION, generatedAt, items: measurements },
    calibration: { ...calibration, generatedAt },
    status,
    manifest,
  };

  const errors = [];
  for (const [name, doc] of Object.entries(docs)) {
    const result = await validateDocument(name, doc);
    errors.push(...result.errors);
  }
  errors.push(...crossValidate(docs, now));

  if (errors.length > 0) {
    console.error("Data validation failed before writing:");
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  await mkdir(OUT_DIR, { recursive: true });
  for (const [name, doc] of Object.entries(docs)) {
    await writeFile(join(OUT_DIR, `${name}.json`), `${JSON.stringify(doc, null, 2)}\n`, "utf8");
  }

  const newest = status.freshness.newestItemAt;
  console.log("AIWatch data refresh complete");
  console.log(`  generated: ${generatedAt}`);
  console.log(`  duration:  ${Date.now() - startedAt} ms`);
  console.log(
    `  counts:    ${counts.alerts} alerts, ${counts.models} models, ${counts.stories} stories, ${counts.releases} releases, ${counts.security} advisories, ${counts.measurements} measurements`,
  );
  console.log(
    `  accuracy:  ${calibration.summary.meanErrorPct}% mean error · ${calibration.summary.samples} samples · confidence ${calibration.summary.confidence}`,
  );
  console.log(`  newest:    ${newest ?? "—"}`);
  for (const source of orderedStatuses) {
    console.log(
      `  ${source.ok ? "ok  " : "FAIL"} ${source.id.padEnd(24)} ${String(source.count).padStart(3)}${source.error ? `  (${source.error})` : ""}`,
    );
  }
  const staleSources = orderedStatuses.filter((source) => !source.ok);
  if (staleSources.length > 0) {
    console.log(`  ${staleSources.length} source(s) degraded; previous records were kept.`);
  }
  if (!allAlerts.some((alert) => isRecent(alert.publishedAt, RETENTION_DAYS.stories, now))) {
    console.log("  warning: no alert is inside the retention window");
  }
}

main().catch((error) => {
  console.error("Data refresh crashed:", error);
  process.exit(1);
});
