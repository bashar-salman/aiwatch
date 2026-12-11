import { artifactsFor } from "./artifacts";
import { deviceById, devices, runtimeById } from "../data/hardware";
import { modelBySlug } from "../data/models";
import type { FitPreferences, HardwareInput, HardwareMeasurement } from "../data/types";
import {
  CALIBRATION_FACTOR_BOUNDS,
  CALIBRATION_MIN_SAMPLES,
  METHODOLOGY_VERSION,
  defaultHardware,
  defaultPreferences,
  median,
  modelledSpeedFor,
  normalizeDeviceName,
} from "./fit";
import type { Confidence } from "./fit";

/*
 * Accuracy and calibration shared by the data pipeline, the web app, the CLI
 * and the MCP server.
 *
 * A reviewed measurement is compared with the uncalibrated memory/bandwidth
 * estimate for the same model, quantization, runtime, device and operating
 * system. The signed error is measured / modelled - 1. Slices are aggregated
 * with the median. A runtime only receives a calibration factor after at
 * least two samples, and the factor is clamped to a safe band, so one unusual
 * report cannot distort every estimate.
 */

export interface CalibrationSlice {
  id: string;
  modelSlug: string;
  modelName: string;
  quant: string;
  runtime: string;
  deviceId?: string;
  device: string;
  os: string;
  measuredTps: number;
  modelledTps: number;
  errorPct: number;
  ratio: number;
  samples: number;
  confidence: "A" | "B";
  measurementIds: string[];
}

export interface RuntimeCalibration {
  id: string;
  name: string;
  factor: number;
  applied: boolean;
  samples: number;
  meanErrorPct: number;
  biasPct: number;
  confidence: Confidence;
  slices: number;
}

export interface CalibrationSummary {
  slices: number;
  samples: number;
  meanErrorPct: number;
  biasPct: number;
  maeTps: number;
  confidence: Confidence;
  coveragePct: number;
  unresolved: number;
}

export interface CalibrationReport {
  schemaVersion: 1;
  generatedAt: string;
  methodologyVersion: string;
  summary: CalibrationSummary;
  runtimes: RuntimeCalibration[];
  slices: CalibrationSlice[];
}

const MAX_SLICES = 500;

