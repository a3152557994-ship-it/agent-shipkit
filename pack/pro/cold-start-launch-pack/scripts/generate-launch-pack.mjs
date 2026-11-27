#!/usr/bin/env node
/**
 * generate-launch-pack.mjs — Produces non-spammy, channel-native cold-start launch drafts
 * (`show-hn.md`, `reddit.md`, `product-hunt.md`, `v2ex-create.md`, `72h-launch-checklist.md`, `utm-links.json`).
 */

import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const out = {
    name: "My Indie Tool",
    url: "https://example.com/",
    repo: "https://github.com/example/repo",
    pain: "solving repetitive developer workflows without recurring SaaS bloat",
    tech: "pure zero-dependency Node.js & client-side WebCrypto",
    price: "$19 / ¥68 one-time buyout",
    out: "./launch-pack-out",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--") && argv[i + 1]) {
      out[a.slice(2)] = argv[++i];
    }
  }
  return out;
}

function buildUtm(baseUrl, source, medium = "launch") {
  const u = new URL(baseUrl);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", medium);
  return u.toString();
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(opts.out);
  fs.mkdirSync(outDir, { recursive: true });

  const utms = {
    hackernews: buildUtm(opts.url, "hackernews", "show_hn"),
    reddit: buildUtm(opts.url, "reddit", "organic_post"),
    producthunt: buildUtm(opts.url, "producthunt", "launch_day"),
    v2ex: buildUtm(opts.url, "v2ex", "create_node"),
  };

  const showHn = `# Show HN Title
Show HN: ${opts.name} – Open-core tool for ${opts.pain}

# Submission URL
${opts.repo}

# Maker First Comment
Hi HN,

I built ${opts.name} after getting frustrated with ${opts.pain}.

Under the hood, it runs on ${opts.tech} — no telemetry servers, no account sign-up wall, and you can test the core workflow locally right away:
Live playground: ${utms.hackernews}

The core tool is free and MIT-licensed on GitHub (${opts.repo}). Advanced batch/matrix automation is a ${opts.price} offline-verified key so I never have to charge a monthly subscription.

Would love brutal feedback on edge cases or workflow gaps I missed.
`;

  const reddit = `# r/SideProject & Niche Subreddit Draft

**Title**: I got tired of ${opts.pain}, so I built a local-first tool (${opts.name})

Hey everyone — over the past few weeks I built **${opts.name}** because existing options either required uploading sensitive data or wanted another monthly SaaS subscription.

**Technical approach**:
- Built with ${opts.tech}
- Core functionality is 100% free with zero login required
- Optional Pro workflow is a ${opts.price} (offline verified)

- Try in browser: ${utms.reddit}
- Source & CLI: ${opts.repo}

Happy to answer any questions about the implementation!
`;

  const productHunt = `# Product Hunt Listing

- **Name**: ${opts.name}
- **Tagline (<=60 chars)**: Local-first toolkit for ${opts.pain.slice(0, 36)}
- **Website**: ${utms.producthunt}
- **Maker Comment**:
  1. Problem: ${opts.pain}
  2. Architecture: ${opts.tech}
  3. Fair Pricing: Free core forever + ${opts.price} (no subscriptions).
`;

  const v2ex = `# V2EX /go/create（分享创造）发帖草稿

**标题**：做了一个纯本地免登录的开源小工具 ${opts.name}，解决 ${opts.pain}

最近自己干活时一直被一个痛点折腾：${opts.pain}。看了一圈市面上的方案，要么得把数据传上云端，要么动辄按月自动续费订阅。

索性周末用 ${opts.tech} 撸了一个干净的方案：**${opts.name}**。

- 在线直接试玩（免注册）：${utms.v2ex}
- GitHub 仓库：${opts.repo}

基础核心能力永久免费开源；重度批量能力做了个 ${opts.price} 的离线激活码（纯本地验签，不联网不搞订阅制）。欢迎各位 V 友拍砖提建议！
`;

  const runbook = `# 72-Hour Launch Execution Schedule — ${opts.name}

- [ ] **T-1h**: Verify \`llms.txt\`, JSON-LD, mobile layout, and instant \`OPC1.\` unlock on ${opts.url}
- [ ] **T+0h**: Submit \`show-hn.md\` and post maker technical comment within 2 minutes
- [ ] **T+6h**: Manually publish \`v2ex-create.md\` in \`/go/create\` during China daytime peak
- [ ] **T+24h**: Post \`reddit.md\` to 1 primary niche subreddit with real screenshot
- [ ] **T+48h**: Schedule \`product-hunt.md\` for 00:01 PST launch window
`;

  fs.writeFileSync(path.join(outDir, "show-hn.md"), showHn, "utf8");
  fs.writeFileSync(path.join(outDir, "reddit.md"), reddit, "utf8");
  fs.writeFileSync(path.join(outDir, "product-hunt.md"), productHunt, "utf8");
  fs.writeFileSync(path.join(outDir, "v2ex-create.md"), v2ex, "utf8");
  fs.writeFileSync(path.join(outDir, "72h-launch-checklist.md"), runbook, "utf8");
  fs.writeFileSync(path.join(outDir, "utm-links.json"), JSON.stringify(utms, null, 2) + "\n", "utf8");

  console.log(`Generated 4-channel cold-start launch pack -> ${outDir}`);
}

main();
