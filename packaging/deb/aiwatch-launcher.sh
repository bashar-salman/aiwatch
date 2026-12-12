#!/bin/sh
# AIWatch launcher: serve the bundled app on loopback and open it in a
# standalone window (Chromium app mode) so it behaves like a desktop app.
set -eu

APP_DIR="/usr/lib/aiwatch"
APP_ROOT="$APP_DIR/app"
PORT="${AIWATCH_PORT:-4173}"

# Pick a free port starting at 4173.
while ! python3 - "$PORT" <<'PY'
import socket, sys
port = int(sys.argv[1])
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
try:
    s.bind(("127.0.0.1", port))
except OSError:
    raise SystemExit(1)
finally:
    s.close()
PY
do
  PORT=$((PORT + 1))
  if [ "$PORT" -gt 4300 ]; then
    echo "AIWatch: no free port between 4173 and 4300" >&2
    exit 1
  fi
done
URL="http://127.0.0.1:$PORT/"

python3 "$APP_DIR/server.py" --root "$APP_ROOT" --port "$PORT" &
SERVER_PID=$!

cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
}
trap cleanup INT TERM HUP EXIT

# Wait until the server answers (max ~5s).
python3 - "$PORT" <<'PY' || true
import sys, time, urllib.request
port = int(sys.argv[1])
for _ in range(50):
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=0.3).read(1)
        break
    except Exception:
        time.sleep(0.1)
PY

PROFILE="${XDG_DATA_HOME:-$HOME/.local/share}/aiwatch/browser"
mkdir -p "$PROFILE"
chmod 700 "$PROFILE" 2>/dev/null || true

# Chromium-family browsers can run the app in its own window, without tabs,
# an address bar or a browser menu.
launch_window() {
  for browser in brave-browser google-chrome-stable google-chrome chromium \
    chromium-browser microsoft-edge vivaldi-stable; do
    command -v "$browser" >/dev/null 2>&1 || continue
    "$browser" \
      --app="$URL" \
      --class=AIWatch \
      --user-data-dir="$PROFILE" \
      --window-size=1280,820 \
      --no-first-run \
      --no-default-browser-check \
      --disable-background-mode \
      --disable-features=Translate \
      >/dev/null 2>&1 &
    BROWSER_PID=$!
    return 0
  done
  return 1
}

if launch_window; then
  # A second launch is handed to the already-running profile and exits at
  # once; keep serving while any process still uses this profile.
  while kill -0 "$BROWSER_PID" 2>/dev/null; do
    sleep 2
  done
  if command -v pgrep >/dev/null 2>&1; then
    while pgrep -f -- "--user-data-dir=$PROFILE" >/dev/null 2>&1; do
      sleep 2
    done
  fi
elif command -v xdg-open >/dev/null 2>&1; then
  echo "AIWatch: no Chromium-based browser found; opening the default browser." >&2
  echo "Install brave-browser, chromium or google-chrome for a standalone window." >&2
  xdg-open "$URL" >/dev/null 2>&1 || true
  wait "$SERVER_PID"
elif command -v sensible-browser >/dev/null 2>&1; then
  sensible-browser "$URL" >/dev/null 2>&1 || true
  wait "$SERVER_PID"
else
  echo "AIWatch is running at $URL"
  echo "Open that URL in your browser. Press Ctrl+C to stop."
  wait "$SERVER_PID"
fi
