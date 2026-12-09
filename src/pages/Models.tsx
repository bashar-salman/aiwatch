import { useMemo, useState } from "react";
import {
  categoryCounts,
  modelCategories,
  modelCategoryOrder,
  models,
  vendors,
} from "../data/models";
import { useI18n } from "../i18n";
import { Icon } from "../components/Icon";
import { ModelsTabs } from "../components/ModelsTabs";
import { ModelCard, PageHeader } from "../components/ui";
import type { ModelCategory, Task } from "../data/types";

type SortKey = "quality" | "newest" | "params" | "context";

export function Models() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [vendor, setVendor] = useState("all");
  const [openness, setOpenness] = useState("all");
  const [category, setCategory] = useState<"all" | ModelCategory>("all");
  const [task, setTask] = useState<"all" | Task>("all");
  const [commercial, setCommercial] = useState("all");
  const [sort, setSort] = useState<SortKey>("quality");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = models.filter((m) => {
      if (q) {
        const haystack = [m.name, m.vendor, m.family, m.slug, m.license, ...m.tags]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (vendor !== "all" && m.vendor !== vendor) return false;
      if (openness === "open" && m.openness !== "open_weights") return false;
      if (openness === "api" && m.openness !== "proprietary") return false;
      if (category !== "all" && !modelCategories(m).includes(category)) return false;
      if (commercial === "yes" && !m.commercialUse) return false;
      if (commercial === "no" && m.commercialUse) return false;
      if (task !== "all" && typeof m.benchmarks[task] !== "number") return false;
      return true;
    });

    return list.sort((a, b) => {
      if (sort === "newest") return b.releaseDate.localeCompare(a.releaseDate);
      if (sort === "params") return b.paramsTotalB - a.paramsTotalB;
      if (sort === "context") return b.contextWindow - a.contextWindow;
      const score = (m: (typeof models)[number]) =>
        Math.max(
          m.benchmarks.coding ?? 0,
          m.benchmarks.reasoning ?? 0,
          m.benchmarks.knowledge ?? 0,
          m.benchmarks.chat ?? 0,
        );
      return score(b) - score(a);
    });
  }, [query, vendor, openness, category, task, commercial, sort]);

  const reset = () => {
    setQuery("");
    setVendor("all");
    setOpenness("all");
    setCategory("all");
    setTask("all");
    setCommercial("all");
    setSort("quality");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.models")}
        title={t("models.title")}
        subtitle={t("models.subtitle")}
        actions={<span className="sample-pill">{t("common.sampleData")}</span>}
      />

      <ModelsTabs active="registry" />

      <div className="filter-panel card">
        <div className="search-field">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("models.searchPlaceholder")}
            aria-label={t("common.search")}
          />
          {query && (
            <button
              className="icon-btn small"
              onClick={() => setQuery("")}
              aria-label={t("common.reset")}
            >
              <Icon name="close" size={15} />
            </button>
          )}
        </div>

        <div className="filter-grid">
          <label>
            <span>{t("models.vendor")}</span>
            <select value={vendor} onChange={(e) => setVendor(e.target.value)}>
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
            <select value={openness} onChange={(e) => setOpenness(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              <option value="open">{t("models.openWeights")}</option>
              <option value="api">{t("models.proprietary")}</option>
            </select>
          </label>

          <label>
            <span>{t("models.category")}</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as "all" | ModelCategory)}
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
            <select value={task} onChange={(e) => setTask(e.target.value as "all" | Task)}>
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
            <select value={commercial} onChange={(e) => setCommercial(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              <option value="yes">{t("common.yes")}</option>
              <option value="no">{t("common.no")}</option>
            </select>
          </label>

          <label>
            <span>{t("models.sort")}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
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
