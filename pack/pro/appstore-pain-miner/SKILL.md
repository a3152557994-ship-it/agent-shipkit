---
name: appstore-pain-miner
description: Mine Apple App Store competitor pricing, rating vulnerability, IAP tiers, and 1-3 star negative user reviews to validate profitable one-time buyout indie app niches before writing code.
---

# App Store 1–3★ Pain Miner & Buyout Pricing Anchor (`appstore-pain-miner`)

Stop building apps nobody searches for, and stop competing head-on with entrenched 4.9★ free giants. This skill enforces an evidence-first **3-Gate Niche Validation & Anti-Subscription Positioning** workflow powered by real Apple iTunes Search + Customer Reviews RSS data.

## When to Activate
- Evaluating a new iOS, macOS, Android, or cross-platform utility idea before writing code.
- Auditing an existing app's pricing model (subscription vs one-time buyout vs lead-magnet tier).
- Writing high-converting App Store ASO titles, subtitles, and first-3-screenshot comparison hooks.

## 3-Gate Niche Selection Protocol

### Gate 1 — Free Giant & Built-In OS Substitute Kill-Test
Before running any scraper, ask: *"Can an ordinary user solve 90% of this job in 10 seconds with built-in iOS Notes, Reminders, Camera, Preview, Shortcuts, or a free web tab?"*
- **Kill immediately** if yes (generic to-do lists, plain Pomodoro timers, basic unit converters, generic AI chat wrappers).
- **Proceed only** when 1–3★ reviews of top incumbents expose a specific workflow gap system tools miss (e.g., camera-line PiP teleprompter, offline EXIF batch scrubber, exact-KB ID photo solver, IRS mileage logbook).

### Gate 2 — Quantitative Competitor & 1–3★ Rage Mining
Run the zero-dependency CLI miner across target storefronts (`us`, `cn`, `jp`, `de`, `gb`):

```bash
# Live iTunes Search + Customer Reviews RSS clustering + Markdown Battlecard output
node <skill_dir>/scripts/mine-appstore.mjs --country us --keyword "teleprompter" --out ./niche-brief.md

# China Storefront (CNY pricing anchor)
node <skill_dir>/scripts/mine-appstore.mjs --country cn --keyword "提词器" --out ./cn-brief.md

# Deterministic offline fixture mode for CI / air-gapped testing
node <skill_dir>/scripts/mine-appstore.mjs --country us --keyword "teleprompter" --offline --json
```

### Gate 3 — Opportunity Scoring & Anti-Subscription Wedge
Evaluate the generated `opportunityScore` (0–100) and `painBreakdown`:
1. **Green Light (`score >= 65`)**:
   - Top 5 incumbents have `>= 500` ratings (proven organic search volume) AND average rating `<= 4.3★`, OR `subscription_fatigue` accounts for `>= 25%` of 1–3★ complaints.
2. **Yellow Light (`45 <= score < 65`)**:
   - Incumbents are rated `4.4★–4.6★`, but `forced_auth_ads` or `sync_data_loss` exceeds `30%`. Enter only with a sharp `100% Offline + Zero Account` angle.
3. **Red Light (`score < 45`)**:
   - Either `< 100` total ratings across top 5 apps (dead search demand) or multiple `4.8★+` truly free apps with zero ads. Abort and test another keyword.

## Regional Pricing & Paywall Matrix

| Storefront | Impulse Micro-Tool | Pro Productivity Buyout | Anchor Comparison Hook |
|------------|--------------------|-------------------------|------------------------|
| **US / Global (`USD`)** | `$4.99 – $9.99` | `$14.99 – $29.00` | *"Pay once ($14.99), own forever — vs $59.99/yr subscriptions"* |
| **China (`CNY`)** | `¥8 – ¥18` | `¥25 – ¥68` | *“一杯奶茶钱永久买断，无自动续费、免登录零上传”* |
| **Japan (`JPY`)** | `¥800 – ¥1,500` | `¥2,200 – ¥4,000` | *「買い切り型・追加課金なし・完全オフライン対応」* |
| **EU / UK (`EUR/GBP`)** | `€5.99 – €9.99` | `€14.99 – €29.99` | *"GDPR-clean: 100% on-device processing, one-time purchase"* |

## ASO & Paywall Execution Rules
1. **Put the Wedge in the First 18 Characters**: Subtitle must state the #1 anti-pain promise (`Offline · No Subscription`, `零广告 · 一次买断`).
2. **Deliver Value Before the Paywall**: Let free users complete 1 real task (e.g., 1 document export, 3 saved scripts, core diagnostic scan). Gate batch export, history vault, or custom presets.
3. **Pre-Flight Review**: Complete [CHECKLIST.md](./CHECKLIST.md) before locking your PRD and App Store Connect metadata.
