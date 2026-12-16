import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  bundledBundle,
  fetchPublished,
  type PublishedAlert,
  type PublishedBundle,
} from "./published";
import { readJSON, useStoredState } from "./storage";
import { announceNewAlerts } from "./alertNotifications";

/*
 * Live source snapshot and alert engine.
 *
 * The app is static, so "syncing" means fetching a handful of public,
 * CORS-friendly APIs and comparing the result with the previous snapshot on
 * this device. Nothing is uploaded and no key is required.
 */

export type AlertKind = "model" | "news" | "release" | "security" | "measurement";

export interface SnapshotModel {
  id: string;
  createdAt: string;
  likes: number;
  downloads: number;
  pipeline: string;
}

export interface SnapshotStory {
  id: string;
  title: string;
  url: string;
  points: number;
  comments: number;
  createdAt: string;
  host: string;
}

export interface SnapshotRelease {
  id: string;
  repo: string;
  label: string;
  tag: string;
  name: string;
  url: string;
  publishedAt: string;
  summary: string;
}

export interface SnapshotSourceStatus {
  id: string;
  label: string;
  ok: boolean;
  count: number;
}

export interface LiveSnapshot {
  syncedAt: string;
  durationMs: number;
  models: SnapshotModel[];
  stories: SnapshotStory[];
  releases: SnapshotRelease[];
  sources: SnapshotSourceStatus[];
}

export interface SyncAlert {
  id: string;
  kind: AlertKind;
  title: string;
  url: string;
  source: string;
  createdAt: string;
  summary?: string;
  meta?: string;
  read: boolean;
}

interface SyncContextValue {
  snapshot: LiveSnapshot | null;
  alerts: SyncAlert[];
  unreadCount: number;
  syncing: boolean;
  error: boolean;
  partial: boolean;
  published: PublishedBundle | null;
  publishedLoading: boolean;
  notice: { kind: "new" | "none" | "error"; count: number; titles: string[] } | null;
  dismissNotice: () => void;
  publishedError: boolean;
  sync: () => Promise<void>;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearAlerts: () => void;
}

const SNAPSHOT_KEY = "liveSnapshot";
const ALERTS_KEY = "liveAlerts";
const DAY = 86_400_000;
const MAX_ALERTS = 120;
const MAX_MODEL_ALERTS = 6;
const MAX_STORY_ALERTS = 8;
const MAX_RELEASE_ALERTS = 8;

const HF_URL =
  "https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=60&filter=text-generation";

