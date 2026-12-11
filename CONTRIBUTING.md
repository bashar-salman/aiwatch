# Contributing to AIWatch

Thank you for taking the time to improve AIWatch. This project is maintained by **Bashar Salman** and released under the MIT License.

## Ways to contribute

- **Data corrections** — model specs, licenses, release dates, device bandwidth, benchmark values.
- **Hardware measurements** — real tokens/sec and TTFT results from your own machine, through the benchmark issue form.
- **Source suggestions** — a reliable hub, benchmark, publication, repository or hardware reference.
- **Fit-engine improvements** — memory, speed, quantization or ranking methodology.
- **Accessibility and translation** — Arabic wording, RTL layout, keyboard and screen-reader support.
- **Packaging** — Debian, Android, or additional platforms.
- **Bug reports** — include steps to reproduce and browser/OS details.

## Before you open a pull request

1. Search existing issues to avoid duplicates.
2. For data changes, link a primary source (vendor page, model card, official benchmark).
3. Keep the change focused. Separate data updates from refactors.
4. Run the checks:

```bash
npm install
npx tsc -b
npm run build
```

5. Test both languages, both themes, and a narrow viewport. Arabic must remain fully RTL.

## Data rules

- Do not invent benchmark values. If a value is unknown, leave it out; the UI shows missing data explicitly.
- Keep units consistent: GB (decimal, 10^9 bytes), GB/s for bandwidth, tokens for context, USD per 1M tokens for price.
- Mark seed or estimated values as such. The app labels confidence; do not present estimates as measurements.
- Measurements must come from your own hardware, include the model, quantization, runtime, OS, context and tokens/sec, and link a reproducible method. A maintainer sets `verified` only after checking the source.
- Use nominative references to model and vendor names. Do not imply endorsement.

## Code style

- TypeScript strict mode, React function components and hooks.
- No router dependency; the app uses a small hash router for web/WebView compatibility.
- CSS uses logical properties (`margin-inline`, `inset-inline`, `padding-block`) so RTL works without duplicated rules.
- New user-facing strings go into **both** `src/i18n/en.ts` and `src/i18n/ar.ts`; `ar` is typed against the English dictionary, so missing keys fail the build.
- Prefer existing components (`src/components/ui.tsx`) over new one-off markup.

## Commit messages

Use a short imperative subject, for example:

```text
fit: report headroom against VRAM, not VRAM + RAM
docs: add Arabic troubleshooting section
android: handle external links in system browser
```

## Security

Please do not open a public issue for a security problem. Email **bashar.a.salman@outlook.com** with details and a reproduction. You will receive an acknowledgement as soon as possible.

## License of contributions

By submitting a pull request you agree that your contribution is licensed under the MIT License, and that you have the right to submit it.
