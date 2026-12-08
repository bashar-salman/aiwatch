#!/bin/sh
# AIWatch launcher: serve the bundled app on loopback and open a browser.
set -eu

APP_DIR="/usr/lib/aiwatch"
APP_ROOT="$APP_DIR/app"
PORT="${AIWATCH_PORT:-4173}"
URL="http://127.0.0.1:$PORT/"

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

# Wait until the server answers (max ~5s), then open the browser.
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

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 || true
elif command -v sensible-browser >/dev/null 2>&1; then
  sensible-browser "$URL" >/dev/null 2>&1 || true
else
  echo "AIWatch is running at $URL"
  echo "Open that URL in your browser. Press Ctrl+C to stop."
fi

wait "$SERVER_PID"