// Algolia returns zero hits when quoted phrases are mixed into an OR query,
// so keep it to plain terms.
const HN_QUERY = "AI OR LLM OR OpenAI OR Anthropic OR model";
const HN_URL = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
  HN_QUERY,
)}&tags=story&hitsPerPage=40`;

const RELEASE_REPOS: { repo: string; label: string }[] = [
  { repo: "ggml-org/llama.cpp", label: "llama.cpp" },
  { repo: "vllm-project/vllm", label: "vLLM" },
  { repo: "ollama/ollama", label: "Ollama" },
  { repo: "huggingface/transformers", label: "Transformers" },
  { repo: "NVIDIA/garak", label: "Garak" },
  // PyRIT ships through PyPI with no GitHub releases or tags, so it has no
  // feed to diff here. It stays listed as a curated security source.
  { repo: "promptfoo/promptfoo", label: "promptfoo" },
];

interface HfModel {
  id?: string;
  modelId?: string;
  likes?: number;
  downloads?: number;
  pipeline_tag?: string;
  createdAt?: string;
  tags?: string[];
  library_name?: string;
}

interface HnHit {
  objectID: string;
  title?: string;
  url?: string | null;
  points?: number;
  num_comments?: number;
  created_at?: string;
  created_at_i?: number;
}

interface GhRelease {
  id: number;
  html_url: string;
  tag_name?: string;
  name?: string | null;
  body?: string | null;
  published_at?: string | null;
  draft?: boolean;
  prerelease?: boolean;
}

async function fetchJson<T>(
  url: string,
  signal: AbortSignal,
  headers?: Record<string, string>,
): Promise<T> {
  const res = await fetch(url, {
    signal,
    headers: { Accept: "application/json", ...headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function parseTime(value: string | undefined): number {
  if (!value) return 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function clip(value: string, length = 160): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

function looksLikeAdapter(model: HfModel): boolean {
  if (model.library_name === "peft") return true;
  const tags = (model.tags ?? []).map((tag) => tag.toLowerCase());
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

async function fetchModels(signal: AbortSignal): Promise<SnapshotModel[]> {
  const raw = await fetchJson<HfModel[]>(HF_URL, signal);
  const seen = new Set<string>();
  const models: SnapshotModel[] = [];
  const now = Date.now();

  for (const item of raw) {
    const id = item.id ?? item.modelId;
    if (!id || seen.has(id) || looksLikeAdapter(item)) continue;
    const createdAt = item.createdAt ?? new Date().toISOString();
    const created = parseTime(createdAt);
    if (created && now - created > 240 * DAY) continue;
    seen.add(id);
    models.push({
      id,
      createdAt,
      likes: item.likes ?? 0,
      downloads: item.downloads ?? 0,
      pipeline: item.pipeline_tag ?? "text-generation",
    });
  }

  return models.sort((a, b) => parseTime(b.createdAt) - parseTime(a.createdAt)).slice(0, 16);
}

async function fetchStories(signal: AbortSignal): Promise<SnapshotStory[]> {
  const raw = await fetchJson<{ hits?: HnHit[] }>(HN_URL, signal);
  const seen = new Set<string>();
  const stories: SnapshotStory[] = [];

  for (const hit of raw.hits ?? []) {
    if (!hit.title || hit.title.trim().length === 0 || seen.has(hit.objectID)) continue;
    seen.add(hit.objectID);
    const createdAt = hit.created_at ?? new Date((hit.created_at_i ?? 0) * 1000).toISOString();
    const url = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
    stories.push({
      id: hit.objectID,
      title: hit.title.trim(),
      url,
      points: hit.points ?? 0,
      comments: hit.num_comments ?? 0,
      createdAt,
      host: hostOf(url),
    });
  }

  return stories.slice(0, 14);
}

interface ReleaseGroup {
  entry: { repo: string; label: string };
  ok: boolean;
  releases: SnapshotRelease[];
}

async function fetchReleaseGroup(
  entry: { repo: string; label: string },
  signal: AbortSignal,
): Promise<ReleaseGroup> {
  try {
    const raw = await fetchJson<GhRelease[]>(
      `https://api.github.com/repos/${entry.repo}/releases?per_page=3`,
      signal,
      { Accept: "application/vnd.github+json" },
    );
    const releases = raw
      .filter((release) => !release.draft && !release.prerelease)
      .map((release) => {
        const tag = release.tag_name ?? release.name ?? "release";
        const name = release.name ?? tag;
        return {
          id: `${entry.repo}:${release.id}`,
          repo: entry.repo,
          label: entry.label,
          tag,
          name,
          url: release.html_url,
          publishedAt: release.published_at ?? new Date().toISOString(),
          summary: clip(release.body ?? ""),
        };
      });
    return { entry, ok: true, releases };
  } catch {
    return { entry, ok: false, releases: [] };
  }
}

