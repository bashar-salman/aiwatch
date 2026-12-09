import { devices } from "../data/hardware";
import { models } from "../data/models";
import { sources } from "../data/sources";
import { changeEvents } from "../data/events";
import { useI18n } from "../i18n";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";
import { Badge, PageHeader, SectionHeading } from "../components/ui";

const FOUNDER_EMAIL = "bashar.a.salman@outlook.com";
const REPO = "https://github.com/bashar-salman/aiwatch";

export function About() {
  const { t, locale } = useI18n();
  const docsBase = `${import.meta.env.BASE_URL}docs/`;

  const stats = [
    { value: models.length, label: t("home.statModels") },
    { value: devices.length, label: t("home.statDevices") },
    { value: sources.length, label: t("home.statSources") },
    { value: changeEvents.length, label: t("home.statEvents") },
  ];

  return (
    <div className="page about-page">
      <PageHeader
        eyebrow={t("nav.about")}
        title={t("about.title")}
        subtitle={t("app.description")}
      />

      <section className="about-hero card">
        <div className="about-hero-main">
          <div className="founder-avatar large">BS</div>
          <div>
            <div className="eyebrow">{t("common.founder")}</div>
            <h2>{t("about.founder")}</h2>
            <p>{t("about.founderRole")}</p>
            <div className="badge-row">
              <a className="btn btn-primary btn-small" href={`mailto:${FOUNDER_EMAIL}`}>
                <Icon name="mail" size={15} />
                {FOUNDER_EMAIL}
              </a>
              <a
                className="btn btn-ghost btn-small"
                href={REPO}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icon name="github" size={15} />
                {t("about.sourceCode")}
              </a>
            </div>
          </div>
        </div>
        <div className="about-stats">
          {stats.map((stat) => (
            <div className="hero-stat" key={stat.label}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="about-grid">
        <section className="section card about-card">
          <SectionHeading title={t("about.methodologyTitle")} />
          <p>{t("about.methodologyBody")}</p>
          <ul className="notes-list">
            <li>
              <Icon name="memory" size={15} />
              {locale === "ar"
                ? "الذاكرة = الأوزان + ذاكرة KV + مساحة العمل + هامش التشغيل + التجزئة."
                : "Memory = weights + KV cache + workspace + runtime overhead + fragmentation."}
            </li>
            <li>
              <Icon name="zap" size={15} />
              {locale === "ar"
                ? "السرعة محدودة بعرض نطاق الذاكرة في مرحلة فك الترميز."
                : "Decode speed is bounded by memory bandwidth, not peak FLOPs."}
            </li>
            <li>
              <Icon name="shield" size={15} />
              {locale === "ar"
                ? "الترخيص والاستخدام التجاري يُفحصان قبل الترتيب، لا بعده."
                : "License and commercial-use constraints are checked before ranking."}
            </li>
          </ul>
        </section>

        <section className="section card about-card">
          <SectionHeading title={t("about.dataTitle")} />
          <p>{t("about.dataBody")}</p>
          <div className="inline-note warn">
            <Icon name="alert" size={15} /> {t("common.sampleData")}
          </div>
        </section>

        <section className="section card about-card">
          <SectionHeading title={t("about.privacyTitle")} />
          <p>{t("about.privacyBody")}</p>
          <p className="note-line">
            <Icon name="shield" size={14} /> {t("settings.storageNote")}
          </p>
        </section>

        <section className="section card about-card">
          <SectionHeading title={t("about.licenseTitle")} />
          <p>{t("about.licenseBody")}</p>
          <div className="badge-row">
            <Badge tone="green">MIT</Badge>
            <Badge tone="blue">React 18</Badge>
            <Badge tone="violet">TypeScript</Badge>
            <Badge tone="amber">Vite</Badge>
          </div>
          <p className="note-line muted">{t("about.credits")}</p>
        </section>
      </div>

      <section className="section card about-guides">
        <SectionHeading title={t("about.guideTitle")} subtitle={t("about.guideDesc")} />
        <div className="guide-grid">
          <a
            className="guide-card"
            href={`${docsBase}AIWatch-User-Guide-EN.pdf`}
            target="_blank"
            rel="noreferrer noopener"
          >
            <Icon name="book" size={22} />
            <span>
              <strong>{t("about.guideEn")}</strong>
              <span>PDF · English</span>
            </span>
            <Icon name="download" size={17} />
          </a>
          <a
            className="guide-card"
            href={`${docsBase}AIWatch-User-Guide-AR.pdf`}
            target="_blank"
            rel="noreferrer noopener"
          >
            <Icon name="book" size={22} />
            <span>
              <strong>{t("about.guideAr")}</strong>
              <span>PDF · العربية</span>
            </span>
            <Icon name="download" size={17} />
          </a>
        </div>
        <p className="note-line muted">{t("about.guideNote")}</p>
      </section>

      <section className="section card about-contact">
        <div>
          <SectionHeading title={t("about.contact")} subtitle={t("about.contactNote")} />
          <div className="badge-row">
            <a className="btn btn-primary btn-small" href={`mailto:${FOUNDER_EMAIL}`}>
              <Icon name="mail" size={15} /> {FOUNDER_EMAIL}
            </a>
            <a
              className="btn btn-ghost btn-small"
              href={`${REPO}/issues`}
              target="_blank"
              rel="noreferrer noopener"
            >
              <Icon name="alert" size={15} /> {t("about.reportIssue")}
            </a>
            <Link className="btn btn-ghost btn-small" to="/sources">
              <Icon name="globe" size={15} /> {t("nav.sources")}
            </Link>
          </div>
        </div>
      </section>

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("about.disclaimerBody")}
      </p>
    </div>
  );
}
