# Integrations

AIWatch exposes the same registry and fit engine to three non-UI surfaces:
an MCP server for agents, a command-line tool, and RSS/Atom feeds. All three
are read-only and need no account, key or telemetry.

## MCP server

The Model Context Protocol server speaks JSON-RPC 2.0 over stdio and offers:

| Tool | Purpose |
| --- | --- |
| `list_models` | Search the registry by query, vendor, task, openness or license |
| `fit_hardware` | Rank models for a machine and return memory, speed, quality and verdict |
| `model_risk` | Explain security, license and weight-format findings for a model |
| `latest_alerts` | Read published models, stories, releases, security advisories and measurements |
| `list_measurements` | List reviewed community measurements by model or device |
| `fit_accuracy` | Report measured-vs-modelled error and runtime calibration factors |
| `measurement_coverage` | Coverage by configuration, highest-impact gaps and the accuracy summary (JSON or Markdown) |
| `data_status` | Report snapshot freshness, counts and per-source health |
| `list_devices` | List hardware preset and GPU/CPU ids for `fit_hardware` |

Start it directly with Node (not through `npm run`, which prints a banner to
stdout):

```bash
node scripts/mcp-server.mjs
```

The server resolves `data/published/` relative to the repository, so the
working directory does not matter. Diagnostics go to stderr only.

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "aiwatch": {
      "command": "node",
      "args": ["/absolute/path/to/aiwatch/scripts/mcp-server.mjs"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add aiwatch -- node /absolute/path/to/aiwatch/scripts/mcp-server.mjs
```

### Other clients

Any MCP client that supports stdio works. Point it at
`node /absolute/path/to/aiwatch/scripts/mcp-server.mjs`.

### Example calls

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"fit_hardware","arguments":{"device":"nv_4090","task":"coding","limit":5}}}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"model_risk","arguments":{"slug":"qwen-qwen3-32b"}}}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"latest_alerts","arguments":{"kind":"security","limit":10}}}
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"list_measurements","arguments":{"modelSlug":"qwen-qwen3-8b"}}}
{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"fit_accuracy","arguments":{"runtime":"vllm"}}}
{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"measurement_coverage","arguments":{"format":"markdown","limit":10}}}
```

The tools return text content containing JSON. `fit_hardware` accepts either a
preset/GPU id (`--list-devices`) or explicit fields such as `ramGb`, `vramGb`,
`unified`, `os`, `task`, `contextTokens` and `qualityVsSpeed`.

Each recommendation includes a `speed.mode` of `measured` or `modelled`, and a
`measurement` object with the source URL, device, context and sample count when
a reviewed report matched. The top-level `measurementCoverage` reports how many
recommendations used measurements. A modelled recommendation may include
`speed.calibrationFactor`, the runtime multiplier that was applied, and
`speed.rangeWidened`, which is `true` when the runtime has no calibration and
the band is deliberately wider; a measured recommendation never has either.

`fit_accuracy` returns the published accuracy report: the summary (mean absolute
error, bias, samples, configurations and confidence), the runtime factors, and
the per-configuration slices. `fit_hardware` also includes the compact
`accuracy` summary so an agent can state how trustworthy the estimates are
without a second call.

`measurement_coverage` adds the coverage view: how many recommended
configurations are measured, calibrated or have no data, the highest-impact
gaps with a run command, and the accuracy summary. Pass `format: "markdown"`
to get a report ready to paste into a pull request.

## CLI

The CLI reuses the real fit engine through esbuild, so its output matches the
web app.

```bash
npm run fit -- --device nv_4090 --task coding --limit 5
npm run fit -- --ram 64 --vram 24 --task reasoning --context 32768
npm run fit -- --list-devices
npm run fit -- --json --device p_rtx3060 > fit.json
npm run fit -- --device nv_4090 --task coding --accuracy
npm run fit -- --coverage            # coverage and biggest gaps
npm run fit -- --report markdown     # portable accuracy+coverage report
npm run fit -- --report json > report.json
```

Useful flags:

| Flag | Meaning |
| --- | --- |
| `--device <id>` | Hardware preset or GPU id |
| `--ram`, `--vram`, `--gpu-count` | Override memory |
| `--unified`, `--os`, `--storage` | Unified memory, OS, free disk |
| `--task`, `--context`, `--concurrency` | Workload |
| `--quality <0..1>` | Quality/speed preference |
| `--commercial` | Require a commercial-use license |
| `--max-download <gb>`, `--runtime <id>` | Download cap and runtime |
| `--limit <n>`, `--json` | Result size and machine-readable output |
| `--accuracy` | Print measured-vs-modelled error and runtime factors |
| `--coverage` | Print coverage counts and the highest-impact gaps |
| `--report <json\|markdown>` | Print only the accuracy+coverage report |

Example:

```text
AIWatch fit · fit-1.2
AMD Ryzen 5 5600 · 32 GB RAM · GeForce RTX 4090 ×1 · linux
Task coding · context 8192 · concurrency 1 · Q/S 0.6
Measurements: 2/12 recommendations · 9 reviewed reports
Accuracy: mean error 84.4% · bias 84.4% · 9 samples (A)

#  Model                     Verdict       Quality  tok/s         Basis     Memory
1  Qwen3-8B                  comfortable   71.3     100.5–135.9   measured  …
2  Qwen3-32B                 tight         76.4     35.1–47.5     measured  …
```

`Basis` is `measured` when a reviewed report matched the model, quantization,
runtime, device and operating system; `measured*` marks a community report that
has not been independently verified. `modelled~` means the runtime has no
calibration yet, so the range is widened on purpose. Everything else is `modelled` and may be
scaled by the published runtime factor. The sample accuracy line is illustrative
until real reports replace the seed entries.

> Estimates are ranges, not guarantees. The registry ships seed benchmarks;
> verify important values against the primary sources.

## Feeds

`npm run feeds` reads `data/published/alerts.json` and writes two static feeds:

| File | Format | URL |
| --- | --- | --- |
| `public/feeds/alerts.xml` | RSS 2.0 | `https://bashar-salman.github.io/aiwatch/feeds/alerts.xml` |
| `public/feeds/atom.xml` | Atom | `https://bashar-salman.github.io/aiwatch/feeds/atom.xml` |

Both are regenerated by `predev` and `prebuild`, so the deployed site is always
in sync with the committed snapshot. The feeds are git-ignored; the published
files are the source of truth.

Feeds include measurement entries (`kind: "measurement"`) when a reviewed
community report is published, alongside models, releases, stories and security
advisories.

## Security coverage

The scheduled data workflow queries GitHub Security Advisories for a broader
AI supply chain: inference runtimes, training libraries, tokenizers, model
formats, serving tools and agent frameworks. The full package list and the
AI-relevance filter live in
[`scripts/data/config.mjs`](../scripts/data/config.mjs). See
[DATA.md](DATA.md) for provenance and retention.

The risk tool adds local metadata checks: pickle weight formats, closed
weights, non-commercial licenses, deprecated or preview releases, unsafe
variants and unverified benchmarks. See
[METHODOLOGY.md](METHODOLOGY.md#security-and-risk).
