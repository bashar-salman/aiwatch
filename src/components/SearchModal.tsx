import { useEffect, useMemo, useRef, useState } from "react";
import { models } from "../data/models";
import { devices } from "../data/hardware";
import { sources } from "../data/sources";
import { useI18n } from "../i18n";
import { navigate } from "../lib/router";
import { Icon } from "./Icon";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: Props) {
  const { t, locale } = useI18n();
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
      };
    }
    return {
      models: models
        .filter((m) =>
          [m.name, m.vendor, m.family, m.slug, ...m.tags].join(" ").toLowerCase().includes(q),
        )
        .slice(0, 6),
      devices: devices
        .filter((d) => `${d.vendor} ${d.name}`.toLowerCase().includes(q))
        .slice(0, 4),
      sources: sources
        .filter((s) => `${s.name} ${s.description[locale]} ${s.category}`.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [query, locale]);

  const total = results.models.length + results.devices.length + results.sources.length;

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
              if (e.key === "Enter" && results.models[0]) {
                navigate(`/models/${results.models[0].slug}`);
                onClose();
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="search-results">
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
                      {m.vendor} · {m.paramsTotalB}B · {m.license}
                    </span>
                  </span>
                  <Icon name="arrowUpRight" size={14} />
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
