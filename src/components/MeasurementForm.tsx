import { useState } from "react";
import { useI18n } from "../i18n";
import {
  buildSubmission,
  issueUrl,
  submissionJson,
  type MeasurementSubmission,
  type SubmissionField,
  type SubmissionSeed,
} from "../lib/measurementSubmission";
import { Icon } from "./Icon";

/*
 * A local-only measurement form. It never posts anything: it validates the
 * numbers, then offers a pre-filled GitHub issue and a downloadable JSON file.
 */
export function MeasurementForm({
  seed,
  command,
  onClose,
}: {
  seed: SubmissionSeed;
  command?: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [tokensPerSec, setTokensPerSec] = useState("");
  const [ttftMs, setTtftMs] = useState("");
  const [memoryUsedGb, setMemoryUsedGb] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<SubmissionField[]>([]);
  const [measurement, setMeasurement] = useState<MeasurementSubmission | null>(null);

  const generate = () => {
    const result = buildSubmission(seed, { tokensPerSec, ttftMs, memoryUsedGb, notes });
    setErrors(result.errors);
    setMeasurement(result.measurement);
  };

  const download = () => {
    if (!measurement) return;
    const url = URL.createObjectURL(
      new Blob([submissionJson(measurement)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${measurement.id.replace(/[^a-z0-9-]+/gi, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label={t("submit.title")}>
      <button className="search-backdrop" aria-label={t("common.close")} onClick={onClose} />
      <div className="submission-panel card">
        <div className="submission-head">
          <div>
            <div className="eyebrow">{t("submit.eyebrow")}</div>
            <h3>{t("submit.title")}</h3>
            <p className="muted">
              {seed.modelSlug} · {seed.quant} · {seed.runtime} · {seed.gpu}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t("common.close")}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="submission-fields">
          <label>
            <span>{t("submit.tokensPerSec")}</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0.1"
              value={tokensPerSec}
              onChange={(event) => setTokensPerSec(event.target.value)}
              autoFocus
            />
            {errors.includes("tokensPerSec") && (
              <em className="field-error">{t("submit.err.tokensPerSec")}</em>
            )}
          </label>
          <label>
            <span>{t("submit.ttftMs")}</span>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={ttftMs}
              onChange={(event) => setTtftMs(event.target.value)}
            />
            {errors.includes("ttftMs") && <em className="field-error">{t("submit.err.ttftMs")}</em>}
          </label>
          <label>
            <span>{t("submit.memoryUsedGb")}</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              value={memoryUsedGb}
              onChange={(event) => setMemoryUsedGb(event.target.value)}
            />
            {errors.includes("memoryUsedGb") && (
              <em className="field-error">{t("submit.err.memoryUsedGb")}</em>
            )}
          </label>
          <label className="submission-notes">
            <span>{t("submit.notes")}</span>
            <textarea
              rows={2}
              maxLength={600}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
            {errors.includes("notes") && <em className="field-error">{t("submit.err.notes")}</em>}
          </label>
        </div>

        <div className="submission-actions">
          <button className="btn btn-primary btn-small" onClick={generate}>
            <Icon name="check" size={14} /> {t("submit.generate")}
          </button>
          <span className="muted inline-note">
            <Icon name="shield" size={14} /> {t("submit.noUpload")}
          </span>
        </div>

        {measurement && (
          <div className="submission-result">
            <p>{t("submit.ready")}</p>
            <div className="submission-actions">
              <a
                className="btn btn-small btn-primary"
                href={issueUrl(measurement, { command })}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icon name="github" size={14} /> {t("submit.openIssue")}
              </a>
              <button className="btn btn-small btn-ghost" onClick={download}>
                <Icon name="download" size={14} /> {t("submit.download")}
              </button>
            </div>
            <label>
              <span>{t("submit.preview")}</span>
              <textarea readOnly rows={8} value={submissionJson(measurement)} />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
