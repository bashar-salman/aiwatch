import { modelBySlug, models } from "../data/models";
import { deviceById, devices, hardwarePresets } from "../data/hardware";
import { artifactsFor } from "../lib/artifacts";
import { assessModelRisk } from "../lib/modelRisk";
import { defaultHardware, defaultPreferences, runFit } from "../lib/fit";
import { runtimeFactorMap as factorsFor } from "../lib/calibration";
import type { CalibrationReport } from "../lib/calibration";
import { buildCoverage, renderReportMarkdown } from "../lib/coverage";
import type {
  FitPreferences,
  HardwareInput,
  HardwareMeasurement,
  Openness,
  Task,
} from "../data/types";

/*
 * Shared read-only API for the CLI and the MCP server. It reuses the same
 * registry, artifacts and fit engine as the web app, so integrations cannot
 * drift from what the UI shows.
 */

export const TASKS: Task[] = [
  "chat",
  "coding",
  "rag",
  "agents",
  "reasoning",
  "multilingual",
  "vision",
];

export interface ModelQuery {
  query?: string;
  vendor?: string;
  task?: Task;
  openness?: Openness;
  commercialOnly?: boolean;
  limit?: number;
}

export interface HardwareOverrides {
  ramGb?: number;
  vramGb?: number;
  gpuCount?: number;
  unified?: boolean;
  os?: HardwareInput["os"];
  storageFreeGb?: number;
}

export interface PreferenceOverrides {
  task?: Task;
  contextTokens?: number;
  concurrency?: number;
  qualityVsSpeed?: number;
  commercialUse?: boolean;
  maxDownloadGb?: number;
  runtime?: string;
  languages?: string[];
}

export function listModels(options: ModelQuery = {}) {
  const query = options.query?.trim().toLowerCase() ?? "";
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  return models
    .filter((model) => {
      if (query) {
        const haystack = [
          model.name,
          model.vendor,
          model.family,
          model.slug,
          model.license,
          ...model.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (options.vendor && model.vendor !== options.vendor) return false;
      if (options.openness && model.openness !== options.openness) return false;
      if (options.task && typeof model.benchmarks[options.task] !== "number") return false;
      if (options.commercialOnly && !model.commercialUse) return false;
      return true;
    })
    .slice(0, limit)
    .map((model) => ({
      slug: model.slug,
      name: model.name,
      vendor: model.vendor,
      family: model.family,
      openness: model.openness,
      license: model.license,
      commercialUse: model.commercialUse,
      paramsTotalB: model.paramsTotalB,
      contextWindow: model.contextWindow,
      status: model.status,
      tags: model.tags,
    }));
}

export function listDevices() {
  return {
    presets: hardwarePresets.map((preset) => ({
      id: preset.id,
      label: preset.label.en,
      ramGb: preset.ramGb,
      unified: preset.unified,
      os: preset.os,
      gpus: preset.gpus,
    })),
    gpus: devices.map((device) => ({
      id: device.id,
      name: device.name,
      vendor: device.vendor,
      kind: device.kind,
      vramGb: device.vramGb,
      bandwidthGbs: device.bandwidthGbs,
      unified: device.unified,
      os: device.os,
    })),
  };
}

export function buildHardware(deviceId?: string, overrides: HardwareOverrides = {}): HardwareInput {
  const base = defaultHardware();
  let input = base;

  if (deviceId) {
    const preset = hardwarePresets.find((item) => item.id === deviceId);
    if (preset) {
      const gpus = preset.gpus.map((entry) => {
        const device = deviceById(entry.deviceId);
        if (!device) throw new Error(`unknown device in preset: ${entry.deviceId}`);
        return {
          id: device.id,
          name: device.name,
          vramGb: device.vramGb,
          count: entry.count,
          bandwidthGbs: device.bandwidthGbs,
          unified: device.unified,
        };
      });
      input = {
        ...base,
        deviceType: preset.deviceType,
        cpu: preset.cpu,
        ramGb: preset.ramGb,
        gpus,
        unifiedMemory: preset.unified,
        os: preset.os,
      };
    } else {
      const device = deviceById(deviceId);
      if (!device) throw new Error(`unknown device: ${deviceId}`);
      const gpus =
        device.kind === "cpu"
          ? []
          : [
              {
                id: device.id,
                name: device.name,
                vramGb: device.vramGb,
                count: 1,
                bandwidthGbs: device.bandwidthGbs,
                unified: device.unified,
              },
            ];
      input = {
        ...base,
        gpus,
        ramGb: device.ramGb ?? base.ramGb,
        unifiedMemory: device.unified,
        os: device.os[0] ?? base.os,
      };
    }
  }

  const gpus = input.gpus.map((gpu, index) => ({
    ...gpu,
    vramGb: index === 0 && overrides.vramGb ? overrides.vramGb : gpu.vramGb,
    count: index === 0 && overrides.gpuCount ? overrides.gpuCount : gpu.count,
  }));

  return {
    ...input,
    ramGb: overrides.ramGb ?? input.ramGb,
    gpus,
    unifiedMemory: overrides.unified ?? input.unifiedMemory,
    os: overrides.os ?? input.os,
    storageFreeGb: overrides.storageFreeGb ?? input.storageFreeGb,
  };
}

export function buildPreferences(overrides: PreferenceOverrides = {}): FitPreferences {
  const base = defaultPreferences();
  return {
    ...base,
    task: overrides.task && TASKS.includes(overrides.task) ? overrides.task : base.task,
    contextTokens: overrides.contextTokens ?? base.contextTokens,
    concurrency: overrides.concurrency ?? base.concurrency,
    qualityVsSpeed: overrides.qualityVsSpeed ?? base.qualityVsSpeed,
    commercialUse: overrides.commercialUse ?? base.commercialUse,
    maxDownloadGb: overrides.maxDownloadGb ?? base.maxDownloadGb,
    runtime: overrides.runtime ?? base.runtime,
    languages: overrides.languages ?? base.languages,
  };
}

export function fit(
  hardware: HardwareInput,
  preferences: FitPreferences,
  limit = 10,
  measurements: HardwareMeasurement[] = [],
  options: { calibration?: CalibrationReport | null } = {},
) {
  const result = runFit(hardware, preferences, measurements, {
    runtimeFactors: factorsFor(options.calibration),
  });
  const count = Math.min(Math.max(limit, 1), 25);
  return {
    generatedAt: result.generatedAt,
    methodologyVersion: result.methodologyVersion,
    hardware,
    preferences,
    measurementCoverage: result.measurementCoverage,
    accuracy: accuracyOverview(options.calibration),
    recommendations: result.recommendations.slice(0, count).map((item) => ({
      slug: item.model.slug,
      name: item.model.name,
      vendor: item.model.vendor,
      artifact: {
        quant: item.artifact.quant,
        format: item.artifact.format,
        sizeGb: item.artifact.sizeGb,
      },
      runtime: item.runtime.id,
      verdict: item.verdict,
      memoryGb: {
        total: item.memory.totalGb,
        available: item.memory.availableGb,
        headroom: item.memory.headroomGb,
      },
      speed: {
        low: item.speed.low,
        mid: item.speed.mid,
        high: item.speed.high,
        ttftMs: item.speed.ttftMs,
        confidence: item.speed.confidence,
        mode: item.speed.mode,
        measurement: item.speed.measurement ?? null,
        calibrationFactor: item.speed.calibrationFactor ?? null,
        rangeWidened: item.speed.rangeWidened ?? false,
      },
      quality: item.quality,
      utility: item.utility,
      command: item.command,
    })),
    excludedCount: result.excluded.length,
    excluded: result.excluded.slice(0, 25).map((item) => ({
      slug: item.model.slug,
      name: item.model.name,
      reason: item.reason,
      vars: item.vars,
    })),
  };
}

export function listMeasurements(
  measurements: HardwareMeasurement[],
  options: { modelSlug?: string; device?: string; limit?: number } = {},
) {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
  return measurements
    .filter((item) => !options.modelSlug || item.modelSlug === options.modelSlug)
    .filter(
      (item) =>
        !options.device ||
        item.deviceId === options.device ||
        item.gpu.toLowerCase().includes(options.device.toLowerCase()),
    )
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      modelSlug: item.modelSlug,
      device: item.gpu,
      os: item.os,
      runtime: item.runtime,
      quant: item.quant,
      contextTokens: item.contextTokens,
      tokensPerSec: item.tokensPerSec,
      ttftMs: item.ttftMs ?? null,
      verified: item.verified,
      confidence: item.confidence,
      submittedAt: item.submittedAt,
      sourceUrl: item.sourceUrl,
      sourceName: item.sourceName,
    }));
}

