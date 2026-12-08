# AIWatch for Android

A lightweight Android shell around the same web build that ships in `dist/`.
The app is a single `WebView` loading `file:///android_asset/www/index.html`.
No Gradle, no AndroidX and no third-party runtime dependencies.

| Item | Value |
| --- | --- |
| Package | `com.aiwatch.app` |
| Min SDK | 24 (Android 7.0) |
| Target / compile SDK | 34 (Android 14) |
| Permissions | `INTERNET` (live Hacker News and Hugging Face panels) |
| Assets | `dist/` copied to `assets/www/` |
| Output | `release/AIWatch-<version>.apk` |

## What the shell does

- Enables JavaScript, DOM storage and file access for the bundled app.
- Keeps WebView history so the system back button follows the hash router.
- Opens `http(s)`, `mailto` and `tel` links in the system browser/mail app.
- Shows a thin progress bar while a page loads and a bilingual error screen if
  the bundled assets fail to load.
- Restores state on rotation; the activity handles configuration changes itself.
- Applies a dark window background that matches the app's default theme, so
  there is no white flash at launch.

The web app already uses relative asset URLs (`base: "./"`) and only registers
its service worker on `http(s)`, so it runs unchanged from `file://`.

## Build

```bash
# From the repository root
npm install
npm run package:apk
```

The script runs `npm run build`, stages `dist/` and the resources, then calls
`aapt2`, `javac`, `d8`, `zipalign` and `apksigner`.

### Toolchain

- JDK 17 or newer (`javac`, `keytool`). Set `JAVA_HOME` if `javac` is not on
  `PATH`.
- Android SDK with:
  - `platforms;android-34`
  - `build-tools;34.0.0`
  - `platform-tools` (optional, for `adb install`)

The build script finds the SDK through `ANDROID_HOME`, `ANDROID_SDK_ROOT`,
`./android-sdk` or `/tmp/opencode/android-sdk`, in that order. If build-tools
34.0.0 is absent it falls back to the newest installed version.

Install on a connected device:

```bash
adb install -r release/AIWatch-1.0.0.apk
```

## Signing

`aiwatch-debug.keystore` is a **debug-only** keystore committed so builds are
reproducible. Its alias and passwords are all `aiwatch`. Never use it for a
Play Store or production release; generate a private keystore and pass it to
`apksigner` instead.

Verify a build:

```bash
apksigner verify --print-certs release/AIWatch-1.0.0.apk
aapt2 dump badging release/AIWatch-1.0.0.apk
```

## Files

```text
packaging/android/
├── AndroidManifest.xml
├── build-apk.sh
├── aiwatch-debug.keystore
├── src/com/aiwatch/app/MainActivity.java
└── res/
    ├── values/strings.xml
    ├── values/styles.xml
    └── mipmap-*/ic_launcher.png, ic_launcher_round.png
```

The generated build tree lives in `android-build/` at the repository root and
is ignored by Git.
