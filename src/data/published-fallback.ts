import type { PublishedAlert, PublishedAlertKind } from "../lib/published";
import { changeEvents } from "./events";

/*
 * Bundled offline fallback. It is intentionally small, marked confidence C,
 * and only used when the published JSON cannot be fetched. The live pipeline
 * replaces it with sourced records once the app is online.
 */

function kindOf(type: (typeof changeEvents)[number]["type"]): PublishedAlertKind {
  if (type === "release" || type === "project") return "release";
  return "news";
}

export const bundledAlerts: PublishedAlert[] = changeEvents.slice(0, 10).map((event) => {
  const publishedAt = `${event.date}T00:00:00.000Z`;
  const sourceUrl = event.sourceUrl ?? "https://github.com/bashar-salman/aiwatch";
  return {
    id: `bundled:${event.id}`,
    kind: kindOf(event.type),
    title: event.title.en,
    url: sourceUrl,
    summary: event.detail.en,
    sourceId: "bundled",
    sourceName: event.sourceName ?? "AIWatch seed",
    publishedAt,
    tags: [event.type, event.magnitude],
    provenance: {
      sourceId: "bundled",
      sourceName: "AIWatch seed",
      sourceUrl,
      fetchedAt: publishedAt,
      verifiedAt: publishedAt,
      confidence: "C",
    },
  };
});
