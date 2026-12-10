# Methodology

AIWatch is an estimator, not a benchmark. It turns the data it ships into a
defensible answer about whether a model fits a machine, how fast it may run, and
what to verify before downloading it. Every number is labelled with its origin
and confidence so a reader can decide what to trust.

> The registry currently ships **seed data**. Benchmark scores for the curated
> models are an "AIWatch seed index" for demonstration, not measured results.
> Check the primary sources linked on each page before buying or deploying.

## Hardware fit

The engine lives in [`src/lib/fit.ts`](../src/lib/fit.ts) and is deterministic:
the same input always produces the same ranked result.

### Memory

```text
weights       = params_total_B × bits_per_weight / 8 × 1.05
kv_cache      = bytes_per_token(model, artifact, batch) × context_tokens
workspace     = f(context, batch, runtime)
overhead      = runtime-specific reserve
fragmentation = (weights + kv_cache) × 0.12
total         = weights + kv_cache + workspace + overhead + fragmentation

usable_vram   = total_vram × usable_ratio
usable_ram    = total_ram  × usable_ratio
```

The KV term uses the model's real layout: grouped-query attention
(`layers × kv_heads × head_dim`) or multi-head latent attention
(`mla_kv_bytes_per_layer`), multiplied by the batch size. The usable ratio
varies by device type so system memory and display buffers are not counted as
free.

### Verdicts

| Verdict | Condition |
| --- | --- |
| **Comfortable** | Total memory fits in usable VRAM with headroom |
| **Tight** | Fits, but headroom is small |
| **Offload** | Some layers spill to system RAM or unified memory |
| **No fit** | Exceeds usable memory even after offload |

### Speed

```text
bytes_per_token = params_active_B × bits_per_weight / 8
                + kv_bytes_per_token × min(context, 32768) × 0.5

decode_tps ≈ effective_bandwidth × efficiency / bytes_per_token

ttft_ms ≈ prefill_tokens_per_second⁻¹ × 1000 + 180 + batch × 40
```

- GPU bandwidth uses the sum of card bandwidth with a multi-GPU penalty;
  offloaded layers blend GPU and CPU bandwidth.
- Unified memory uses the higher of GPU and 40 GB/s, with runtime-specific
  efficiency.
- A CPU-only path uses a fixed 60 GB/s baseline.
- The reported range is `0.72×`, `1.0×` and `1.32×` the mid estimate.

### Quality and ranking

Quality starts from the task benchmark, is adjusted by the quantization delta
and a small context-pressure factor, then blended with speed, memory headroom,
context capacity and license suitability:

```text
utility = wq·quality + ws·speed + wm·headroom + wc·context + wl·license
```

The weights shift with the quality/speed slider. Results are diversified by
model family so the top of the list is not five variants of one model. Every
excluded model is shown with a reason (license, context, modality, download cap
or memory).

### Confidence

| Label | Meaning |
| --- | --- |
| **A** | Measured on the same hardware class and runtime |
| **B** | Calibrated from a catalogued device or a known runtime |
| **C** | Modelled from memory and bandwidth only |

The seed engine emits **B** for catalogued hardware and **C** when a GPU is not
in the catalog. **A** is reserved for community measurements and is not yet
produced.

## Security and risk

The risk card on every model is derived only from shipped metadata. It is an
explainable checklist, not a vulnerability scan. The rules live in
[`src/lib/modelRisk.ts`](../src/lib/modelRisk.ts).

| Finding | Level | Trigger |
| --- | --- | --- |
| Unsafe variant | High | Tags suggest reduced safety tuning (`uncensored`, `abliterated`, …) |
| Deprecated model | High | `status = deprecated` |
| Pickle weight format | High | An artifact uses `.bin`, `.pt`, `.pth` or `pickle` |
| Closed weights | Medium | `openness = proprietary` |
| Non-commercial license | Medium | `commercialUse = false` |
| Preview release | Medium | `status = preview` |
| Unverified benchmarks | Low | Scores are seed or demo values |
| No canonical repository | Low | Open-weight model with no linked first-party repo |

The overall level is the worst finding. The card also states whether the weight
files use auditable formats (safetensors/GGUF) and repeats the safe-download
advice.

## Data provenance

Every published record carries `sourceUrl`, `fetchedAt`, `verifiedAt` and a
confidence level:

- **A** — first-party API or official release metadata.
- **B** — community or aggregator, such as Hacker News.
- **C** — curated, derived or the bundled offline seed.

See [DATA.md](DATA.md) for schemas, retention and the failure policy.

## Limitations

- Seed benchmark scores are illustrative until replaced by sourced measurements.
- CPU and unified-memory throughput are modelled, not measured.
- The fit engine does not scan the machine; all hardware input is manual.
- Risk findings are metadata heuristics, not a substitute for scanning files.

Corrections with a primary source are welcome — see
[CONTRIBUTING.md](../CONTRIBUTING.md).
