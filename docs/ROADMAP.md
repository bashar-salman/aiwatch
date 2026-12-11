# AIWatch Roadmap

AIWatch is a free, open-source, non-commercial project. The goal is to make it
the most trustworthy bilingual (English/Arabic) answer to two questions:

1. What changed in the AI ecosystem?
2. Will this model run on my machine?

There is no backend requirement, no account, no advertising, and no telemetry.
Data is fetched from public sources, validated, and published as static files.
The same web build ships as a Linux package, an Android app, and a Windows
desktop application.

## Principles

- **Static-first** — the app works offline and can be hosted on GitHub Pages.
- **Trust-first** — every data point has a source, a timestamp and a confidence
  level.
- **Privacy-first** — user data stays on the device.
- **Reproducible** — every release is built by CI from a tagged commit.
- **Bilingual by design** — Arabic and RTL are first-class, not an afterthought.

## Phase 0 — Repository foundation

Status: complete

- [x] Community files: code of conduct, security policy, changelog, citation.
- [x] Issue and pull-request templates.
- [x] Editor, lint and formatting configuration.
- [x] Node version pinning and package metadata.
- [x] README badges and repository topics.
- [x] Confirm no secrets or build output are tracked.

Acceptance: a new contributor can clone, install, build and understand the
project in under ten minutes.

## Phase 1 — Engineering quality

Status: complete

- [x] Unit tests for the fit engine, storage and data helpers.
- [x] Component tests with Testing Library.
- [x] End-to-end smoke tests with Playwright.
- [x] Accessibility checks with axe.
- [x] ESLint and Prettier enforced in CI.
- [x] CI runs typecheck, lint, tests and production build.
- [x] Error boundary with a translated fallback.
- [x] Route-level code splitting.
- [x] Bundle-size budget.
- [x] Coverage target: 80% for core logic.

Current coverage: 90.8% statements, 81.5% branches, 97.1% functions over the
fit engine, storage and formatting helpers.

Acceptance: all checks are green in CI, Lighthouse is 95+ on core pages, and
there are no console errors in the main flows.

## Phase 2 — Trusted data layer

Status: complete

- [x] Scheduled data workflows using GitHub Actions.
- [x] Fetchers for Hugging Face, GitHub releases, Hacker News and security data.
- [x] JSON schemas and runtime validation for every published dataset.
- [x] Provenance fields: source URL, fetched time, verified time, confidence.
- [x] Generated `alerts.json` shared by all users.
- [x] App reads published data with a bundled offline fallback.
- [x] Data status page explaining freshness and failures.
- [x] Keep only the last 30 days of history to avoid repository bloat.

Security advisories use a 90-day window because they stay relevant longer.
See [DATA.md](DATA.md) for the schema, sources, confidence levels and failure
policy.

Acceptance: the scheduled workflow updates data without intervention, one
failing source does not break the build, and every item is traceable.

## Phase 3 — Windows and desktop

Status: complete (desktop settings panel deferred)

- [x] Add a Tauri 2 desktop shell around the existing web build.
- [x] Configure `com.basharsalman.aiwatch`, product name, icons and capabilities.
- [x] Produce an MSI and an NSIS installer on `windows-latest`.
- [x] Keep the Debian and Android builds working.
- [ ] Add a desktop settings panel with version, platform and data folder.
- [x] Document SmartScreen behaviour for unsigned builds.

Acceptance: the MSI installs on Windows 10/11, the app opens, switches language
and stores data locally; CI produces all installers.

See [DESKTOP.md](DESKTOP.md) for the build, SmartScreen and signing guidance.
The desktop settings panel is deferred until the app needs Tauri-specific
runtime information; the web settings already cover language, theme and data.

## Phase 4 — World-class product experience

Status: core scope complete

- [ ] Verified fit results with community benchmark submissions.
- [x] Security intelligence: CVEs, model file safety, licence risk.
- [x] Full-text search, saved filters and clearer comparisons.
- [ ] Arabic AI glossary and complete RTL visual regression tests.
- [ ] Shareable fit report links and PDF export.
- [x] WCAG AA audit and fixes.

Delivered: universal search across models, pages, the security directory and
published advisories; persistent model filters with up to eight saved presets;
difference-only comparison with per-model leader badges; a security and risk
card on every model; a model-file-safety guide and live advisories on the
security page; and an axe audit that fails CI on serious or critical WCAG AA
violations.

Acceptance: non-experts can understand a recommendation, every number is
traceable, and the Arabic experience matches the English one.

## Phase 5 — GitHub launch

Status: complete

