import { useI18n } from "../i18n";
import { fmtNum, fmtRelative } from "../lib/format";
import { Link } from "../lib/router";
import { useSync } from "../lib/sync";
import { Icon } from "./Icon";

export function SnapshotPanel({ compact = false }: { compact?: boolean }) {
  const { t, locale } = useI18n();
  const { snapshot, alerts, syncing, sync, error, partial } = useSync();
  const unread = alerts.filter((alert) => !alert.read).length;

  const metrics = [
    { key: "sync.models", value: snapshot?.models.length ?? 0 },
    { key: "sync.news", value: snapshot?.stories.length ?? 0 },
    { key: "sync.releases", value: snapshot?.releases.length ?? 0 },
  ] as const;

  return (
    <section className={`snapshot-panel card${compact ? " compact" : ""}`}>
      <div className="snapshot-head">
        <div className="snapshot-title">
          <span className="snapshot-icon">
            <Icon name="database" size={19} />
          </span>
          <div>
            <span className="eyebrow">{t("sync.snapshot")}</span>
            <h3>{t("sync.title")}</h3>
            <p>
              {snapshot
                ? t("sync.lastSync", { time: fmtRelative(snapshot.syncedAt, locale) })
                : t("sync.never")}
            </p>
          </div>
        </div>

        <div className="snapshot-actions">
          {unread > 0 && (
            <Link to="/alerts" className="btn btn-small btn-ghost">
              <Icon name="bell" size={15} />
              {t("alerts.newCount", { n: unread })}
            </Link>
          )}
          <button
            className="btn btn-small btn-primary"
            onClick={() => void sync()}
            disabled={syncing}
          >
            <Icon name="refresh" size={15} className={syncing ? "spin" : undefined} />
            {syncing ? t("sync.syncing") : t("sync.now")}
          </button>
        </div>
      </div>

      <div className="snapshot-metrics">
        {metrics.map((metric) => (
          <div key={metric.key}>
            <span>{t(metric.key)}</span>
            <strong>{fmtNum(metric.value, locale)}</strong>
          </div>
        ))}
      </div>

      {!compact && snapshot && snapshot.sources.length > 0 && (
        <div className="snapshot-sources">
          <span className="meta-label">{t("sync.sources")}</span>
          {snapshot.sources.map((source) => (
            <span key={source.id} className={`snapshot-source${source.ok ? "" : " failed"}`}>
              <span className="snapshot-dot" />
              {source.label}
              <em>
                {source.ok ? t("sync.sourceOk", { n: source.count }) : t("sync.sourceFailed")}
              </em>
            </span>
          ))}
        </div>
      )}

      {error && (
        <p className="snapshot-message error">
          <Icon name="alert" size={14} />
          {t("sync.error")}
        </p>
      )}
      {!error && partial && (
        <p className="snapshot-message">
          <Icon name="info" size={14} />
          {t("sync.partial")}
        </p>
      )}

      {!compact && <p className="note-line muted">{t("sync.note")}</p>}
    </section>
  );
}
