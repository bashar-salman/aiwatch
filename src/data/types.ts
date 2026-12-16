export type Locale = "en" | "ar";

export interface LocalizedText {
  en: string;
  ar: string;
}

export type Task = "chat" | "coding" | "rag" | "agents" | "reasoning" | "multilingual" | "vision";

export type ModelType = "language" | "multimodal" | "embedding";
export type Openness = "open_weights" | "proprietary";
export type ArtifactFormat = "gguf" | "safetensors" | "mlx" | "awq" | "gptq" | "fp8";

export type ModelCategory =
  | "general"
  | "coding"
  | "cybersecurity"
  | "reasoning"
  | "agents"
  | "rag"
  | "multilingual"
  | "vision"
  | "math";

export interface Artifact {
  quant: string;
  bpw: number;
  format: ArtifactFormat;
  runtimes: string[];
  qualityDeltaPct: number;
  sizeGb: number;
  original: boolean;
}

export interface Model {
  id: string;
  slug: string;
  name: string;
  vendor: string;
  family: string;
  type: ModelType;
  openness: Openness;
  license: string;
  commercialUse: boolean;
  releaseDate: string;
  status: "ga" | "preview" | "deprecated";
  paramsTotalB: number;
  paramsActiveB: number;
  architecture: "dense" | "moe";
  layers: number;
  kvHeads: number;
  headDim: number;
  kvFormula: "gqa" | "mla";
  mlaKvBytesPerLayer?: number;
  contextWindow: number;
  maxOutput: number;
  description: LocalizedText;
  tags: string[];
  benchmarks: Partial<Record<Task | "knowledge", number>>;
  benchmarkSource?: string;
  price?: { input: number; output: number };
  hfRepo?: string;
  ollamaTag?: string;
  mlxRepo?: string;
  vllmRepo?: string;
  sources: { name: string; url: string }[];
  highlight?: boolean;
}

export type AgentCategory =
  "coding" | "research" | "browser" | "computer" | "multi-agent" | "security";

export type AgentDeployment = "local" | "cloud" | "hybrid";

export type AgentCapability =
  "planning" | "memory" | "tools" | "browser" | "computer" | "multi-agent";

export interface AgentEntry {
  id: string;
  name: string;
  vendor: string;
  category: AgentCategory;
  deployment: AgentDeployment;
  openSource: boolean;
  license: string;
  url: string;
  capabilities: AgentCapability[];
  description: LocalizedText;
  highlight?: boolean;
}

export type ToolCategory =
  "local-ai" | "rag" | "frontend" | "infrastructure" | "mlops" | "security";

export interface ToolEntry {
  id: string;
  name: string;
  vendor: string;
  category: ToolCategory;
  openSource: boolean;
  license: string;
  url: string;
  description: LocalizedText;
  tags: string[];
  highlight?: boolean;
}

export type ProjectCategory =
  "agents" | "inference" | "low-vram" | "rag" | "mcp" | "security" | "mlops";

export interface ProjectEntry {
  id: string;
  name: string;
  repo: string;
  vendor: string;
  category: ProjectCategory;
  openSource: boolean;
  license: string;
  url: string;
  description: LocalizedText;
  highlight?: boolean;
}

export interface Device {
  id: string;
  vendor: "NVIDIA" | "AMD" | "Apple" | "Intel" | "CPU";
  name: string;
  kind: "gpu" | "igpu" | "unified" | "cpu";
  vramGb: number;
  ramGb?: number;
  bandwidthGbs: number;
  fp16Tflops?: number;
  os: Array<"linux" | "windows" | "macos">;
  unified: boolean;
  year?: number;
  notes?: LocalizedText;
}

export interface Runtime {
  id: string;
  name: string;
  platforms: Array<"linux" | "windows" | "macos" | "android">;
  formats: ArtifactFormat[];
  gpuEfficiency: number;
  cpuEfficiency: number;
  note: LocalizedText;
}

export interface HardwarePreset {
  id: string;
  label: LocalizedText;
  deviceType: "desktop" | "laptop" | "server" | "sbc" | "phone";
  cpu: string;
  ramGb: number;
  gpus: Array<{ deviceId: string; count: number }>;
  unified: boolean;
  os: "linux" | "windows" | "macos";
}

export type SourceCategory = "hubs" | "code" | "benchmarks" | "news" | "hardware" | "security";

export type SecurityKind = "tool" | "platform" | "model" | "framework" | "benchmark";

export type SecurityFocus =
  | "red-teaming"
  | "guardrails"
  | "model-scanning"
  | "supply-chain"
  | "governance"
  | "benchmarks"
  | "security-models";

export interface SecurityEntry {
  id: string;
  name: string;
  vendor: string;
  kind: SecurityKind;
  focus: SecurityFocus[];
  url: string;
  description: LocalizedText;
  license: string;
  openSource: boolean;
  /** Month of the latest tracked release or material update, YYYY-MM. */
  updated: string;
  tags: string[];
  highlight?: boolean;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  description: LocalizedText;
  repo?: boolean;
  builtin?: boolean;
}

export type ChangeType = "release" | "price" | "benchmark" | "deprecation" | "project";

export interface ChangeEvent {
  id: string;
  date: string;
  type: ChangeType;
  title: LocalizedText;
  detail: LocalizedText;
  magnitude: "minor" | "notable" | "breaking";
  entitySlug?: string;
  sourceName?: string;
  sourceUrl?: string;
}

export interface HardwareInput {
  deviceType: "desktop" | "laptop" | "server" | "sbc" | "phone";
  cpu: string;
  cores: number;
  ramGb: number;
  gpus: Array<{
    id: string;
    name: string;
    vramGb: number;
    count: number;
    bandwidthGbs: number;
    unified: boolean;
  }>;
  unifiedMemory: boolean;
  os: "linux" | "windows" | "macos" | "android";
  storageFreeGb: number;
}

export interface FitPreferences {
  task: Task;
  contextTokens: number;
  concurrency: number;
  qualityVsSpeed: number;
  commercialUse: boolean;
  languages: string[];
  maxDownloadGb: number;
  runtime: string;
}

/**
 * A reviewed community measurement. Sent through the GitHub issue form, then
 * committed to data/measurements/submissions.json — no account or telemetry.
 */
export interface HardwareMeasurement {
  id: string;
  modelSlug: string;
  deviceId?: string;
  gpu: string;
  os: "linux" | "windows" | "macos" | "android";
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
  verified: boolean;
  confidence: "A" | "B";
  notes?: string;
}
