/**
 * Agent ShipKit — Ed25519 `OPC1.` License Verifier, AES-256-GCM Pro Bundle Crypto & Catalog Metadata
 * Zero external dependencies (`node:crypto` & Browser WebCrypto compatible).
 */

import crypto from "node:crypto";

export const PRODUCT_SLUG = "agent-shipkit";
export const PUBLIC_SPKI_BASE64 = "MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=";
export const ENC_MAGIC_STR = "OPCENC01";
export const KEY_DERIVATION_DOMAIN = "OPC1-AES256GCM-SHIPKIT-PRO-V1:";

export const SKILL_CATALOG = [
  {
    id: "geo-llms-auditor",
    tier: "free",
    titleEn: "GEO & llms.txt Site Auditor",
    titleZh: "网站 AI 可见度体检与 llms.txt 生成器",
    script: "scripts/audit-geo.mjs",
    summary: "Audits any URL or HTML file for ChatGPT/Perplexity/Claude citation readiness (0–100 score) and generates standard llms.txt + Schema.org JSON-LD.",
  },
  {
    id: "appstore-pain-miner",
    tier: "pro",
    titleEn: "App Store 1–3★ Pain Miner & Pricing Anchor",
    titleZh: "App Store 1–3★ 痛点挖掘与买断定价锚点",
    script: "scripts/mine-appstore.mjs",
    summary: "Mines Apple iTunes Search + Customer Reviews RSS, computes a 0–100 Opportunity Score, clusters 1–3★ user rage points, and outputs localized anti-subscription buyout briefs.",
  },
  {
    id: "zero-server-ed25519-paywall",
    tier: "pro",
    titleEn: "Zero-Server Ed25519 Offline Paywall & AES-GCM Kit",
    titleZh: "零服务器 Ed25519 离线发码与 AES-256-GCM 加密直下套件",
    script: "scripts/paywall-kit.mjs",
    summary: "Generates Ed25519 keypairs, signs offline OPC1.<payload>.<sig> keys, encrypts Pro bundles with AES-256-GCM, and scaffolds Node + WebCrypto browser paywalls with $0/mo backend cost.",
  },
  {
    id: "runaway-token-guard",
    tier: "pro",
    titleEn: "Runaway Token & Loop Circuit Breaker",
    titleZh: "AI 编程日志监控与死循环预算熔断器",
    script: "scripts/token-guard.mjs",
    summary: "Scans active JSONL coding-agent logs for prompt-cache misses, repeated tool-call failure loops, and file thrashing, enforcing hard USD budget thresholds.",
  },
  {
    id: "sunk-cost-cro-landing",
    tier: "pro",
    titleEn: "Sunk-Cost CRO Bilingual Landing Generator",
    titleZh: "沉没成本高转化双语落地页生成器",
    script: "scripts/scaffold-landing.mjs",
    summary: "Scaffolds a complete 'Tool-First, Paywall-After-Aha-Moment' bilingual static site with unified checkout modal and WebCrypto instant unlock ready for GitHub Pages.",
  },
  {
    id: "cold-start-launch-pack",
    tier: "pro",
    titleEn: "Cold-Start Launch Matrix Generator",
    titleZh: "Show HN / Reddit / PH / V2EX 冷启动矩阵脚本",
    script: "scripts/generate-launch-pack.mjs",
    summary: "Generates non-promotional, platform-native launch posts, UTM tracking links, and a 72-hour launch execution checklist from your repo metadata.",
  },
];

function fromBase64Url(str) {
  const normalized = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(normalized + pad, "base64");
}

