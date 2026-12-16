import {
  AI_ADVISORY_PATTERN,
  MAX_ITEMS,
  RETENTION_DAYS,
  SCHEMA_VERSION,
  STALE_AFTER_HOURS,
} from "./config.mjs";
import {
  categoryTags,
  clip,
  dedupeById,
  hostOf,
  isHttpUrl,
  isRecent,
  parseTime,
  plainText,
  severity,
  sortByDateDesc,
  toIso,
  uniqueTags,
} from "./util.mjs";

/*
 * Normalizers are pure functions. Tests feed them fixtures, while the live
 * pipeline feeds them public API responses. Every record gets a provenance
 * block so the UI can always answer "where did this come from?".
 */

function provenance({ sourceId, sourceName, sourceUrl, confidence, fetchedAt, verifiedAt }) {
  return {
    sourceId,
    sourceName,
    sourceUrl,
    fetchedAt,
    verifiedAt,
    confidence,
  };
}

function looksLikeAdapter(model) {
  if (model.library_name === "peft") return true;
  const tags = (model.tags ?? []).map((tag) => String(tag).toLowerCase());
  return tags.some(
    (tag) =>
      tag === "lora" ||
      tag === "qlora" ||
      tag === "adapter" ||
      tag === "peft" ||
      tag.includes("lora") ||
      tag.includes("adapter"),
  );
}

