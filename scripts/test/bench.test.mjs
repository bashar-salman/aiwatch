import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("bench measures a streamed OpenAI-compatible server", async () => {
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      let sent = 0;
      const timer = setInterval(() => {
        if (sent < 12) {
          res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "tok" } }] })}\n\n`);
          sent += 1;
        } else {
          clearInterval(timer);
          res.write(`data: ${JSON.stringify({ usage: { completion_tokens: 12 } })}\n\n`);
          res.end("data: [DONE]\n\n");
        }
      }, 15);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const out = join(mkdtempSync(join(tmpdir(), "aiwatch-bench-")), "m.json");

  const result = await new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        "scripts/bench.mjs",
        "--base-url",
        `http://127.0.0.1:${port}/v1`,
        "--model",
        "demo",
        "--model-slug",
        "demo-model",
        "--runtime",
        "ollama",
        "--quant",
        "Q4_K_M",
        "--out",
        out,
      ],
      { cwd: process.cwd() },
    );
    let stdout = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.on("close", (code) => resolve({ code, stdout }));
  });
  server.close();

  assert.equal(result.code, 0);
  assert.match(result.stdout, /labels=measurement/);
  const measurement = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(measurement.modelSlug, "demo-model");
  assert.equal(measurement.runtime, "ollama");
  assert.equal(measurement.quant, "Q4_K_M");
  assert.ok(measurement.tokensPerSec > 0);
  assert.ok(measurement.ttftMs >= 0);
  assert.equal(measurement.verified, false);
});
