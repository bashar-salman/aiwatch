import { useMemo, useState } from "react";
import { models } from "../data/models";
import type { Model } from "../data/types";
import { useI18n } from "../i18n";
import { artifactsFor } from "../lib/artifacts";
import { fmtDate, fmtRelative, licenseLabel } from "../lib/format";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";
import { ModelsTabs } from "../components/ModelsTabs";
import { Badge, PageHeader } from "../components/ui";

type SizeClass = "all" | "small" | "medium" | "large" | "xl";
type LocalSort = "newest" | "smallest" | "largest";

interface LocalRow {
  model: Model;
  q4Size: number;
  smallest: number;
  artifactCount: number;
  runtimes: string[];
  quantSizes: Array<{ quant: string; sizeGb: number; qualityDeltaPct: number }>;
}

const localModels = models.filter((model) => model.openness === "open_weights");

const rows: LocalRow[] = localModels.map((model) => {
  const artifacts = artifactsFor(model);
  const quantized = artifacts.filter((artifact) => !artifact.original);
  const q4 = artifacts.find((artifact) => artifact.quant === "Q4_K_M") ?? quantized[0];
  const smallest = quantized.reduce(
    (min, artifact) => Math.min(min, artifact.sizeGb),
    Number.POSITIVE_INFINITY,
  );
  return {
    model,
    q4Size: q4.sizeGb,
    smallest,
    artifactCount: artifacts.length,
    runtimes: Array.from(new Set(artifacts.flatMap((artifact) => artifact.runtimes))),
    quantSizes: ["Q8_0", "Q6_K", "Q5_K_M", "Q4_K_M", "Q3_K_M", "Q2_K"]
      .map((quant) => artifacts.find((artifact) => artifact.quant === quant))
      .filter((artifact): artifact is NonNullable<typeof artifact> => Boolean(artifact))
      .map((artifact) => ({
        quant: artifact.quant,
        sizeGb: artifact.sizeGb,
        qualityDeltaPct: artifact.qualityDeltaPct,
      })),
  };
});

const sizeMatches = (paramsB: number, size: SizeClass) => {
  if (size === "all") return true;
  if (size === "small") return paramsB <= 8;
  if (size === "medium") return paramsB > 8 && paramsB <= 20;
  if (size === "large") return paramsB > 20 && paramsB <= 40;
  return paramsB > 40;
};

