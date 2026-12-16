# AIWatch

[![CI](https://github.com/bashar-salman/aiwatch/actions/workflows/ci.yml/badge.svg)](https://github.com/bashar-salman/aiwatch/actions/workflows/ci.yml)
[![CodeQL](https://github.com/bashar-salman/aiwatch/actions/workflows/codeql.yml/badge.svg)](https://github.com/bashar-salman/aiwatch/actions/workflows/codeql.yml)
[![Data refresh](https://github.com/bashar-salman/aiwatch/actions/workflows/data.yml/badge.svg)](https://github.com/bashar-salman/aiwatch/actions/workflows/data.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/bashar-salman/aiwatch/badge)](https://securityscorecards.dev/viewer/?uri=github.com/bashar-salman/aiwatch)
[![Desktop](https://github.com/bashar-salman/aiwatch/actions/workflows/desktop.yml/badge.svg)](https://github.com/bashar-salman/aiwatch/actions/workflows/desktop.yml)
[![Pages](https://github.com/bashar-salman/aiwatch/actions/workflows/pages.yml/badge.svg)](https://github.com/bashar-salman/aiwatch/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/bashar-salman/aiwatch?display_name=tag&sort=semver)](https://github.com/bashar-salman/aiwatch/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-web%20%C2%B7%20windows%20%C2%B7%20linux%20%C2%B7%20android-2ea44f.svg)](#packaging)

**Know what changed. Know what fits.**

AIWatch is a bilingual (English / Arabic, full RTL) change-intelligence and local-AI hardware-fit application. It tracks AI models, prices, benchmarks, projects and tools — and turns them into a defensible answer for your exact machine, quantization and workload.

- **Web app** — static Vite build with an installable PWA shell. The service worker precaches the app and the published snapshot, so a cold offline start still shows data and an explicit offline badge.
- **Linux** — Debian/Ubuntu `.deb` package with an application-menu entry.
- **Android** — WebView `.apk` for Android 7.0+.
- **Docs** — English and Arabic PDF user guides included.
- **Privacy** — no account, no telemetry; hardware profiles stay in local storage.
- **Theme** — dark green by default; a saved light/system choice wins.

Founded and led by **Bashar Salman** · [bashar.a.salman@outlook.com](mailto:bashar.a.salman@outlook.com)

**[Open the live demo →](https://bashar-salman.github.io/aiwatch/)** · free, no account, no telemetry.

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Screens](#screens)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [Quality and testing](#quality-and-testing)
- [Quick start](#quick-start)
- [Build](#build)
- [Packaging](#packaging)
- [Releases](#releases)
- [Integrations](#integrations)
- [User guides](#user-guides)
- [How the fit engine works](#how-the-fit-engine-works)
- [Data and sources](#data-and-sources)
- [Project structure](#project-structure)
- [Offline and install](#offline-and-install)
- [Privacy](#privacy)
- [Contributing](#contributing)
- [License](#license)
- [العربية](#العربية)

## Features

### Change intelligence and model discovery
- Curated registry of 28 seed models (24 open-weight, 4 proprietary/hosted) with version, context, license, price and benchmark data.
- Tabbed discovery views: **Registry**, **Local releases**, **Quantized** and **AI security**, sharing one dataset.
- Category filter for General, Coding, Cybersecurity, Reasoning, Agents, RAG, Multilingual, Vision and Math, with live counts.
- Local releases view with Q4_K_M sizes, other quantization sizes, runtime tags, artifact counts and real Ollama / Hugging Face quick-start commands.
- Quantized view comparing GGUF, MLX, AWQ, GPTQ and FP8 artifacts by size and quality delta.
- AI security page with curated security models and tools, the security agents directory, a type/focus filter and a security-focused live news panel.
- Model detail pages with KV-cache formula, quantized artifacts, quality deltas, primary sources and copy-ready commands.
- Watchlist with a chronological change feed (releases, price moves, benchmark updates, deprecations, projects).
- Curated **Sources** map covering model hubs, code, benchmarks, news, hardware and security — plus custom sources stored locally.
- Live panels: latest AI stories from the Hacker News Algolia API and trending text-generation models from the Hugging Face API. No API key.
- Global **Sync** action that refreshes a live snapshot from Hugging Face, Hacker News and GitHub releases (llama.cpp, vLLM, Ollama, Transformers, Garak, promptfoo), with per-source status.
- **Alerts** tab that diffs each sync against the previous snapshot and flags new models, stories and tool releases, with unread counts, filters and read state.
- **GitHub discovery** in the Newsroom and alerts: new AI repositories from Explore and Topics, plus beginner-friendly issues from the good-first-issue label, fetched with GitHub's search API (Explore and Topics have no feed).
- **Low-VRAM techniques** category in Projects: Unsloth, PolyStrata and Strata, explaining dynamic quantisation, expert offload into system RAM and speculative decoding.
- **Local benchmarking** (`npm run bench`): measures any OpenAI-compatible local server, detects GPU/RAM and writes a measurement JSON plus a pre-filled issue; directories sort by curated order or name.
- **Update check** in Settings: reads the published `version.json`, reloads the PWA in place on the web, or links installed packages to the matching installer.
- **Command palette (Ctrl+K)** across models, agents, tools, projects, pages and quick actions with full keyboard navigation; `?` opens the shortcut sheet (`T` theme, `L` language, `S` sync).
- **Shareable filter URLs** on directories, Models, Newsroom and Alerts (`Copy link`), and a **comparison tray** that collects up to four models across pages.
- **Polish**: breadcrumbs on model pages, freshness dot with exact snapshot time, clear-filter empty states, RTL arrow flipping, tabular numerals and print styles for Compare.
- **Sidebar navigation** grouped into Explore, Signals and Workspace, with unread and watchlist counters, the snapshot age, a refresh button and the founder credit. Mobile keeps a grouped drawer.
- **Agents** directory: coding, browser, computer-use, multi-agent and security agents described by planning, memory, tooling and deployment.
- **Tools** directory: local runtimes, retrieval platforms, chat front-ends, serving infrastructure and MLOps.
- **Projects** observatory: the open-source repositories behind inference, agents, low-VRAM techniques, RAG, MCP and AI security, without invented star counts.
- **Newsroom** page that merges the published snapshot headlines with the live feed, with search and per-source filters.

### Hardware fit (manual input)
- Enter CPU, cores, RAM, GPU(s), VRAM, memory bandwidth, unified memory, OS and free storage by hand. Nothing is scanned.
- Choose workload: chat, coding, RAG, agents, reasoning, multilingual or vision; set target context, concurrency, quality/speed balance, commercial-use needs, language support, download cap and runtime.
- Ranked recommendations with a full memory breakdown (weights + KV cache + workspace + runtime overhead + fragmentation), usable-memory limits, tokens/sec range, TTFT, quality delta and confidence label.
- Clear verdicts: **Comfortable**, **Tight**, **Offload**, **No fit** — with explicit reasons for every excluded model.
- Save profiles locally, copy a share link, export JSON, or print the report.
- Hardware catalog with 58 reference devices and ready-made presets, plus CPU suggestions and a GPU list split into discrete cards and unified memory.

### Bilingual and accessible
- Complete English and Arabic dictionaries, switchable at runtime.
- Proper RTL layout using CSS logical properties.
- Bundled Latin and Arabic font subsets (Inter, Cairo, Noto Naskh Arabic — OFL).
- Light, dark and system themes; keyboard search (`Ctrl/Cmd + K`); skip link; reduced-motion support; print stylesheet.

### Integrations
- **MCP server** for agents and editors: model search, hardware fit, risk findings, alerts, community measurements and data health over stdio.
- **Measured fit** — reviewed community reports replace the modelled speed when model, quantization, runtime, device and OS match; every result is badged **Measured** or **Modelled**.
- **Accuracy loop** — measured-vs-modelled error is published with a confidence level, and runtime factors are auto-calibrated inside a safe 0.75–1.25 band. Measured values are never scaled.
- **Coverage dashboard** — every configuration the engine recommends is marked measured, calibrated or no-data, with the highest-impact gaps, a copyable run command and JSON/Markdown export.
- **Bulk import** — reviewed measurements merge atomically from one JSON file; one invalid entry rejects the whole batch.
- **In-app contribution** — fill a gap from the coverage list, validate locally, then open a pre-filled GitHub issue or download the JSON. Nothing is uploaded by the app.
- **Honest ranges** — a runtime without calibration gets a deliberately wider speed band instead of false precision.
- **CLI** for hardware-fit queries with text or JSON output.
- **RSS and Atom feeds** generated from the published alerts on every build.
- Broader AI supply-chain advisory coverage across runtimes, training libraries, tokenizers, model formats and agent frameworks.

## Screenshots

| Home | Model registry |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Models](docs/screenshots/models.png) |
| ![Agents](docs/screenshots/agents.png) | ![Tools](docs/screenshots/tools.png) |

| Projects | Newsroom |
| --- | --- |
| ![Projects](docs/screenshots/projects.png) | ![Newsroom](docs/screenshots/news.png) |

| Alerts |
| --- |
| ![Alerts](docs/screenshots/alerts.png) |

| Security directory | Hardware fit |
| --- | --- |
| ![AI security](docs/screenshots/security.png) | ![Hardware fit](docs/screenshots/fit.png) |

| Compare models | Measurement coverage |
| --- | --- |
| ![Compare](docs/screenshots/compare.png) | ![Coverage dashboard](docs/screenshots/coverage.png) |

| Arabic home | Arabic agents |
| --- | --- |
| ![Arabic home](docs/screenshots/home-ar.png) | ![Arabic agents](docs/screenshots/agents-ar.png) |

| Arabic hardware fit | Arabic coverage |
| --- | --- |
| ![Arabic fit](docs/screenshots/fit-ar.png) | ![Arabic coverage](docs/screenshots/sources-ar.png) |

Generate them again with `npm run build && npm run screenshots`.

## Screens

The application has eighteen routes:

| Route | Purpose |
| --- | --- |
| `/` | Home: hero, launchpad, change feed, live signals, featured models |
| `/models` | Filterable model registry with category filter |
| `/models/local` | Open-weight releases that run locally, with sizes and commands |
| `/models/quantized` | Quantized artifacts by format, size and quality delta |
| `/models/cyber` | AI security models, tools and agents |
| `/models/:slug` | Model detail and artifacts |
| `/agents` | Coding, browser, computer-use, multi-agent and security agents |
| `/tools` | Local runtimes, retrieval, front-ends, serving and MLOps |
| `/projects` | Open-source projects behind inference, low-VRAM techniques, agents, RAG, MCP and AI security |
| `/news` | Newsroom merging published headlines and the live snapshot |
| `/fit` | Manual hardware-fit workflow and report |
| `/hardware` | Device catalog and presets |
| `/compare` | Side-by-side comparison of 2–4 models |
| `/watchlist` | Followed models and change timeline |
| `/sources` | Curated sources, live panels, sync snapshot, custom sources |
| `/alerts` | New models, stories and tool releases since the last sync |
| `/about` | Founder, methodology, data notice, PDF guides |
| `/settings` | Language, theme, export/import/reset |

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Layers, data flow, state, security posture |
| [Data layer](docs/DATA.md) | Sources, schemas, provenance, retention, failure policy |
| [Methodology](docs/METHODOLOGY.md) | Memory, speed, ranking, confidence and risk rules |
| [Release notes 0.1.0](docs/releases/0.1.0.md) | What shipped, downloads, requirements and verification |
| [Releasing](docs/RELEASING.md) | Versioning, tag workflow, checksums and signing |
| [Desktop](docs/DESKTOP.md) | Tauri shell, SmartScreen and Windows installers |
| [GitHub setup](docs/GITHUB.md) | Topics, Pages, Discussions and social preview |
| [Roadmap](docs/ROADMAP.md) | Phases and success metrics |

## Roadmap

AIWatch is free and non-commercial: no accounts, no advertising, no telemetry. The full plan is in [docs/ROADMAP.md](docs/ROADMAP.md).

- **Phase 0 — foundation:** community files, templates, linting, formatting and Node pinning.
- **Phase 1 — quality:** unit, component, end-to-end and accessibility tests; CI; error boundary; route splitting; bundle budget.
- **Phase 2 — trusted data:** scheduled static data workflows, schemas, provenance and shared alerts.
- **Phase 3 — Windows:** Tauri 2 desktop shell with MSI and NSIS installers.
- **Phase 4 — product:** verified fit results, security intelligence, search and Arabic-first polish.
- **Phase 5 — launch:** GitHub Pages, releases, discussions and public roadmap.
- **Phase 6 — integrations:** MCP server, CLI and feeds.

## Quality and testing

```bash
npm run lint          # ESLint
npm run format:check  # Prettier
npm run typecheck     # TypeScript
npm test              # Vitest unit and component tests
npm run test:coverage # coverage for core logic (70%+ thresholds)
npm run data:test     # offline data pipeline tests
npm run data:validate # published JSON schemas and cross-checks
npm run data:import   # merge a reviewed measurement batch atomically
npm run data:review   # list reports awaiting verification
npm run desktop:test  # Tauri config, icons and version invariants
npm run e2e           # Playwright smoke and axe checks
npm run check:bundle  # first-paint bundle budget
npm run lighthouse    # Lighthouse budgets (perf, a11y, best practices, SEO)
npm run verify        # all of the above except e2e and Lighthouse
```

CI runs the same commands on every push and pull request, then builds the Debian package and Android APK. CodeQL and Dependabot run on GitHub.

## Quick start

Requirements: Node.js 22.19+ and npm 9+.

```bash
npm install
npm run dev          # http://127.0.0.1:5173
```

Production build:

```bash
npm run build        # tsc -b && vite build → dist/
npm run preview      # serve dist/ locally
```

The Vite `base` is `./`, so the same `dist/` works at a domain root, in a subdirectory, in the `.deb` package and inside the Android WebView.

## Build

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build the web app into `dist/` |
| `npm run docs` | Regenerate the English/Arabic PDF guides |
| `npm run desktop:build` | Build the Windows MSI and NSIS installers (requires Rust) |
| `npm run package:deb` | Build `release/aiwatch_1.1.0_amd64.deb` |
| `npm run package:apk` | Build `release/AIWatch-1.1.0.apk` (requires Android SDK) |
| `npm run data:update` | Fetch public sources, write and validate `data/published/` |
| `npm run bench -- --model <name> --model-slug <slug> --runtime ollama --quant Q4_K_M` | Benchmark a local OpenAI-compatible server and write `measurement.json` |
| `npm run data:validate` | Schema and cross-document checks for published data |
| `npm run data:test` | Offline normalizer, alert and validator tests |
| `npm run sync-data` | Copy published data into `public/data/` for the build |

### PDF prerequisites

`npm run docs` prefers **WeasyPrint** (`pip install weasyprint`); it falls back to LibreOffice. If WeasyPrint is installed in a virtualenv, point the script at it:

```bash
WEASYPRINT_PYTHON=.venv/bin/python npm run docs
```

For correct Arabic shaping, install the bundled OFL fonts (or any Arabic font):

```bash
mkdir -p ~/.local/share/fonts
cp public/fonts/*.woff2 ~/.local/share/fonts/   # optional; TTF also works
fc-cache -f
```

The generated PDFs are committed in `docs/` and copied to `public/docs/`, so a normal web build does not need a PDF toolchain.

### Android prerequisites

The APK build uses the standard SDK command-line tools without Gradle:

- JDK 17+ (`javac`, `keytool`)
- Android SDK with `platforms;android-34`, `build-tools;34.0.0` and `platform-tools`
- `ANDROID_HOME` or `ANDROID_SDK_ROOT` pointing at the SDK, or an SDK in `./android-sdk`

See [`packaging/android/README.md`](packaging/android/README.md) for details.

## Packaging

### Windows

The desktop app is a Tauri 2 shell around the same web build. CI produces an
MSI and an NSIS installer on `windows-latest`. Releases are wired to SignPath
Foundation signing; until `SIGNPATH_ENABLED` is set they are unsigned, so
Windows SmartScreen shows an "Unknown publisher" prompt and Windows 11 Smart App
Control may block the installer outright (prefer the MSI on such machines). Read
[`docs/DESKTOP.md`](docs/DESKTOP.md) before installing: it explains both
prompts, the PWA alternative, checksum verification and the signing plan.

```powershell
npm ci
npm run desktop:build
```

Outputs: `src-tauri/target/release/bundle/msi/*.msi` and
`src-tauri/target/release/bundle/nsis/*.exe`.

### Debian / Ubuntu

```bash
npm run package:deb
sudo apt install ./release/aiwatch_1.1.0_amd64.deb
aiwatch
```

The package installs the static app under `/usr/lib/aiwatch`, a small Python server, a launcher at `/usr/bin/aiwatch`, a desktop entry and icons. The launcher serves the app on `127.0.0.1:4173` and opens a standalone window through a Chromium-based browser (Brave, Chrome, Chromium or Edge), falling back to the default browser when none is installed. Closing the window stops the local server.

### Android

```bash
npm run package:apk
adb install -r release/AIWatch-1.1.0.apk
```

The app loads the same `dist/` build from `file:///android_asset/www/`. External links open in the system browser.

## Releases

Every tagged release is built by GitHub Actions and attached to
[GitHub Releases](https://github.com/bashar-salman/aiwatch/releases/latest).

| Asset | Platform |
| --- | --- |
| `AIWatch_<version>_x64_en-US.msi` | Windows 10/11 (MSI) |
| `AIWatch_<version>_x64-setup.exe` | Windows 10/11 (NSIS) |
| `aiwatch_<version>_amd64.deb` | Debian / Ubuntu |
| `AIWatch-<version>.apk` | Android 7.0+ |
| `AIWatch-User-Guide-EN.pdf` | English guide |
| `AIWatch-User-Guide-AR.pdf` | Arabic guide |
| `NOTICE` | Font and asset licenses |
| `aiwatch-<version>.cdx.json` | CycloneDX 1.5 SBOM |
| `SHA256SUMS` | Checksums for every asset |
| `SHA256SUMS.sig` | Ed25519 signature over the checksums |
| `aiwatch-release.pub.pem` | Public key for the signature |

Requirements: Windows 10/11 (x64), Debian/Ubuntu with `libwebkit2gtk` (the
`.deb` declares its dependencies), Android 7.0+, or any modern browser.

```bash
# Linux
sha256sum -c SHA256SUMS --ignore-missing
# macOS
shasum -a 256 -c SHA256SUMS
# Windows PowerShell
Get-FileHash .\AIWatch_0.1.0_x64_en-US.msi -Algorithm SHA256
```

Every release also includes an SBOM so the dependency tree can be audited
without installing anything.

Windows installers are compiled by CI on a Windows runner, so they appear on the
release page rather than in a Linux checkout. They are unsigned, so SmartScreen
shows an "Unknown publisher" prompt and Smart App Control may block them. See
[DESKTOP.md](docs/DESKTOP.md) for the PWA alternative, verification steps and
the signing plan; the release process and how to add a certificate are in
[RELEASING.md](docs/RELEASING.md).

## Integrations

AIWatch is not only a web UI. The same registry and fit engine are available to
agents, scripts and feed readers. Full setup is in
[docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

```bash
npm run fit -- --device nv_4090 --task coding --limit 5   # CLI
node scripts/mcp-server.mjs                               # MCP over stdio
npm run feeds                                             # RSS + Atom
```

| Surface | Tools / files |
| --- | --- |
| MCP | `list_models`, `fit_hardware`, `model_risk`, `latest_alerts`, `list_measurements`, `fit_accuracy`, `data_status`, `list_devices` |
| CLI | `--device`, `--ram`, `--vram`, `--task`, `--context`, `--commercial`, `--json` |
| Feeds | [`feeds/alerts.xml`](https://bashar-salman.github.io/aiwatch/feeds/alerts.xml) · [`feeds/atom.xml`](https://bashar-salman.github.io/aiwatch/feeds/atom.xml) |

MCP clients start the server directly with Node, so no npm banner reaches the
JSON-RPC stream:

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

## User guides

- [English guide (PDF)](public/docs/AIWatch-User-Guide-EN.pdf)
- [Arabic guide (PDF)](public/docs/AIWatch-User-Guide-AR.pdf)
- HTML sources: [`docs/user-guide-en.html`](docs/user-guide-en.html), [`docs/user-guide-ar.html`](docs/user-guide-ar.html)

## How the fit engine works

The engine is deterministic and explainable. It lives in [`src/lib/fit.ts`](src/lib/fit.ts).

```text
total_memory = weights
             + KV cache
             + workspace
             + runtime overhead
             + fragmentation

usable_vram = total_vram × usable_ratio
usable_ram  = total_ram  × usable_ratio

decode_tokens_per_sec ≈ effective_bandwidth / bytes_read_per_token
```

1. **Filter** candidates by license, runtime/platform, modality, target context, download cap and memory.
2. **Score memory** with artifact bits-per-weight, KV heads/layers/head dimension (or MLA), context length and concurrency.
3. **Estimate speed** from memory bandwidth (GPU, unified or CPU-only), runtime efficiency and an offload penalty.
4. **Adjust quality** for the task benchmark and the quantization delta.
5. **Rank** with a utility function that blends task quality and throughput according to your quality/speed preference, then diversify by model family.
6. **Explain** the result: memory bars, headroom, confidence, exclusions and primary sources.

Confidence labels:

- **A** — measured on the same hardware class and runtime.
- **B** — calibrated from similar hardware.
- **C** — modelled from memory and bandwidth only.

This repository ships **seed data** for models, devices and benchmark indices. It is curated for demonstration and is not a live measurement feed. Verify important values against the primary sources linked on each page before buying or deploying.

## Data and sources

AIWatch has two data layers:

1. **Curated registry** — 28 seed models (24 open-weight, 4 hosted), 58 hardware
   devices, a 27-entry security directory and 37 curated sources. This ships
   with the app and describes the static taxonomy.
2. **Published snapshot** — GitHub Actions fetches public APIs every six hours,
   validates every record against a JSON Schema, and commits the result to
   `data/published/`. The app fetches that snapshot at runtime and falls back to
   a small bundled snapshot when offline.

Every published record carries its source URL, fetch time, verification time
and confidence (`A` first-party, `B` community, `C` curated). A failing source
never breaks the build: its status is marked in `status.json` and its previous
records are kept. See [docs/DATA.md](docs/DATA.md) for schemas and the failure
policy.

Custom sources, saved fit profiles, watchlist, sync snapshot, alerts and read
state are stored in `localStorage` under `aiwatch.v1.`.

Live client requests are limited to:

- `https://hn.algolia.com/api/v1/...` (Hacker News search)
- `https://huggingface.co/api/models?...` (public model list)
- `https://api.github.com/repos/.../releases?...` (public release feeds)

The scheduled pipeline uses the same public endpoints plus GitHub Security
Advisories. All are keyless for users and contain no personal data.

## Project structure

```text
aiwatch/
├── src/
│   ├── cli/            shared CLI + MCP API over the fit engine
│   ├── components/      UI shell, icons, search, data status, shared components
│   ├── data/            models, agents, tools, projects, security, hardware, sources, types
│   ├── i18n/            English and Arabic dictionaries
│   ├── lib/             fit engine, router, storage, published data, sync
│   ├── pages/           eighteen routes
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css       design system, RTL, responsive, print
├── data/
│   ├── schema/          JSON Schema 2020-12 for every published record
│   └── published/       validated static snapshots committed by the workflow
├── scripts/
│   ├── data/            fetchers, normalizers, validator and offline tests
│   ├── test/            feed and MCP protocol tests
│   ├── build-docs.sh    PDF guide builder
│   ├── feeds.mjs        RSS 2.0 and Atom generator
│   ├── mcp-protocol.mjs MCP JSON-RPC tool definitions and dispatch
│   ├── mcp-server.mjs   stdio MCP server
│   ├── run-ts.mjs       TypeScript loader for the CLI and MCP server
│   └── screenshots.mjs  README screenshots and social preview
├── public/              icons, manifest, service worker, fonts, PDFs
├── docs/                guides, screenshots, DATA/ARCHITECTURE/METHODOLOGY + PDFs
├── .github/workflows/   CI, CodeQL, data refresh, Pages and releases
├── src-tauri/           Tauri 2 desktop shell, config, icons and capabilities
├── packaging/deb/       .deb builder, launcher, server, desktop entry
├── packaging/android/   WebView project + APK builder
└── release/             generated packages (git-ignored)
```

## Offline and install

The web build registers a service worker that precaches the app shell, the fonts, the installable manifest and the published JSON snapshot. After one visit it opens from cache with no network; a badge in the header shows the snapshot age and switches to **Offline** when the connection drops. The installable manifest (`standalone`, 192/512 icons, a maskable icon and a theme colour) works on desktop browsers and Android. Native packages do not need the worker: the `.deb` ships the same `dist/` and the APK loads it from `android_asset/www`.

Performance is enforced, not claimed: `npm run lighthouse` serves `dist/` with gzip and fails below 95 in performance, accessibility, best practices and SEO. The first-paint budget is checked separately by `npm run check:bundle`.

## Privacy

AIWatch has no backend and no analytics. Hardware profiles, watchlists, custom sources and preferences are stored only in your browser/WebView local storage. **Settings → Local data** exports JSON, imports a previous export, or clears everything. Clearing site data deletes AIWatch profiles, so export first if you want a backup.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md). For corrections to model specs, device bandwidth or benchmark values, include a primary source link.

Security reports: email [bashar.a.salman@outlook.com](mailto:bashar.a.salman@outlook.com) instead of opening a public issue.

## License

MIT © 2026 Bashar Salman. See [LICENSE](LICENSE).

Bundled fonts are licensed under the SIL Open Font License 1.1. Model names and trademarks belong to their respective owners and are used nominatively.

---

<div dir="rtl" lang="ar">

# AIWatch — العربية

**اعرف ما تغيّر. واعرف ما يناسب جهازك.**

AIWatch تطبيق ثنائي اللغة (عربي/إنجليزي، بدعم كامل للاتجاه من اليمين إلى اليسار) لذكاء التغيير في منظومة الذكاء الاصطناعي، ولملاءمة النماذج المحلية مع عتادك الفعلي. يتتبّع النماذج والأسعار والمعايير والمشاريع والأدوات، ثم يحوّلها إلى إجابة واضحة عن جهازك وتكميمك ونوع عملك.

- **نسخة ويب** ثابتة تعمل دون اتصال بعد التحميل الأول.
- **لينكس**: حزمة `.deb` لدبيان/أوبونتو مع مدخل في قائمة التطبيقات.
- **أندرويد**: حزمة `.apk` تعمل على أندرويد 7.0 وما بعده.
- **دليلان** بصيغة PDF بالعربية والإنجليزية.
- **خصوصية**: بلا حساب وبلا تتبّع؛ تبقى ملفات العتاد في التخزين المحلي.

المؤسس والمطوّر الرئيسي: **بشار سلمان** · [bashar.a.salman@outlook.com](mailto:bashar.a.salman@outlook.com)

**[جرّب العرض الحي ←](https://bashar-salman.github.io/aiwatch/)** · مجاني، بلا حساب وبلا تتبّع.

## المزايا

### ذكاء التغيير واستكشاف النماذج
- سجل منتقى يضم 28 نموذجاً تجريبياً (24 مفتوح الأوزان و4 مستضاف/خاص) مع الإصدار والسياق والرخصة والسعر وبيانات المعايير.
- تبويبات عرض تشترك في البيانات: **السجل**، **الإصدارات المحلية**، **المكمّمة** و**الأمن السيبراني**.
- تصفية حسب الفئة: عام، البرمجة، الأمن السيبراني، الاستدلال، الوكلاء، RAG، متعدد اللغات، الرؤية والرياضيات، مع عدّاد مباشر لكل فئة.
- عرض الإصدارات المحلية بأحجام Q4_K_M وبقية أحجام التكميم ووسوم بيئات التشغيل وأوامر Ollama وHugging Face الفعلية.
- عرض النماذج المكمّمة لمقارنة صيغ GGUF وMLX وAWQ وGPTQ وFP8 بالحجم وفارق الجودة.
- دليل أمن سيبراني يضم 27 أداة ومنصة وإطاراً ومعياراً ونموذجاً، مع تصفية حسب النوع والمجال ولوحة أخبار أمنية مباشرة.
- صفحات تفاصيل تعرض صيغة ذاكرة KV ونسخ التكميم وفارق الجودة والمصادر الأصلية وأوامر تشغيل جاهزة.
- قائمة متابعة وسجل زمني للتغييرات: إصدارات وأسعار ومعايير وإيقاف ومشاريع.
- خريطة **مصادر** منتقاة: مراكز النماذج والكود والمعايير والأخبار والعتاد والأمان، مع إمكانية إضافة مصادرك.
- لوحات مباشرة: أحدث أخبار الذكاء الاصطناعي من Hacker News، والنماذج الرائجة من Hugging Face، دون مفتاح API.
- زر **مزامنة** عام يحدّث لقطة مباشرة من Hugging Face وHacker News وإصدارات GitHub (llama.cpp وvLLM وOllama وTransformers وGarak وpromptfoo)، مع حالة لكل مصدر.
- تبويب **التنبيهات** يقارن كل مزامنة باللقطة السابقة ويرصد النماذج والأخبار وإصدارات الأدوات الجديدة، مع عدّاد غير المقروء والتصفية وحالة القراءة.

### ملاءمة العتاد (إدخال يدوي)
- أدخل المعالج والأنوية والذاكرة وكرت/كروت الرسوميات وVRAM وعرض النطاق والذاكرة الموحدة ونظام التشغيل والمساحة الحرة يدوياً. لا يفحص التطبيق جهازك.
- اختر المهمة: محادثة أو برمجة أو RAG أو وكلاء أو استدلال أو متعدد اللغات أو رؤية؛ واضبط السياق والتزامن والتوازن بين الجودة والسرعة والاستخدام التجاري واللغات وحدّ التنزيل وبيئة التشغيل.
- توصيات مرتّبة مع تفصيل كامل للذاكرة (الأوزان + KV + مساحة العمل + هامش التشغيل + التجزئة)، وحدود الذاكرة القابلة للاستخدام، ونطاق الرموز/ثانية، وزمن أول رمز، وفارق الجودة، ومستوى الثقة.
- أحكام واضحة: **مريح**، **ضيق**، **تفريغ**، **لا يتسع** — مع سبب صريح لكل نموذج مستبعد.
- حفظ الملفات محلياً، ونسخ رابط مشاركة، وتصدير JSON، وطباعة التقرير.
- كتالوج عتاد يضم 58 جهازاً مرجعياً و8 إعدادات جاهزة، مع اقتراحات للمعالج وقائمة بطاقات تفصل المنفصلة عن الذاكرة الموحّدة.

### ثنائي اللغة
- قواميس إنجليزية وعربية كاملة قابلة للتبديل أثناء التشغيل.
- تخطيط RTL صحيح عبر خصائص CSS المنطقية.
- خطوط لاتينية وعربية مضمّنة (Inter وCairo وNoto Naskh Arabic — رخصة OFL).
- مظاهر فاتح وداكن والنظام، وبحث بلوحة المفاتيح (`Ctrl/Cmd + K`)، ودعم تقليل الحركة، وتنسيقات طباعة.

### التكاملات
- **خادم MCP** للوكلاء والمحررات: بحث النماذج، وملاءمة العتاد، والمخاطر، والتنبيهات، والقياسات المجتمعية، وحالة البيانات عبر stdio.
- **ملاءمة مقيسة** — تقارير مجتمعية مُراجعة تحل محل السرعة المنمذجة عند تطابق النموذج والتكميم وبيئة التشغيل والجهاز ونظام التشغيل، مع شارة **مقيس** أو **منمذج** على كل نتيجة.
- **حلقة دقة** — يُنشر الخطأ بين المقيس والمنمذج مع مستوى ثقة، وتُعاير معاملات بيئات التشغيل تلقائياً ضمن نطاق آمن 0.75–1.25. لا يُعاير القياس أبداً.
- **لوحة تغطية** — كل تكوين يوصي به المحرك موسوم مقيساً أو معايراً أو بلا بيانات، مع أعلى الفجوات أثراً وأمر تشغيل جاهز للنسخ وتصدير JSON/Markdown.
- **استيراد دفعي** — دمج القياسات المُراجعة من ملف JSON واحد بشكل ذرّي؛ إدخال واحد غير صالح يرفض الدفعة كاملة.
- **مساهمة داخل التطبيق** — املأ فجوة من قائمة التغطية، تحقّق محلياً، ثم افتح بلاغ GitHub مُعبّأ أو نزّل JSON. التطبيق لا يرفع شيئاً.
- **نطاقات صادقة** — بيئة التشغيل بلا معايرة تحصل على نطاق سرعة أوسع بدل دقة زائفة.
- **أداة CLI** لاستعلامات ملاءمة العتاد بإخراج نصي أو JSON.
- **تغذيتا RSS وAtom** مولّدتان من التنبيهات المنشورة عند كل بناء.
- تغطية أوسع لتنبيهات سلسلة توريد الذكاء الاصطناعي: بيئات التشغيل ومكتبات التدريب والمكمّمات وصيغ النماذج وأطر الوكلاء.

## التشغيل السريع

```bash
npm install
npm run dev          # http://127.0.0.1:5173
```

بناء الإنتاج:

```bash
npm run build        # tsc -b && vite build ثم dist/
npm run preview
```

## البناء والتغليف

| الأمر | الوظيفة |
| --- | --- |
| `npm run build` | فحص الأنواع وبناء نسخة الويب في `dist/` |
| `npm run docs` | إعادة توليد دليلي PDF بالعربية والإنجليزية |
| `npm run package:deb` | بناء `release/aiwatch_1.1.0_amd64.deb` |
| `npm run package:apk` | بناء `release/AIWatch-1.1.0.apk` (يتطلب Android SDK) |

> لتوليد الـ PDF عبر WeasyPrint المثبّت في بيئة افتراضية:
> `WEASYPRINT_PYTHON=.venv/bin/python npm run docs`

### لينكس

```bash
npm run package:deb
sudo apt install ./release/aiwatch_1.1.0_amd64.deb
aiwatch
```

تثبّت الحزمة التطبيق في `/usr/lib/aiwatch`، وخادماً صغيراً بـ Python، ومشغّلاً في `/usr/bin/aiwatch`، ومدخلاً في قائمة التطبيقات. يشغّل المشغّل التطبيق على `127.0.0.1:4173` ويفتحه في نافذة مستقلة عبر متصفح مبني على Chromium (Brave أو Chrome أو Chromium أو Edge)، ويعود إلى المتصفح الافتراضي عند غيابها. إغلاق النافذة يوقف الخادم المحلي.

### أندرويد

```bash
npm run package:apk
adb install -r release/AIWatch-1.1.0.apk
```

يحمّل التطبيق البناء نفسه من `file:///android_asset/www/`، وتُفتح الروابط الخارجية في متصفح النظام.

## كيف يعمل محرك الملاءمة

المحرك حتمي وقابل للشرح، ويقع في `src/lib/fit.ts`.

```text
total_memory = weights
             + KV cache
             + workspace
             + runtime overhead
             + fragmentation

usable_vram = total_vram × usable_ratio
usable_ram  = total_ram  × usable_ratio

decode_tokens_per_sec ≈ effective_bandwidth / bytes_read_per_token
```

1. **التصفية** حسب الرخصة وبيئة التشغيل ونوع الوسائط والسياق وحدّ التنزيل والذاكرة.
2. **حساب الذاكرة** من بتات الوزن وعدد رؤوس/طبقات KV وبُعد الرأس والسياق والتزامن (أو صيغة MLA).
3. **تقدير السرعة** من عرض نطاق الذاكرة (كرت أو موحدة أو معالج)، وكفاءة بيئة التشغيل، وخصم التفريغ.
4. **تعديل الجودة** وفق معيار المهمة وفارق التكميم.
5. **الترتيب** بدالة منفعة تمزج جودة المهمة والإنتاجية حسب تفضيلك، ثم تنويع العائلات.
6. **الشرح**: أشرطة الذاكرة والهامش والثقة والمستبعدات والمصادر.

مستويات الثقة: **A** مقيسة على العتاد نفسه، **B** معايَرة من عتاد مشابه، **C** منمذجة من الذاكرة وعرض النطاق فقط.

> **تنبيه:** البيانات المرفقة تجريبية للعرض وليست قياسات حية. تحقّق من القيم المهمة عبر المصادر الأصلية قبل الشراء أو النشر.

## التوثيق والإصدارات

- [المعمارية](docs/ARCHITECTURE.md) · [طبقة البيانات](docs/DATA.md) · [المنهجية](docs/METHODOLOGY.md)
- [الإصدارات](https://github.com/bashar-salman/aiwatch/releases/latest) مع حزم MSI وEXE وDEB وAPK وبصمات `SHA256SUMS` ودليلَي PDF.
- [دليل الإصدار](docs/RELEASING.md) وإعداد المستودع في [docs/GITHUB.md](docs/GITHUB.md).

## التكاملات

يمكن استخدام السجل ومحرك الملاءمة نفسهما خارج الواجهة. الدليل الكامل في [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

```bash
npm run fit -- --device nv_4090 --task coding --limit 5   # CLI
node scripts/mcp-server.mjs                               # MCP عبر stdio
npm run feeds                                             # RSS وAtom
```

- **MCP**: `list_models` و`fit_hardware` و`model_risk` و`latest_alerts` و`list_measurements` و`fit_accuracy` و`data_status` و`list_devices`.
- **CLI**: `--device` و`--ram` و`--vram` و`--task` و`--context` و`--commercial` و`--json`.
- **التغذيات**: `feeds/alerts.xml` و`feeds/atom.xml`.

## العمل دون اتصال والتثبيت

يسجّل بناء الويب عامل خدمة يخزّن هيكل التطبيق والخطوط وملف التثبيت ولقطة JSON المنشورة مسبقاً. بعد زيارة واحدة يفتح التطبيق من الذاكرة بلا شبكة، وتعرض شارة في الترويسة عمر اللقطة وتتحول إلى **دون اتصال** عند انقطاع الشبكة. ملف التثبيت (`standalone`، أيقونات 192/512، أيقونة maskable، ولون ثيم) يعمل على متصفحات سطح المكتب وأندرويد. لا تحتاج الحزم الأصلية إلى عامل الخدمة: حزمة `.deb` تحمل نفس `dist/`، وتحمّل APK الملفات من `android_asset/www`.

الأداء مُقاس لا مُدّعى: يشغّل `npm run lighthouse` بناء `dist/` بضغط gzip ويفشل إذا نزل أي من الأداء أو الإتاحة أو أفضل الممارسات أو SEO عن 95. وتُفحص ميزانية الحمولة الأولى منفصلة عبر `npm run check:bundle`.

## الخصوصية

لا خادم ولا تحليلات. تُخزَّن ملفات العتاد وقائمة المتابعة والمصادر المخصصة والتفضيلات في التخزين المحلي فقط، تحت البادئة `aiwatch.v1.`. تتيح **الإعدادات ← البيانات المحلية** تصدير JSON أو استيراد نسخة سابقة أو مسح كل شيء.

## الرخصة

MIT © 2026 بشار سلمان. راجع [LICENSE](LICENSE). الخطوط المضمّنة برخصة SIL Open Font License 1.1. أسماء النماذج وعلاماتها التجارية ملك لأصحابها وتُستخدم وصفياً.

</div>
