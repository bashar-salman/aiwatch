import { describe, expect, it } from "vitest";
import {
  decodeFit,
  defaultHardware,
  defaultPreferences,
  encodeFit,
  hardwareFromPreset,
  hardwareSummaryParts,
  runFit,
} from "./fit";
import type { HardwareMeasurement } from "../data/types";

describe("runFit", () => {
  it("returns ranked recommendations for a typical desktop", () => {
    const result = runFit(defaultHardware(), defaultPreferences());

    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations.length).toBeLessThanOrEqual(12);

    for (const rec of result.recommendations) {
      expect(rec.model.openness).toBe("open_weights");
      expect(rec.memory.totalGb).toBeGreaterThan(0);
      expect(rec.speed.mid).toBeGreaterThan(0);
      expect(rec.speed.low).toBeLessThanOrEqual(rec.speed.mid);
      expect(rec.speed.high).toBeGreaterThanOrEqual(rec.speed.mid);
      expect(rec.command.length).toBeGreaterThan(0);
      expect(rec.artifact.sizeGb).toBeGreaterThan(0);
    }
  });

  it("sorts recommendations by utility", () => {
    const { recommendations } = runFit(defaultHardware(), defaultPreferences());
    const utilities = recommendations.map((rec) => rec.utility);
    expect(utilities).toEqual([...utilities].sort((a, b) => b - a));
  });

  it("limits each model family to two recommendations", () => {
    const { recommendations } = runFit(defaultHardware(), defaultPreferences());
    const counts = new Map<string, number>();
    for (const rec of recommendations) {
      counts.set(rec.model.family, (counts.get(rec.model.family) ?? 0) + 1);
    }
    for (const count of counts.values()) expect(count).toBeLessThanOrEqual(2);
  });

  it("respects commercial-use licences", () => {
    const preferences = { ...defaultPreferences(), commercialUse: true };
    const { recommendations, excluded } = runFit(defaultHardware(), preferences);

    for (const rec of recommendations) expect(rec.model.commercialUse).toBe(true);
    expect(excluded.some((entry) => entry.reason === "fit.excludedReasonLicense")).toBe(true);
  });

  it("respects the download cap", () => {
    const preferences = { ...defaultPreferences(), maxDownloadGb: 2 };
    const { recommendations } = runFit(defaultHardware(), preferences);
    for (const rec of recommendations) expect(rec.artifact.sizeGb).toBeLessThanOrEqual(2);
  });

  it("excludes every model when the context is too large", () => {
    const preferences = { ...defaultPreferences(), contextTokens: 2_000_000 };
    const { recommendations, excluded } = runFit(defaultHardware(), preferences);
    expect(recommendations).toHaveLength(0);
    expect(excluded.length).toBeGreaterThan(0);
    expect(excluded.every((entry) => entry.reason === "fit.excludedReasonContext")).toBe(true);
  });

  it("works on a CPU-only machine", () => {
    const hardware = {
      ...defaultHardware(),
      gpus: [],
      unifiedMemory: false,
      ramGb: 8,
    };
    const result = runFit(hardware, defaultPreferences());
    expect(result.notes).toContain("fit.noGpuNote");
    for (const rec of result.recommendations) {
      expect(rec.memory.totalGb).toBeLessThanOrEqual(rec.memory.usableRamGb);
    }
  });

  it("marks unified-memory machines and adds a note", () => {
    const preset = hardwareFromPreset("p_m3max");
    expect(preset).not.toBeNull();
    const result = runFit({ ...preset!, os: "macos" }, defaultPreferences());
    expect(result.notes).toContain("fit.unifiedHelp");
    expect(result.recommendations.length).toBeGreaterThan(0);
  });
});

describe("fit encoding", () => {
  it("round-trips hardware and preferences", () => {
    const hardware = defaultHardware();
    const preferences = { ...defaultPreferences(), contextTokens: 16384, task: "rag" as const };
    const decoded = decodeFit(encodeFit(hardware, preferences));

    expect(decoded).not.toBeNull();
    expect(decoded!.input).toEqual(hardware);
    expect(decoded!.preferences).toEqual(preferences);
  });

  it("returns null for invalid input", () => {
    expect(decodeFit("not-json")).toBeNull();
    expect(decodeFit("")).toBeNull();
  });
});

describe("hardware helpers", () => {
  it("builds hardware from a preset", () => {
    const preset = hardwareFromPreset("p_rtx4090");
    expect(preset?.gpus[0].name).toContain("4090");
    expect(preset?.gpus[0].vramGb).toBeGreaterThan(0);
  });

  it("returns null for an unknown preset", () => {
    expect(hardwareFromPreset("missing")).toBeNull();
  });

  it("summarises hardware parts", () => {
    const summary = hardwareSummaryParts(defaultHardware());
    expect(summary.gpuLabel).toContain("RTX 3060");
    expect(summary.ramGb).toBe(32);
  });
});

