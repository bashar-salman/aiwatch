import { useRef, useState } from "react";
import { useI18n } from "../i18n";
import { useTheme, type Theme } from "../lib/theme";
import { STORAGE_PREFIX, clearAllLocalData } from "../lib/storage";
import {
  notificationsEnabled,
  notificationsSupported,
  requestNotificationPermission,
  setNotificationsEnabled,
} from "../lib/alertNotifications";
import { Icon } from "../components/Icon";
import { Badge, PageHeader, SectionHeading } from "../components/ui";
import { applyWebUpdate, checkForUpdate, type UpdateResult } from "../lib/updates";

interface Snapshot {
  app: "AIWatch";
  version: number;
  exportedAt: string;
  data: Record<string, unknown>;
}

function collectLocalData(): Snapshot {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
    try {
      data[key.slice(STORAGE_PREFIX.length)] = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      data[key.slice(STORAGE_PREFIX.length)] = localStorage.getItem(key);
    }
  }
  return { app: "AIWatch", version: 1, exportedAt: new Date().toISOString(), data };
}

function download(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function Settings() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [notify, setNotify] = useState(() => notificationsEnabled());
  const [notifyMessage, setNotifyMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [update, setUpdate] = useState<
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "current"; version: string }
    | { kind: "available"; result: UpdateResult }
    | { kind: "error" }
  >({ kind: "idle" });

  const checkUpdates = async () => {
    setUpdate({ kind: "checking" });
    try {
      const result = await checkForUpdate();
      setUpdate(
        result.available
          ? { kind: "available", result }
          : { kind: "current", version: result.current },
      );
    } catch {
      setUpdate({ kind: "error" });
    }
  };

  const toggleNotify = async () => {
    if (notify) {
      setNotificationsEnabled(false);
      setNotify(false);
      setNotifyMessage(t("notify.off"));
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission === "granted") {
      setNotificationsEnabled(true);
      setNotify(true);
      setNotifyMessage(t("notify.on"));
    } else if (permission === "denied") {
      setNotifyMessage(t("notify.blocked"));
    } else if (permission === "unsupported") {
      setNotifyMessage(t("notify.unsupported"));
    }
  };

  const flash = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(null), 2800);
  };

  const onExport = () => {
    const snapshot = collectLocalData();
    download(
      `aiwatch-data-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(snapshot, null, 2),
    );
  };

  const onImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Snapshot;
      if (
        !parsed ||
        parsed.app !== "AIWatch" ||
        typeof parsed.data !== "object" ||
        parsed.data === null
      ) {
        throw new Error("invalid");
      }
      Object.entries(parsed.data).forEach(([key, value]) => {
        localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      });
      window.dispatchEvent(new CustomEvent("aiwatch:storage", { detail: "*" }));
      flash(t("settings.imported"));
      window.setTimeout(() => window.location.reload(), 700);
    } catch {
      flash(t("settings.importError"));
    }
  };

  const onReset = () => {
    clearAllLocalData();
    flash(t("settings.resetDone"));
    window.setTimeout(() => window.location.reload(), 700);
  };

  const themes: Array<{ id: Theme; label: string; icon: "moon" | "sun" | "monitor" }> = [
    { id: "dark", label: t("settings.dark"), icon: "moon" },
    { id: "light", label: t("settings.light"), icon: "sun" },
    { id: "system", label: t("settings.system"), icon: "monitor" },
  ];

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow={t("nav.settings")}
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
      />

      {message && (
        <div className="toast-inline">
          <Icon name="checkCircle" size={16} /> {message}
        </div>
      )}

      <section className="section card settings-card">
        <SectionHeading title={t("settings.language")} subtitle={t("settings.rtlNote")} />
        <div className="segmented language-segmented">
          <button
            className={locale === "en" ? "active" : ""}
            onClick={() => setLocale("en")}
            lang="en"
          >
            <Icon name="globe" size={16} /> {t("settings.english")}
          </button>
          <button
            className={locale === "ar" ? "active" : ""}
            onClick={() => setLocale("ar")}
            lang="ar"
          >
            <Icon name="globe" size={16} /> {t("settings.arabic")}
          </button>
        </div>
      </section>

      <section className="section card settings-card">
        <SectionHeading title={t("settings.theme")} subtitle={t("settings.appearance")} />
        <div className="theme-grid">
          {themes.map((item) => (
            <button
              key={item.id}
              className={`theme-option card${theme === item.id ? " active" : ""}`}
              onClick={() => setTheme(item.id)}
              aria-pressed={theme === item.id}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
              {theme === item.id && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      </section>

      <section className="section card settings-card">
        <SectionHeading title={t("notify.title")} subtitle={t("notify.desc")} />
        {notificationsSupported() ? (
          <>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={notify}
                onChange={() => void toggleNotify()}
                aria-describedby="notify-note"
              />
              <span>{t("notify.toggle")}</span>
            </label>
            <p id="notify-note" className="inline-note">
              <Icon name="info" size={14} /> {notifyMessage ?? t("notify.hint")}
            </p>
          </>
        ) : (
          <p className="inline-note">
            <Icon name="info" size={14} /> {t("notify.unsupported")}
          </p>
        )}
      </section>

      <section className="section card settings-card">
        <SectionHeading title={t("settings.data")} subtitle={t("settings.resetHint")} />
        <div className="settings-actions">
          <button className="btn btn-ghost" onClick={onExport}>
            <Icon name="download" size={16} /> {t("settings.exportData")}
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            <Icon name="database" size={16} /> {t("settings.importData")}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onImport(file);
              event.target.value = "";
            }}
          />
          {!confirmReset ? (
            <button className="btn btn-ghost danger-text" onClick={() => setConfirmReset(true)}>
              <Icon name="trash" size={16} /> {t("settings.resetData")}
            </button>
          ) : (
            <div className="confirm-row">
              <span>{t("settings.resetHint")}</span>
              <button className="btn btn-danger btn-small" onClick={onReset}>
                <Icon name="check" size={15} /> {t("common.confirm")}
              </button>
              <button className="btn btn-ghost btn-small" onClick={() => setConfirmReset(false)}>
                {t("common.cancel")}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="section card settings-card">
        <SectionHeading title={t("settings.aboutApp")} />
        <div className="summary-grid">
          <div>
            <span>{t("settings.version")}</span>
            <strong>{__APP_VERSION__}</strong>
          </div>
          <div>
            <span>{t("common.language")}</span>
            <strong>{locale === "ar" ? "العربية (RTL)" : "English (LTR)"}</strong>
          </div>
          <div>
            <span>{t("settings.theme")}</span>
            <strong>{theme}</strong>
          </div>
          <div>
            <span>{t("about.licenseTitle")}</span>
            <strong>MIT</strong>
          </div>
        </div>
        <div className="badge-row">
          <Badge tone="violet">{t("footer.madeBy")}</Badge>
          <a className="badge badge-blue" href="mailto:bashar.a.salman@outlook.com">
            bashar.a.salman@outlook.com
          </a>
        </div>
        <p className="note-line muted">{t("settings.storageNote")}</p>
      </section>

      <section className="section card settings-card">
        <SectionHeading title={t("settings.updates")} subtitle={t("settings.updatesHint")} />
        <div className="update-row">
          <button
            className="btn btn-primary btn-small"
            onClick={() => void checkUpdates()}
            disabled={update.kind === "checking"}
          >
            <Icon name="refresh" size={14} />
            {update.kind === "checking" ? t("settings.checking") : t("settings.checkUpdates")}
          </button>
          <span className="update-status" role="status" aria-live="polite">
            {update.kind === "current" && t("settings.upToDate", { version: update.version })}
            {update.kind === "error" && t("settings.updateError")}
            {update.kind === "available" &&
              t("settings.updateAvailable", { version: update.result.latest })}
          </span>
          {update.kind === "available" &&
            (update.result.install.kind === "reload" ? (
              <button className="btn btn-primary btn-small" onClick={() => void applyWebUpdate()}>
                {t("settings.installUpdate")}
              </button>
            ) : (
              <a
                className="btn btn-primary btn-small"
                href={update.result.install.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t("settings.downloadUpdate")}
              </a>
            ))}
          {update.kind === "available" && (
            <a
              className="text-link"
              href={update.result.notesUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              {t("settings.releaseNotes")}
            </a>
          )}
        </div>
        <p className="note-line muted">{t("settings.updateHint")}</p>
      </section>
    </div>
  );
}
