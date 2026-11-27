import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  verifyShipkitLicense,
  unlockAndDecryptProBundle,
  encryptProBundleAesGcm,
  SKILL_CATALOG,
  PUBLIC_SPKI_BASE64,
} from "../src/verify.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("Ed25519 verify helper remains intact for crypto reference tests", () => {
  assert.equal(PUBLIC_SPKI_BASE64, "MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=");
  assert.equal(SKILL_CATALOG.length, 6);

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const spkiB64 = publicKey.export({ format: "der", type: "spki" }).toString("base64");
  const now = Math.floor(Date.now() / 1000);

  const sign = (payload) => {
    const pB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sB64 = crypto.sign(null, Buffer.from(`OPC1.${pB64}`, "utf8"), privateKey).toString("base64url");
    return `OPC1.${pB64}.${sB64}`;
  };

  const valid = sign({ v: 1, p: "agent-shipkit", e: "dev@indie.io", plan: "pro", iat: now, exp: 0 });
  assert.equal(verifyShipkitLicense(valid, "agent-shipkit", spkiB64).valid, true);

  const wildcard = sign({ v: 1, p: "*", e: "vip@indie.io", plan: "bundle", iat: now, exp: 0 });
  assert.equal(verifyShipkitLicense(wildcard, "agent-shipkit", spkiB64).valid, true);

  const wrong = sign({ v: 1, p: "other-pack", e: "dev@indie.io", plan: "pro", iat: now, exp: 0 });
  assert.equal(verifyShipkitLicense(wrong, "agent-shipkit", spkiB64).reason, "PRODUCT_MISMATCH");

  const tampered = `${valid.slice(0, -3)}XYZ`;
  assert.equal(verifyShipkitLicense(tampered, "agent-shipkit", spkiB64).valid, false);
});

test("Both Starter zip and Full 6-Skill plaintext zip are built under 20MB and directly downloadable without .enc paywall", () => {
  const starterZip = path.join(ROOT, "dist", "agent-shipkit-starter-free.zip");
  const fullZip = path.join(ROOT, "dist", "agent-shipkit-full.zip");
  const docsFullZip = path.join(ROOT, "docs", "downloads", "agent-shipkit-full.zip");
  const legacyEnc = path.join(ROOT, "docs", "downloads", "agent-shipkit-pro.enc");

  assert.equal(fs.existsSync(starterZip), true);
  assert.equal(fs.existsSync(fullZip), true);
  assert.equal(fs.existsSync(docsFullZip), true);
  assert.equal(fs.existsSync(legacyEnc), false, "Legacy encrypted .enc gate must be removed");
  assert.ok(fs.statSync(fullZip).size < 20 * 1024 * 1024, "Full zip must be < 20MB");

  const fullListing = execFileSync("unzip", ["-l", fullZip], { encoding: "utf8" });
  for (const s of SKILL_CATALOG) {
    assert.match(fullListing, new RegExp(`${s.id}/SKILL\\.md`));
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, "docs", "index.html"), "utf8");
  assert.match(indexHtml, /agent-shipkit-full\.zip/);
  assert.doesNotMatch(indexHtml, /agent-shipkit-pro\.enc/);
  assert.ok(!indexHtml.includes("OPC1."), "docs/index.html must not contain OPC1. paywall prompts");
  assert.ok(indexHtml.includes("数创引擎工作室"), "docs/index.html must include studio contact");
  assert.ok(indexHtml.includes("3152557994@qq.com"), "docs/index.html must include official email");
});

