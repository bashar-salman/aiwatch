# Context — aiwatch

Last updated: 2026-12-14

## State
- working: full CI green on `main`; `npm run verify` (12 gates); zero open PRs; no Node 20 annotations
- stack in place: React 19 + TS 5.9 + Vite 8 + Tauri 2 desktop; Vitest 5 + Playwright + axe

## Decisions
- 2026-12-13 — `npm run security:audit` gates the `quality` job — high/critical prod vulns block merge
- 2026-12-13 — every GitHub Action on its current major (checkout v7, setup-node v7, upload-artifact v7, download-artifact v8, deploy-pages v5, setup-java v6, codeql v4) — removes Node 20 deprecation
- 2026-12-13 — Dependabot: npm limit 5, actions limit 3, minor/patch grouped, majors as individual PRs
- 2026-12-13 — defer React 19, vitest 5 (+coverage-v8), jsdom 6 majors — each needs a planned migration
- 2026-12-13 — also ignore typescript 7, vite 8, @vitejs/plugin-react 6 majors — same reason, proven by failed CI
- 2026-12-13 — merge minor-bump majors that pass CI (eslint 10, jest-dom 8, plugin-react-hooks 7) — a major that lints clean needs no ceremony
- 2026-12-14 — upgraded in PR #28: Vite 8 + plugin-react 6, Vitest 5 + coverage-v8 5, jsdom 31, React 19 + React DOM 19 — the deferred majors, done one verified step at a time
- 2026-12-14 — `esbuild` added as a direct devDependency — `scripts/run-ts.mjs` imported the copy Vite 8 no longer ships
- 2026-12-14 — first-paint budget 140 → 170 KB gzip — React 19's runtime floor measures 67.7 KB vs ~48 KB on 18; app code unchanged
- 2026-12-14 — TypeScript 7 stays deferred — `typescript-eslint@8.76` declares peer `typescript <6.1.0` (no TS 7 build of it exists)

## Open
- TypeScript 7: blocked on typescript-eslint support — remove the Dependabot ignore rule when a release widens the peer range
- no `CONTEXT.md` in `bashar-salman.github.io` yet

## Commands
- verify: `npm run verify`
- dev: `npm run dev`
- security: `npm run security:audit`

## Stack
- React 19.3, TypeScript 5.9, Vite 8.4, Tauri 2, Vitest 5.1, jsdom 31, Playwright, axe-core
- CI: `.github/workflows/ci.yml` on push/PR to `main` (quality, e2e+a11y, APK, web+deb)
