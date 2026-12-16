import { modelCategories, modelCategoryOrder } from "../data/models";
import type { Model, ModelCategory, Task } from "../data/types";

/*
 * Model registry filters. Kept pure and outside the page so persisted state
 * can be sanitized (localStorage is user-editable) and tested offline.
 */

export type ModelSort = "quality" | "newest" | "params" | "context";

export interface ModelFilters {
  query: string;
  vendor: string;
  openness: "all" | "open" | "api";
  category: "all" | ModelCategory;
  task: "all" | Task;
  commercial: "all" | "yes" | "no";
  sort: ModelSort;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  filters: ModelFilters;
}

export const MAX_SAVED_FILTERS = 8;

export const defaultModelFilters: ModelFilters = {
  query: "",
  vendor: "all",
  openness: "all",
  category: "all",
  task: "all",
  commercial: "all",
  sort: "quality",
};

const OPENNESS = ["all", "open", "api"] as const;
const TASKS = [
  "all",
  "chat",
  "coding",
  "rag",
  "agents",
  "reasoning",
  "multilingual",
  "vision",
] as const;
const COMMERCIAL = ["all", "yes", "no"] as const;
const SORTS = ["quality", "newest", "params", "context"] as const;

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function text(value: unknown, fallback: string, max = 100): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

export function sanitizeFilters(value: unknown): ModelFilters {
  const raw = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  return {
    query: text(raw.query, ""),
    vendor: text(raw.vendor, "all", 60) || "all",
    openness: pick(raw.openness, OPENNESS, "all"),
    category: pick(raw.category, ["all", ...modelCategoryOrder] as const, "all"),
    task: pick(raw.task, TASKS, "all"),
    commercial: pick(raw.commercial, COMMERCIAL, "all"),
    sort: pick(raw.sort, SORTS, "quality"),
  };
}

export function matchesFilters(model: Model, filters: ModelFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query) {
    const haystack = [
      model.name,
      model.vendor,
      model.family,
      model.slug,
      model.license,
      ...model.tags,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (filters.vendor !== "all" && model.vendor !== filters.vendor) return false;
  if (filters.openness === "open" && model.openness !== "open_weights") return false;
  if (filters.openness === "api" && model.openness !== "proprietary") return false;
  if (filters.category !== "all" && !modelCategories(model).includes(filters.category))
    return false;
  if (filters.commercial === "yes" && !model.commercialUse) return false;
  if (filters.commercial === "no" && model.commercialUse) return false;
  if (filters.task !== "all" && typeof model.benchmarks[filters.task] !== "number") return false;
  return true;
}

export function sortModels(list: Model[], sort: ModelSort): Model[] {
  const score = (model: Model) =>
    Math.max(
      model.benchmarks.coding ?? 0,
      model.benchmarks.reasoning ?? 0,
      model.benchmarks.knowledge ?? 0,
      model.benchmarks.chat ?? 0,
    );

  return [...list].sort((a, b) => {
    if (sort === "newest") return b.releaseDate.localeCompare(a.releaseDate);
    if (sort === "params") return b.paramsTotalB - a.paramsTotalB;
    if (sort === "context") return b.contextWindow - a.contextWindow;
    return score(b) - score(a);
  });
}

export function addPreset(
  presets: SavedFilterPreset[],
  name: string,
  filters: ModelFilters,
  now = Date.now(),
): SavedFilterPreset[] {
  const clean = sanitizeFilters(filters);
  const duplicate = presets.some(
    (preset) => JSON.stringify(sanitizeFilters(preset.filters)) === JSON.stringify(clean),
  );
  if (duplicate) return presets;
  const preset: SavedFilterPreset = {
    id: `filter-${now}-${presets.length}`,
    name: name.trim().slice(0, 60) || "Filter",
    filters: clean,
  };
  return [preset, ...presets].slice(0, MAX_SAVED_FILTERS);
}

export function removePreset(presets: SavedFilterPreset[], id: string): SavedFilterPreset[] {
  return presets.filter((preset) => preset.id !== id);
}

export function isDefaultFilters(filters: ModelFilters): boolean {
  return JSON.stringify(sanitizeFilters(filters)) === JSON.stringify(defaultModelFilters);
}
