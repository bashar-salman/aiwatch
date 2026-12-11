import { describe, expect, it } from "vitest";
import { buildCoverage, renderReportMarkdown } from "./coverage";
import type { CalibrationReport } from "./calibration";

const NOW = "2026-12-10T12:00:00.000Z";

function calibration(): CalibrationReport {
  return {
    schemaVersion: 1,
    generatedAt: NOW,
    methodologyVersion: "fit-1.2",
    summary: {
      slices: 3,
      samples: 5,
      meanErrorPct: 18.4,
      biasPct: -4.2,
      maeTps: 6.1,
      confidence: "B",
      coveragePct: 100,
      unresolved: 0,
    },
    runtimes: [
      {
        id: "ollama",
        name: "Ollama",
        factor: 0.95,
        applied: true,
        samples: 5,
        meanErrorPct: 18.4,
        biasPct: -4.2,
        confidence: "B",
        slices: 3,
      },
    ],
    slices: [],
  };
}

describe("coverage report", () => {
  it("copies the accuracy summary and runtimes verbatim from calibration.json", () => {
    const source = calibration();
    const report = buildCoverage(source, []);
    expect(report.accuracy).toEqual(source.summary);
    expect(report.runtimes).toEqual(source.runtimes);
    expect(report.methodologyVersion).toBe("fit-1.2");
    expect(report.generatedAt).toBe(NOW);
  });

  it("partitions every recommended configuration into one status", () => {
    const report = buildCoverage(calibration(), []);
    const { cells, measured, modelled, none } = report.summary;
    expect(cells).toBeGreaterThan(0);
    expect(measured + modelled + none).toBe(cells);
    expect(measured).toBe(0);
    expect(modelled).toBeGreaterThan(0);
    expect(report.summary.presets).toBeGreaterThan(0);
  });

  it("ranks only unmeasured gaps by impact", () => {
    const report = buildCoverage(calibration(), [], { limit: 8 });
    expect(report.gaps.length).toBe(Math.min(8, report.summary.cells));
    expect(report.gaps.every((gap) => gap.status !== "measured")).toBe(true);
    expect(report.gaps.every((gap) => gap.command.length > 0)).toBe(true);
    const impacts = report.gaps.map((gap) => gap.impact);
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a));
  });

  it("treats a runtime without a factor as no data", () => {
    const report = buildCoverage({ ...calibration(), runtimes: [] }, []);
    expect(report.summary.modelled).toBe(0);
    expect(report.summary.none).toBe(report.summary.cells);
    expect(report.summary.coveragePct).toBe(0);
  });

  it("renders a markdown report with accuracy and coverage", () => {
    const markdown = renderReportMarkdown(buildCoverage(calibration(), []));
    expect(markdown).toContain("# AIWatch accuracy and coverage");
    expect(markdown).toContain("Mean absolute error: **18.4%**");
    expect(markdown).toContain("Measured coverage:");
    expect(markdown).toContain("Needs a measurement");
  });
});
