import { useMemo, useState } from "react";
import { useI18n } from "../i18n";
import { fmtNum } from "../lib/format";
import { useSync } from "../lib/sync";
import { buildCoverage, renderReportMarkdown } from "../lib/coverage";
import type { SubmissionSeed } from "../lib/measurementSubmission";
import { Icon } from "./Icon";
import { MeasurementForm } from "./MeasurementForm";
import { Badge, ConfidenceBadge } from "./ui";

/*
 * Coverage dashboard: which recommended configurations have a reviewed
 * measurement, which are only modelled, and which have no calibration data at
 * all. Accuracy numbers are read straight from calibration.json.
 */
export function CoveragePanel() {
  const { t, locale } = useI18n();
  const { published } = useSync();
  const [copied, setCopied] = useState<string | null>(null);
  const [seed, setSeed] = useState<SubmissionSeed | null>(null);
  const [command, setCommand] = useState<string | undefined>(undefined);
  const calibration = published?.calibration ?? null;
  const measurements = published?.measurements;

  const report = useMemo(
    () => (calibration ? buildCoverage(calibration, measurements ?? [], { limit: 6 }) : null),
    [calibration, measurements],
  );

  if (!report || !report.accuracy || report.summary.cells === 0) return null;
  const { summary, accuracy, gaps } = report;

  const copy = async (command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
    }
  };

  const download = (name: string, text: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="section">
      <div className="card coverage-card">
        <div className="calibration-head">
          <div>
            <div className="eyebrow">{t("coverage.eyebrow")}</div>
            <h3>{t("coverage.title")}</h3>
            <p className="muted">{t("coverage.subtitle")}</p>
          </div>
          <Badge tone={summary.coveragePct >= 50 ? "green" : "amber"} icon="chart">
            {t("coverage.coverageValue", { pct: fmtNum(summary.coveragePct, locale, 1) })}
          </Badge>
        </div>

        <div className="calibration-stats">
          <div>
            <strong>{fmtNum(summary.measured, locale)}</strong>
            <span>{t("coverage.measured")}</span>
          </div>
          <div>
            <strong>{fmtNum(summary.modelled, locale)}</strong>
            <span>{t("coverage.modelled")}</span>
          </div>
          <div>
            <strong>{fmtNum(summary.none, locale)}</strong>
            <span>{t("coverage.none")}</span>
          </div>
          <div>
            <strong>{fmtNum(summary.cells, locale)}</strong>
            <span>{t("coverage.configurations")}</span>
          </div>
        </div>

        <div className="coverage-accuracy">
          <ConfidenceBadge level={accuracy.confidence} />
          <span>
            {t("coverage.accuracyLine", {
              error: fmtNum(accuracy.meanErrorPct, locale, 1),
              bias: fmtNum(accuracy.biasPct, locale, 1),
              samples: fmtNum(accuracy.samples, locale),
            })}
          </span>
        </div>

        {report.runtimes.length > 0 && (
          <div className="calibration-factors">
            <span>{t("coverage.factors")}</span>
            <div className="badge-row">
              {report.runtimes.map((runtime) => (
                <Badge key={runtime.id} tone={runtime.applied ? "blue" : "default"}>
                  {runtime.name} ×{fmtNum(runtime.factor, locale, 2)}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {gaps.length > 0 && (
          <div className="coverage-gaps">
            <h4>{t("coverage.gapsTitle")}</h4>
            <ul>
              {gaps.map((gap) => (
                <li key={gap.id}>
                  <div className="coverage-gap-main">
                    <strong>{gap.modelName}</strong>
                    <span className="muted">
                      {gap.quant} · {gap.device} · {gap.runtimeName}
                    </span>
                  </div>
                  <code tabIndex={0}>{gap.command}</code>
                  <div className="coverage-gap-actions">
                    <button
                      className="btn btn-small btn-ghost"
                      onClick={() => void copy(gap.command)}
                      aria-label={t("coverage.copyCommand")}
                    >
                      <Icon name={copied === gap.command ? "check" : "copy"} size={14} />
                      {copied === gap.command ? t("coverage.copied") : t("coverage.copy")}
                    </button>
                    <button
                      className="btn btn-small btn-ghost"
                      onClick={() => {
                        setSeed({
                          modelSlug: gap.modelSlug,
                          deviceId: gap.deviceId === "cpu" ? undefined : gap.deviceId,
                          gpu: gap.device,
                          os: gap.os as SubmissionSeed["os"],
                          runtime: gap.runtime,
                          quant: gap.quant,
                          format: gap.format,
                          contextTokens: 8192,
                        });
                        setCommand(gap.command);
                      }}
                    >
                      <Icon name="plus" size={14} /> {t("coverage.addMeasurement")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="inline-note">
              <Icon name="info" size={14} />
              {t("coverage.gapsNote")}
            </p>
          </div>
        )}

        <div className="coverage-actions">
          <button
            className="btn btn-small btn-ghost"
            onClick={() =>
              download("aiwatch-coverage.json", JSON.stringify(report, null, 2), "application/json")
            }
          >
            <Icon name="download" size={14} /> {t("coverage.exportJson")}
          </button>
          <button
            className="btn btn-small btn-ghost"
            onClick={() =>
              download(
                "aiwatch-coverage.md",
                renderReportMarkdown(report),
                "text/markdown;charset=utf-8",
              )
            }
          >
            <Icon name="book" size={14} /> {t("coverage.exportMarkdown")}
          </button>
        </div>

        <p className="inline-note">
          <Icon name="info" size={14} />
          {t("coverage.note")}
        </p>
      </div>
      {seed && <MeasurementForm seed={seed} command={command} onClose={() => setSeed(null)} />}
    </section>
  );
}
