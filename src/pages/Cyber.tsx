import { useMemo, useState } from "react";
import { models, modelCategories } from "../data/models";
import { agentCapabilityLabels, agentDeploymentLabels, agents } from "../data/agents";
import { securityEntries, securityFocusAreas, securityKinds } from "../data/security";
import type { SecurityFocus, SecurityKind } from "../data/types";
import { useI18n, type MessageKey } from "../i18n";
import { fmtCompact, fmtRelative, licenseLabel } from "../lib/format";
import { useLiveNews } from "../lib/live";
import { Link, useRoute } from "../lib/router";
import { useSync } from "../lib/sync";
import { Icon } from "../components/Icon";
import { ModelsTabs } from "../components/ModelsTabs";
import { Badge, ModelCard, PageHeader, SectionHeading } from "../components/ui";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const SEVERITY_LABEL: Record<string, MessageKey> = {
  critical: "cyber.severity.critical",
  high: "cyber.severity.high",
  medium: "cyber.severity.medium",
  low: "cyber.severity.low",
  unknown: "cyber.severity.unknown",
};

const securityAgents = agents.filter((agent) => agent.category === "security");

const SAFETY_KEYS = [
  ["cyber.safetyFormats", "cyber.safetyFormatsDesc"],
  ["cyber.safetySource", "cyber.safetySourceDesc"],
  ["cyber.safetyRemote", "cyber.safetyRemoteDesc"],
  ["cyber.safetyScan", "cyber.safetyScanDesc"],
] as const;

