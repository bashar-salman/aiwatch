import { useEffect, useMemo } from "react";
import { categoryCounts, modelCategoryOrder, models, vendors } from "../data/models";
import type { Task } from "../data/types";
import { useI18n, type MessageKey } from "../i18n";
import { Icon } from "../components/Icon";
import { ModelsTabs } from "../components/ModelsTabs";
import { ModelCard, PageHeader } from "../components/ui";
import {
  addPreset,
  defaultModelFilters,
  matchesFilters,
  MAX_SAVED_FILTERS,
  removePreset,
  sanitizeFilters,
  sortModels,
  type ModelFilters,
  type SavedFilterPreset,
} from "../lib/modelFilters";
import { useStoredState } from "../lib/storage";
import { setQueryParams } from "../lib/router";
import { CopyLinkButton } from "../components/CopyLinkButton";

const TASK_LABEL: Record<Exclude<Task, "rag">, MessageKey> = {
  chat: "fit.taskChat",
  coding: "fit.taskCoding",
  reasoning: "fit.taskReasoning",
  multilingual: "fit.taskMultilingual",
  agents: "fit.taskAgents",
  vision: "fit.taskVision",
};

export function Models() {
  const { t } = useI18n();
  const [storedFilters, setStoredFilters] = useStoredState<ModelFilters>(
    "modelFilters",
    defaultModelFilters,
  );
  const [presets, setPresets] = useStoredState<SavedFilterPreset[]>("savedModelFilters", []);
  const filters = useMemo(() => sanitizeFilters(storedFilters), [storedFilters]);

  const syncUrl = (next: ModelFilters) => {
    setQueryParams({
      q: next.query.trim() || null,
      vendor: next.vendor !== "all" ? next.vendor : null,
      openness: next.openness !== "all" ? next.openness : null,
      category: next.category !== "all" ? next.category : null,
      task: next.task !== "all" ? next.task : null,
      commercial: next.commercial !== "all" ? next.commercial : null,
      sort: next.sort !== defaultModelFilters.sort ? next.sort : null,
    });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const keys = ["q", "vendor", "openness", "category", "task", "commercial", "sort"];
    if (!keys.some((key) => params.has(key))) return;
    setStoredFilters((prev) => {
      const base = sanitizeFilters(prev);
      return sanitizeFilters({
        ...base,
        query: params.get("q") ?? base.query,
        vendor: params.get("vendor") ?? base.vendor,
        openness: (params.get("openness") as ModelFilters["openness"]) ?? base.openness,
        category: (params.get("category") as ModelFilters["category"]) ?? base.category,
        task: (params.get("task") as ModelFilters["task"]) ?? base.task,
        commercial: (params.get("commercial") as ModelFilters["commercial"]) ?? base.commercial,
        sort: (params.get("sort") as ModelFilters["sort"]) ?? base.sort,
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<ModelFilters>) => {
    const next = sanitizeFilters({ ...filters, ...patch });
    setStoredFilters(next);
    syncUrl(next);
  };

  const filtered = useMemo(
    () =>
      sortModels(
        models.filter((model) => matchesFilters(model, filters)),
        filters.sort,
      ),
    [filters],
  );

  const reset = () => {
    setStoredFilters(defaultModelFilters);
    syncUrl(defaultModelFilters);
  };

  const presetLabel =
    [
      filters.query.trim(),
      filters.vendor !== "all" ? filters.vendor : "",
      filters.category !== "all" ? t(`category.${filters.category}`) : "",
      filters.task !== "all" && filters.task !== "rag" ? t(TASK_LABEL[filters.task]) : "",
      filters.openness !== "all"
        ? t(filters.openness === "open" ? "models.openWeights" : "models.proprietary")
        : "",
      filters.commercial !== "all"
        ? t(filters.commercial === "yes" ? "common.yes" : "common.no")
        : "",
    ]
      .filter(Boolean)
      .join(" · ") || t("models.allModels");

  const savePreset = () => setPresets((current) => addPreset(current, presetLabel, filters));
  const applyPreset = (preset: SavedFilterPreset) => {
    const next = sanitizeFilters(preset.filters);
    setStoredFilters(next);
    syncUrl(next);
  };
  const deletePreset = (id: string) => setPresets((current) => removePreset(current, id));

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.models")}
        title={t("models.title")}
        subtitle={t("models.subtitle")}
        actions={
          <div className="header-btn-row">
            <span className="sample-pill">{t("common.sampleData")}</span>
            <CopyLinkButton />
          </div>
        }
      />

      <h2 className="sr-only">{t("nav.models")}</h2>

      <ModelsTabs active="registry" />

      <div className="filter-panel card">
        <div className="search-field">
          <Icon name="search" size={17} />
          <input
            value={filters.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder={t("models.searchPlaceholder")}
            aria-label={t("common.search")}
          />
          {filters.query && (
            <button
              className="icon-btn small"
              onClick={() => update({ query: "" })}
              aria-label={t("common.reset")}
            >
              <Icon name="close" size={15} />
            </button>
          )}
        </div>

        <div className="filter-grid">
          <label>
            <span>{t("models.vendor")}</span>
            <select value={filters.vendor} onChange={(e) => update({ vendor: e.target.value })}>
              <option value="all">{t("common.all")}</option>
              {vendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{t("models.openness")}</span>
            <select
              value={filters.openness}
              onChange={(e) => update({ openness: e.target.value as ModelFilters["openness"] })}
            >
              <option value="all">{t("common.all")}</option>
              <option value="open">{t("models.openWeights")}</option>
              <option value="api">{t("models.proprietary")}</option>
            </select>
          </label>

          <label>
            <span>{t("models.category")}</span>
            <select
              value={filters.category}
              onChange={(e) => update({ category: e.target.value as ModelFilters["category"] })}
            >
              <option value="all">{t("models.categoryAll")}</option>
              {modelCategoryOrder.map((item) => (
                <option key={item} value={item}>
                  {t(`category.${item}`)} ({categoryCounts[item] ?? 0})
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{t("models.task")}</span>
            <select
              value={filters.task}
              onChange={(e) => update({ task: e.target.value as ModelFilters["task"] })}
            >
              <option value="all">{t("common.all")}</option>
              <option value="coding">{t("fit.taskCoding")}</option>
              <option value="reasoning">{t("fit.taskReasoning")}</option>
              <option value="knowledge">{t("compare.knowledge")}</option>
              <option value="multilingual">{t("fit.taskMultilingual")}</option>
              <option value="agents">{t("fit.taskAgents")}</option>
              <option value="vision">{t("fit.taskVision")}</option>
            </select>
          </label>

          <label>
            <span>{t("models.commercial")}</span>
            <select
              value={filters.commercial}
              onChange={(e) => update({ commercial: e.target.value as ModelFilters["commercial"] })}
            >
              <option value="all">{t("common.all")}</option>
              <option value="yes">{t("common.yes")}</option>
              <option value="no">{t("common.no")}</option>
            </select>
          </label>

          <label>
            <span>{t("models.sort")}</span>
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as ModelFilters["sort"] })}
            >
              <option value="quality">{t("models.sortQuality")}</option>
              <option value="newest">{t("models.sortNewest")}</option>
              <option value="params">{t("models.sortParams")}</option>
              <option value="context">{t("models.sortContext")}</option>
            </select>
          </label>

          <button className="btn btn-ghost filter-reset" onClick={reset}>
            <Icon name="refresh" size={15} />
            {t("common.reset")}
          </button>
        </div>

        <div className="saved-filter-row">
          <button
            className="btn btn-small btn-ghost"
            onClick={savePreset}
            disabled={presets.length >= MAX_SAVED_FILTERS}
            title={
              presets.length >= MAX_SAVED_FILTERS
                ? t("models.maxFilters", { n: MAX_SAVED_FILTERS })
                : t("models.saveFilterHint")
            }
          >
            <Icon name="plus" size={14} />
            {t("models.saveFilter")}
          </button>
          {presets.length > 0 && (
            <span className="saved-filter-label">{t("models.savedFilters")}</span>
          )}
          {presets.map((preset) => (
            <span className="picked-chip" key={preset.id}>
              <button className="chip-apply" onClick={() => applyPreset(preset)}>
                {preset.name}
              </button>
              <button
                className="chip-remove"
                onClick={() => deletePreset(preset.id)}
                aria-label={t("models.removeFilter", { name: preset.name })}
              >
                <Icon name="close" size={11} />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="results-bar">
        <span>{t("models.count", { n: filtered.length })}</span>
        {filtered.length === 0 && <span className="muted">{t("models.noResults")}</span>}
      </div>

      <div className="model-grid">
        {filtered.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="empty-state card">
          <Icon name="search" size={30} />
          <h3>{t("common.noResults")}</h3>
          <p>{t("models.noResults")}</p>
          <button className="btn btn-primary" onClick={reset}>
            {t("common.reset")}
          </button>
        </div>
      )}

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("models.detailBenchmarkNote")}
      </p>
    </div>
  );
}