export function normalizeModels(raw, ctx, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const models = [];

  for (const item of raw) {
    const id = item?.id ?? item?.modelId;
    if (!id || seen.has(id) || looksLikeAdapter(item)) continue;
    const createdAt = toIso(item.createdAt, ctx.fetchedAt);
    if (!isRecent(createdAt, RETENTION_DAYS.models, now)) continue;
    seen.add(id);

    models.push({
      id,
      url: `https://huggingface.co/${id}`,
      createdAt,
      likes: Math.max(0, Number(item.likes) || 0),
      downloads: Math.max(0, Number(item.downloads) || 0),
      pipeline: clip(item.pipeline_tag || "text-generation", 80),
      tags: categoryTags(item),
      provenance: provenance({
        sourceId: "huggingface",
        sourceName: "Hugging Face",
        sourceUrl: `https://huggingface.co/${id}`,
        confidence: "A",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }

  return sortByDateDesc(dedupeById(models), "createdAt").slice(0, MAX_ITEMS.models);
}

export function normalizeStories(raw, ctx, now = Date.now()) {
  const hits = Array.isArray(raw) ? raw : (raw?.hits ?? []);
  const stories = [];

  for (const hit of hits) {
    const title = String(hit?.title ?? "").trim();
    if (!title) continue;
    const id = String(hit.objectID ?? hit.objectId ?? "");
    if (!id) continue;
    const createdAt = toIso(
      hit.created_at ??
        (Number.isFinite(hit.created_at_i) ? new Date(hit.created_at_i * 1000).toISOString() : ""),
      ctx.fetchedAt,
    );
    if (!isRecent(createdAt, RETENTION_DAYS.stories, now)) continue;
    const url = isHttpUrl(hit.url) ? hit.url : `https://news.ycombinator.com/item?id=${id}`;

    stories.push({
      id,
      title: plainText(title, 400),
      url,
      host: hostOf(url),
      points: Math.max(0, Number(hit.points) || 0),
      comments: Math.max(0, Number(hit.num_comments) || 0),
      author: clip(hit.author || "unknown", 80),
      createdAt,
      provenance: provenance({
        sourceId: "hacker-news",
        sourceName: "Hacker News",
        sourceUrl: `https://news.ycombinator.com/item?id=${id}`,
        confidence: "B",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }

  return sortByDateDesc(dedupeById(stories), "createdAt").slice(0, MAX_ITEMS.stories);
}

/*
 * Discovery stories come from GitHub's search API: newly created AI projects,
 * fresh repositories in local-inference topics, and "good first issue" work.
 * They reuse the story shape so the Newsroom and alerts need no extra model.
 */
export function normalizeDiscovery(repos, ctx, label, now = Date.now()) {
  const stories = [];
  for (const repo of Array.isArray(repos) ? repos : []) {
    const full = String(repo?.full_name ?? "").trim();
    if (!full) continue;
    const url = isHttpUrl(repo.html_url) ? repo.html_url : `https://github.com/${full}`;
    const createdAt = toIso(repo.pushed_at ?? repo.updated_at ?? repo.created_at, ctx.fetchedAt);
    if (!isRecent(createdAt, RETENTION_DAYS.stories, now)) continue;
    const description = plainText(repo.description ?? "", 200);
    stories.push({
      id: `gh:${full}`,
      title: plainText(description ? `${full} — ${description}` : full, 400),
      url,
      host: label,
      points: Math.max(0, Number(repo.stargazers_count) || 0),
      comments: 0,
      author: clip(repo.owner?.login ?? "unknown", 80),
      createdAt,
      provenance: provenance({
        sourceId: "github-discovery",
        sourceName: label,
        sourceUrl: url,
        confidence: "B",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }
  return dedupeById(stories);
}

/*
 * Good First Issue is an issue feed, not a repository feed: GitHub search does
 * not accept topic qualifiers on issues, so the AI filter runs locally over
 * the newest beginner-friendly issues.
 */
const AI_TERM =
  /(?<![a-z0-9])(ai|llm|llms|ml|model|models|agent|agents|neural|inference|pytorch|tensorflow|tensor|quantization|quantized|embedding|embeddings|rag|openai|huggingface|transformer|transformers|genai|nlp|diffusion|vllm|ollama|langchain|machine-learning|deep-learning)(?![a-z0-9])/;

const looksLikeAi = (text) => AI_TERM.test(String(text).toLowerCase());

export function normalizeGoodFirstIssues(issues, ctx, now = Date.now()) {
  const items = [];
  for (const issue of Array.isArray(issues) ? issues : []) {
    const repo = String(issue?.repository_url ?? "")
      .split("/")
      .slice(-2)
      .join("/");
    const title = String(issue?.title ?? "").trim();
    const url = isHttpUrl(issue?.html_url) ? issue.html_url : "";
    if (!repo || !title || !url) continue;
    if (!looksLikeAi(`${repo} ${title}`)) continue;
    const createdAt = toIso(issue.updated_at ?? issue.created_at, ctx.fetchedAt);
    if (!isRecent(createdAt, RETENTION_DAYS.stories, now)) continue;
    items.push({
      id: `gh:${url}`,
      title: plainText(`${repo}#${issue.number} — ${title}`, 400),
      url,
      host: "Good First Issue",
      points: 0,
      comments: Math.max(0, Number(issue.comments) || 0),
      author: clip(issue.user?.login ?? "unknown", 80),
      createdAt,
      provenance: provenance({
        sourceId: "github-discovery",
        sourceName: "Good First Issue",
        sourceUrl: url,
        confidence: "B",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }
  return dedupeById(items).slice(0, 6);
}

export function normalizeReleases(raw, entry, ctx, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const releases = [];

  for (const release of raw) {
    if (!release || release.draft) continue;
    if (release.prerelease && !entry.includePrerelease) continue;
    const id = `${entry.repo}:${release.id ?? release.tag_name ?? release.published_at}`;
    const tag = clip(release.tag_name ?? release.name ?? "release", 120);
    const name = clip(release.name ?? tag, 200);
    const publishedAt = toIso(release.published_at, ctx.fetchedAt);
    if (!isRecent(publishedAt, RETENTION_DAYS.releases, now)) continue;
    const url = isHttpUrl(release.html_url)
      ? release.html_url
      : `https://github.com/${entry.repo}/releases`;

    releases.push({
      id,
      repo: entry.repo,
      label: entry.label,
      tag,
      name,
      url,
      publishedAt,
      summary: plainText(release.body ?? "", 600),
      provenance: provenance({
        sourceId: `github:${entry.repo}`,
        sourceName: `GitHub · ${entry.label}`,
        sourceUrl: url,
        confidence: "A",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }

  return sortByDateDesc(dedupeById(releases), "publishedAt").slice(0, 4);
}

export function normalizeAdvisories(raw, ctx, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const advisories = [];

  for (const advisory of raw) {
    const id = String(advisory?.ghsa_id ?? advisory?.cve_id ?? "");
    if (!id) continue;
    const publishedAt = toIso(advisory.published_at ?? advisory.updated_at, ctx.fetchedAt);
    if (!isRecent(publishedAt, RETENTION_DAYS.security, now)) continue;
    const url = isHttpUrl(advisory.html_url)
      ? advisory.html_url
      : `https://github.com/advisories/${id}`;
    const packages = [];
    for (const vulnerability of advisory.vulnerabilities ?? []) {
      const name = vulnerability?.package?.name;
      if (name && !packages.includes(name)) packages.push(clip(name, 120));
    }

    const searchable = [
      advisory.summary,
      advisory.description,
      advisory.ghsa_id,
      advisory.cve_id,
      ...packages,
    ]
      .filter(Boolean)
      .join(" ");
    if (!AI_ADVISORY_PATTERN.test(searchable)) continue;

    advisories.push({
      id,
      title: plainText(advisory.summary || advisory.description || id, 400),
      url,
      publishedAt,
      severity: severity(advisory.severity),
      packages: packages.slice(0, 8),
      summary: plainText(advisory.description || advisory.summary || "", 600),
      provenance: provenance({
        sourceId: "github-advisories",
        sourceName: "GitHub Advisories",
        sourceUrl: url,
        confidence: "A",
        fetchedAt: ctx.fetchedAt,
        verifiedAt: ctx.verifiedAt,
      }),
    });
  }

  return sortByDateDesc(dedupeById(advisories), "publishedAt").slice(0, MAX_ITEMS.security);
}

export function retain(items, field, days, now = Date.now()) {
  return (Array.isArray(items) ? items : []).filter((item) => isRecent(item?.[field], days, now));
}

export function buildAlerts({ models, stories, releases, security }, now = Date.now()) {
  const alerts = [];

  for (const model of models) {
    alerts.push({
      id: `model:${model.id}`,
      kind: "model",
      title: model.id,
      url: model.url,
      summary: `${model.pipeline} · ♥ ${model.likes} · ↓ ${model.downloads}`,
      sourceId: "huggingface",
      sourceName: "Hugging Face",
      publishedAt: model.createdAt,
      tags: uniqueTags([...model.tags, "model"], 12),
      provenance: model.provenance,
    });
  }

  for (const story of stories) {
    const discovery = story.provenance?.sourceId === "github-discovery";
    alerts.push({
      id: `news:${story.id}`,
      kind: "news",
      title: story.title,
      url: story.url,
      summary: discovery
        ? `${story.points > 0 ? `★ ${story.points} · ` : ""}${story.host}`
        : `▲ ${story.points} · ${story.comments} comments · ${story.host}`,
      sourceId: story.provenance?.sourceId ?? "hacker-news",
      sourceName: story.provenance?.sourceName ?? "Hacker News",
      publishedAt: story.createdAt,
      tags: uniqueTags(["news", story.host], 12),
      provenance: story.provenance,
    });
  }

  for (const release of releases) {
    alerts.push({
      id: `release:${release.id}`,
      kind: "release",
      title: `${release.label} ${release.tag}`,
      url: release.url,
      summary: release.summary || release.name,
      sourceId: `github:${release.repo}`,
      sourceName: `GitHub · ${release.label}`,
      publishedAt: release.publishedAt,
      tags: uniqueTags(["release", release.label], 12),
      provenance: release.provenance,
    });
  }

  for (const advisory of security) {
    alerts.push({
      id: `security:${advisory.id}`,
      kind: "security",
      title: `${advisory.id} · ${advisory.title}`,
      url: advisory.url,
      summary: `${advisory.severity.toUpperCase()} · ${advisory.packages.join(", ") || "AI package"}`,
      sourceId: "github-advisories",
      sourceName: "GitHub Advisories",
      publishedAt: advisory.publishedAt,
      tags: uniqueTags(["security", advisory.severity, ...advisory.packages], 12),
      provenance: advisory.provenance,
    });
  }

  return sortByDateDesc(dedupeById(alerts), "publishedAt")
    .filter((alert) =>
      isRecent(
        alert.publishedAt,
        alert.kind === "security" ? RETENTION_DAYS.security : RETENTION_DAYS.stories,
        now,
      ),
    )
    .slice(0, MAX_ITEMS.alerts);
}

export function buildManifest({ generatedAt, counts, sources, retentionDays }) {
  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    generator: "aiwatch-data/1.0.0",
    retentionDays,
    staleAfterHours: STALE_AFTER_HOURS,
    counts,
    sources: sources.map((source) => ({
      id: source.id,
      name: source.name,
      ok: source.ok,
      count: source.count,
    })),
  };
}

export function buildStatus({ generatedAt, sources, items, now = Date.now() }) {
  const dates = items
    .flatMap((group) => group.items.map((item) => item.publishedAt ?? item.createdAt))
    .filter((value) => parseTime(value) > 0)
    .sort();
  const newestItemAt = dates.length > 0 ? dates[dates.length - 1] : null;
  const oldestItemAt = dates.length > 0 ? dates[0] : null;
  const age = now - parseTime(generatedAt);

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    sources,
    freshness: {
      newestItemAt,
      oldestItemAt,
      stale: age > STALE_AFTER_HOURS * 3_600_000,
    },
  };
}

export const __test = {
  provenance,
  looksLikeAdapter,
};