- [x] Professional README with screenshots, demo link and platform table.
- [x] Architecture, data-source, methodology and releasing docs.
- [x] GitHub Pages demo workflow.
- [x] Release workflow with MSI, EXE, DEB, APK, checksums and PDF guides.
- [x] Public roadmap and a GitHub setup guide for Discussions and good-first issues.
- [x] Repository topic list and social-preview image, applied via [GITHUB.md](GITHUB.md).

Delivered: `pages.yml` deploys the web build from `main`; `release.yml` builds
all four platform packages on a tag, writes `SHA256SUMS` and publishes a GitHub
Release; `npm run screenshots` produces the README gallery and the 1280×640
social preview; and Architecture, Methodology, Releasing and GitHub setup
guides sit alongside the existing data and desktop docs.

Acceptance: a visitor can understand, try and install the project within
minutes; every release is reproducible and checksummed.

## Phase 6 — Long-term differentiation

Status: core integrations complete

- [x] Verified fit score with real-world measurements.
- [x] MCP server so AI agents can query AIWatch.
- [x] CLI for hardware-fit queries.
- [x] RSS/Atom feeds generated from `alerts.json`.
- [x] Model supply-chain and security advisory coverage.

Delivered: `scripts/mcp-server.mjs` exposes seven tools over stdio; `npm run fit`
queries the real engine with text or JSON output; `npm run feeds` writes RSS 2.0
and Atom from the published alerts; the advisory pipeline covers a broader AI
supply chain; and reviewed community measurements are folded into the fit engine
with a measured/modelled badge in the UI, CLI and MCP output.

Acceptance: agents, scripts and feed readers can consume AIWatch without
scraping the UI; the web app remains the primary experience and every speed
figure states whether it was measured or modelled.

## Phase 7 — Measured fit and community benchmarks

Status: complete

- [x] Measurement record: device, model, quantization, runtime, tokens/sec, TTFT.
- [x] Source verification and confidence derived from the review flag.
- [x] Measurements replace modelled values when model, quant, runtime, device,
      OS and context match.
- [x] Measured vs modelled badge in the fit UI, CLI and MCP output.
- [x] Static contribution path through the GitHub benchmark issue form.
- [x] Measurement alerts in the RSS/Atom feeds and the alerts page.
- [x] Tests, docs, schema and bilingual strings.

## Phase 8 — Accuracy loop and auto-calibration

Status: complete

- [x] Per-configuration comparison of measured vs modelled tokens/sec.
- [x] Accuracy report: mean absolute error, bias, sample count, configurations
      and confidence in the UI, CLI and MCP.
- [x] Runtime efficiency factors derived from the median measured/modelled
      ratio, clamped to 0.75–1.25 and applied only after two samples.
- [x] Calibration applied to modelled estimates only; measured values are never
      scaled.
- [x] Published `calibration.json`, schema and cross-document validation.
- [x] Measurement alerts include the measured-vs-modelled error.
- [x] Regression tests, docs, bilingual strings and regenerated feeds.

## Phase 9 — Offline-first and install performance

Status: complete

- [x] Service worker precaches the shell, icons, manifest and published
      snapshot; navigation falls back to the cached shell.
- [x] Header indicator for connection state and snapshot age, with no layout
      shift when either changes.
- [x] Installable manifest with maskable icon, theme colour and 192/512 icons;
      the worker stays off inside Tauri and the Android WebView.
- [x] Lighthouse budgets: 95+ in performance, accessibility, best practices and
      SEO, served with gzip from the production build.
- [x] First-paint budget tightened from 220 KB to 140 KB gzip.
- [x] Parity test proving web, desktop, `.deb` and APK package one build and
      calibrate from one published report.
- [x] Offline regression test, webfont preload and layout-shift fixes.

## Phase 10 — Measurement coverage and trust

Status: complete

- [x] Coverage dashboard on the Sources page: measured, calibrated and no-data
      configurations across the built-in presets, ranked by impact.
- [x] "Needs a measurement" list with a copyable run command per gap.
- [x] Atomic bulk import (`npm run data:import`) with schema, duplicate and
      conflict validation; one bad entry rejects the whole batch.
- [x] JSON and Markdown reports from the CLI (`--coverage`, `--report`) and the
      `measurement_coverage` MCP tool, plus a download in the UI.
- [x] Seed expanded from 9 to 25 configurations: mean absolute error
      84.4% → 33.9%, runtime factors now differ by runtime (0.95–1.08).
- [x] Tests for import, coverage and MCP; docs and screenshots updated.

## Phase 11 — In-app contribution and documented review

Status: complete

- [x] Local-only measurement form seeded from any coverage gap: validates the
      numbers, generates a pre-filled GitHub issue and a downloadable JSON file.
