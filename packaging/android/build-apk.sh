#!/usr/bin/env bash
# Build a signed debug Android APK for AIWatch using the SDK command-line tools.
# Output: release/AIWatch-<version>.apk
#
# Requirements:
#   - Node.js (for the web build and version lookup)
#   - JDK 17+ with javac and keytool
#   - Android SDK with platforms;android-34 and build-tools;34.0.0
#
# The SDK is found through ANDROID_HOME, ANDROID_SDK_ROOT, ./android-sdk or
# /tmp/opencode/android-sdk. The JDK is found through JAVA_HOME or PATH.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

# ---------------------------------------------------------------------------
# Toolchain discovery
# ---------------------------------------------------------------------------
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$SDK" || ! -d "$SDK" ]]; then
  SDK=""
  for candidate in "$ROOT/android-sdk" "/tmp/opencode/android-sdk" "$HOME/Android/Sdk"; do
    if [[ -d "$candidate" ]]; then SDK="$candidate"; break; fi
  done
fi
if [[ -z "$SDK" ]]; then
  echo "error: Android SDK not found. Set ANDROID_HOME or install it in ./android-sdk." >&2
  exit 1
fi

if [[ -n "${JAVA_HOME:-}" && -x "$JAVA_HOME/bin/javac" ]]; then
  JAVAC="$JAVA_HOME/bin/javac"
  KEYTOOL="$JAVA_HOME/bin/keytool"
  export PATH="$JAVA_HOME/bin:$PATH"
elif command -v javac >/dev/null 2>&1; then
  JAVAC="$(command -v javac)"
  KEYTOOL="$(command -v keytool)"
else
  JAVAC=""
  for candidate in "$ROOT/.tooling/jdk" /tmp/opencode/android-tools/jdk-*; do
    if [[ -x "$candidate/bin/javac" ]]; then
      JAVAC="$candidate/bin/javac"
      KEYTOOL="$candidate/bin/keytool"
      export PATH="$candidate/bin:$PATH"
      break
    fi
  done
fi
if [[ -z "$JAVAC" || ! -x "$JAVAC" ]]; then
  echo "error: no JDK found. Set JAVA_HOME to a JDK 17+ installation." >&2
  exit 1
fi

BT=""
if [[ -d "$SDK/build-tools/34.0.0" ]]; then
  BT="$SDK/build-tools/34.0.0"
else
  BT="$(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1 || true)"
  BT="${BT%/}"
fi
if [[ -z "$BT" || ! -x "$BT/aapt2" ]]; then
  echo "error: Android build-tools not found under $SDK/build-tools." >&2
  exit 1
fi

PLATFORM="$SDK/platforms/android-34/android.jar"
if [[ ! -f "$PLATFORM" ]]; then
  PLATFORM="$(ls "$SDK"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1 || true)"
fi
if [[ -z "$PLATFORM" || ! -f "$PLATFORM" ]]; then
  echo "error: Android platform android.jar not found under $SDK/platforms." >&2
  exit 1
fi

for tool in aapt2 d8 zipalign apksigner; do
  if [[ ! -x "$BT/$tool" ]]; then
    echo "error: missing $BT/$tool. Install build-tools;34.0.0." >&2
    exit 1
  fi
done
command -v python3 >/dev/null 2>&1 || {
  echo "error: python3 is required to add classes.dex to the APK." >&2
  exit 1
}

VERSION="$(node -p "require('./package.json').version")"
VERSION_CODE="$(node -p "const v=require('./package.json').version.split('.').map(Number); v[0]*10000+v[1]*100+v[2]")"
MIN_SDK=24
TARGET_SDK=34

# ---------------------------------------------------------------------------
# Build the web app and stage the Android project
# ---------------------------------------------------------------------------
echo "→ Building web app"
VITE_REMOTE_DATA="https://bashar-salman.github.io/aiwatch/data/" npm run build

BUILD_DIR="$ROOT/android-build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets"

echo "→ Staging assets and resources"
cp -a dist "$BUILD_DIR/assets/www"
cp -a packaging/android/res/. "$BUILD_DIR/res/"

echo "→ Compiling resources"
"$BT/aapt2" compile --dir "$BUILD_DIR/res" -o "$BUILD_DIR/res.zip"
"$BT/aapt2" link \
  -o "$BUILD_DIR/unsigned.apk" \
  -I "$PLATFORM" \
  --manifest packaging/android/AndroidManifest.xml \
  -R "$BUILD_DIR/res.zip" \
  --java "$BUILD_DIR/gen" \
  --auto-add-overlay \
  -A "$BUILD_DIR/assets" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION"

echo "→ Compiling Java sources"
mapfile -t SOURCES < <(find packaging/android/src "$BUILD_DIR/gen" -name '*.java' -print)
"$JAVAC" -source 8 -target 8 -Xlint:-options -parameters \
  -classpath "$PLATFORM" \
  -d "$BUILD_DIR/classes" \
  "${SOURCES[@]}"

echo "→ Dexing"
mapfile -t CLASSES < <(find "$BUILD_DIR/classes" -name '*.class' -print)
"$BT/d8" --release --min-api "$MIN_SDK" --lib "$PLATFORM" \
  --output "$BUILD_DIR/dex" "${CLASSES[@]}"
python3 - "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/dex/classes.dex" <<'PY'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, "a", zipfile.ZIP_DEFLATED) as archive:
    archive.write(dex, "classes.dex")
PY

# ---------------------------------------------------------------------------
# Align and sign
# ---------------------------------------------------------------------------
# A release keystore can be supplied through the environment; without one the
# build falls back to the public debug key and says so.
KEYSTORE="${AIWATCH_KEYSTORE:-packaging/android/aiwatch-debug.keystore}"
KEY_ALIAS="${AIWATCH_KEY_ALIAS:-aiwatch}"
STORE_PASS="${AIWATCH_KEYSTORE_PASS:-aiwatch}"
KEY_PASS="${AIWATCH_KEY_PASS:-$STORE_PASS}"

if [[ -n "${AIWATCH_KEYSTORE:-}" ]]; then
  [[ -f "$KEYSTORE" ]] || { echo "error: AIWATCH_KEYSTORE not found: $KEYSTORE" >&2; exit 1; }
  echo "→ Signing with the release keystore ($KEY_ALIAS)"
else
  echo "→ Signing with the bundled debug key (not for store distribution)"
fi

if [[ ! -f "$KEYSTORE" ]]; then
  echo "→ Creating debug keystore"
  "$KEYTOOL" -genkeypair \
    -keystore "$KEYSTORE" \
    -storepass "$STORE_PASS" \
    -keypass "$STORE_PASS" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=AIWatch Debug, O=AIWatch, C=SY"
fi

echo "→ Aligning"
"$BT/zipalign" -f -p 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

echo "→ Signing"
mkdir -p release
APK="release/AIWatch-${VERSION}.apk"
"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$STORE_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --min-sdk-version "$MIN_SDK" \
  --v4-signing-enabled false \
  --out "$APK" \
  "$BUILD_DIR/aligned.apk"

echo "→ Verifying"
"$BT/apksigner" verify --print-certs "$APK" | sed -n '1,6p'
"$BT/aapt2" dump badging "$APK" | sed -n '1,6p'

echo "✓ $APK ($(du -h "$APK" | cut -f1))"
