import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { useSync } from "../lib/sync";
import { Icon } from "./Icon";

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
  const hours = Math.round((Date.now() - time) / 3_600_000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (hours < 1)
    return format.format(-Math.max(1, Math.round((Date.now() - time) / 60_000)), "minute");
  if (hours < 48) return format.format(-hours, "hour");
  return format.format(-Math.round(hours / 24), "day");
}

export function ConnectionStatus() {
  const { t, locale } = useI18n();
  const { published } = useSync();
  const online = useOnline();
  const age = published ? ageLabel(published.manifest.generatedAt, locale) : null;

  const label = online
    ? age
      ? t("status.dataAge", { age })
      : t("status.dataPending")
    : age
      ? t("status.offline", { age })
      : t("status.offlineNoData");

  return (
    <span
      className={`conn-status${online ? "" : " offline"}`}
      role="status"
      aria-live="polite"
      title={online ? t("status.dataAgeTitle") : t("status.offlineTitle")}
    >
      <Icon name={online ? "clock" : "wifiOff"} size={14} />
      <span className="conn-status-label">{label}</span>
    </span>
  );
}
