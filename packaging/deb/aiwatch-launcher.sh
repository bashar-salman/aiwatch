#!/bin/sh
# AIWatch launcher: serve the bundled app on loopback and open it in a
# standalone window (Chromium app mode) so it behaves like a desktop app.
#
# The origin must stay stable: localStorage is scoped to host and port, so a
# new port would silently reset the read state, the watchlist and the theme.
# The launcher therefore reuses a running AIWatch server instead of moving to
# the next free port.
set -eu

APP_DIR="/usr/lib/aiwatch"
APP_ROOT="$APP_DIR/app"
PORT="${AIWATCH_PORT:-4173}"
URL="http://127.0.0.1:$PORT/"

is_our_server() {
  python3 - "$1" <<'PY'
import json, sys, urllib.request

try:
    with urllib.request.urlopen(f"http://127.0.0.1:{sys.argv[1]}/__aiwatch", timeout=0.5) as reply:
        data = json.load(reply)
except Exception:
    raise SystemExit(1)
raise SystemExit(0 if data.get("app") == "aiwatch" else 1)
PY
}

port_free() {
  python3 - "$1" <<'PY'
import socket, sys

sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
try:
    sock.bind(("127.0.0.1", int(sys.argv[1])))
except OSError:
    raise SystemExit(1)
finally:
    sock.close()
PY
}

REUSE=0
if is_our_server "$PORT"; then
  REUSE=1
elif ! port_free "$PORT"; then
  # A server from an older AIWatch build holds the port and has no health
  # endpoint. Restart it on the same origin so stored state survives the
  # upgrade instead of moving to another port.
  if pgrep -f "$APP_DIR/server.py --root $APP_ROOT" >/dev/null 2>&1; then
    pkill -f "$APP_DIR/server.py --root $APP_ROOT" >/dev/null 2>&1 || true
    sleep 0.5
  fi
fi

if [ "$REUSE" -eq 0 ]; then
  while ! port_free "$PORT"; do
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
fi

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
  if [ "$REUSE" -eq 1 ]; then
    # Another instance owns the server and stops it when its windows close.
    exit 0
  fi
  # A second window is handed to the already-running profile and exits at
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
  [ "$REUSE" -eq 1 ] && exit 0
  wait "$SERVER_PID"
elif command -v sensible-browser >/dev/null 2>&1; then
  sensible-browser "$URL" >/dev/null 2>&1 || true
  [ "$REUSE" -eq 1 ] && exit 0
  wait "$SERVER_PID"
else
  echo "AIWatch is running at $URL"
  echo "Open that URL in your browser. Press Ctrl+C to stop."
  [ "$REUSE" -eq 1 ] && exit 0
  wait "$SERVER_PID"
fi
