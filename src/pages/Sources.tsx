import { useMemo, useState } from "react";
import { sources as builtinSources, sourceCategories } from "../data/sources";
import type { Source } from "../data/types";
import { useI18n } from "../i18n";
import { useLiveNews, useTrendingModels } from "../lib/live";
import { useStoredState } from "../lib/storage";
import { fmtCompact, fmtRelative } from "../lib/format";
import { Icon } from "../components/Icon";
import { DataStatusPanel } from "../components/DataStatusPanel";
import { CoveragePanel } from "../components/CoveragePanel";
import { SnapshotPanel } from "../components/SnapshotPanel";
import { Badge, PageHeader, SectionHeading } from "../components/ui";

const CUSTOM_KEY = "customSources";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function Sources() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Source["category"] | "all">("all");
  const [custom, setCustom] = useStoredState<Source[]>(CUSTOM_KEY, []);
  const [form, setForm] = useState({
    name: "",
    url: "",
    description: "",
    category: "hubs" as Source["category"],
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const news = useLiveNews();
  const trending = useTrendingModels();

  const all = useMemo(() => [...builtinSources, ...custom], [custom]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((source) => {
      if (category !== "all" && source.category !== category) return false;
      if (!q) return true;
      return `${source.name} ${source.url} ${source.description.en} ${source.description.ar}`
        .toLowerCase()
        .includes(q);
    });
  }, [all, category, query]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    all.forEach((s) => map.set(s.category, (map.get(s.category) ?? 0) + 1));
    return map;
  }, [all]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    const url = form.url.trim();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      setFormError(t("sources.invalidUrl"));
      return;
    }
    if (!/^https?:$/.test(parsed.protocol) || !name) {
      setFormError(t("sources.invalidUrl"));
      return;
    }
    const source: Source = {
      id: `custom-${Date.now()}`,
      name,
      url: parsed.toString(),
      category: form.category,
      builtin: false,
      description: {
        en: form.description.trim() || hostOf(parsed.toString()),
        ar: form.description.trim() || hostOf(parsed.toString()),
      },
    };
    setCustom((prev) => [source, ...prev]);
    setForm({ name: "", url: "", description: "", category: "hubs" });
    setFormError(null);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  };

  const remove = (id: string) => setCustom((prev) => prev.filter((s) => s.id !== id));

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.sources")}
        title={t("sources.title")}
        subtitle={t("sources.subtitle")}
        actions={<Badge tone="blue">{t("sources.count", { n: all.length })}</Badge>}
      />

      <h2 className="sr-only">{t("nav.sources")}</h2>

      <SnapshotPanel />
      <DataStatusPanel />
      <CoveragePanel />

      <section className="section sources-live">
        <div className="home-split">
          <div className="live-card card">
            <div className="live-head">
              <div className="live-title">
                <span className={`live-dot${news.error ? " error" : ""}`} />
                <h3>{t("sources.liveNews")}</h3>
              </div>
              <button
                className="icon-btn small"
                onClick={news.refresh}
                aria-label={t("sources.refresh")}
                title={t("sources.refresh")}
              >
                <Icon name="refresh" size={15} />
              </button>
            </div>
            <p className="live-desc">{t("sources.liveDesc")}</p>
            {news.loading && (
              <div className="skeleton-list" role="status" aria-label={t("common.loading")}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div className="skeleton-row" key={i} />
                ))}
              </div>
            )}
            {!news.loading && news.error && (
              <div className="live-error">
                <Icon name="alert" size={16} />
                <span>{t("sources.errorLive")}</span>
              </div>
            )}
            {!news.loading && !news.error && (
              <ul className="live-list">
                {(news.data ?? []).map((hit) => (
                  <li className="live-item" key={hit.objectID}>
                    <a
                      className="live-item-title"
                      href={hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {hit.title}
                      <Icon name="external" size={12} />
                    </a>
                    <span className="live-item-meta">
                      <span>{hostOf(hit.url || "news.ycombinator.com")}</span>
                      <span>▲ {fmtCompact(hit.points, locale)}</span>
                      <span>{fmtRelative(hit.created_at, locale)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note-line muted">{t("sources.liveHint")}</p>
          </div>

          <div className="live-card card">
            <div className="live-head">
              <div className="live-title">
                <span className={`live-dot${trending.error ? " error" : ""}`} />
                <h3>
                  {locale === "ar" ? "نماذج Hugging Face الرائجة" : "Trending on Hugging Face"}
                </h3>
              </div>
              <button
                className="icon-btn small"
                onClick={trending.refresh}
                aria-label={t("sources.refresh")}
                title={t("sources.refresh")}
              >
                <Icon name="refresh" size={15} />
              </button>
            </div>
            <p className="live-desc">
              {locale === "ar"
                ? "أكثر نماذج توليد النصوص تنزيلاً على Hugging Face، من واجهتهم العامة."
                : "The most-downloaded text-generation models on Hugging Face, from their public API."}
            </p>
            {trending.loading && (
              <div className="skeleton-list" role="status" aria-label={t("common.loading")}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div className="skeleton-row" key={i} />
                ))}
              </div>
            )}
            {!trending.loading && trending.error && (
              <div className="live-error">
                <Icon name="alert" size={16} />
                <span>{t("sources.errorLive")}</span>
              </div>
            )}
            {!trending.loading && !trending.error && (
              <ul className="live-list">
                {(trending.data ?? []).map((model) => (
                  <li className="live-item" key={model.id}>
                    <a
                      className="live-item-title"
                      href={`https://huggingface.co/${model.id}`}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {model.id}
                      <Icon name="external" size={12} />
                    </a>
                    <span className="live-item-meta">
                      {model.pipeline_tag && <span>{model.pipeline_tag}</span>}
                      <span>♥ {fmtCompact(model.likes, locale)}</span>
                      <span>↓ {fmtCompact(model.downloads, locale)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note-line muted">
              {locale === "ar"
                ? "واجهة Hugging Face العامة · دون مفتاح API"
                : "Hugging Face public API · no API key"}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title={t("sources.categories")}
          subtitle={t("sources.subtitle")}
          action={<span className="sample-pill">{t("common.sampleData")}</span>}
        />

        <div className="filter-panel card">
          <div className="search-field">
            <Icon name="search" size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("sources.searchPlaceholder")}
              aria-label={t("common.search")}
            />
            {query && (
              <button
                className="icon-btn small"
                onClick={() => setQuery("")}
                aria-label={t("common.reset")}
              >
                <Icon name="close" size={15} />
              </button>
            )}
          </div>
          <div className="chip-row">
            <button
              className={`chip${category === "all" ? " active" : ""}`}
              onClick={() => setCategory("all")}
            >
              {t("common.all")}
              <span className="chip-count">{all.length}</span>
            </button>
            {sourceCategories.map((cat) => (
              <button
                key={cat.id}
                className={`chip${category === cat.id ? " active" : ""}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label[locale]}
                <span className="chip-count">{counts.get(cat.id) ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state card">
            <Icon name="globe" size={30} />
            <h3>{t("common.noResults")}</h3>
            <p>{t("sources.noResults")}</p>
          </div>
        ) : (
          <div className="source-grid">
            {filtered.map((source) => (
              <article className="source-card card" key={source.id}>
                <div className="source-card-head">
                  <span className="source-icon">
                    <Icon
                      name={
                        source.repo ? "github" : source.category === "security" ? "shield" : "globe"
                      }
                      size={18}
                    />
                  </span>
                  <div className="source-card-title">
                    <h3>{source.name}</h3>
                    <span>{hostOf(source.url)}</span>
                  </div>
                  {!source.builtin ? (
                    <button
                      className="icon-btn small danger"
                      onClick={() => remove(source.id)}
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  ) : (
                    <Badge tone="default">{t("sources.builtin")}</Badge>
                  )}
                </div>
                <p>{source.description[locale]}</p>
                <div className="source-card-foot">
                  <span className="badge badge-default">
                    {sourceCategories.find((c) => c.id === source.category)?.label[locale]}
                  </span>
                  <a
                    className="text-link"
                    href={source.url}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {t("sources.visit")} <Icon name="external" size={12} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHeading title={t("sources.customSources")} subtitle={t("sources.customNote")} />
        <div className="source-form-layout">
          <form className="form-card card" onSubmit={submit}>
            <div className="form-card-head">
              <span className="form-step">
                <Icon name="plus" size={15} />
              </span>
              <div>
                <h3>{t("sources.addSource")}</h3>
                <p>{t("sources.customNote")}</p>
              </div>
            </div>
            <div className="field-grid two">
              <label className="field">
                <span>{t("sources.formName")}</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t("sources.name")}
                  required
                />
              </label>
              <label className="field">
                <span>{t("sources.category")}</span>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as Source["category"] })
                  }
                >
                  {sourceCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label[locale]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>{t("sources.url")}</span>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder={t("sources.formUrl")}
                required
              />
            </label>
            <label className="field">
              <span>
                {t("sources.description")} <em className="muted">({t("common.optional")})</em>
              </span>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t("sources.formDesc")}
              />
            </label>
            {formError && (
              <div className="inline-note error">
                <Icon name="alert" size={15} /> {formError}
              </div>
            )}
            {added && (
              <div className="inline-note">
                <Icon name="checkCircle" size={15} /> {t("sources.added")}
              </div>
            )}
            <button className="btn btn-primary" type="submit">
              <Icon name="plus" size={16} />
              {t("sources.saveSource")}
            </button>
          </form>

          <div className="side-card card">
            <h3>{t("sources.customSources")}</h3>
            {custom.length === 0 ? (
              <p className="muted">{t("sources.customNote")}</p>
            ) : (
              <ul className="source-list">
                {custom.map((source) => (
                  <li key={source.id}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-link"
                    >
                      {source.name} <Icon name="external" size={11} />
                    </a>
                    <span className="muted small">{hostOf(source.url)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note-line">
              <Icon name="shield" size={13} /> {t("sources.securityNote")}
            </p>
            <p className="note-line muted">{t("sources.weekly")}</p>
          </div>
        </div>
      </section>

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("sources.weekly")}
      </p>
    </div>
  );
}
