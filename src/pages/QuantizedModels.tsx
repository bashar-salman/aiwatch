import { useMemo, useState } from "react";
import { models } from "../data/models";
import type { Artifact, ArtifactFormat, Model } from "../data/types";
import { useI18n } from "../i18n";
import { artifactsFor } from "../lib/artifacts";
import { fmtDate, fmtRelative, licenseLabel } from "../lib/format";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";
import { ModelsTabs } from "../components/ModelsTabs";
import { Badge, PageHeader } from "../components/ui";

type QuantSort = "newest" | "smallest" | "quality";

interface QuantRow {
  model: Model;
  artifacts: Artifact[];
  q4: Artifact;
  formats: ArtifactFormat[];
  score: number;
}

const QUANT_FORMATS: ArtifactFormat[] = ["gguf", "mlx", "awq", "gptq", "fp8"];
const SIZE_OPTIONS = [0, 4, 8, 16, 24, 48];

const rows: QuantRow[] = models
  .filter((model) => model.openness === "open_weights")
  .map((model) => {
    const artifacts = artifactsFor(model).filter((artifact) => !artifact.original);
    const q4 = artifacts.find((artifact) => artifact.quant === "Q4_K_M") ?? artifacts[0];
    return {
      model,
      artifacts,
      q4,
      formats: Array.from(new Set(artifacts.map((artifact) => artifact.format))),
      score: Math.max(
        model.benchmarks.coding ?? 0,
        model.benchmarks.reasoning ?? 0,
        model.benchmarks.knowledge ?? 0,
        model.benchmarks.chat ?? 0,
      ),
    };
  });

function visibleArtifacts(row: QuantRow, format: "all" | ArtifactFormat): Artifact[] {
  if (format !== "all") return row.artifacts.filter((artifact) => artifact.format === format);
  const preferred = ["Q8_0", "Q5_K_M", "Q4_K_M", "Q3_K_M", "MLX 4-bit"];
  return preferred
    .map((quant) => row.artifacts.find((artifact) => artifact.quant === quant))
    .filter((artifact): artifact is Artifact => Boolean(artifact));
}

