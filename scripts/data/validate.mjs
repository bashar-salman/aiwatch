import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { SCHEMA_VERSION } from "./config.mjs";
import { isHttpUrl, isIsoDate, parseTime } from "./util.mjs";

const SCHEMA_URL = new URL("../../data/schema/published.schema.json", import.meta.url);
export const DOCUMENTS = [
  "alerts",
  "models",
  "stories",
  "releases",
  "security",
  "measurements",
  "calibration",
  "status",
  "manifest",
];

const SCHEMA_DEFS = {
  alerts: "alertsDocument",
  models: "modelsDocument",
  stories: "storiesDocument",
  releases: "releasesDocument",
  security: "securityDocument",
  measurements: "measurementsDocument",
  calibration: "calibrationDocument",
  status: "statusDocument",
  manifest: "manifestDocument",
};

let cached;

async function compilers() {
  if (cached) return cached;
  const schema = JSON.parse(await readFile(SCHEMA_URL, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  ajv.addSchema(schema);
  cached = Object.fromEntries(
    Object.entries(SCHEMA_DEFS).map(([name, def]) => [
      name,
      ajv.compile({ $ref: `${schema.$id}#/$defs/${def}` }),
    ]),
  );
  return cached;
}

export async function validateDocument(name, data) {
  const validate = (await compilers())[name];
  if (!validate) throw new Error(`Unknown document: ${name}`);
  const ok = validate(data);
  return {
    ok: Boolean(ok),
    errors: (validate.errors ?? []).map(
      (error) => `${name}${error.instancePath || "/"} ${error.message}`,
    ),
  };
}

function checkProvenance(errors, label, provenance) {
  if (!provenance) {
    errors.push(`${label}: missing provenance`);
    return;
  }
  if (!isHttpUrl(provenance.sourceUrl)) errors.push(`${label}: sourceUrl is not absolute`);
  if (!isIsoDate(provenance.fetchedAt)) errors.push(`${label}: fetchedAt is not ISO`);
  if (!isIsoDate(provenance.verifiedAt)) errors.push(`${label}: verifiedAt is not ISO`);
  if (
    parseTime(provenance.verifiedAt) > 0 &&
    parseTime(provenance.fetchedAt) > parseTime(provenance.verifiedAt)
  ) {
    errors.push(`${label}: fetchedAt is after verifiedAt`);
  }
}

export function crossValidate(docs, now = Date.now()) {
  const errors = [];

  for (const name of DOCUMENTS) {
    if (!docs[name]) errors.push(`${name}: document missing`);
  }
  if (errors.length > 0) return errors;

  for (const name of DOCUMENTS) {
    if (docs[name].schemaVersion !== SCHEMA_VERSION) {
      errors.push(`${name}: schemaVersion must be ${SCHEMA_VERSION}`);
    }
    if (!isIsoDate(docs[name].generatedAt)) {
      errors.push(`${name}: generatedAt is not ISO`);
    }
  }

  const generatedAt = docs.manifest.generatedAt;
  for (const name of DOCUMENTS) {
    if (docs[name].generatedAt !== generatedAt) {
      errors.push(`${name}: generatedAt differs from manifest`);
    }
  }
  if (parseTime(generatedAt) - now > 6 * 3_600_000) {
    errors.push("manifest: generatedAt is too far in the future");
  }

  const statusIds = new Set();
  for (const source of docs.status.sources) {
    if (statusIds.has(source.id)) errors.push(`status: duplicate source ${source.id}`);
    statusIds.add(source.id);
    if (!isHttpUrl(source.url)) errors.push(`status: ${source.id} url is not absolute`);
    if (!isIsoDate(source.fetchedAt)) errors.push(`status: ${source.id} fetchedAt is not ISO`);
  }

  const manifestIds = new Set();
  for (const source of docs.manifest.sources) {
    if (manifestIds.has(source.id)) errors.push(`manifest: duplicate source ${source.id}`);
    manifestIds.add(source.id);
    const status = docs.status.sources.find((entry) => entry.id === source.id);
    if (!status) {
      errors.push(`manifest: source ${source.id} is missing from status`);
      continue;
    }
    if (status.ok !== source.ok) errors.push(`manifest: ${source.id} ok flag differs`);
    if (status.count !== source.count) errors.push(`manifest: ${source.id} count differs`);
  }
  for (const id of statusIds) {
    if (!manifestIds.has(id)) errors.push(`manifest: status source ${id} is missing`);
  }

  const expectedCounts = {
    alerts: docs.alerts.items.length,
    models: docs.models.items.length,
    stories: docs.stories.items.length,
    releases: docs.releases.items.length,
    security: docs.security.items.length,
    measurements: docs.measurements.items.length,
  };
  for (const [key, count] of Object.entries(expectedCounts)) {
    if (docs.manifest.counts[key] !== count) {
      errors.push(
        `manifest: counts.${key} is ${docs.manifest.counts[key]} but document has ${count}`,
      );
    }
  }

  const groups = [
    ["models", docs.models.items, "createdAt"],
    ["stories", docs.stories.items, "createdAt"],
    ["releases", docs.releases.items, "publishedAt"],
    ["security", docs.security.items, "publishedAt"],
  ];
  for (const [name, items, dateField] of groups) {
    const ids = new Set();
    items.forEach((item, index) => {
      const label = `${name}[${index}]`;
      if (ids.has(item.id)) errors.push(`${label}: duplicate id ${item.id}`);
      ids.add(item.id);
      if (!isIsoDate(item[dateField])) errors.push(`${label}: ${dateField} is not ISO`);
      if (!statusIds.has(item.provenance?.sourceId)) {
        errors.push(`${label}: unknown provenance source ${item.provenance?.sourceId}`);
      }
      checkProvenance(errors, label, item.provenance);
    });
  }

  const alertIds = new Set();
  docs.alerts.items.forEach((alert, index) => {
    const label = `alerts[${index}]`;
    if (alertIds.has(alert.id)) errors.push(`${label}: duplicate id ${alert.id}`);
    alertIds.add(alert.id);
    if (!statusIds.has(alert.sourceId)) errors.push(`${label}: unknown source ${alert.sourceId}`);
    if (alert.provenance?.sourceId !== alert.sourceId) {
      errors.push(`${label}: provenance source does not match sourceId`);
    }
    if (!isIsoDate(alert.publishedAt)) errors.push(`${label}: publishedAt is not ISO`);
    checkProvenance(errors, label, alert.provenance);
  });

  const measurementIds = new Set();
  docs.measurements.items.forEach((item, index) => {
    const label = `measurements[${index}]`;
    if (measurementIds.has(item.id)) errors.push(`${label}: duplicate id ${item.id}`);
    measurementIds.add(item.id);
    if (!isIsoDate(item.submittedAt)) errors.push(`${label}: submittedAt is not ISO`);
    if (item.verified && item.confidence !== "A") {
      errors.push(`${label}: verified measurement must use confidence A`);
    }
    if (!item.verified && item.confidence === "A") {
      errors.push(`${label}: unverified measurement cannot use confidence A`);
    }
  });

  const calibration = docs.calibration;
  const sliceIds = new Set();
  let calibrationSamples = 0;
  calibration.slices.forEach((slice, index) => {
    const label = `calibration.slices[${index}]`;
    if (sliceIds.has(slice.id)) errors.push(`${label}: duplicate id ${slice.id}`);
    sliceIds.add(slice.id);
    if (slice.samples !== slice.measurementIds.length) {
      errors.push(`${label}: samples does not match measurementIds`);
    }
    for (const id of slice.measurementIds) {
      if (!measurementIds.has(id)) errors.push(`${label}: unknown measurement ${id}`);
    }
    calibrationSamples += slice.samples;
  });
  if (calibration.summary.slices !== calibration.slices.length) {
    errors.push("calibration: summary.slices does not match slices");
  }
  if (calibration.summary.samples !== calibrationSamples) {
    errors.push("calibration: summary.samples does not match slices");
  }
  for (const runtime of calibration.runtimes) {
    const label = `calibration.runtimes.${runtime.id}`;
    if (runtime.factor < 0.75 || runtime.factor > 1.25) {
      errors.push(`${label}: factor is outside the safe 0.75–1.25 band`);
    }
    if (runtime.applied !== runtime.samples >= 2) {
      errors.push(`${label}: applied must be true only with at least two samples`);
    }
    const runtimeSlices = calibration.slices.filter((slice) => slice.runtime === runtime.id);
    if (runtime.slices !== runtimeSlices.length) {
      errors.push(`${label}: slice count does not match`);
    }
    const samples = runtimeSlices.reduce((sum, slice) => sum + slice.samples, 0);
    if (runtime.samples !== samples) errors.push(`${label}: sample count does not match`);
  }
  for (const id of new Set(calibration.slices.map((slice) => slice.runtime))) {
    if (!calibration.runtimes.some((runtime) => runtime.id === id)) {
      errors.push(`calibration: runtime ${id} is missing from runtimes`);
    }
  }

  return errors;
}

export async function loadPublished(dir) {
  const docs = {};
  const entries = await readdir(dir);
  for (const name of DOCUMENTS) {
    const file = entries.includes(`${name}.json`);
    if (!file) continue;
    docs[name] = JSON.parse(await readFile(join(dir, `${name}.json`), "utf8"));
  }
  return docs;
}

export async function validatePublished(dir, now = Date.now()) {
  const docs = await loadPublished(dir);
  const errors = [];

  for (const name of DOCUMENTS) {
    if (!docs[name]) {
      errors.push(`${name}: file missing`);
      continue;
    }
    const result = await validateDocument(name, docs[name]);
    errors.push(...result.errors);
  }

  errors.push(...crossValidate(docs, now));
  return { ok: errors.length === 0, errors, docs };
}
