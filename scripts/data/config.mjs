/*
 * Shared configuration for the static data pipeline. Everything here is
 * intentionally plain data so the fetchers, normalizers, tests and the
 * scheduled workflow agree on one source of truth.
 */

export const SCHEMA_VERSION = 1;
export const GENERATOR = "aiwatch-data/1.0.0";
export const FETCH_TIMEOUT_MS = 20_000;
export const STALE_AFTER_HOURS = 24;

export const RETENTION_DAYS = {
  models: 30,
  stories: 30,
  releases: 30,
  security: 90,
  measurements: 365,
};

export const MAX_ITEMS = {
  models: 40,
  stories: 40,
  releases: 24,
  security: 30,
  alerts: 200,
  measurements: 300,
};

export const HF_URL =
  "https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=60&filter=text-generation";

export const HN_QUERY = "AI OR LLM OR OpenAI OR Anthropic OR model";
export const HN_URL = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
  HN_QUERY,
)}&tags=story&hitsPerPage=40`;

export const RELEASE_REPOS = [
  // llama.cpp marks its frequent b#### builds as prereleases, so include them.
  { repo: "ggml-org/llama.cpp", label: "llama.cpp", includePrerelease: true },
  { repo: "vllm-project/vllm", label: "vLLM" },
  { repo: "ollama/ollama", label: "Ollama" },
  { repo: "huggingface/transformers", label: "Transformers" },
  { repo: "NVIDIA/garak", label: "Garak" },
  { repo: "promptfoo/promptfoo", label: "promptfoo" },
];

// Targeted global advisory queries keep the security feed relevant to the AI
// ecosystem instead of dumping every CVE in the database.
export const SECURITY_PACKAGES = [
  { package: "transformers", ecosystem: "pip" },
  { package: "torch", ecosystem: "pip" },
  { package: "tensorflow", ecosystem: "pip" },
  { package: "ollama", ecosystem: "pip" },
  { package: "langchain", ecosystem: "pip" },
  { package: "langchain-core", ecosystem: "pip" },
  { package: "gradio", ecosystem: "pip" },
  { package: "vllm", ecosystem: "pip" },
  { package: "llama-index", ecosystem: "pip" },
  { package: "llama-cpp-python", ecosystem: "pip" },
  { package: "huggingface-hub", ecosystem: "pip" },
  { package: "safetensors", ecosystem: "pip" },
  { package: "tokenizers", ecosystem: "pip" },
  { package: "accelerate", ecosystem: "pip" },
  { package: "diffusers", ecosystem: "pip" },
  { package: "sentence-transformers", ecosystem: "pip" },
  { package: "peft", ecosystem: "pip" },
  { package: "onnxruntime", ecosystem: "pip" },
  { package: "xformers", ecosystem: "pip" },
  { package: "mlflow", ecosystem: "pip" },
  { package: "bentoml", ecosystem: "pip" },
];

export const AI_ADVISORY_PATTERN =
  /\b(llm|gpt|llama|llama[-\s]?cpp|transformers?|hugging\s?face|huggingface[-\s]?hub|pytorch|torch|tensorflow|keras|jax|ollama|vllm|langchain|openai|anthropic|mistral|groq|cohere|gradio|diffusers|sentence[-\s]?transformers|peft|onnx|onnxruntime|safetensors|tokenizers|accelerate|xformers|mlflow|bentoml|inference|cuda|nvidia|triton)\b/i;

export const GENERAL_ADVISORY_URL =
  "https://api.github.com/advisories?per_page=100&sort=published&direction=desc";

export const SOURCE_META = {
  huggingface: {
    name: "Hugging Face",
    url: "https://huggingface.co/models",
    confidence: "A",
  },
  "hacker-news": {
    name: "Hacker News",
    url: "https://news.ycombinator.com/",
    confidence: "B",
  },
  "github-advisories": {
    name: "GitHub Advisories",
    url: "https://github.com/advisories",
    confidence: "A",
  },
  "github-discovery": {
    name: "GitHub discovery",
    url: "https://github.com/explore",
    confidence: "B",
  },
};

export const USER_AGENT = "AIWatch-Data/1.0 (+https://github.com/bashar-salman/aiwatch)";
