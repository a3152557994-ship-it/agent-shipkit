---
name: cold-start-launch-pack
description: Generate authentic, anti-ban developer launch copy, UTM attribution links, Xiaohongshu/V2EX native seeding notes, and a 72-hour distribution runbook across Show HN, Reddit, Product Hunt, and V2EX.
---

# Cold-Start Launch Matrix (`cold-start-launch-pack`)

Great micro-tools die at `0` users when founders paste emoji-stuffed, hyperbolic AI marketing copy onto Hacker News, Reddit, or V2EX and get flagged or downvoted in minutes. This skill generates **platform-native, engineering-first launch drafts** tailored to each community's unwritten moderation rules.

## Channel-Native Anti-Ban Rules

### 1. Hacker News (`Show HN`)
- **Title Formula**: `Show HN: <Product> – <Factual <=60-char technical mechanism>`
  - Good: `Show HN: Agent-Guard – Zero-dep CLI to catch runaway Claude/Codex token loops`
  - Banned style: `🚀 Show HN: Revolutionary AI Guard that saves 100x API costs!!`
- **Submission URL**: Link directly to the GitHub repo or zero-login interactive playground (never a waitlist or paywall-only page).
- **First Comment**: Post within 2 minutes of submission covering: (1) exact bug/bill that triggered building it, (2) architectural trade-offs (e.g., zero npm deps, WebCrypto Ed25519, local WASM/PDF engine), (3) clear split between MIT free core and one-time Pro buyout.

### 2. Reddit (`r/SideProject`, `r/commandline`, `r/selfhosted`, `r/macapps`, niche subs)
- **90/10 Value Ratio**: Put the full breakdown, benchmark numbers, or step-by-step fix inside the post body so readers get value without clicking out.
- **No Link Shorteners**: Never use `bit.ly` or redirect trackers (triggers Reddit global spam filter); use clean canonical URLs with standard UTM parameters at the bottom.

### 3. Product Hunt
- **Tagline**: `<= 60` characters, outcome-driven, zero jargon.
- **Gallery Asset Order**: Slide 1 = Interactive before/after result; Slide 2 = 100% local privacy architecture diagram; Slide 3 = One-time buyout vs subscription comparison.

### 4. V2EX (`/go/create` 分享创造) & 国内社区手发规范
- **叙事结构**：「自己干活踩了什么具体坑 → 市面上现有工具为什么难用（传云端泄密 / 自动续费刺客 / 糊图乱码）→ 纯本地技术方案怎么解的 → 基础版永久免费免注册，重度版一杯奶茶钱买断」。
- **人工发布红线**：小红书、知乎、抖音、X、V2EX 等公域社区严禁脚本自动群发刷屏；统一在本地生成草稿与首图后人工审校发布。

## CLI Generator Usage

```bash
node <skill_dir>/scripts/generate-launch-pack.mjs \
  --name "Store Radar MCP" \
  --url "https://example.github.io/store-radar-mcp/" \
  --repo "https://github.com/user/store-radar-mcp" \
  --pain "validating App Store niches without $99/mo ASO SaaS subscriptions" \
  --tech "zero-dependency Node >=20 MCP server + offline Ed25519 licensing" \
  --price "$19 / ¥68 one-time buyout" \
  --out ./launch-kit
```

Outputs `show-hn.md`, `reddit.md`, `product-hunt.md`, `v2ex-create.md`, `72h-launch-checklist.md`, and `utm-links.json`. Check [CHECKLIST.md](./CHECKLIST.md) before posting.
