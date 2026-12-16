import { useMemo, type ReactNode } from "react";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { setQueryParams, useRoute } from "../lib/router";
import { CopyLinkButton } from "./CopyLinkButton";
import { Icon } from "./Icon";
import { Badge, EmptyState, PageHeader } from "./ui";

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
  note?: ReactNode;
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
  note,
}: Props) {
  const { locale, t } = useI18n();
  const route = useRoute();
  const query = route.query.get("q") ?? "";
  const rawCategory = route.query.get("cat") ?? "all";
  const category =
    rawCategory === "all" || items.some((i) => i.category === rawCategory) ? rawCategory : "all";
  const sort = route.query.get("sort") === "name" ? "name" : "curated";
  const setQuery = (value: string) => setQueryParams({ q: value || null });
  const setCategory = (value: string) => setQueryParams({ cat: value === "all" ? null : value });
  const setSort = (value: "curated" | "name") =>
    setQueryParams({ sort: value === "curated" ? null : value });
  const clearFilters = () => setQueryParams({ q: null, cat: null, sort: null });
  const hasFilters = query.trim() !== "" || category !== "all" || sort !== "curated";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return [item.name, item.vendor, item.description.en, item.description.ar, ...item.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    return sort === "name"
      ? [...matched].sort((a, b) => a.name.localeCompare(b.name, locale))
      : matched;
  }, [items, query, category, sort, locale]);

  const labelOf = (id: string) => categories.find((entry) => entry.id === id)?.label[locale] ?? id;

  return (
    <div className="page">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          <div className="header-btn-row">
            <Badge tone="green">{countLabel(items.length)}</Badge>
            <CopyLinkButton />
          </div>
        }
      />

      {note}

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
          <label className="sort-field">
            <span>{t("directory.sort")}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "curated" | "name")}
            >
              <option value="curated">{t("directory.sortCurated")}</option>
              <option value="name">{t("directory.sortName")}</option>
            </select>
          </label>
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
          <EmptyState
            icon="search"
            title={emptyLabel}
            action={
              hasFilters ? (
                <button className="btn btn-primary btn-small" onClick={clearFilters}>
                  <Icon name="close" size={14} />
                  {t("common.clearFilters")}
                </button>
              ) : undefined
            }
          />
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
                  {!item.openSource && (
                    <span className="license-pill">{t("directory.proprietary")}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
