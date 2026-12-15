# Changelog

All notable changes to AIWatch are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Toolchain majors: Vite 8 (+ `@vitejs/plugin-react` 6), Vitest 5
  (+ `@vitest/coverage-v8` 5), jsdom 31. `esbuild` is now a direct devDependency
  (`scripts/run-ts.mjs` used the copy Vite 8 no longer ships).
- React 19 and React DOM 19 with matching type packages.
- First-paint budget raised from 140 KB to 170 KB gzip: React 19's runtime floor
  adds ~20 KB gzip on its own (measured 67.7 KB for a bare `createRoot` app).

### Not upgraded

- TypeScript 7: `typescript-eslint@8.76` declares peer `typescript <6.1.0`, so
  the lint stack does not support it yet. Stays pinned at 5.9 until it does.

## [2.2.0] - 2026-12-13

### Added

- Low-VRAM projects: Unsloth, PolyStrata and Strata, with a dedicated
  "Low-VRAM techniques" category in the observatory.
- GitHub discovery feed: newest AI repositories from Explore and Topics, plus
  beginner-friendly issues from the good-first-issue label, merged into the
  Newsroom and alerts as source `github-discovery`. GitHub offers no feed for
  Explore or Topics, so this uses the official search API.
- Curated source entries for GitHub Explore, GitHub Topics and
  goodfirstissue.dev.

### Changed

- The dark green theme is now the default for new visitors; a saved theme
  choice always wins.
- Documentation explains the discovery source, its API and its limits.

## [2.1.3] - 2026-12-14

### Added

- Hardware catalog grew from 44 to 58 devices: RTX 5060 Ti, 3080, 3070,
  2080 Ti, L40S, RX 6800 XT, 6700 XT, 9070 XT, Arc A750, Arc B570, plus
  Apple M1 Pro, M1 Max, M2 Ultra and M4 Pro.
- The GPU picker separates discrete cards from unified memory, so Apple and
  Jetson entries no longer look like discrete GPUs.
- The CPU field now suggests common AMD, Intel, Apple and ARM models while
  staying free text, with a note explaining that the fit engine uses RAM and
  GPU bandwidth rather than the CPU name.

## [2.1.2] - 2026-12-13

### Added

- Real URLs: `/agents`, `/models/<slug>` and the other sections replace the
  `#/` fragments, with a static shell, title, description, canonical URL,
  `404.html` and sitemap entry per route. Old `#/` links redirect on boot.
- Open Graph, Twitter card, canonical URL and `SoftwareApplication` structured
  data, so shared links show a real title, description and preview image.
- `robots.txt` and `sitemap.xml`, served from the deployed site.
- OpenSSF Scorecard workflow and README badge.
- SLSA build-provenance attestations for every release asset
  (`gh attestation verify`).
- `FUNDING.yml` and `CODEOWNERS`.

### Fixed

- The desktop launcher keeps a stable origin: it reuses a running server on
  port 4173 through a `/__aiwatch` health probe instead of starting another
  port. Read state, watchlist, theme and language survive restarts.
- A fresh install treats the shared historical snapshot as read, so the app no
  longer greets new users with a false "100 unread" badge. Only items found
  after that baseline count as unread.
- The alerts results bar no longer says "{n} new" for read alerts: it reports
  "{n} updates", so a fully read list cannot look like unread news.

### Changed

- Documented Windows 11 Smart App Control: why unsigned installers can be
  blocked, that disabling it is irreversible, the PWA alternative, and the
  signing routes that fix it (DESKTOP.md, RELEASING.md, README).
- The release workflow can now sign the Windows MSI and NSIS setup through
  SignPath Foundation. It stays on unsigned builds until `SIGNPATH_ENABLED` is
  set, so releases do not depend on signing being configured.

## [2.1.0] - 2026-12-12

### Added

- Desktop sidebar navigation grouped into Explore, Signals and Workspace, with
  live counters, the snapshot age, a refresh button and the founder credit.
  Mobile keeps the drawer, now grouped the same way.
- Agents directory: 17 documented coding, browser, computer-use and security
  agents with deployment, capabilities, licence and source link.
- Tools directory: 19 local runtimes, retrieval platforms, front-ends, serving
  infrastructure and MLOps tools.
- Projects observatory: 20 open-source repositories behind inference, agents,
  RAG, MCP and AI security. No invented star counts.
- Newsroom page that merges the published snapshot headlines with the live
  feed, with search and source filters.
- Security page now lists security agents alongside the security models and
  tools directories.
- The command palette and footer link to the new sections.

### Fixed

- Model detail, hardware and compare tables are keyboard focusable now that the
  sidebar makes the content column narrower.
- The Debian package opens AIWatch in a standalone window (Chromium app mode)
  instead of a browser tab, and stops its local server when that window closes
  so no background processes accumulate.

