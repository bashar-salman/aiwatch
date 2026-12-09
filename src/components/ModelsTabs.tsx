import { models } from "../data/models";
import { securityEntries } from "../data/security";
import { useI18n } from "../i18n";
import { Link } from "../lib/router";
import { Icon, type IconName } from "./Icon";

interface Tab {
  to: string;
  key: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  icon: IconName;
  count: number;
}

const openModels = models.filter((model) => model.openness === "open_weights");

const TABS: Tab[] = [
  { to: "/models", key: "modelsTab.registry", icon: "models", count: models.length },
  { to: "/models/local", key: "modelsTab.local", icon: "download", count: openModels.length },
  { to: "/models/quantized", key: "modelsTab.quantized", icon: "layers", count: openModels.length },
  { to: "/models/cyber", key: "modelsTab.cyber", icon: "shield", count: securityEntries.length },
];

export function ModelsTabs({ active }: { active: "registry" | "local" | "quantized" | "cyber" }) {
  const { t } = useI18n();

  return (
    <nav className="models-tabs" aria-label={t("models.tabs")}>
      {TABS.map((tab) => {
        const isActive =
          (active === "registry" && tab.to === "/models") ||
          (active !== "registry" && tab.to === `/models/${active}`);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={`models-tab${isActive ? " active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon name={tab.icon} size={15} />
            <span>{t(tab.key)}</span>
            <span className="models-tab-count">{tab.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}
