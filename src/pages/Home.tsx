import { useMemo } from "react";
import { models } from "../data/models";
import { devices } from "../data/hardware";
import { sources } from "../data/sources";
import { changeEvents } from "../data/events";
import { useI18n } from "../i18n";
import { Link } from "../lib/router";
import { fmtNum, fmtRelative } from "../lib/format";
import { useLiveNews } from "../lib/live";
import { Icon, type IconName } from "../components/Icon";
import { Badge, EventItem, MemoryBar, ModelCard, SectionHeading } from "../components/ui";

const quickActions: {
  to: string;
  title: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  desc: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  icon: IconName;
  tone: string;
}[] = [
  {
    to: "/fit",
    title: "home.quickFitTitle",
    desc: "home.quickFitDesc",
    icon: "zap",
    tone: "violet",
  },
  {
    to: "/compare",
    title: "home.quickCompareTitle",
    desc: "home.quickCompareDesc",
    icon: "compare",
    tone: "blue",
  },
  {
    to: "/watchlist",
    title: "home.quickWatchTitle",
    desc: "home.quickWatchDesc",
    icon: "star",
    tone: "amber",
  },
  {
    to: "/models/local",
    title: "home.quickLocalTitle",
    desc: "home.quickLocalDesc",
    icon: "download",
    tone: "green",
  },
  {
    to: "/models/quantized",
    title: "home.quickQuantTitle",
    desc: "home.quickQuantDesc",
    icon: "layers",
    tone: "blue",
  },
  {
    to: "/models/cyber",
    title: "home.quickCyberTitle",
    desc: "home.quickCyberDesc",
    icon: "shield",
    tone: "amber",
  },
];

