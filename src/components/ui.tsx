import type { ReactNode } from "react";
import type { Model, ChangeEvent, Artifact } from "../data/types";
import { useI18n } from "../i18n";
import { fmtDate, fmtNum, fmtRelative, licenseLabel } from "../lib/format";
import { Link } from "../lib/router";
import { Icon, type IconName } from "./Icon";

export function Badge({
  children,
  tone = "default",
  icon,
}: {
  children: ReactNode;
  tone?: "default" | "green" | "amber" | "red" | "violet" | "blue" | "orange";
  icon?: IconName;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

export function ModelCard({ model }: { model: Model }) {
  const { t, locale } = useI18n();
  const score = model.benchmarks.coding ?? model.benchmarks.reasoning ?? model.benchmarks.knowledge;
  const isLocal = model.openness === "open_weights";

  return (
    <Link to={`/models/${model.slug}`} className="model-card card">
      <div className="model-card-top">
        <div className="model-card-title">
          <span className="vendor-dot" data-vendor={model.vendor.split(" ")[0]} />
          <div>
            <h3>{model.name}</h3>
            <span className="model-vendor">
              {model.vendor} · {model.family}
            </span>
          </div>
        </div>
        {typeof score === "number" && (
          <div className="score-pill" title={t("models.detailBenchmarks")}>
            <strong>{fmtNum(score, locale)}</strong>
            <span>/100</span>
          </div>
        )}
      </div>

      <p className="model-desc">{model.description[locale]}</p>

      <div className="badge-row">
        <Badge tone="blue">{model.paramsTotalB}B</Badge>
        <Badge tone="violet">{fmtNum(model.contextWindow / 1024, locale)}K ctx</Badge>
        <Badge tone={isLocal ? "green" : "default"}>
          {isLocal ? t("models.local") : t("models.apiOnly")}
        </Badge>
        {!model.commercialUse && <Badge tone="amber">{t("models.licenseNonCommercial")}</Badge>}
      </div>

      <div className="model-card-foot">
        <span className="license-text">{licenseLabel(model.license, t)}</span>
        <span className="card-link">
          {isLocal ? t("models.cardFit") : t("common.view")}
          <Icon name="arrowRight" size={14} />
        </span>
      </div>
    </Link>
  );
}

const eventTone: Record<ChangeEvent["type"], "green" | "blue" | "amber" | "red" | "violet"> = {
  release: "green",
  price: "blue",
  benchmark: "violet",
  deprecation: "red",
  project: "amber",
};

export function EventItem({
  event,
  compact = false,
  unread = false,
}: {
  event: ChangeEvent;
  compact?: boolean;
  unread?: boolean;
}) {
  const { t, locale } = useI18n();
  const typeLabel =
    event.type === "release"
      ? t("watchlist.release")
      : event.type === "price"
        ? t("watchlist.price")
        : event.type === "benchmark"
          ? t("watchlist.benchmark")
          : event.type === "deprecation"
            ? t("watchlist.deprecation")
            : t("watchlist.project");

  return (
    <article className={`event-item${compact ? " compact" : ""}`}>
      <div className="event-rail">
        <span className={`event-dot tone-${eventTone[event.type]}`} />
        <span className="event-line" />
      </div>
      <div className="event-body">
        <div className="event-meta">
          <Badge tone={eventTone[event.type]}>{typeLabel}</Badge>
          {unread && <Badge tone="violet">{t("common.new")}</Badge>}
          <time dateTime={event.date}>{fmtDate(event.date, locale)}</time>
          <span className="muted">{fmtRelative(event.date, locale)}</span>
        </div>
        <h3>{event.title[locale]}</h3>
        <p>{event.detail[locale]}</p>
        <div className="event-links">
          {event.entitySlug && (
            <Link to={`/models/${event.entitySlug}`} className="text-link">
              {t("watchlist.openModel")} <Icon name="arrowRight" size={13} />
            </Link>
          )}
          {event.sourceUrl && (
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="text-link muted"
            >
              {event.sourceName} <Icon name="external" size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function VerdictBadge({
  verdict,
}: {
  verdict: "comfortable" | "tight" | "offload" | "no_fit";
}) {
  const { t } = useI18n();
  const label =
    verdict === "comfortable"
      ? t("fit.comfortable")
      : verdict === "tight"
        ? t("fit.tight")
        : verdict === "offload"
          ? t("fit.offload")
          : t("fit.noFit");
  const tone =
    verdict === "comfortable"
      ? "green"
      : verdict === "tight"
        ? "amber"
        : verdict === "offload"
          ? "orange"
          : "red";
  return <Badge tone={tone as "green" | "amber" | "orange" | "red"}>{label}</Badge>;
}

export function ConfidenceBadge({ level }: { level: "A" | "B" | "C" }) {
  const { t } = useI18n();
  const label =
    level === "A"
      ? t("fit.measuredLabel")
      : level === "B"
        ? t("fit.calibratedLabel")
        : t("fit.estimatedLabel");
  return (
    <span
      className={`confidence confidence-${level}`}
      title={t(`fit.confidence${level}` as "fit.confidenceA")}
    >
      {level} · {label}
    </span>
  );
}

/** Distinguishes a measured result from a modelled estimate. */
export function SpeedModeBadge({
  mode,
  verified,
}: {
  mode: "measured" | "modelled";
  verified?: boolean;
}) {
  const { t } = useI18n();
  if (mode === "measured") {
    return (
      <span
        className={`confidence confidence-${verified ? "A" : "B"}`}
        title={t(verified ? "fit.speedMeasuredVerifiedHint" : "fit.speedMeasuredCommunityHint")}
      >
        {t(verified ? "fit.speedMeasuredVerified" : "fit.speedMeasuredCommunity")}
      </span>
    );
  }
  return (
    <span className="confidence confidence-C" title={t("fit.speedModelledHint")}>
      {t("fit.speedModelled")}
    </span>
  );
}

export function MemoryBar({
  weights,
  kv,
  workspace,
  overhead,
  fragmentation,
  usable,
  total,
}: {
  weights: number;
  kv: number;
  workspace: number;
  overhead: number;
  fragmentation: number;
  usable: number;
  total: number;
}) {
  const scale = Math.max(usable, total) * 1.05 || 1;
  const width = (v: number) => `${Math.max(0, (v / scale) * 100)}%`;
  return (
    <div
      className="memory-bar"
      role="img"
      aria-label={`${total.toFixed(1)} GB of ${usable.toFixed(1)} GB`}
    >
      <div className="memory-seg seg-weights" style={{ width: width(weights) }} title="Weights" />
      <div className="memory-seg seg-kv" style={{ width: width(kv) }} title="KV cache" />
      <div
        className="memory-seg seg-workspace"
        style={{ width: width(workspace) }}
        title="Workspace"
      />
      <div
        className="memory-seg seg-overhead"
        style={{ width: width(overhead) }}
        title="Overhead"
      />
      <div
        className="memory-seg seg-frag"
        style={{ width: width(fragmentation) }}
        title="Fragmentation"
      />
      <div className="memory-usable-mark" style={{ insetInlineStart: width(usable) }} />
    </div>
  );
}

export function ScoreBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="score-bar-wrap">
      {label && <span className="score-bar-label">{label}</span>}
      <div className="score-bar">
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      <span className="score-bar-value">{Math.round(value)}</span>
    </div>
  );
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useI18n();
  return (
    <button
      className="btn btn-small btn-ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          /* clipboard may be blocked */
        }
      }}
      title={t("common.copy")}
    >
      <Icon name="copy" size={14} />
      {label ?? t("common.copy")}
    </button>
  );
}

export function ArtifactBadge({ artifact }: { artifact: Artifact }) {
  const { t } = useI18n();
  return (
    <Badge tone={artifact.original ? "violet" : "default"}>
      {artifact.quant}
      {artifact.original ? ` · ${t("models.detailOriginal")}` : ""}
    </Badge>
  );
}

export function EmptyState({
  icon = "search",
  title,
  children,
  action,
}: {
  icon?: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state card">
      <span className="empty-state-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
