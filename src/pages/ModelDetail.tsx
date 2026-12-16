import { useMemo, useState } from "react";
import { modelBySlug, models } from "../data/models";
import { useI18n } from "../i18n";
import { Link, navigate } from "../lib/router";
import { fmtDate, fmtNum, licenseLabel } from "../lib/format";
import { artifactsFor } from "../lib/artifacts";
import { assessModelRisk, RISK_MESSAGE_KEYS } from "../lib/modelRisk";
import { useStoredState } from "../lib/storage";
import { Icon } from "../components/Icon";
import { Badge, CopyButton, PageHeader, ScoreBar, SectionHeading } from "../components/ui";
import { COMPARE_KEY, COMPARE_LIMIT } from "../components/CompareTray";

export function ModelDetail({ slug }: { slug: string }) {
  const { t, locale } = useI18n();
  const model = modelBySlug(slug);
  const [watchlist, setWatchlist] = useStoredState<string[]>("watchlist", []);
  const [compareList, setCompareList] = useStoredState<string[]>(COMPARE_KEY, []);
  const [watchedToast, setWatchedToast] = useState(false);

  const artifacts = useMemo(() => (model ? artifactsFor(model) : []), [model]);
  const risk = useMemo(
    () =>
      model
        ? assessModelRisk(
            model,
            artifacts.map((artifact) => artifact.format),
          )
        : null,
    [model, artifacts],
  );
  const related = useMemo(() => {
    if (!model) return [];
    const key = model.benchmarks.coding ? "coding" : "reasoning";
    return models
      .filter((m) => m.id !== model.id && m.openness === model.openness)
      .sort((a, b) => (b.benchmarks[key] ?? 0) - (a.benchmarks[key] ?? 0))
      .slice(0, 3);
  }, [model]);

  if (!model) {
    return (
      <div className="page">
        <PageHeader title={t("notFound.title")} subtitle={t("notFound.desc")} />
        <Link to="/models" className="btn btn-primary">
          <Icon name="arrowLeft" size={16} />
          {t("models.detailBack")}
        </Link>
      </div>
    );
  }

  const watching = watchlist.includes(model.slug);
  const inCompare = compareList.includes(model.slug);
  const runCommand = model.ollamaTag
    ? `ollama run ${model.ollamaTag}`
    : model.hfRepo
      ? `huggingface-cli download ${model.hfRepo}`
      : null;
  const benchmarkEntries = Object.entries(model.benchmarks) as Array<[string, number]>;
  const benchmarkLabel = (key: string) => {
    switch (key) {
      case "coding":
        return t("compare.coding");
      case "reasoning":
        return t("compare.reasoning");
      case "knowledge":
        return t("compare.knowledge");
      case "multilingual":
        return t("compare.multilingual");
      case "agents":
        return t("compare.agents");
      case "vision":
        return t("compare.vision");
      case "chat":
        return t("fit.taskChat");
      default:
        return key;
    }
  };

  const toggleWatch = () => {
    setWatchlist((prev) =>
      prev.includes(model.slug) ? prev.filter((s) => s !== model.slug) : [...prev, model.slug],
    );
    setWatchedToast(true);
    window.setTimeout(() => setWatchedToast(false), 2200);
  };

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label={t("nav.breadcrumb")}>
        <Link to="/">{t("nav.home")}</Link>
        <Icon name="arrowRight" size={12} className="crumb-sep" />
        <Link to="/models">{t("nav.models")}</Link>
        <Icon name="arrowRight" size={12} className="crumb-sep" />
        <span aria-current="page">{model.name}</span>
      </nav>

      <header className="model-hero card">
        <div className="model-hero-main">
          <div className="model-hero-title">
            <span className="vendor-dot large" data-vendor={model.vendor.split(" ")[0]} />
            <div>
              <div className="eyebrow">{model.vendor}</div>
              <h1>{model.name}</h1>
              <div className="badge-row">
                <Badge tone={model.openness === "open_weights" ? "green" : "default"}>
                  {model.openness === "open_weights"
                    ? t("models.openWeights")
                    : t("models.proprietary")}
                </Badge>
                <Badge tone="blue">{licenseLabel(model.license, t)}</Badge>
                <Badge
                  tone={
                    model.status === "ga" ? "green" : model.status === "preview" ? "amber" : "red"
                  }
                >
                  {model.status === "ga"
                    ? t("models.statusGa")
                    : model.status === "preview"
                      ? t("models.statusPreview")
                      : t("models.statusDeprecated")}
                </Badge>
                {!model.commercialUse && (
                  <Badge tone="amber">{t("models.licenseNonCommercial")}</Badge>
                )}
              </div>
            </div>
          </div>
          <p className="model-hero-desc">{model.description[locale]}</p>
          <div className="hero-ctas">
            {model.openness === "open_weights" ? (
              <button
                className="btn btn-primary"
                onClick={() => navigate(`/fit?model=${model.slug}`)}
              >
                <Icon name="zap" size={17} />
                {t("models.detailFitCta")}
              </button>
            ) : (
              <a
                className="btn btn-primary"
                href={model.sources[0]?.url}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="external" size={16} />
                {t("sources.visit")}
              </a>
            )}
            <button
              className={`btn btn-ghost${inCompare ? " active" : ""}`}
              aria-pressed={inCompare}
              onClick={() => {
                if (inCompare) {
                  setCompareList(compareList.filter((slug) => slug !== model.slug));
                } else {
                  setCompareList(
                    [...compareList.filter((slug) => slug !== model.slug), model.slug].slice(
                      -COMPARE_LIMIT,
                    ),
                  );
                }
              }}
            >
              <Icon name={inCompare ? "check" : "compare"} size={16} />
              {inCompare ? t("models.detailInCompare") : t("models.detailCompareCta")}
            </button>
            <button
              className={`btn btn-ghost${watching ? " active" : ""}`}
              onClick={toggleWatch}
              aria-pressed={watching}
            >
              <Icon name="star" size={16} />
              {watching ? t("models.detailWatching") : t("models.detailWatchCta")}
            </button>
            {watchedToast && <span className="toast-inline">{t("models.detailWatchAdded")}</span>}
          </div>
        </div>

        <div className="model-hero-stats">
          {typeof model.benchmarks.coding === "number" && (
            <div className="hero-stat">
              <span>{t("compare.coding")}</span>
              <strong>{fmtNum(model.benchmarks.coding, locale)}</strong>
            </div>
          )}
          <div className="hero-stat">
            <span>{t("models.detailContext")}</span>
            <strong>{fmtNum(model.contextWindow / 1024, locale)}K</strong>
          </div>
          <div className="hero-stat">
            <span>{t("models.detailParams")}</span>
            <strong>
              {model.paramsTotalB}B
              {model.architecture === "moe" ? ` · ${model.paramsActiveB}B` : ""}
            </strong>
          </div>
          <div className="hero-stat">
            <span>{t("models.detailReleaseDate")}</span>
            <strong>{fmtDate(model.releaseDate, locale)}</strong>
          </div>
        </div>
      </header>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="section card">
            <SectionHeading title={t("models.detailSpecs")} />
            <div className="spec-grid">
              <Spec label={t("models.detailFamily")} value={model.family} />
              <Spec
                label={t("models.detailArchitecture")}
                value={model.architecture === "moe" ? "MoE" : "Dense"}
              />
              <Spec label={t("models.detailParams")} value={`${model.paramsTotalB}B`} />
              {model.architecture === "moe" && (
                <Spec label={t("models.detailActiveParams")} value={`${model.paramsActiveB}B`} />
              )}
              <Spec
                label={t("models.detailContext")}
                value={`${fmtNum(model.contextWindow, locale)} ${t("unit.tokens")}`}
              />
              <Spec
                label={t("models.detailMaxOutput")}
                value={`${fmtNum(model.maxOutput, locale)} ${t("unit.tokens")}`}
              />
              <Spec label={t("models.detailLayers")} value={String(model.layers)} />
              <Spec label={t("models.detailKvHeads")} value={String(model.kvHeads)} />
              <Spec label={t("models.detailFormula")} value={model.kvFormula.toUpperCase()} />
              <Spec label={t("fit.license")} value={licenseLabel(model.license, t)} />
              <Spec
                label={t("models.commercial")}
                value={model.commercialUse ? t("common.yes") : t("common.no")}
              />
              <Spec label={t("models.detailStatus")} value={model.status.toUpperCase()} />
            </div>
            <p className="note-line">
              <Icon name="info" size={13} />
              {t("models.detailContextNote")}
            </p>
          </section>

          <section className="section card">
            <SectionHeading title={t("models.detailBenchmarks")} subtitle={model.benchmarkSource} />
            <div className="bench-grid">
              {benchmarkEntries.map(([key, value]) => (
                <ScoreBar key={key} label={benchmarkLabel(key)} value={value} />
              ))}
            </div>
            <p className="note-line">
              <Icon name="alert" size={13} />
              {t("models.detailBenchmarkNote")}
            </p>
          </section>

          {model.openness === "open_weights" && (
            <section className="section card">
              <SectionHeading
                title={t("models.detailArtifacts")}
                subtitle={t("models.detailEstimate")}
              />
              <div
                className="table-wrap"
                tabIndex={0}
                role="region"
                aria-label={t("models.detailArtifacts")}
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t("models.detailQuant")}</th>
                      <th>{t("models.detailFormat")}</th>
                      <th>{t("models.detailSize")}</th>
                      <th>{t("fit.qualityDelta")}</th>
                      <th>{t("models.detailRuntimes")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {artifacts.map((artifact) => (
                      <tr key={artifact.quant} className={artifact.original ? "row-original" : ""}>
                        <td>
                          <strong>{artifact.quant}</strong>
                          {artifact.original && (
                            <Badge tone="violet">{t("models.detailOriginal")}</Badge>
                          )}
                        </td>
                        <td className="mono">{artifact.format}</td>
                        <td>{artifact.sizeGb.toFixed(1)} GB</td>
                        <td className={artifact.qualityDeltaPct === 0 ? "muted" : "delta"}>
                          {artifact.qualityDeltaPct === 0
                            ? "—"
                            : `${artifact.qualityDeltaPct.toFixed(1)}%`}
                        </td>
                        <td className="runtimes-cell">{artifact.runtimes.join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {model.price && (
            <section className="section card">
              <SectionHeading title={t("models.detailApiPrice")} />
              <div className="price-row">
                <div>
                  <span>{t("models.detailInput")}</span>
                  <strong>${model.price.input.toFixed(2)}</strong>
                  <small>{t("models.detailPerMillion")}</small>
                </div>
                <div>
                  <span>{t("models.detailOutput")}</span>
                  <strong>${model.price.output.toFixed(2)}</strong>
                  <small>{t("models.detailPerMillion")}</small>
                </div>
              </div>
              <p className="note-line">
                <Icon name="info" size={13} />
                {t("models.detailApiNote")}
              </p>
            </section>
          )}
        </div>

        <aside className="detail-side">
          {model.openness === "open_weights" && runCommand && (
            <section className="side-card card">
              <h3>{t("models.detailCommand")}</h3>
              <pre className="command-block">{runCommand}</pre>
              <CopyButton text={runCommand} label={t("fit.copyCommand")} />
              <p className="note-line">{t("fit.commandHint")}</p>
            </section>
          )}

          <section className="side-card card">
            <h3>{t("models.detailSources")}</h3>
            <ul className="source-list">
              {model.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noreferrer noopener">
                    <Icon name="external" size={14} />
                    {source.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {risk && (
            <section className="side-card card risk-card">
              <div className="risk-head">
                <h3>{t("risk.title")}</h3>
                <Badge
                  tone={risk.level === "high" ? "red" : risk.level === "medium" ? "amber" : "green"}
                >
                  {t(`risk.level.${risk.level}`)}
                </Badge>
              </div>
              {risk.findings.length === 0 ? (
                <p className="risk-empty">{t("risk.none")}</p>
              ) : (
                <ul className="risk-list">
                  {risk.findings.map((finding) => {
                    const keys = RISK_MESSAGE_KEYS[finding.id];
                    return (
                      <li key={finding.id} className={`risk-${finding.level}`}>
                        <strong>{keys ? t(keys.title) : finding.id}</strong>
                        <span>{keys ? t(keys.detail) : ""}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="note-line">
                <Icon name="info" size={13} />
                {t(risk.safeFormats ? "risk.filesSafe" : "risk.filesUnsafe")}
              </p>
              <p className="note-line">{t("risk.advice")}</p>
            </section>
          )}

          <section className="side-card card">
            <h3>{t("models.detailTags")}</h3>
            <div className="badge-row">
              {model.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          </section>

          <section className="side-card card">
            <h3>{t("compare.title")}</h3>
            <div className="side-related">
              {related.map((m) => (
                <Link key={m.id} to={`/models/${m.slug}`} className="side-related-item">
                  <span>{m.name}</span>
                  <Icon name="arrowRight" size={13} />
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="spec">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
