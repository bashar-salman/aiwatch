#!/usr/bin/env node
/*
 * AIWatch fit CLI — a thin shell over the same engine as the web app.
 * Run: npm run fit -- --device nv_4090 --task coding
 */
import { parseArgs } from "node:util";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadTs } from "./run-ts.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { buildHardware, buildPreferences, coverageReport, fit, listDevices, reportMarkdown } =
  await loadTs("src/cli/api.ts", { cwd: ROOT });

async function readPublished(name) {
  try {
    const text = await readFile(path.join(ROOT, "data", "published", `${name}.json`), "utf8");
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const measurementDoc = await readPublished("measurements");
const measurements = Array.isArray(measurementDoc?.items) ? measurementDoc.items : [];
const calibration = await readPublished("calibration");

const HELP = `AIWatch fit

Usage:
  npm run fit -- [options]

Options:
  --device <id>        Hardware preset or GPU id (see --list-devices)
  --ram <gb>           System RAM in GB
  --vram <gb>          Override the first GPU's VRAM
  --gpu-count <n>      Override the first GPU's count
  --unified            Mark memory as unified
  --os <name>          linux, windows, macos or android
  --storage <gb>       Free storage in GB
  --task <name>        chat, coding, rag, agents, reasoning, multilingual, vision
  --context <tokens>   Target context window
  --concurrency <n>    Parallel requests
  --quality <0..1>     Quality/speed preference (1 = quality)
  --commercial         Require a commercial-use license
  --max-download <gb>  Download cap
  --runtime <id>       auto, llama.cpp, mlx, vllm, ollama, ...
  --limit <n>          Number of recommendations (default 10)
  --json               Print the full JSON result
  --accuracy           Print the measured-vs-modelled accuracy report
  --coverage           Print measurement coverage and the biggest gaps
  --report <format>    Print only the accuracy+coverage report: json or markdown
  --list-devices       List preset and GPU ids
  --help               Show this message
`;

function numeric(value) {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function gpuLabel(hardware) {
  if (hardware.gpus.length === 0) return "CPU only";
  return hardware.gpus.map((gpu) => `${gpu.name} ×${gpu.count}`).join(" + ");
}

function printDevices() {
  const { presets, gpus } = listDevices();
  console.log("Presets:");
  for (const preset of presets) {
    console.log(`  ${preset.id.padEnd(14)} ${preset.label} · ${preset.ramGb} GB · ${preset.os}`);
  }
  console.log("\nGPU / CPU ids:");
  console.log("  " + gpus.map((device) => device.id).join(", "));
}

function printAccuracy(report) {
  if (!report) {
    console.log("Accuracy: no calibration report published yet.");
    return;
  }
  const { summary, runtimes, slices } = report;
  if (summary.samples === 0) {
    console.log("Accuracy: no reviewed measurement can be compared yet.");
    return;
  }
  console.log(`\nAccuracy · ${report.methodologyVersion}`);
  console.log(
    `  mean error ${summary.meanErrorPct}% · bias ${summary.biasPct}% · ${summary.samples} samples across ${summary.slices} configurations · confidence ${summary.confidence}`,
  );
  for (const runtime of runtimes) {
    console.log(
      `  ${runtime.name.padEnd(14)} ${runtime.factor.toFixed(2)}× ${runtime.applied ? "applied" : "not applied"} · ${runtime.samples} samples · bias ${runtime.biasPct}%`,
    );
  }
  if (slices.length > 0) {
    console.log(
      `\n  ${"Model".padEnd(28)}${"Quant".padEnd(12)}${"Runtime".padEnd(10)}${"Measured".padEnd(11)}${"Modelled".padEnd(11)}Error`,
    );
    for (const slice of slices) {
      console.log(
        `  ${slice.modelSlug.slice(0, 27).padEnd(28)}${slice.quant.slice(0, 11).padEnd(12)}${slice.runtime.padEnd(10)}${String(slice.measuredTps).padEnd(11)}${String(slice.modelledTps).padEnd(11)}${slice.errorPct > 0 ? "+" : ""}${slice.errorPct}%`,
      );
    }
  }
}

function printCoverage(report) {
  const { summary, accuracy } = report;
  if (!accuracy) {
    console.log("Coverage: no calibration report published yet.");
    return;
  }
  console.log(`\nCoverage · ${report.methodologyVersion} · ${summary.presets} presets`);
  console.log(
    `  ${summary.cells} configurations · ${summary.measured} measured · ${summary.modelled} modelled · ${summary.none} without data · ${summary.coveragePct}% measured`,
  );
  if (report.gaps.length > 0) {
    console.log(
      `\n  ${"Model".padEnd(26)}${"Quant".padEnd(12)}${"Device".padEnd(24)}${"Runtime".padEnd(10)}Presets`,
    );
    for (const gap of report.gaps.slice(0, 10)) {
      console.log(
        `  ${gap.modelSlug.slice(0, 25).padEnd(26)}${gap.quant.slice(0, 11).padEnd(12)}${gap.device.slice(0, 23).padEnd(24)}${gap.runtime.padEnd(10)}${gap.presets}`,
      );
      console.log(`    ${gap.command}`);
    }
  }
  console.log("\n  Full report: npm run fit -- --report markdown");
}

function main() {
  const { values } = parseArgs({
    options: {
      device: { type: "string" },
      ram: { type: "string" },
      vram: { type: "string" },
      "gpu-count": { type: "string" },
      unified: { type: "boolean" },
      os: { type: "string" },
      storage: { type: "string" },
      task: { type: "string" },
      context: { type: "string" },
      concurrency: { type: "string" },
      quality: { type: "string" },
      commercial: { type: "boolean" },
      "max-download": { type: "string" },
      runtime: { type: "string" },
      limit: { type: "string" },
      json: { type: "boolean" },
      accuracy: { type: "boolean" },
      coverage: { type: "boolean" },
      report: { type: "string" },
      "list-devices": { type: "boolean" },
      help: { type: "boolean" },
    },
    allowPositionals: false,
  });

  if (values.help) {
    console.log(HELP);
    return;
  }
  if (values["list-devices"]) {
    printDevices();
    return;
  }

  const hardware = buildHardware(values.device, {
    ramGb: numeric(values.ram),
    vramGb: numeric(values.vram),
    gpuCount: numeric(values["gpu-count"]),
    unified: values.unified || undefined,
    os: values.os,
    storageFreeGb: numeric(values.storage),
  });
  const preferences = buildPreferences({
    task: values.task,
    contextTokens: numeric(values.context),
    concurrency: numeric(values.concurrency),
    qualityVsSpeed: numeric(values.quality),
    commercialUse: values.commercial || undefined,
    maxDownloadGb: numeric(values["max-download"]),
    runtime: values.runtime,
  });
  const result = fit(hardware, preferences, numeric(values.limit) ?? 10, measurements, {
    calibration,
  });

  if (values.report) {
    const format = values.report.toLowerCase();
    if (format !== "json" && format !== "markdown") {
      console.error("error: --report expects json or markdown");
      process.exit(1);
    }
    if (format === "json") {
      console.log(JSON.stringify(coverageReport(calibration, measurements), null, 2));
    } else {
      process.stdout.write(reportMarkdown(calibration, measurements));
    }
    return;
  }

  if (values.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`AIWatch fit · ${result.methodologyVersion}`);
  console.log(
    `${hardware.cpu} · ${hardware.ramGb} GB RAM · ${gpuLabel(hardware)} · ${hardware.os}`,
  );
  console.log(
    `Task ${preferences.task} · context ${preferences.contextTokens} · concurrency ${preferences.concurrency} · Q/S ${preferences.qualityVsSpeed}`,
  );
  console.log(
    `Measurements: ${result.measurementCoverage.measured}/${result.measurementCoverage.total} recommendations · ${measurements.length} reviewed reports`,
  );
  if (result.accuracy?.summary?.samples > 0) {
    console.log(
      `Accuracy: mean error ${result.accuracy.summary.meanErrorPct}% · bias ${result.accuracy.summary.biasPct}% · ${result.accuracy.summary.samples} samples (${result.accuracy.summary.confidence})`,
    );
  }
  console.log("");

  if (result.recommendations.length === 0) {
    console.log("No model fits these constraints.");
  } else {
    console.log(
      `${"#".padEnd(3)}${"Model".padEnd(26)}${"Verdict".padEnd(14)}${"Quality".padEnd(9)}${"tok/s".padEnd(14)}${"Basis".padEnd(10)}Memory`,
    );
    result.recommendations.forEach((rec, index) => {
      const speed = `${rec.speed.low}–${rec.speed.high}`;
      const memory = `${rec.memoryGb.total}/${rec.memoryGb.available} GB`;
      const basis =
        rec.speed.mode === "measured"
          ? rec.speed.confidence === "A"
            ? "measured"
            : "measured*"
          : rec.speed.rangeWidened
            ? "modelled~"
            : "modelled";
      console.log(
        `${String(index + 1).padEnd(3)}${rec.name.slice(0, 25).padEnd(26)}${rec.verdict.padEnd(14)}${rec.quality.adjusted.toFixed(1).padEnd(9)}${speed.padEnd(14)}${basis.padEnd(10)}${memory}`,
      );
    });
    if (result.measurementCoverage.measured > 0) {
      console.log(
        "\nmeasured = verified or reviewed community report · modelled = memory/bandwidth model · modelled~ = no calibration for that runtime, wider range",
      );
    }
  }

  if (values.coverage) printCoverage(coverageReport(calibration, measurements));
  if (values.accuracy) printAccuracy(calibration);

  console.log(`\nExcluded: ${result.excludedCount}`);
  for (const item of result.excluded.slice(0, 8)) {
    console.log(
      `  ${item.name} — ${item.reason}${item.vars ? " " + JSON.stringify(item.vars) : ""}`,
    );
  }
}

try {
  main();
} catch (error) {
  console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
