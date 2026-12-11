#!/usr/bin/env node
/*
 * CycloneDX 1.5 SBOM for the web build and the desktop packages.
 *
 *   node scripts/release/sbom.mjs [output.json]
 *
 * Generated from package-lock.json, so the component list matches the exact
 * dependency tree CI installs. No network access.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

const SPDX_ID = /^[A-Za-z0-9.+-]+$/;

function licenseEntry(value) {
  if (!value) return undefined;
  if (SPDX_ID.test(value)) return { license: { id: value } };
  return { expression: value };
}

/** A deterministic UUID derived from name@version, so the same build gets the same serial. */
export function serialNumber(name, version) {
  const hex = createHash("sha256").update(`${name}@${version}`).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `urn:uuid:${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function purlFor(name, version) {
  if (name.startsWith("@")) {
    const [scope, rest] = name.slice(1).split("/");
    return `pkg:npm/%40${scope}/${rest}@${version}`;
  }
  return `pkg:npm/${name}@${version}`;
}

export function buildSbom({ pkg, lock, timestamp = new Date().toISOString() }) {
  const gathered = [];
  for (const [key, entry] of Object.entries(lock.packages ?? {})) {
    if (!key || !entry.version || entry.link) continue;
    const name = key.slice(key.lastIndexOf("node_modules/") + "node_modules/".length);
    const purl = purlFor(name, entry.version);
    const license = licenseEntry(entry.license);
    gathered.push({
      type: "library",
      "bom-ref": purl,
      name,
      version: entry.version,
      purl,
      scope: entry.dev ? "optional" : "required",
      ...(license ? { licenses: [license] } : {}),
    });
  }
  const unique = new Map();
  for (const component of gathered) unique.set(component.purl, component);
  const components = [...unique.values()].sort((a, b) => a.purl.localeCompare(b.purl));

  return {
    bomFormat: "CycloneDX",
    specVersion: "1.5",
    serialNumber: serialNumber(pkg.name, pkg.version),
    version: 1,
    metadata: {
      timestamp,
      tools: [{ vendor: "AIWatch", name: "scripts/release/sbom.mjs", version: "1" }],
      component: {
        type: "application",
        "bom-ref": purlFor(pkg.name, pkg.version),
        name: pkg.name,
        version: pkg.version,
        purl: purlFor(pkg.name, pkg.version),
        licenses: [{ license: { id: pkg.license ?? "MIT" } }],
      },
    },
    components,
  };
}

export async function writeSbom(output, options = {}) {
  const pkg = JSON.parse(await readFile(join(options.root ?? ROOT, "package.json"), "utf8"));
  const lock = JSON.parse(await readFile(join(options.root ?? ROOT, "package-lock.json"), "utf8"));
  const sbom = buildSbom({
    pkg,
    lock,
    timestamp: options.timestamp ?? new Date().toISOString(),
  });
  const file =
    output ?? join(options.root ?? ROOT, "release", `${pkg.name}-${pkg.version}.cdx.json`);
  await writeFile(file, `${JSON.stringify(sbom, null, 2)}\n`);
  return { file, components: sbom.components.length, sbom };
}

async function main() {
  const { file, components } = await writeSbom(process.argv[2]);
  console.log(`Wrote CycloneDX SBOM with ${components} components to ${file}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
