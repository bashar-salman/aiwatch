import {
  FETCH_TIMEOUT_MS,
  GENERAL_ADVISORY_URL,
  HF_URL,
  HN_URL,
  RELEASE_REPOS,
  SECURITY_PACKAGES,
  SOURCE_META,
  USER_AGENT,
} from "./config.mjs";
import {
  normalizeAdvisories,
  normalizeModels,
  normalizeReleases,
  normalizeStories,
} from "./normalize.mjs";
import { isoNow } from "./util.mjs";

/*
 * Network fetchers for the public sources. Every fetcher is isolated: a broken
 * endpoint produces a failed status entry, never a thrown build.
 */

const githubHeaders = () => {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": USER_AGENT,
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
};

async function fetchJson(url, headers = {}, timeout = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": USER_AGENT, ...headers },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function errorMessage(error) {
  if (!error) return "Unknown error";
  if (error.name === "AbortError") return "Request timed out";
  return String(error.message ?? error).slice(0, 280);
}

async function timed(task) {
  const startedAt = Date.now();
  try {
    const value = await task();
    return { ok: true, value, durationMs: Date.now() - startedAt };
  } catch (error) {
    return {
      ok: false,
      value: null,
      durationMs: Date.now() - startedAt,
      error: errorMessage(error),
    };
  }
}

function sourceStatus(id, ok, count, durationMs, error) {
  const meta = SOURCE_META[id] ?? {
    name: id,
    url: "https://github.com/bashar-salman/aiwatch",
    confidence: "C",
  };
  return {
    id,
    name: meta.name,
    url: meta.url,
    ok,
    count,
    fetchedAt: isoNow(),
    durationMs,
    confidence: meta.confidence,
    ...(error ? { error } : {}),
  };
}

export async function fetchHuggingFace(ctx) {
  const result = await timed(() => fetchJson(HF_URL));
  const models = result.ok ? normalizeModels(result.value, ctx) : [];
  return {
    items: models,
    status: sourceStatus("huggingface", result.ok, models.length, result.durationMs, result.error),
  };
}

export async function fetchHackerNews(ctx) {
  const result = await timed(() => fetchJson(HN_URL));
  const stories = result.ok ? normalizeStories(result.value, ctx) : [];
  return {
    items: stories,
    status: sourceStatus("hacker-news", result.ok, stories.length, result.durationMs, result.error),
  };
}

export async function fetchReleases(ctx) {
  const groups = await Promise.all(
    RELEASE_REPOS.map(async (entry) => {
      const url = `https://api.github.com/repos/${entry.repo}/releases?per_page=5`;
      const result = await timed(() => fetchJson(url, githubHeaders()));
      const items = result.ok ? normalizeReleases(result.value, entry, ctx) : [];
      return {
        items,
        status: {
          id: `github:${entry.repo}`,
          name: `GitHub · ${entry.label}`,
          url: `https://github.com/${entry.repo}/releases`,
          ok: result.ok,
          count: items.length,
          fetchedAt: isoNow(),
          durationMs: result.durationMs,
          confidence: "A",
          ...(result.error ? { error: result.error } : {}),
        },
      };
    }),
  );

  return {
    items: groups.flatMap((group) => group.items),
    statuses: groups.map((group) => group.status),
  };
}

export async function fetchSecurity(ctx) {
  const queries = await Promise.all([
    ...SECURITY_PACKAGES.map(async (entry) => {
      const params = new URLSearchParams({
        per_page: "5",
        sort: "published",
        direction: "desc",
        ecosystem: entry.ecosystem,
        affects: entry.package,
      });
      return timed(() =>
        fetchJson(`https://api.github.com/advisories?${params.toString()}`, githubHeaders()),
      );
    }),
    // The package queries are precise but quiet; a broad query catches new AI
    // projects that are not in the curated package list yet.
    timed(() => fetchJson(GENERAL_ADVISORY_URL, githubHeaders())),
  ]);

  const successful = queries.filter((query) => query.ok);
  const raw = successful.flatMap((query) => query.value ?? []);
  const advisories = normalizeAdvisories(raw, ctx);
  const anyOk = successful.length > 0;
  const failures = queries.filter((query) => !query.ok);

  return {
    items: advisories,
    status: sourceStatus(
      "github-advisories",
      anyOk,
      advisories.length,
      Math.max(...queries.map((query) => query.durationMs), 0),
      anyOk ? undefined : errorMessage(failures[0]?.error),
    ),
  };
}

export async function collectSources(now = new Date()) {
  const fetchedAt = now.toISOString();
  const verifiedAt = fetchedAt;
  const ctx = { fetchedAt, verifiedAt };

  const [models, stories, releases, security] = await Promise.all([
    fetchHuggingFace(ctx),
    fetchHackerNews(ctx),
    fetchReleases(ctx),
    fetchSecurity(ctx),
  ]);

  return {
    fetchedAt,
    verifiedAt,
    models: models.items,
    stories: stories.items,
    releases: releases.items,
    security: security.items,
    statuses: [models.status, stories.status, ...releases.statuses, security.status],
  };
}
