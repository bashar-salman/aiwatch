#!/usr/bin/env node
/*
 * AIWatch bench: measure a local OpenAI-compatible server and emit a
 * measurement file that matches data/measurements/submissions.json.
 *
 * Usage:
 *   npm run bench -- --base-url http://127.0.0.1:8080/v1 --model qwen3.6-35b \
 *     --model-slug qwen-qwen3-32b --runtime ollama --quant Q4_K_M
 *
 * Works with Ollama, llama.cpp server, vLLM, LM Studio and PolyStrata. The
 * prompt is fixed; tok/s is measured over the streamed decode phase.
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { platform, release } from "node:os";

const args = Object.fromEntries(
  process.argv.slice(2).flatMap((arg, index, all) => {
    if (!arg.startsWith("--")) return [];
    const key = arg.slice(2);
    const next = all[index + 1];
    return [[key, next && !next.startsWith("--") ? next : "true"]];
  }),
);

const baseUrl = (args["base-url"] || "http://127.0.0.1:8080/v1").replace(/\/$/, "");
const model = args.model || "qwen";
const modelSlug = args["model-slug"] || model;
const runtime = args.runtime || "ollama";
const quant = args.quant || "Q4_K_M";
const contextTokens = Number(args.context || 4096);
const maxTokens = Number(args.tokens || 128);
const prompt =
  args.prompt || "Explain in one sentence why memory bandwidth matters for local LLMs.";
const outFile = args.out || "measurement.json";

function sh(command) {
  try {
    return execSync(command, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function detectGpu() {
  const nvidia = sh("nvidia-smi --query-gpu=name --format=csv,noheader");
  if (nvidia) return nvidia.split("\n")[0].trim();
  const amd = sh("rocm-smi --showproductname --csv");
  const amdMatch = amd.match(/"card\d+","([^"]+)"/);
  if (amdMatch) return amdMatch[1];
  const lspci = sh("lspci");
  const vga = lspci.match(/VGA compatible controller: ([^\n]+)/);
  return vga ? vga[1].replace(/\[[^\]]+\]\s*/g, "").trim() : "CPU";
}

function detectRamGb() {
  const mem = sh("free -g | awk '/Mem:/ {print $2}'");
  const value = Number(mem);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

async function main() {
  const started = performance.now();
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens,
      temperature: 0,
      stream: true,
    }),
  });
  if (!response.ok || !response.body) {
    console.error(`bench: server answered HTTP ${response.status} at ${baseUrl}`);
    process.exit(1);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let chunks = 0;
  let usageTokens = 0;
  let firstAt = 0;
  let finishedAt = 0;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        if (json.usage?.completion_tokens) usageTokens = json.usage.completion_tokens;
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) {
          chunks += 1;
          if (!firstAt) firstAt = performance.now();
          finishedAt = performance.now();
        }
      } catch {
        /* ignore keep-alive or malformed chunks */
      }
    }
  }

  const tokens = usageTokens || chunks;
  if (!tokens || !firstAt) {
    console.error("bench: no streamed tokens received; check --model and --base-url");
    process.exit(1);
  }
  const decodeSeconds = Math.max(0.001, (finishedAt - firstAt) / 1000);
  const tokensPerSec = Number((tokens / decodeSeconds).toFixed(2));
  const ttftMs = Math.round(firstAt - started);

  const measurement = {
    id: `bench-${Date.now().toString(36)}`,
    modelSlug,
    deviceId: args["device-id"] || undefined,
    gpu: args.gpu || detectGpu(),
    os: platform() === "darwin" ? "macos" : platform() === "win32" ? "windows" : "linux",
    runtime,
    quant,
    contextTokens,
    tokensPerSec,
    ttftMs,
    submittedAt: new Date().toISOString(),
    sourceUrl: `https://github.com/bashar-salman/aiwatch#benchmarking`,
    sourceName: "AIWatch bench",
    verified: false,
    notes: `Streamed ${tokens} tokens from ${baseUrl} (${release()}, ${detectRamGb() ?? "?"} GB RAM). Fixed prompt, temperature 0.`,
  };

  writeFileSync(outFile, `${JSON.stringify(measurement, null, 2)}\n`);
  const body = [
    "### Measurement",
    "```json",
    JSON.stringify(measurement, null, 2),
    "```",
    "",
    `Ran \`npm run bench\` against \`${baseUrl}\` with model \`${model}\`.`,
  ].join("\n");
  const issue = `https://github.com/bashar-salman/aiwatch/issues/new?labels=measurement&title=${encodeURIComponent(
    `[Measurement] ${modelSlug} ${quant} ${runtime}`,
  )}&body=${encodeURIComponent(body)}`;

  console.log(`✓ ${tokensPerSec} tok/s · TTFT ${ttftMs} ms · ${tokens} tokens`);
  console.log(`  wrote ${outFile}`);
  console.log(`  open a report: ${issue}`);
}

main().catch((error) => {
  console.error(`bench: ${error.message ?? error}`);
  process.exit(1);
});
