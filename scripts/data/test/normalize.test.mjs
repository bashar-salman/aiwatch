import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  buildAlerts,
  buildManifest,
  buildStatus,
  normalizeAdvisories,
  normalizeModels,
  normalizeReleases,
  normalizeStories,
  retain,
} from "../normalize.mjs";

const NOW = Date.parse("2026-12-08T12:00:00.000Z");
const CTX = {
  fetchedAt: "2026-12-08T12:00:00.000Z",
  verifiedAt: "2026-12-08T12:00:00.000Z",
};

async function fixture(name) {
  return JSON.parse(await readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
}

const [hf, hn, gh, advisories] = await Promise.all([
  fixture("hf-models.json"),
  fixture("hn-stories.json"),
  fixture("gh-releases.json"),
  fixture("advisories.json"),
]);

test("normalizeModels filters adapters and stale entries and adds provenance", () => {
  const models = normalizeModels(hf, CTX, NOW);

  assert.equal(models.length, 2);
  assert.deepEqual(
    models.map((model) => model.id),
    ["Qwen/Qwen4-35B-A3B", "meta/Llama-4-8B"],
  );
  assert.equal(models[0].url, "https://huggingface.co/Qwen/Qwen4-35B-A3B");
  assert.equal(models[0].likes, 412);
  assert.equal(models[0].provenance.confidence, "A");
  assert.equal(models[0].provenance.sourceId, "huggingface");
  assert.equal(models[0].provenance.fetchedAt, CTX.fetchedAt);
  assert.ok(models[0].tags.includes("model") === false);
  assert.ok(models[0].tags.includes("code"));
});

test("normalizeStories handles missing URLs and drops empty or stale titles", () => {
  const stories = normalizeStories(hn, CTX, NOW);

  assert.equal(stories.length, 2);
  assert.equal(stories[0].id, "41001");
  assert.equal(stories[0].host, "example.com");
  assert.equal(stories[0].provenance.confidence, "B");
  assert.equal(stories[1].id, "41002");
  assert.equal(stories[1].url, "https://news.ycombinator.com/item?id=41002");
  assert.equal(stories[1].host, "news.ycombinator.com");
});

test("normalizeReleases excludes drafts, prereleases and old releases", () => {
  const releases = normalizeReleases(
    gh,
    { repo: "ggml-org/llama.cpp", label: "llama.cpp" },
    CTX,
    NOW,
  );

  assert.equal(releases.length, 2);
  assert.equal(releases[0].tag, "b5000");
  assert.equal(releases[0].summary, "Faster quantized KV cache and a long-context fix.");
  assert.equal(releases[0].provenance.sourceId, "github:ggml-org/llama.cpp");
  assert.ok(releases.every((release) => release.repo === "ggml-org/llama.cpp"));

  const withPrerelease = normalizeReleases(
    gh,
    { repo: "ggml-org/llama.cpp", label: "llama.cpp", includePrerelease: true },
    CTX,
    NOW,
  );
  assert.equal(withPrerelease.length, 3);
  assert.ok(withPrerelease.some((release) => release.tag === "rc"));
});

test("normalizeAdvisories keeps only AI-relevant, recent advisories", () => {
  const items = normalizeAdvisories(advisories, CTX, NOW);

  assert.equal(items.length, 2);
  assert.deepEqual(
    items.map((item) => item.id),
    ["GHSA-test-1111-aaaa", "GHSA-test-2222-bbbb"],
  );
  assert.equal(items[0].severity, "high");
  assert.deepEqual(items[0].packages, ["transformers"]);
  assert.equal(items[0].provenance.sourceId, "github-advisories");
});

test("retain keeps only items inside the window", () => {
  const items = [
    { id: "a", createdAt: "2026-12-08T00:00:00.000Z" },
    { id: "b", createdAt: "2025-01-01T00:00:00.000Z" },
  ];
  assert.deepEqual(
    retain(items, "createdAt", 30, NOW).map((item) => item.id),
    ["a"],
  );
});

test("buildAlerts creates sorted, deduplicated alerts with provenance", () => {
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

  assert.equal(alerts.length, 8);
  assert.equal(new Set(alerts.map((alert) => alert.id)).size, alerts.length);
  assert.deepEqual(
    alerts.map((alert) => alert.publishedAt),
    [...alerts.map((alert) => alert.publishedAt)].sort((a, b) => Date.parse(b) - Date.parse(a)),
  );
  for (const alert of alerts) {
    assert.ok(["model", "news", "release", "security"].includes(alert.kind));
    assert.ok(alert.url.startsWith("http"));
    assert.equal(alert.provenance.sourceId, alert.sourceId);
    assert.ok(alert.provenance.verifiedAt);
  }
  assert.ok(alerts.some((alert) => alert.kind === "security"));
});

test("buildManifest and buildStatus agree on counts and freshness", () => {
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
    { id: "huggingface", name: "Hugging Face", ok: true, count: models.length },
    { id: "hacker-news", name: "Hacker News", ok: true, count: stories.length },
    {
      id: "github:ggml-org/llama.cpp",
      name: "GitHub · llama.cpp",
      ok: true,
      count: releases.length,
    },
    { id: "github-advisories", name: "GitHub Advisories", ok: true, count: security.length },
  ];

  const manifest = buildManifest({
    generatedAt: CTX.fetchedAt,
    counts: {
      alerts: alerts.length,
      models: models.length,
      stories: stories.length,
      releases: releases.length,
      security: security.length,
    },
    sources,
    retentionDays: 30,
  });
  const status = buildStatus({
    generatedAt: CTX.fetchedAt,
    sources,
    items: [{ items: models }, { items: stories }, { items: releases }, { items: security }],
    now: NOW,
  });

  assert.equal(manifest.counts.alerts, 8);
  assert.equal(manifest.sources.length, 4);
  assert.equal(status.sources.length, 4);
  assert.equal(status.freshness.stale, false);
  assert.ok(status.freshness.newestItemAt);
  assert.ok(status.freshness.oldestItemAt);
});
