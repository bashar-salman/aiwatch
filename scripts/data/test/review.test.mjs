import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { listReview, summarize, verifyMeasurement } from "../review-measurements.mjs";

const NOW = "2026-12-10T12:00:00.000Z";

function entry(overrides = {}) {
  return {
    id: "m:qwen-qwen3-8b:nv_4090:q4-k-m:llamacpp",
    modelSlug: "qwen-qwen3-8b",
    deviceId: "nv_4090",
    gpu: "GeForce RTX 4090",
    os: "linux",
    runtime: "llamacpp",
    quant: "Q4_K_M",
    format: "gguf",
    contextTokens: 8192,
    tokensPerSec: 124.5,
    submittedAt: NOW,
    sourceUrl: "https://example.test/report",
    sourceName: "Community report",
    verified: false,
    ...overrides,
  };
}

async function workspace(items) {
  const dir = await mkdtemp(join(tmpdir(), "aiwatch-review-"));
  await writeFile(
    join(dir, "submissions.json"),
    `${JSON.stringify({ schemaVersion: 1, updatedAt: NOW, items }, null, 2)}\n`,
  );
  return dir;
}

test("summarizes pending reports", () => {
  const summary = summarize([entry(), entry({ id: "a", verified: true })]);
  assert.equal(summary.total, 2);
  assert.equal(summary.verified, 1);
  assert.equal(summary.unverified, 1);
  assert.equal(summary.pending.length, 1);
});

test("verifies an existing report and raises confidence to A", async () => {
  const dir = await workspace([entry()]);
  const result = await verifyMeasurement(entry().id, dir);
  assert.equal(result.ok, true);
  assert.equal(result.already, false);

  const stored = JSON.parse(await readFile(join(dir, "submissions.json"), "utf8"));
  assert.equal(stored.items[0].verified, true);
  assert.equal(stored.items[0].confidence, "A");
  assert.notEqual(stored.updatedAt, NOW);
  assert.deepEqual(
    (await readdir(dir)).filter((name) => name.endsWith(".tmp")),
    [],
  );
});

test("an unknown id fails and writes nothing", async () => {
  const dir = await workspace([entry()]);
  const before = await readFile(join(dir, "submissions.json"), "utf8");
  const result = await verifyMeasurement("does-not-exist", dir);
  assert.equal(result.ok, false);
  assert.ok(result.error.includes("unknown measurement"));
  assert.equal(await readFile(join(dir, "submissions.json"), "utf8"), before);
});

test("verifying twice is idempotent", async () => {
  const dir = await workspace([entry()]);
  await verifyMeasurement(entry().id, dir);
  const again = await verifyMeasurement(entry().id, dir);
  assert.equal(again.ok, true);
  assert.equal(again.already, true);
});

test("listReview reports counts from disk", async () => {
  const dir = await workspace([entry(), entry({ id: "b", verified: true })]);
  const summary = await listReview(dir);
  assert.equal(summary.total, 2);
  assert.equal(summary.unverified, 1);
});
