#!/usr/bin/env node
/*
 * License audit for what actually ships.
 *
 *   node scripts/release/audit-licenses.mjs
 *
 * Scoped to production dependencies: development tooling is not distributed in
 * the web bundle or the desktop packages. Fails on a missing or non-permissive
 * license so a new runtime dependency cannot slip in unnoticed.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

export const ALLOWED_LICENSES = new Set([
  "MIT",
  "MIT-0",
  "ISC",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "0BSD",
  "Unlicense",
  "CC0-1.0",
  "BlueOak-1.0.0",
]);

/** Normalize "Apache-2.0 OR MIT" into the ids that must all be acceptable. */
export function licenseIds(value) {
  if (!value) return [];
  return value
    .split(/\s+(?:OR|AND)\s+/i)
    .map((id) => id.trim())
    .filter(Boolean);
}

export function auditLock(lock) {
  const errors = [];
  const counts = {};
  let checked = 0;

  for (const [key, entry] of Object.entries(lock.packages ?? {})) {
    if (!key || entry.dev || entry.link || !entry.version) continue;
    checked += 1;
    const name = key.slice(key.lastIndexOf("node_modules/") + "node_modules/".length);
    const ids = licenseIds(entry.license);
    if (ids.length === 0) {
      errors.push(`${name}@${entry.version}: missing license`);
      continue;
    }
    for (const id of ids) {
      counts[id] = (counts[id] ?? 0) + 1;
      if (!ALLOWED_LICENSES.has(id)) {
        errors.push(`${name}@${entry.version}: ${id} is not on the allowlist`);
      }
    }
  }

  return { ok: errors.length === 0, errors, checked, counts };
}

export async function auditProject(root = ROOT) {
  const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
  return auditLock(lock);
}

async function main() {
  const result = await auditProject();
  const summary = Object.entries(result.counts)
    .map(([id, count]) => `${id}×${count}`)
    .join(", ");
  if (!result.ok) {
    console.error("License audit failed.");
    for (const error of result.errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`License audit passed: ${result.checked} runtime packages (${summary}).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
