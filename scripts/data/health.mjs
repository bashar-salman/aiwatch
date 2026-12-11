#!/usr/bin/env node
/*
 * Source health gate for the scheduled data refresh.
 *
 *   npm run data:health
 *
 * The pipeline keeps previous records when a source fails, so a refresh can
 * succeed while, say, GitHub is rate-limiting. This exits non-zero after the
 * data is committed, turning the workflow red so a degraded source is visible
 * instead of silent.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

export function failedSources(document) {
  return (document?.sources ?? []).filter((source) => source && source.ok === false);
}

export function healthSummary(document) {
  const sources = document?.sources ?? [];
  const failed = failedSources(document);
  return {
    total: sources.length,
    failed: failed.length,
    ok: sources.length - failed.length,
    failedIds: failed.map((source) => source.id),
  };
}

async function main() {
  const file = join(ROOT, "data", "published", "status.json");
  const document = JSON.parse(await readFile(file, "utf8"));
  const summary = healthSummary(document);
  console.log(
    `Source health: ${summary.ok}/${summary.total} healthy${
      summary.failed ? ` · failed: ${summary.failedIds.join(", ")}` : ""
    }`,
  );
  if (summary.failed > 0) {
    console.error(
      "Degraded sources kept their previous records. Investigate the pipeline log for this run.",
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
