import { useCallback, useEffect, useRef, useState } from "react";

export const STORAGE_PREFIX = "aiwatch.v1.";

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("aiwatch:storage", { detail: key }));
  } catch {
    /* storage may be disabled */
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key);
    window.dispatchEvent(new CustomEvent("aiwatch:storage", { detail: key }));
  } catch {
    /* ignore */
  }
}

/** Local-storage backed state that stays in sync across components. */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readJSON(key, initial));
  const latest = useRef(value);
  latest.current = value;

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === key) setValue(readJSON(key, initial));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_PREFIX + key) setValue(readJSON(key, initial));
    };
    window.addEventListener("aiwatch:storage", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("aiwatch:storage", sync);
      window.removeEventListener("storage", onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Resolve outside the state updater: writing and broadcasting storage must
  // not happen while React is rendering another component.
  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === "function" ? (next as (p: T) => T)(latest.current) : next;
      latest.current = resolved;
      setValue(resolved);
      writeJSON(key, resolved);
    },
    [key],
  );

  return [value, update] as const;
}

export function clearAllLocalData(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
    window.dispatchEvent(new CustomEvent("aiwatch:storage", { detail: "*" }));
  } catch {
    /* ignore */
  }
}
