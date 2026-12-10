# Releasing

AIWatch releases are produced by GitHub Actions from a tag. Nothing is built on
a maintainer laptop for publication.

## Version locations

Bump the version in all three places before tagging:

| File | Field |
| --- | --- |
| `package.json` | `version` |
| `src-tauri/tauri.conf.json` | `version` and `identifier` (identifier stays fixed) |
| `CHANGELOG.md` | Move `Unreleased` entries under the new version |

`packaging/deb`, `packaging/android` and the docs scripts read the version from
`package.json`, so no further edits are needed.

## Cut a release

```bash
# 1. Update the version fields and changelog, then verify.
npm run verify

# 2. Commit and tag.
git add -A
git commit -m "chore: release v1.2.0"
git tag v1.2.0
git push origin main --tags
```

The `Release` workflow (`.github/workflows/release.yml`) starts on `v*` tags:

| Job | Runner | Output |
| --- | --- | --- |
| Windows | `windows-latest` | `.msi` and NSIS `.exe` |
| Linux | `ubuntu-latest` | `.deb` |
| Android | `ubuntu-latest` | `.apk` |
| Publish | `ubuntu-latest` | `SHA256SUMS` + GitHub Release |

The publish job downloads every artifact, writes `SHA256SUMS`, and attaches the
packages plus both PDF guides to the release. Re-running the workflow uploads
with `--clobber`, so a failed release can be retried safely.

You can also start it manually:

```bash
gh workflow run release.yml -f tag=v1.2.0
```

## Verify a download

```bash
# Linux / macOS
sha256sum -c SHA256SUMS --ignore-missing

# Windows PowerShell
Get-FileHash .\AIWatch_1.2.0_x64_en-US.msi -Algorithm SHA256
```

Compare the value with the matching line in `SHA256SUMS`.

## Signing

The Windows installers are unsigned. Windows SmartScreen shows an "Unknown
publisher" prompt; this is expected and does not indicate malware. The signing
plan and the exact steps to add an Authenticode certificate are in
[DESKTOP.md](DESKTOP.md).

The `.deb` package is not GPG-signed. The APK uses a debug keystore for
side-loading. Neither is distributed through a store that requires stronger
signing.

## GitHub Pages

`.github/workflows/pages.yml` builds the web app on every push to `main` and
deploys `dist/` with the official Pages actions. Set **Settings → Pages → Build
and deployment → Source** to **GitHub Actions** once, then the site is available
at:

```text
https://<owner>.github.io/aiwatch/
```

The Vite `base` is `./`, so assets resolve under the repository sub-path.
Routing is hash-based, so no SPA rewrite rule is required.

## Release checklist

- [ ] `npm run verify` and `npm run e2e` pass.
- [ ] Version is updated in `package.json`, `src-tauri/tauri.conf.json` and `CHANGELOG.md`.
- [ ] `data/published/` was refreshed and validated.
- [ ] Tag pushed; all four release jobs are green.
- [ ] `SHA256SUMS` is attached and matches the uploaded files.
- [ ] Release notes name the user-visible changes and any data caveats.
- [ ] Pages deployment points at the same commit.
- [ ] Repository topics and social preview are current (see [GITHUB.md](GITHUB.md)).
