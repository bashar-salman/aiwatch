/*
 * Local notifications for newly discovered updates.
 *
 * Everything stays on the device: there is no push service, no account and no
 * network call. The first run records the current ids as a baseline, then each
 * later sync can raise one system notification (if the user opted in) plus an
 * in-app notice.
 */

const ENABLED_KEY = "aiwatch.v1.notifyEnabled";
const NOTIFIED_KEY = "aiwatch.v1.notifiedAlerts";
const MAX_IDS = 300;
const MAX_AGE_MS = 14 * 86_400_000;

export interface AlertLike {
  id: string;
  title: string;
  url: string;
  createdAt: string;
}

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function readIds(): string[] | null {
  const store = storage();
  if (!store) return null;
  const raw = store.getItem(NOTIFIED_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : null;
  } catch {
    return null;
  }
}

function writeIds(ids: string[]) {
  storage()?.setItem(NOTIFIED_KEY, JSON.stringify(ids.slice(-MAX_IDS)));
}

export function notificationsSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    (window.isSecureContext || window.location.protocol === "https:")
  );
}

export function notificationPermission(): NotificationPermission | "unsupported" {
  if (!notificationsSupported()) return "unsupported";
  return Notification.permission;
}

export function notificationsEnabled(): boolean {
  return storage()?.getItem(ENABLED_KEY) === "1";
}

export function setNotificationsEnabled(enabled: boolean) {
  storage()?.setItem(ENABLED_KEY, enabled ? "1" : "0");
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Ids that are new, recent and not announced yet. Pure, so it is testable. */
export function selectUnnotified(
  items: AlertLike[],
  knownIds: string[],
  now = Date.now(),
): AlertLike[] {
  const known = new Set(knownIds);
  return items.filter((item) => {
    if (known.has(item.id)) return false;
    const time = Date.parse(item.createdAt);
    return Number.isFinite(time) && now - time <= MAX_AGE_MS;
  });
}

/**
 * Record the batch and notify if the user opted in. The first ever call only
 * records a baseline, so installing the app does not fire a burst of alerts.
 */
export function announceNewAlerts(items: AlertLike[]): { count: number; titles: string[] } {
  const store = storage();
  if (!store || items.length === 0) return { count: 0, titles: [] };

  const known = readIds();
  if (known === null) {
    writeIds(items.map((item) => item.id));
    return { count: 0, titles: [] };
  }

  const fresh = selectUnnotified(items, known);
  if (fresh.length === 0) return { count: 0, titles: [] };

  writeIds([...known, ...fresh.map((item) => item.id)]);
  const titles = fresh.slice(0, 3).map((item) => item.title);

  if (notificationsEnabled() && notificationPermission() === "granted") {
    try {
      const notification = new Notification(
        fresh.length === 1 ? fresh[0].title : `${fresh.length} new AIWatch updates`,
        {
          body: titles.join("\n"),
          tag: "aiwatch-updates",
          lang: "en",
        },
      );
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      /* notifications are a progressive enhancement */
    }
  }

  return { count: fresh.length, titles };
}
