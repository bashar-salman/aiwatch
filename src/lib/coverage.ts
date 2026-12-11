import { devices, hardwarePresets } from "../data/hardware";
import type { ArtifactFormat, HardwareMeasurement } from "../data/types";
import { defaultPreferences, hardwareFromPreset, normalizeDeviceName, runFit } from "./fit";
import type { CalibrationReport } from "./calibration";
import { runtimeFactorMap } from "./calibration";

/*
 * Measurement coverage.
 *
 * The engine already recommends one configuration per model, quantization and
 * runtime for a given machine. Coverage asks, for that exact recommendation,
 * whether a reviewed measurement exists. The dashboard, CLI and MCP server all
 * build the report here, and the accuracy numbers are copied verbatim from
 * calibration.json so the two surfaces cannot disagree.
 */

export type CoverageStatus = "measured" | "modelled" | "none";

export interface CoverageCell {
  id: string;
  modelSlug: string;
  modelName: string;
  quant: string;
  format: ArtifactFormat;
  runtime: string;
  runtimeName: string;
  deviceId: string;
  device: string;
  os: string;
  status: CoverageStatus;
  presets: number;
  impact: number;
  command: string;
}

export interface CoverageSummary {
  cells: number;
  measured: number;
  modelled: number;
  none: number;
  coveragePct: number;
  presets: number;
}

export interface CoverageReport {
  generatedAt: string;
  methodologyVersion: string;
  accuracy: CalibrationReport["summary"] | null;
  runtimes: CalibrationReport["runtimes"];
  summary: CoverageSummary;
  gaps: CoverageCell[];
}

function deviceKeyForMeasurement(measurement: HardwareMeasurement): string {
  if (measurement.deviceId) return measurement.deviceId;
  const target = normalizeDeviceName(measurement.gpu);
  const match = devices.find((device) => {
    const name = normalizeDeviceName(device.name);
    return (
      name === target || (target.length > 2 && (name.includes(target) || target.includes(name)))
    );
  });
  return match?.id ?? target;
}

function measurementKeys(measurements: HardwareMeasurement[]): Set<string> {
  const keys = new Set<string>();
  for (const measurement of measurements) {
    keys.add(
      [
        measurement.modelSlug,
        measurement.quant.toLowerCase(),
        measurement.runtime,
        deviceKeyForMeasurement(measurement),
        measurement.os,
      ].join("|"),
    );
  }
  return keys;
}

