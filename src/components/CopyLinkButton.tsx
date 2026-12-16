import { useState } from "react";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";

/** Copies the current URL (including filter query params) for sharing. */
export function CopyLinkButton() {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
    } catch {
      setState("error");
    }
    window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <button
      type="button"
      className="btn btn-small btn-ghost copy-link-btn"
      onClick={() => void copy()}
    >
      <Icon name={state === "copied" ? "check" : "share"} size={14} />
      {state === "copied"
        ? t("common.copied")
        : state === "error"
          ? t("common.copyFailed")
          : t("common.copyLink")}
    </button>
  );
}