## [2.0.3] - 2026-12-12

### Fixed

- Packaged builds (`.deb`, APK) now fetch the published snapshot from the
  project site when online and fall back to the bundled copy offline, so data
  no longer freezes at the build date.
- The refresh button reloads that snapshot and always reports the result: new
  updates, "up to date", or a failure message.
- Android startup fix from 2.0.1 and the live ticker from 2.0.2 are included.

## [2.0.2] - 2026-12-12

### Added

- Live update ticker on the home page: the newest AIWatch alerts rotate every
  6.5 seconds with kind, source time, previous/next and a pause control. It
  pauses on hover, focus, hidden tab or reduced motion, and stays on one line.
- Optional local notifications: an in-app toast whenever a refresh discovers new
  updates, plus a browser notification when the user enables it in Settings.
  No push server, no account; the first run only records a baseline.

## [2.0.1] - 2026-12-12

### Fixed

- Android APK opened to a black screen. WebView blocks ES modules and fetch on
  `file://`; the shell now serves `assets/www` from a private
  `https://appassets.androidplatform.net` origin and keeps file access off.
- Added a bilingual boot guard that shows a readable error instead of a blank
  screen, and removed runtime reliance on `String.replaceAll`,
  `Intl.RelativeTimeFormat` and `matchMedia.addEventListener` for older
  WebViews.

## [2.0.0] - 2026-12-10

First public release: bilingual web app, Linux `.deb`, Android APK and Windows
desktop installers, a trusted static data layer, MCP/CLI/feed integrations,
offline-first installation, measured-vs-modelled calibration, coverage
reporting and an in-app contribution flow. See the sections below.

### Changed

- The home hero card is no longer hard-coded. It runs the real fit engine over
  four hardware presets, rotates through the top recommendation for each every
  nine seconds, and pauses on hover, focus, a hidden tab, reduced motion or the
  explicit pause control. Memory, speed, verdict and calibration state come
  from the published snapshot and are localised in English and Arabic.

### Android startup fix

- The APK no longer loads from `file://`. WebView blocks ES modules and fetch
  there, which produced a black screen. Assets are served from a private
  `https://appassets.androidplatform.net` origin through an asset interceptor.
- Add a boot guard that replaces a blank screen with a readable, bilingual
  error message when a script fails or React does not mount.
- Guard `Intl.RelativeTimeFormat` and legacy `matchMedia` listeners, and remove
  `String.replaceAll` from runtime paths for older WebViews.

### CI and first-run reliability

- Workflows run on Node 22.19+, matching Lighthouse 13 and @lhci/cli 0.17.
- Pages enables itself on the first run (`enablement: true`).
- Android jobs accept SDK licences before installing platform/build tools.
- The Lighthouse performance floor is 0.85 in CI (bundle budget remains the
  hard cap); accessibility stays at 0.95+ on every route.

### Signed releases

- `SHA256SUMS` is signed with Ed25519; the public key ships in `docs/keys/` and
  in every release, and `npm run release:verify-signature` checks it.
- The Release workflow requires `AIWATCH_SIGNING_KEY_PEM` and fails otherwise.
- Optional production APK signing via `AIWATCH_KEYSTORE_BASE64`,
  `AIWATCH_KEY_ALIAS`, `AIWATCH_KEYSTORE_PASS` and `AIWATCH_KEY_PASS`.

### Security and reliability

- Strict Content Security Policy in the Tauri shell: `default-src 'self'`,
  `script-src 'self'`, `form-action 'none'`, with only the public read
  endpoints and Tauri IPC allowed.
- `npm run security:audit` fails on high-severity production advisories and
  runs in `verify`; `@lhci/cli` and Vitest were upgraded, clearing all 24 npm
  advisories (2 test-only moderates included).
- The scheduled data workflow now reports degraded sources with a failing
  `npm run data:health` step after committing the snapshot, so a silent GitHub
  rate limit becomes visible.
- Lighthouse accessibility is 100 on every route after adding section headings
  and hiding the keyboard shortcut from the search button's accessible name.

### Docs and cleanup

- User guides (English and Arabic) updated for 2.0.0: live spotlight, measured
  vs modelled ranges, coverage dashboard, in-app contribution, offline mode and
  release verification.
- One canonical PDF per language in `public/docs/`; the duplicate copies under
  `docs/` and the old `user-guide-*.pdf` outputs were removed.
- Removed stale release artifacts, old build directories and duplicate Android
  round icons; `release/` keeps only the final 2.0.0 bundle.

### Quality

- Accessibility audit extended to all 14 routes in English and Arabic; no
  serious or critical axe violation remains.
