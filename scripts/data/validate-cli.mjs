import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePublished } from "./validate.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DIR = join(ROOT, "data", "published");

const result = await validatePublished(DIR);
if (!result.ok) {
  console.error(`Published data is invalid (${result.errors.length} error(s)):`);
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log("Published data is valid");
console.log(
  `  ${result.docs.manifest.counts.alerts} alerts, ${result.docs.manifest.counts.models} models, ${result.docs.manifest.counts.stories} stories, ${result.docs.manifest.counts.releases} releases, ${result.docs.manifest.counts.security} advisories, ${result.docs.manifest.counts.measurements ?? 0} measurements`,
);
console.log(
  `  accuracy: ${result.docs.calibration.summary.samples} samples across ${result.docs.calibration.summary.slices} configurations (${result.docs.calibration.summary.confidence})`,
);
console.log(`  generated: ${result.docs.manifest.generatedAt}`);
