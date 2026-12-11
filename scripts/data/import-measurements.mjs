#!/usr/bin/env node
/*
 * Bulk import for reviewed measurements.
 *
 *   npm run data:import -- path/to/measurements.json
 *
 * The whole file is validated before anything is written: schema, duplicates
 * inside the file and conflicts with existing submissions. If one entry is
 * invalid the import is rejected and data/measurements/submissions.json is
 * left untouched. This runs offline; publishing is still
 * `npm run data:update`.
 */
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const OSES = ["linux", "windows", "macos", "android"];
const FORMATS = ["gguf", "safetensors", "mlx", "awq", "gptq", "fp8"];
const MAX_ITEMS = 300;

function text(value, min, max) {
  return typeof value === "string" && value.trim().length >= min && value.length <= max;
}

function number(value, min, max) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function isIso(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** The identity of a configuration: one measurement per model/quant/runtime/device/OS. */
export function configKey(item) {
  return [
    item.modelSlug,
    String(item.quant).toLowerCase(),
    item.runtime,
    item.deviceId ?? item.gpu,
    item.os,
  ].join("|");
}

export function validateEntry(item, index) {
  const errors = [];
  const at = `item ${index + 1}`;
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return [`${at}: must be an object`];
  }
  if (!text(item.id, 3, 120)) errors.push(`${at}: id must be 3-120 characters`);
  if (!text(item.modelSlug, 2, 120)) errors.push(`${at}: modelSlug is required`);
  if (!text(item.gpu, 2, 120)) errors.push(`${at}: gpu is required`);
  if (!OSES.includes(item.os)) errors.push(`${at}: os must be one of ${OSES.join(", ")}`);
  if (!text(item.runtime, 1, 40)) errors.push(`${at}: runtime is required`);
  if (!text(item.quant, 1, 40)) errors.push(`${at}: quant is required`);
  if (item.format !== undefined && !FORMATS.includes(item.format)) {
    errors.push(`${at}: format must be one of ${FORMATS.join(", ")}`);
  }
  if (item.deviceId !== undefined && !text(item.deviceId, 2, 80)) {
    errors.push(`${at}: deviceId must be 2-80 characters when present`);
  }
  if (!Number.isInteger(item.contextTokens) || !number(item.contextTokens, 512, 2_000_000)) {
    errors.push(`${at}: contextTokens must be an integer between 512 and 2000000`);
  }
  if (!number(item.tokensPerSec, 0.1, 10_000)) {
    errors.push(`${at}: tokensPerSec must be between 0.1 and 10000`);
  }
  if (item.ttftMs !== undefined && !number(item.ttftMs, 1, 600_000)) {
    errors.push(`${at}: ttftMs must be between 1 and 600000`);
  }
  if (item.memoryUsedGb !== undefined && !number(item.memoryUsedGb, 0, 10_000)) {
    errors.push(`${at}: memoryUsedGb must be between 0 and 10000`);
  }
  if (!isIso(item.submittedAt)) errors.push(`${at}: submittedAt must be an ISO date`);
  if (!isUrl(item.sourceUrl)) errors.push(`${at}: sourceUrl must be an http(s) URL`);
  if (!text(item.sourceName, 1, 120)) errors.push(`${at}: sourceName is required`);
  if (typeof item.verified !== "boolean") errors.push(`${at}: verified must be a boolean`);
  if (item.notes !== undefined && !text(item.notes, 0, 600)) {
    errors.push(`${at}: notes must be at most 600 characters`);
  }
  return errors;
}

/**
 * Validate and merge a batch. Pure: no file is written. Returns either every
 * error or the merged document.
 */
export function mergeMeasurements(existing, incoming) {
  const errors = [];
  const ids = new Set(existing.map((item) => item.id));
  const keys = new Set(existing.map(configKey));
  const accepted = [];

  incoming.forEach((item, index) => {
    const entryErrors = validateEntry(item, index);
    if (entryErrors.length > 0) {
      errors.push(...entryErrors);
      return;
    }
    if (ids.has(item.id)) {
      errors.push(`item ${index + 1}: id ${item.id} already exists`);
    }
    if (keys.has(configKey(item))) {
      errors.push(`item ${index + 1}: ${configKey(item)} conflicts with an existing report`);
    }
    if (ids.has(item.id) || keys.has(configKey(item))) return;
    ids.add(item.id);
    keys.add(configKey(item));
    accepted.push(item);
  });

  if (errors.length > 0) return { ok: false, errors };
  if (existing.length + accepted.length > MAX_ITEMS) {
    return { ok: false, errors: [`batch would exceed ${MAX_ITEMS} stored measurements`] };
  }
  return { ok: true, errors: [], items: [...existing, ...accepted], accepted };
}

export function parseBatch(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ["file is not valid JSON"], items: [] };
  }
  const items = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(items)) {
    return {
      ok: false,
      errors: ['expected an array or an object with an "items" array'],
      items: [],
    };
  }
  if (items.length === 0)
    return { ok: false, errors: ["file contains no measurements"], items: [] };
  return { ok: true, errors: [], items };
}

export async function importFile(file, options = {}) {
  const dataDir = options.dataDir ?? join(ROOT, "data", "measurements");
  const target = join(dataDir, "submissions.json");
  const raw = await readFile(file, "utf8");
  const batch = parseBatch(raw);
  if (!batch.ok) return { ok: false, errors: batch.errors, accepted: 0 };

  let existing = { schemaVersion: 1, updatedAt: new Date().toISOString(), items: [] };
  try {
    existing = JSON.parse(await readFile(target, "utf8"));
  } catch {
    /* first import */
  }

  const merged = mergeMeasurements(existing.items ?? [], batch.items);
  if (!merged.ok) return { ok: false, errors: merged.errors, accepted: 0 };

  const doc = {
    ...existing,
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    items: merged.items,
  };
  const temp = `${target}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(doc, null, 2)}\n`);
  await rename(temp, target);
  return { ok: true, errors: [], accepted: merged.accepted.length, total: merged.items.length };
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: npm run data:import -- path/to/measurements.json");
    process.exitCode = 1;
    return;
  }
  const result = await importFile(file);
  if (!result.ok) {
    console.error("Import rejected. Nothing was written.");
    for (const error of result.errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Imported ${result.accepted} measurement(s); ${result.total} stored. Run npm run data:update to publish.`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
