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
    calibration: {
      schemaVersion: 1,
      generatedAt: CTX.fetchedAt,
      methodologyVersion: "fit-1.2",
      summary: {
        slices: 0,
        samples: 0,
        meanErrorPct: 0,
        biasPct: 0,
        maeTps: 0,
        confidence: "C",
        coveragePct: 0,
        unresolved: 0,
      },
      runtimes: [],
      slices: [],
    },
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

test("schema accepts an accuracy slice and rejects an unsafe factor", async () => {
  const slice = {
    id: "slice:qwen-qwen3-8b:awq:vllm:nv_3060:linux",
    modelSlug: "qwen-qwen3-8b",
    modelName: "Qwen3-8B",
    quant: "AWQ 4-bit",
    runtime: "vllm",
    deviceId: "nv_3060",
    device: "GeForce RTX 3060 12GB",
    os: "linux",
    measuredTps: 51.4,
    modelledTps: 48.3,
    errorPct: 6.4,
    ratio: 1.064,
    samples: 1,
    confidence: "B",
    measurementIds: ["m:1"],
  };
  const doc = {
    schemaVersion: 1,
    generatedAt: CTX.fetchedAt,
    methodologyVersion: "fit-1.2",
    summary: {
      slices: 1,
      samples: 1,
      meanErrorPct: 6.4,
      biasPct: 6.4,
      maeTps: 3.1,
      confidence: "C",
      coveragePct: 100,
      unresolved: 0,
    },
    runtimes: [
      {
        id: "vllm",
        name: "vLLM",
        factor: 1.064,
        applied: false,
        samples: 1,
        meanErrorPct: 6.4,
        biasPct: 6.4,
        confidence: "C",
        slices: 1,
      },
    ],
    slices: [slice],
  };
  const result = await validateDocument("calibration", doc);
  assert.deepEqual(result.errors, []);
  const unsafe = {
    ...doc,
    runtimes: [{ ...doc.runtimes[0], factor: 2 }],
  };
  assert.equal((await validateDocument("calibration", unsafe)).ok, false);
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

test("cross validation keeps calibration factors inside the safe band", async () => {
  const docs = await documents();
  docs.calibration.runtimes.push({
    id: "ollama",
    name: "Ollama",
    factor: 1.4,
    applied: true,
    samples: 2,
    meanErrorPct: 0,
    biasPct: 0,
    confidence: "C",
    slices: 0,
  });
  const errors = crossValidate(docs, NOW);
  assert.ok(errors.some((error) => error.includes("safe 0.75")));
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
    "calibration",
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