- Lighthouse now asserts accessibility on every route (per-URL matrix) and
  keeps the four-category budget on the landing page.
- Fixed colour contrast for unavailable source chips and translated the
  "Proprietary" license label.
- Locale digits in snapshot and data-status counters; Arabic screenshots for
  every route reviewed.
- Local `.deb` and APK 2.0.0 built and verified; offline boot, calibration and
  coverage confirmed in the packaged build.
- `docs/KNOWN-ISSUES.md` documents the remaining limitations.

### Release engineering

- Version 2.0.0 across `package.json`, the lockfile, Tauri, Cargo, citation and
  the changelog, enforced by a test.
- SHA-256 checksums in `sha256sum -c` format, written and verified before a
  release is published.
- CycloneDX 1.5 SBOM generated from the lockfile and attached to every release.
- Runtime license audit with an allowlist, plus a `NOTICE` for bundled OFL
  fonts and original artwork.
- The release workflow now fails on a tag/version mismatch, a missing package
  type, a checksum mismatch or a non-permissive runtime dependency.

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
- A GitHub Pages workflow that deploys the web build from `main`.
- A release workflow that builds Windows MSI/NSIS, Debian `.deb` and Android
  `.apk` on a tag, writes `SHA256SUMS` and publishes a GitHub Release with both
  PDF guides.
- Architecture, methodology, releasing and GitHub setup guides.
- README screenshots and a 1280×640 social preview, generated by
  `npm run screenshots`.
- An MCP server (`scripts/mcp-server.mjs`) exposing model search, hardware fit,
  risk findings, alerts, device ids and source health over stdio.
- A hardware-fit CLI (`npm run fit`) with text and JSON output, reusing the web
  engine through esbuild.
- RSS 2.0 and Atom feeds generated from `alerts.json` on every dev and build
  run, with feed discovery links in the page head.
- Broader AI supply-chain advisory coverage: more inference, training,
  tokenization, model-format and agent-framework packages, plus an expanded
  relevance filter.
- Unit tests for the feed generator and the MCP JSON-RPC dispatch.
- Reviewed community measurements: a schema, a reviewed submissions file, a
  normalizer, measurement alerts, and a static GitHub issue form.
- Measured fit: a report replaces the modelled speed when model, quantization,
  runtime, device, OS and context match, with confidence A for verified reports
  and B for community reports.
- A measured/modelled badge in the fit UI, CLI and MCP output, plus a coverage
  summary and a `list_measurements` MCP tool.
- Measurement entries in the RSS/Atom feeds and the alerts page.
- Calibration loop: per-configuration measured-vs-modelled error, a published
  accuracy summary (mean error, bias, samples, confidence) and runtime factors
  clamped to 0.75–1.25 and applied only after two samples.
- Accuracy report in the fit UI (EN/AR), an `--accuracy` CLI report and a
  `fit_accuracy` MCP tool.
- `calibration.json` with schema and cross-document validation, plus
  measured-vs-modelled errors in measurement alerts and feeds.
- Modelled speeds show the applied runtime factor; measured speeds are never
  scaled.
- Service worker precaches the app shell and the published snapshot, with an
  offline indicator and snapshot-age badge in the header.
- Lighthouse gate at 95+ for performance, accessibility, best practices and
  SEO, served with gzip from the production build.
- First-paint budget tightened from 220 KB to 140 KB gzip.
- Platform-parity tests for web, Tauri, `.deb` and APK, plus an offline
  Playwright regression test.

### Fixed

- Webfonts now resolve in the production build and are preloaded; the landing
  page is eager and layout shifts are reduced (CLS 0.31 → under 0.01).
- Four accessibility findings: heading order in event cards and accessible
  names for the brand, search shortcut, alert count and language switch.
- Measurement coverage dashboard on the Sources page: measured, calibrated and
  no-data configurations, ranked by impact, with a copyable run command and
  JSON/Markdown export.
- Atomic bulk import for reviewed measurements (`npm run data:import`) with
  schema, duplicate and conflict checks; one invalid entry rejects the batch.
- `--coverage` and `--report json|markdown` in the CLI, and a
  `measurement_coverage` MCP tool.
- Seed measurements expanded from 9 to 25 configurations; mean absolute error
  moves from 84.4% to 33.9% and runtime factors now differ per runtime.
- Local-only measurement form: validates numbers from a coverage gap and
  produces a pre-filled GitHub issue plus downloadable JSON. Nothing is
  uploaded.
- "Add a measurement" on every coverage gap and a **No measurement** badge when
  a runtime has no calibration.
- `npm run data:review` queue and atomic `--verify <id>` for maintainers.
- Modelled speed bands widen by 1.35× per side when the runtime has no
  calibration (`modelled~` in the CLI, `speed.rangeWidened` in JSON).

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
