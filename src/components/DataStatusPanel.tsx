import { Icon } from "./Icon";
import { useI18n } from "../i18n";
import { fmtNum, fmtRelative } from "../lib/format";
import { useSync } from "../lib/sync";
import { Badge } from "./ui";

/*
 * Shows the health and freshness of the shared static data layer: when it was
 * generated, which sources succeeded, and what every record carries as
 * provenance. This is the user-facing answer to "can I trust this number?".
 */
export function DataStatusPanel() {
  const { t, locale } = useI18n();
  const { published, publishedLoading, publishedError } = useSync();

  if (publishedLoading) {
    return (
      <section className="section">
        <div className="card data-status loading">
          <Icon name="database" size={18} />
          <span>{t("data.loading")}</span>
        </div>
      </section>
    );
  }

  if (!published) return null;

  const { manifest, status, mode, stale } = published;
  const counts = manifest.counts;
  const countItems = [
    { key: "alerts", label: t("data.alerts"), value: counts.alerts },
    { key: "models", label: t("data.models"), value: counts.models },
    { key: "stories", label: t("data.stories"), value: counts.stories },
    { key: "releases", label: t("data.releases"), value: counts.releases },
    { key: "security", label: t("data.security"), value: counts.security },
    { key: "measurements", label: t("data.measurements"), value: counts.measurements ?? 0 },
  ];

  return (
    <section className="section">
      <div className="card data-status">
        <div className="data-status-head">
          <div className="data-status-title">
            <span className="data-status-icon">
              <Icon name="database" size={18} />
            </span>
            <div>
              <h3>{t("data.title")}</h3>
              <p className="muted">{t("data.subtitle")}</p>
            </div>
          </div>
          <Badge tone={mode === "live" && !stale ? "green" : "amber"} icon="refresh">
            {mode === "live" ? t("data.live") : t("data.bundled")}
          </Badge>
        </div>

        <div className="data-status-meta">
          <span>
            <Icon name="clock" size={14} />
            {t("data.generated", { time: fmtRelative(manifest.generatedAt, locale) })}
          </span>
          <span>
            <Icon name="layers" size={14} />
            {t("data.retention", { n: manifest.retentionDays })}
          </span>
          <span>
            <Icon name="shield" size={14} />
            {t("data.generator", { name: manifest.generator })}
          </span>
        </div>

        {stale && (
          <p className="data-status-warning">
            <Icon name="alert" size={15} />
            {t("data.stale")}
          </p>
        )}
        {publishedError && (
          <p className="data-status-warning">
            <Icon name="info" size={15} />
            {t("data.offline")}
          </p>
        )}

        <div className="data-counts" role="list">
          {countItems.map((item) => (
            <div className="data-count" role="listitem" key={item.key}>
              <span className="data-count-value">{fmtNum(item.value, locale)}</span>
              <span className="data-count-label">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="data-sources">
          <h4>{t("data.sources")}</h4>
          <ul>
            {status.sources.map((source) => (
              <li key={source.id} className={source.ok ? "ok" : "failed"}>
                <span className="data-source-dot" aria-hidden="true" />
                <span className="data-source-name">{source.name}</span>
                <span className="data-source-count">
                  {source.ok ? t("data.sourceCount", { n: source.count }) : t("data.failed")}
                </span>
                <span
                  className="data-source-confidence"
                  title={t("data.confidence", { level: source.confidence })}
                >
                  {source.confidence}
                </span>
                {source.error && (
                  <span className="data-source-error" title={source.error}>
                    <Icon name="alert" size={13} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <p className="data-status-note">
          <Icon name="info" size={14} />
          {t("data.note")}
        </p>
      </div>
    </section>
  );
}
