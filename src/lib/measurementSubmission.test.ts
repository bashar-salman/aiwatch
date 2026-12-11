import { describe, expect, it } from "vitest";
import {
  buildSubmission,
  issueUrl,
  submissionJson,
  type SubmissionSeed,
} from "./measurementSubmission";

const NOW = new Date("2026-12-10T12:00:00.000Z");
const seed: SubmissionSeed = {
  modelSlug: "qwen-qwen3-8b",
  deviceId: "nv_4090",
  gpu: "GeForce RTX 4090",
  os: "linux",
  runtime: "ollama",
  quant: "Q4_K_M",
  format: "gguf",
  contextTokens: 8192,
  command: "ollama run qwen3:8b",
};

describe("measurement submission", () => {
  it("builds a seed-shaped report that the import accepts", () => {
    const { measurement, errors } = buildSubmission(
      seed,
      { tokensPerSec: "121.4", ttftMs: "230", memoryUsedGb: "6.4" },
      { now: NOW },
    );
    expect(errors).toEqual([]);
    expect(measurement).toMatchObject({
      modelSlug: "qwen-qwen3-8b",
      deviceId: "nv_4090",
      runtime: "ollama",
      quant: "Q4_K_M",
      contextTokens: 8192,
      tokensPerSec: 121.4,
      ttftMs: 230,
      memoryUsedGb: 6.4,
      verified: false,
    });
    expect(measurement?.id).toMatch(/^m:qwen-qwen3-8b:nv_4090:q4-k-m:ollama:/);
    expect(measurement?.submittedAt).toBe(NOW.toISOString());
    // Confidence is derived by the pipeline, never by the reporter.
    expect(measurement).not.toHaveProperty("confidence");
  });

  it("rejects out-of-range numbers and names the field", () => {
    expect(buildSubmission(seed, { tokensPerSec: "0" }, { now: NOW }).errors).toEqual([
      "tokensPerSec",
    ]);
    expect(buildSubmission(seed, { tokensPerSec: "10" }, { now: NOW }).errors).toEqual([]);
    expect(
      buildSubmission(seed, { tokensPerSec: "10", ttftMs: "-2" }, { now: NOW }).errors,
    ).toEqual(["ttftMs"]);
    expect(
      buildSubmission(seed, { tokensPerSec: "10", memoryUsedGb: "99999" }, { now: NOW }).errors,
    ).toEqual(["memoryUsedGb"]);
  });

  it("pre-fills a GitHub issue link without sending anything", () => {
    const { measurement } = buildSubmission(
      seed,
      { tokensPerSec: 121.4, notes: "single 4090" },
      { now: NOW },
    );
    const url = issueUrl(measurement!, { command: seed.command });
    expect(url.startsWith("https://github.com/bashar-salman/aiwatch/issues/new?")).toBe(true);
    expect(url).toContain("labels=measurement");
    expect(decodeURIComponent(url)).toContain("qwen-qwen3-8b");
    expect(decodeURIComponent(url)).toContain("ollama run qwen3:8b");
    expect(decodeURIComponent(url)).toContain('"tokensPerSec": 121.4');
  });

  it("exports JSON that parses back and keeps ids unique", () => {
    const first = buildSubmission(seed, { tokensPerSec: 100 }, { now: NOW }).measurement!;
    const second = buildSubmission(
      seed,
      { tokensPerSec: 100 },
      { now: new Date(NOW.getTime() + 1000) },
    ).measurement!;
    expect(first.id).not.toBe(second.id);

    const parsed = JSON.parse(submissionJson(first));
    expect(parsed.id).toBe(first.id);
    expect(parsed.tokensPerSec).toBe(100);
    expect(parsed.sourceUrl).toMatch(/^https:\/\/github\.com\//);
  });
});
