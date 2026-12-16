# Architecture

AIWatch is a static-first application. There is no backend, database or user
account. Everything the app needs at runtime is either bundled in the build or
published as validated JSON by GitHub Actions.

## Overview

```text
                 ┌────────────────────────────────────────────┐
                 │              GitHub Actions                │
                 │  data.yml (6h) · pages.yml · release.yml   │
                 └───────────────┬──────────────┬─────────────┘
                                 │              │
                    commits data/published/     │ deploys dist/
                                 │              │
                                 ▼              ▼
   ┌──────────────────┐   ┌──────────────┐   ┌──────────────────┐
   │ Public APIs      │──▶│ data/published│──▶│ GitHub Pages     │
   │ HF · HN · GitHub │   │ JSON + schema │   │ static web app   │
   └──────────────────┘   └──────┬───────┘   └────────┬─────────┘
                                 │                     │
                          bundled fallback      ┌──────▼─────────┐
                                 └─────────────▶│ React + Vite   │
                                                │ runtime client │
                                                └──────┬─────────┘
                                                       │
                         ┌─────────────────────────────┼─────────────────────────┐
                         ▼                             ▼                         ▼
                  Browser (web)              Tauri 2 (Windows)          .deb / APK
```

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| UI | `src/components`, `src/pages`, `src/styles.css` | Rendering, routing, RTL, themes, print |
| Domain data | `src/data` | Curated models, hardware, security directory, sources |
| Domain logic | `src/lib` | Fit engine, filters, risk assessment, router, storage, snapshot client |
| Integrations | `src/cli`, `scripts/mcp-*`, `scripts/feeds.mjs` | MCP server, CLI and RSS/Atom feeds |
| Data pipeline | `scripts/data` | Fetch, normalize, validate and publish public records |
| Measurements | `data/measurements`, `scripts/data/measurements.mjs`, `.github/ISSUE_TEMPLATE/hardware_benchmark.yml` | Reviewed community reports and their static contribution path |
| Delivery | `public`, `packaging`, `src-tauri` | Web assets, `.deb`, `.apk`, Windows MSI/NSIS |
| Automation | `.github/workflows` | CI, CodeQL, data refresh, Pages, releases |

## Runtime data flow

1. `predev` / `prebuild` runs `scripts/data/copy-public.mjs`, copying the
   committed `data/published/` snapshot into `public/data/`.
2. Vite builds `dist/`. Every runtime request is relative (`base: "./"`), so
   the same output works at a domain root, under a Pages sub-path, inside the
   `.deb` server and inside the Android `file://` WebView.
3. At startup the app fetches `./data/manifest.json` and the published
   documents. If a fetch fails, `src/lib/published.ts` falls back to the
   bundled seed snapshot and the UI marks the data as stale.
4. Live panels call three keyless public endpoints directly (Hacker News,
   Hugging Face, GitHub releases).

## Offline and installability

`public/sw.js` is a small, hand-written service worker rather than a generated
precache list:

- **Install** fetches the shell, the icons, the manifest and the nine published
  JSON documents. Each request is independent, so one missing document cannot
  break the install.
- **Navigation** is network-first, so a reinstalled build shows up on the next
  reload, with the cached shell as the offline fallback.
- **Published data** is network-first, so a fresh snapshot wins and the cached
  copy covers a cold offline start.
- **Third-party APIs** are never cached; live panels stay network-only.

The header renders `ConnectionStatus`, which reads `navigator.onLine` and the
snapshot's `generatedAt`. It always occupies the same width, so data arriving or
a connection change never moves the layout.

Routes are real paths (`/agents`, `/models/<slug>`), not hash fragments, so a
link can be indexed, shared and opened directly. `src/lib/router.tsx` reads
`window.location.pathname` relative to Vite's base, and old `#/path` bookmarks
are rewritten once on boot. The website build sets `VITE_BASE=/aiwatch/` and
`VITE_SITE_URL`, and `scripts/build-routes.mjs` writes one shell per route with
its own title, description and canonical URL, plus `404.html` and a sitemap.
Packaged builds keep Vite's relative base and answer deep links from their own
origin root: the Debian server falls back to `index.html`, and `MainActivity`
serves the shell for extensionless paths.

The Android shell does not load `file:///android_asset/www/index.html`: WebView
blocks ES modules and `fetch()` on `file://` origins, which showed up as a black
screen. `MainActivity` serves the same `assets/www` bundle through a private
`https://appassets.androidplatform.net` origin with a `shouldInterceptRequest`
handler, so modules, JSON fetch, fonts and the router behave exactly as on the
web. `script-src`/CSP tests are desktop-only; Android relies on the asset loader
and `setAllowFileAccess(false)`.

`public/manifest.webmanifest` is installable (`standalone`, 192/512 PNG icons,
a maskable icon, theme and background colours). The worker is registered only
for `http(s)`, so the Tauri shell and the Android `file://` WebView are
unaffected and load the same `dist/` directly.

Fonts live in `src/fonts/` so Vite hashes and emits them next to the
stylesheet; a build-time plugin injects a `<link rel="preload">` for the Latin
font, and `font-display: optional` keeps a slow font from reflowing the page.

## Performance budgets

- `scripts/check-bundle.mjs` measures the gzipped first-paint JS and CSS
  referenced by `dist/index.html` and fails above 140 KB.
