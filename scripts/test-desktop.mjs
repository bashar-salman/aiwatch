import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * Offline checks for the Tauri desktop shell. A Windows installer can only be
 * produced on Windows, but these invariants catch drift on every platform:
 * version mismatches, missing icons, wrong bundle targets and capability
 * escalation.
 */

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");

const pkg = JSON.parse(read("package.json"));
const conf = JSON.parse(read("src-tauri/tauri.conf.json"));
const cargo = read("src-tauri/Cargo.toml");
const capabilities = JSON.parse(read("src-tauri/capabilities/default.json"));
const workflow = read(".github/workflows/desktop.yml");

const cargoVersion = cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1];

assert.equal(conf.version, pkg.version, "tauri.conf.json version must match package.json");
assert.equal(cargoVersion, pkg.version, "Cargo.toml version must match package.json");
assert.equal(conf.productName, "AIWatch");
assert.match(conf.identifier, /^[a-z0-9]+(\.[a-z0-9]+)+$/, "identifier must be reverse-DNS");
assert.equal(conf.build.frontendDist, "../dist", "desktop shell must load the web build");
const csp = conf.app.security?.csp;
assert.ok(typeof csp === "string" && csp.length > 0, "desktop shell must set a CSP");
assert.match(csp, /default-src 'self'/, "CSP must default to self");
assert.match(csp, /script-src 'self'/, "CSP must not allow inline scripts");
assert.match(csp, /form-action 'none'/, "CSP must block form submissions");
assert.equal(conf.bundle.active, true);
assert.deepEqual(
  [...conf.bundle.targets].sort(),
  ["msi", "nsis"],
  "Windows targets must be exactly MSI and NSIS",
);

for (const icon of conf.bundle.icon) {
  const file = join(ROOT, "src-tauri", icon);
  assert.ok(existsSync(file), `missing icon ${icon}`);
  assert.ok(readFileSync(file).length > 1000, `icon ${icon} looks empty`);
}

const labels = conf.app.windows.map((window) => window.label);
assert.ok(labels.includes("main"), "a window labelled main is required");
assert.deepEqual(capabilities.windows, ["main"]);
assert.ok(
  capabilities.permissions.includes("core:default"),
  "capabilities must grant core:default",
);
assert.ok(
  capabilities.permissions.includes("opener:default"),
  "capabilities must allow opening external links in the browser",
);
assert.ok(
  !capabilities.permissions.some((permission) => /shell|fs|process/.test(permission)),
  "desktop shell must not request filesystem, shell or process permissions",
);

for (const needle of ["windows-latest", "npm run desktop:build", "upload-artifact"]) {
  assert.ok(workflow.includes(needle), `desktop workflow must contain ${needle}`);
}

assert.match(
  pkg.scripts["desktop:build"] ?? "",
  /tauri build --bundles msi,nsis/,
  "desktop:build must request MSI and NSIS",
);
assert.ok(pkg.scripts["desktop:test"], "missing desktop:test script");

console.log("Desktop configuration is valid");
console.log(`  version:    ${pkg.version}`);
console.log(`  identifier: ${conf.identifier}`);
console.log(`  targets:    ${conf.bundle.targets.join(", ")}`);
