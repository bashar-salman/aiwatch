import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n";
import { fmtNum, fmtRelative } from "../lib/format";
import { models } from "../data/models";
import { sources } from "../data/sources";
import { devices } from "../data/hardware";
import { changeEvents } from "../data/events";
import { Link } from "../lib/router";
import { useSync, type SyncAlert } from "../lib/sync";
import { Icon } from "./Icon";

/*
 * Live update strip: the newest published/live alerts, one at a time.
 * It rotates slowly, pauses on hover, focus, a hidden tab, reduced motion or
 * the explicit control, and never stretches the page (fixed height).
 */

const ROTATE_MS = 6500;
const MAX_ITEMS = 8;

const KIND_KEY = {
  model: "alerts.kindModel",
  news: "alerts.kindNews",
  release: "alerts.kindRelease",
  security: "alerts.kindSecurity",
  measurement: "alerts.kindMeasurement",
} as const;

export function NewsTicker() {
  const { t, locale } = useI18n();
  const { alerts } = useSync();
  const openModels = useMemo(() => models.filter((m) => m.openness === "open_weights"), []);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const items = useMemo<SyncAlert[]>(
    () =>
      [...alerts]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .filter((item, position, all) => {
          const key = item.url || item.id;
          return all.findIndex((other) => (other.url || other.id) === key) === position;
        })
        .slice(0, MAX_ITEMS),
    [alerts],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    const legacy = media as MediaQueryList & {
      addListener?: (listener: () => void) => void;
      removeListener?: (listener: () => void) => void;
    };
    if (media.addEventListener) media.addEventListener("change", update);
    else legacy.addListener?.(update);
    return () => {
      if (media.removeEventListener) media.removeEventListener("change", update);
      else legacy.removeListener?.(update);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const paused = userPaused || hoverPaused || hidden || reduceMotion;

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % items.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const active = items[index % items.length];
  const direction = locale === "ar" ? -1 : 1;
  const step = (delta: number) =>
    setIndex((current) => (current + delta * direction + items.length) % items.length);

  return (
    <section
      className="news-ticker"
      role="region"
      aria-label={t("ticker.label")}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
    >
      <span className="news-ticker-badge">
        <span className="news-ticker-dot" aria-hidden="true" />
        {t("ticker.label")}
      </span>

      <div className="news-ticker-stats">
        <span className="ticker-stat">
          <Icon name="models" size={13} />
          <strong>{fmtNum(openModels.length, locale)}</strong>
          <span>{t("ticker.models")}</span>
        </span>
        <span className="ticker-stat">
          <Icon name="globe" size={13} />
          <strong>{fmtNum(sources.length, locale)}</strong>
          <span>{t("ticker.sources")}</span>
        </span>
      </div>

      <div className="news-ticker-item">
        <span className="news-ticker-kind">{t(KIND_KEY[active.kind] ?? "alerts.kindNews")}</span>
        <a
          className="news-ticker-title"
          href={active.url}
          target="_blank"
          rel="noreferrer noopener"
          title={active.title}
        >
          {active.title}
        </a>
        <span className="news-ticker-time">{fmtRelative(active.createdAt, locale)}</span>
      </div>

      <div className="news-ticker-controls">
        <button className="icon-btn small" onClick={() => step(-1)} aria-label={t("ticker.prev")}>
          <Icon name={direction === 1 ? "arrowLeft" : "arrowRight"} size={15} />
        </button>
        <button
          className="icon-btn small"
          onClick={() => setUserPaused((value) => !value)}
          aria-label={userPaused ? t("ticker.play") : t("ticker.pause")}
          aria-pressed={userPaused}
        >
          <Icon name={userPaused ? "play" : "pause"} size={14} />
        </button>
        <button className="icon-btn small" onClick={() => step(1)} aria-label={t("ticker.next")}>
          <Icon name={direction === 1 ? "arrowRight" : "arrowLeft"} size={15} />
        </button>
        <Link to="/alerts" className="text-link news-ticker-all">
          {t("ticker.all")}
        </Link>
      </div>

      <div className="news-ticker-stats news-ticker-stats-end">
        <span className="ticker-stat">
          <Icon name="cpu" size={13} />
          <strong>{fmtNum(devices.length, locale)}</strong>
          <span>{t("ticker.devices")}</span>
        </span>
        <span className="ticker-stat">
          <Icon name="chart" size={13} />
          <strong>{fmtNum(changeEvents.length, locale)}</strong>
          <span>{t("ticker.changes")}</span>
        </span>
      </div>
    </section>
  );
}
