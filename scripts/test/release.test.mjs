import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { auditLock } from "../release/audit-licenses.mjs";
import { checkTag } from "../release/check-tag.mjs";
import { listAssets, verifyChecksums, writeChecksums } from "../release/checksums.mjs";
import { buildSbom, purlFor } from "../release/sbom.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const readJson = async (name) => JSON.parse(await readFile(join(ROOT, name), "utf8"));

test("every version field matches package.json", async () => {
  const pkg = await readJson("package.json");
  const lock = await readJson("package-lock.json");
  const tauri = await readJson("src-tauri/tauri.conf.json");
  const cargo = await readFile(join(ROOT, "src-tauri/Cargo.toml"), "utf8");
  const citation = await readFile(join(ROOT, "CITATION.cff"), "utf8");

  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.equal(tauri.version, pkg.version);
  assert.match(cargo, new RegExp(`^version = "${pkg.version.replaceAll(".", "\\.")}"`, "m"));
  assert.match(citation, new RegExp(`^version: ${pkg.version.replaceAll(".", "\\.")}$`, "m"));

  // The UI must show the same number instead of a hardcoded string.
  assert.match(await readFile(join(ROOT, "src/pages/Settings.tsx"), "utf8"), /__APP_VERSION__/);
  assert.match(await readFile(join(ROOT, "vite.config.ts"), "utf8"), /__APP_VERSION__/);
});

test("the release tag must match the shipped version", async () => {
  const { version } = await readJson("package.json");
  assert.equal(checkTag(`v${version}`, version).ok, true);
  assert.equal(checkTag(version, version).ok, true);
  assert.equal(checkTag("v0.0.1", version).ok, false);
  assert.equal(checkTag("", version).ok, false);
});

test("checksums are written, verified and detect tampering", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiwatch-checksums-"));
  for (const [name, content] of [
    ["a.deb", "deb"],
    ["b.apk", "apk"],
    ["c.msi", "msi"],
    ["d.exe", "exe"],
  ]) {
    await writeFile(join(dir, name), content);
  }

  assert.equal((await writeChecksums(dir, { require: [".deb", ".apk"] })).ok, true);
  const text = await readFile(join(dir, "SHA256SUMS"), "utf8");
  assert.match(text, /^[a-f0-9]{64} {2}a\.deb$/m);
  assert.equal((await verifyChecksums(dir)).ok, true);

  await writeFile(join(dir, "a.deb"), "tampered");
  const broken = await verifyChecksums(dir);
  assert.equal(broken.ok, false);
  assert.ok(broken.errors.some((error) => error.includes("hash mismatch")));
});

test("a missing required asset fails the checksum step", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiwatch-checksums-"));
  await writeFile(join(dir, "a.deb"), "deb");
  const result = await writeChecksums(dir, { require: [".deb", ".apk"] });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes(".apk")));
  assert.deepEqual((await listAssets(dir)).files, ["a.deb"]);
});

test("the SBOM is CycloneDX 1.5 with unique component identities", async () => {
  const pkg = { name: "aiwatch", version: "2.0.0", license: "MIT" };
  const lock = {
    packages: {
      "": { name: "aiwatch", version: "2.0.0", license: "MIT" },
      "node_modules/react": { version: "18.3.1", license: "MIT" },
      "node_modules/@scope/pkg": { version: "1.0.0", license: "Apache-2.0 OR MIT" },
      "node_modules/dev-tool": { version: "1.0.0", license: "ISC", dev: true },
      "node_modules/linked": { link: true },
    },
  };
  const sbom = buildSbom({ pkg, lock, timestamp: "2026-12-10T00:00:00.000Z" });

  assert.equal(sbom.bomFormat, "CycloneDX");
  assert.equal(sbom.specVersion, "1.5");
  assert.match(
    sbom.serialNumber,
    /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  assert.equal(sbom.metadata.component.version, "2.0.0");
  assert.equal(sbom.components.length, 3);

  const refs = sbom.components.map((component) => component["bom-ref"]);
  assert.equal(new Set(refs).size, refs.length);
  assert.ok(refs.includes(purlFor("@scope/pkg", "1.0.0")));
  const scoped = sbom.components.find((component) => component.name === "@scope/pkg");
  assert.deepEqual(scoped.licenses, [{ expression: "Apache-2.0 OR MIT" }]);
  assert.equal(
    sbom.components.find((component) => component.name === "dev-tool").scope,
    "optional",
  );
});

test("the license audit allows permissive licenses and rejects the rest", async () => {
  const ok = auditLock({
    packages: {
      "node_modules/a": { version: "1.0.0", license: "MIT" },
      "node_modules/b": { version: "1.0.0", license: "Apache-2.0 OR MIT" },
      "node_modules/dev": { version: "1.0.0", license: "GPL-3.0", dev: true },
    },
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.checked, 2);

  const bad = auditLock({
    packages: {
      "node_modules/gpl": { version: "1.0.0", license: "GPL-3.0" },
      "node_modules/unknown": { version: "1.0.0" },
    },
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((error) => error.includes("GPL-3.0")));
  assert.ok(bad.errors.some((error) => error.includes("missing license")));
});

test("the release workflow verifies checksums, SBOM and the tag", async () => {
  const workflow = await readFile(join(ROOT, ".github/workflows/release.yml"), "utf8");
  assert.match(workflow, /check-tag\.mjs/);
  assert.match(workflow, /sbom\.mjs/);
  assert.match(workflow, /checksums\.mjs dist-release --require \.msi,\.exe,\.deb,\.apk/);
  assert.match(workflow, /checksums\.mjs dist-release --verify/);
  assert.match(workflow, /audit-licenses\.mjs/);
  assert.match(workflow, /AIWATCH_SIGNING_KEY_PEM/);
  assert.match(workflow, /sign\.mjs sign dist-release/);
  assert.match(workflow, /AIWATCH_KEYSTORE_BASE64/);
});

test("the release public key is committed for verification", async () => {
  const pem = await readFile(join(ROOT, "docs/keys/aiwatch-release.pub.pem"), "utf8");
  assert.match(pem, /^-----BEGIN PUBLIC KEY-----/);
  assert.match(pem, /^-----END PUBLIC KEY-----/m);
});
