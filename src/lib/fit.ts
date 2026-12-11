import { artifactsFor } from "./artifacts";
import { models } from "../data/models";
import { deviceById, hardwarePresets, runtimeById, runtimes } from "../data/hardware";
import type {
  Artifact,
  FitPreferences,
  HardwareInput,
  HardwareMeasurement,
  Model,
  Runtime,
  Task,
} from "../data/types";
import type { MessageKey } from "../i18n/en";
import { clamp } from "./format";

export type FitVerdict = "comfortable" | "tight" | "offload" | "no_fit";
export type Confidence = "A" | "B" | "C";

export interface MemoryBreakdown {
  weightsGb: number;
  kvGb: number;
  workspaceGb: number;
  overheadGb: number;
  fragmentationGb: number;
  totalGb: number;
  usableVramGb: number;
  usableRamGb: number;
  availableGb: number;
  headroomGb: number;
}

export interface SpeedEstimate {
  low: number;
  mid: number;
  high: number;
  ttftMs: number;
  confidence: Confidence;
  /** How this speed was produced: a community measurement or the model. */
  mode: "measured" | "modelled";
  measurement?: MeasurementEvidence;
  /** Runtime efficiency multiplier applied to a modelled speed, never a measurement. */
  calibrationFactor?: number;
  /** True when the runtime has no calibration, so the range is deliberately wider. */
  rangeWidened?: boolean;
}

export interface MeasurementEvidence {
  id: string;
  device: string;
  sourceName: string;
  sourceUrl: string;
  submittedAt: string;
  contextTokens: number;
  verified: boolean;
  /** Number of measurements aggregated into this estimate. */
  samples: number;
}

export interface Recommendation {
  model: Model;
  artifact: Artifact;
  runtime: Runtime;
  verdict: FitVerdict;
  memory: MemoryBreakdown;
  speed: SpeedEstimate;
  quality: {
    taskScore: number;
    quantDeltaPct: number;
    adjusted: number;
    substituted: boolean;
  };
  utility: number;
  command: string;
}

export interface Exclusion {
  model: Model;
  artifact?: Artifact;
  reason: MessageKey;
  vars?: Record<string, string | number>;
}

export interface FitResult {
  id: string;
  generatedAt: string;
  input: HardwareInput;
  preferences: FitPreferences;
  recommendations: Recommendation[];
  excluded: Exclusion[];
  methodologyVersion: string;
  notes: MessageKey[];
  measurementCoverage: { measured: number; total: number };
}

export const METHODOLOGY_VERSION = "fit-1.2";

/**
 * Calibration stays inside a deliberately narrow band. A runtime factor is
 * only applied after at least two measured configurations agree on it, so one
 * noisy report cannot move every modelled estimate.
 */
export const CALIBRATION_FACTOR_BOUNDS = { min: 0.75, max: 1.25 } as const;
export const CALIBRATION_MIN_SAMPLES = 2;

/** Without calibration evidence, widen the modelled band by this factor. */
export const UNCALIBRATED_RANGE_SPREAD = 1.35;

export const defaultHardware = (): HardwareInput => ({
  deviceType: "desktop",
  cpu: "AMD Ryzen 5 5600",
  cores: 6,
  ramGb: 32,
  gpus: [
    {
      id: "nv_3060",
      name: "GeForce RTX 3060 12GB",
      vramGb: 12,
      count: 1,
      bandwidthGbs: 360,
      unified: false,
    },
  ],
  unifiedMemory: false,
  os: "linux",
  storageFreeGb: 500,
});

export const defaultPreferences = (): FitPreferences => ({
  task: "coding",
  contextTokens: 8192,
  concurrency: 1,
  qualityVsSpeed: 0.6,
  commercialUse: false,
  languages: ["en"],
  maxDownloadGb: 40,
  runtime: "auto",
});

