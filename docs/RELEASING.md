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

Windows builds are signed with **SignPath Foundation**, which signs open-source
projects for free. The workflow signs the MSI and the NSIS setup after they are
built, then publishes the signed files; nothing is signed on a maintainer
machine.

One-time setup:

1. Apply at <https://signpath.org/> with the repository URL. SignPath requires a
   public repository, an OSI-approved licence (AIWatch is MIT) and builds from
   GitHub Actions.
2. Install the SignPath GitHub App on `bashar-salman/aiwatch`.
3. In SignPath, create a project and an artifact configuration that accepts the
   `signpath-input` artifact (it contains the `.msi` and the NSIS `.exe`), then
   a signing policy for releases. Note the organization id and the three slugs.
4. Add repository settings:

   | Kind | Name | Value |
   | --- | --- | --- |
   | Variable | `SIGNPATH_ENABLED` | `true` |
   | Secret | `SIGNPATH_API_TOKEN` | token from SignPath |
   | Variable | `SIGNPATH_ORGANIZATION_ID` | organization UUID |
   | Variable | `SIGNPATH_PROJECT_SLUG` | project slug |
   | Variable | `SIGNPATH_SIGNING_POLICY_SLUG` | e.g. `release-signing` |
   | Variable | `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG` | artifact configuration slug |

Until `SIGNPATH_ENABLED` is `true`, the workflow keeps uploading unsigned
installers, so releases never depend on signing being configured.

How a release signs:

1. `windows` builds the MSI and NSIS setup.
2. They are uploaded as the temporary `signpath-input` artifact (no `aiwatch-`
   prefix, so the publish job ignores it).
3. `SignPath/github-action-submit-signing-request` waits for the signing
   request to finish and downloads the signed files.
4. The signed files are uploaded as `aiwatch-windows-msi` and
   `aiwatch-windows-nsis`, which is what the publish job packages.

Verify a download on Windows:

```powershell
Get-AuthenticodeSignature .\AIWatch_2.1.0_x64_en-US.msi | Format-List Status, SignerCertificate
```

`Status` must be `Valid` and the signer must be the certificate SignPath used
for the project.

**MSI versus NSIS under Smart App Control.** The MSI uninstalls through
`msiexec`, which Windows already trusts. The NSIS setup generates
`uninstall.exe` at install time, so that helper cannot be pre-signed; Smart App
Control can block it even when the setup itself is signed. Recommend the MSI to
users who keep Smart App Control on.

Azure Trusted Signing is the alternative when the publisher must be a personal
or company name instead of the SignPath certificate: it needs an Azure
subscription, identity validation and `azure/trusted-signing-action`; the
workflow change is limited to replacing the two SignPath steps.

### Build provenance

Every asset in a GitHub Release also gets a signed SLSA provenance attestation
created by `actions/attest-build-provenance`. Verify that a downloaded file was
built by this repository's workflow:

```bash
gh attestation verify aiwatch_2.1.0_amd64.deb --repo bashar-salman/aiwatch
```

A successful check prints the workflow, the commit and the runner that produced
the file. The attestation is independent of the Ed25519 signature over
`SHA256SUMS`: the signature proves the checksum file, the attestation proves how
each binary was built.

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
