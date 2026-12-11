#!/usr/bin/env node
/*
 * Detached Ed25519 signatures for release checksums.
 *
 *   node scripts/release/sign.mjs generate
 *   node scripts/release/sign.mjs sign   release/2.0.0
 *   node scripts/release/sign.mjs verify release/2.0.0
 *
 * The private key never enters the repository. It defaults to
 * ~/.config/aiwatch/release-signing-key.pem (override with AIWATCH_SIGNING_KEY)
 * and must be backed up offline. The public key is committed under docs/keys/.
 */
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
  verify,
} from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const PUBLIC_KEY_PATH = join(ROOT, "docs", "keys", "aiwatch-release.pub.pem");
const DEFAULT_PRIVATE_KEY = join(homedir(), ".config", "aiwatch", "release-signing-key.pem");
export const CHECKSUMS = "SHA256SUMS";
export const SIGNATURE = "SHA256SUMS.sig";

export function keyId(publicKeyPem) {
  const der = createPublicKey(publicKeyPem).export({ type: "spki", format: "der" });
  return createHash("sha256").update(der).digest("hex").slice(0, 16);
}

export function generateSigningKey() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return {
    privatePem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

export function signChecksums(checksums, privatePem) {
  const signature = sign(null, Buffer.from(checksums), createPrivateKey(privatePem));
  return `${signature.toString("base64")}\n`;
}

export function verifyChecksums(checksums, signatureBase64, publicPem) {
  try {
    return verify(
      null,
      Buffer.from(checksums),
      createPublicKey(publicPem),
      Buffer.from(signatureBase64.trim(), "base64"),
    );
  } catch {
    return false;
  }
}

async function generate() {
  const privatePath = process.env.AIWATCH_SIGNING_KEY || DEFAULT_PRIVATE_KEY;
  const { privatePem, publicPem } = generateSigningKey();
  await mkdir(dirname(privatePath), { recursive: true, mode: 0o700 });
  await writeFile(privatePath, privatePem, { mode: 0o600 });
  await mkdir(dirname(PUBLIC_KEY_PATH), { recursive: true });
  await writeFile(PUBLIC_KEY_PATH, publicPem);
  console.log(`Private key: ${privatePath} (chmod 600, back it up offline)`);
  console.log(`Public key:  ${PUBLIC_KEY_PATH}`);
  console.log(`Key id:      ${keyId(publicPem)}`);
}

async function signBundle(dir) {
  const privatePath = process.env.AIWATCH_SIGNING_KEY || DEFAULT_PRIVATE_KEY;
  const checksums = await readFile(join(dir, CHECKSUMS), "utf8");
  const privatePem = await readFile(privatePath, "utf8");
  const publicPem = await readFile(PUBLIC_KEY_PATH, "utf8");
  const signature = signChecksums(checksums, privatePem);
  const document = {
    algorithm: "ed25519",
    keyId: keyId(publicPem),
    file: CHECKSUMS,
    createdAt: new Date().toISOString(),
    signature: signature.trim(),
  };
  await writeFile(join(dir, SIGNATURE), `${JSON.stringify(document, null, 2)}\n`);
  console.log(`Signed ${join(dir, CHECKSUMS)} with key ${document.keyId}`);
}

async function verifyBundle(dir, pubPath = PUBLIC_KEY_PATH) {
  const checksums = await readFile(join(dir, CHECKSUMS), "utf8");
  const document = JSON.parse(await readFile(join(dir, SIGNATURE), "utf8"));
  const publicPem = await readFile(pubPath, "utf8");
  if (document.algorithm !== "ed25519") {
    console.error(`Unsupported signature algorithm: ${document.algorithm}`);
    process.exitCode = 1;
    return;
  }
  if (document.keyId !== keyId(publicPem)) {
    console.error(`Signature key id ${document.keyId} does not match ${keyId(publicPem)}`);
    process.exitCode = 1;
    return;
  }
  if (!verifyChecksums(checksums, document.signature ?? "", publicPem)) {
    console.error("Signature verification failed.");
    process.exitCode = 1;
    return;
  }
  console.log(`Signature valid (key ${document.keyId}) for ${join(dir, CHECKSUMS)}`);
}

async function main() {
  const [command, target] = process.argv.slice(2);
  if (command === "generate") return generate();
  if (command === "sign") {
    if (!target) throw new Error("usage: sign.mjs sign <release-dir>");
    return signBundle(target);
  }
  if (command === "verify") {
    if (!target) throw new Error("usage: sign.mjs verify <release-dir>");
    return verifyBundle(target);
  }
  throw new Error("usage: sign.mjs generate|sign|verify [dir]");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