export function hardwareFromPreset(presetId: string): HardwareInput | null {
  const preset = hardwarePresets.find((p) => p.id === presetId);
  if (!preset) return null;
  const gpus = preset.gpus.map((g) => {
    const device = deviceById(g.deviceId);
    return {
      id: g.deviceId,
      name: device?.name ?? g.deviceId,
      vramGb: device?.vramGb ?? 0,
      count: g.count,
      bandwidthGbs: device?.bandwidthGbs ?? 50,
      unified: !!device?.unified,
    };
  });
  return {
    deviceType: preset.deviceType,
    cpu: preset.cpu,
    cores: 8,
    ramGb: preset.ramGb,
    gpus,
    unifiedMemory: preset.unified,
    os: preset.os,
    storageFreeGb: 500,
  };
}

export function hardwareSummaryParts(input: HardwareInput) {
  const gpus = input.gpus.filter((g) => g.vramGb > 0);
  const gpuLabel =
    gpus.length === 0
      ? null
      : gpus.map((g) => `${g.name}${g.count > 1 ? ` ×${g.count}` : ""}`).join(" + ");
  return { gpuLabel, ramGb: input.ramGb, os: input.os, cpu: input.cpu };
}

/** Usable-memory ratios from the specification. */
function usableVramRatio(input: HardwareInput): number {
  if (input.unifiedMemory) return 0.7;
  if (input.os === "windows") return 0.92;
  if (input.os === "linux") return 0.96;
  if (input.os === "macos") return 0.72;
  return 0.9;
}

function usableRamRatio(): number {
  return 0.85;
}

function runtimeOverhead(runtimeId: string): number {
  switch (runtimeId) {
    case "vllm":
      return 1.4;
    case "ollama":
    case "lmstudio":
      return 0.9;
    case "mlx":
      return 0.7;
    case "transformers":
      return 1.2;
    default:
      return 0.6;
  }
}

function taskBenchmarkKey(task: Task): Task | "knowledge" {
  switch (task) {
    case "chat":
      return "knowledge";
    case "rag":
      return "knowledge";
    case "vision":
      return "vision";
    default:
      return task;
  }
}

function taskScore(model: Model, task: Task): { score: number; substituted: boolean } {
  const key = taskBenchmarkKey(task);
  const direct = model.benchmarks[key];
  if (typeof direct === "number") return { score: direct, substituted: false };
  const fallbackOrder: Array<Task | "knowledge"> =
    task === "vision"
      ? ["multilingual", "knowledge", "chat", "reasoning", "coding"]
      : task === "agents"
        ? ["reasoning", "coding", "knowledge", "chat"]
        : ["chat", "knowledge", "reasoning", "coding", "multilingual"];
  for (const k of fallbackOrder) {
    const value = model.benchmarks[k];
    if (typeof value === "number") return { score: value, substituted: true };
  }
  return { score: 50, substituted: true };
}

function compatibleRuntimes(artifact: Artifact, os: HardwareInput["os"]): Runtime[] {
  return artifact.runtimes
    .map((id) => runtimeById(id))
    .filter((r): r is Runtime => !!r && r.platforms.includes(os));
}

function pickRuntime(
  artifact: Artifact,
  os: HardwareInput["os"],
  preferred: string,
): Runtime | null {
  const compatible = compatibleRuntimes(artifact, os);
  if (compatible.length === 0) return null;
  if (preferred !== "auto") {
    const exact = compatible.find((r) => r.id === preferred);
    if (exact) return exact;
  }
  const order = ["ollama", "llamacpp", "mlx", "lmstudio", "vllm", "transformers"];
  for (const id of order) {
    const match = compatible.find((r) => r.id === id);
    if (match) return match;
  }
  return compatible[0];
}

function kvGbPerToken(model: Model, artifact: Artifact, batch: number): number {
  if (model.kvFormula === "mla") {
    return (model.layers * (model.mlaKvBytesPerLayer ?? 512) * batch) / 1e9;
  }
  const bytes = artifact.format === "fp8" ? 1 : 2;
  return (2 * model.layers * model.kvHeads * model.headDim * bytes * batch) / 1e9;
}