export function verifyShipkitLicense(
  token,
  expectedProduct = PRODUCT_SLUG,
  pubSpkiBase64 = PUBLIC_SPKI_BASE64,
) {
  if (typeof token !== "string" || !token.trim()) {
    return { valid: false, reason: "INVALID_TYPE" };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "OPC1" || !parts[1] || !parts[2]) {
    return { valid: false, reason: "BAD_FORMAT" };
  }

  try {
    const [, payloadB64, sigB64] = parts;
    const publicKey = crypto.createPublicKey({
      key: Buffer.from(pubSpkiBase64, "base64"),
      format: "der",
      type: "spki",
    });
    const sigOk = crypto.verify(
      null,
      Buffer.from(`OPC1.${payloadB64}`, "utf8"),
      publicKey,
      fromBase64Url(sigB64),
    );
    if (!sigOk) {
      return { valid: false, reason: "BAD_SIGNATURE" };
    }

    const payload = JSON.parse(fromBase64Url(payloadB64).toString("utf8"));
    if (!payload || typeof payload !== "object" || !("p" in payload)) {
      return { valid: false, reason: "MISSING_FIELDS", payload };
    }
    if (expectedProduct && payload.p !== expectedProduct && payload.p !== "*") {
      return { valid: false, reason: "PRODUCT_MISMATCH", payload };
    }
    if (typeof payload.exp === "number" && payload.exp > 0) {
      if (Math.floor(Date.now() / 1000) > payload.exp) {
        return { valid: false, reason: "EXPIRED", payload };
      }
    }
    return { valid: true, payload };
  } catch (err) {
    return { valid: false, reason: "VERIFY_ERROR", message: err.message };
  }
}

/**
 * Resolve 32-byte AES-256-GCM symmetric key from either an embedded `payload.ck`
 * field inside a newly minted `OPC1.` license OR deterministic SHA-256 derivation
 * bound to the verified Ed25519 SPKI public key (for existing `OPC1.` / `*` holders).
 */
export function resolveShipkitAesKey(payload = {}, pubSpkiBase64 = PUBLIC_SPKI_BASE64) {
  if (payload && typeof payload.ck === "string" && payload.ck.trim()) {
    const raw = fromBase64Url(payload.ck.trim());
    if (raw.length === 32) return raw;
  }
  return crypto
    .createHash("sha256")
    .update(`${KEY_DERIVATION_DOMAIN}${pubSpkiBase64}`, "utf8")
    .digest();
}

/**
 * Encrypt raw `.zip` bytes into `OPCENC01 || 12-byte IV || ciphertext || 16-byte GCM tag`
 * (directly compatible with Browser `crypto.subtle.decrypt({ name: "AES-GCM", iv }, ...)`).
 */
export function encryptProBundleAesGcm(zipBuffer, keyBytes = resolveShipkitAesKey()) {
  const magic = Buffer.from(ENC_MAGIC_STR, "ascii");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBytes, iv);
  const ciphertext = Buffer.concat([cipher.update(zipBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([magic, iv, ciphertext, authTag]);
}

/**
 * Verify `OPC1.` Ed25519 signature first, then decrypt `agent-shipkit-pro.enc` via AES-256-GCM.
 */
export function unlockAndDecryptProBundle(
  encBuffer,
  token,
  { expectedProduct = PRODUCT_SLUG, pubSpkiBase64 = PUBLIC_SPKI_BASE64 } = {},
) {
  const verified = verifyShipkitLicense(token, expectedProduct, pubSpkiBase64);
  if (!verified.valid) {
    return { ok: false, reason: verified.reason };
  }
  const buf = Buffer.from(encBuffer);
  const magic = Buffer.from(ENC_MAGIC_STR, "ascii");
  if (buf.length < 36 || !buf.subarray(0, 8).equals(magic)) {
    return { ok: false, reason: "BAD_ENCRYPTED_HEADER" };
  }
  try {
    const keyBytes = resolveShipkitAesKey(verified.payload, pubSpkiBase64);
    const iv = buf.subarray(8, 20);
    const authTag = buf.subarray(buf.length - 16);
    const ciphertext = buf.subarray(20, buf.length - 16);
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyBytes, iv);
    decipher.setAuthTag(authTag);
    const zipBytes = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return { ok: true, payload: verified.payload, zipBytes };
  } catch (err) {
    return { ok: false, reason: "AES_GCM_DECRYPT_FAILED", message: err.message };
  }
}