function buildAlerts(next: LiveSnapshot, previous: LiveSnapshot | null): SyncAlert[] {
  const now = Date.now();
  const hasPrevious = Boolean(previous);
  const previousIds = {
    model: new Set(previous?.models.map((model) => model.id) ?? []),
    news: new Set(previous?.stories.map((story) => story.id) ?? []),
    release: new Set(previous?.releases.map((release) => release.id) ?? []),
  };
  const previousOk = (id: string) =>
    previous?.sources.find((source) => source.id === id)?.ok === true;
  // First sync: alert on everything we found. Later syncs: only unseen items,
  // and never flood the list from a source that failed during the last sync.
  const shouldAlert = (sourceId: string, alreadySeen: boolean) => {
    if (!hasPrevious) return true;
    if (!previousOk(sourceId)) return false;
    return !alreadySeen;
  };
  const fresh = (date: string, days: number) => {
    const time = parseTime(date);
    return !time || now - time <= days * DAY;
  };

  const alerts: SyncAlert[] = [];

  const modelAlerts = next.models
    .filter((model) => shouldAlert("huggingface", previousIds.model.has(model.id)))
    .filter((model) => fresh(model.createdAt, 90))
    .slice(0, MAX_MODEL_ALERTS)
    .map<SyncAlert>((model) => ({
      id: `model:${model.id}`,
      kind: "model",
      title: model.id,
      url: `https://huggingface.co/${model.id}`,
      source: "Hugging Face",
      createdAt: model.createdAt,
      summary: model.pipeline,
      meta: `♥ ${model.likes} · ↓ ${model.downloads}`,
      read: false,
    }));
  alerts.push(...modelAlerts);

  const storyAlerts = next.stories
    .filter((story) => shouldAlert("hacker-news", previousIds.news.has(story.id)))
    .filter((story) => fresh(story.createdAt, 30))
    .slice(0, MAX_STORY_ALERTS)
    .map<SyncAlert>((story) => ({
      id: `news:${story.id}`,
      kind: "news",
      title: story.title,
      url: story.url,
      source: "Hacker News",
      createdAt: story.createdAt,
      meta: story.host,
      summary: `▲ ${story.points} · ${story.comments} comments`,
      read: false,
    }));
  alerts.push(...storyAlerts);

  let releaseCount = 0;
  for (const release of next.releases) {
    if (releaseCount >= MAX_RELEASE_ALERTS) break;
    const sourceId = `github:${release.repo}`;
    if (!shouldAlert(sourceId, previousIds.release.has(release.id))) continue;
    if (!fresh(release.publishedAt, 120)) continue;
    releaseCount += 1;
    alerts.push({
      id: `release:${release.id}`,
      kind: "release",
      title: `${release.label} ${release.tag}`,
      url: release.url,
      source: `GitHub · ${release.label}`,
      createdAt: release.publishedAt,
      summary: release.summary || release.name,
      meta: release.repo,
      read: false,
    });
  }

  return alerts;
}

function toSyncAlert(alert: PublishedAlert): SyncAlert {
  return {
    id: alert.id,
    kind: alert.kind,
    title: alert.title,
    url: alert.url,
    source: alert.sourceName,
    createdAt: alert.publishedAt,
    summary: alert.summary,
    meta: `${alert.provenance.confidence} · ${alert.provenance.verifiedAt.slice(0, 10)}`,
    read: false,
  };
}

