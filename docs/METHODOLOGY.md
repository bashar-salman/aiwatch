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

decode_tps ≈ effective_bandwidth × efficiency × calibration_factor / bytes_per_token

ttft_ms ≈ prefill_tokens_per_second⁻¹ × 1000 + 180 + batch × 40
```

`calibration_factor` is `1` until the accuracy loop has enough evidence for
the runtime; it only scales modelled estimates. See below.

- GPU bandwidth uses the sum of card bandwidth with a multi-GPU penalty;
  offloaded layers blend GPU and CPU bandwidth.
- Unified memory uses the higher of GPU and 40 GB/s, with runtime-specific
  efficiency.
- A CPU-only path uses a fixed 60 GB/s baseline.
- The reported range is `0.72×`, `1.0×` and `1.32×` the mid estimate.
- When the runtime has no calibration (fewer than two samples, or no
  calibration document at all), the band is widened by `1.35×` on each side
  (`0.53×`–`1.78×`). A guess without evidence is reported as a wider guess, not
  as a precise one. Measured speeds are never widened.

### Community measurements

A reviewed measurement replaces the modelled range when all of these match:

- the model slug;
- the quantization tag (`Q4_K_M`, `AWQ 4-bit`, …);
- the runtime (`llamacpp`, `vllm`, `ollama`, …);
- the device id or a normalized GPU name, plus the operating system;
- the context length within a factor of two of the requested context.

Several matching reports are aggregated with the median. A verified report
gets a tight ±8% band and confidence **A**; a community report that has not
been independently checked gets ±15% and confidence **B**. When no report
matches, the result keeps the modelled band and is labelled **Modelled** in the
UI, CLI and MCP output.

Measurements are volunteered through the GitHub benchmark issue form, reviewed
by a maintainer and committed to `data/measurements/submissions.json`. There is
no account, upload endpoint or telemetry. Verified status is set only after the
source has been checked, and the confidence field is derived from it.

### Accuracy and calibration

Every reviewed measurement is also compared with the uncalibrated estimate for
the same model, quantization, runtime, device and operating system:

```text
error_pct = (measured_tps / modelled_tps - 1) × 100
mean_error_pct = mean(|error_pct|)   # accuracy
bias_pct = mean(error_pct)           # signed direction
```

A slice aggregates identical configurations with the median. The published
accuracy report shows the mean absolute error, the bias, the number of samples,
the number of configurations and a confidence level:

| Confidence | Minimum samples |
| --- | --- |
| **A** | 8 |
| **B** | 3 |
| **C** | fewer than 3 |

Runtime factors use the median measured/modelled ratio across slices, clamped
to **0.75–1.25**. A factor is applied only when the runtime has at least two
samples; otherwise it stays at `1` and is reported as not applied. Factors are
computed once in the data pipeline, published in
`data/published/calibration.json`, and consumed by the web app, CLI and MCP
server.

The factor multiplies only a modelled range. A matched measurement is always
shown as measured and is never scaled. TTFT is a prefill estimate and is not
calibrated. Because factors are derived from the same public snapshot, two
surfaces cannot disagree about the accuracy of a runtime.

### Coverage

Accuracy says how close the model is where data exists. Coverage says where data
exists at all. For each configuration the engine recommends across the eight
built-in hardware presets, the report assigns exactly one status:

- **measured** — a reviewed measurement exists for the same model,
  quantization, runtime, device and operating system;
- **modelled** — no measurement for that exact configuration, but the runtime
  has a calibration factor, so the estimate is calibrated;
- **no data** — neither a measurement nor a calibration factor for that runtime.

`coverage_pct = measured_configurations / all_recommended_configurations`.
Gaps are ranked by impact, which is the number of presets the model runs on
(breadth) multiplied by two for highlighted models. That is the closest proxy
for "most used" available without telemetry. One row per model is shown, with
the exact run command from the engine.

The report also embeds the accuracy summary and runtime factors **verbatim**
from `calibration.json`, so the dashboard, CLI and MCP server cannot print a
different number for the same snapshot.

### Contributing a measurement

The coverage gap list links to an in-app form. It pre-fills the model,
quantization, runtime, device and OS, validates the reporter's numbers locally,
and produces two artifacts: a pre-filled GitHub issue and the same entry as
JSON. The app performs **no upload**; opening the issue or saving the file is
the reporter's action. A maintainer reviews the source, then runs
`npm run data:review -- --verify <id>` to mark it verified (confidence A) and
`npm run data:update` to publish it.

### Seed data caveat

The shipped measurements are illustrative seed values, not field reports. After
Phase 10 the seed has 25 configurations and the mean absolute error is **33.9%**
with a bias of +29.0% (it was 84.4% with nine configurations). Most of the
improvement comes from adding seed values that follow each runtime's observed
direction rather than from new field data: treat 33.9% as the accuracy of *this
seed set*, not as a real-world guarantee. Replacing the seed with reviewed
reports is the only way to lower it honestly.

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
| **A** | Verified measurement on matching hardware, quantization and runtime |
| **B** | Community measurement, or a modelled estimate on catalogued hardware |
| **C** | Modelled estimate for hardware that is not in the catalog |

Each recommendation also carries an explicit `measured` or `modelled` mode, so
a community measurement is never confused with a modelled estimate. The seed
dataset ships a few clearly labelled example measurements; replace them with
reviewed reports as they arrive.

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
- The example measurements shipped in the demo dataset are community-grade (B); confidence A appears only after a maintainer verifies a report.
- CPU and unified-memory throughput are modelled, not measured.
- The fit engine does not scan the machine; all hardware input is manual.
- A measurement only applies to the exact model, quantization, runtime, device and operating system, and within a factor of two of its context length.
- Calibration is a single runtime-level multiplier inside a 0.75–1.25 band; it cannot correct a wrong bandwidth catalog entry or a bad quantization assumption.
- Accuracy uses the sample seed measurements until real reports replace them, so the first report is a baseline, not a guarantee. Coverage is low by design: measured configurations are a small share of the recommendation space.
- Risk findings are metadata heuristics, not a substitute for scanning files.

Corrections with a primary source are welcome — see
[CONTRIBUTING.md](../CONTRIBUTING.md).
