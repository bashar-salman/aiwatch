#!/usr/bin/env node
/*
 * Reviewer tool for community measurements.
 *
 *   npm run data:review                 # list reports awaiting verification
 *   npm run data:review -- --verify <id> # mark one as verified, atomically
 *
 * Marking verified raises confidence to A, so only do it after checking the
 * source URL. Unknown ids fail without touching the file.
 */
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

async function readDocument(dataDir) {
  const file = join(dataDir, "submissions.json");
  const doc = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(doc.items)) throw new Error(`${file} has no items array`);
  return { file, doc };
}

export function summarize(items) {
  const verified = items.filter((item) => item.verified).length;
  return {
    total: items.length,
    verified,
    unverified: items.length - verified,
    pending: items.filter((item) => !item.verified),
  };
}

export async function listReview(dataDir) {
  const { doc } = await readDocument(dataDir);
  return summarize(doc.items);
}

/** Verify one report. Returns a result instead of exiting so it can be tested. */
export async function verifyMeasurement(id, dataDir) {
  const { file, doc } = await readDocument(dataDir);
  const index = doc.items.findIndex((item) => item.id === id);
  if (index === -1) {
    return { ok: false, error: `unknown measurement id: ${id}` };
  }
  const item = doc.items[index];
  if (item.verified) {
    return { ok: true, already: true, item };
  }

  const verified = { ...item, verified: true, confidence: "A" };
  doc.items[index] = verified;
  doc.updatedAt = new Date().toISOString();
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(doc, null, 2)}\n`);
  await rename(temp, file);
  return { ok: true, already: false, item: verified };
}

async function main() {
  const args = process.argv.slice(2);
  const dataDir = join(ROOT, "data", "measurements");

  if (args[0] === "--verify") {
    const id = args[1];
    if (!id) {
      console.error("usage: npm run data:review -- --verify <id>");
      process.exitCode = 1;
      return;
    }
    try {
      const result = await verifyMeasurement(id, dataDir);
      if (!result.ok) {
        console.error(`error: ${result.error}. Nothing was written.`);
        process.exitCode = 1;
        return;
      }
      console.log(
        result.already
          ? `Already verified: ${id}`
          : `Verified ${id} (confidence A). Run npm run data:update to publish.`,
      );
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
    return;
  }

  const summary = await listReview(dataDir);
  console.log(
    `Measurements: ${summary.total} total · ${summary.verified} verified · ${summary.unverified} awaiting review`,
  );
  if (summary.pending.length === 0) {
    console.log("Nothing to review.");
    return;
  }
  console.log(`\n${"ID".padEnd(52)}${"Model".padEnd(24)}${"Device".padEnd(22)}Runtime`);
  for (const item of summary.pending) {
    console.log(
      `${item.id.slice(0, 51).padEnd(52)}${String(item.modelSlug).slice(0, 23).padEnd(24)}${String(
        item.gpu,
      )
        .slice(0, 21)
        .padEnd(22)}${item.runtime}`,
    );
  }
  console.log("\nVerify after checking the source: npm run data:review -- --verify <id>");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
