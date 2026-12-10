import { describe, expect, it } from "vitest";
import type { Model } from "../data/types";
import {
  addPreset,
  defaultModelFilters,
  isDefaultFilters,
  MAX_SAVED_FILTERS,
  matchesFilters,
  removePreset,
  sanitizeFilters,
  sortModels,
} from "./modelFilters";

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
    benchmarks: { coding: 80, reasoning: 70 },
    benchmarkSource: "measured",
    sources: [],
    ...patch,
  };
}

describe("sanitizeFilters", () => {
  it("falls back to defaults for malformed persisted state", () => {
    expect(sanitizeFilters(null)).toEqual(defaultModelFilters);
    expect(sanitizeFilters({ vendor: 5, sort: "bogus", query: 9 })).toEqual({
      ...defaultModelFilters,
    });
  });

  it("keeps valid values and truncates long text", () => {
    const filters = sanitizeFilters({
      query: "x".repeat(200),
      vendor: "Meta",
      openness: "api",
      category: "coding",
      task: "coding",
      commercial: "no",
      sort: "newest",
    });
    expect(filters.query).toHaveLength(100);
    expect(filters).toMatchObject({
      vendor: "Meta",
      openness: "api",
      category: "coding",
      task: "coding",
      commercial: "no",
      sort: "newest",
    });
  });

  it("detects the default state", () => {
    expect(isDefaultFilters(defaultModelFilters)).toBe(true);
    expect(isDefaultFilters({ ...defaultModelFilters, query: "llama" })).toBe(false);
  });
});

describe("matchesFilters", () => {
  const item = model({ tags: ["coding", "long-context"] });

  it("matches query across name, vendor, license and tags", () => {
    expect(matchesFilters(item, { ...defaultModelFilters, query: "QWEN" })).toBe(true);
    expect(matchesFilters(item, { ...defaultModelFilters, query: "long-context" })).toBe(true);
    expect(matchesFilters(item, { ...defaultModelFilters, query: "missing" })).toBe(false);
  });

  it("applies every select filter", () => {
    expect(matchesFilters(item, { ...defaultModelFilters, vendor: "Qwen" })).toBe(true);
    expect(matchesFilters(item, { ...defaultModelFilters, vendor: "Meta" })).toBe(false);
    expect(matchesFilters(item, { ...defaultModelFilters, openness: "api" })).toBe(false);
    expect(matchesFilters(item, { ...defaultModelFilters, category: "coding" })).toBe(true);
    expect(matchesFilters(item, { ...defaultModelFilters, task: "vision" })).toBe(false);
    expect(matchesFilters(item, { ...defaultModelFilters, commercial: "no" })).toBe(false);
  });

  it("treats closed models correctly", () => {
    const closed = model({ openness: "proprietary", commercialUse: false, tags: [] });
    expect(matchesFilters(closed, { ...defaultModelFilters, openness: "api" })).toBe(true);
    expect(matchesFilters(closed, { ...defaultModelFilters, commercial: "no" })).toBe(true);
  });
});

describe("sortModels", () => {
  const older = model({ id: "a", slug: "a", releaseDate: "2024-01-01", paramsTotalB: 70 });
  const newer = model({ id: "b", slug: "b", releaseDate: "2025-06-01", paramsTotalB: 7 });
  const long = model({ id: "c", slug: "c", contextWindow: 1_000_000, benchmarks: { coding: 50 } });

  it("sorts without mutating the input", () => {
    const input = [older, newer, long];
    expect(sortModels(input, "newest").map((m) => m.id)).toEqual(["b", "c", "a"]);
    expect(sortModels(input, "params").map((m) => m.id)).toEqual(["a", "c", "b"]);
    expect(sortModels(input, "context")[0].id).toBe("c");
    expect(sortModels(input, "quality")[0].id).toBe("a");
    expect(input.map((m) => m.id)).toEqual(["a", "b", "c"]);
  });
});

describe("saved presets", () => {
  it("adds, de-duplicates, caps and removes presets", () => {
    let presets = addPreset([], "Coding", { ...defaultModelFilters, category: "coding" }, 1);
    expect(presets).toHaveLength(1);
    expect(presets[0].name).toBe("Coding");

    presets = addPreset(presets, "Coding again", { ...defaultModelFilters, category: "coding" }, 2);
    expect(presets).toHaveLength(1);

    for (let i = 0; i < MAX_SAVED_FILTERS + 3; i += 1) {
      presets = addPreset(
        presets,
        `Preset ${i}`,
        { ...defaultModelFilters, query: `q${i}` },
        10 + i,
      );
    }
    expect(presets).toHaveLength(MAX_SAVED_FILTERS);

    const id = presets[0].id;
    expect(removePreset(presets, id).some((preset) => preset.id === id)).toBe(false);
  });

  it("falls back to a usable name", () => {
    const presets = addPreset([], "   ", defaultModelFilters, 5);
    expect(presets[0].name).toBe("Filter");
  });
});
