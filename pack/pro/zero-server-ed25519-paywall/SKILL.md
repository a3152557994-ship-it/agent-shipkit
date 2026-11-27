---
name: zero-server-ed25519-paywall
description: Implement a $0/month zero-backend offline Ed25519 cryptographic license system (`OPC1.<payload>.<sig>`) and AES-256-GCM encrypted Pro asset delivery across Node.js CLIs, Cloudflare Workers, Browser Extensions, and static sites.
---

# Zero-Server Ed25519 Offline Paywall & Encrypted Delivery (`zero-server-ed25519-paywall`)

Ship commercial CLIs, MCP servers, MV3 browser extensions, and GitHub Pages micro-tools **with $0/month backend infrastructure cost, zero database maintenance, and zero plaintext Pro bundle leaks**.

## Architecture Overview

1. **Asymmetric License Signing (`Ed25519`)**:
   - **Token Format**: `OPC1.<base64url(JSON_payload)>.<base64url(Ed25519_signature)>`
   - **Signed Message**: Exact UTF-8 bytes of `OPC1.${payloadB64}` (prevents prefix confusion and header stripping).
   - **Payload Schema**:
     ```json
     {
       "v": 1,
       "p": "your-product-slug",
       "e": "buyer@domain.com",
       "plan": "lifetime",
       "iat": 1763000000,
       "exp": 0,
       "ck": "<optional_base64url_32byte_aes256_key>"
     }
     ```
   - **Wildcard Bundle Support**: Setting `"p": "*"` creates an All-Access Master Key accepted across your entire micro-tool matrix.
2. **Zero-Server Encrypted Asset Delivery (`AES-256-GCM`)**:
   - Never leave paid `.zip` or `.pdf` bundles unencrypted in public `docs/downloads/` directories where anyone can guess the URL.
   - Encrypt commercial archives at build time into `.enc` (`OPCENC01` 8-byte header + 12-byte random IV + AES-256-GCM ciphertext + 16-byte auth tag).
   - Decrypt directly inside the buyer's browser via `crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data)` right after `Ed25519` signature verification passes.

## CLI Toolkit Commands

```bash
# 1. Generate Ed25519 keypair (private key auto-locked to chmod 600; NEVER commit to Git)
node <skill_dir>/scripts/paywall-kit.mjs keygen --out ~/.config/my-paywall-keys

# 2. Issue a single-product or All-Access ("*") lifetime license token
node <skill_dir>/scripts/paywall-kit.mjs issue \
  --priv ~/.config/my-paywall-keys/private.pkcs8.b64 \
  --product my-cli \
  --email buyer@acme.io \
  --plan lifetime

# 3. Verify any OPC1. token from terminal or CI
node <skill_dir>/scripts/paywall-kit.mjs verify \
  --pub ~/.config/my-paywall-keys/public.spki.b64 \
  --token "OPC1.eyJ2Ijox..." \
  --product my-cli

# 4. Encrypt & decrypt a paid Pro .zip archive with AES-256-GCM
node <skill_dir>/scripts/paywall-kit.mjs encrypt \
  --in ./release/pro-bundle.zip \
  --out ./docs/downloads/pro-bundle.enc \
  --key-out ~/.config/my-paywall-keys/content-key.b64

# 5. Scaffold drop-in Node.js + Browser WebCrypto verifier modules
node <skill_dir>/scripts/paywall-kit.mjs scaffold \
  --product my-cli \
  --pub "<PUBLIC_SPKI_BASE64>" \
  --out ./src/paywall
```

## Critical Security Rules
1. **Client-Side Paywall Hardening**: Never hide Pro features using CSS `display: none` or a mutable global boolean `window.isPro = true` while shipping unredacted Pro data in DOM/JSON. Gate data generation or decrypt encrypted `.enc` bytes only after `crypto.subtle.verify("Ed25519", ...)` returns `true`.
2. **Webhook Auto-Issuance**: When pairing with Stripe / Creem / LemonSqueezy webhooks on Cloudflare Workers, verify `HMAC-SHA256` over the raw request body before importing `PKCS#8` Ed25519 private key from Worker Secrets.
3. **Audit Before Release**: Walk through [CHECKLIST.md](./CHECKLIST.md) before pushing to public GitHub.
