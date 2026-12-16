#!/usr/bin/env node
/*
 * Run a TypeScript entry point with esbuild (an explicit devDependency since
 * Vite 8 no longer ships esbuild).
 * Used by the CLI and the MCP server so both reuse the real fit engine
 * instead of a copy. Bundling takes a few milliseconds and keeps Node from
 * needing a TypeScript loader at runtime.
 */
import { build } from "esbuild";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export async function loadTs(entry, { cwd = process.cwd() } = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), "aiwatch-ts-"));
  const outfile = path.join(dir, "module.mjs");
  try {
    await build({
      absWorkingDir: cwd,
      entryPoints: [path.resolve(cwd, entry)],
      outfile,
      bundle: true,
      platform: "node",
      format: "esm",
      target: "node20",
      logLevel: "silent",
    });
    return await import(pathToFileURL(outfile).href);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const entry = process.argv[2];
  if (!entry) {
    console.error("usage: node scripts/run-ts.mjs <entry.ts> [args...]");
    process.exit(1);
  }
  process.argv.splice(2, 1);
  await loadTs(entry);
}
