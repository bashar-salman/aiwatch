import type { ChangeEvent } from "./types";

/*
 * Sample change feed shipped with the app. It demonstrates the timeline/diff
 * model; production AIWatch replaces it with sourced ingestion. Dates and
 * events are illustrative.
 */
export const changeEvents: ChangeEvent[] = [
  {
    id: "ev_001",
    date: "2026-12-06",
    type: "release",
    title: {
      en: "Qwen3-32B picks up a new tool-use template",
      ar: "Qwen3-32B يحصل على قالب جديد لاستخدام الأدوات",
    },
    detail: {
      en: "Chat template and function-calling schema updated. Re-pull the tag to pick it up.",
      ar: "تم تحديث قالب المحادثة ومخطط استدعاء الدوال. أعد سحب الوسم للحصول عليه.",
    },
    magnitude: "notable",
    entitySlug: "qwen-qwen3-32b",
    sourceName: "Ollama library",
    sourceUrl: "https://ollama.com/library/qwen3",
  },
  {
    id: "ev_002",
    date: "2026-12-05",
    type: "price",
    title: {
      en: "Hosted reasoning prices continue to fall",
      ar: "أسعار الاستدلال المستضاف تواصل الانخفاض",
    },
    detail: {
      en: "Several providers cut output-token prices this week. Re-check your production cost model.",
      ar: "خفض عدة مزودون أسعار رموز الإخراج هذا الأسبوع. أعد التحقق من نموذج تكلفة الإنتاج.",
    },
    magnitude: "notable",
    sourceName: "OpenRouter",
    sourceUrl: "https://openrouter.ai/models",
  },
  {
    id: "ev_003",
    date: "2026-12-04",
    type: "benchmark",
    title: { en: "New coding-agent results published", ar: "نشر نتائج جديدة لوكلاء البرمجة" },
    detail: {
      en: "Fresh SWE-bench Verified runs land for 12 open models. Provenance: independent harness.",
      ar: "نتائج جديدة على SWE-bench Verified لـ12 نموذجاً مفتوحاً. المصدر: أداة تقييم مستقلة.",
    },
    magnitude: "notable",
    sourceName: "SWE-bench",
    sourceUrl: "https://www.swebench.com/",
  },
  {
    id: "ev_004",
    date: "2026-12-03",
    type: "project",
    title: {
      en: "llama.cpp adds faster quantized KV cache path",
      ar: "llama.cpp يضيف مساراً أسرع لذاكرة KV المكمّمة",
    },
    detail: {
      en: "Long-context throughput improves on CUDA and Metal in the latest release.",
      ar: "تحسّنت إنتاجية السياق الطويل على CUDA وMetal في الإصدار الأخير.",
    },
    magnitude: "notable",
    entitySlug: "qwen-qwen3-8b",
    sourceName: "GitHub",
    sourceUrl: "https://github.com/ggml-org/llama.cpp/releases",
  },
  {
    id: "ev_005",
    date: "2026-12-02",
    type: "release",
    title: { en: "Gemma 3 12B quantization refresh", ar: "تحديث تكميم Gemma 3 12B" },
    detail: {
      en: "New Q4_K_M and Q5_K_M files published with corrected tokenizer metadata.",
      ar: "نُشرت ملفات Q4_K_M وQ5_K_M جديدة مع بيانات وصفية مصححة للمُرمِّز.",
    },
    magnitude: "minor",
    entitySlug: "google-gemma-3-12b",
    sourceName: "Hugging Face",
    sourceUrl: "https://huggingface.co/google/gemma-3-12b-it",
  },
  {
    id: "ev_006",
    date: "2026-12-01",
    type: "deprecation",
    title: {
      en: "Legacy 32k endpoint scheduled for retirement",
      ar: "نقطة نهاية قديمة بسياق 32k ستُوقف",
    },
    detail: {
      en: "Migration window is 90 days. Move to the 128k deployment or pin the old version.",
      ar: "نافذة الترحيل 90 يوماً. انتقل إلى نشر 128k أو ثبّت الإصدار القديم.",
    },
    magnitude: "breaking",
    sourceName: "Vendor changelog",
    sourceUrl: "https://openrouter.ai/models",
  },
  {
    id: "ev_007",
    date: "2026-11-29",
    type: "benchmark",
    title: { en: "ArabicMMLU expanded with new domains", ar: "توسيع ArabicMMLU بمجالات جديدة" },
    detail: {
      en: "The Arabic benchmark adds law and medicine subsets. Multilingual indices will be re-weighted.",
      ar: "أضاف المعيار العربي مجموعات فرعية للقانون والطب. ستُعاد موازنة المؤشرات متعددة اللغات.",
    },
    magnitude: "notable",
    sourceName: "ArabicMMLU",
    sourceUrl: "https://huggingface.co/datasets/CommunityOne/ArabicMMLU",
  },
  {
    id: "ev_008",
    date: "2026-11-27",
    type: "release",
    title: {
      en: "Qwen3-30B-A3B gains MLX 4-bit builds",
      ar: "Qwen3-30B-A3B يحصل على إصدارات MLX 4-bit",
    },
    detail: {
      en: "Apple Silicon users can now run the MoE model with a smaller memory footprint.",
      ar: "يمكن لمستخدمي Apple Silicon الآن تشغيل نموذج MoE ببصمة ذاكرة أصغر.",
    },
    magnitude: "minor",
    entitySlug: "qwen-qwen3-30b-a3b",
    sourceName: "Hugging Face",
    sourceUrl: "https://huggingface.co/mlx-community",
  },
  {
    id: "ev_009",
    date: "2026-11-25",
    type: "price",
    title: { en: "Batch API discount widened", ar: "توسيع خصم واجهة الدفعات" },
    detail: {
      en: "Batch input pricing now applies to async evaluations as well as bulk jobs.",
      ar: "أصبح سعر إدخال الدفعات يشمل التقييمات غير المتزامنة إضافة إلى المهام الكبيرة.",
    },
    magnitude: "minor",
    sourceName: "Vendor pricing page",
    sourceUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "ev_010",
    date: "2026-11-22",
    type: "project",
    title: {
      en: "vLLM ships speculative decoding improvements",
      ar: "vLLM يطلق تحسينات فك التشفير التخميني",
    },
    detail: {
      en: "Measured latency drops on multi-GPU serving for 8B–32B models.",
      ar: "انخفاض مقاس في زمن الاستجابة عند خدمة 8B–32B على عدة بطاقات.",
    },
    magnitude: "notable",
    sourceName: "GitHub",
    sourceUrl: "https://github.com/vllm-project/vllm/releases",
  },
  {
    id: "ev_011",
    date: "2026-11-20",
    type: "release",
    title: { en: "DeepSeek-R1 distill refresh", ar: "تحديث نماذج DeepSeek-R1 المقطَّرة" },
    detail: {
      en: "Updated GGUF files with lower perplexity at Q4_K_M. Re-download if you use the old build.",
      ar: "ملفات GGUF محدثة بحيرة أقل عند Q4_K_M. أعد التنزيل إن كنت تستخدم الإصدار القديم.",
    },
    magnitude: "minor",
    entitySlug: "deepseek-r1-distill-qwen-14b",
    sourceName: "Hugging Face",
    sourceUrl: "https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-14B",
  },
  {
    id: "ev_012",
    date: "2026-11-18",
    type: "benchmark",
    title: {
      en: "Long-context evaluation switches to effective context",
      ar: "تقييم السياق الطويل يتحول إلى السياق الفعّال",
    },
    detail: {
      en: "RULER results now report effective context at 90% accuracy, not the advertised window.",
      ar: "تعرض نتائج RULER الآن السياق الفعّال عند دقة 90%، لا النافذة المعلنة.",
    },
    magnitude: "breaking",
    sourceName: "RULER",
    sourceUrl: "https://github.com/NVIDIA/RULER",
  },
];
