# Changelog

All notable changes to AIWatch are recorded here. Versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

Nothing yet.

## [0.1.0] - 2026-12-16

First public release. AIWatch is a free, non-commercial, bilingual
(English / Arabic, RTL) workspace for tracking the AI ecosystem and fitting
open models to real hardware. No accounts, no telemetry, no advertising, MIT.

### Highlights

- **Models registry** with filters, saved presets, sortable views and
  shareable URLs; detail pages with benchmarks, licences, artifacts, risk
  assessment and breadcrumbs.
- **Local fit engine**: hardware catalogue (58 devices), quantisation
  artifacts, CPU/GPU memory model, runtime calibration factors, measured vs
  modelled accuracy, CLI (`npm run fit`) and MCP server (`npm run mcp`).
- **Hardware, Models (Local / Quantized / Cyber) and Compare**: side-by-side
  comparison of up to four models with difference-only mode, CSV export,
  share link and a persistent comparison tray.
- **Agents, Tools and Projects directories** with search, categories, sorting
  and clear-filter empty states; low-VRAM techniques explainer.
- **Live signals**: Newsroom with day grouping and numbered pagination,
  Alerts with type filters and unread state, Watchlist change timeline,
  Sources with live panels, coverage dashboard and custom sources.
- **Published snapshot pipeline** (`npm run data:update` / `data:validate`)
  with provenance on every alert, CalVer-free schema validation and offline
  fallback snapshot.
- **Local benchmarking** (`npm run bench`): measures any OpenAI-compatible
  local server (Ollama, llama.cpp, vLLM, LM Studio, PolyStrata) over a
  streamed completion, detects GPU/RAM and writes a measurement JSON plus a
  pre-filled GitHub issue.
- **Offline-first PWA** with service worker, installable web build and
  Electron-free desktop packaging (`.deb` + Tauri for Windows), Android APK
  build pipeline, Ed25519-signed release assets, SBOM and checksums.
- **Command palette (Ctrl+K)** across models, agents, tools, projects,
  devices, security, sources, pages and quick actions with full keyboard
  navigation, lazy-loaded on first open.
- **Settings**: language, theme (dark green default, light/system), local
  data export/import/reset, notifications, and an update check that reads the
  published `version.json`, reloads the PWA in place and links packaged
  builds to the matching installer.
- **Polish**: shortcuts sheet (`?`, `T`, `L`, `S`), opaque sticky header and
  live ticker with data freshness status, RTL arrow flipping, tabular
  numerals, print styles for comparison views, skeletons instead of spinners
  and clear empty states everywhere.

### Quality gates

- `npm run verify` (lint, format, typecheck, unit tests with coverage, data
  tests and validation, license audit, security audit, desktop test, build,
  bundle budget).
- Playwright E2E + axe accessibility on every route in English and Arabic.
- Lighthouse on all 18 routes (performance 94–100, accessibility 100).
