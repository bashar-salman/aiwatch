import { useMemo, useState } from "react";
import { useI18n } from "../i18n";
import { fmtCompact, fmtRelative } from "../lib/format";
import { useSync } from "../lib/sync";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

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
  const { published, snapshot } = useSync();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");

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
        summary: alert.summary,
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

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("news.eyebrow")}
        title={t("news.title")}
        subtitle={t("news.subtitle")}
        actions={<Badge tone="green">{t("news.count", { n: stories.length })}</Badge>}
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

        {filtered.length === 0 ? (
          <p className="empty-state">{t("news.empty")}</p>
        ) : (
          <ul className="news-list card">
            {filtered.slice(0, 60).map((story) => (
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
        )}
      </section>
    </div>
  );
}