function computeSpeed(
  model: Model,
  artifact: Artifact,
  runtime: Runtime,
  input: HardwareInput,
  prefs: FitPreferences,
  verdict: FitVerdict,
  memory: MemoryBreakdown,
): SpeedEstimate {
  const gpus = input.gpus.filter((g) => g.vramGb > 0);
  const gpuBwRaw = gpus.reduce((sum, g) => sum + g.bandwidthGbs * g.count, 0);
  const parallelPenalty = gpus.length > 1 ? 0.85 : 1;
  const gpuBw = gpuBwRaw * parallelPenalty;
  const unified = input.unifiedMemory;
  const cpuBw = 60;
  const context = prefs.contextTokens;
  const batch = Math.max(1, prefs.concurrency);

  // The KV read per decoded token grows with context; average over a generation.
  const effectiveContext = Math.min(context, 32768) * 0.5;
  const kvBytesPerToken = kvGbPerToken(model, artifact, batch) * effectiveContext;
  const bytesPerToken = (model.paramsActiveB * artifact.bpw) / 8 + kvBytesPerToken;

  let bandwidth: number;
  let efficiency: number;

  if (unified || gpus.length === 0) {
    bandwidth = unified ? Math.max(gpuBw, 40) : cpuBw;
    efficiency = unified ? (runtime.id === "mlx" ? 0.56 : 0.44) : runtime.cpuEfficiency;
  } else {
    const offloaded =
      verdict === "offload"
        ? clamp((memory.totalGb - memory.usableVramGb) / Math.max(memory.weightsGb, 0.1), 0, 1)
        : 0;
    bandwidth = (1 - offloaded) * gpuBw + offloaded * cpuBw;
    efficiency = runtime.gpuEfficiency * (offloaded > 0 ? 0.72 : 1);
  }

  const mid = clamp((bandwidth * efficiency) / Math.max(bytesPerToken, 0.05), 0.3, 400);

  // TTFT: prefill is compute-bound.
  const device = gpus[0] ? deviceById(gpus[0].id) : undefined;
  const computeTflops = unified ? 20 : gpus.length > 0 ? (device?.fp16Tflops ?? 20) : 1.5;
  const prefillTps = Math.max(
    2,
    (computeTflops * 1e12 * 0.32) / (2 * Math.max(model.paramsActiveB, 0.5) * 1e9),
  );
  const ttftMs = Math.round((1000 / prefillTps) * 1000 + 180 + batch * 40);

  const confidence: Confidence = input.gpus.some((g) => !deviceById(g.id))
    ? "C"
    : gpus.length === 0 || unified
      ? "B"
      : "B";

  return {
    low: +Math.max(0.3, mid * 0.72).toFixed(1),
    mid: +mid.toFixed(1),
    high: +Math.max(0.5, mid * 1.32).toFixed(1),
    ttftMs,
    confidence,
    mode: "modelled",
  };
}

const DEVICE_NOISE = /\b(nvidia|amd|intel|geforce|radeon|graphics|gpu|cpu)\b/g;

