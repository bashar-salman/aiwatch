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
