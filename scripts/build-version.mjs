/*
 * Write dist/version.json so installed copies can ask the site whether a newer
 * release exists without fetching the full GitHub API.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const payload = {
  version: pkg.version,
  releasedAt: new Date().toISOString().slice(0, 10),
};
mkdirSync("dist", { recursive: true });
writeFileSync("dist/version.json", `${JSON.stringify(payload, null, 2)}\n`);
console.log(`build-version: ${payload.version}`);
