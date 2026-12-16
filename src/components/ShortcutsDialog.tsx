import { useEffect } from "react";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";

const SHORTCUTS = [
  { keys: "Ctrl K", label: "shortcuts.search" },
  { keys: "?", label: "shortcuts.help" },
  { keys: "T", label: "shortcuts.theme" },
  { keys: "L", label: "shortcuts.language" },
  { keys: "S", label: "shortcuts.sync" },
  { keys: "Esc", label: "shortcuts.close" },
] as const;

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="search-overlay shortcuts-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t("shortcuts.title")}
    >
      <button className="search-backdrop" aria-label={t("common.close")} onClick={onClose} />
      <div className="search-panel shortcuts-panel">
        <div className="search-input-row">
          <Icon name="info" size={18} />
          <strong>{t("shortcuts.title")}</strong>
          <button className="icon-btn small" onClick={onClose} aria-label={t("common.close")}>
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <div className="shortcut-row" key={item.keys}>
              <span>{t(item.label)}</span>
              <kbd>{item.keys}</kbd>
            </div>
          ))}
        </div>
        <div className="search-footer">
          <span>{t("shortcuts.hint")}</span>
          <span className="muted">AIWatch</span>
        </div>
      </div>
    </div>
  );
}
