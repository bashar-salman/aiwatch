import { describe, expect, it, vi } from "vitest";
import { clamp, fmtCompact, fmtDate, fmtNum, fmtRelative, lerp, parseDate } from "./format";

describe("parseDate", () => {
  it("parses date-only values as local calendar dates", () => {
    const date = parseDate("2025-05-06");
    expect(date.getFullYear()).toBe(2025);
    expect(date.getMonth()).toBe(4);
    expect(date.getDate()).toBe(6);
  });

  it("parses full ISO timestamps", () => {
    expect(parseDate("2025-05-06T12:00:00Z").getTime()).toBe(Date.parse("2025-05-06T12:00:00Z"));
  });
});

describe("number and date formatting", () => {
  it("formats numbers and handles non-finite values", () => {
    expect(fmtNum(1234.5, "en", 1)).toBe("1,234.5");
    expect(fmtNum(Number.NaN, "en")).toBe("—");
  });

  it("formats compact numbers", () => {
    expect(fmtCompact(1200, "en")).toMatch(/1.2K/i);
    expect(fmtCompact(Number.NaN, "ar")).toBe("—");
  });

  it("formats dates without a timezone off-by-one", () => {
    expect(fmtDate("2025-05-06", "en")).toContain("6");
    expect(fmtDate("2025-05-06", "en")).toContain("2025");
  });

  it("formats relative dates", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 10, 12));
    expect(fmtRelative("2026-01-10", "en")).toBe("today");
    expect(fmtRelative("2026-01-09", "en")).toBe("yesterday");
    expect(fmtRelative("2026-01-10", "ar")).toBe("اليوم");
    vi.useRealTimers();
  });
});

describe("math helpers", () => {
  it("clamps values", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });

  it("interpolates values", () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 2)).toBe(10);
    expect(lerp(0, 10, -1)).toBe(0);
  });
});
