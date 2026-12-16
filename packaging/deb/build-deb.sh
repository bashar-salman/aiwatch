#!/usr/bin/env bash
# Build a Debian/Ubuntu package for AIWatch.
# Output: release/aiwatch_<version>_<arch>.deb
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

command -v dpkg-deb >/dev/null 2>&1 || {
  echo "error: dpkg-deb is required (apt install dpkg)" >&2
  exit 1
}

VERSION="$(node -p "require('./package.json').version")"
ARCH="$(dpkg --print-architecture)"
NAME="aiwatch_${VERSION}_${ARCH}"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

echo "→ Building web app"
VITE_REMOTE_DATA="https://bashar-salman.github.io/aiwatch/data/" npm run build

echo "→ Staging package"
mkdir -p \
  "$STAGE/DEBIAN" \
  "$STAGE/usr/lib/aiwatch/app" \
  "$STAGE/usr/bin" \
  "$STAGE/usr/share/applications" \
  "$STAGE/usr/share/icons/hicolor/512x512/apps" \
  "$STAGE/usr/share/icons/hicolor/192x192/apps" \
  "$STAGE/usr/share/doc/aiwatch"

cp -a dist/. "$STAGE/usr/lib/aiwatch/app/"
install -m 0755 packaging/deb/server.py "$STAGE/usr/lib/aiwatch/server.py"
install -m 0755 packaging/deb/aiwatch-launcher.sh "$STAGE/usr/bin/aiwatch"
install -m 0644 packaging/deb/aiwatch.desktop "$STAGE/usr/share/applications/aiwatch.desktop"
install -m 0644 public/icon-512.png "$STAGE/usr/share/icons/hicolor/512x512/apps/aiwatch.png"
install -m 0644 public/icon-192.png "$STAGE/usr/share/icons/hicolor/192x192/apps/aiwatch.png"

install -m 0644 README.md LICENSE CONTRIBUTING.md NOTICE "$STAGE/usr/share/doc/aiwatch/"
install -m 0644 public/docs/AIWatch-User-Guide-EN.pdf public/docs/AIWatch-User-Guide-AR.pdf "$STAGE/usr/share/doc/aiwatch/"
install -m 0644 packaging/deb/copyright "$STAGE/usr/share/doc/aiwatch/copyright"
gzip -9n -c packaging/deb/changelog > "$STAGE/usr/share/doc/aiwatch/changelog.Debian.gz"
chmod 0644 "$STAGE/usr/share/doc/aiwatch/changelog.Debian.gz"

SIZE="$(du -sk --exclude=DEBIAN "$STAGE" | cut -f1)"
sed -e "s/__VERSION__/${VERSION}/g" \
    -e "s/__ARCH__/${ARCH}/g" \
    -e "s/__SIZE__/${SIZE}/g" \
    packaging/deb/control.template > "$STAGE/DEBIAN/control"
install -m 0755 packaging/deb/postinst "$STAGE/DEBIAN/postinst"
install -m 0755 packaging/deb/postrm "$STAGE/DEBIAN/postrm"

mkdir -p release
echo "→ Building $NAME.deb"
dpkg-deb --build --root-owner-group "$STAGE" "release/${NAME}.deb"

echo "✓ release/${NAME}.deb"
dpkg-deb --info "release/${NAME}.deb" | sed -n '1,20p'
