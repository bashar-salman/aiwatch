import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadTs } from "../run-ts.mjs";

/*
 * Platform parity.
 *
 * Web, the Tauri desktop shell, the Debian package and the Android WebView
 * must ship the same build, read the same snapshot and calibrate the same way.
 * These checks fail if one surface starts pointing somewhere else.
 */

const ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const read = (name) => readFile(path.join(ROOT, name), "utf8");
const readJson = async (name) => JSON.parse(await read(name));

test("the desktop shell, .deb and APK all package the same dist build", async () => {
  const tauri = await readJson("src-tauri/tauri.conf.json");
  assert.equal(tauri.build.frontendDist, "../dist");
  assert.equal(tauri.build.beforeBuildCommand, "npm run build");

  assert.match(await read("packaging/deb/build-deb.sh"), /cp -a dist\/\./);
  assert.match(
    await read("packaging/android/build-apk.sh"),
    /cp -a dist "\$BUILD_DIR\/assets\/www"/,
  );
});

test("every platform receives the whole published snapshot", async () => {
  const copy = await read("scripts/data/copy-public.mjs");
  assert.match(copy, /cp\(FROM, TO, \{ recursive: true \}\)/);
  assert.match(await read("src-tauri/tauri.conf.json"), /"frontendDist": "\.\.\/dist"/);

  // The copy step is a directory copy, so a new document cannot be left behind.
  const published = ["calibration.json", "measurements.json", "manifest.json"];
  for (const name of published) {
    const doc = await readJson(`data/published/${name}`);
    assert.ok(doc.schemaVersion === 1, `${name} should be a versioned document`);
  }
});

test("the web shell is installable and precaches the snapshot", async () => {
  const manifest = await readJson("public/manifest.webmanifest");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.theme_color);
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));

  const sw = await read("public/sw.js");
  assert.match(sw, /"\.\/data\/calibration\.json"/);
  assert.match(sw, /"\.\/data\/manifest\.json"/);
});

test("coverage matches calibration.json exactly", async () => {
  const { buildCoverage } = await loadTs("src/lib/coverage.ts", { cwd: ROOT });
  const calibration = await readJson("data/published/calibration.json");
  const measurements = (await readJson("data/published/measurements.json")).items;
  const report = buildCoverage(calibration, measurements);

  assert.deepEqual(report.accuracy, calibration.summary);
  assert.deepEqual(report.runtimes, calibration.runtimes);
  assert.equal(
    report.summary.measured + report.summary.modelled + report.summary.none,
    report.summary.cells,
  );
});

test("web, CLI and MCP calibrate identically from the published report", async () => {
  const engine = await loadTs("src/cli/api.ts", { cwd: ROOT });
  const { runtimeFactorMap } = await loadTs("src/lib/calibration.ts", { cwd: ROOT });
  const calibration = await readJson("data/published/calibration.json");
  const measurements = (await readJson("data/published/measurements.json")).items;

  const factors = runtimeFactorMap(calibration);
  assert.ok(Object.keys(factors).length > 0, "seed data should apply at least one factor");
  for (const [runtime, factor] of Object.entries(factors)) {
    assert.ok(factor >= 0.75 && factor <= 1.25, `${runtime} factor stays in band`);
  }

  const hardware = engine.buildHardware("nv_3060", {});
  const preferences = engine.buildPreferences({ task: "coding" });
  const result = engine.fit(hardware, preferences, 10, measurements, { calibration });

  const modelled = result.recommendations.filter((item) => item.speed.mode === "modelled");
  const measured = result.recommendations.filter((item) => item.speed.mode === "measured");
  assert.ok(modelled.length > 0, "expected at least one modelled recommendation");

  for (const item of modelled) {
    const expected = factors[item.runtime] ?? null;
    if (expected === null) {
      assert.equal(item.speed.calibrationFactor, null, `${item.slug} is uncalibrated`);
    } else {
      assert.equal(
        item.speed.calibrationFactor,
        expected,
        `${item.slug} should carry the ${item.runtime} factor`,
      );
    }
  }

  // A measured speed is evidence, never a calibrated estimate.
  for (const item of measured) {
    assert.equal(item.speed.calibrationFactor, null, `${item.slug} must not be rescaled`);
  }
  assert.equal(
    result.accuracy.summary.samples,
    calibration.summary.samples,
    "the fit report exposes the same accuracy summary as the CLI and MCP",
  );
});
