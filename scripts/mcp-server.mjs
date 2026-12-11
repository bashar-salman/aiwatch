#!/usr/bin/env node
/*
 * AIWatch MCP server (stdio). Exposes the model registry, the fit engine,
 * risk findings and published alerts to MCP clients such as IDEs and agents.
 *
 * Run: npm run mcp
 * Nothing is written to stdout except JSON-RPC responses.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { loadTs } from "./run-ts.mjs";
import { handleMessage, SERVER_INFO } from "./mcp-protocol.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function readJson(dir, name) {
  try {
    return JSON.parse(await readFile(path.join(dir, name), "utf8"));
  } catch {
    return null;
  }
}

const dataDir = path.join(ROOT, "data", "published");
const [engine, alerts, manifest, status, measurements, calibration] = await Promise.all([
  loadTs("src/cli/api.ts", { cwd: ROOT }),
  readJson(dataDir, "alerts.json"),
  readJson(dataDir, "manifest.json"),
  readJson(dataDir, "status.json"),
  readJson(dataDir, "measurements.json"),
  readJson(dataDir, "calibration.json"),
]);

const deps = {
  engine,
  data: { alerts, manifest, status },
  measurements: Array.isArray(measurements?.items) ? measurements.items : [],
  calibration,
};
console.error(`AIWatch MCP ${SERVER_INFO.version} ready on stdio`);

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let message;
  try {
    message = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      }) + "\n",
    );
    return;
  }
  const response = handleMessage(message, deps);
  if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
});
rl.on("close", () => process.exit(0));
