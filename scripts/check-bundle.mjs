import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";

/*
 * Guard the first-paint payload. Route-level code splitting keeps the entry
 * small; this check fails CI if a change ships too much JavaScript or CSS.
 */

// 140 KB was the React 18 budget. React 19 raises the runtime floor by ~20 KB
// gzip (a bare createRoot app measures 67.7 KB vs ~48 KB on 18), so the budget
// moved to 170 KB as part of that upgrade — not because the app grew.
const MAX_TOTAL_KB = 170;
const distDir = resolve("dist");
const html = readFileSync(resolve(distDir, "index.html"), "utf8");
const assetPaths = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(
  (match) => match[1],
);

if (assetPaths.length === 0) {
  console.error("check:bundle — no JS or CSS assets referenced by dist/index.html");
  process.exit(1);
}

let total = 0;
const rows = [];

for (const assetPath of assetPaths) {
  const file = resolve(distDir, assetPath.replace(/^\.\//, ""));
  const raw = readFileSync(file);
  const gzip = gzipSync(raw);
  total += gzip.length;
  rows.push({
    file: assetPath,
    raw: (raw.length / 1024).toFixed(1),
    gzip: (gzip.length / 1024).toFixed(1),
  });
}

const totalKb = total / 1024;
console.table(rows);
console.log(`First-paint payload: ${totalKb.toFixed(1)} KB gzip (budget ${MAX_TOTAL_KB} KB)`);

if (totalKb > MAX_TOTAL_KB) {
  console.error(`check:bundle — over budget by ${(totalKb - MAX_TOTAL_KB).toFixed(1)} KB`);
  process.exit(1);
}

console.log("check:bundle — within budget");