export function normalizeDeviceName(value: string): string {
  return value
    .toLowerCase()
    .replace(DEVICE_NOISE, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function measurementMatchesDevice(measurement: HardwareMeasurement, input: HardwareInput): boolean {
  if (measurement.os !== input.os) return false;
  const gpus = input.gpus.filter((gpu) => gpu.vramGb > 0);
  if (gpus.length === 0) {
    return /cpu/i.test(measurement.gpu) || (measurement.deviceId?.startsWith("cpu_") ?? false);
  }
  return gpus.some((gpu) => {
    if (measurement.deviceId && measurement.deviceId === gpu.id) return true;
    const a = normalizeDeviceName(measurement.gpu);
    const b = normalizeDeviceName(gpu.name);
    if (!a || !b) return false;
    return a === b || a.includes(b) || b.includes(a);
  });
}

/**
 * Overlay reviewed measurements on the modelled estimate.
 *
 * A measurement only applies when the model, quantization, runtime, device and
 * operating system match and the context is within a factor of two. Verified
 * reports get a tight ±8% band and confidence A; community reports get ±15%
 * and confidence B, so the UI can still separate measured from modelled.
 */
function measuredSpeed(
  measurements: HardwareMeasurement[],
  model: Model,
  artifact: Artifact,
  runtime: Runtime,
  input: HardwareInput,
  prefs: FitPreferences,
  fallback: SpeedEstimate,
): SpeedEstimate | null {
  const matches = measurements.filter((measurement) => {
    if (measurement.modelSlug !== model.slug) return false;
    if (measurement.runtime !== runtime.id) return false;
    if (measurement.quant.toLowerCase() !== artifact.quant.toLowerCase()) return false;
    const ratio = measurement.contextTokens / prefs.contextTokens;
    if (ratio < 0.5 || ratio > 2) return false;
    return measurementMatchesDevice(measurement, input);
  });
  if (matches.length === 0) return null;

  const verified = matches.every((measurement) => measurement.verified);
  const spread = verified ? 0.08 : 0.15;
  const mid = median(matches.map((measurement) => measurement.tokensPerSec));
  const ttfts = matches
    .map((measurement) => measurement.ttftMs)
    .filter((value): value is number => typeof value === "number" && value > 0);
  const newest = matches.reduce((a, b) => (a.submittedAt >= b.submittedAt ? a : b));

  return {
    low: +Math.max(0.1, mid * (1 - spread)).toFixed(1),
    mid: +mid.toFixed(1),
    high: +(mid * (1 + spread)).toFixed(1),
    ttftMs: ttfts.length > 0 ? Math.round(median(ttfts)) : fallback.ttftMs,
    confidence: verified ? "A" : "B",
    mode: "measured",
    measurement: {
      id: newest.id,
      device: newest.gpu,
      sourceName: newest.sourceName,
      sourceUrl: newest.sourceUrl,
      submittedAt: newest.submittedAt,
      contextTokens: Math.round(median(matches.map((measurement) => measurement.contextTokens))),
      verified,
      samples: matches.length,
    },
  };
}

export interface ModelledSpeedQuery {
  model: Model;
  artifact: Artifact;
  runtime: Runtime;
  input: HardwareInput;
  preferences: FitPreferences;
}

/**
 * The uncalibrated memory/bandwidth estimate for one exact configuration.
 * Calibration and accuracy reporting both use this, so a factor is never
 * applied twice and a measured value is never scaled.
 */
export function modelledSpeedFor({
  model,
  artifact,
  runtime,
  input,
  preferences,
}: ModelledSpeedQuery): SpeedEstimate {
  const memory = memoryModel(model, artifact, runtime, input, preferences);
  const verdict = verdictFor(memory, input);
  return computeSpeed(model, artifact, runtime, input, preferences, verdict, memory);
}

function widenRange(speed: SpeedEstimate): SpeedEstimate {
  if (speed.mode !== "modelled") return speed;
  return {
    ...speed,
    low: +Math.max(0.1, speed.low / UNCALIBRATED_RANGE_SPREAD).toFixed(1),
    high: +(speed.high * UNCALIBRATED_RANGE_SPREAD).toFixed(1),
    rangeWidened: true,
  };
}

function applyCalibration(speed: SpeedEstimate, factor: number | undefined): SpeedEstimate {
  if (speed.mode !== "modelled" || typeof factor !== "number" || !Number.isFinite(factor)) {
    return speed;
  }
  const clamped = clamp(factor, CALIBRATION_FACTOR_BOUNDS.min, CALIBRATION_FACTOR_BOUNDS.max);
  if (Math.abs(clamped - 1) < 0.001) return speed;
  return {
    ...speed,
    low: +Math.max(0.1, speed.low * clamped).toFixed(1),
    mid: +Math.max(0.1, speed.mid * clamped).toFixed(1),
    high: +Math.max(0.1, speed.high * clamped).toFixed(1),
    calibrationFactor: +clamped.toFixed(3),
  };
}

function memoryModel(
  model: Model,
  artifact: Artifact,
  runtime: Runtime,
  input: HardwareInput,
  prefs: FitPreferences,
): MemoryBreakdown {
  const batch = Math.max(1, prefs.concurrency);
  const weightsGb = ((model.paramsTotalB * artifact.bpw) / 8) * 1.05;
  const kvGb = kvGbPerToken(model, artifact, batch) * prefs.contextTokens;
  const workspaceGb = 0.55 + 0.12 * (batch - 1) + prefs.contextTokens / 120000;
  const overheadGb = runtimeOverhead(runtime.id);
  const fragmentationGb = (weightsGb + kvGb) * 0.12;
  const totalGb = weightsGb + kvGb + workspaceGb + overheadGb + fragmentationGb;

  const gpus = input.gpus.filter((g) => g.vramGb > 0);
  const totalVram = gpus.reduce((sum, g) => sum + g.vramGb * g.count, 0);
  const unified = input.unifiedMemory || (gpus.length > 0 && gpus.every((g) => g.unified));
  const usableVramGb = unified
    ? Math.min(input.ramGb || totalVram, totalVram || input.ramGb) * usableVramRatio(input)
    : totalVram * usableVramRatio(input);
  const usableRamGb = input.ramGb * usableRamRatio();
  const availableGb = unified
    ? usableVramGb
    : gpus.length > 0
      ? usableVramGb + usableRamGb * 0.8
      : usableRamGb;
  // Headroom is reported against the primary pool (VRAM when a GPU is
  // present), so an over-subscribed GPU shows a negative value instead of
  // appearing to have plenty of space thanks to system RAM.
  const primaryUsableGb = unified || gpus.length > 0 ? usableVramGb : usableRamGb;

  return {
    weightsGb: +weightsGb.toFixed(2),
    kvGb: +kvGb.toFixed(2),
    workspaceGb: +workspaceGb.toFixed(2),
    overheadGb: +overheadGb.toFixed(2),
    fragmentationGb: +fragmentationGb.toFixed(2),
    totalGb: +totalGb.toFixed(2),
    usableVramGb: +usableVramGb.toFixed(2),
    usableRamGb: +usableRamGb.toFixed(2),
    availableGb: +availableGb.toFixed(2),
    headroomGb: +(primaryUsableGb - totalGb).toFixed(2),
  };
}

function verdictFor(memory: MemoryBreakdown, input: HardwareInput): FitVerdict {
  const hasGpu = input.gpus.some((g) => g.vramGb > 0);
  const unified = input.unifiedMemory || (hasGpu && input.gpus.every((g) => g.unified));

  if (!hasGpu) {
    if (memory.totalGb <= memory.usableRamGb * 0.8) return "comfortable";
    if (memory.totalGb <= memory.usableRamGb) return "tight";
    return "no_fit";
  }
  if (unified) {
    if (memory.totalGb <= memory.usableVramGb * 0.8) return "comfortable";
    if (memory.totalGb <= memory.usableVramGb) return "tight";
    return "no_fit";
  }
  if (memory.totalGb <= memory.usableVramGb * 0.8) return "comfortable";
  if (memory.totalGb <= memory.usableVramGb) return "tight";
  if (memory.totalGb <= memory.availableGb) return "offload";
  return "no_fit";
}

function commandFor(model: Model, artifact: Artifact, runtime: Runtime, context: number): string {
  const repo = model.hfRepo ?? `${model.vendor}/${model.name}`;
  switch (runtime.id) {
    case "ollama":
      return `OLLAMA_CONTEXT_LENGTH=${context} ollama run ${model.ollamaTag ?? model.slug}`;
    case "llamacpp":
      return `llama-cli -hf ${repo}:${artifact.quant} -c ${context} -ngl 99 -cnv`;
    case "lmstudio":
      return `# LM Studio → search "${model.name}" → select ${artifact.quant}`;
    case "vllm": {
      const quant = ["awq", "gptq", "fp8"].includes(artifact.format)
        ? ` --quantization ${artifact.format}`
        : "";
      return `vllm serve ${model.vllmRepo ?? repo} --max-model-len ${context}${quant}`;
    }
    case "mlx":
      return `mlx_lm.generate --model ${model.mlxRepo ?? repo} --prompt "Hello" --max-tokens 512`;
    default:
      return `python -c "from transformers import pipeline; print('load ${model.name}')"`;
  }
}

function utilityWeights(qvs: number) {
  const q = 0.15 + 0.45 * clamp(qvs, 0, 1);
  const s = 0.4 - 0.3 * clamp(qvs, 0, 1);
  const m = 0.15;
  const c = 0.1;
  const l = 0.1;
  const sum = q + s + m + c + l;
  return { q: q / sum, s: s / sum, m: m / sum, c: c / sum, l: l / sum };
}

export interface FitOptions {
  /** Calibrated runtime efficiency multipliers, applied to modelled speeds only. */
  runtimeFactors?: Record<string, number>;
}

export function runFit(
  input: HardwareInput,
  prefs: FitPreferences,
  measurements: HardwareMeasurement[] = [],
  options: FitOptions = {},
): FitResult {
  const recommendations: Recommendation[] = [];
  const excluded: Exclusion[] = [];
  const weights = utilityWeights(prefs.qualityVsSpeed);
  const gpus = input.gpus.filter((g) => g.vramGb > 0);
  const unified = input.unifiedMemory || (gpus.length > 0 && gpus.every((g) => g.unified));
  const totalVram = gpus.reduce((sum, g) => sum + g.vramGb * g.count, 0);
  const usableVramApprox = unified
    ? Math.min(input.ramGb || totalVram, totalVram || input.ramGb) * usableVramRatio(input)
    : totalVram * usableVramRatio(input);

  for (const model of models) {
    if (model.openness !== "open_weights") continue;
    if (model.paramsTotalB <= 0) continue;
    if (prefs.commercialUse && !model.commercialUse) {
      excluded.push({ model, reason: "fit.excludedReasonLicense" });
      continue;
    }
    if (model.contextWindow < prefs.contextTokens) {
      excluded.push({ model, reason: "fit.excludedReasonContext" });
      continue;
    }
    if (prefs.task === "vision" && !model.benchmarks.vision) {
      excluded.push({ model, reason: "fit.excludedReasonModality" });
      continue;
    }

    const artifacts = artifactsFor(model);
    let best: Recommendation | null = null;
    let runtimeMissing = false;
    let tooBig = false;

    for (const artifact of artifacts) {
      if (artifact.sizeGb > prefs.maxDownloadGb) {
        tooBig = true;
        continue;
      }
      const runtime = pickRuntime(artifact, input.os, prefs.runtime);
      if (!runtime) {
        runtimeMissing = true;
        continue;
      }
      const memory = memoryModel(model, artifact, runtime, input, prefs);
      const verdict = verdictFor(memory, input);
      if (verdict === "no_fit") {
        tooBig = true;
        continue;
      }
      const speed = computeSpeed(model, artifact, runtime, input, prefs, verdict, memory);
      const measured = measuredSpeed(measurements, model, artifact, runtime, input, prefs, speed);
      const calibrated = applyCalibration(speed, options.runtimeFactors?.[runtime.id]);
      // A runtime with no calibration is an honest guess, not a calibrated
      // estimate: widen the band instead of pretending to the same precision.
      const hasCalibration = options.runtimeFactors ? runtime.id in options.runtimeFactors : false;
      const finalSpeed = measured ?? (hasCalibration ? calibrated : widenRange(calibrated));
      const { score, substituted } = taskScore(model, prefs.task);
      const contextFactor =
        prefs.contextTokens > model.contextWindow * 0.8
          ? 0.94
          : prefs.contextTokens > model.contextWindow * 0.5
            ? 0.97
            : 1;
      const adjusted = +(score * (1 + artifact.qualityDeltaPct / 100) * contextFactor).toFixed(2);
      const q = clamp(adjusted / 100, 0, 1);
      const s = clamp(finalSpeed.mid / 80, 0, 1);
      const m = clamp(memory.headroomGb / Math.max(memory.availableGb, 1), 0, 1);
      const c = clamp(Math.log2(Math.max(model.contextWindow, 2048) / 2048) / Math.log2(64), 0, 1);
      const l = 1;
      const utility = weights.q * q + weights.s * s + weights.m * m + weights.c * c + weights.l * l;

      const candidate: Recommendation = {
        model,
        artifact,
        runtime,
        verdict,
        memory,
        speed: finalSpeed,
        quality: {
          taskScore: score,
          quantDeltaPct: artifact.qualityDeltaPct,
          adjusted,
          substituted,
        },
        utility: +utility.toFixed(4),
        command: commandFor(model, artifact, runtime, prefs.contextTokens),
      };
      if (!best || candidate.utility > best.utility) best = candidate;
    }

    if (!best) {
      excluded.push({
        model,
        reason: tooBig
          ? "fit.excludedReasonMemory"
          : runtimeMissing
            ? "fit.excludedReasonRuntime"
            : "fit.excludedReasonDownload",
        vars: tooBig
          ? { need: Math.round((model.paramsTotalB * 2.6) / 8), have: Math.round(usableVramApprox) }
          : { max: prefs.maxDownloadGb },
      });
      continue;
    }
    recommendations.push(best);
  }

  recommendations.sort((a, b) => b.utility - a.utility);

  // Diversify: at most two variants per model family.
  const familyCounts = new Map<string, number>();
  const diversified: Recommendation[] = [];
  for (const rec of recommendations) {
    const count = familyCounts.get(rec.model.family) ?? 0;
    if (count >= 2) continue;
    familyCounts.set(rec.model.family, count + 1);
    diversified.push(rec);
    if (diversified.length >= 12) break;
  }

  const notes: MessageKey[] = [];
  if (gpus.length === 0) notes.push("fit.noGpuNote");
  if (diversified.some((r) => r.verdict === "offload")) notes.push("fit.offloadNote");
  if (unified) notes.push("fit.unifiedHelp");
  const measuredCount = diversified.filter((r) => r.speed.mode === "measured").length;
  if (measuredCount > 0) notes.push("fit.measurementNote");

  const excludedTrimmed = excluded.slice(0, 10);

  return {
    id: `fit_${Date.now().toString(36)}`,
    generatedAt: new Date().toISOString(),
    input,
    preferences: prefs,
    recommendations: diversified,
    excluded: excludedTrimmed,
    methodologyVersion: METHODOLOGY_VERSION,
    notes,
    measurementCoverage: { measured: measuredCount, total: diversified.length },
  };
}

/** Encode/decode the fit input for shareable report links. */
export function encodeFit(input: HardwareInput, prefs: FitPreferences): string {
  const payload = JSON.stringify({ i: input, p: prefs });
  const bytes = new TextEncoder().encode(payload);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function decodeFit(
  value: string,
): { input: HardwareInput; preferences: FitPreferences } | null {
  try {
    const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
    const binary = atob(normalized);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = JSON.parse(new TextDecoder().decode(bytes));
    if (!json.i || !json.p) return null;
    return { input: json.i, preferences: json.p };
  } catch {
    return null;
  }
}

export const runtimeList = runtimes;
