#!/usr/bin/env node
/**
 * appstore-pain-miner — Mines Apple App Store competitors, calculates Opportunity Score (0–100),
 * clusters 1-3★ user complaints, and exports localized buyout battlecards.
 * Usage:
 *   node mine-appstore.mjs --country us --keyword "habit tracker" [--offline] [--json] [--out ./brief.md]
 */

import fs from "node:fs";
import path from "node:path";

const SAMPLE_OFFLINE = {
  apps: [
    { trackId: 101, trackName: "PromptPro Auto-Sub", formattedPrice: "Free", averageUserRating: 3.5, userRatingCount: 5400 },
    { trackId: 102, trackName: "QuickScript Overlay", formattedPrice: "Free", averageUserRating: 3.8, userRatingCount: 2910 },
    { trackId: 103, trackName: "PureBoard Classic", formattedPrice: "$14.99", averageUserRating: 4.4, userRatingCount: 610 },
  ],
  reviews: [
    { rating: 1, title: "Sneaky $59.99/yr auto-renew!", content: "Charged annual subscription after 3-day trial without reminder." },
    { rating: 2, title: "Crashes during 4K recording", content: "Floating window freezes and loses saved scripts." },
    { rating: 1, title: "Forced login + full screen popup ads", content: "Requires account sign up just to read local text." },
  ],
};

const PRICING_ANCHORS = {
  cn: "¥15–¥28 一次性买断（对比竞品 ¥98–¥198/年自动续费）",
  jp: "¥1,500–¥2,800 買い切り（サブスク不要）",
  de: "€12.99–€24.99 Einmalkauf (100% lokal & DSGVO-konform)",
  gb: "£9.99–£19.99 Lifetime Buyout",
  us: "$9.99–$19.00 Lifetime Buyout",
};

function parseArgs(argv) {
  const out = { country: "us", keyword: "teleprompter", offline: false, json: false, out: "" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--country") out.country = String(argv[++i] || "us").toLowerCase();
    else if (argv[i] === "--keyword") out.keyword = argv[++i];
    else if (argv[i] === "--offline") out.offline = true;
    else if (argv[i] === "--json") out.json = true;
    else if (argv[i] === "--out") out.out = argv[++i];
  }
  return out;
}

function classifyReviews(reviews) {
  const buckets = {
    subscription_fatigue: 0,
    crashes_bugs: 0,
    sync_data_loss: 0,
    forced_auth_ads: 0,
  };
  for (const r of reviews) {
    const txt = `${r.title} ${r.content}`;
    if (/subscri|renew|paywall|expensive|\$\d+|weekly|续费|扣费|订阅|太贵|周卡|年费/i.test(txt)) buckets.subscription_fatigue += 1;
    if (/crash|freeze|bug|lag|black screen|闪退|卡死|卡顿|黑屏/i.test(txt)) buckets.crashes_bugs += 1;
    if (/lost|sync|export|backup|丢失|同步|导出/i.test(txt)) buckets.sync_data_loss += 1;
    if (/login|account|ads|popup|sign[- ]?up|登录|广告|弹窗|手机号/i.test(txt)) buckets.forced_auth_ads += 1;
  }
  return buckets;
}

function computeOpportunityScore(apps, avgRating, painCounts, totalNeg) {
  const maxRatings = apps.reduce((m, a) => Math.max(m, Number(a.userRatingCount || 0)), 0);
  const demandPts = Math.min(35, Math.round(Math.log10(maxRatings + 1) * 9));
  const ratingGapPts = avgRating > 0 ? Math.min(35, Math.max(0, Math.round((4.6 - avgRating) * 30))) : 15;
  const subShare = totalNeg > 0 ? painCounts.subscription_fatigue / totalNeg : 0;
  const subWedgePts = Math.min(30, Math.round(subShare * 45) + (totalNeg >= 3 ? 8 : 0));
  return Math.min(99, Math.max(10, demandPts + ratingGapPts + subWedgePts));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let apps = SAMPLE_OFFLINE.apps;
  let reviews = SAMPLE_OFFLINE.reviews;

  if (!opts.offline) {
    const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(opts.keyword)}&country=${opts.country}&entity=software&limit=5`;
    const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(10000) });
    const sData = await sRes.json();
    apps = (sData.results || []).slice(0, 5);
    reviews = [];
    for (const app of apps.slice(0, 3)) {
      const rUrl = `https://itunes.apple.com/${opts.country}/rss/customerreviews/page=1/id=${app.trackId}/sortby=mostrecent/json`;
      const rRes = await fetch(rUrl, { signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (!rRes || !rRes.ok) continue;
      const rData = await rRes.json();
      const entries = Array.isArray(rData?.feed?.entry) ? rData.feed.entry : [];
      for (const e of entries) {
        const rating = Number(e?.["im:rating"]?.label || 5);
        if (rating <= 3) {
          reviews.push({
            rating,
            title: e?.title?.label || "",
            content: e?.content?.label || "",
          });
        }
      }
    }
  }

  const avgRating = apps.length
    ? Number((apps.reduce((s, a) => s + Number(a.averageUserRating || 0), 0) / apps.length).toFixed(2))
    : 0;
  const painCounts = classifyReviews(reviews);
  const opportunityScore = computeOpportunityScore(apps, avgRating, painCounts, reviews.length);
  const verdict = opportunityScore >= 65 ? "GO (Strong Buyout Wedge)" : opportunityScore >= 45 ? "CAUTION (Needs Sharp Local-First Hook)" : "NO-GO";
  const anchor = PRICING_ANCHORS[opts.country] || PRICING_ANCHORS.us;

  const output = {
    keyword: opts.keyword,
    country: opts.country,
    competitorsAnalyzed: apps.length,
    averageRating: avgRating,
    opportunityScore,
    verdict,
    negativeReviewsClustered: reviews.length,
    painBreakdown: painCounts,
    recommendedPricingAnchor: anchor,
  };

  const markdown = [
    `# Niche Brief: "${opts.keyword}" (${opts.country.toUpperCase()})`,
    `- **Opportunity Score**: ${opportunityScore}/100 — **${verdict}**`,
    `- **Avg Incumbent Rating**: ${avgRating}★ across ${apps.length} top apps`,
    `- **1-3★ Pain Breakdown**: \`${JSON.stringify(painCounts)}\``,
    `- **Recommended Buyout Anchor**: ${anchor}`,
    "",
    "## Top Sampled Competitors",
    ...apps.map((a, i) => `${i + 1}. **${a.trackName}** — ${a.averageUserRating || "N/A"}★ (${a.userRatingCount || 0} ratings) · ${a.formattedPrice || "Free"}`),
    "",
  ].join("\n");

  if (opts.out) {
    const outPath = path.resolve(opts.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, markdown, "utf8");
  }

  if (opts.json) {
    console.log(JSON.stringify(output, null, 2));
  } else {
    console.log(markdown.trim());
  }
}

main();
