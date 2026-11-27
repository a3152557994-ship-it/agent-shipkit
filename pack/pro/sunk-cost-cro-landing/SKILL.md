---
name: sunk-cost-cro-landing
description: Design and scaffold high-conversion bilingual indie landing pages using the "Interactive-Tool-First, Paywall-After-Aha-Moment" (Sunk-Cost CRO) architecture with unified checkout modal, WebCrypto Ed25519 instant unlock, and GEO metadata.
---

# Sunk-Cost CRO Bilingual Landing Page Generator (`sunk-cost-cro-landing`)

Cold traffic from Hacker News, Reddit, Product Hunt, V2EX, or AI search engines bounces within 4 seconds when greeted by generic SaaS hero illustrations or a forced registration wall. Convert skeptical technical and B2B visitors by placing the **working local tool workspace above the fold**.

## 5-Step Sunk-Cost Conversion Architecture

1. **Above-the-Fold Live Workspace (Zero Sign-Up)**:
   - Visitors either drop their real file/text OR click a 1-click **"Load Realistic Trap Sample"** button to witness deterministic results in `< 300ms`.
2. **Privacy Trust Ribbon**:
   - Explicitly prove local execution (*"100% Client-Side Processing · Works Air-Gapped · Verify 0-Byte Upload in DevTools Network Tab"*).
3. **Aha-Moment Sunk-Cost Paywall**:
   - Free tier delivers genuine single-item utility + full problem count; Pro tier gates multi-file batch merge, high-DPI multi-page export, or redacted risk details right when buyer intent peaks.
4. **Zero-Dead-End Unified Checkout Modal**:
   - Never rely on naked `mailto:` links that silently fail on desktop browsers without a mail client configured.
   - Provide a modal with: (a) Single Buyout vs All-Access Bundle selector, (b) **1-Click Copy Order Command**, (c) **Support QQ / Email quick copy**, and (d) **In-Modal Live WebCrypto `OPC1.` Instant Unlock**.
5. **GEO / AI Search Citation Readiness**:
   - Ship `llms.txt`, `robots.txt` (allowing `GPTBot`, `ClaudeBot`, `PerplexityBot`), `sitemap.xml`, and `SoftwareApplication` + `FAQPage` JSON-LD together with `index.html`.

## CLI Generator Usage

```bash
node <skill_dir>/scripts/scaffold-landing.mjs \
  --slug seal-pdf \
  --title "Seal-PDF — Local Transparent Signature & Straddle Stamp" \
  --price-usd 9.9 \
  --price-cny 15 \
  --bundle-usd 14.99 \
  --bundle-cny 39 \
  --email 3152557994@qq.com \
  --qq 3152557994 \
  --pub-key "MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=" \
  --base-url "https://example.github.io/seal-pdf/" \
  --out ./docs
```

## Conversion Audit Rules
Run `geo-llms-auditor` against the generated `docs/index.html` and verify every item in [CHECKLIST.md](./CHECKLIST.md) before enabling GitHub Pages.
