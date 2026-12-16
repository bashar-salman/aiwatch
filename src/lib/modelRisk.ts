import type { Model } from "../data/types";
import type { MessageKey } from "../i18n/en";

/*
 * Deterministic, explainable risk labels derived only from data the app
 * already ships. They are not a security audit: they help a reader decide
 * what to check before downloading or deploying a model.
 */

export type RiskLevel = "low" | "medium" | "high";

export interface RiskFinding {
  id: string;
  level: RiskLevel;
}

export interface RiskReport {
  level: RiskLevel;
  findings: RiskFinding[];
  safeFormats: boolean;
}

export const RISK_MESSAGE_KEYS: Record<string, { title: MessageKey; detail: MessageKey }> = {
  "unsafe-variant": {
    title: "risk.unsafe-variant.title",
    detail: "risk.unsafe-variant.detail",
  },
  deprecated: { title: "risk.deprecated.title", detail: "risk.deprecated.detail" },
  "pickle-format": {
    title: "risk.pickle-format.title",
    detail: "risk.pickle-format.detail",
  },
  "closed-weights": {
    title: "risk.closed-weights.title",
    detail: "risk.closed-weights.detail",
  },
  "non-commercial": {
    title: "risk.non-commercial.title",
    detail: "risk.non-commercial.detail",
  },
  preview: { title: "risk.preview.title", detail: "risk.preview.detail" },
  "unverified-benchmarks": {
    title: "risk.unverified-benchmarks.title",
    detail: "risk.unverified-benchmarks.detail",
  },
  "no-repo": { title: "risk.no-repo.title", detail: "risk.no-repo.detail" },
};

const UNSAFE_VARIANT = /uncensored|abliterated|unfiltered|nsfw|roleplay/i;
const UNSAFE_FORMAT = /^(bin|pt|pth|pickle)$/i;
const SEED_BENCHMARK = /seed|demo|illustrative/i;

const ORDER: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };

export function assessModelRisk(model: Model, formats: string[] = []): RiskReport {
  const findings: RiskFinding[] = [];
  const push = (id: string, level: RiskLevel) => findings.push({ id, level });

  if (model.tags.some((tag) => UNSAFE_VARIANT.test(tag))) push("unsafe-variant", "high");
  if (model.status === "deprecated") push("deprecated", "high");
  if (formats.some((format) => UNSAFE_FORMAT.test(format))) push("pickle-format", "high");

  if (model.openness === "proprietary") push("closed-weights", "medium");
  if (!model.commercialUse) push("non-commercial", "medium");
  if (model.status === "preview") push("preview", "medium");

  if (!model.benchmarkSource || SEED_BENCHMARK.test(model.benchmarkSource)) {
    push("unverified-benchmarks", "low");
  }
  if (model.openness === "open_weights" && !model.hfRepo) push("no-repo", "low");

  const level = findings.reduce<RiskLevel>(
    (worst, finding) => (ORDER[finding.level] > ORDER[worst] ? finding.level : worst),
    "low",
  );

  return {
    level,
    findings,
    safeFormats: !formats.some((format) => UNSAFE_FORMAT.test(format)),
  };
}