export function QuantizedModels() {
  const { t, locale } = useI18n();
  const [format, setFormat] = useState<"all" | ArtifactFormat>("all");
  const [maxSize, setMaxSize] = useState(0);
  const [sort, setSort] = useState<QuantSort>("newest");

  const filtered = useMemo(() => {
    const list = rows.filter((row) => {
      if (format !== "all" && !row.formats.includes(format)) return false;
      if (maxSize > 0 && row.q4.sizeGb > maxSize) return false;
      return true;
    });

    return list.sort((a, b) => {
      if (sort === "smallest") return a.q4.sizeGb - b.q4.sizeGb;
      if (sort === "quality") return b.score - a.score;
      return b.model.releaseDate.localeCompare(a.model.releaseDate);
    });
  }, [format, maxSize, sort]);

  const newest = rows.reduce(
    (latest, row) => (row.model.releaseDate > latest ? row.model.releaseDate : latest),
    "",
  );
  const smallest = rows.reduce(
    (min, row) => Math.min(min, row.q4.sizeGb),
    Number.POSITIVE_INFINITY,
  );

  const reset = () => {
    setFormat("all");
    setMaxSize(0);
    setSort("newest");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.models")}
        title={t("quant.title")}
        subtitle={t("quant.subtitle")}
        actions={<Badge tone="violet">{t("quant.count", { n: rows.length })}</Badge>}
      />

      <h2 className="sr-only">{t("nav.models")}</h2>

      <ModelsTabs active="quantized" />

      <div className="model-stat-strip">
        <div>
          <span>{t("local.newest")}</span>
          <strong>{newest ? fmtDate(newest, locale) : "—"}</strong>
        </div>
        <div>
          <span>{t("quant.formatAll")}</span>
          <strong>{QUANT_FORMATS.map((item) => item.toUpperCase()).join(" · ")}</strong>
        </div>
        <div>
          <span>{t("quant.smallest")}</span>
          <strong>
            <bdi dir="ltr">{smallest.toFixed(1)} GB</bdi>
          </strong>
        </div>
      </div>

      <div className="filter-panel card">
        <div className="filter-grid compact-filter-grid">
          <label>
            <span>{t("quant.format")}</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "all" | ArtifactFormat)}
            >
              <option value="all">{t("quant.formatAll")}</option>
              {QUANT_FORMATS.map((item) => (
                <option key={item} value={item}>
                  {item.toUpperCase()}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{t("quant.maxSize")}</span>
            <select value={maxSize} onChange={(e) => setMaxSize(Number(e.target.value))}>
              <option value={0}>{t("quant.maxSizeAll")}</option>
              {SIZE_OPTIONS.filter((size) => size > 0).map((size) => (
                <option key={size} value={size}>
                  ≤ {size} GB
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{t("quant.sort")}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as QuantSort)}>
              <option value="newest">{t("quant.sortNewest")}</option>
              <option value="smallest">{t("quant.sortSmallest")}</option>
              <option value="quality">{t("quant.sortQuality")}</option>
            </select>
          </label>

          <button className="btn btn-ghost filter-reset" onClick={reset}>
            <Icon name="refresh" size={15} />
            {t("common.reset")}
          </button>
        </div>
      </div>

      <div className="results-bar">
        <span>{t("quant.count", { n: filtered.length })}</span>
        {filtered.length === 0 && <span className="muted">{t("quant.empty")}</span>}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <Icon name="layers" size={30} />
          <h3>{t("common.noResults")}</h3>
          <p>{t("quant.empty")}</p>
          <button className="btn btn-primary" onClick={reset}>
            {t("common.reset")}
          </button>
        </div>
      ) : (
        <div className="quant-grid">
          {filtered.map((row) => {
            const { model } = row;
            const shown = visibleArtifacts(row, format);
            return (
              <article className="quant-card card" key={model.id}>
                <div className="quant-card-head">
                  <div className="local-title">
                    <span className="vendor-dot" data-vendor={model.vendor.split(" ")[0]} />
                    <div>
                      <h3>
                        <Link to={`/models/${model.slug}`}>{model.name}</Link>
                      </h3>
                      <span>
                        {model.paramsTotalB}B · {model.vendor}
                      </span>
                    </div>
                  </div>
                  <div className="local-release">
                    <strong>{fmtRelative(model.releaseDate, locale)}</strong>
                    <span>{fmtDate(model.releaseDate, locale)}</span>
                  </div>
                </div>

                <div className="badge-row">
                  <Badge tone="green">
                    <bdi dir="ltr">{row.q4.sizeGb.toFixed(1)} GB</bdi> · Q4
                  </Badge>
                  <Badge tone="violet">{t("quant.quantCount", { n: row.artifacts.length })}</Badge>
                  <Badge tone={model.commercialUse ? "default" : "amber"}>
                    {licenseLabel(model.license, t)}
                  </Badge>
                  <Badge tone="blue">
                    <bdi dir="ltr">{Math.round(model.contextWindow / 1024)}K ctx</bdi>
                  </Badge>
                </div>

                <div className="quant-table">
                  {shown.map((artifact) => (
                    <div
                      className={`quant-line${artifact.quant === "Q4_K_M" ? " recommended" : ""}`}
                      key={`${artifact.quant}-${artifact.format}`}
                    >
                      <span className="quant-name">
                        {artifact.quant}
                        {artifact.quant === "Q4_K_M" && <em>{t("quant.best")}</em>}
                      </span>
                      <span className="quant-format">{artifact.format.toUpperCase()}</span>
                      <span className="quant-size">
                        <bdi dir="ltr">{artifact.sizeGb.toFixed(1)} GB</bdi>
                      </span>
                      <span className="quant-delta">
                        {artifact.qualityDeltaPct === 0 ? (
                          "—"
                        ) : (
                          <bdi dir="ltr">
                            {artifact.qualityDeltaPct > 0 ? "+" : ""}
                            {artifact.qualityDeltaPct.toFixed(1)}%
                          </bdi>
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="quant-card-foot">
                  <span className="runtime-note">
                    {row.formats.map((item) => item.toUpperCase()).join(" · ")}
                  </span>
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
        {t("quant.note")}
      </p>
    </div>
  );
}
