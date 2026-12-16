import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { setQueryParams } from "../lib/router";
import { CopyLinkButton } from "../components/CopyLinkButton";
import { EmptyState } from "../components/ui";
import { fmtCompact, fmtRelative } from "../lib/format";
import { useSync } from "../lib/sync";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";
import { Pagination } from "../components/Pagination";

interface Story {
  id: string;
  title: string;
  url: string;
  source: string;
  at: string;
  summary?: string;
  points?: number;
}

export function News() {
  const { t, locale } = useI18n();
  const { published, snapshot, publishedLoading } = useSync();
  const [query, setQuery] = useState(
    () => new URLSearchParams(window.location.search).get("q") ?? "",
  );
  const [source, setSource] = useState(
    () => new URLSearchParams(window.location.search).get("source") ?? "all",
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

  useEffect(() => {
    setQueryParams({
      q: query.trim() || null,
      source: source === "all" ? null : source,
      page: page > 1 ? String(page) : null,
    });
  }, [query, source, page]);

  const stories = useMemo<Story[]>(() => {
    const seen = new Set<string>();
    const out: Story[] = [];

    for (const story of snapshot?.stories ?? []) {
      if (!story.url || seen.has(story.url)) continue;
      seen.add(story.url);
      out.push({
        id: story.id,
        title: story.title,
        url: story.url,
        source: story.host,
        at: story.createdAt,
        points: story.points,
      });
    }

    for (const alert of published?.alerts ?? []) {
      if (alert.kind !== "news" || seen.has(alert.url)) continue;
      seen.add(alert.url);
      out.push({
        id: alert.id,
        title: alert.title,
        url: alert.url,
        source: alert.sourceName,
        at: alert.publishedAt,
        // Discovery alerts use the source as their summary; do not print it twice.
        summary:
          alert.summary && !alert.summary.includes(alert.sourceName) ? alert.summary : undefined,
      });
    }

    return out.sort((a, b) => b.at.localeCompare(a.at));
  }, [snapshot, published]);

  const sources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const story of stories) counts.set(story.source, (counts.get(story.source) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [stories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((story) => {
      if (source !== "all" && story.source !== source) return false;
      if (!q) return true;
      return `${story.title} ${story.summary ?? ""} ${story.source}`.toLowerCase().includes(q);
    });
  }, [stories, query, source]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setPage(1);
  }, [query, source]);

  const changePage = (next: number) => {
    setPage(next);
    listRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const grouped = useMemo(() => {
    const dayKey = (iso: string) => {
      const date = new Date(iso);
      return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
    };
    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    const yesterday = new Date(today.getTime() - 86_400_000).toISOString().slice(0, 10);
    const groups: { key: string; label: string; items: Story[] }[] = [];
    const start = (page - 1) * PAGE_SIZE;
    for (const story of filtered.slice(start, start + PAGE_SIZE)) {
      const key = dayKey(story.at);
      let group = groups.find((entry) => entry.key === key);
      if (!group) {
        const label =
          key === todayKey
            ? t("news.today")
            : key === yesterday
              ? t("news.yesterday")
              : new Date(story.at).toLocaleDateString(locale === "ar" ? "ar" : "en", {
                  day: "numeric",
                  month: "short",
                });
        group = { key, label, items: [] };
        groups.push(group);
      }
      group.items.push(story);
    }
    return groups;
  }, [filtered, page, locale, t]);

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("news.eyebrow")}
        title={t("news.title")}
        subtitle={t("news.subtitle")}
        actions={
          <div className="header-btn-row">
            <Badge tone="green">{t("news.count", { n: stories.length })}</Badge>
            <CopyLinkButton />
          </div>
        }
      />

      <section className="section">
        <div className="filter-panel card">
          <div className="search-field">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("news.search")}
              aria-label={t("news.search")}
            />
          </div>
          {sources.length > 0 && (
            <div className="chip-row" role="group" aria-label={t("news.sources")}>
              <button
                className={`chip${source === "all" ? " active" : ""}`}
                onClick={() => setSource("all")}
                aria-pressed={source === "all"}
              >
                {t("directory.all")}
                <span className="chip-count">{stories.length}</span>
              </button>
              {sources.map(([name, count]) => (
                <button
                  key={name}
                  className={`chip${source === name ? " active" : ""}`}
                  onClick={() => setSource(name)}
                  aria-pressed={source === name}
                >
                  {name}
                  <span className="chip-count">{count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {publishedLoading && stories.length === 0 ? (
          <div className="list-skeleton card" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="skeleton skeleton-row" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="book"
            title={t("common.noResults")}
            action={
              query.trim() || source !== "all" ? (
                <button
                  className="btn btn-primary btn-small"
                  onClick={() => {
                    setQuery("");
                    setSource("all");
                  }}
                >
                  <Icon name="close" size={14} />
                  {t("common.clearFilters")}
                </button>
              ) : undefined
            }
          >
            {t("news.empty")}
          </EmptyState>
        ) : (
          <>
            <div className="news-list card" ref={listRef}>
              {grouped.map((group) => (
                <section key={group.key} className="news-day">
                  <h2 className="news-day-label">{group.label}</h2>
                  <ul className="news-day-items">
                    {group.items.map((story) => (
                      <li key={story.id} className="news-item">
                        <a
                          href={story.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="news-title"
                        >
                          {story.title}
                          <Icon name="external" size={12} />
                        </a>
                        {story.summary && <p className="news-summary">{story.summary}</p>}
                        <span className="news-meta">
                          <span>{story.source}</span>
                          {typeof story.points === "number" && story.points > 0 && (
                            <span>▲ {fmtCompact(story.points, locale)}</span>
                          )}
                          <span>{fmtRelative(story.at, locale)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onChange={changePage}
            />
          </>
        )}
      </section>
    </div>
  );
}
