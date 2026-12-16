#!/usr/bin/env python3
"""Tiny static server for the installed AIWatch desktop build.

Serves the Vite output from ``--root`` on the loopback interface only.
Hash routing means every unknown path can safely fall back to index.html.
"""

from __future__ import annotations

import argparse
import http.server
import os
import signal
import socketserver
import sys
from urllib.parse import unquote, urlparse

CSP = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "font-src 'self'; "
    "connect-src 'self' https://hn.algolia.com https://huggingface.co https://bashar-salman.github.io; "
    "object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
)


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "AIWatch/1.0"

    def __init__(self, *args, directory: str, **kwargs):
        super().__init__(*args, directory=directory, **kwargs)

    def do_GET(self) -> None:  # noqa: N802 (stdlib naming)
        parsed = urlparse(self.path)
        if parsed.path == "/__aiwatch":
            # Identity probe for the launcher. It lets a second launch reuse the
            # running server, so the origin (and localStorage) stays stable.
            body = b'{"app":"aiwatch","scheme":1}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        path = unquote(parsed.path)
        target = self.translate_path(path)
        if not os.path.exists(target) or os.path.isdir(target):
            self.path = "/index.html"
        super().do_GET()

    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", CSP)
        path = urlparse(self.path).path
        if path.startswith("/assets/") or path.endswith((".woff2", ".png", ".svg")):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt: str, *args) -> None:  # quieter logs
        sys.stderr.write("aiwatch-server: " + (fmt % args) + "\n")


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> int:
    parser = argparse.ArgumentParser(description="Serve the AIWatch desktop build.")
    parser.add_argument("--root", required=True, help="directory containing index.html")
    parser.add_argument("--port", type=int, default=4173, help="loopback port (default 4173)")
    parser.add_argument("--host", default="127.0.0.1", help="bind address (default loopback)")
    args = parser.parse_args()

    root = os.path.abspath(args.root)
    if not os.path.isfile(os.path.join(root, "index.html")):
        print(f"error: no index.html in {root}", file=sys.stderr)
        return 2

    def shutdown(_signum, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, shutdown)
    signal.signal(signal.SIGINT, shutdown)

    try:
        with Server((args.host, args.port), lambda *a, **kw: Handler(*a, directory=root, **kw)) as httpd:
            print(f"AIWatch serving {root} at http://{args.host}:{args.port}/", flush=True)
            httpd.serve_forever()
    except OSError as exc:
        print(f"error: cannot bind {args.host}:{args.port}: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
