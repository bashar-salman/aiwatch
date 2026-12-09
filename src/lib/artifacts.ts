import type { Artifact, Model } from "../data/types";

interface QuantSpec {
  quant: string;
  bpw: number;
  format: Artifact["format"];
  runtimes: string[];
  delta: number;
  original?: boolean;
}

const QUANTS: QuantSpec[] = [
  {
    quant: "BF16",
    bpw: 16,
    format: "safetensors",
    runtimes: ["vllm", "transformers"],
    delta: 0,
    original: true,
  },
  { quant: "FP8", bpw: 8, format: "fp8", runtimes: ["vllm"], delta: -0.3 },
  {
    quant: "Q8_0",
    bpw: 8.5,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -0.4,
  },
  {
    quant: "Q6_K",
    bpw: 6.56,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -0.9,
  },
  {
    quant: "Q5_K_M",
    bpw: 5.65,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -1.5,
  },
  {
    quant: "Q4_K_M",
    bpw: 4.85,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -2.2,
  },
  {
    quant: "Q3_K_M",
    bpw: 3.9,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -5,
  },
  {
    quant: "Q2_K",
    bpw: 2.6,
    format: "gguf",
    runtimes: ["ollama", "llamacpp", "lmstudio"],
    delta: -12,
  },
  { quant: "AWQ 4-bit", bpw: 4.25, format: "awq", runtimes: ["vllm"], delta: -2.0 },
  { quant: "GPTQ 4-bit", bpw: 4.25, format: "gptq", runtimes: ["vllm"], delta: -2.2 },
  { quant: "MLX 4-bit", bpw: 4.5, format: "mlx", runtimes: ["mlx"], delta: -2.0 },
];

/** Derive a plausible artifact catalogue from model size. Sizes are estimates. */
export function artifactsFor(model: Model): Artifact[] {
  const sizePenalty = model.paramsTotalB < 5 ? 1.35 : model.paramsTotalB < 10 ? 1.15 : 1;
  return QUANTS.map((q) => ({
    quant: q.quant,
    bpw: q.bpw,
    format: q.format,
    runtimes: q.runtimes,
    qualityDeltaPct: +(q.delta * sizePenalty).toFixed(2),
    sizeGb: +(((model.paramsTotalB * q.bpw) / 8) * 1.03).toFixed(2),
    original: !!q.original,
  }));
}

export function artifactSizeGb(paramsB: number, bpw: number): number {
  return +(((paramsB * bpw) / 8) * 1.03).toFixed(2);
}
