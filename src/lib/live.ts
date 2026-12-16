import { useCallback, useEffect, useState } from "react";

export interface NewsHit {
  objectID: string;
  title: string;
  url: string | null;
  points: number;
  num_comments: number;
  created_at: string;
  author: string;
}

export interface TrendingModel {
  id: string;
  likes: number;
  downloads: number;
  pipeline_tag?: string;
  lastModified?: string;
}

const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 15 * 60 * 1000;

async function cachedFetch<T>(key: string, url: string, signal: AbortSignal): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data as T;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as T;
  cache.set(key, { at: Date.now(), data });
  return data;
}

export function useLiveNews(query = "AI OR LLM OR machine learning") {
  const [data, setData] = useState<NewsHit[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  const load = useCallback(
    (signal: AbortSignal) => {
      setLoading(true);
      setError(false);
      const encoded = encodeURIComponent(query);
      cachedFetch<{ hits: NewsHit[] }>(
        `hn-${encoded}`,
        `https://hn.algolia.com/api/v1/search_by_date?query=${encoded}&tags=story&hitsPerPage=24`,
        signal,
      )
        .then((res) => {
          if (signal.aborted) return;
          const hits = (res.hits || [])
            .filter((h) => h.title && h.title.trim().length > 0)
            .slice(0, 14);
          setData(hits);
          setLoading(false);
        })
        .catch(() => {
          if (signal.aborted) return;
          setError(true);
          setLoading(false);
        });
    },
    [query],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, nonce]);

  return { data, loading, error, refresh: () => setNonce((n) => n + 1) };
}

export function useTrendingModels() {
  const [data, setData] = useState<TrendingModel[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    cachedFetch<TrendingModel[]>(
      "hf-trending",
      "https://huggingface.co/api/models?sort=downloads&direction=-1&limit=10&filter=text-generation",
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setData(Array.isArray(res) ? res.slice(0, 8) : []);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [nonce]);

  return { data, loading, error, refresh: () => setNonce((n) => n + 1) };
}