export function buildCoverage(
  calibration: CalibrationReport | null | undefined,
  measurements: HardwareMeasurement[],
  options: { limit?: number } = {},
): CoverageReport {
  const measuredKeys = measurementKeys(measurements);
  const factors = runtimeFactorMap(calibration);
  const prefs = defaultPreferences();
  const cells = new Map<string, CoverageCell>();
  const modelPresets = new Map<string, number>();
  const highlighted = new Set<string>();
  let presets = 0;

  for (const preset of hardwarePresets) {
    const hardware = hardwareFromPreset(preset.id);
    if (!hardware) continue;
    const result = runFit(hardware, prefs, measurements, { runtimeFactors: factors });
    if (result.recommendations.length === 0) continue;
    presets += 1;

    for (const rec of result.recommendations) {
      modelPresets.set(rec.model.slug, (modelPresets.get(rec.model.slug) ?? 0) + 1);
      if (rec.model.highlight) highlighted.add(rec.model.slug);
      const deviceId = hardware.gpus[0]?.id ?? "cpu";
      const key = [
        rec.model.slug,
        rec.artifact.quant.toLowerCase(),
        rec.runtime.id,
        deviceId,
        hardware.os,
      ].join("|");
      const existing = cells.get(key);
      if (existing) {
        existing.presets += 1;
        continue;
      }
      const status: CoverageStatus = measuredKeys.has(key)
        ? "measured"
        : factors[rec.runtime.id] !== undefined
          ? "modelled"
          : "none";
      cells.set(key, {
        id: key,
        modelSlug: rec.model.slug,
        modelName: rec.model.name,
        quant: rec.artifact.quant,
        format: rec.artifact.format,
        runtime: rec.runtime.id,
        runtimeName: rec.runtime.name,
        deviceId,
        device: hardware.gpus[0]?.name ?? hardware.cpu,
        os: hardware.os,
        status,
        presets: 1,
        impact: 1,
        command: rec.command,
      });
    }
  }

  const all = [...cells.values()];
  for (const cell of all) {
    // Impact favours models that run on many machines and are highlighted in
    // the registry: the closest signal to "most used" without telemetry.
    const breadth = modelPresets.get(cell.modelSlug) ?? 1;
    cell.impact = breadth * (highlighted.has(cell.modelSlug) ? 2 : 1);
  }

  const measured = all.filter((cell) => cell.status === "measured").length;
  const none = all.filter((cell) => cell.status === "none").length;
  const modelled = all.length - measured - none;
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);

  // One row per model keeps the list actionable; the highest-impact
  // configuration for that model is the one worth measuring first.
  const seenModels = new Set<string>();
  const gaps = all
    .filter((cell) => cell.status !== "measured")
    .sort((a, b) => b.impact - a.impact || a.modelSlug.localeCompare(b.modelSlug))
    .filter((cell) => {
      if (seenModels.has(cell.modelSlug)) return false;
      seenModels.add(cell.modelSlug);
      return true;
    })
    .slice(0, limit);

  return {
    generatedAt: calibration?.generatedAt ?? new Date().toISOString(),
    methodologyVersion: calibration?.methodologyVersion ?? "fit-1.2",
    // Copied, not recomputed: the dashboard must match calibration.json.
    accuracy: calibration?.summary ?? null,
    runtimes: calibration?.runtimes ?? [],
    summary: {
      cells: all.length,
      measured,
      modelled,
      none,
      coveragePct: all.length ? +((measured / all.length) * 100).toFixed(1) : 0,
      presets,
    },
    gaps,
  };
}

function pct(value: number | undefined): string {
  if (value === undefined) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

/** A portable report for a pull request, an issue or a terminal. */
export function renderReportMarkdown(report: CoverageReport): string {
  const { summary, accuracy, runtimes, gaps } = report;
  const lines = [
    `# AIWatch accuracy and coverage`,
    "",
    `- Methodology: \`${report.methodologyVersion}\``,
    `- Generated: ${report.generatedAt}`,
  ];

  if (accuracy) {
    lines.push(
      "",
      "## Accuracy",
      "",
      `- Mean absolute error: **${accuracy.meanErrorPct}%**`,
      `- Bias: ${pct(accuracy.biasPct)}`,
      `- Samples: ${accuracy.samples} across ${accuracy.slices} configurations`,
      `- Confidence: **${accuracy.confidence}**`,
      `- Unresolved measurements: ${accuracy.unresolved}`,
    );
  } else {
    lines.push("", "## Accuracy", "", "No calibration report is published yet.");
  }

  if (runtimes.length > 0) {
    lines.push(
      "",
      "| Runtime | Factor | Applied | Samples | Bias |",
      "| --- | --- | --- | --- | --- |",
      ...runtimes.map(
        (runtime) =>
          `| ${runtime.name} | ${runtime.factor.toFixed(2)}× | ${
            runtime.applied ? "yes" : "no"
          } | ${runtime.samples} | ${pct(runtime.biasPct)} |`,
      ),
    );
  }

  lines.push(
    "",
    "## Coverage",
    "",
    `- Configurations: ${summary.cells} across ${summary.presets} hardware presets`,
    `- Measured: ${summary.measured} · Modelled: ${summary.modelled} · No data: ${summary.none}`,
    `- Measured coverage: **${summary.coveragePct}%**`,
  );

  if (gaps.length > 0) {
    lines.push(
      "",
      "## Needs a measurement",
      "",
      "| Model | Quant | Device | OS | Runtime | Presets | Impact | Command |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      ...gaps.map(
        (gap) =>
          `| ${gap.modelName} | ${gap.quant} | ${gap.device} | ${gap.os} | ${gap.runtimeName} | ${
            gap.presets
          } | ${gap.impact} | \`${gap.command}\` |`,
      ),
      "",
      "Send a reviewed report through the GitHub benchmark issue form.",
    );
  }

  return `${lines.join("\n")}\n`;
}
