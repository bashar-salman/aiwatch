import assert from "node:assert/strict";
import { test } from "node:test";
import { failedSources, healthSummary } from "../health.mjs";

const doc = {
  sources: [
    { id: "huggingface", ok: true },
    { id: "github", ok: false, error: "HTTP 403" },
    { id: "hacker-news", ok: true },
  ],
};

test("failedSources returns only degraded sources", () => {
  assert.deepEqual(
    failedSources(doc).map((source) => source.id),
    ["github"],
  );
  assert.deepEqual(failedSources(undefined), []);
});

test("healthSummary counts healthy and failed sources", () => {
  assert.deepEqual(healthSummary(doc), {
    total: 3,
    failed: 1,
    ok: 2,
    failedIds: ["github"],
  });
  assert.deepEqual(healthSummary({ sources: [{ id: "a", ok: true }] }), {
    total: 1,
    failed: 0,
    ok: 1,
    failedIds: [],
  });
});
