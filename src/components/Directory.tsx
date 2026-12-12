import { useMemo, useState } from "react";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";
import { Badge, PageHeader } from "./ui";

export interface DirectoryItem {
  id: string;
  name: string;
  vendor: string;
  url: string;
  license: string;
  openSource: boolean;
  category: string;
  description: LocalizedText;
  tags: string[];
  meta: string[];
  highlight?: boolean;
}

interface Props {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: DirectoryItem[];
  categories: { id: string; label: LocalizedText }[];
  searchPlaceholder: string;
  emptyLabel: string;
  allLabel: string;
  countLabel: (n: number) => string;
}

const TONES = ["is-green", "is-blue", "is-purple", "is-amber", "is-pink"];

function toneOf(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 997;
  return TONES[hash % TONES.length];
}

function initials(name: string): string {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Directory({
  eyebrow,
  title,
  subtitle,
  items,
  categories,
  searchPlaceholder,
  emptyLabel,
  allLabel,
  countLabel,
}: Props) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return [item.name, item.vendor, item.description.en, item.description.ar, ...item.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, query, category]);

  const labelOf = (id: string) => categories.find((entry) => entry.id === id)?.label[locale] ?? id;

  return (
    <div className="page">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={<Badge tone="green">{countLabel(items.length)}</Badge>}
      />

      <section className="section">
        <div className="filter-panel card">
          <div className="search-field">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </div>
          <div className="chip-row" role="group" aria-label={title}>
            <button
              className={`chip${category === "all" ? " active" : ""}`}
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
            >
              {allLabel}
              <span className="chip-count">{items.length}</span>
            </button>
            {categories.map((entry) => {
              const count = items.filter((item) => item.category === entry.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={entry.id}
                  className={`chip${category === entry.id ? " active" : ""}`}
                  onClick={() => setCategory(entry.id)}
                  aria-pressed={category === entry.id}
                >
                  {entry.label[locale]}
                  <span className="chip-count">{count}</span>
                </button>
              );
            })}
          </div>
          {filtered.length !== items.length && (
            <p className="note-line muted" aria-live="polite">
              {countLabel(filtered.length)}
            </p>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="empty-state">{emptyLabel}</p>
        ) : (
          <ul className="directory-grid">
            {filtered.map((item) => (
              <li key={item.id} className="directory-card card">
                <div className="directory-head">
                  <span className={`directory-avatar ${toneOf(item.id)}`}>
                    {initials(item.name)}
                  </span>
                  <div className="directory-id">
                    <h2>{item.name}</h2>
                    <span>{item.vendor}</span>
                  </div>
                  <a
                    className="icon-btn small"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`${item.name} — ${t("directory.open")}`}
                    title={t("directory.open")}
                  >
                    <Icon name="arrowUpRight" size={15} />
                  </a>
                </div>

                <p className="directory-desc">{item.description[locale]}</p>

                <ul className="directory-tags">
                  {item.meta.map((entry) => (
                    <li key={entry} className="tag">
                      {entry}
                    </li>
                  ))}
                  {item.tags.map((entry) => (
                    <li key={entry} className="tag tag-quiet">
                      {entry}
                    </li>
                  ))}
                </ul>

                <div className="directory-foot">
                  <span className="directory-license">
                    {item.openSource
                      ? `${item.license} · ${labelOf(item.category)}`
                      : labelOf(item.category)}
                  </span>
                  <span className={`license-pill${item.openSource ? " open" : ""}`}>
                    {item.openSource ? t("directory.openSource") : t("directory.proprietary")}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