- `scripts/serve-dist.mjs` serves `dist/` with gzip, immutable hashed assets and
  an `index.html` fallback, matching a static host.
- `npm run lighthouse` asserts 95+ in performance, accessibility, best
  practices and SEO. `canonical` is skipped because the same build is deployed
  at several hosts, and `errors-in-console` is skipped because the demo's live
  third-party panels can return rate-limit responses that are reported in
  `data/published/status.json` instead.

## State

Everything user-specific is local:

| Key | Contents |
| --- | --- |
| `aiwatch.v1.lang` | Selected locale |
| `aiwatch.v1.theme` | Light, dark or system |
| `aiwatch.v1.profiles` | Saved hardware profiles |
| `aiwatch.v1.watchlist` | Followed models |
| `aiwatch.v1.sources` | Custom sources |
| `aiwatch.v1.modelFilters` | Last model filters |
| `aiwatch.v1.savedModelFilters` | Up to eight named filter presets |
| `aiwatch.v1.alerts` | Read state and last seen snapshot |

There is no server-side storage and no analytics. Export, import and reset live
in **Settings → Local data**.

## Build and delivery

| Target | Command | Output |
| --- | --- | --- |
| Web | `npm run build` | `dist/` |
| Windows | `npm run desktop:build` | MSI and NSIS under `src-tauri/target/release/bundle/` |
| Linux | `npm run package:deb` | `release/aiwatch_<version>_amd64.deb` |
| Android | `npm run package:apk` | `release/AIWatch-<version>.apk` |
| Docs | `npm run docs` | Bilingual PDF guides |

Windows installers are built on `windows-latest`, never cross-compiled from
Linux. GitHub Pages serves the web build from `main`; tagged releases attach
every installer plus `SHA256SUMS`.

## Integrations

The UI is not the only consumer of the domain layer:

- **CLI** — `scripts/fit-cli.mjs` loads the shared `src/cli/api.ts` module
  through `scripts/run-ts.mjs`, which bundles TypeScript with esbuild before
  running it in Node.
- **MCP server** — `scripts/mcp-server.mjs` loads the shared `src/cli/api.ts`
  module, reads `data/published/` relative to the repository, and speaks
  JSON-RPC over stdio. `scripts/mcp-protocol.mjs` holds the tool schemas and
  dispatch, so it is unit-tested without a subprocess.
- **Feeds** — `scripts/feeds.mjs` turns `alerts.json` into RSS 2.0 and Atom.
  `predev` and `prebuild` regenerate them, so no generated XML is committed.
- **Measurements** — `scripts/data/measurements.mjs` normalizes
  `data/measurements/submissions.json` into `data/published/measurements.json`.
  The fit engine, CLI and MCP server all consume the same published records, so
  a measured speed cannot drift between surfaces.
- **Submissions** — `src/lib/measurementSubmission.ts` validates an in-app
  report and produces a pre-filled GitHub issue link and JSON. It performs no
  network request; `scripts/data/review-measurements.mjs` is the maintainer
  side that verifies an entry atomically.
- **Coverage** — `src/lib/coverage.ts` runs the engine over the eight hardware
  presets and assigns every recommended configuration a status. It embeds the
  accuracy summary verbatim from the published report, so the UI, CLI and MCP
  server cannot disagree. It is computed on demand and is not published as a
  separate document.
- **Accuracy and calibration** — `src/lib/calibration.ts` compares each
  measurement with the uncalibrated engine output, publishes
  `data/published/calibration.json`, and exposes `runtimeFactorMap`. The data
  pipeline, web app, CLI and MCP server import that one module, so a runtime
  factor and an accuracy number are identical everywhere. The pipeline runs it
  through `scripts/run-ts.mjs`, which keeps the static build free of a second
  implementation.

See [INTEGRATIONS.md](INTEGRATIONS.md) for client setup and examples.

## Security posture

- **No backend and no accounts**, so there is no server-side attack surface or
  user database.
- **Minimal Tauri capabilities**: `core:default` and `opener:default` only. The
  desktop shell adds no commands and no network calls.
- **Content Security Policy**: the desktop shell sets a strict CSP
  (`default-src 'self'`, `script-src 'self'`, `form-action 'none'`, no inline
  scripts) and allows only the three public read endpoints plus Tauri IPC.
- **Keyless public reads**; no user API keys are stored.
- **Validated data**: every published record is checked against JSON Schema
  2020-12 and cross-document invariants before commit.
- **Untrusted input**: persisted filters and profiles are sanitized before use;
  external links open in the system browser.

## Extending

- New model, device or security entry: edit `src/data/*` and run `npm run verify`.
- New runtime source: add a fetcher, normalizer, schema and tests under
  `scripts/data/` (see [DATA.md](DATA.md)).
- New page: add a route in `src/App.tsx`, a page in `src/pages/`, translation
  keys in both dictionaries, an entry in `NAV_GROUPS`
  (`src/components/Layout.tsx`) and a title/description in
  `scripts/build-routes.mjs` so the static shell and sitemap include it.
- New directory entry (agent, tool, project): edit the matching file in
  `src/data/` — the shared `Directory` component renders search and filters.

See [METHODOLOGY.md](METHODOLOGY.md) for the fit and risk models, and
[RELEASING.md](RELEASING.md) for the release process.