describe("community measurements", () => {
  function measurement(overrides: Partial<HardwareMeasurement> = {}): HardwareMeasurement {
    return {
      id: "m:qwen-qwen3-8b:nv_3060:q4-k-m:ollama",
      modelSlug: "qwen-qwen3-8b",
      deviceId: "nv_3060",
      gpu: "GeForce RTX 3060 12GB",
      os: "linux",
      runtime: "ollama",
      quant: "Q4_K_M",
      contextTokens: 8192,
      tokensPerSec: 200,
      ttftMs: 150,
      submittedAt: "2026-12-09T10:00:00.000Z",
      sourceUrl: "https://example.test/report",
      sourceName: "Community report",
      verified: true,
      confidence: "A",
      ...overrides,
    };
  }

  it("replaces the modelled speed when model, quant, runtime and device match", () => {
    const result = runFit(defaultHardware(), defaultPreferences(), [measurement()]);
    const rec = result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(rec?.speed.mode).toBe("measured");
    expect(rec?.speed.mid).toBe(200);
    expect(rec?.speed.confidence).toBe("A");
    expect(rec?.speed.measurement?.sourceName).toBe("Community report");
    expect(rec?.speed.low).toBeGreaterThan(180);
    expect(result.measurementCoverage.measured).toBeGreaterThan(0);
  });

  it("uses confidence B and a wider band for unverified reports", () => {
    const result = runFit(defaultHardware(), defaultPreferences(), [
      measurement({ verified: false, confidence: "B" }),
    ]);
    const rec = result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(rec?.speed.mode).toBe("measured");
    expect(rec?.speed.confidence).toBe("B");
    expect(rec?.speed.low).toBeLessThan(180);
  });

  it("ignores measurements with a different quantization or runtime", () => {
    const wrongQuant = runFit(defaultHardware(), defaultPreferences(), [
      measurement({ quant: "Q4_0" }),
    ]);
    const wrongRuntime = runFit(defaultHardware(), defaultPreferences(), [
      measurement({ runtime: "nonexistent" }),
    ]);
    const bySlug = (result: typeof wrongQuant) =>
      result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(bySlug(wrongQuant)?.speed.mode).toBe("modelled");
    expect(bySlug(wrongRuntime)?.speed.mode).toBe("modelled");
    expect(wrongQuant.measurementCoverage.measured).toBe(0);
  });

  it("scales modelled speed with the runtime calibration factor", () => {
    const base = runFit(defaultHardware(), defaultPreferences());
    const calibrated = runFit(defaultHardware(), defaultPreferences(), [], {
      runtimeFactors: { vllm: 1.25 },
    });
    const pick = (result: typeof base) =>
      result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(pick(calibrated)?.speed.mid).toBeCloseTo((pick(base)?.speed.mid ?? 0) * 1.25, 0);
    expect(pick(calibrated)?.speed.calibrationFactor).toBe(1.25);
  });

  it("widens the modelled range when the runtime has no calibration", () => {
    const wide = runFit(defaultHardware(), defaultPreferences());
    const rec = wide.recommendations[0];
    expect(rec.speed.rangeWidened).toBe(true);

    const calibrated = runFit(defaultHardware(), defaultPreferences(), [], {
      runtimeFactors: { [rec.runtime.id]: 1 },
    });
    const same = calibrated.recommendations.find(
      (item) => item.model.slug === rec.model.slug && item.runtime.id === rec.runtime.id,
    );
    expect(same?.speed.rangeWidened).toBeUndefined();
    expect((same?.speed.high ?? 0) - (same?.speed.low ?? 0)).toBeLessThan(
      rec.speed.high - rec.speed.low,
    );
  });

  it("clamps an out-of-band runtime factor", () => {
    const base = runFit(defaultHardware(), defaultPreferences());
    const calibrated = runFit(defaultHardware(), defaultPreferences(), [], {
      runtimeFactors: { vllm: 5 },
    });
    const pick = (result: typeof base) =>
      result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(pick(calibrated)?.speed.mid).toBeCloseTo((pick(base)?.speed.mid ?? 0) * 1.25, 0);
  });

  it("never scales a measured speed", () => {
    const result = runFit(defaultHardware(), defaultPreferences(), [measurement()], {
      runtimeFactors: { ollama: 1.25 },
    });
    const rec = result.recommendations.find((item) => item.model.slug === "qwen-qwen3-8b");

    expect(rec?.speed.mode).toBe("measured");
    expect(rec?.speed.mid).toBe(200);
    expect(rec?.speed.calibrationFactor).toBeUndefined();
    expect(rec?.speed.rangeWidened).toBeUndefined();
  });

  it("ignores measurements from another operating system or device", () => {
    const otherOs = runFit(defaultHardware(), defaultPreferences(), [
      measurement({ os: "windows" }),
    ]);
    const otherDevice = runFit(defaultHardware(), defaultPreferences(), [
      measurement({ deviceId: "nv_4090", gpu: "GeForce RTX 4090" }),
    ]);

    expect(otherOs.measurementCoverage.measured).toBe(0);
    expect(otherDevice.measurementCoverage.measured).toBe(0);
  });
});
