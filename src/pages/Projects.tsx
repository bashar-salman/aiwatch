import { useMemo } from "react";
import { projectCategories, projects } from "../data/projects";
import { Directory, type DirectoryItem } from "../components/Directory";
import { useI18n } from "../i18n";

export function Projects() {
  const { t } = useI18n();

  const items = useMemo<DirectoryItem[]>(
    () =>
      projects.map((project) => ({
        id: project.id,
        name: project.name,
        vendor: project.vendor,
        url: project.url,
        license: project.license,
        openSource: project.openSource,
        category: project.category,
        description: project.description,
        meta: [project.repo],
        tags: [],
        highlight: project.highlight,
      })),
    [],
  );

  return (
    <Directory
      eyebrow={t("projects.eyebrow")}
      title={t("projects.title")}
      subtitle={t("projects.subtitle")}
      items={items}
      categories={projectCategories}
      searchPlaceholder={t("projects.search")}
      emptyLabel={t("directory.empty")}
      allLabel={t("directory.all")}
      countLabel={(n) => t("projects.count", { n })}
    />
  );
}
