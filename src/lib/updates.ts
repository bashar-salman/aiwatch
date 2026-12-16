/*
 * Update checks against the published version.json. The site is also the
 * release channel for packaged builds, which fetch it cross-origin (Pages
 * sends Access-Control-Allow-Origin: *).
 */
const SITE_DATA = "https://bashar-salman.github.io/aiwatch/";
const RELEASES = "https://github.com/bashar-salman/aiwatch/releases";
const VERSION_PATTERN = /^\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$/;

export interface UpdateResult {
  current: string;
  latest: string;
  available: boolean;
  notesUrl: string;
  install: { kind: "reload" } | { kind: "download"; href: string };
}

export function compareVersions(a: string, b: string): number {
  const parse = (value: string) =>
    value
      .replace(/^v/, "")
      .split(/[.-]/)
      .slice(0, 3)
      .map((part) => Number.parseInt(part, 10) || 0);
  const left = parse(a);
  const right = parse(b);
  for (let index = 0; index < 3; index += 1) {
    if ((left[index] ?? 0) !== (right[index] ?? 0)) {
      return (left[index] ?? 0) > (right[index] ?? 0) ? 1 : -1;
    }
  }
  return 0;
}

/**
 * Packaged builds point VITE_REMOTE_DATA at the published data directory
 * (…/aiwatch/data/), but version.json sits at the site root, so drop a
 * trailing "data" segment before resolving.
 */
export function resolveVersionEndpoint(remote: string | undefined, origin: string): string {
  const base = new URL(remote?.trim() || SITE_DATA, origin);
  base.pathname = base.pathname.replace(/\/data\/?$/, "/");
  return new URL("version.json", base).href;
}

export function versionEndpoint(): string {
  return resolveVersionEndpoint(
    import.meta.env.VITE_REMOTE_DATA as string | undefined,
    window.location.origin,
  );
}

function isPackaged(): boolean {
  const host = window.location.hostname;
  return (
    host === "127.0.0.1" ||
    host === "localhost" ||
    window.location.protocol === "file:" ||
    "__TAURI_INTERNALS__" in window
  );
}

export function installerUrl(version: string): string | null {
  if (!isPackaged() || !VERSION_PATTERN.test(version)) return null;
  const agent = navigator.userAgent;
  if (/Android/i.test(agent)) {
    return `${RELEASES}/download/v${version}/AIWatch-${version}.apk`;
  }
  if (/Windows/i.test(agent)) {
    return `${RELEASES}/download/v${version}/AIWatch_${version}_x64-setup.exe`;
  }
  return `${RELEASES}/download/v${version}/aiwatch_${version}_amd64.deb`;
}

export async function checkForUpdate(): Promise<UpdateResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    // Fall back to the site root when the configured data path is stale.
    const candidates = [...new Set([versionEndpoint(), new URL("version.json", SITE_DATA).href])];
    let latest = "";
    let failure: unknown = new Error("no version endpoint");
    for (const url of candidates) {
      try {
        const response = await fetch(`${url}?t=${Date.now()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = (await response.json()) as { version?: unknown };
        const value = typeof payload.version === "string" ? payload.version.trim() : "";
        if (!VERSION_PATTERN.test(value)) throw new Error("invalid version payload");
        latest = value;
        break;
      } catch (error) {
        failure = error;
      }
    }
    if (!latest) throw failure;
    const current = __APP_VERSION__;
    const available = compareVersions(latest, current) > 0;
    const href = installerUrl(latest);
    return {
      current,
      latest,
      available,
      notesUrl: `${RELEASES}/tag/v${latest}`,
      install: href ? { kind: "download", href } : { kind: "reload" },
    };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Web/PWA: refresh the service worker and reload onto the new build. */
export async function applyWebUpdate(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    await registration?.update();
  } catch {
    /* reload still picks up the network-first navigation */
  }
  window.location.reload();
}