export function Home() {
  const { t, locale } = useI18n();
  const news = useLiveNews();

  const openModels = useMemo(() => models.filter((m) => m.openness === "open_weights"), []);
  const featured = useMemo(() => {
    const highlighted = models.filter((m) => m.highlight);
    return (highlighted.length >= 4 ? highlighted : models).slice(0, 6);
  }, []);
  const recent = changeEvents.slice(0, 4);

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span className="pulse-dot" />
              {t("common.sampleData")}
            </div>
            <h1>{t("home.heroTitle")}</h1>
            <p className="hero-sub">{t("home.heroSubtitle")}</p>
            <div className="hero-ctas">
              <Link to="/fit" className="btn btn-primary btn-lg">
                <Icon name="zap" size={18} />
                {t("home.ctaFit")}
              </Link>
              <Link to="/models" className="btn btn-ghost btn-lg">
                {t("home.ctaModels")}
                <Icon name="arrowRight" size={16} />
              </Link>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{fmtNum(openModels.length, locale)}</strong>
                <span>{t("home.statModels")}</span>
              </div>
              <div>
                <strong>{fmtNum(devices.length, locale)}</strong>
                <span>{t("home.statDevices")}</span>
              </div>
              <div>
                <strong>{fmtNum(sources.length, locale)}</strong>
                <span>{t("home.statSources")}</span>
              </div>
              <div>
                <strong>{fmtNum(changeEvents.length, locale)}</strong>
                <span>{t("home.statEvents")}</span>
              </div>
            </div>
          </div>

          <aside className="hero-card" aria-label={t("fit.title")}>
            <div className="hero-card-head">
              <span className="hero-card-kicker">
                <Icon name="memory" size={15} /> {t("fit.memory")}
              </span>
              <Badge tone="green">{t("fit.comfortable")}</Badge>
            </div>
            <div className="hero-card-model">
              <span className="mini-avatar">14B</span>
              <div>
                <strong>Qwen2.5-Coder-14B</strong>
                <span>Q4_K_M · llama.cpp · 16k</span>
              </div>
              <div className="hero-card-speed">
                <strong>9.5</strong>
                <span>{t("unit.tokPerSec")}</span>
              </div>
            </div>
            <MemoryBar
              weights={8.9}
              kv={3.2}
              workspace={0.8}
              overhead={0.5}
              fragmentation={1.1}
              usable={15.5}
              total={14.5}
            />
            <div className="hero-card-legend">
              <span>
                <i className="dot seg-weights" />
                {t("fit.weights")} 8.9
              </span>
              <span>
                <i className="dot seg-kv" />
                {t("fit.kvCache")} 3.2
              </span>
              <span>
                <i className="dot seg-workspace" />
                {t("fit.workspace")} 0.8
              </span>
              <span>
                <i className="dot seg-overhead" />
                {t("fit.overhead")} 0.5
              </span>
            </div>
            <div className="hero-card-foot">
              <span>{t("fit.usable")} 15.5 GB</span>
              <span className="mono">RTX 4090 · 24 GB</span>
            </div>
            <div className="hero-card-tag">{t("common.estimated")} · C</div>
          </aside>
        </div>
      </section>

      <section className="section">
        <SectionHeading eyebrow={t("common.launchpad")} title={t("home.quickTitle")} />
        <div className="quick-grid">
          {quickActions.map((item) => (
            <Link key={item.to} to={item.to} className={`quick-card card quick-${item.tone}`}>
              <span className="quick-icon">
                <Icon name={item.icon} size={22} />
              </span>
              <h3>{t(item.title)}</h3>
              <p>{t(item.desc)}</p>
              <span className="card-link">
                {t("common.learnMore")} <Icon name="arrowRight" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          eyebrow={t("watchlist.events")}
          title={t("home.changesTitle")}
          subtitle={t("home.changesSubtitle")}
          action={
            <Link to="/watchlist" className="btn btn-small btn-ghost">
              {t("common.viewAll")} <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        <div className="home-split">
          <div className="timeline-card card">
            {recent.map((event) => (
              <EventItem key={event.id} event={event} compact />
            ))}
          </div>

          <aside className="live-card card">
            <div className="live-head">
              <span className="live-title">
                <span className="live-dot" />
                {t("home.liveTitle")}
                <span className="muted">· HN</span>
              </span>
              <button
                className="icon-btn small"
                onClick={news.refresh}
                aria-label={t("sources.refresh")}
                title={t("sources.refresh")}
              >
                <Icon name="refresh" size={15} />
              </button>
            </div>
            <p className="live-desc">{t("home.liveDesc")}</p>
            <div className="live-list">
              {news.loading && (
                <div className="skeleton-list">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              )}
              {!news.loading && news.error && (
                <div className="live-error">{t("sources.errorLive")}</div>
              )}
              {!news.loading &&
                !news.error &&
                news.data?.slice(0, 6).map((hit) => (
                  <a
                    key={hit.objectID}
                    className="live-item"
                    href={hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <span className="live-item-title">{hit.title}</span>
                    <span className="live-item-meta">
                      {fmtRelative(hit.created_at, locale)} · {hit.points} pts
                    </span>
                  </a>
                ))}
            </div>
            <Link to="/sources" className="text-link">
              {t("footer.sources")} <Icon name="arrowRight" size={13} />
            </Link>
          </aside>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          eyebrow={t("nav.models")}
          title={t("home.featuredTitle")}
          subtitle={t("home.featuredSubtitle")}
          action={
            <Link to="/models" className="btn btn-small btn-ghost">
              {t("common.viewAll")} <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        <div className="model-grid">
          {featured.map((model) => (
            <ModelCard key={model.id} model={model} />
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading eyebrow={t("fit.methodology")} title={t("home.howTitle")} />
        <div className="steps-grid">
          {[
            {
              n: "01",
              title: t("home.howStep1Title"),
              desc: t("home.howStep1Desc"),
              icon: "cpu" as IconName,
            },
            {
              n: "02",
              title: t("home.howStep2Title"),
              desc: t("home.howStep2Desc"),
              icon: "sliders" as IconName,
            },
            {
              n: "03",
              title: t("home.howStep3Title"),
              desc: t("home.howStep3Desc"),
              icon: "chart" as IconName,
            },
          ].map((step) => (
            <div key={step.n} className="step-card card">
              <span className="step-number">{step.n}</span>
              <span className="step-icon">
                <Icon name={step.icon} size={20} />
              </span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          eyebrow={t("nav.sources")}
          title={t("home.sourcesTitle")}
          subtitle={t("home.sourcesDesc")}
          action={
            <Link to="/sources" className="btn btn-small btn-ghost">
              {t("sources.count", { n: sources.length })}
              <Icon name="arrowRight" size={14} />
            </Link>
          }
        />
        <div className="source-preview">
          {sources.slice(0, 10).map((source) => (
            <a
              key={source.id}
              href={source.url}
              target="_blank"
              rel="noreferrer noopener"
              className="source-chip"
            >
              <Icon name={source.repo ? "github" : "globe"} size={15} />
              <span>{source.name}</span>
              <Icon name="arrowUpRight" size={12} />
            </a>
          ))}
        </div>
        <p className="disclaimer-line">
          <Icon name="info" size={14} />
          {t("home.disclaimer")}
        </p>
      </section>
    </div>
  );
}
