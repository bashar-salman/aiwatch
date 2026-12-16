import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { useSync } from "../lib/sync";

/*
 * A small, always-visible answer to two questions: are we offline, and how
 * old is the snapshot we are reading? Both come from state already in the app;
 * no extra request is made.
 */
function useOnline(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return online;
}

function ageLabel(iso: string, locale: "en" | "ar"): string | null {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  const diff = Date.now() - time;
  const minutes = Math.max(1, Math.round(diff / 60_000));
  const hours = Math.round(diff / 3_600_000);
  const days = Math.round(diff / 86_400_000);

  const value = minutes < 60 ? -minutes : hours < 48 ? -hours : -days;
  const unit = minutes < 60 ? "minute" : hours < 48 ? "hour" : "day";

  try {
    if (typeof Intl !== "undefined" && typeof Intl.RelativeTimeFormat === "function") {
      return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(value, unit);
    }
  } catch {
    /* older WebView: fall through to the plain form */
  }

  const n = Math.abs(value);
  if (locale === "ar") {
    return unit === "day" ? `قبل ${n} يوم` : unit === "hour" ? `قبل ${n} ساعة` : `قبل ${n} دقيقة`;
  }
  return unit === "day" ? `${n}d ago` : unit === "hour" ? `${n}h ago` : `${n}m ago`;
}

export function ConnectionStatus() {
  const { t, locale } = useI18n();
  const { published } = useSync();
  const online = useOnline();
  const age = published ? ageLabel(published.manifest.generatedAt, locale) : null;
  const stale = published?.stale ?? false;
  const exactTime = published
    ? new Date(published.manifest.generatedAt).toLocaleString(locale === "ar" ? "ar" : "en", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  const label = online
    ? age
      ? t("status.dataAge", { age })
      : t("status.dataPending")
    : age
      ? t("status.offline", { age })
      : t("status.offlineNoData");

  const sub = online
    ? age
      ? t("status.synced", { age })
      : t("status.dataPending")
    : age
      ? t("status.dataAge", { age })
      : t("status.offlineNoData");

  return (
    <span
      className={`conn-status${online ? "" : " offline"}${stale ? " stale" : ""}`}
      role="status"
      aria-live="polite"
      title={
        online
          ? `${t("status.dataAgeTitle")}${exactTime ? ` · ${exactTime}` : ""}`
          : t("status.offlineTitle")
      }
    >
      <span
        className={`conn-dot${online ? (stale ? " stale" : " fresh") : " offline"}`}
        aria-hidden="true"
      />
      <span className="conn-status-text">
        <strong>
          {online ? (stale ? t("status.stale") : t("status.healthy")) : t("status.offlineShort")}
        </strong>
        <span className="conn-status-sub">{sub}</span>
      </span>
    </span>
  );
}
