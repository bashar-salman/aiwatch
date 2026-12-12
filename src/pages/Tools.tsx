import { useMemo } from "react";
import { toolCategories, tools } from "../data/tools";
import { Directory, type DirectoryItem } from "../components/Directory";
import { useI18n } from "../i18n";

export function Tools() {
  const { t } = useI18n();

  const items = useMemo<DirectoryItem[]>(
    () =>
      tools.map((tool) => ({
        id: tool.id,
        name: tool.name,
        vendor: tool.vendor,
        url: tool.url,
        license: tool.license,
        openSource: tool.openSource,
        category: tool.category,
        description: tool.description,
        meta: [],
        tags: tool.tags,
        highlight: tool.highlight,
      })),
    [],
  );

  return (
    <Directory
      eyebrow={t("tools.eyebrow")}
      title={t("tools.title")}
      subtitle={t("tools.subtitle")}
      items={items}
      categories={toolCategories}
      searchPlaceholder={t("tools.search")}
      emptyLabel={t("directory.empty")}
      allLabel={t("directory.all")}
      countLabel={(n) => t("tools.count", { n })}
    />
  );
}
