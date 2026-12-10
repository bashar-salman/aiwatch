import { describe, expect, it } from "vitest";
import type { Model } from "../data/types";
import { assessModelRisk } from "./modelRisk";

function model(patch: Partial<Model> = {}): Model {
  return {
    id: "mdl_test",
    slug: "test-model",
    name: "Test Model",
    vendor: "Qwen",
    family: "Qwen3",
    type: "language",
    openness: "open_weights",
    license: "Apache-2.0",
    commercialUse: true,
    releaseDate: "2025-01-01",
    status: "ga",
    paramsTotalB: 8,
    paramsActiveB: 8,
    architecture: "dense",
    layers: 32,
    kvHeads: 8,
    headDim: 128,
    kvFormula: "gqa",
    contextWindow: 32768,
    maxOutput: 8192,
    description: { en: "A model", ar: "نموذج" },
    tags: ["reasoning"],
    benchmarks: { coding: 80 },
    benchmarkSource: "measured",
    hfRepo: "Qwen/Test",
    sources: [],
    ...patch,
  };
}

describe("assessModelRisk", () => {
  it("reports low risk for a clear model with measured data", () => {
    const report = assessModelRisk(model(), ["safetensors", "gguf"]);
    expect(report.level).toBe("low");
    expect(report.findings).toEqual([]);
    expect(report.safeFormats).toBe(true);
  });

  it("flags seed benchmarks and missing repositories", () => {
    const report = assessModelRisk(
      model({ benchmarkSource: "AIWatch seed index (demo)", hfRepo: undefined }),
    );
    expect(report.findings.map((finding) => finding.id).sort()).toEqual([
      "no-repo",
      "unverified-benchmarks",
    ]);
    expect(report.level).toBe("low");
  });

  it("raises the level for closed, non-commercial and preview models", () => {
    const report = assessModelRisk(
      model({ openness: "proprietary", commercialUse: false, status: "preview" }),
    );
    expect(report.level).toBe("medium");
    expect(report.findings.map((finding) => finding.id)).toEqual(
      expect.arrayContaining(["closed-weights", "non-commercial", "preview"]),
    );
  });

  it("treats unsafe variants, deprecated models and pickle files as high risk", () => {
    expect(assessModelRisk(model({ tags: ["uncensored"] })).level).toBe("high");
    expect(assessModelRisk(model({ status: "deprecated" })).level).toBe("high");

    const pickle = assessModelRisk(model(), ["safetensors", "pth"]);
    expect(pickle.level).toBe("high");
    expect(pickle.safeFormats).toBe(false);
    expect(pickle.findings.map((finding) => finding.id)).toContain("pickle-format");
  });
});
