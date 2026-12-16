import { useEffect, useMemo, useRef, useState } from "react";
import { models } from "../data/models";
import { devices } from "../data/hardware";
import { sources } from "../data/sources";
import { securityEntries } from "../data/security";
import { agents } from "../data/agents";
import { tools } from "../data/tools";
import { projects } from "../data/projects";
import { useI18n } from "../i18n";
import { navigate } from "../lib/router";
import { useSync } from "../lib/sync";
import { useTheme } from "../lib/theme";
import { Icon, type IconName } from "./Icon";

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

interface Entry {
  key: string;
  group: string;
  icon: IconName;
  title: string;
  sub: string;
  href?: string;
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: Props) {
  const { t, locale, toggleLocale } = useI18n();
  const { published, sync } = useSync();
  const { resolved, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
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

  const entries = useMemo<Entry[]>(() => {
    const q = query.trim().toLowerCase();
    const isDefault = q === "";
    const matches = (...parts: Array<string | undefined>) =>
      !q || parts.filter(Boolean).join(" ").toLowerCase().includes(q);
    const out: Entry[] = [];
    const internal = (to: string) => () => {
      navigate(to);
      onClose();
    };
    const external = (href: string) => () => {
      window.open(href, "_blank", "noopener,noreferrer");
      onClose();
    };

    const groups = {
      actions: t("search.actions"),
      pages: t("search.pages"),
      models: t("search.models"),
      agents: t("search.agents"),
      tools: t("search.tools"),
      projects: t("search.projects"),
      devices: t("search.devices"),
      security: t("search.security"),
      advisories: t("search.advisories"),
      sources: t("search.sources"),
    };

    const actionEntries: Entry[] = [
      {
        key: "action-theme",
        group: groups.actions,
        icon: resolved === "dark" ? "sun" : "moon",
        title: t("search.actionTheme"),
        sub: "T",
        run: () => {
          setTheme(resolved === "dark" ? "light" : "dark");
          onClose();
        },
      },
      {
        key: "action-lang",
        group: groups.actions,
        icon: "globe",
        title: t("search.actionLang"),
        sub: "L",
        run: () => {
          toggleLocale();
          onClose();
        },
      },
      {
        key: "action-sync",
        group: groups.actions,
        icon: "refresh",
        title: t("search.actionSync"),
        sub: "S",
        run: () => {
          void sync();
          onClose();
        },
      },
    ];
    out.push(...actionEntries.filter((entry) => isDefault || matches(entry.title)));

    const pageEntries: Entry[] = PAGES.filter((page) => matches(t(page.key), page.to)).map(
      (page) => ({
        key: `page-${page.to}`,
        group: groups.pages,
        icon: page.icon,
        title: t(page.key),
        sub: page.to,
        run: internal(page.to),
      }),
    );
    out.push(...(isDefault ? [] : pageEntries.slice(0, 4)));

    const modelEntries: Entry[] = models
      .filter((m) => matches(m.name, m.vendor, m.family, m.slug, ...m.tags))
      .filter((m) => (isDefault ? m.highlight : true))
      .slice(0, isDefault ? 5 : 6)
      .map((m) => ({
        key: `model-${m.id}`,
        group: groups.models,
        icon: "models",
        title: m.name,
        sub: `${m.vendor} · ${m.paramsTotalB}B`,
        run: internal(`/models/${m.slug}`),
      }));
    out.push(...modelEntries);

    const securityMatches: Entry[] = securityEntries
      .filter(() => !isDefault)
      .filter((entry) =>
        matches(entry.name, entry.vendor, entry.description[locale], ...entry.tags),
      )
      .slice(0, 4)
      .map((entry) => ({
        key: `security-${entry.id}`,
        group: groups.security,
        icon: "shield" as IconName,
        title: entry.name,
        sub: `${entry.vendor} · ${entry.tags.slice(0, 2).join(" · ")}`,
        run: internal(`/models/cyber?q=${encodeURIComponent(entry.name)}`),
      }));
    out.push(...securityMatches);

    const agentEntries: Entry[] = agents
      .filter((a) => matches(a.name, a.vendor, a.category, a.description.en, a.description.ar))
      .filter((a) => (isDefault ? a.highlight : true))
      .slice(0, isDefault ? 4 : 5)
      .map((a) => ({
        key: `agent-${a.id}`,
        group: groups.agents,
        icon: "sparkles" as IconName,
        title: a.name,
        sub: a.vendor,
        run: internal(`/agents?q=${encodeURIComponent(a.name)}`),
      }));
    out.push(...agentEntries);

    const toolEntries: Entry[] = tools
      .filter((item) =>
        matches(
          item.name,
          item.vendor,
          item.category,
          item.description.en,
          item.description.ar,
          ...item.tags,
        ),
      )
      .filter((item) => (isDefault ? item.highlight : true))
      .slice(0, isDefault ? 4 : 5)
      .map((item) => ({
        key: `tool-${item.id}`,
        group: groups.tools,
        icon: "sliders" as IconName,
        title: item.name,
        sub: item.vendor,
        run: internal(`/tools?q=${encodeURIComponent(item.name)}`),
      }));
    out.push(...toolEntries);

    const projectEntries: Entry[] = projects
      .filter((project) =>
        matches(
          project.name,
          project.vendor,
          project.repo,
          project.category,
          project.description.en,
          project.description.ar,
        ),
      )
      .filter((project) => (isDefault ? project.highlight : true))
      .slice(0, isDefault ? 4 : 5)
      .map((project) => ({
        key: `project-${project.id}`,
        group: groups.projects,
        icon: "layers" as IconName,
        title: project.name,
        sub: project.repo,
        run: internal(`/projects?q=${encodeURIComponent(project.name)}`),
      }));
    out.push(...projectEntries);

    const deviceEntries: Entry[] = devices
      .filter((d) => matches(d.name, d.vendor))
      .slice(0, isDefault ? 3 : 4)
      .map((d) => ({
        key: `device-${d.id}`,
        group: groups.devices,
        icon: "cpu" as IconName,
        title: d.name,
        sub: `${d.vendor} · ${d.vramGb} GB`,
        run: internal(`/fit?device=${d.id}`),
      }));
    out.push(...deviceEntries);

    const advisories: Entry[] = isDefault
      ? []
      : (published?.alerts ?? [])
          .filter((alert) => alert.kind === "security")
          .filter((alert) => matches(alert.id, alert.title, alert.summary, ...alert.tags))
          .slice(0, 3)
          .map((alert) => ({
            key: `advisory-${alert.id}`,
            group: groups.advisories,
            icon: "alert" as IconName,
            title: alert.title,
            sub: alert.sourceName,
            href: alert.url,
            run: external(alert.url),
          }));
    out.push(...advisories);

    const sourceEntries: Entry[] = sources
      .filter((source) => matches(source.name, source.description[locale], source.category))
      .slice(0, isDefault ? 3 : 4)
      .map((source) => ({
        key: `source-${source.id}`,
        group: groups.sources,
        icon: "globe" as IconName,
        title: source.name,
        sub: source.description[locale],
        href: source.url,
        run: external(source.url),
      }));
    out.push(...sourceEntries);

    return out;
  }, [query, locale, published, resolved, setTheme, sync, t, toggleLocale, onClose]);

  useEffect(() => {
    if (!open) return;
    const node = document.querySelector(".search-panel .search-item.active");
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  if (!open) return null;

  const groupOrder: string[] = [];
  for (const entry of entries) {
    if (!groupOrder.includes(entry.group)) groupOrder.push(entry.group);
  }
  const activeEntry = entries[Math.min(active, Math.max(entries.length - 1, 0))];

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label={t("common.search")}>
      <button className="search-backdrop" aria-label={t("common.close")} onClick={onClose} />
      <div className="search-panel">
        <div className="search-input-row">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder={t("search.placeholder")}
            aria-label={t("common.search")}
            autoComplete="off"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((index) => Math.min(entries.length - 1, index + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                activeEntry?.run();
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="search-results">
          <span className="sr-only" role="status">
            {t("search.resultsCount", { n: entries.length })}
          </span>
          {entries.length === 0 && <div className="search-empty">{t("search.noResults")}</div>}

          {groupOrder.map((group) => (
            <div className="search-group" key={group}>
              <div className="search-group-title">{group}</div>
              {entries.map((entry, index) => {
                if (entry.group !== group) return null;
                const className = `search-item${index === active ? " active" : ""}`;
                const content = (
                  <>
                    <span className="search-item-icon">
                      <Icon name={entry.icon} size={16} />
                    </span>
                    <span className="search-item-main">
                      <span>{entry.title}</span>
                      <span className="search-item-sub">{entry.sub}</span>
                    </span>
                    <Icon name={entry.href ? "external" : "arrowRight"} size={14} />
                  </>
                );
                if (entry.href) {
                  return (
                    <a
                      key={entry.key}
                      className={className}
                      href={entry.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      onMouseEnter={() => setActive(index)}
                      onClick={onClose}
                    >
                      {content}
                    </a>
                  );
                }
                return (
                  <button
                    key={entry.key}
                    type="button"
                    className={className}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => entry.run()}
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="search-footer">
          <span>{t("search.hint")}</span>
          <span className="muted">AIWatch</span>
        </div>
      </div>
    </div>
  );
}
