# Releasing

AIWatch releases are produced by GitHub Actions from a tag. Nothing is built on
a maintainer laptop for publication.

## Version locations

`package.json` is the source of truth. Bump it with npm so the lockfile follows,
then update the rest:

```bash
npm version 2.0.0 --no-git-tag-version
```

| File | Field |
| --- | --- |
| `package.json` | `version` (source of truth) |
| `package-lock.json` | root `version` and `packages[""].version` |
| `src-tauri/tauri.conf.json` | `version` |
| `src-tauri/Cargo.toml` | `[package] version` |
| `CITATION.cff` | `version` |
| `CHANGELOG.md` | Move `Unreleased` entries under the new version |

`packaging/deb`, `packaging/android`, the docs scripts and the SBOM read the
version from `package.json`. The release workflow refuses a tag whose name does
not match (`scripts/release/check-tag.mjs`), and the test suite compares every
file above.

## Cut a release

```bash
# 1. Bump the version fields and changelog, then verify.
npm run verify

# 2. Commit and tag.
git add -A
git commit -m "chore: release v2.0.0"
git tag v2.0.0
git push origin main --tags
```

The `Release` workflow (`.github/workflows/release.yml`) starts on `v*` tags:

| Job | Runner | Output |
| --- | --- | --- |
| Windows | `windows-latest` | `.msi` and NSIS `.exe` |
| Linux | `ubuntu-latest` | `.deb` |
| Android | `ubuntu-latest` | `.apk` |
| Publish | `ubuntu-latest` | SBOM, `SHA256SUMS` and GitHub Release |

You can also start it manually; the tag must still match the version:

```bash
gh workflow run release.yml -f tag=v2.0.0
```

## Release assets

Every release ships exactly these files:

| Asset | Purpose |
| --- | --- |
| `AIWatch_<version>_x64_en-US.msi` | Windows 10/11 installer |
| `AIWatch_<version>_x64-setup.exe` | Windows NSIS installer |
| `aiwatch_<version>_amd64.deb` | Debian / Ubuntu package |
| `AIWatch-<version>.apk` | Android 7.0+ package |
| `AIWatch-User-Guide-EN.pdf`, `AIWatch-User-Guide-AR.pdf` | User guides |
| `NOTICE` | License notice for bundled fonts and artwork |
| `aiwatch-<version>.cdx.json` | CycloneDX 1.5 SBOM |
| `SHA256SUMS` | SHA-256 for every file above |

The publish job fails if a package type is missing, if a checksum does not match,
or if the runtime license audit finds a non-permissive dependency. Re-running the
workflow uploads with `--clobber`, so a failed release can be retried safely.

## Publication status: 2.0.0

The 2.0.0 release is prepared locally:

- version `2.0.0` in every file, annotated tag `v2.0.0`;
- a verified bundle in `release/2.0.0/` (`.deb`, APK, both guides, NOTICE,
  SBOM and `SHA256SUMS`, six assets);
- the release page in [`releases/2.0.0.md`](releases/2.0.0.md).

Publication is blocked on this checkout: it has no `origin` remote and no
GitHub credentials. To finish from a connected clone:

```bash
git remote add origin git@github.com:bashar-salman/aiwatch.git
git push -u origin main
git push origin v2.0.0
```

Then watch the Release workflow and verify the published assets:

```bash
gh run watch --exit-status
gh release download v2.0.0 --dir published
cd published && sha256sum -c SHA256SUMS
```

## Verify a download

`SHA256SUMS` uses the standard `sha256sum` format (hash, two spaces, filename).

```bash
# Linux
sha256sum -c SHA256SUMS --ignore-missing

# macOS (sha256sum is not installed by default)
shasum -a 256 -c SHA256SUMS

# Windows PowerShell: compute and compare manually
Get-FileHash .\AIWatch_2.0.0_x64_en-US.msi -Algorithm SHA256
Get-Content .\SHA256SUMS | Select-String "msi"

# Android: check the hash before installing
sha256sum AIWatch-2.0.0.apk
```

The APK is a debug-signed build, so Android asks you to allow installation from
an unknown source; it is not distributed through Google Play.

## Signing

`SHA256SUMS` is signed with an Ed25519 key. The public key ships in
`docs/keys/aiwatch-release.pub.pem` and in every release; the private key never
enters the repository.

Generate a key once (it is written to
`~/.config/aiwatch/release-signing-key.pem`, mode 600):

```bash
npm run release:keygen
```

Back the private key up offline, then add its **contents** as the repository
secret `AIWATCH_SIGNING_KEY_PEM`. The Release workflow refuses to publish
without it.

Sign and verify a local bundle:

```bash
npm run release:sign -- release/2.0.0
npm run release:verify-signature -- release/2.0.0
```

Anyone can verify a download from a checkout:

```bash
node scripts/release/sign.mjs verify published/
```

Rotation: generate a new pair, publish the new public key in the next release,
and keep the old key listed in `docs/keys/` until no signed release uses it.

### Android signing

Without `AIWATCH_KEYSTORE` the APK uses the bundled debug key, which is fine for
sideloading but not for store distribution. For a release key, add these
repository secrets: `AIWATCH_KEYSTORE_BASE64` (the base64 keystore),
`AIWATCH_KEY_ALIAS`, `AIWATCH_KEYSTORE_PASS` and `AIWATCH_KEY_PASS`. The
workflow decodes the keystore to a temporary path and the build signs with it.

### Windows signing

Authenticode needs a code-signing certificate. Today the Windows builds are
unsigned, so SmartScreen shows an unknown publisher and Windows 11 **Smart App
Control** can block the NSIS installer's generated `uninstall.exe` with no
per-app bypass. See [DESKTOP.md](DESKTOP.md#smart-app-control-windows-11) for
the user-facing options.

Ways to obtain signing, cheapest first:

| Route | Cost | Notes |
| --- | --- | --- |
| [SignPath Foundation](https://signpath.org/) | Free for OSS | Hosted signing, GitHub integration; signs the installer and the uninstaller it generates |
| Azure Trusted Signing | Low monthly | Microsoft-managed certificate, callable from GitHub Actions |
| OV / EV certificate | Paid, annual | Hardware token or cloud HSM; EV gives reputation fastest |

Once a certificate exists, point Tauri at a signing script:

1. Store the certificate and password as repository secrets (never in the
   repo). SignPath uses its own GitHub App, so no secret is needed.
2. Set `bundle.windows.signCommand` in `src-tauri/tauri.conf.json` to a script
   that receives the file to sign (`signtool sign /fd sha256 /tr <timestamp>
   /td sha256 ...`).
3. Confirm the generated `uninstall.exe` is signed too, then rebuild and check
   `Get-AuthenticodeSignature` on both the installer and the uninstaller.

Even with a new certificate, Smart App Control can keep blocking a publisher
without reputation; Microsoft Store or MSIX packaging avoids that, and the PWA
needs no installer at all.

## SBOM

`aiwatch-<version>.cdx.json` is CycloneDX 1.5, generated from
`package-lock.json` by `scripts/release/sbom.mjs`. It lists the exact npm tree
used to build the web bundle and the desktop packages, with purls, versions and
licenses. Rust crates are pinned by `src-tauri/Cargo.lock` and are not in this
document; the Tauri ecosystem ships under MIT or Apache-2.0.

## License policy

Runtime npm dependencies must use a permissive license. The allowlist lives in
`scripts/release/audit-licenses.mjs` and runs in `npm run verify` and in the
release workflow. Development-only packages are excluded because they are not
distributed. Bundled fonts are SIL OFL 1.1 and are listed in `NOTICE`.
