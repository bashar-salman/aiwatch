import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMeasurementAlerts, normalizeMeasurements } from "../measurements.mjs";

const NOW = "2026-12-09T12:00:00.000Z";

function base(overrides = {}) {
  return {
    modelSlug: "qwen-qwen3-8b",
    gpu: "GeForce RTX 4090",
    os: "linux",
    runtime: "llamacpp",
    quant: "Q4_K_M",
    contextTokens: 8192,
    tokensPerSec: 120.4,
    submittedAt: "2026-12-01T10:00:00.000Z",
    sourceUrl: "https://example.test/report",
    sourceName: "Community report",
    verified: false,
    ...overrides,
  };
}

test("normalizeMeasurements drops incomplete records and assigns confidence from verified", () => {
  const items = normalizeMeasurements(
    {
      items: [
        base({ id: "unverified" }),
        base({ id: "verified", verified: true, confidence: "B", quant: "Q5_K_M" }),
        base({ id: "missing-source", sourceUrl: "" }),
        base({ id: "bad-speed", tokensPerSec: 0 }),
        base({ id: "missing-quant", quant: "" }),
      ],
    },
    { generatedAt: NOW },
  );

  assert.equal(items.length, 2);
  const byId = Object.fromEntries(items.map((item) => [item.id, item]));
  assert.equal(byId.unverified.confidence, "B");
  assert.equal(byId.verified.confidence, "A");
  assert.equal(byId.verified.verified, true);
});

test("normalizeMeasurements keeps the newest report per matching configuration", () => {
  const items = normalizeMeasurements(
    {
      items: [
        base({ id: "old", submittedAt: "2026-11-01T10:00:00.000Z", tokensPerSec: 90 }),
        base({ id: "new", submittedAt: "2026-12-02T10:00:00.000Z", tokensPerSec: 130 }),
      ],
    },
    { generatedAt: NOW },
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].id, "new");
  assert.equal(items[0].tokensPerSec, 130);
});

test("normalizeMeasurements clamps context and derives a stable id", () => {
  const [item] = normalizeMeasurements(
    { items: [base({ id: "", contextTokens: 100 })] },
    { generatedAt: NOW },
  );
  assert.equal(item.contextTokens, 512);
  assert.match(item.id, /^m:qwen-qwen3-8b:geforce-rtx-4090/);
  assert.equal(item.os, "linux");
});

test("buildMeasurementAlerts produces alert records with provenance", () => {
  const [measurement] = normalizeMeasurements(
    { items: [base({ id: "verified", verified: true })] },
    { generatedAt: NOW },
  );
  const [alert] = buildMeasurementAlerts([measurement], NOW);

  assert.equal(alert.kind, "measurement");
  assert.equal(alert.sourceId, "community-measurements");
  assert.match(alert.title, /120.4 tok\/s/);
  assert.equal(alert.publishedAt, measurement.submittedAt);
  assert.equal(alert.provenance.confidence, "A");
  assert.equal(alert.provenance.verifiedAt, NOW);
});

test("buildMeasurementAlerts adds the measured-vs-modelled error when calibrated", () => {
  const [measurement] = normalizeMeasurements(
    { items: [base({ id: "verified", verified: true })] },
    { generatedAt: NOW },
  );
  const [alert] = buildMeasurementAlerts([measurement], NOW, [
    { measurementIds: [measurement.id], errorPct: 12.34 },
  ]);

  assert.match(alert.summary, /model error \+12\.3%/);
});
