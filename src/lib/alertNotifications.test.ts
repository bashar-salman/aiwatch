import { describe, expect, it } from "vitest";
import { selectUnnotified, type AlertLike } from "./alertNotifications";

const NOW = Date.parse("2026-12-12T12:00:00.000Z");

function alert(id: string, hoursAgo: number): AlertLike {
  return {
    id,
    title: `Update ${id}`,
    url: "https://example.test",
    createdAt: new Date(NOW - hoursAgo * 3_600_000).toISOString(),
  };
}

describe("selectUnnotified", () => {
  it("returns only recent alerts that were not announced", () => {
    const fresh = alert("a", 2);
    const seen = alert("b", 3);
    const old = alert("c", 24 * 30);
    expect(selectUnnotified([fresh, seen, old], ["b"], NOW).map((item) => item.id)).toEqual(["a"]);
  });

  it("ignores alerts older than two weeks", () => {
    expect(selectUnnotified([alert("x", 24 * 15)], [], NOW)).toEqual([]);
  });

  it("ignores alerts with an invalid date", () => {
    const broken: AlertLike = { id: "z", title: "x", url: "https://x.test", createdAt: "nope" };
    expect(selectUnnotified([broken], [], NOW)).toEqual([]);
  });
});
