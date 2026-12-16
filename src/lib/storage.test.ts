import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  clearAllLocalData,
  readJSON,
  removeKey,
  STORAGE_PREFIX,
  useStoredState,
  writeJSON,
} from "./storage";

describe("storage helpers", () => {
  it("reads a fallback when the key is missing", () => {
    expect(readJSON("missing", { ok: true })).toEqual({ ok: true });
  });

  it("reads a fallback when the value is invalid JSON", () => {
    localStorage.setItem(STORAGE_PREFIX + "broken", "{nope");
    expect(readJSON("broken", 42)).toBe(42);
  });

  it("writes and reads values", () => {
    writeJSON("answer", { value: 42 });
    expect(localStorage.getItem(STORAGE_PREFIX + "answer")).toBe('{"value":42}');
    expect(readJSON("answer", { value: 0 })).toEqual({ value: 42 });
  });

  it("dispatches a change event", () => {
    let changed: string | null = null;
    const listener = (event: Event) => {
      changed = (event as CustomEvent<string>).detail;
    };
    window.addEventListener("aiwatch:storage", listener);
    writeJSON("ping", true);
    window.removeEventListener("aiwatch:storage", listener);
    expect(changed).toBe("ping");
  });

  it("removes a single key", () => {
    writeJSON("temp", 1);
    removeKey("temp");
    expect(localStorage.getItem(STORAGE_PREFIX + "temp")).toBeNull();
  });

  it("clears only AIWatch keys", () => {
    writeJSON("one", 1);
    writeJSON("two", 2);
    localStorage.setItem("unrelated", "keep");
    clearAllLocalData();
    expect(localStorage.getItem(STORAGE_PREFIX + "one")).toBeNull();
    expect(localStorage.getItem(STORAGE_PREFIX + "two")).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });
});

describe("useStoredState", () => {
  it("initialises from storage and persists updates", () => {
    writeJSON("counter", 3);
    const { result } = renderHook(() => useStoredState("counter", 0));
    expect(result.current[0]).toBe(3);

    act(() => result.current[1]((value) => value + 1));
    expect(result.current[0]).toBe(4);
    expect(readJSON("counter", 0)).toBe(4);
  });

  it("syncs across components through the storage event", () => {
    const first = renderHook(() => useStoredState("shared", "a"));
    const second = renderHook(() => useStoredState("shared", "a"));

    act(() => first.result.current[1]("b"));
    expect(second.result.current[0]).toBe("b");
  });
});
