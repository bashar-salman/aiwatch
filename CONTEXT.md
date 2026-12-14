# Context — aiwatch

Last updated: 2026-12-13

## State
- working: full CI green on `main`; `npm run verify` (12 gates); zero open PRs; no Node 20 annotations
- stack in place: React 18 + TS + Vite + Tauri 2 desktop; Vitest + Playwright + axe

## Decisions
- 2026-12-13 — `npm run security:audit` gates the `quality` job — high/critical prod vulns block merge
- 2026-12-13 — every GitHub Action on its current major (checkout v7, setup-node v7, upload-artifact v7, download-artifact v8, deploy-pages v5, setup-java v6, codeql v4) — removes Node 20 deprecation
- 2026-12-13 — Dependabot: npm limit 5, actions limit 3, minor/patch grouped, majors as individual PRs
- 2026-12-13 — defer React 19, vitest 5 (+coverage-v8), jsdom 6 majors — each needs a planned migration

## Open
- typescript 7, vite 8, @vitejs/plugin-react 6 closed as breaking but **not** ignored — they will reopen weekly
- deferred majors above still need migration tasks; vite 8 requires plugin-react 6 together
- no `CONTEXT.md` in the other repos yet

## Commands
- verify: `npm run verify`
- dev: `npm run dev`
- security: `npm run security:audit`

## Stack
- React 18, TypeScript 5.9, Vite 7, Tauri 2, Vitest, Playwright, axe-core
- CI: `.github/workflows/ci.yml` on push/PR to `main` (quality, e2e+a11y, APK, web+deb)