- [x] "Add a measurement" on every gap row and a **No measurement** badge on
      results whose runtime has no calibration.
- [x] `npm run data:review` queue plus atomic `--verify <id>`; unknown ids fail
      without writing.
- [x] Honest ranges: modelled speed widens by 1.35× on each side when the
      runtime has no calibration, shown in UI, CLI (`modelled~`) and MCP.
- [x] Regression tests for submission building, URL generation, review and
      range widening; docs and screenshots updated.

## Phase 12 — 2.0.0 release hardening

Status: complete

- [x] Version 2.0.0 in `package.json`, the lockfile, Tauri config, Cargo,
      citation and changelog; a test keeps them in sync.
- [x] SHA-256 checksums for every asset, written and verified in CI with the
      standard `sha256sum -c` format.
- [x] CycloneDX 1.5 SBOM generated from the lockfile for every release.
- [x] Runtime license audit in `npm run verify` and the release workflow, plus
      a NOTICE for the OFL fonts and artwork.
- [x] Release workflow fails on a tag mismatch, a missing package type, a
      checksum mismatch or a disallowed dependency license.
- [x] Documented verification steps per platform in `docs/RELEASING.md`.

## Phase 13 — Final quality pass

Status: complete

- [x] axe audit on all 14 routes in English and Arabic; no serious or
      critical violation.
- [x] Lighthouse accessibility on every route (98–100) with a per-URL
      assertion matrix.
- [x] Contrast fix for unavailable-source text and a translated license label.
- [x] Locale digits in snapshot and data-status counters; Arabic screenshots
      for every route reviewed.
- [x] Local `.deb` built, extracted and served; offline boot, calibration and
      coverage verified inside the packaged build.
- [x] APK 2.0.0 built, signed and inspected for bundled data and fonts.
- [x] `docs/KNOWN-ISSUES.md` published with the remaining limitations.

## Phase 14 — Public release 2.0.0

Status: prepared locally; publication pending a repository remote

- [x] Final `verify`, `e2e` and Lighthouse pass on 2.0.0.
- [x] Local release bundle built and verified: `.deb`, APK, both guides,
      NOTICE, SBOM and `SHA256SUMS` (6 assets).
- [x] Release page `docs/releases/2.0.0.md` with requirements and verification.
- [x] Annotated tag `v2.0.0` created and matched to `package.json`.
- [ ] Push the branch and tag to GitHub, run the Release workflow and verify
      the published assets. Blocked: this checkout has no `origin` remote and
      no GitHub credentials; see `docs/RELEASING.md`.

## Phase 15 — Pre-release hardening

Status: complete

- [x] Strict CSP in the Tauri shell, enforced by `desktop:test`.
- [x] `npm run security:audit` (production dependencies) in `verify` and CI;
      upgraded `@lhci/cli` and Vitest to clear every npm advisory.
- [x] Scheduled data refresh now fails visibly when a source degrades, after
      the snapshot is committed (`npm run data:health`).
- [x] Lighthouse accessibility is 100 on all 14 routes: section headings added
      for card grids and the search shortcut removed from the accessible name.
- [x] Docs, release notes and checksums regenerated to match the shipped build.

## Phase 16 — Signed releases

Status: complete

- [x] Ed25519 signature over `SHA256SUMS`, verified by `release:verify-signature`
      and asserted in tests.
- [x] Public key committed under `docs/keys/` and attached to every release; the
      private key stays outside the repository.
- [x] Release workflow refuses to publish without `AIWATCH_SIGNING_KEY_PEM`.
- [x] Optional production APK signing through environment secrets.
- [x] Verification steps documented in the guide, release page and RELEASING.

## Success metrics

| Metric | Target |
| --- | --- |
| Data freshness | under 24 hours |
| Fit accuracy | within ±15% of measured performance |
| Lighthouse performance | 95+ |
| Accessibility | WCAG AA |
| Core logic coverage | 80%+ |
| Initial JS | under 180 KB gzip |
| Privacy | zero tracking, zero accounts, zero ads |
| Platforms | Windows, Linux, Android and web from CI |

## Release cadence

- `1.x` — quality, data and desktop foundation.
- `2.0` — Windows desktop, trusted data layer and GitHub launch.
- `2.x` — verified fit, search, accessibility and security intelligence.
- `3.0` — integrations (MCP, CLI, feeds) and community benchmarks.

## How to contribute

See [CONTRIBUTING.md](../CONTRIBUTING.md). Data corrections must link a primary
source. Security reports follow [SECURITY.md](../SECURITY.md).
