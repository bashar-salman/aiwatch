import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bundledBundle,
  fetchPublished,
  isPublishedAlert,
  isStale,
  parseAlertsDocument,
  parseManifest,
  parseStatus,
} from "./published";

const NOW = "2026-12-08T12:00:00.000Z";

function validAlert() {
  return bundledBundle(NOW).alerts[0];
}

describe("published data parsing", () => {
  it("accepts a valid alert and rejects missing provenance", () => {
    expect(isPublishedAlert(validAlert())).toBe(true);
    const broken = { ...validAlert(), provenance: undefined };
    expect(isPublishedAlert(broken)).toBe(false);
  });

  it("rejects non-http URLs and unknown kinds", () => {
    expect(isPublishedAlert({ ...validAlert(), url: "javascript:alert(1)" })).toBe(false);
    expect(isPublishedAlert({ ...validAlert(), kind: "other" })).toBe(false);
  });

  it("filters invalid items instead of breaking the whole document", () => {
    const bundle = bundledBundle(NOW);
    const parsed = parseAlertsDocument({
      schemaVersion: 1,
      generatedAt: NOW,
      items: [bundle.alerts[0], { id: "broken" }],
    });
    expect(parsed?.items).toHaveLength(1);
  });

  it("rejects a document with an unknown schema version", () => {
    expect(parseAlertsDocument({ schemaVersion: 2, generatedAt: NOW, items: [] })).toBeNull();
    expect(parseAlertsDocument(null)).toBeNull();
  });

  it("parses a manifest and a status document", () => {
    const bundle = bundledBundle(NOW);
    expect(parseManifest(bundle.manifest)).not.toBeNull();
    expect(parseStatus(bundle.status)).not.toBeNull();
    expect(parseManifest({ ...bundle.manifest, counts: {} })).toBeNull();
    expect(parseStatus({ ...bundle.status, sources: [{}] })).toBeNull();
  });
});

describe("staleness", () => {
  it("marks old snapshots stale", () => {
    expect(isStale(NOW, 24, Date.parse(NOW) + 3_600_000)).toBe(false);
    expect(isStale(NOW, 24, Date.parse(NOW) + 25 * 3_600_000)).toBe(true);
    expect(isStale("not-a-date", 24)).toBe(true);
  });
});

describe("bundled fallback", () => {
  it("is always available and clearly marked as confidence C", () => {
    const bundle = bundledBundle(NOW);
    expect(bundle.mode).toBe("bundled");
    expect(bundle.stale).toBe(true);
    expect(bundle.alerts.length).toBeGreaterThan(0);
    expect(bundle.alerts[0].provenance.confidence).toBe("C");
    expect(bundle.manifest.counts.alerts).toBe(bundle.alerts.length);
    expect(bundle.status.sources[0].id).toBe("bundled");
  });
});

describe("fetchPublished", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockFetch(overrides: Record<string, unknown> = {}) {
    const bundle = bundledBundle(NOW);
    const generatedAt = new Date().toISOString();
    const manifest = { ...bundle.manifest, generatedAt };
    const status = { ...bundle.status, generatedAt };
    const documents: Record<string, unknown> = {
      alerts: { schemaVersion: 1, generatedAt, items: bundle.alerts },
      manifest,
      status,
      ...overrides,
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const name = url.includes("manifest.json")
        ? "manifest"
        : url.includes("status.json")
          ? "status"
          : "alerts";
      return { ok: true, json: async () => documents[name] } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("loads and validates a live snapshot", async () => {
    const fetchMock = mockFetch();
    const bundle = await fetchPublished("./");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(bundle.mode).toBe("live");
    expect(bundle.stale).toBe(false);
    expect(bundle.alerts.length).toBeGreaterThan(0);
    expect(bundle.manifest.counts.alerts).toBe(bundle.alerts.length);
  });

  it("rejects a snapshot with an invalid document", async () => {
    mockFetch({ manifest: { schemaVersion: 1 } });
    await expect(fetchPublished("./")).rejects.toThrow(/validation/i);
  });

  it("propagates HTTP failures so the caller can use the fallback", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 404 }) as Response),
    );
    await expect(fetchPublished("./")).rejects.toThrow(/HTTP 404/);
  });
});
