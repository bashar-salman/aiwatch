import { useMemo, useState } from "react";
import { changeEvents } from "../data/events";
import { modelBySlug, models } from "../data/models";
import type { ChangeType } from "../data/types";
import { useI18n } from "../i18n";
import { Link } from "../lib/router";
import { useStoredState } from "../lib/storage";
import { Icon } from "../components/Icon";
import { Badge, EventItem, PageHeader } from "../components/ui";

const TYPES: Array<{
  id: ChangeType | "all";
  key:
    | "watchlist.allTypes"
    | "watchlist.release"
    | "watchlist.price"
    | "watchlist.benchmark"
    | "watchlist.deprecation"
    | "watchlist.project";
}> = [
  { id: "all", key: "watchlist.allTypes" },
  { id: "release", key: "watchlist.release" },
  { id: "price", key: "watchlist.price" },
  { id: "benchmark", key: "watchlist.benchmark" },
  { id: "deprecation", key: "watchlist.deprecation" },
  { id: "project", key: "watchlist.project" },
];

export function Watchlist() {
  const { t } = useI18n();
  const [watchlist, setWatchlist] = useStoredState<string[]>("watchlist", []);
  const [read, setRead] = useStoredState<string[]>("readEvents", []);
  const [type, setType] = useState<ChangeType | "all">("all");
  const [scope, setScope] = useState<"mine" | "all">("mine");

  const watchedModels = useMemo(
    () => watchlist.map((slug) => modelBySlug(slug)).filter(Boolean),
    [watchlist],
  );

  const events = useMemo(() => {
    return changeEvents
      .filter((event) => (type === "all" ? true : event.type === type))
      .filter((event) =>
        scope === "all" ? true : !!event.entitySlug && watchlist.includes(event.entitySlug),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [type, scope, watchlist]);

  const unreadCount = events.filter((e) => !read.includes(e.id)).length;

  const remove = (slug: string) => setWatchlist((prev) => prev.filter((s) => s !== slug));

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.watchlist")}
        title={t("watchlist.title")}
        subtitle={t("watchlist.subtitle")}
        actions={
          <div className="header-btn-row">
            <Badge tone="violet">{t("watchlist.followed", { n: watchlist.length })}</Badge>
            {unreadCount > 0 && (
              <button
                className="btn btn-small btn-ghost"
                onClick={() => setRead(changeEvents.map((e) => e.id))}
              >
                <Icon name="checkCircle" size={14} /> {t("watchlist.markAll")}
              </button>
            )}
            {watchlist.length > 0 && (
              <button
                className="btn btn-small btn-ghost danger-text"
                onClick={() => setWatchlist([])}
              >
                <Icon name="trash" size={14} /> {t("watchlist.clear")}
              </button>
            )}
          </div>
        }
      />

      <h2 className="sr-only">{t("nav.watchlist")}</h2>

      {watchlist.length === 0 ? (
        <div className="empty-state card">
          <Icon name="star" size={34} />
          <h3>{t("watchlist.empty")}</h3>
          <p>{t("watchlist.emptyHint")}</p>
          <Link to="/models" className="btn btn-primary">
            <Icon name="models" size={16} /> {t("watchlist.addFromModels")}
          </Link>
        </div>
      ) : (
        <div className="watchlist-layout">
          <aside className="watch-side card">
            <h3>{t("watchlist.watched")}</h3>
            <ul className="watch-models">
              {watchedModels.map((model) =>
                model ? (
                  <li key={model.id}>
                    <Link to={`/models/${model.slug}`} className="watch-model-link">
                      <span className="vendor-dot" data-vendor={model.vendor.split(" ")[0]} />
                      <span>
                        <strong>{model.name}</strong>
                        <small>{model.vendor}</small>
                      </span>
                    </Link>
                    <button
                      className="icon-btn small danger"
                      onClick={() => remove(model.slug)}
                      aria-label={t("watchlist.remove")}
                      title={t("watchlist.remove")}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
            <Link to="/models" className="btn btn-ghost btn-small btn-block">
              <Icon name="plus" size={14} /> {t("watchlist.addFromModels")}
            </Link>
            <div className="summary-note">
              <Icon name="info" size={13} />
              {t("watchlist.alertNote")}
            </div>
          </aside>

          <section className="watch-feed card">
            <div className="feed-toolbar">
              <div className="segmented">
                <button
                  className={scope === "mine" ? "active" : ""}
                  onClick={() => setScope("mine")}
                >
                  {t("watchlist.watched")}
                </button>
                <button className={scope === "all" ? "active" : ""} onClick={() => setScope("all")}>
                  {t("common.all")}
                </button>
              </div>
              <div className="chip-row">
                {TYPES.map((item) => (
                  <button
                    key={item.id}
                    className={`chip${type === item.id ? " active" : ""}`}
                    onClick={() => setType(item.id)}
                  >
                    {t(item.key)}
                  </button>
                ))}
              </div>
            </div>

            <div className="feed-count">
              <span>{t("watchlist.matches", { n: events.length })}</span>
              <span className="muted">{t("watchlist.sampleNote")}</span>
            </div>

            <div className="timeline">
              {events.map((event) => (
                <EventItem key={event.id} event={event} unread={!read.includes(event.id)} />
              ))}
              {events.length === 0 && (
                <p className="muted empty-feed">{t("watchlist.noMatches")}</p>
              )}
            </div>
          </section>
        </div>
      )}

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>{t("home.featuredTitle")}</h2>
            <p>{t("watchlist.emptyHint")}</p>
          </div>
        </div>
        <div className="chip-row">
          {models.slice(0, 10).map((model) => (
            <button
              key={model.id}
              className={`chip${watchlist.includes(model.slug) ? " active" : ""}`}
              onClick={() =>
                setWatchlist((prev) =>
                  prev.includes(model.slug)
                    ? prev.filter((s) => s !== model.slug)
                    : [...prev, model.slug],
                )
              }
            >
              <Icon name="star" size={12} />
              {model.name}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
