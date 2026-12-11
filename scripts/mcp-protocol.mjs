/*
 * Minimal Model Context Protocol server logic (JSON-RPC 2.0 over stdio).
 * Kept free of I/O so it can be tested with a fake engine.
 *
 * Spec: https://modelcontextprotocol.io/specification/2024-11-05
 */
export const SERVER_INFO = { name: "aiwatch", version: "1.1.0" };
export const PROTOCOL_VERSION = "2024-11-05";

const TASK_ENUM = ["chat", "coding", "rag", "agents", "reasoning", "multilingual", "vision"];
const KIND_ENUM = ["model", "story", "release", "security", "measurement"];

export const TOOLS = [
  {
    name: "list_models",
    description:
      "Search the AIWatch model registry by name, vendor, task, openness or commercial license.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Free-text search across name, vendor, family and tags.",
        },
        vendor: { type: "string", description: "Exact vendor name, for example Alibaba Qwen." },
        task: { type: "string", enum: TASK_ENUM },
        openness: { type: "string", enum: ["open_weights", "proprietary"] },
        commercialOnly: { type: "boolean" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "fit_hardware",
    description:
      "Rank local models for a machine using the AIWatch fit engine. Returns memory, speed range, quality and verdict per model.",
    inputSchema: {
      type: "object",
      properties: {
        device: {
          type: "string",
          description: "Hardware preset or GPU id. Use list_devices to discover ids.",
        },
        ramGb: { type: "number", minimum: 1 },
        vramGb: { type: "number", minimum: 0 },
        gpuCount: { type: "integer", minimum: 1 },
        unified: { type: "boolean" },
        os: { type: "string", enum: ["linux", "windows", "macos", "android"] },
        storageFreeGb: { type: "number", minimum: 0 },
        task: { type: "string", enum: TASK_ENUM },
        contextTokens: { type: "integer", minimum: 512 },
        concurrency: { type: "integer", minimum: 1 },
        qualityVsSpeed: { type: "number", minimum: 0, maximum: 1 },
        commercialUse: { type: "boolean" },
        maxDownloadGb: { type: "number", minimum: 1 },
        runtime: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 25, default: 10 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "model_risk",
    description:
      "Explain the security and license risk findings for one model, including weight-file format safety.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Model slug, for example qwen-qwen3-32b." },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "latest_alerts",
    description:
      "Read the latest published AIWatch alerts (models, stories, releases and security advisories).",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: KIND_ENUM },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_measurements",
    description:
      "List reviewed community hardware measurements (tokens/sec, TTFT) and their confidence, optionally filtered by model or device.",
    inputSchema: {
      type: "object",
      properties: {
        modelSlug: { type: "string", description: "Model slug, for example qwen-qwen3-8b." },
        device: {
          type: "string",
          description: "GPU id or part of the GPU name, for example nv_4090.",
        },
        limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "fit_accuracy",
    description:
      "Report how close modelled speeds are to reviewed measurements (mean error, bias, samples, confidence) and the runtime calibration factors applied to fit estimates.",
    inputSchema: {
      type: "object",
      properties: {
        modelSlug: { type: "string", description: "Only slices for this model slug." },
        runtime: {
          type: "string",
          description: "Only slices for this runtime, for example ollama.",
        },
        limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "measurement_coverage",
    description:
      "Report measurement coverage: measured, modelled and no-data configurations across hardware presets, the highest-impact gaps with a run command, and the accuracy summary. Returns JSON or Markdown.",
    inputSchema: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["json", "markdown"], default: "json" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "data_status",
    description: "Report snapshot freshness, record counts and per-source health.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_devices",
    description: "List hardware preset ids and GPU/CPU ids accepted by fit_hardware.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

const ok = (id, result) => ({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id, code, message) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
});
const text = (value) => ({
  content: [
    {
      type: "text",
      text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
    },
  ],
});
const toolError = (id, error) =>
  ok(id, {
    content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
    isError: true,
  });

function numberOrUndefined(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function latestAlerts(data, args) {
  const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
  const items = (data?.alerts?.items ?? [])
    .filter((item) => !args.kind || item.kind === args.kind)
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      url: item.url,
      summary: item.summary,
      publishedAt: item.publishedAt,
      tags: item.tags ?? [],
    }));
  return { generatedAt: data?.alerts?.generatedAt ?? null, count: items.length, items };
}

function dataStatus(data) {
  const manifest = data?.manifest ?? null;
  return {
    generatedAt: manifest?.generatedAt ?? null,
    staleAfterHours: manifest?.staleAfterHours ?? null,
    retentionDays: manifest?.retentionDays ?? null,
    counts: manifest?.counts ?? null,
    sources: manifest?.sources ?? [],
    health: data?.status?.sources ?? [],
  };
}

function callTool(id, params, { engine, data, measurements = [], calibration = null }) {
  const name = params?.name;
  const args = params?.arguments && typeof params.arguments === "object" ? params.arguments : {};
  try {
    switch (name) {
      case "list_models":
        return ok(id, text(engine.listModels(args)));
      case "list_devices":
        return ok(id, text(engine.listDevices()));
      case "fit_hardware": {
        const hardware = engine.buildHardware(args.device, {
          ramGb: numberOrUndefined(args.ramGb),
          vramGb: numberOrUndefined(args.vramGb),
          gpuCount: numberOrUndefined(args.gpuCount),
          unified: typeof args.unified === "boolean" ? args.unified : undefined,
          os: args.os,
          storageFreeGb: numberOrUndefined(args.storageFreeGb),
        });
        const preferences = engine.buildPreferences({
          task: args.task,
          contextTokens: numberOrUndefined(args.contextTokens),
          concurrency: numberOrUndefined(args.concurrency),
          qualityVsSpeed: numberOrUndefined(args.qualityVsSpeed),
          commercialUse: typeof args.commercialUse === "boolean" ? args.commercialUse : undefined,
          maxDownloadGb: numberOrUndefined(args.maxDownloadGb),
          runtime: args.runtime,
        });
        return ok(
          id,
          text(
            engine.fit(hardware, preferences, numberOrUndefined(args.limit), measurements, {
              calibration,
            }),
          ),
        );
      }
      case "fit_accuracy": {
        if (!calibration) throw new Error("calibration data is not available");
        return ok(
          id,
          text(
            engine.calibrationSummary(calibration, {
              modelSlug: args.modelSlug,
              runtime: args.runtime,
              limit: numberOrUndefined(args.limit),
            }),
          ),
        );
      }
      case "measurement_coverage": {
        const limit = numberOrUndefined(args.limit);
        if (args.format === "markdown") {
          return ok(id, text(engine.reportMarkdown(calibration, measurements, { limit })));
        }
        return ok(id, text(engine.coverageReport(calibration, measurements, { limit })));
      }
      case "list_measurements":
        return ok(
          id,
          text(
            engine.listMeasurements(measurements, {
              modelSlug: args.modelSlug,
              device: args.device,
              limit: numberOrUndefined(args.limit),
            }),
          ),
        );
      case "model_risk":
        if (!args.slug) throw new Error("slug is required");
        return ok(id, text(engine.riskFor(args.slug)));
      case "latest_alerts":
        return ok(id, text(latestAlerts(data, args)));
      case "data_status":
        return ok(id, text(dataStatus(data)));
      default:
        return fail(id, -32602, `Unknown tool: ${String(name)}`);
    }
  } catch (error) {
    return toolError(id, error);
  }
}

export function handleMessage(message, deps = {}) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    return fail(null, -32600, "Invalid Request");
  }
  const { id, method, params = {} } = message;
  if (typeof method !== "string") return fail(id, -32600, "Invalid Request");
  if (method.startsWith("notifications/")) return null;
  if (method === "initialize") {
    return ok(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
    });
  }
  if (method === "ping") return ok(id, {});
  if (method === "tools/list") return ok(id, { tools: TOOLS });
  if (method === "tools/call") return callTool(id, params, deps);
  return fail(id, -32601, `Method not found: ${method}`);
}