export function runtimeFactorMap(report: CalibrationReport | null | undefined) {
  return factorsFor(report);
}

export function accuracyOverview(report: CalibrationReport | null | undefined) {
  if (!report) return null;
  return {
    generatedAt: report.generatedAt,
    methodologyVersion: report.methodologyVersion,
    summary: report.summary,
    runtimes: report.runtimes,
  };
}

export function coverageReport(
  calibration: CalibrationReport | null | undefined,
  measurements: HardwareMeasurement[] = [],
  options: { limit?: number } = {},
) {
  return buildCoverage(calibration, measurements, options);
}

export function reportMarkdown(
  calibration: CalibrationReport | null | undefined,
  measurements: HardwareMeasurement[] = [],
  options: { limit?: number } = {},
) {
  return renderReportMarkdown(buildCoverage(calibration, measurements, options));
}

export function calibrationSummary(
  report: CalibrationReport | null | undefined,
  options: { runtime?: string; modelSlug?: string; limit?: number } = {},
) {
  const overview = accuracyOverview(report);
  if (!report || !overview) return null;
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
  const slices = report.slices
    .filter((slice) => !options.runtime || slice.runtime === options.runtime)
    .filter((slice) => !options.modelSlug || slice.modelSlug === options.modelSlug)
    .slice(0, limit);
  return { ...overview, slices };
}

export function riskFor(slug: string) {
  const model = modelBySlug(slug);
  if (!model) throw new Error(`unknown model: ${slug}`);
  const formats = artifactsFor(model).map((artifact) => artifact.format);
  const report = assessModelRisk(model, formats);
  return {
    slug: model.slug,
    name: model.name,
    vendor: model.vendor,
    license: model.license,
    formats: [...new Set(formats)],
    ...report,
  };
}

export function modelCount() {
  return models.length;
}
