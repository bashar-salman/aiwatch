import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildAlerts,
  buildManifest,
  buildStatus,
  normalizeAdvisories,
  normalizeModels,
  normalizeReleases,
  normalizeStories,
} from "../normalize.mjs";
import { crossValidate, validateDocument, validatePublished } from "../validate.mjs";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const NOW = Date.parse("2026-12-08T12:00:00.000Z");
const CTX = {
  fetchedAt: "2026-12-08T12:00:00.000Z",
  verifiedAt: "2026-12-08T12:00:00.000Z",
};

async function fixture(name) {
  return JSON.parse(await readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
}

async function documents() {
  const [hf, hn, gh, advisories] = await Promise.all([
    fixture("hf-models.json"),
    fixture("hn-stories.json"),
    fixture("gh-releases.json"),
    fixture("advisories.json"),
  ]);
  const models = normalizeModels(hf, CTX, NOW);
  const stories = normalizeStories(hn, CTX, NOW);
  const releases = normalizeReleases(
    gh,
    { repo: "ggml-org/llama.cpp", label: "llama.cpp" },
    CTX,
    NOW,
  );
  const security = normalizeAdvisories(advisories, CTX, NOW);
  const alerts = buildAlerts({ models, stories, releases, security }, NOW);
  const sources = [
    {
      id: "huggingface",
      name: "Hugging Face",
      url: "https://huggingface.co/models",
      ok: true,
      count: models.length,
      fetchedAt: CTX.fetchedAt,
      durationMs: 12,
      confidence: "A",
    },
    {
      id: "hacker-news",
      name: "Hacker News",
      url: "https://news.ycombinator.com/",
      ok: true,
      count: stories.length,
      fetchedAt: CTX.fetchedAt,
      durationMs: 15,
      confidence: "B",
    },
    {
      id: "github:ggml-org/llama.cpp",
      name: "GitHub · llama.cpp",
      url: "https://github.com/ggml-org/llama.cpp/releases",
      ok: true,
      count: releases.length,
      fetchedAt: CTX.fetchedAt,
      durationMs: 20,
      confidence: "A",
    },
    {
      id: "github-advisories",
      name: "GitHub Advisories",
      url: "https://github.com/advisories",
      ok: true,
      count: security.length,
      fetchedAt: CTX.fetchedAt,
      durationMs: 30,
      confidence: "A",
    },
    {
      id: "community-measurements",
      name: "Community measurements",
      url: "https://github.com/bashar-salman/aiwatch/issues",
      ok: true,
      count: 0,
      fetchedAt: CTX.fetchedAt,
      durationMs: 0,
      confidence: "B",
    },
  ];
  const counts = {
    alerts: alerts.length,
    models: models.length,
    stories: stories.length,
    releases: releases.length,
    security: security.length,
    measurements: 0,
  };
  const manifest = buildManifest({
    generatedAt: CTX.fetchedAt,
    counts,
    sources,
    retentionDays: 30,
  });
  const status = buildStatus({
    generatedAt: CTX.fetchedAt,
    sources,
    items: [{ items: models }, { items: stories }, { items: releases }, { items: security }],
    now: NOW,
  });

  return {
    alerts: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: alerts },
    models: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: models },
    stories: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: stories },
    releases: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: releases },
    security: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: security },
    measurements: { schemaVersion: 1, generatedAt: CTX.fetchedAt, items: [] },
    status,
    manifest,
  };
}

test("schema accepts a complete generated snapshot", async () => {
  const docs = await documents();
  for (const [name, doc] of Object.entries(docs)) {
    const result = await validateDocument(name, doc);
    assert.deepEqual(result.errors, [], `${name} should validate`);
  }
  assert.deepEqual(crossValidate(docs, NOW), []);
});

test("schema rejects an alert without provenance", async () => {
  const docs = await documents();
  delete docs.alerts.items[0].provenance;
  const result = await validateDocument("alerts", docs.alerts);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("provenance")));
});

test("cross validation catches count and source mismatches", async () => {
  const docs = await documents();
  docs.manifest.counts.alerts += 1;
  docs.alerts.items[0].sourceId = "unknown-source";
  const errors = crossValidate(docs, NOW);
  assert.ok(errors.some((error) => error.includes("counts.alerts")));
  assert.ok(errors.some((error) => error.includes("unknown source")));
});

test("cross validation catches a future generation timestamp", async () => {
  const docs = await documents();
  const future = new Date(NOW + 48 * 3_600_000).toISOString();
  for (const name of [
    "alerts",
    "models",
    "stories",
    "releases",
    "security",
    "measurements",
    "status",
    "manifest",
  ]) {
    docs[name].generatedAt = future;
  }
  docs.manifest.generatedAt = future;
  const errors = crossValidate(docs, NOW);
  assert.ok(errors.some((error) => error.includes("future")));
});

test("committed published data validates when present", async () => {
  const dir = join(ROOT, "data", "published");
  if (!existsSync(dir)) return;
  const result = await validatePublished(dir);
  assert.deepEqual(result.errors, []);
  assert.ok(result.docs.manifest.counts.alerts >= 0);
});
