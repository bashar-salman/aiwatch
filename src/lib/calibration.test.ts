import { describe, expect, it } from "vitest";
import { buildCalibration, runtimeFactorMap } from "./calibration";
import type { HardwareMeasurement } from "../data/types";

const NOW = "2026-12-09T12:00:00.000Z";

function measurement(overrides: Partial<HardwareMeasurement> = {}): HardwareMeasurement {
  return {
    id: "m:qwen-qwen3-8b:nv_3060:awq-4-bit:vllm",
    modelSlug: "qwen-qwen3-8b",
    deviceId: "nv_3060",
    gpu: "GeForce RTX 3060 12GB",
    os: "linux",
    runtime: "vllm",
    quant: "AWQ 4-bit",
    format: "awq",
    contextTokens: 8192,
    tokensPerSec: 50,
    submittedAt: "2026-12-08T10:00:00.000Z",
    sourceUrl: "https://example.test/report",
    sourceName: "Community report",
    verified: false,
    confidence: "B",
    ...overrides,
  };
}

describe("calibration report", () => {
  it("compares measured and modelled speeds and applies a factor after two samples", () => {
    const report = buildCalibration(
      [
        measurement({ id: "a", tokensPerSec: 46 }),
        measurement({ id: "b", contextTokens: 16384, tokensPerSec: 52 }),
      ],
      { generatedAt: NOW },
    );

    expect(report.generatedAt).toBe(NOW);
    expect(report.methodologyVersion).toBe("fit-1.2");
    expect(report.slices).toHaveLength(1);
    expect(report.slices[0].samples).toBe(2);
    expect(report.slices[0].measurementIds).toEqual(["a", "b"]);
    expect(report.slices[0].confidence).toBe("B");
    expect(Number.isFinite(report.slices[0].errorPct)).toBe(true);
    expect(report.summary.samples).toBe(2);
    expect(report.summary.slices).toBe(1);
    expect(report.summary.confidence).toBe("C");

    expect(report.runtimes[0].applied).toBe(true);
    expect(report.runtimes[0].samples).toBe(2);
    expect(runtimeFactorMap(report)).toHaveProperty("vllm");
  });

  it("never applies a factor from a single report", () => {
    const report = buildCalibration([measurement()], { generatedAt: NOW });
    expect(report.runtimes[0].applied).toBe(false);
    expect(runtimeFactorMap(report)).toEqual({});
  });

  it("clamps a runtime factor to the safe band", () => {
    const high = buildCalibration([measurement({ tokensPerSec: 900 })], { generatedAt: NOW });
    const low = buildCalibration([measurement({ tokensPerSec: 0.2 })], { generatedAt: NOW });

    expect(high.runtimes[0].factor).toBe(1.25);
    expect(low.runtimes[0].factor).toBe(0.75);
  });

  it("reports measurements that cannot be resolved instead of guessing", () => {
    const report = buildCalibration(
      [
        measurement({ modelSlug: "missing-model" }),
        measurement({ deviceId: undefined, gpu: "Unknown accelerator" }),
      ],
      { generatedAt: NOW },
    );

    expect(report.slices).toHaveLength(0);
    expect(report.summary.unresolved).toBe(2);
    expect(report.summary.coveragePct).toBe(0);
    expect(report.summary.confidence).toBe("C");
  });
});
