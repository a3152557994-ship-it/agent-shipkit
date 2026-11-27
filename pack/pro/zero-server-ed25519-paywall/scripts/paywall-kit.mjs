#!/usr/bin/env node
/**
 * paywall-kit.mjs — Ed25519 Keygen, Offline OPC1 Token Issuer, Verifier, AES-256-GCM Bundle Encryptor & Scaffolder
 * Zero external dependencies (`node:crypto`).
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ENC_MAGIC = Buffer.from("OPCENC01", "ascii");

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      out[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function issueToken(privPkcs8B64, product, email, { exp = 0, plan = "lifetime", contentKey = "" } = {}) {
  const privateKey = crypto.createPrivateKey({
    key: Buffer.from(privPkcs8B64.trim(), "base64"),
    format: "der",
    type: "pkcs8",
  });
  const payload = {
    v: 1,
    p: product,
    e: email,
    plan: String(plan || "lifetime"),
    iat: Math.floor(Date.now() / 1000),
    exp: Number(exp || 0),
    ...(contentKey ? { ck: String(contentKey).trim() } : {}),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto.sign(null, Buffer.from(`OPC1.${payloadB64}`, "utf8"), privateKey).toString("base64url");
  return `OPC1.${payloadB64}.${sigB64}`;
}

function verifyToken(pubSpkiB64, token, expectedProduct) {
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== "OPC1") return { valid: false, reason: "BAD_FORMAT" };
  const publicKey = crypto.createPublicKey({
    key: Buffer.from(pubSpkiB64.trim(), "base64"),
    format: "der",
    type: "spki",
  });
  const ok = crypto.verify(
    null,
    Buffer.from(`OPC1.${parts[1]}`, "utf8"),
    publicKey,
    Buffer.from(parts[2], "base64url"),
  );
  if (!ok) return { valid: false, reason: "BAD_SIGNATURE" };
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  if (expectedProduct && payload.p !== expectedProduct && payload.p !== "*") {
    return { valid: false, reason: "PRODUCT_MISMATCH" };
  }
  if (payload.exp && Number(payload.exp) > 0 && Math.floor(Date.now() / 1000) > Number(payload.exp)) {
    return { valid: false, reason: "EXPIRED" };
  }
  return { valid: true, payload };
}

function encryptAes256Gcm(plainBuf, keyBytes) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBytes, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([ENC_MAGIC, iv, encrypted, tag]);
}

function decryptAes256Gcm(encBuf, keyBytes) {
  if (encBuf.length < 36 || !encBuf.subarray(0, 8).equals(ENC_MAGIC)) {
    throw new Error("Invalid OPCENC01 header");
  }
  const iv = encBuf.subarray(8, 20);
  const tag = encBuf.subarray(encBuf.length - 16);
  const ciphertext = encBuf.subarray(20, encBuf.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", keyBytes, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (cmd === "keygen") {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
    const pubB64 = publicKey.export({ format: "der", type: "spki" }).toString("base64");
    const privB64 = privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
    if (args.out) {
      const dir = path.resolve(args.out);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(path.join(dir, "public.spki.b64"), `${pubB64}\n`, { mode: 0o644 });
      fs.writeFileSync(path.join(dir, "private.pkcs8.b64"), `${privB64}\n`, { mode: 0o600 });
      console.log(`Generated Ed25519 keypair in ${dir}`);
    } else {
      console.log(JSON.stringify({ publicSpkiBase64: pubB64, privatePkcs8Base64: privB64 }, null, 2));
    }
    return;
  }

  if (cmd === "issue") {
    const priv = fs.existsSync(String(args.priv))
      ? fs.readFileSync(String(args.priv), "utf8")
      : String(args.priv || "");
    const tok = issueToken(priv, String(args.product || "app"), String(args.email || "buyer@example.com"), {
      exp: args.exp,
      plan: args.plan,
      contentKey: args["content-key"] || "",
    });
    console.log(tok);
    return;
  }

  if (cmd === "verify") {
    const pub = fs.existsSync(String(args.pub))
      ? fs.readFileSync(String(args.pub), "utf8")
      : String(args.pub || "");
    console.log(JSON.stringify(verifyToken(pub, args.token, args.product), null, 2));
    return;
  }

  if (cmd === "encrypt") {
    const inFile = path.resolve(String(args.in));
    const outFile = path.resolve(String(args.out));
    const keyBytes = args.key ? Buffer.from(String(args.key).trim(), "base64url") : crypto.randomBytes(32);
    const enc = encryptAes256Gcm(fs.readFileSync(inFile), keyBytes);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, enc);
    const keyB64Url = keyBytes.toString("base64url");
    if (args["key-out"]) {
      const kp = path.resolve(String(args["key-out"]));
      fs.mkdirSync(path.dirname(kp), { recursive: true, mode: 0o700 });
      fs.writeFileSync(kp, `${keyB64Url}\n`, { mode: 0o600 });
    }
    console.log(JSON.stringify({ encryptedFile: outFile, bytes: enc.length, contentKeyB64Url: keyB64Url }, null, 2));
    return;
  }

  if (cmd === "decrypt") {
    const inFile = path.resolve(String(args.in));
    const outFile = path.resolve(String(args.out));
    const rawKey = fs.existsSync(String(args.key)) ? fs.readFileSync(String(args.key), "utf8") : String(args.key || "");
    const dec = decryptAes256Gcm(fs.readFileSync(inFile), Buffer.from(rawKey.trim(), "base64url"));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, dec);
    console.log(JSON.stringify({ decryptedFile: outFile, bytes: dec.length }, null, 2));
    return;
  }

  if (cmd === "scaffold") {
    const outDir = path.resolve(String(args.out || "./paywall-out"));
    const slug = String(args.product || "my-product");
    const pub = String(args.pub || "REPLACE_WITH_YOUR_SPKI_BASE64");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, "verifier.mjs"),
      `import crypto from "node:crypto";\nexport const PUBLIC_SPKI = "${pub}";\nexport function verify(token) {\n  const [h, p, s] = String(token || "").trim().split(".");\n  if (h !== "OPC1" || !p || !s) return { valid: false };\n  const pubKey = crypto.createPublicKey({ key: Buffer.from(PUBLIC_SPKI, "base64"), format: "der", type: "spki" });\n  if (!crypto.verify(null, Buffer.from("OPC1." + p), pubKey, Buffer.from(s, "base64url"))) return { valid: false };\n  const payload = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));\n  if (payload.exp && payload.exp > 0 && Math.floor(Date.now() / 1000) > payload.exp) return { valid: false, reason: "EXPIRED" };\n  return { valid: payload.p === "${slug}" || payload.p === "*", payload };\n}\n`,
    );
    fs.writeFileSync(
      path.join(outDir, "paywall-webcrypto.js"),
      `export const PUBLIC_SPKI = "${pub}";\nexport async function verifyWeb(token, slug = "${slug}") {\n  const [h, p, s] = String(token || "").trim().split(".");\n  if (h !== "OPC1" || !p || !s) return { valid: false, reason: "BAD_FORMAT" };\n  const b64u = (v) => Uint8Array.from(atob(v.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((v.length + 3) % 4)), c => c.charCodeAt(0));\n  const key = await crypto.subtle.importKey("spki", Uint8Array.from(atob(PUBLIC_SPKI), c => c.charCodeAt(0)), { name: "Ed25519" }, false, ["verify"]);\n  const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, b64u(s), new TextEncoder().encode("OPC1." + p));\n  if (!ok) return { valid: false, reason: "BAD_SIGNATURE" };\n  const payload = JSON.parse(new TextDecoder().decode(b64u(p)));\n  if (payload.p !== slug && payload.p !== "*") return { valid: false, reason: "PRODUCT_MISMATCH" };\n  if (payload.exp && payload.exp > 0 && Math.floor(Date.now() / 1000) > payload.exp) return { valid: false, reason: "EXPIRED" };\n  return { valid: true, payload };\n}\n`,
    );
    console.log(`Scaffolded verifier.mjs & paywall-webcrypto.js for "${slug}" -> ${outDir}`);
    return;
  }

  console.error("Commands: keygen | issue | verify | encrypt | decrypt | scaffold");
  process.exitCode = 1;
}

main();