test("Skill #1 `geo-llms-auditor` CLI audits HTML and outputs llms.txt + schema.jsonld", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "geo-skill-test-"));
  const scriptPath = path.join(ROOT, "pack", "free", "geo-llms-auditor", "scripts", "audit-geo.mjs");
  const docsHtml = path.join(ROOT, "docs", "index.html");

  const out = execFileSync(
    process.execPath,
    [scriptPath, "--html", docsHtml, "--base-url", "https://a3152557994-ship-it.github.io/agent-shipkit/", "--out", tmpDir, "--json"],
    { encoding: "utf8" },
  );
  const parsed = JSON.parse(out);
  assert.ok(parsed.score >= 85);
  assert.equal(fs.existsSync(path.join(tmpDir, "llms.txt")), true);
  assert.equal(fs.existsSync(path.join(tmpDir, "schema.jsonld")), true);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("All 6 Skills execute cleanly and AES-GCM helper roundtrips in memory", () => {
  const proRoot = path.join(ROOT, "pack", "pro");
  assert.equal(fs.existsSync(proRoot), true);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pro-skills-test-"));

  const s2Out = execFileSync(
    process.execPath,
    [path.join(proRoot, "appstore-pain-miner/scripts/mine-appstore.mjs"), "--country", "us", "--keyword", "teleprompter", "--offline", "--json"],
    { encoding: "utf8" },
  );
  assert.equal(JSON.parse(s2Out).competitorsAnalyzed, 3);

  const keysDir = path.join(tmpDir, "keys");
  execFileSync(process.execPath, [path.join(proRoot, "zero-server-ed25519-paywall/scripts/paywall-kit.mjs"), "keygen", "--out", keysDir]);
  const tok = execFileSync(
    process.execPath,
    [path.join(proRoot, "zero-server-ed25519-paywall/scripts/paywall-kit.mjs"), "issue", "--priv", path.join(keysDir, "private.pkcs8.b64"), "--product", "demo", "--email", "a@b.com"],
    { encoding: "utf8" },
  ).trim();
  const ver = JSON.parse(
    execFileSync(
      process.execPath,
      [path.join(proRoot, "zero-server-ed25519-paywall/scripts/paywall-kit.mjs"), "verify", "--pub", path.join(keysDir, "public.spki.b64"), "--token", tok, "--product", "demo"],
      { encoding: "utf8" },
    ),
  );
  assert.equal(ver.valid, true);

  const sampleLog = path.join(tmpDir, "session.jsonl");
  fs.writeFileSync(
    sampleLog,
    [
      JSON.stringify({ model: "claude-sonnet", usage: { input_tokens: 1200, output_tokens: 300 }, tool_calls: [{ name: "bash", arguments: { cmd: "npm test" } }] }),
      JSON.stringify({ model: "claude-sonnet", usage: { input_tokens: 1400, output_tokens: 250 }, tool_calls: [{ name: "read", arguments: { file: "a.js" } }] }),
    ].join("\n"),
  );
  const guardOut = JSON.parse(
    execFileSync(
      process.execPath,
      [path.join(proRoot, "runaway-token-guard/scripts/token-guard.mjs"), "--log", sampleLog, "--budget-usd", "5.0", "--json"],
      { encoding: "utf8" },
    ),
  );
  assert.equal(guardOut.tripped, false);

  const siteOut = path.join(tmpDir, "landing");
  execFileSync(process.execPath, [path.join(proRoot, "sunk-cost-cro-landing/scripts/scaffold-landing.mjs"), "--slug", "demo-app", "--out", siteOut]);
  assert.equal(fs.existsSync(path.join(siteOut, "index.html")), true);

  const launchOut = path.join(tmpDir, "launch");
  execFileSync(process.execPath, [path.join(proRoot, "cold-start-launch-pack/scripts/generate-launch-pack.mjs"), "--name", "DemoTool", "--out", launchOut]);
  assert.equal(fs.existsSync(path.join(launchOut, "show-hn.md")), true);

  // Verify pure crypto helper roundtrip
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const testSpkiB64 = publicKey.export({ format: "der", type: "spki" }).toString("base64");
  const customKey = crypto.randomBytes(32);
  const samplePlain = fs.readFileSync(path.join(ROOT, "dist", "agent-shipkit-full.zip"));
  const customEnc = encryptProBundleAesGcm(samplePlain, customKey);
  const pB64 = Buffer.from(
    JSON.stringify({ v: 1, p: "agent-shipkit", e: "dev@open.io", plan: "pro", iat: Math.floor(Date.now() / 1000), exp: 0, ck: customKey.toString("base64url") }),
    "utf8",
  ).toString("base64url");
  const sB64 = crypto.sign(null, Buffer.from(`OPC1.${pB64}`, "utf8"), privateKey).toString("base64url");
  const decRes = unlockAndDecryptProBundle(customEnc, `OPC1.${pB64}.${sB64}`, { pubSpkiBase64: testSpkiB64 });
  assert.equal(decRes.ok, true);
  assert.equal(decRes.zipBytes.length, samplePlain.length);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
