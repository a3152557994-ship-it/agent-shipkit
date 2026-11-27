#!/usr/bin/env node
/**
 * token-guard.mjs — AI Coding Agent JSONL Log Telemetry, Active-Mtime Filter & Loop/Budget Circuit Breaker
 * Exit code 0 = Healthy | Exit code 3 = Circuit Breaker Tripped (Loop, File Thrashing, or Budget Exceeded)
 */

import fs from "node:fs";
import path from "node:path";

const PRICING_PER_M = {
  default: { in: 3.0, cachedIn: 0.3, out: 15.0 },
  flash: { in: 0.3, cachedIn: 0.03, out: 2.5 },
  opus: { in: 15.0, cachedIn: 1.5, out: 75.0 },
};

function parseArgs(argv) {
  const out = { budgetUsd: 10.0, maxRepeats: 3, maxFileEdits: 5, sinceMs: 0, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--log") out.log = argv[++i];
    else if (argv[i] === "--dir") out.dir = argv[++i];
    else if (argv[i] === "--since-ms") out.sinceMs = Number(argv[++i]);
    else if (argv[i] === "--budget-usd") out.budgetUsd = Number(argv[++i]);
    else if (argv[i] === "--max-repeats") out.maxRepeats = Number(argv[++i]);
    else if (argv[i] === "--json") out.json = true;
  }
  return out;
}

export function analyzeSessionJsonl(lines, opts = {}) {
  const budgetUsd = Number(opts.budgetUsd ?? 10.0);
  const maxRepeats = Number(opts.maxRepeats ?? 3);
  const maxFileEdits = Number(opts.maxFileEdits ?? 5);

  let inputTokens = 0;
  let cachedTokens = 0;
  let outputTokens = 0;
  let totalUsd = 0;

  let lastSig = "";
  let currentStreak = 0;
  let maxLoopStreak = 0;
  let loopedTool = null;
  const fileMutations = new Map();

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;
    let rec;
    try {
      rec = JSON.parse(rawLine);
    } catch {
      continue;
    }

    const usage = rec.usage || rec.message?.usage || {};
    const inTok = Number(usage.input_tokens || usage.prompt_tokens || rec.input_tokens || 0);
    const cacheTok = Number(usage.cache_read_input_tokens || usage.cached_tokens || rec.cache_read_tokens || 0);
    const outTok = Number(usage.output_tokens || usage.completion_tokens || rec.output_tokens || 0);

    const modelStr = String(rec.model || rec.message?.model || "").toLowerCase();
    const rate = modelStr.includes("opus")
      ? PRICING_PER_M.opus
      : modelStr.includes("flash")
        ? PRICING_PER_M.flash
        : PRICING_PER_M.default;

    inputTokens += inTok;
    cachedTokens += cacheTok;
    outputTokens += outTok;
    totalUsd += (inTok * rate.in + cacheTok * rate.cachedIn + outTok * rate.out) / 1_000_000;

    const calls = rec.tool_calls || rec.message?.tool_calls || [];
    for (const tc of calls) {
      const name = tc.name || tc.function?.name || "tool";
      const argsObj = tc.arguments ?? tc.input ?? tc.args ?? "";
      const argsStr = JSON.stringify(argsObj);
      const sig = `${name}:${argsStr}`;
      if (sig === lastSig) {
        currentStreak += 1;
        if (currentStreak > maxLoopStreak) {
          maxLoopStreak = currentStreak;
          loopedTool = name;
        }
      } else {
        lastSig = sig;
        currentStreak = 1;
      }

      if (/edit|write|patch/i.test(name) && argsObj && typeof argsObj === "object") {
        const fp = argsObj.file_path || argsObj.path || argsObj.Path || argsObj.file;
        if (typeof fp === "string" && fp.trim()) {
          fileMutations.set(fp, (fileMutations.get(fp) || 0) + 1);
        }
      }
    }
  }

  const alerts = [];
  if (maxLoopStreak >= maxRepeats) {
    alerts.push({ code: "LOOP_DETECTED", detail: `Tool "${loopedTool}" invoked identically ${maxLoopStreak}x in a row` });
  }
  for (const [fp, cnt] of fileMutations.entries()) {
    if (cnt >= maxFileEdits) {
      alerts.push({ code: "FILE_THRASHING", detail: `File "${fp}" mutated ${cnt}x in single session` });
    }
  }
  if (totalUsd > budgetUsd) {
    alerts.push({ code: "BUDGET_EXCEEDED", detail: `Spend $${totalUsd.toFixed(4)} > budget $${budgetUsd.toFixed(2)}` });
  }
  if (inputTokens > 100_000 && cachedTokens / (inputTokens + cachedTokens) < 0.25) {
    alerts.push({ code: "LOW_CACHE_HIT", detail: "Prompt cache hit ratio below 25% on high-context session" });
  }

  return {
    tripped: alerts.some((a) => a.code === "LOOP_DETECTED" || a.code === "BUDGET_EXCEEDED" || a.code === "FILE_THRASHING"),
    inputTokens,
    cachedTokens,
    outputTokens,
    estimatedUsd: Number(totalUsd.toFixed(4)),
    budgetUsd,
    maxLoopStreak,
    alerts,
  };
}

function walkActiveLogs(dir, minMtimeMs, acc = []) {
  if (!dir || !fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkActiveLogs(full, minMtimeMs, acc);
    else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
      const st = fs.statSync(full);
      if (minMtimeMs <= 0 || st.mtimeMs >= minMtimeMs) acc.push(full);
    }
  }
  return acc;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.log && !opts.dir) {
    console.error("Usage: node token-guard.mjs --log <session.jsonl> | --dir <logs_dir> [--since-ms 60000] [--budget-usd 5.00] [--json]");
    process.exitCode = 1;
    return;
  }

  if (opts.dir) {
    const minMtimeMs = opts.sinceMs > 0 ? Date.now() - opts.sinceMs : 0;
    const files = walkActiveLogs(path.resolve(opts.dir), minMtimeMs);
    const reports = files.map((f) => ({
      file: f,
      ...analyzeSessionJsonl(fs.readFileSync(f, "utf8").split(/\r?\n/), opts),
    }));
    const tripped = reports.some((r) => r.tripped);
    console.log(JSON.stringify({ scannedActiveFiles: files.length, tripped, reports }, null, 2));
    if (tripped) process.exitCode = 3;
    return;
  }

  const raw = fs.readFileSync(path.resolve(opts.log), "utf8");
  const report = analyzeSessionJsonl(raw.split(/\r?\n/), opts);

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `Token Guard: $${report.estimatedUsd.toFixed(4)} / $${report.budgetUsd.toFixed(2)} | In: ${report.inputTokens} (Cached: ${report.cachedTokens}) | Out: ${report.outputTokens}`,
    );
    for (const a of report.alerts) {
      console.log(`  ⚠️ [${a.code}] ${a.detail}`);
    }
  }

  if (report.tripped) {
    process.exitCode = 3;
  }
}

main();
