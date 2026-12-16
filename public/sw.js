/* AIWatch offline shell.
 * Installs with the app shell and the published JSON snapshot, so a cold
 * offline start still has data. Same-origin assets are cache-first with a
 * background refresh; published data is network-first so a fresh snapshot
 * wins, falling back to the cached copy. Live API calls (Hacker News,
 * Hugging Face) always go to the network and are never cached here.
 */
const CACHE = "aiwatch-shell-v7";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
];
// Generated names are stable, so they can be precached without a manifest.
const DATA = [
  "./data/alerts.json",
  "./data/models.json",
  "./data/stories.json",
  "./data/releases.json",
  "./data/security.json",
  "./data/measurements.json",
  "./data/calibration.json",
  "./data/manifest.json",
  "./data/status.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // One missing document must not break the whole install.
      .then((cache) => Promise.allSettled([...SHELL, ...DATA].map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function put(request, response) {
  if (!response || !response.ok) return;
  const copy = response.clone();
  caches
    .open(CACHE)
    .then((cache) => cache.put(request, copy))
    .catch(() => undefined);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigations are network-first so a reinstalled build is visible on the next
  // reload; the cached shell still covers a cold offline start.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          put(request, response);
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match("./index.html"))),
    );
    return;
  }

  if (/\/data\/[^/]+\.json$/.test(url.pathname) || /\/version\.json$/.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          put(request, response);
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          put(request, response);
          return response;
        })
        .catch(() => {
          if (cached) return cached;
          // A deep link must still land on the app shell when offline.
          return request.mode === "navigate" ? caches.match("./index.html") : undefined;
        });

      return cached || network;
    }),
  );
});
