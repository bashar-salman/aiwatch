import { cp, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * Copy the committed published data into public/data so the static build can
 * fetch the latest snapshot from the same origin. The files are generated, so
 * public/data is ignored by Git.
 */

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const FROM = join(ROOT, "data", "published");
const TO = join(ROOT, "public", "data");

try {
  await readdir(FROM);
} catch {
  console.log("sync-data: no published data yet; using the bundled fallback");
  process.exit(0);
}

await mkdir(TO, { recursive: true });
await cp(FROM, TO, { recursive: true });
console.log(`sync-data: copied published data to ${TO}`);
