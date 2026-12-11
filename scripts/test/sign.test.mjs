import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generateSigningKey, keyId, signChecksums, verifyChecksums } from "../release/sign.mjs";

const CHECKSUMS = "0123456789abcdef  aiwatch_2.0.0_amd64.deb\n";

test("a generated Ed25519 key signs and verifies a checksums file", () => {
  const { privatePem, publicPem } = generateSigningKey();
  const signature = signChecksums(CHECKSUMS, privatePem);
  assert.equal(verifyChecksums(CHECKSUMS, signature, publicPem), true);
  assert.match(keyId(publicPem), /^[a-f0-9]{16}$/);
});

test("tampering with the checksums invalidates the signature", () => {
  const { privatePem, publicPem } = generateSigningKey();
  const signature = signChecksums(CHECKSUMS, privatePem);
  assert.equal(verifyChecksums(`${CHECKSUMS}tampered  x\n`, signature, publicPem), false);
});

test("a different key cannot verify the signature", () => {
  const signer = generateSigningKey();
  const other = generateSigningKey();
  const signature = signChecksums(CHECKSUMS, signer.privatePem);
  assert.equal(verifyChecksums(CHECKSUMS, signature, other.publicPem), false);
  assert.notEqual(keyId(signer.publicPem), keyId(other.publicPem));
});

test("signature files are detached and base64 encoded", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiwatch-sign-"));
  const { privatePem } = generateSigningKey();
  await writeFile(join(dir, "SHA256SUMS"), CHECKSUMS);
  const signature = signChecksums(
    await (await import("node:fs/promises")).readFile(join(dir, "SHA256SUMS"), "utf8"),
    privatePem,
  );
  assert.match(signature.trim(), /^[A-Za-z0-9+/]+=*$/);
  assert.ok(
    Buffer.from(signature.trim(), "base64").length === 64,
    "ed25519 signatures are 64 bytes",
  );
});
