import assert from "node:assert/strict";
import { test } from "node:test";
import { handleMessage, SERVER_INFO, TOOLS } from "../mcp-protocol.mjs";

const engine = {
  listModels: (args) => [{ slug: "qwen-qwen3-32b", query: args.query ?? null }],
  listDevices: () => ({ presets: [{ id: "nv_4090" }], gpus: [{ id: "nv_4090" }] }),
  buildHardware: (device, overrides) => ({ device, overrides }),
  buildPreferences: (overrides) => ({ task: overrides.task ?? "coding" }),
  fit: (hardware, preferences, limit) => ({ hardware, preferences, limit, recommendations: [] }),
  riskFor: (slug) => ({ slug, level: "low", findings: [], safeFormats: true }),
};

const data = {
  alerts: {
    generatedAt: "2026-12-09T12:00:00.000Z",
    items: [
      {
        id: "security:a",
        kind: "security",
        title: "Advisory",
        url: "https://example.test/a",
        summary: "Fix",
        publishedAt: "2026-12-09T10:00:00.000Z",
        tags: ["security"],
      },
      {
        id: "release:b",
        kind: "release",
        title: "Release",
        url: "https://example.test/b",
        summary: "New",
        publishedAt: "2026-12-09T09:00:00.000Z",
        tags: ["release"],
      },
    ],
  },
  manifest: {
    generatedAt: "2026-12-09T12:00:00.000Z",
    counts: { alerts: 2 },
    staleAfterHours: 24,
    retentionDays: 30,
    sources: [{ id: "huggingface", ok: true }],
  },
  status: { sources: [{ id: "huggingface", ok: true }] },
};

const call = (method, params = {}, id = 1) =>
  handleMessage({ jsonrpc: "2.0", id, method, params }, { engine, data });

test("initialize advertises tools and server info", () => {
  const response = call("initialize");
  assert.equal(response.id, 1);
  assert.equal(response.result.protocolVersion, "2024-11-05");
  assert.deepEqual(response.result.capabilities, { tools: {} });
  assert.deepEqual(response.result.serverInfo, SERVER_INFO);
});

test("tools/list returns unique tool names", () => {
  const response = call("tools/list");
  const names = response.result.tools.map((tool) => tool.name);
  assert.equal(names.length, TOOLS.length);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.includes("fit_hardware"));
  assert.ok(names.includes("latest_alerts"));
});

test("notifications are not answered and unknown methods fail", () => {
  assert.equal(
    handleMessage({ jsonrpc: "2.0", method: "notifications/initialized" }, { engine, data }),
    null,
  );
  const response = call("bogus/method");
  assert.equal(response.error.code, -32601);
});

test("tools/call routes registry, alerts and status queries", () => {
  const models = call("tools/call", { name: "list_models", arguments: { query: "qwen" } });
  assert.equal(JSON.parse(models.result.content[0].text)[0].slug, "qwen-qwen3-32b");

  const alerts = call("tools/call", { name: "latest_alerts", arguments: { kind: "security" } });
  const alertResult = JSON.parse(alerts.result.content[0].text);
  assert.equal(alertResult.count, 1);
  assert.equal(alertResult.items[0].id, "security:a");

  const status = call("tools/call", { name: "data_status", arguments: {} });
  const statusResult = JSON.parse(status.result.content[0].text);
  assert.equal(statusResult.counts.alerts, 2);
  assert.equal(statusResult.sources[0].id, "huggingface");
});

test("fit_hardware maps arguments into the engine", () => {
  const response = call("tools/call", {
    name: "fit_hardware",
    arguments: { device: "nv_4090", task: "coding", limit: 5, unified: false },
  });
  const result = JSON.parse(response.result.content[0].text);
  assert.equal(result.hardware.device, "nv_4090");
  assert.equal(result.hardware.overrides.unified, false);
  assert.equal(result.preferences.task, "coding");
  assert.equal(result.limit, 5);
});

test("model_risk reports a missing slug as a tool error", () => {
  const response = call("tools/call", { name: "model_risk", arguments: {} });
  assert.equal(response.result.isError, true);
  assert.match(response.result.content[0].text, /slug is required/);
});

test("unknown tools return an invalid-params error", () => {
  const response = call("tools/call", { name: "nope", arguments: {} });
  assert.equal(response.error.code, -32602);
});