export function LocalModels() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [size, setSize] = useState<SizeClass>("all");
  const [commercial, setCommercial] = useState("all");
  const [sort, setSort] = useState<LocalSort>("newest");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter(({ model }) => {
      if (
        q &&
        !`${model.name} ${model.vendor} ${model.family} ${model.license} ${model.tags.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (!sizeMatches(model.paramsTotalB, size)) return false;
      if (commercial === "yes" && !model.commercialUse) return false;
      if (commercial === "no" && model.commercialUse) return false;
      return true;
    });

    return list.sort((a, b) => {
      if (sort === "smallest") return a.q4Size - b.q4Size;
      if (sort === "largest") return b.model.paramsTotalB - a.model.paramsTotalB;
      return b.model.releaseDate.localeCompare(a.model.releaseDate);
    });
  }, [query, size, commercial, sort]);

  const newest = rows.reduce(
    (latest, row) => (row.model.releaseDate > latest ? row.model.releaseDate : latest),
    "",
  );
  const smallest = rows.reduce((min, row) => Math.min(min, row.q4Size), Number.POSITIVE_INFINITY);

  const reset = () => {
    setQuery("");
    setSize("all");
    setCommercial("all");
    setSort("newest");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.models")}
        title={t("local.title")}
        subtitle={t("local.subtitle")}
        actions={<Badge tone="green">{t("local.count", { n: localModels.length })}</Badge>}
      />

      <h2 className="sr-only">{t("nav.models")}</h2>

      <ModelsTabs active="local" />

      <div className="model-stat-strip">
        <div>
          <span>{t("local.newest")}</span>
          <strong>{newest ? fmtDate(newest, locale) : "—"}</strong>
        </div>
        <div>
          <span>{t("local.count", { n: localModels.length })}</span>
          <strong>{t("models.openWeights")}</strong>
        </div>
        <div>
          <span>{t("local.q4")}</span>
          <strong>
            <bdi dir="ltr">{smallest.toFixed(1)} GB</bdi>
          </strong>
        </div>
      </div>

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
            <span>{t("local.size")}</span>
            <select value={size} onChange={(e) => setSize(e.target.value as SizeClass)}>
              <option value="all">{t("local.sizeAll")}</option>
              <option value="small">{t("local.sizeSmall")}</option>
              <option value="medium">{t("local.sizeMedium")}</option>
              <option value="large">{t("local.sizeLarge")}</option>
              <option value="xl">{t("local.sizeXL")}</option>
            </select>
          </label>

          <label>
            <span>{t("local.commercial")}</span>
            <select value={commercial} onChange={(e) => setCommercial(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              <option value="yes">{t("common.yes")}</option>
              <option value="no">{t("common.no")}</option>
            </select>
          </label>

          <label>
            <span>{t("local.sort")}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as LocalSort)}>
              <option value="newest">{t("local.sortNewest")}</option>
              <option value="smallest">{t("local.sortSmallest")}</option>
              <option value="largest">{t("local.sortLargest")}</option>
            </select>
          </label>

          <button className="btn btn-ghost filter-reset" onClick={reset}>
            <Icon name="refresh" size={15} />
            {t("common.reset")}
          </button>
        </div>
      </div>

      <div className="results-bar">
        <span>{t("local.count", { n: filtered.length })}</span>
        {filtered.length === 0 && <span className="muted">{t("local.empty")}</span>}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <Icon name="cpu" size={30} />
          <h3>{t("common.noResults")}</h3>
          <p>{t("local.empty")}</p>
          <button className="btn btn-primary" onClick={reset}>
            {t("common.reset")}
          </button>
        </div>
      ) : (
        <div className="local-grid">
          {filtered.map((row) => {
            const { model } = row;
            const command = model.ollamaTag
              ? `ollama run ${model.ollamaTag}`
              : model.hfRepo
                ? `huggingface-cli download ${model.hfRepo}`
                : `# ${model.name}`;
            return (
              <article className="local-card card" key={model.id}>
                <div className="local-card-head">
                  <div className="local-title">
                    <span className="vendor-dot" data-vendor={model.vendor.split(" ")[0]} />
                    <div>
                      <h3>
                        <Link to={`/models/${model.slug}`}>{model.name}</Link>
                      </h3>
                      <span>
                        {model.vendor} · {model.family}
                      </span>
                    </div>
                  </div>
                  <div className="local-release">
                    <strong>{fmtRelative(model.releaseDate, locale)}</strong>
                    <span>{fmtDate(model.releaseDate, locale)}</span>
                  </div>
                </div>

                <p className="local-desc">{model.description[locale]}</p>

                <div className="badge-row">
                  <Badge tone="blue">
                    <bdi dir="ltr">{model.paramsTotalB}B</bdi>
                  </Badge>
                  <Badge tone="violet">
                    <bdi dir="ltr">{Math.round(model.contextWindow / 1024)}K ctx</bdi>
                  </Badge>
                  <Badge tone="green">
                    <bdi dir="ltr">{row.q4Size.toFixed(1)} GB</bdi> · Q4_K_M
                  </Badge>
                  <Badge tone={model.commercialUse ? "default" : "amber"}>
                    {licenseLabel(model.license, t)}
                  </Badge>
                </div>

                <div className="quant-strip">
                  {row.quantSizes.map((quant) => (
                    <span className="quant-pill" key={quant.quant}>
                      <strong>{quant.quant}</strong>
                      <span>
                        <bdi dir="ltr">{quant.sizeGb.toFixed(1)} GB</bdi>
                      </span>
                    </span>
                  ))}
                </div>

                <div className="runtime-row">
                  <span className="meta-label">{t("local.runtimes")}</span>
                  {row.runtimes.map((runtime) => (
                    <span className="runtime-pill" key={runtime}>
                      {runtime}
                    </span>
                  ))}
                  <span className="runtime-note">
                    {t("local.artifacts")}: {row.artifactCount}
                  </span>
                </div>

                <div className="local-card-foot">
                  <code className="command-inline" tabIndex={0}>
                    {command}
                  </code>
                  <Link to={`/models/${model.slug}`} className="text-link">
                    {t("local.viewModel")} <Icon name="arrowRight" size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("local.note")}
      </p>
    </div>
  );
}