function mergeAlerts(current: SyncAlert[], incoming: SyncAlert[]): SyncAlert[] {
  // The first load is a baseline, not news: the shared snapshot already spans
  // days of history, so marking it unread would greet every install (and every
  // new browser origin) with a false "100 new" badge. Only items discovered
  // after the baseline stay unread.
  const baseline = current.length === 0;
  const byId = new Map(current.map((alert) => [alert.id, alert]));
  for (const alert of incoming) {
    if (!byId.has(alert.id)) byId.set(alert.id, baseline ? { ...alert, read: true } : alert);
  }
  return [...byId.values()]
    .sort((a, b) => parseTime(b.createdAt) - parseTime(a.createdAt))
    .slice(0, MAX_ALERTS);
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useStoredState<LiveSnapshot | null>(SNAPSHOT_KEY, null);
  const [alerts, setAlerts] = useStoredState<SyncAlert[]>(ALERTS_KEY, []);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(false);
  const [partial, setPartial] = useState(false);
  const [published, setPublished] = useState<PublishedBundle | null>(null);
  const [publishedLoading, setPublishedLoading] = useState(true);
  const [notice, setNotice] = useState<{
    kind: "new" | "none" | "error";
    count: number;
    titles: string[];
  } | null>(null);
  const [publishedError, setPublishedError] = useState(false);
  const running = useRef(false);
  const autoStarted = useRef(false);

  // Load the shared static snapshot first. It is smaller and faster than the
  // per-device live sync, and it is the same for every user.
  const loadPublished = useCallback(async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    setPublishedLoading(true);
    try {
      const bundle = await fetchPublished(import.meta.env.BASE_URL, controller.signal);
      if (controller.signal.aborted) return;
      setPublished(bundle);
      setPublishedError(false);
      if (bundle.alerts.length > 0) {
        setAlerts((current) => mergeAlerts(current, bundle.alerts.map(toSyncAlert)));
      }
    } catch {
      if (controller.signal.aborted) return;
      const bundle = bundledBundle();
      setPublished(bundle);
      setPublishedError(true);
      if (bundle.alerts.length > 0) {
        setAlerts((current) => mergeAlerts(current, bundle.alerts.map(toSyncAlert)));
      }
    } finally {
      window.clearTimeout(timer);
      if (!controller.signal.aborted) setPublishedLoading(false);
    }
  }, [setAlerts]);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  const sync = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setSyncing(true);
    setError(false);
    setPartial(false);

    // Refresh the shared snapshot too, so the data-age badge is meaningful on
    // packaged builds that fetch the published files.
    await loadPublished();

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    const startedAt = Date.now();

    const [modelResult, storyResult, releaseResults] = await Promise.all([
      fetchModels(controller.signal).then(
        (value) => ({ ok: true as const, value }),
        () => ({ ok: false as const, value: [] as SnapshotModel[] }),
      ),
      fetchStories(controller.signal).then(
        (value) => ({ ok: true as const, value }),
        () => ({ ok: false as const, value: [] as SnapshotStory[] }),
      ),
      Promise.all(RELEASE_REPOS.map((entry) => fetchReleaseGroup(entry, controller.signal))),
    ]);

    window.clearTimeout(timer);

    const releases = releaseResults.flatMap((group) => group.releases);
    const sources: SnapshotSourceStatus[] = [
      {
        id: "huggingface",
        label: "Hugging Face",
        ok: modelResult.ok,
        count: modelResult.value.length,
      },
      {
        id: "hacker-news",
        label: "Hacker News",
        ok: storyResult.ok,
        count: storyResult.value.length,
      },
      ...releaseResults.map((group) => ({
        id: `github:${group.entry.repo}`,
        label: `GitHub · ${group.entry.label}`,
        ok: group.ok,
        count: group.releases.length,
      })),
    ];

    const anyOk = sources.some((source) => source.ok);
    const allOk = sources.every((source) => source.ok);

    if (!anyOk) {
      setError(true);
      setSyncing(false);
      running.current = false;
      setNotice({ kind: "error", count: 0, titles: [] });
      return;
    }

    const next: LiveSnapshot = {
      syncedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      models: modelResult.value,
      stories: storyResult.value,
      releases: releases.slice(0, 21),
      sources,
    };

    const previous = readJSON<LiveSnapshot | null>(SNAPSHOT_KEY, null);
    const discovered = buildAlerts(next, previous);
    if (discovered.length > 0) {
      setAlerts((current) => mergeAlerts(current, discovered));
      announceNewAlerts(discovered);
      setNotice({
        kind: "new",
        count: discovered.length,
        titles: discovered.slice(0, 3).map((item) => item.title),
      });
    } else {
      setNotice({ kind: "none", count: 0, titles: [] });
    }
    setSnapshot(next);
    setPartial(!allOk);
    setSyncing(false);
    running.current = false;
  }, [loadPublished, setAlerts, setSnapshot]);

  useEffect(() => {
    if (autoStarted.current) return;
    autoStarted.current = true;
    const saved = readJSON<LiveSnapshot | null>(SNAPSHOT_KEY, null);
    const age = saved ? Date.now() - parseTime(saved.syncedAt) : Number.POSITIVE_INFINITY;
    if (!saved || age > 6 * 60 * 60 * 1000) {
      void sync();
    }
  }, [sync]);

  const markRead = useCallback(
    (id: string) => {
      setAlerts((current) =>
        current.map((alert) => (alert.id === id ? { ...alert, read: true } : alert)),
      );
    },
    [setAlerts],
  );

  const markAllRead = useCallback(() => {
    setAlerts((current) => current.map((alert) => ({ ...alert, read: true })));
  }, [setAlerts]);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, [setAlerts]);

  const unreadCount = useMemo(() => alerts.filter((alert) => !alert.read).length, [alerts]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<SyncContextValue>(
    () => ({
      snapshot,
      alerts,
      unreadCount,
      syncing,
      error,
      partial,
      published,
      publishedLoading,
      publishedError,
      notice,
      dismissNotice,
      sync,
      markRead,
      markAllRead,
      clearAlerts,
    }),
    [
      snapshot,
      alerts,
      unreadCount,
      syncing,
      error,
      partial,
      published,
      publishedLoading,
      publishedError,
      notice,
      dismissNotice,
      sync,
      markRead,
      markAllRead,
      clearAlerts,
    ],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const context = useContext(SyncContext);
  if (!context) throw new Error("useSync must be used inside SyncProvider");
  return context;
}
