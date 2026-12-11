import type { ArtifactFormat } from "../data/types";

/*
 * In-app measurement drafts.
 *
 * Nothing is sent from the app. A reporter fills one form, the values are
 * validated locally, and the result becomes (a) a pre-filled GitHub issue and
 * (b) a JSON file that can be attached to it or imported later. The shape
 * matches data/measurements/submissions.json so the same entry can be merged
 * with `npm run data:import`.
 */

export interface SubmissionSeed {
  modelSlug: string;
  deviceId?: string;
  gpu: string;
  os: "linux" | "windows" | "macos" | "android";
  runtime: string;
  quant: string;
  format?: ArtifactFormat;
  contextTokens: number;
  command?: string;
}

export interface SubmissionInput {
  tokensPerSec: string | number;
  ttftMs?: string | number;
  memoryUsedGb?: string | number;
  notes?: string;
}

export interface MeasurementSubmission {
  id: string;
  modelSlug: string;
  deviceId?: string;
  gpu: string;
  os: SubmissionSeed["os"];
  runtime: string;
  quant: string;
  format?: ArtifactFormat;
  contextTokens: number;
  tokensPerSec: number;
  ttftMs?: number;
  memoryUsedGb?: number;
  submittedAt: string;
  sourceUrl: string;
  sourceName: string;
  verified: false;
  notes?: string;
}

export const SUBMISSION_SOURCE_URL = "https://github.com/bashar-salman/aiwatch/issues/new";
const ISSUE_BASE = `${SUBMISSION_SOURCE_URL}?labels=measurement`;

export type SubmissionField = "tokensPerSec" | "ttftMs" | "memoryUsedGb" | "notes";

function optionalNumber(value: string | number | undefined, min: number, max: number) {
  if (value === undefined || value === "") return { ok: true, value: undefined };
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max)
    return { ok: false, value: undefined };
  return { ok: true, value: parsed };
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Validate the reporter's numbers and build the measurement, or list bad fields. */
export function buildSubmission(
  seed: SubmissionSeed,
  input: SubmissionInput,
  options: { now?: Date } = {},
): { measurement: MeasurementSubmission | null; errors: SubmissionField[] } {
  const errors: SubmissionField[] = [];
  const tps = optionalNumber(input.tokensPerSec, 0.1, 10_000);
  if (!tps.ok || typeof tps.value !== "number") errors.push("tokensPerSec");

  const ttft = optionalNumber(input.ttftMs, 1, 600_000);
  if (!ttft.ok) errors.push("ttftMs");

  const memory = optionalNumber(input.memoryUsedGb, 0, 10_000);
  if (!memory.ok) errors.push("memoryUsedGb");

  const notes = input.notes?.trim().slice(0, 600) || undefined;

  if (errors.length > 0) return { measurement: null, errors };

  const now = options.now ?? new Date();
  const measurement: MeasurementSubmission = {
    id: `m:${seed.modelSlug}:${seed.deviceId ?? slug(seed.gpu)}:${slug(seed.quant)}:${seed.runtime}:${now
      .getTime()
      .toString(36)}`,
    modelSlug: seed.modelSlug,
    ...(seed.deviceId ? { deviceId: seed.deviceId } : {}),
    gpu: seed.gpu,
    os: seed.os,
    runtime: seed.runtime,
    quant: seed.quant,
    ...(seed.format ? { format: seed.format } : {}),
    contextTokens: seed.contextTokens,
    tokensPerSec: tps.value as number,
    ...(ttft.value !== undefined ? { ttftMs: ttft.value } : {}),
    ...(memory.value !== undefined ? { memoryUsedGb: memory.value } : {}),
    submittedAt: now.toISOString(),
    sourceUrl: SUBMISSION_SOURCE_URL,
    sourceName: "Community report (in-app draft)",
    verified: false,
    notes: notes ?? "Submitted from AIWatch. Replace sourceUrl with the issue link during review.",
  };
  return { measurement, errors: [] };
}

/** A pre-filled issue link. Opening it is the only network action, and the reporter chooses it. */
export function issueUrl(
  measurement: MeasurementSubmission,
  options: { command?: string } = {},
): string {
  const title = `Measurement: ${measurement.modelSlug} · ${measurement.quant} · ${measurement.runtime} on ${measurement.gpu}`;
  const body = [
    "### AIWatch measurement report",
    "",
    "```json",
    JSON.stringify(measurement, null, 2),
    "```",
    "",
    options.command ? `Command: \`${options.command}\`` : "",
    "",
    "Paste the measured tokens/sec and the exact command above. A maintainer will verify the source before it is published.",
  ]
    .filter(Boolean)
    .join("\n");
  return `${ISSUE_BASE}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export function submissionJson(measurement: MeasurementSubmission): string {
  return `${JSON.stringify(measurement, null, 2)}\n`;
}
