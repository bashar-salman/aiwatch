#!/usr/bin/env node
/*
 * Serve the production build the way a static host does: gzip for text
 * assets, long-lived caching for hashed files, and an index.html fallback for
 * routes. Used by the Lighthouse gate so local scores match GitHub Pages
 * instead of an uncompressed dev server.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = join(process.cwd(), "dist");
const PORT = Number(process.env.PORT ?? 4183);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESS = new Set([".html", ".js", ".css", ".json", ".svg", ".xml", ".txt"]);

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://local").pathname);
  let file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (!existsSync(file) || statSync(file).isDirectory()) {
    // Directory routes (/agents) and trailing slashes serve their own shell,
    // mirroring GitHub Pages; unknown extensionless paths fall back to the SPA.
    const shell = join(file, "index.html");
    if (existsSync(shell)) {
      file = shell;
    } else if (extname(path)) {
      res.writeHead(404).end();
      return;
    } else {
      file = join(ROOT, "index.html");
    }
  }

  const ext = extname(file);
  const headers = {
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "cache-control": file.includes(`${sep}assets${sep}`)
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  };
  const shouldGzip = COMPRESS.has(ext) && /gzip/.test(req.headers["accept-encoding"] ?? "");
  headers.vary = "accept-encoding";
  if (shouldGzip) headers["content-encoding"] = "gzip";

  res.writeHead(200, headers);
  if (shouldGzip) {
    const chunks = [];
    const stream = createReadStream(file);
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => res.end(gzipSync(Buffer.concat(chunks))));
    stream.on("error", () => res.writeHead(500).end());
    return;
  }
  createReadStream(file).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`ready http://127.0.0.1:${PORT}`));