function round(value: number, digits = 1): number {
  return +value.toFixed(digits);
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function confidenceForSamples(samples: number): Confidence {
  if (samples >= 8) return "A";
  if (samples >= 3) return "B";
  return "C";
}

function findDevice(name: string) {
  const target = normalizeDeviceName(name);
  if (!target) return undefined;
  const exact = devices.find((device) => normalizeDeviceName(device.name) === target);
  if (exact) return exact;
  return devices.find((device) => {
    const candidate = normalizeDeviceName(device.name);
    return candidate.length > 2 && (candidate.includes(target) || target.includes(candidate));
  });
}

function hardwareForMeasurement(measurement: HardwareMeasurement): HardwareInput | null {
  const known = measurement.deviceId ? deviceById(measurement.deviceId) : undefined;
  const device = known ?? findDevice(measurement.gpu);
  if (!device) return null;

  const base = defaultHardware();
  if (device.kind === "cpu") {
    return {
      ...base,
      deviceType: "desktop",
      gpus: [],
      unifiedMemory: false,
      ramGb: device.ramGb ?? base.ramGb,
      os: measurement.os,
    };
  }
  return {
    ...base,
    deviceType: device.unified ? "laptop" : "desktop",
    cpu: device.unified ? device.name : base.cpu,
    ramGb: device.ramGb ?? base.ramGb,
    gpus: [
      {
        id: device.id,
        name: device.name,
        vramGb: device.vramGb,
        count: 1,
        bandwidthGbs: device.bandwidthGbs,
        unified: device.unified,
      },
    ],
    unifiedMemory: device.unified,
    os: measurement.os,
  };
}

interface Sample {
  measurement: HardwareMeasurement;
  modelledTps: number;
}

export function buildCalibration(
  measurements: HardwareMeasurement[],
  options: { generatedAt?: string } = {},
): CalibrationReport {
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  const defaults = defaultPreferences();
  const groups = new Map<string, Sample[]>();
  let unresolved = 0;

  for (const measurement of measurements) {
    const model = modelBySlug(measurement.modelSlug);
    const artifact = model
      ? artifactsFor(model).find(
          (candidate) => candidate.quant.toLowerCase() === measurement.quant.toLowerCase(),
        )
      : undefined;
    const runtime = runtimeById(measurement.runtime);
    const hardware = hardwareForMeasurement(measurement);
    if (!model || !artifact || !runtime || !hardware) {
      unresolved += 1;
      continue;
    }

    const preferences: FitPreferences = { ...defaults, contextTokens: measurement.contextTokens };
    const modelled = modelledSpeedFor({
      model,
      artifact,
      runtime,
      input: hardware,
      preferences,
    });
    if (!Number.isFinite(modelled.mid) || modelled.mid <= 0) {
      unresolved += 1;
      continue;
    }

    const key = `${model.slug}|${artifact.quant}|${runtime.id}|${hardware.gpus[0]?.id ?? "cpu"}|${measurement.os}`;
    const group = groups.get(key) ?? [];
    group.push({ measurement, modelledTps: modelled.mid });
    groups.set(key, group);
  }

  const slices: CalibrationSlice[] = [];
  for (const [key, samples] of groups) {
    const first = samples[0].measurement;
    const model = modelBySlug(first.modelSlug);
    const measuredTps = median(samples.map((sample) => sample.measurement.tokensPerSec));
    const modelledTps = median(samples.map((sample) => sample.modelledTps));
    if (modelledTps <= 0) continue;
    const ratio = measuredTps / modelledTps;
    const verified = samples.every((sample) => sample.measurement.verified);
    slices.push({
      id: key,
      modelSlug: first.modelSlug,
      modelName: model?.name ?? first.modelSlug,
      quant: first.quant,
      runtime: first.runtime,
      ...(first.deviceId ? { deviceId: first.deviceId } : {}),
      device: first.gpu,
      os: first.os,
      measuredTps: round(measuredTps),
      modelledTps: round(modelledTps),
      errorPct: round(ratio * 100 - 100),
      ratio: round(ratio, 3),
      samples: samples.length,
      confidence: verified ? "A" : "B",
      measurementIds: samples.map((sample) => sample.measurement.id),
    });
  }

  slices.sort(
    (a, b) =>
      a.modelSlug.localeCompare(b.modelSlug) ||
      a.runtime.localeCompare(b.runtime) ||
      a.device.localeCompare(b.device),
  );

  const runtimes: RuntimeCalibration[] = [...new Set(slices.map((slice) => slice.runtime))]
    .sort()
    .map((id) => {
      const runtimeSlices = slices.filter((slice) => slice.runtime === id);
      const samples = runtimeSlices.reduce((sum, slice) => sum + slice.samples, 0);
      const rawFactor = median(runtimeSlices.map((slice) => slice.ratio));
      return {
        id,
        name: runtimeById(id)?.name ?? id,
        factor: round(
          Math.min(
            CALIBRATION_FACTOR_BOUNDS.max,
            Math.max(CALIBRATION_FACTOR_BOUNDS.min, rawFactor),
          ),
          3,
        ),
        applied: samples >= CALIBRATION_MIN_SAMPLES,
        samples,
        meanErrorPct: round(mean(runtimeSlices.map((slice) => Math.abs(slice.errorPct)))),
        biasPct: round(mean(runtimeSlices.map((slice) => slice.errorPct))),
        confidence: confidenceForSamples(samples),
        slices: runtimeSlices.length,
      };
    });

  const samples = slices.reduce((sum, slice) => sum + slice.samples, 0);
  const summary: CalibrationSummary = {
    slices: slices.length,
    samples,
    meanErrorPct: round(mean(slices.map((slice) => Math.abs(slice.errorPct)))),
    biasPct: round(mean(slices.map((slice) => slice.errorPct))),
    maeTps: round(mean(slices.map((slice) => Math.abs(slice.measuredTps - slice.modelledTps)))),
    confidence: confidenceForSamples(samples),
    coveragePct: measurements.length ? round((samples / measurements.length) * 100) : 0,
    unresolved,
  };

  return {
    schemaVersion: 1,
    generatedAt,
    methodologyVersion: METHODOLOGY_VERSION,
    summary,
    runtimes,
    slices: slices.slice(0, MAX_SLICES),
  };
}

/** A factor map suitable for `runFit`, containing only applied calibrations. */
export function runtimeFactorMap(
  report: CalibrationReport | null | undefined,
): Record<string, number> {
  const factors: Record<string, number> = {};
  for (const runtime of report?.runtimes ?? []) {
    // An applied factor of exactly 1 is still evidence that the runtime was
    // measured, so it must suppress range widening.
    if (runtime.applied) factors[runtime.id] = runtime.factor;
  }
  return factors;
}
