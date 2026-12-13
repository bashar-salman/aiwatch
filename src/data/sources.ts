import type { Source } from "./types";

/*
 * Curated signal sources. Every entry is a link the user can open; the app
 * also ships a live Hacker News panel so the feed is never empty.
 */
export const sources: Source[] = [
  // Model hubs
  {
    id: "huggingface",
    name: "Hugging Face",
    url: "https://huggingface.co/models",
    category: "hubs",
    builtin: true,
    description: {
      en: "The canonical open-model hub: weights, cards, datasets and Spaces.",
      ar: "المركز الأساسي للنماذج المفتوحة: الأوزان والبطاقات ومجموعات البيانات وSpaces.",
    },
  },
  {
    id: "github_explore",
    name: "GitHub Explore",
    url: "https://github.com/explore",
    category: "code",
    builtin: true,
    description: {
      en: "GitHub's curated discovery feed: new and rising repositories across AI, tooling and systems.",
      ar: "خلاصة الاكتشاف المنسّقة من GitHub: مستودعات جديدة وصاعدة في الذكاء الاصطناعي والأدوات والأنظمة.",
    },
  },
  {
    id: "github_topics",
    name: "GitHub Topics",
    url: "https://github.com/topics",
    category: "code",
    builtin: true,
    description: {
      en: "Topic hubs such as local-llm, quantization and ai-agents, used by the discovery feed.",
      ar: "مراكز المواضيع مثل local-llm والتكميم والوكلاء، وهي مصدر خلاصة الاكتشاف.",
    },
  },
  {
    id: "goodfirstissue",
    name: "Good First Issue",
    url: "https://goodfirstissue.dev/",
    category: "code",
    builtin: true,
    description: {
      en: "Curated beginner-friendly issues; AIWatch mirrors the same signal through GitHub's good-first-issue label.",
      ar: "قضايا مناسبة للمبتدئين؛ يعكس AIWatch الإشارة نفسها عبر وسم good first issue في GitHub.",
    },
  },
  {
    id: "hf_papers",
    name: "Hugging Face Papers",
    url: "https://huggingface.co/papers",
    category: "news",
    builtin: true,
    description: {
      en: "Daily ranked AI papers with community discussion.",
      ar: "أوراق بحثية يومية مرتّبة مع نقاش المجتمع.",
    },
  },
  {
    id: "ollama_library",
    name: "Ollama Library",
    url: "https://ollama.com/library",
    category: "hubs",
    builtin: true,
    description: {
      en: "Ready-to-run GGUF tags with sizes and quantizations.",
      ar: "وسوم GGUF جاهزة للتشغيل مع الأحجام والتكميمات.",
    },
  },
  {
    id: "lmstudio",
    name: "LM Studio Models",
    url: "https://lmstudio.ai/models",
    category: "hubs",
    builtin: true,
    description: {
      en: "Curated GGUF and MLX models for desktop runtimes.",
      ar: "نماذج GGUF وMLX منتقاة لبيئات التشغيل المكتبية.",
    },
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    url: "https://openrouter.ai/models",
    category: "hubs",
    builtin: true,
    description: {
      en: "Cross-provider model catalogue with live pricing and context.",
      ar: "كتالوج نماذج عبر مزودين متعددين مع أسعار وسياق مباشر.",
    },
  },
  {
    id: "modelscope",
    name: "ModelScope",
    url: "https://modelscope.cn/models",
    category: "hubs",
    builtin: true,
    description: {
      en: "Alibaba's model hub, strong for Qwen and Chinese ecosystem releases.",
      ar: "مركز نماذج علي بابا، قوي لإصدارات Qwen والنظام الصيني.",
    },
  },
  // Code / OSS
  {
    id: "github_trending",
    name: "GitHub Trending",
    url: "https://github.com/trending",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "Daily rising repositories across all languages.",
      ar: "مستودعات صاعدة يومياً بجميع اللغات.",
    },
  },
  {
    id: "github_ai",
    name: "GitHub · AI topic",
    url: "https://github.com/topics/artificial-intelligence",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "Repositories tagged artificial-intelligence, sorted by activity.",
      ar: "مستودعات موسومة بالذكاء الاصطناعي، مرتبة حسب النشاط.",
    },
  },
  {
    id: "llamacpp",
    name: "llama.cpp",
    url: "https://github.com/ggml-org/llama.cpp",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "The reference GGUF inference engine and quantization tooling.",
      ar: "محرك الاستدلال GGUF المرجعي وأدوات التكميم.",
    },
  },
  {
    id: "vllm",
    name: "vLLM",
    url: "https://github.com/vllm-project/vllm",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "High-throughput serving engine for GPUs.",
      ar: "محرك خدمة عالي الإنتاجية لوحدات الرسوميات.",
    },
  },
  {
    id: "mlx",
    name: "MLX",
    url: "https://github.com/ml-explore/mlx",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "Apple's array framework for local inference on Apple Silicon.",
      ar: "إطار Apple للاستدلال المحلي على شرائح Apple Silicon.",
    },
  },
  {
    id: "sglang",
    name: "SGLang",
    url: "https://github.com/sgl-project/sglang",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "Fast structured generation and serving runtime.",
      ar: "توليد منظم وسريع وبيئة خدمة.",
    },
  },
  {
    id: "awesome_llm",
    name: "Awesome-LLM",
    url: "https://github.com/Hannibal046/Awesome-LLM",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "A maintained index of large language models and related work.",
      ar: "فهرس مُحدَّث للنماذج اللغوية الكبيرة والأعمال ذات الصلة.",
    },
  },
  {
    id: "awesome_local",
    name: "Awesome Local AI",
    url: "https://github.com/janhq/awesome-local-ai",
    category: "code",
    builtin: true,
    repo: true,
    description: {
      en: "Local-first AI tools, runtimes and hardware guides.",
      ar: "أدوات وبيئات تشغيل وأدلة عتاد للذكاء الاصطناعي المحلي.",
    },
  },
  // Benchmarks
  {
    id: "artificial_analysis",
    name: "Artificial Analysis",
    url: "https://artificialanalysis.ai/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Independent quality, speed and price comparisons for hosted models.",
      ar: "مقارنات مستقلة للجودة والسرعة والسعر للنماذج المستضافة.",
    },
  },
  {
    id: "lmarena",
    name: "LMArena",
    url: "https://lmarena.ai/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Human-preference leaderboard built from blind pairwise votes.",
      ar: "لوحة تفضيل بشري مبنية على تصويتات عمياء ثنائية.",
    },
  },
  {
    id: "open_llm",
    name: "Open LLM Leaderboard",
    url: "https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Standardized open-model evaluation on Hugging Face.",
      ar: "تقييم موحّد للنماذج المفتوحة على Hugging Face.",
    },
  },
  {
    id: "swebench",
    name: "SWE-bench",
    url: "https://www.swebench.com/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Real GitHub issue resolution benchmark for coding agents.",
      ar: "معيار لحل مشكلات GitHub الحقيقية لوكلاء البرمجة.",
    },
  },
  {
    id: "livecodebench",
    name: "LiveCodeBench",
    url: "https://livecodebench.github.io/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Contamination-aware coding benchmark updated over time.",
      ar: "معيار برمجة يراعي التلوث ويُحدَّث بمرور الوقت.",
    },
  },
  {
    id: "aider",
    name: "Aider Polyglot",
    url: "https://aider.chat/docs/leaderboards/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Practical multi-language code-editing leaderboard.",
      ar: "لوحة عملية لتحرير الكود متعدد اللغات.",
    },
  },
  {
    id: "paperswithcode",
    name: "Papers with Code",
    url: "https://paperswithcode.com/",
    category: "benchmarks",
    builtin: true,
    description: {
      en: "Paper-linked benchmarks, datasets and leaderboards.",
      ar: "معايير ومجموعات بيانات ولوحات مرتبطة بالأوراق البحثية.",
    },
  },
  // News / research
  {
    id: "arxiv",
    name: "arXiv · cs.AI / cs.LG",
    url: "https://arxiv.org/list/cs.AI/recent",
    category: "news",
    builtin: true,
    description: {
      en: "Preprint firehose for AI and machine learning.",
      ar: "تدفق المسودات البحثية في الذكاء الاصطناعي وتعلم الآلة.",
    },
  },
  {
    id: "hn",
    name: "Hacker News",
    url: "https://news.ycombinator.com/",
    category: "news",
    builtin: true,
    description: {
      en: "Technical news and early signal from practitioners.",
      ar: "أخبار تقنية وإشارات مبكرة من الممارسين.",
    },
  },
  {
    id: "the_batch",
    name: "The Batch",
    url: "https://www.deeplearning.ai/the-batch/",
    category: "news",
    builtin: true,
    description: {
      en: "Weekly AI news and analysis from DeepLearning.AI.",
      ar: "أخبار وتحليلات أسبوعية من DeepLearning.AI.",
    },
  },
  {
    id: "import_ai",
    name: "Import AI",
    url: "https://importai.substack.com/",
    category: "news",
    builtin: true,
    description: {
      en: "Jack Clark's long-running AI policy and research newsletter.",
      ar: "نشرة Jack Clark الطويلة حول سياسات وأبحاث الذكاء الاصطناعي.",
    },
  },
  {
    id: "latent_space",
    name: "Latent Space",
    url: "https://www.latent.space/",
    category: "news",
    builtin: true,
    description: {
      en: "Engineering-focused interviews and deep dives on AI products.",
      ar: "مقابلات وتحليلات هندسية معمّقة لمنتجات الذكاء الاصطناعي.",
    },
  },
  {
    id: "simonw",
    name: "Simon Willison's Weblog",
    url: "https://simonwillison.net/",
    category: "news",
    builtin: true,
    description: {
      en: "Hands-on notes on local models, tooling and LLM practice.",
      ar: "ملاحظات تطبيقية عن النماذج المحلية والأدوات وممارسات LLM.",
    },
  },
  {
    id: "reddit_localllama",
    name: "r/LocalLLaMA",
    url: "https://www.reddit.com/r/LocalLLaMA/",
    category: "news",
    builtin: true,
    description: {
      en: "The largest local-inference community; real hardware reports.",
      ar: "أكبر مجتمع للاستدلال المحلي؛ تقارير عتاد واقعية.",
    },
  },
  {
    id: "reddit_ml",
    name: "r/MachineLearning",
    url: "https://www.reddit.com/r/MachineLearning/",
    category: "news",
    builtin: true,
    description: {
      en: "Research discussion and release announcements.",
      ar: "نقاشات بحثية وإعلانات إصدارات.",
    },
  },
  // Hardware
  {
    id: "techpowerup",
    name: "TechPowerUp GPU Database",
    url: "https://www.techpowerup.com/gpu-specs/",
    category: "hardware",
    builtin: true,
    description: {
      en: "Detailed GPU specifications: memory, bandwidth, TDP.",
      ar: "مواصفات مفصلة لوحدات الرسوميات: الذاكرة وعرض النطاق والطاقة.",
    },
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    url: "https://www.nvidia.com/",
    category: "hardware",
    builtin: true,
    description: {
      en: "Official GPU specifications and CUDA documentation.",
      ar: "المواصفات الرسمية لوحدات الرسوميات ووثائق CUDA.",
    },
  },
  {
    id: "amd",
    name: "AMD",
    url: "https://www.amd.com/en/products/graphics",
    category: "hardware",
    builtin: true,
    description: {
      en: "Radeon and Instinct specifications, ROCm support.",
      ar: "مواصفات Radeon وInstinct ودعم ROCm.",
    },
  },
  {
    id: "apple_silicon",
    name: "Apple Silicon",
    url: "https://www.apple.com/mac/",
    category: "hardware",
    builtin: true,
    description: {
      en: "Unified-memory configurations and official memory bandwidth.",
      ar: "تكوينات الذاكرة الموحدة وعرض النطاق الرسمي.",
    },
  },
  {
    id: "notebookcheck",
    name: "Notebookcheck",
    url: "https://www.notebookcheck.net/",
    category: "hardware",
    builtin: true,
    description: {
      en: "Laptop thermals, sustained clocks and real-world performance.",
      ar: "حرارة الحواسيب المحمولة والترددات المستدامة والأداء الواقعي.",
    },
  },
  // Security
  {
    id: "nvd",
    name: "NVD / CVE",
    url: "https://nvd.nist.gov/",
    category: "security",
    builtin: true,
    description: {
      en: "National vulnerability database used for security tracking.",
      ar: "قاعدة البيانات الوطنية للثغرات المستخدمة لتتبع الأمان.",
    },
  },
  {
    id: "mitre_atlas",
    name: "MITRE ATLAS",
    url: "https://atlas.mitre.org/",
    category: "security",
    builtin: true,
    description: {
      en: "Adversarial threat landscape for AI systems.",
      ar: "مشهد التهديدات العدائية لأنظمة الذكاء الاصطناعي.",
    },
  },
  {
    id: "owasp_llm",
    name: "OWASP LLM Top 10",
    url: "https://genai.owasp.org/llm-top-10/",
    category: "security",
    builtin: true,
    description: {
      en: "The reference list of LLM application risks.",
      ar: "القائمة المرجعية لمخاطر تطبيقات LLM.",
    },
  },
];

export const sourceCategories: { id: Source["category"]; label: { en: string; ar: string } }[] = [
  { id: "hubs", label: { en: "Model hubs", ar: "مراكز النماذج" } },
  { id: "code", label: { en: "Code & OSS", ar: "الكود والمفتوح المصدر" } },
  { id: "benchmarks", label: { en: "Benchmarks", ar: "المعايير" } },
  { id: "news", label: { en: "News & research", ar: "الأخبار والأبحاث" } },
  { id: "hardware", label: { en: "Hardware", ar: "العتاد" } },
  { id: "security", label: { en: "Security", ar: "الأمان" } },
];
