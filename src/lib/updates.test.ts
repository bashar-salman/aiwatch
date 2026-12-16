import { describe, expect, it } from "vitest";
import { compareVersions, resolveVersionEndpoint } from "./updates";

describe("compareVersions", () => {
  it("orders release versions numerically", () => {
    expect(compareVersions("0.1.0", "0.1.0")).toBe(0);
    expect(compareVersions("0.1.1", "0.1.0")).toBe(1);
    expect(compareVersions("0.10.0", "0.9.9")).toBe(1);
    expect(compareVersions("v0.0.9", "0.1.0")).toBe(-1);
  });
});

describe("resolveVersionEndpoint", () => {
  it("resolves version.json at the site root, not inside data/", () => {
    expect(
      resolveVersionEndpoint(
        "https://bashar-salman.github.io/aiwatch/data/",
        "http://127.0.0.1:4173",
      ),
    ).toBe("https://bashar-salman.github.io/aiwatch/version.json");
    expect(resolveVersionEndpoint("/data/", "http://127.0.0.1:4173")).toBe(
      "http://127.0.0.1:4173/version.json",
    );
    expect(resolveVersionEndpoint(undefined, "http://127.0.0.1:4173")).toBe(
      "https://bashar-salman.github.io/aiwatch/version.json",
    );
  });
});
