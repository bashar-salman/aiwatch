import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  configKey,
  importFile,
  mergeMeasurements,
  parseBatch,
  validateEntry,
} from "../import-measurements.mjs";

const NOW = "2026-12-10T12:00:00.000Z";

function entry(overrides = {}) {
  return {
    id: "m:qwen-qwen3-8b:nv_4090:q4-k-m:llamacpp:2026-12",
    modelSlug: "qwen-qwen3-8b",
    deviceId: "nv_4090",
    gpu: "GeForce RTX 4090",
    os: "linux",
    runtime: "llamacpp",
    quant: "Q4_K_M",
    format: "gguf",
    contextTokens: 8192,
    tokensPerSec: 124.5,
    ttftMs: 210,
    submittedAt: NOW,
    sourceUrl: "https://github.com/bashar-salman/aiwatch/issues/1",
    sourceName: "Reviewed report",
    verified: true,
    ...overrides,
  };
}

async function workspace(existing = []) {
  const dir = await mkdtemp(join(tmpdir(), "aiwatch-import-"));
  await writeFile(
    join(dir, "submissions.json"),
    `${JSON.stringify({ schemaVersion: 1, updatedAt: NOW, items: existing }, null, 2)}\n`,
  );
  return dir;
}

test("validates a single measurement and rejects a bad field", () => {
  assert.deepEqual(validateEntry(entry(), 0), []);
  assert.ok(validateEntry(entry({ tokensPerSec: 0 }), 0).some((e) => e.includes("tokensPerSec")));
  assert.ok(validateEntry(entry({ sourceUrl: "ftp://x" }), 0).some((e) => e.includes("sourceUrl")));
  assert.ok(validateEntry(entry({ os: "beos" }), 0).some((e) => e.includes("os must be")));
});

test("a duplicate id or the same configuration is rejected without writing", () => {
  const merged = mergeMeasurements([entry()], [entry({ id: "other-id" })]);
  assert.equal(merged.ok, false);
  assert.ok(merged.errors.some((error) => error.includes("conflicts")));

  const duplicate = mergeMeasurements([entry()], [entry()]);
  assert.equal(duplicate.ok, false);
  assert.ok(duplicate.errors.some((error) => error.includes("already exists")));
});

test("rejects the whole batch when one entry is invalid", async () => {
  const dir = await workspace([entry()]);
  const before = await readFile(join(dir, "submissions.json"), "utf8");
  const file = join(dir, "batch.json");
  await writeFile(
    file,
    JSON.stringify([
      entry({ id: "m:new:valid", modelSlug: "qwen-qwen3-32b", tokensPerSec: 38 }),
      entry({ id: "m:new:invalid", modelSlug: "qwen-qwen3-32b", tokensPerSec: -1 }),
    ]),
  );

  const result = await importFile(file, { dataDir: dir });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("tokensPerSec")));
  assert.equal(await readFile(join(dir, "submissions.json"), "utf8"), before);

  const leftovers = (await readdir(dir)).filter((name) => name.endsWith(".tmp"));
  assert.deepEqual(leftovers, []);
});

test("imports a valid file, merges it and removes the temporary file", async () => {
  const dir = await workspace([entry()]);
  const file = join(dir, "batch.json");
  await writeFile(
    file,
    JSON.stringify({
      items: [
        entry({
          id: "m:qwen-qwen3-32b:nv_4090:q4-k-m:llamacpp:2026-12",
          modelSlug: "qwen-qwen3-32b",
          tokensPerSec: 37.8,
        }),
      ],
    }),
  );

  const result = await importFile(file, { dataDir: dir });
  assert.equal(result.ok, true);
  assert.equal(result.accepted, 1);
  assert.equal(result.total, 2);

  const stored = JSON.parse(await readFile(join(dir, "submissions.json"), "utf8"));
  assert.equal(stored.items.length, 2);
  assert.ok(stored.updatedAt);
  assert.deepEqual(
    (await readdir(dir)).filter((name) => name.endsWith(".tmp")),
    [],
  );
});

test("parseBatch rejects malformed input", () => {
  assert.equal(parseBatch("not json").ok, false);
  assert.equal(parseBatch('{"items": {}}').ok, false);
  assert.equal(parseBatch("[]").ok, false);
  assert.deepEqual(parseBatch(JSON.stringify([entry()])).items.length, 1);
});

test("configuration identity ignores quantization case", () => {
  assert.equal(configKey(entry({ quant: "q4_k_m" })), configKey(entry({ quant: "Q4_K_M" })));
});
