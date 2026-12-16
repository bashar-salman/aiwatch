import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { fmtRelative } from "../lib/format";
import { useSync, type AlertKind } from "../lib/sync";
import { Icon } from "../components/Icon";
import { SnapshotPanel } from "../components/SnapshotPanel";
import { Badge, EmptyState, PageHeader } from "../components/ui";
import { CopyLinkButton } from "../components/CopyLinkButton";
import { setQueryParams } from "../lib/router";
import { Pagination } from "../components/Pagination";

type Filter = "all" | AlertKind;
const DAY = 86_400_000;

const KIND_ICON = {
  model: "models",
  news: "sparkles",
  release: "github",
  security: "shield",
  measurement: "chart",
} as const;

export function Alerts() {
  const { t, locale } = useI18n();
  const { alerts, unreadCount, syncing, sync, markRead, markAllRead, publishedLoading } = useSync();
  const [filter, setFilter] = useState<Filter>(
    () => (new URLSearchParams(window.location.search).get("kind") as Filter) || "all",
  );
  const [unreadOnly, setUnreadOnly] = useState(
    () => new URLSearchParams(window.location.search).get("unread") === "1",
  );
  const [page, setPage] = useState(() => {
    const value = Number.parseInt(
      new URLSearchParams(window.location.search).get("page") ?? "1",
      10,
    );
    return Number.isFinite(value) && value > 0 ? value : 1;
  });
  const listRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 20;

  const counts = useMemo(
    () => ({
      all: alerts.length,
      model: alerts.filter((alert) => alert.kind === "model").length,
      news: alerts.filter((alert) => alert.kind === "news").length,
      release: alerts.filter((alert) => alert.kind === "release").length,
      security: alerts.filter((alert) => alert.kind === "security").length,
      measurement: alerts.filter((alert) => alert.kind === "measurement").length,
    }),
    [alerts],
  );

  const visible = useMemo(
    () =>
      alerts.filter((alert) => {
        if (filter !== "all" && alert.kind !== filter) return false;
        if (unreadOnly && alert.read) return false;
        return true;
      }),
    [alerts, filter, unreadOnly],
  );

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setPage(1);
  }, [filter, unreadOnly]);

  useEffect(() => {
    setQueryParams({
      kind: filter === "all" ? null : filter,
      unread: unreadOnly ? "1" : null,
      page: page > 1 ? String(page) : null,
    });
  }, [filter, unreadOnly, page]);

  const changePage = (next: number) => {
    setPage(next);
    listRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const kindLabel = (kind: AlertKind, createdAt: string) => {
    if (kind === "model") {
      const age = Date.now() - Date.parse(createdAt);
      return Number.isFinite(age) && age > 30 * DAY
        ? t("alerts.kindRising")
        : t("alerts.kindModel");
    }
    if (kind === "news") return t("alerts.kindNews");
    if (kind === "security") return t("alerts.kindSecurity");
    if (kind === "measurement") return t("alerts.kindMeasurement");
    return t("alerts.kindRelease");
  };

  const chips: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: t("alerts.all"), count: counts.all },
    { id: "model", label: t("alerts.models"), count: counts.model },
    { id: "news", label: t("alerts.news"), count: counts.news },
    { id: "release", label: t("alerts.releases"), count: counts.release },
    { id: "security", label: t("alerts.security"), count: counts.security },
    { id: "measurement", label: t("alerts.measurements"), count: counts.measurement },
  ];

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.alerts")}
        title={t("alerts.title")}
        subtitle={t("alerts.subtitle")}
        actions={
          <div className="header-btn-row">
            <Badge tone={unreadCount > 0 ? "amber" : "default"} icon="bell">
              {t("alerts.unread", { n: unreadCount })}
            </Badge>
            <CopyLinkButton />
          </div>
        }
      />

      <h2 className="sr-only">{t("nav.alerts")}</h2>

      <SnapshotPanel />

      <section className="section">
        <div className="alert-toolbar card">
          <div className="chip-row" role="group" aria-label={t("alerts.filters")}>
            {chips.map((chip) => (
              <button
                key={chip.id}
                className={`chip${filter === chip.id ? " active" : ""}`}
                onClick={() => setFilter(chip.id)}
                aria-pressed={filter === chip.id}
              >
                {chip.label}
                <span className="chip-count">{chip.count}</span>
              </button>
            ))}
          </div>

          <div className="alert-toolbar-actions">
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => setUnreadOnly(event.target.checked)}
              />
              <span>{t("alerts.unreadOnly")}</span>
            </label>
            <button
              className="btn btn-small btn-ghost"
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              <Icon name="checkCircle" size={15} />
              {t("alerts.markAllRead")}
            </button>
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

        <div className="results-bar">
          <span>{t("alerts.newCount", { n: visible.length })}</span>
          <span className="muted">{t("alerts.syncHint")}</span>
        </div>

        {publishedLoading && alerts.length === 0 ? (
          <div className="list-skeleton card" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="skeleton skeleton-row tall" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon="bell"
            title={t("common.noResults")}
            action={
              <>
                {(filter !== "all" || unreadOnly) && alerts.length > 0 && (
                  <button
                    className="btn btn-primary btn-small"
                    onClick={() => {
                      setFilter("all");
                      setUnreadOnly(false);
                    }}
                  >
                    <Icon name="close" size={14} />
                    {t("common.clearFilters")}
                  </button>
                )}
                <button
                  className="btn btn-primary btn-small"
                  onClick={() => void sync()}
                  disabled={syncing}
                >
                  <Icon name="refresh" size={14} />
                  {syncing ? t("sync.syncing") : t("sync.now")}
                </button>
              </>
            }
          >
            {alerts.length === 0 ? t("alerts.empty") : t("alerts.emptyFiltered")}
          </EmptyState>
        ) : (
          <>
            <div className="alert-list" ref={listRef}>
              {visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((alert) => (
                <article className={`alert-card card${alert.read ? " read" : ""}`} key={alert.id}>
                  <span className={`alert-icon ${alert.kind}`}>
                    <Icon name={KIND_ICON[alert.kind]} size={18} />
                  </span>

                  <div className="alert-body">
                    <div className="alert-head">
                      <span className={`alert-kind ${alert.kind}`}>
                        {kindLabel(alert.kind, alert.createdAt)}
                      </span>
                      <span className="alert-time">{fmtRelative(alert.createdAt, locale)}</span>
                    </div>
                    <a
                      className="alert-title"
                      href={alert.url}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <span>{alert.title}</span>
                      <Icon name="external" size={13} />
                    </a>
                    {alert.summary && <p className="alert-summary">{alert.summary}</p>}
                    <div className="alert-meta">
                      <span>{t("alerts.from", { source: alert.source })}</span>
                      {alert.meta && <span>{alert.meta}</span>}
                    </div>
                  </div>

                  {alert.read ? (
                    <span className="alert-read" title={t("alerts.markRead")}>
                      <Icon name="checkCircle" size={16} />
                    </span>
                  ) : (
                    <button
                      className="icon-btn small alert-mark"
                      onClick={() => markRead(alert.id)}
                      aria-label={t("alerts.markRead")}
                      title={t("alerts.markRead")}
                    >
                      <Icon name="check" size={15} />
                    </button>
                  )}
                </article>
              ))}
            </div>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={visible.length}
              onChange={changePage}
            />
          </>
        )}
      </section>

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("alerts.snapshotHint")}
      </p>
    </div>
  );
}
