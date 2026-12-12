import { useEffect, useMemo, useRef, useState } from "react";
import { licenseLabel } from "../lib/format";
import { models } from "../data/models";
import { devices } from "../data/hardware";
import { sources } from "../data/sources";
import { securityEntries } from "../data/security";
import { useI18n } from "../i18n";
import { navigate } from "../lib/router";
import { useSync } from "../lib/sync";
import { Icon } from "./Icon";

const PAGES = [
  { to: "/models", key: "nav.models", icon: "models" },
  { to: "/agents", key: "nav.agents", icon: "sparkles" },
  { to: "/tools", key: "nav.tools", icon: "sliders" },
  { to: "/projects", key: "nav.projects", icon: "layers" },
  { to: "/news", key: "nav.news", icon: "book" },
  { to: "/models/cyber", key: "cyber.title", icon: "shield" },
  { to: "/fit", key: "nav.fit", icon: "zap" },
  { to: "/hardware", key: "nav.hardware", icon: "cpu" },
  { to: "/compare", key: "nav.compare", icon: "compare" },
  { to: "/watchlist", key: "nav.watchlist", icon: "star" },
  { to: "/sources", key: "nav.sources", icon: "globe" },
  { to: "/alerts", key: "nav.alerts", icon: "bell" },
  { to: "/settings", key: "nav.settings", icon: "settings" },
  { to: "/about", key: "nav.about", icon: "info" },
] as const;

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: Props) {
  const { t, locale } = useI18n();
  const { published } = useSync();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        models: models.filter((m) => m.highlight).slice(0, 5),
        devices: devices.slice(0, 3),
        sources: sources.slice(0, 3),
        security: [],
        pages: [],
        advisories: [],
      };
    }
    const advisories = (published?.alerts ?? [])
      .filter((alert) => alert.kind === "security")
      .filter((alert) =>
        [alert.id, alert.title, alert.summary ?? "", ...alert.tags]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 3);
    return {
      models: models
        .filter((m) =>
          [m.name, m.vendor, m.family, m.slug, ...m.tags].join(" ").toLowerCase().includes(q),
        )
        .slice(0, 6),
      devices: devices.filter((d) => `${d.vendor} ${d.name}`.toLowerCase().includes(q)).slice(0, 4),
      sources: sources
        .filter((s) => `${s.name} ${s.description[locale]} ${s.category}`.toLowerCase().includes(q))
        .slice(0, 4),
      security: securityEntries
        .filter((entry) =>
          [entry.name, entry.vendor, ...entry.tags, entry.description[locale]]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 4),
      pages: PAGES.filter((page) => t(page.key).toLowerCase().includes(q)).slice(0, 4),
      advisories,
    };
  }, [query, locale, published, t]);

  const total =
    results.models.length +
    results.devices.length +
    results.sources.length +
    results.security.length +
    results.pages.length +
    results.advisories.length;

  if (!open) return null;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label={t("common.search")}>
      <button className="search-backdrop" aria-label={t("common.close")} onClick={onClose} />
      <div className="search-panel">
        <div className="search-input-row">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            aria-label={t("common.search")}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              if (results.models[0]) {
                navigate(`/models/${results.models[0].slug}`);
                onClose();
              } else if (results.security[0]) {
                navigate(`/models/cyber?q=${encodeURIComponent(results.security[0].name)}`);
                onClose();
              } else if (results.pages[0]) {
                navigate(results.pages[0].to);
                onClose();
              } else if (results.devices[0]) {
                navigate(`/fit?device=${results.devices[0].id}`);
                onClose();
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="search-results">
          <span className="sr-only" role="status">
            {t("search.resultsCount", { n: total })}
          </span>
          {total === 0 && <div className="search-empty">{t("search.noResults")}</div>}

          {results.models.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.models")}</div>
              {results.models.map((m) => (
                <button
                  key={m.id}
                  className="search-item"
                  onClick={() => {
                    navigate(`/models/${m.slug}`);
                    onClose();
                  }}
                >
                  <span className="search-item-icon">
                    <Icon name="models" size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{m.name}</span>
                    <span className="search-item-sub">
                      {m.vendor} · {m.paramsTotalB}B · {licenseLabel(m.license, t)}
                    </span>
                  </span>
                  <Icon name="arrowUpRight" size={14} />
                </button>
              ))}
            </div>
          )}

          {results.security.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.security")}</div>
              {results.security.map((entry) => (
                <button
                  key={entry.id}
                  className="search-item"
                  onClick={() => {
                    navigate(`/models/cyber?q=${encodeURIComponent(entry.name)}`);
                    onClose();
                  }}
                >
                  <span className="search-item-icon">
                    <Icon name="shield" size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{entry.name}</span>
                    <span className="search-item-sub">
                      {entry.vendor} · {entry.tags.slice(0, 2).join(" · ")}
                    </span>
                  </span>
                  <Icon name="arrowRight" size={14} />
                </button>
              ))}
            </div>
          )}

          {results.advisories.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.advisories")}</div>
              {results.advisories.map((alert) => (
                <a
                  key={alert.id}
                  className="search-item"
                  href={alert.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={onClose}
                >
                  <span className="search-item-icon">
                    <Icon name="alert" size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{alert.title}</span>
                    <span className="search-item-sub">{alert.sourceName}</span>
                  </span>
                  <Icon name="external" size={14} />
                </a>
              ))}
            </div>
          )}

          {results.pages.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.pages")}</div>
              {results.pages.map((page) => (
                <button
                  key={page.to}
                  className="search-item"
                  onClick={() => {
                    navigate(page.to);
                    onClose();
                  }}
                >
                  <span className="search-item-icon">
                    <Icon name={page.icon} size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{t(page.key)}</span>
                    <span className="search-item-sub">{page.to}</span>
                  </span>
                  <Icon name="arrowRight" size={14} />
                </button>
              ))}
            </div>
          )}

          {results.devices.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.devices")}</div>
              {results.devices.map((d) => (
                <button
                  key={d.id}
                  className="search-item"
                  onClick={() => {
                    navigate(`/fit?device=${d.id}`);
                    onClose();
                  }}
                >
                  <span className="search-item-icon">
                    <Icon name="cpu" size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{d.name}</span>
                    <span className="search-item-sub">
                      {d.vendor} · {d.vramGb} GB · {d.bandwidthGbs} GB/s
                    </span>
                  </span>
                  <Icon name="arrowUpRight" size={14} />
                </button>
              ))}
            </div>
          )}

          {results.sources.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t("search.sources")}</div>
              {results.sources.map((s) => (
                <a
                  key={s.id}
                  className="search-item"
                  href={s.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={onClose}
                >
                  <span className="search-item-icon">
                    <Icon name="globe" size={16} />
                  </span>
                  <span className="search-item-main">
                    <span>{s.name}</span>
                    <span className="search-item-sub">{s.description[locale]}</span>
                  </span>
                  <Icon name="external" size={14} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="search-footer">
          <span>{t("search.hint")}</span>
          <span className="muted">AIWatch</span>
        </div>
      </div>
    </div>
  );
}
