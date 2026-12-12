import { useMemo } from "react";
import {
  agentCapabilityLabels,
  agentCategories,
  agentDeploymentLabels,
  agents,
} from "../data/agents";
import { Directory, type DirectoryItem } from "../components/Directory";
import { useI18n } from "../i18n";

export function Agents() {
  const { t, locale } = useI18n();

  const items = useMemo<DirectoryItem[]>(
    () =>
      agents.map((agent) => ({
        id: agent.id,
        name: agent.name,
        vendor: agent.vendor,
        url: agent.url,
        license: agent.license,
        openSource: agent.openSource,
        category: agent.category,
        description: agent.description,
        meta: [agentDeploymentLabels[agent.deployment][locale]],
        tags: agent.capabilities.map((capability) => agentCapabilityLabels[capability][locale]),
        highlight: agent.highlight,
      })),
    [locale],
  );

  return (
    <Directory
      eyebrow={t("agents.eyebrow")}
      title={t("agents.title")}
      subtitle={t("agents.subtitle")}
      items={items}
      categories={agentCategories}
      searchPlaceholder={t("agents.search")}
      emptyLabel={t("directory.empty")}
      allLabel={t("directory.all")}
      countLabel={(n) => t("agents.count", { n })}
    />
  );
}
