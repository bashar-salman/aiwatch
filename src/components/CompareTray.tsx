import { useStoredState } from "../lib/storage";
import { useI18n } from "../i18n";
import { navigate, useRoute } from "../lib/router";
import { modelBySlug } from "../data/models";
import { Icon } from "./Icon";

export const COMPARE_KEY = "compareSlugs";
export const COMPARE_LIMIT = 4;

/** Persistent bottom tray that collects models picked for comparison. */
export function CompareTray() {
  const { t } = useI18n();
  const route = useRoute();
  const [stored, setStored] = useStoredState<string[]>(COMPARE_KEY, []);
  const slugs = stored.filter((slug) => !!modelBySlug(slug)).slice(0, COMPARE_LIMIT);

  if (route.path === "/compare" || slugs.length === 0) return null;
  const names = slugs.map((slug) => modelBySlug(slug)?.name ?? slug);

  return (
    <aside className="compare-tray" aria-label={t("compare.tray")}>
      <div className="compare-tray-info">
        <span className="compare-tray-badge">
          <Icon name="compare" size={14} />
          {t("compare.trayCount", { n: slugs.length })}
        </span>
        <span className="compare-tray-names">{names.join(" · ")}</span>
      </div>
      <div className="compare-tray-actions">
        <button
          className="btn btn-primary btn-small"
          onClick={() => navigate(`/compare?ids=${slugs.join(",")}`)}
        >
          {t("compare.trayOpen")}
        </button>
        <button
          className="icon-btn small"
          onClick={() => setStored([])}
          aria-label={t("compare.trayClear")}
          title={t("compare.trayClear")}
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </aside>
  );
}
