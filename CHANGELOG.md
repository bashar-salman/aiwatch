# Changelog

All notable changes to AIWatch are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Repository foundation: roadmap, code of conduct, security policy, citation,
  issue templates and pull-request template.
- ESLint, Prettier, Vitest, Testing Library, Playwright and axe.
- A translated error boundary and route-level code splitting.
- Trusted static data layer: scheduled GitHub Actions refresh, fetchers for
  Hugging Face, GitHub releases, Hacker News and security advisories.
- JSON Schema 2020-12 validation and cross-document checks for every published
  dataset.
- Provenance on every record: source URL, fetch time, verification time and
  confidence level.
- Shared `alerts.json`, a bundled offline fallback, and a data status panel
  showing freshness, failures and source health.
- Data pipeline tests, `data:update` / `data:validate` scripts and a six-hour
  refresh workflow.
- Tauri 2 desktop shell for Windows with MSI and NSIS installers built on
  `windows-latest`, a minimal capability set and system-browser link handling.
- Desktop configuration tests and a `desktop:test` script.
- SmartScreen, checksum and code-signing guidance in `docs/DESKTOP.md`.
- A desktop workflow that also builds the Debian package and checks the Android
  build script, so Linux and Android stay verified.
- Universal search across models, pages, the security directory and published
  advisories, with a live result count.
- Persistent model filters and up to eight named saved filter presets.
- Difference-only comparison, per-model best-count badges and a comparison
  legend.
- A security and risk card on every model, with explainable findings for
  unsafe variants, deprecated or preview releases, pickle formats, closed
  weights, non-commercial licences and unverified benchmarks.
- A model-file-safety guide and a live security-advisory feed on the AI
  security page.
- An axe audit that now fails CI on serious as well as critical WCAG AA
  violations, with contrast and labeling fixes across the main pages.

## [1.1.0] - 2026-12-08

### Added

- Model discovery tabs: local releases, quantized models and AI security.
- Category filters for coding, cybersecurity and other use cases.
- Global sync that refreshes a live snapshot from public source APIs.
- Dedicated alerts tab for new models, stories and tool releases.
- Unread counts, alert filters and read state.
- Updated English and Arabic PDF user guides.

### Changed

- Hacker News query now returns current AI stories.
- GitHub release feeds cover llama.cpp, vLLM, Ollama, Transformers, Garak and
  promptfoo.

### Fixed

- Local date parsing so release dates render on the correct day.
- RTL numeric rendering in local and quantized model cards.

## [1.0.0] - 2026-12-07

### Added

- Initial release.
- Bilingual English/Arabic interface with full RTL support.
- Manual hardware-fit engine with memory, speed, quality and confidence.
- Model registry, hardware catalog, comparison, watchlist and sources.
- English and Arabic PDF user guides.
- Linux desktop launcher and Android WebView build scripts.
