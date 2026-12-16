# GitHub setup

Repository-side files cannot set topics, the social preview or Discussions.
This page collects the one-time settings and the exact commands, so the public
page matches the documentation.

## Repository metadata

Set the description, homepage and topics once (requires the `gh` CLI and admin
rights on the repository):

```bash
gh repo edit bashar-salman/aiwatch \
  --description "Bilingual AI change intelligence and local hardware fit — web, Windows, Linux and Android." \
  --homepage "https://bashar-salman.github.io/aiwatch/" \
  --add-topic ai,artificial-intelligence,llm,local-llm,hardware,gpu,benchmarks,model-comparison,tauri,react,typescript,vite,pwa,arabic,rtl,bilingual,open-source,privacy,offline-first,ai-security
```

GitHub allows up to 20 topics. The list above is the intended set:

| Topic | Why |
| --- | --- |
| `ai`, `artificial-intelligence`, `llm` | Broad discovery |
| `local-llm`, `hardware`, `gpu`, `benchmarks` | The fit use case |
| `model-comparison`, `ai-security` | Core product features |
| `tauri`, `react`, `typescript`, `vite`, `pwa` | Stack |
| `arabic`, `rtl`, `bilingual` | Differentiator |
| `open-source`, `privacy`, `offline-first` | Project values |

## Social preview

GitHub uses a 1280×640 image for link previews. The generated asset is
`public/social-preview.png`; its editable source is `docs/social-preview.svg`.

1. Open **Settings → General → Social preview**.
2. Upload `public/social-preview.png`.
3. Confirm the preview with a link to the repository.

Regenerate the image after branding changes:

```bash
npm run screenshots
```

## GitHub Pages

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Push to `main`, or run the `Pages` workflow manually.
3. The site is published at `https://<owner>.github.io/aiwatch/`.

No custom domain is configured. The build uses a relative base, so a custom
domain can be added later without a code change.

## Discussions

1. **Settings → General → Features → Discussions.**
2. Create categories: **Announcements**, **Ideas**, **Q&A**, **Show and tell**.
3. Pin a welcome post that links to the roadmap and the user guides.

Suggested labels for issues: `good first issue`, `help wanted`, `data`,
`fit-engine`, `security`, `accessibility`, `arabic`, `desktop`, `android`.

## Branch protection

For `main`, require the `CI` checks (`quality`, `e2e`) and one review. Do not
require the data refresh workflow: it commits generated snapshots on a
schedule.

## Public roadmap

The roadmap is versioned in the repository at
[docs/ROADMAP.md](ROADMAP.md). When closing a phase, update the status and the
checklist in the same commit that lands the work. Then open a pinned Discussion
that mirrors the current phase so non-technical readers can follow along.

## First release

After the first tagged release:

- [ ] Release assets: MSI, NSIS `.exe`, `.deb`, `.apk`, `SHA256SUMS`, both PDFs.
- [ ] Pages demo linked from the README and the release notes.
- [ ] Topics and social preview set.
- [ ] Discussions open with a welcome post.
- [ ] `good first issue` labels on at least three scoped tasks.
