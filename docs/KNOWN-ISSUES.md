# Known issues

Last reviewed: 2026-12-12 · AIWatch 2.1.0

No known blocker prevents publishing this release. The items below are
limitations, not defects, and each one names the workaround or the next step.

## Release and packaging

- **Windows installers are built on Windows only.** Tauri cannot cross-compile
  the MSI/NSIS bundles from Linux, so a Linux checkout has no `.msi` or `.exe`;
  the Release workflow produces them on `windows-latest`.
- **Windows installers are unsigned.** SmartScreen shows "Unknown publisher".
  Verify the SHA-256 against `SHA256SUMS`; code signing needs a certificate and
  is documented in [RELEASING.md](RELEASING.md).
- **The APK is debug-signed unless a release keystore is configured.** Add the
  `AIWATCH_KEYSTORE_BASE64` family of secrets to sign with a production key; it
  is not published on Google Play either way. Verify the
  hash before installing; Android asks to allow an unknown source.
- **No physical Android device is used in local QA.** The APK is built,
  signature-checked and inspected for bundled assets; device smoke tests run
  manually by the maintainer.
- **The SBOM covers the npm tree only.** Rust crates are pinned in
  `src-tauri/Cargo.lock` and ship under MIT/Apache-2.0.

## Accessibility

- **Inner-route Lighthouse performance is 79–95**, measured without throttling
  in the release gate. The asserted budget is the landing page (100).
  Accessibility is 100 on every route.

## Data and accuracy

- **Measured coverage is 2.1%** (2 of 96 recommended configurations). The
  dashboard reports this openly; the in-app contribution form exists to raise
  it.
- **Mean absolute error is 33.9%** against the shipped seed measurements. That
  number describes the seed set, not real-world accuracy. Replacing the seed
  with reviewed field reports is the only honest way to lower it.
- **Live panels depend on third-party APIs.** When GitHub rate-limits the demo
  (HTTP 403), source chips show "Unavailable" and previous records are kept;
  `status.json` reports the degraded source.
- **Inner-route Lighthouse performance is 79–94**, measured without throttling
  in the release gate. The asserted budget is the landing page (99).

## Localisation

- **Digits are mixed.** Headings and statistics use locale digits, while form
  inputs and code keep Latin digits so values stay copyable. Some panels may
  still show Latin counts; this is cosmetic and does not affect RTL layout.
- `Ctrl K` remains an English keyboard hint on the search button because the
  shortcut itself is language-independent.

## Platform notes

- The `.deb` needs Python 3 and a browser; it opens the bundled static build on
  loopback. The Tauri build is the MSI/NSIS path.
- Offline mode caches the app shell and the published snapshot; live panels
  still require a network.