export function Cyber() {
  const { t, locale } = useI18n();
  const route = useRoute();
  const { published } = useSync();
  const [query, setQuery] = useState(route.query.get("q") ?? "");
  const [kind, setKind] = useState<SecurityKind | "all">("all");
  const [focus, setFocus] = useState<SecurityFocus | "all">("all");
  const news = useLiveNews("LLM security OR prompt injection OR AI red team OR model supply chain");

  const advisories = useMemo(
    () => (published?.alerts ?? []).filter((alert) => alert.kind === "security").slice(0, 6),
    [published],
  );

  const securityModels = useMemo(
    () => models.filter((model) => modelCategories(model).includes("cybersecurity")),
    [],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    securityEntries.forEach((entry) => map.set(entry.kind, (map.get(entry.kind) ?? 0) + 1));
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return securityEntries
      .filter((entry) => {
        if (kind !== "all" && entry.kind !== kind) return false;
        if (focus !== "all" && !entry.focus.includes(focus)) return false;
        if (!q) return true;
        return `${entry.name} ${entry.vendor} ${entry.description.en} ${entry.description.ar} ${entry.tags.join(" ")}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.updated.localeCompare(a.updated));
  }, [query, kind, focus]);

  const kindLabel = (id: SecurityKind) =>
    securityKinds.find((item) => item.id === id)?.label[locale] ?? id;
  const focusLabel = (id: SecurityFocus) =>
    securityFocusAreas.find((item) => item.id === id)?.label[locale] ?? id;

  const updatedLabel = (value: string) => {
    const [year, month] = value.split("-").map(Number);
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      month: "short",
      year: "numeric",
    }).format(new Date(year, month - 1, 1));
  };

  const reset = () => {
    setQuery("");
    setKind("all");
    setFocus("all");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.models")}
        title={t("cyber.title")}
        subtitle={t("cyber.subtitle")}
        actions={<Badge tone="green">{t("cyber.count", { n: securityEntries.length })}</Badge>}
      />

      <h2 className="sr-only">{t("nav.models")}</h2>

      <ModelsTabs active="cyber" />

      <section className="section">
        <div className="home-split cyber-top">
          <div className="live-card card">
            <div className="live-head">
              <div className="live-title">
                <span className={`live-dot${news.error ? " error" : ""}`} />
                <h3>{t("cyber.live")}</h3>
              </div>
              <button
                className="icon-btn small"
                onClick={news.refresh}
                aria-label={t("sources.refresh")}
                title={t("sources.refresh")}
              >
                <Icon name="refresh" size={15} />
              </button>
            </div>
            <p className="live-desc">{t("cyber.liveDesc")}</p>
            {news.loading && (
              <div className="skeleton-list" role="status" aria-label={t("common.loading")}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div className="skeleton-row" key={i} />
                ))}
              </div>
            )}
            {!news.loading && news.error && (
              <div className="live-error">
                <Icon name="alert" size={16} />
                <span>{t("sources.errorLive")}</span>
              </div>
            )}
            {!news.loading && !news.error && (
              <ul className="live-list">
                {(news.data ?? []).slice(0, 7).map((hit) => (
                  <li className="live-item" key={hit.objectID}>
                    <a
                      className="live-item-title"
                      href={hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {hit.title}
                      <Icon name="external" size={12} />
                    </a>
                    <span className="live-item-meta">
                      <span>{hostOf(hit.url || "news.ycombinator.com")}</span>
                      <span>▲ {fmtCompact(hit.points, locale)}</span>
                      <span>{fmtRelative(hit.created_at, locale)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note-line muted">Hacker News · Algolia public API</p>
          </div>

          <aside className="cyber-callout card">
            <span className="cyber-callout-icon">
              <Icon name="shield" size={22} />
            </span>
            <h3>{t("cyber.models")}</h3>
            <p>{t("cyber.modelsSubtitle")}</p>
            <div className="cyber-model-links">
              {securityModels.map((model) => (
                <Link key={model.id} to={`/models/${model.slug}`} className="cyber-model-link">
                  <span>
                    <strong>{model.name}</strong>
                    <small>
                      {model.paramsTotalB}B · {licenseLabel(model.license, t)}
                    </small>
                  </span>
                  <Icon name="arrowRight" size={14} />
                </Link>
              ))}
            </div>
            <Link to="/models" className="btn btn-ghost btn-block">
              {t("cyber.securityModelsCta")}
              <Icon name="arrowRight" size={14} />
            </Link>
            <p className="note-line muted">{t("cyber.note")}</p>
          </aside>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title={t("cyber.tools")}
          subtitle={t("cyber.toolsSubtitle")}
          action={<span className="sample-pill">{t("common.sampleData")}</span>}
        />

        <div className="filter-panel card">
          <div className="search-field">
            <Icon name="search" size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("cyber.searchPlaceholder")}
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

          <div className="chip-row">
            <button
              className={`chip${kind === "all" ? " active" : ""}`}
              onClick={() => setKind("all")}
            >
              {t("common.all")}
              <span className="chip-count">{securityEntries.length}</span>
            </button>
            {securityKinds.map((item) => (
              <button
                key={item.id}
                className={`chip${kind === item.id ? " active" : ""}`}
                onClick={() => setKind(item.id)}
              >
                {item.label[locale]}
                <span className="chip-count">{counts.get(item.id) ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="filter-grid compact-filter-grid cyber-focus-row">
            <label>
              <span>{t("cyber.focus")}</span>
              <select
                value={focus}
                onChange={(e) => setFocus(e.target.value as SecurityFocus | "all")}
              >
                <option value="all">{t("cyber.allFocus")}</option>
                {securityFocusAreas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label[locale]}
                  </option>
                ))}
              </select>
            </label>

            <button className="btn btn-ghost filter-reset" onClick={reset}>
              <Icon name="refresh" size={15} />
              {t("common.reset")}
            </button>
          </div>
        </div>

        <div className="results-bar">
          <span>{t("cyber.count", { n: filtered.length })}</span>
          {filtered.length === 0 && <span className="muted">{t("cyber.empty")}</span>}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state card">
            <Icon name="shield" size={30} />
            <h3>{t("common.noResults")}</h3>
            <p>{t("cyber.empty")}</p>
            <button className="btn btn-primary" onClick={reset}>
              {t("common.reset")}
            </button>
          </div>
        ) : (
          <div className="security-grid">
            {filtered.map((entry) => (
              <article className="security-card card" key={entry.id}>
                <div className="source-card-head">
                  <span className="source-icon">
                    <Icon
                      name={
                        entry.kind === "platform"
                          ? "layers"
                          : entry.kind === "model"
                            ? "models"
                            : entry.kind === "benchmark"
                              ? "chart"
                              : entry.kind === "framework"
                                ? "book"
                                : "shield"
                      }
                      size={18}
                    />
                  </span>
                  <div className="source-card-title">
                    <h3>{entry.name}</h3>
                    <span>
                      {entry.vendor} · {kindLabel(entry.kind)}
                    </span>
                  </div>
                  <Badge tone={entry.openSource ? "green" : "amber"}>
                    {entry.openSource ? t("cyber.open") : t("cyber.commercial")}
                  </Badge>
                </div>

                <p>{entry.description[locale]}</p>

                <div className="badge-row">
                  {entry.focus.map((item) => (
                    <Badge key={item} tone="violet">
                      {focusLabel(item)}
                    </Badge>
                  ))}
                  {entry.highlight && <Badge tone="blue">{t("common.new")}</Badge>}
                </div>

                <div className="security-card-foot">
                  <span className="security-meta">
                    {entry.license} · {t("cyber.updated", { date: updatedLabel(entry.updated) })}
                  </span>
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-link"
                  >
                    {t("cyber.visit")} <Icon name="external" size={12} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHeading
          title={t("cyber.advisories")}
          subtitle={t("cyber.advisoriesSubtitle")}
          action={
            <Link to="/alerts" className="btn btn-small btn-ghost">
              {t("common.viewAll")} <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        {advisories.length === 0 ? (
          <p className="muted">{t("cyber.noAdvisories")}</p>
        ) : (
          <div className="advisory-list">
            {advisories.map((alert) => {
              const level =
                alert.tags.find((tag) => ["critical", "high", "medium", "low"].includes(tag)) ??
                "unknown";
              return (
                <a
                  key={alert.id}
                  className="advisory-card card"
                  href={alert.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <div className="advisory-head">
                    <Badge
                      tone={
                        level === "critical" || level === "high"
                          ? "red"
                          : level === "medium"
                            ? "amber"
                            : "blue"
                      }
                    >
                      {t(SEVERITY_LABEL[level] ?? "cyber.severity.unknown")}
                    </Badge>
                    <span className="advisory-id">{alert.id.replace(/^security:/, "")}</span>
                    <span className="advisory-time">{fmtRelative(alert.publishedAt, locale)}</span>
                  </div>
                  <strong>{alert.title}</strong>
                  <p>{alert.summary}</p>
                  <span className="advisory-source">
                    {alert.sourceName} <Icon name="external" size={12} />
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHeading title={t("cyber.safety")} subtitle={t("cyber.safetySubtitle")} />
        <div className="safety-grid">
          {SAFETY_KEYS.map(([title, detail]) => (
            <div className="safety-card card" key={title}>
              <span className="safety-icon">
                <Icon name="shield" size={16} />
              </span>
              <h3>{t(title)}</h3>
              <p>{t(detail)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title={t("cyber.agents")}
          subtitle={t("cyber.agentsSubtitle")}
          action={
            <Link to="/agents" className="btn btn-small btn-ghost">
              {t("common.viewAll")} <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        <div className="safety-grid">
          {securityAgents.map((agent) => (
            <a
              className="safety-card card"
              key={agent.id}
              href={agent.url}
              target="_blank"
              rel="noreferrer noopener"
            >
              <span className="safety-icon">
                <Icon name="sparkles" size={16} />
              </span>
              <h3>{agent.name}</h3>
              <p>{agent.description[locale]}</p>
              <span className="news-meta">
                <span>{agent.vendor}</span>
                <span>{agentDeploymentLabels[agent.deployment][locale]}</span>
                {agent.capabilities.slice(0, 2).map((capability) => (
                  <span key={capability}>{agentCapabilityLabels[capability][locale]}</span>
                ))}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title={t("cyber.models")}
          subtitle={t("cyber.modelsSubtitle")}
          action={
            <Link to="/models" className="btn btn-small btn-ghost">
              {t("common.viewAll")} <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        <div className="model-grid">
          {securityModels.map((model) => (
            <ModelCard key={model.id} model={model} />
          ))}
        </div>
      </section>
    </div>
  );
}
