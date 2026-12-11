#!/usr/bin/env node
/*
 * Refuse to publish a tag that does not match the shipped version.
 *
 *   node scripts/release/check-tag.mjs v2.0.0
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

export function checkTag(tag, version) {
  const normalized = String(tag ?? "")
    .trim()
    .replace(/^v/, "");
  if (!normalized) return { ok: false, error: "tag is empty" };
  if (normalized !== version) {
    return { ok: false, error: `tag v${normalized} does not match package version ${version}` };
  }
  return { ok: true, version };
}

async function main() {
  const tag = process.argv[2];
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
  const result = checkTag(tag, pkg.version);
  if (!result.ok) {
    console.error(`Release tag check failed: ${result.error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`Tag v${result.version} matches package.json.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
