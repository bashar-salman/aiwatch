# Context — aiwatch

Last updated: 2026-12-16

## State
- baseline: **0.1.0** — first public release; single squashed commit and tag `v0.1.0`
- `npm run verify` green; E2E 23/23; Lighthouse 18 routes 94–100 perf, 100 a11y
- GitHub cleaned: only `v0.1.0` tag/release, single `main` branch

## Decisions
- Free, non-commercial, MIT; no accounts, ads or telemetry; founder credit Bashar Salman.
- Static-first; GitHub Actions builds and publishes; Pages hosts the PWA.
- Dark green default theme; bilingual EN/AR with RTL polish.
- Releases signed with Ed25519; Windows signing via SignPath behind `SIGNPATH_ENABLED`.
- Desktop `.deb` opens Chromium app-mode on `127.0.0.1:4173`; update check reads
  `https://bashar-salman.github.io/aiwatch/version.json`.
- Numbered pagination (20/page) for Newsroom and Alerts; skeletons over spinners.
- Header and live ticker are opaque sticky bars; palette is lazy-loaded.

## Open
- Measurement coverage: 25 real samples; run `npm run bench` to add more.
- SignPath Foundation enrollment — user's account (`SIGNPATH_ENABLED` unset).
- Android release keystore secrets `AIWATCH_KEYSTORE_*` + F-Droid submission.

## Commands
- verify: `npm run verify`
- e2e: `npm run e2e`
- dev: `npm run dev`

## Stack
- React 19.3, TypeScript 5.9, Vite 8.4, Tauri 2, Vitest 5.1, jsdom 31, Playwright, axe-core
- CI: `.github/workflows/ci.yml` on push/PR to `main`; Release on tag `v*`
