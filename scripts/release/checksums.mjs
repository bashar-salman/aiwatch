#!/usr/bin/env node
/*
 * SHA-256 checksums for release assets.
 *
 *   node scripts/release/checksums.mjs <dir>                 # write SHA256SUMS
 *   node scripts/release/checksums.mjs <dir> --verify        # verify it
 *   node scripts/release/checksums.mjs <dir> --require .deb,.apk,.msi,.exe
 *
 * The file uses the standard `sha256sum -c` format so a download can be
 * verified with tools every platform already has.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const CHECKSUMS_FILE = "SHA256SUMS";

export async function hashFile(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });
}

export async function listAssets(dir, { require = [] } = {}) {
  const entries = await readdir(dir);
  const files = [];
  for (const name of entries) {
    const path = join(dir, name);
    const info = await stat(path);
    if (info.isFile() && name !== CHECKSUMS_FILE) files.push(name);
  }
  files.sort();

  const errors = [];
  for (const extension of require) {
    if (!files.some((name) => name.toLowerCase().endsWith(extension.toLowerCase()))) {
      errors.push(`missing required asset: *${extension}`);
    }
  }
  return { files, errors };
}

export async function writeChecksums(dir, options = {}) {
  const { files, errors } = await listAssets(dir, options);
  if (files.length === 0) return { ok: false, errors: ["no release assets found"], count: 0 };
  if (errors.length > 0) return { ok: false, errors, count: 0 };

  const lines = [];
  for (const name of files) lines.push(`${await hashFile(join(dir, name))}  ${name}`);
  await writeFile(join(dir, CHECKSUMS_FILE), `${lines.join("\n")}\n`);
  return { ok: true, errors: [], count: files.length };
}

export async function verifyChecksums(dir) {
  let text;
  try {
    text = await readFile(join(dir, CHECKSUMS_FILE), "utf8");
  } catch {
    return { ok: false, errors: [`${CHECKSUMS_FILE} is missing`], checked: 0 };
  }

  const errors = [];
  let checked = 0;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const match = /^([a-f0-9]{64})\s{2}(.+)$/.exec(line);
    if (!match) {
      errors.push(`malformed line: ${line}`);
      continue;
    }
    const [, expected, name] = match;
    try {
      const actual = await hashFile(join(dir, name));
      checked += 1;
      if (actual !== expected) errors.push(`hash mismatch: ${name}`);
    } catch {
      errors.push(`missing file: ${name}`);
    }
  }
  if (checked === 0 && errors.length === 0) errors.push("no entries in SHA256SUMS");
  return { ok: errors.length === 0, errors, checked };
}

async function main() {
  const args = process.argv.slice(2);
  const dir = args.find((arg) => !arg.startsWith("--")) ?? "release";
  const verify = args.includes("--verify");
  const requireIndex = args.indexOf("--require");
  const require =
    requireIndex === -1 ? [] : (args[requireIndex + 1] ?? "").split(",").filter(Boolean);

  const result = verify ? await verifyChecksums(dir) : await writeChecksums(dir, { require });
  if (!result.ok) {
    console.error(verify ? "Checksum verification failed." : "Checksums not written.");
    for (const error of result.errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    verify
      ? `Verified ${result.checked} checksum(s) in ${join(dir, CHECKSUMS_FILE)}.`
      : `Wrote ${result.count} checksum(s) to ${join(dir, CHECKSUMS_FILE)}.`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
