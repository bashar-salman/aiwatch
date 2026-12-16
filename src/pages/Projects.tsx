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
      note={
        <aside className="lowvram-note card">
          <h2>{t("projects.lowVramTitle")}</h2>
          <div className="lowvram-grid">
            <div>
              <strong>{t("projects.lowVram1Title")}</strong>
              <p>{t("projects.lowVram1Body")}</p>
            </div>
            <div>
              <strong>{t("projects.lowVram2Title")}</strong>
              <p>{t("projects.lowVram2Body")}</p>
            </div>
            <div>
              <strong>{t("projects.lowVram3Title")}</strong>
              <p>{t("projects.lowVram3Body")}</p>
            </div>
            <div>
              <strong>{t("projects.lowVram4Title")}</strong>
              <p>{t("projects.lowVram4Body")}</p>
            </div>
          </div>
        </aside>
      }
    />
  );
}
