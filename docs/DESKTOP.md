# Desktop app

AIWatch ships a [Tauri 2](https://v2.tauri.app/) shell around the same web
build used by the browser, the Debian package and the Android APK. Tauri uses
the operating system WebView instead of bundling a browser, so the Windows
installer stays small and the UI is identical on every platform.

The shell adds no network calls, no telemetry and no Tauri commands. Its only
extra capability is opening external links in the system browser.

## Linux package

The Debian package does not embed a browser engine. Its launcher starts a
loopback server and opens the app in **Chromium app mode**: a standalone window
without tabs, an address bar or a browser menu, using an isolated profile under
`~/.local/share/aiwatch/browser`. Brave, Chrome, Chromium, Edge and Vivaldi are
detected automatically; without them the default browser opens instead.
Closing the window stops the local server, so no background process is left
behind. The server always answers on the same origin (`127.0.0.1:4173`): a
second launch reuses the running instance through its `/__aiwatch` health probe
instead of moving to the next free port. That matters because browser storage is
scoped to host and port — a new port would silently reset read state, the
watchlist and the theme.

## Requirements (building on Windows)

- Windows 10 or 11, x64.
- Node.js 22.19+ and npm 9+.
- Rust stable (`rustup default stable`).
- Visual Studio 2022 Build Tools with **Desktop development with C++**.
- WebView2 runtime (included in current Windows 10/11; the installer can
  bootstrap it otherwise).

Install and build:

```powershell
npm ci
npm run desktop:build
```

`desktop:build` runs the web build first, then produces:

| Installer | Path |
| --- | --- |
| MSI | `src-tauri/target/release/bundle/msi/*.msi` |
| NSIS setup | `src-tauri/target/release/bundle/nsis/*.exe` |

For a live development window:

```powershell
npm run desktop:dev
```

The configuration lives in [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json).
Package identity is `com.basharsalman.aiwatch`; the product name is `AIWatch`.

## CI builds

`.github/workflows/desktop.yml` builds both installers on `windows-latest` and
uploads the MSI and NSIS artifacts. The same workflow also builds the Debian
package on `ubuntu-latest` and syntax-checks the Android build script, so a
desktop change cannot silently break the Linux or Android packages.

The Windows build is deliberately not cross-compiled from Linux. Native
`windows-latest` runners give a reproducible MSI/NSIS result without a Wine
toolchain.

## SmartScreen behaviour

The installers are **not code-signed**. Windows therefore reports an unknown
publisher. This is expected for an open-source project without a paid
certificate; it does not mean the file contains malware.

When running the MSI or NSIS setup on a fresh machine, Windows may show:

> Windows protected your PC
> Microsoft Defender SmartScreen prevented an unrecognised app from starting.

To continue:

1. Confirm the file name and the source: it must come from this repository's
   GitHub Actions artifacts or release page.
2. Verify the SHA-256 checksum against the published value (below).
3. Click **More info**, confirm the app name is **AIWatch**, then click
   **Run anyway**.

Do not bypass the warning for a file from an unknown source, or if the name
does not match. SmartScreen reputation is per-file and per-publisher: every new
unsigned build starts at zero, so the prompt can reappear after each release.

### Verifying a download

```powershell
Get-FileHash .\AIWatch_2.0.0_x64_en-US.msi -Algorithm SHA256
```

Compare the result with the checksum in the release notes (or the workflow run
summary). A mismatch means the file was altered — delete it.

## Smart App Control (Windows 11)

Smart App Control is stricter than SmartScreen and has no **Run anyway** button.
On machines where it is on, the NSIS installer can stop while Windows blocks
`%LOCALAPPDATA%\AIWatch\uninstall.exe`:

> Smart App Control blocked an app that may be unsafe
> We blocked ...\AIWatch\uninstall.exe because we could not verify its publisher.

The blocked file is the uninstaller that the installer unpacks, not a separate
download. It is blocked because the build is unsigned, **not** because Windows
found malware. The firewall has nothing to do with it.

Smart App Control only allows apps with a trusted publisher signature (and, for
new publishers, some download reputation). It cannot be bypassed per app.

Turning it off is allowed but **irreversible**: Windows documents that
re-enabling it requires resetting or reinstalling Windows. Do not disable it
just to install one app if you rely on it.

Safer options, in order:

1. **Use the PWA instead of the installer.** Open
   <https://bashar-salman.github.io/aiwatch> in Edge or Chrome and choose
   *Install AIWatch*. It runs in its own window with the same offline cache and
   needs no installer or uninstaller, so Smart App Control never sees it.
2. **Use another machine or the Android/Linux package** for the native build.
3. **Keep Smart App Control off only if you accept the trade-off.** If you do,
   install, then verify the download first (below). Re-enabling later needs a
   Windows reset.

Code signing is the only fix that works with Smart App Control on. Windows
releases are wired to SignPath Foundation; once `SIGNPATH_ENABLED` is set the
MSI and NSIS setup ship signed (see [RELEASING.md](RELEASING.md)).

Prefer the **MSI** when Smart App Control is on: it uninstalls through
`msiexec`, which Windows trusts. The NSIS setup creates `uninstall.exe` during
installation, so that helper cannot be signed ahead of time and Smart App
Control can still block it.

### Removing the warning

Signing is the only real fix. An OV or EV code-signing certificate (or a
managed service such as Azure Trusted Signing) removes the "Unknown publisher"
label; EV certificates and established publisher reputation reduce or remove
the SmartScreen prompt. Signing keys are never committed to the repository.
Until then the project documents the prompt instead of asking users to disable
SmartScreen globally.

## Data and privacy

The desktop app is offline-first:

- The published JSON snapshot is bundled into the installer, so the interface
  works without a connection.
- Settings, watchlist and alert read state live in the local WebView profile
  under the app identifier (typically `%LOCALAPPDATA%\com.basharsalman.aiwatch`).
- When online, the app refreshes the same public feeds described in
  [DATA.md](DATA.md). No account, key or personal data is involved.
- External links open in the default browser. The app window never navigates
  away from the local bundle.

## Linux and Android

The Tauri shell does not replace the existing packages:

- Debian/Ubuntu: `npm run package:deb` builds the `.deb` with the local launcher.
- Android: `npm run package:apk` builds the WebView APK.

Both consume the same `dist/` output and remain tested by CI.

## Checks

`npm run desktop:test` runs on every platform and verifies the version sync
between `package.json`, `Cargo.toml` and `tauri.conf.json`, the MSI/NSIS
targets, icon files, the `main` window label and the minimal capability set.
`npm run verify` includes it.

A full installer build requires Windows and is covered by the desktop workflow.
