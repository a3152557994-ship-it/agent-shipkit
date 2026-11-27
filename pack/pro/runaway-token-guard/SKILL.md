---
name: runaway-token-guard
description: Monitor AI coding agent JSONL transcripts (Claude Code, Codex CLI, Antigravity), detect runaway retry loops and file thrashing, audit prompt-cache ratios, and trip active-session USD budget circuit breakers.
---

# Runaway Token & Loop Circuit Breaker (`runaway-token-guard`)

Autonomous coding sessions (Claude Code, OpenAI Codex CLI, Cursor Background Agents, Antigravity) can silently burn `$40+` in 15 minutes when trapped in a failing test retry loop, `apply_patch` file-thrashing oscillation, or prompt-cache miss storm.

## Core Safeguard Architecture

1. **Active-Session Scoping (Never False-Kill on Historical Logs)**:
   - Always record `watchStartTime = Date.now()` and filter monitored transcripts to `mtime >= watchStartTime - 5000` (or explicit `--session <id>`), preventing last week's expensive logs from freezing a newly launched agent process.
2. **Four Deterministic Anomaly Signatures**:
   - **`LOOP_DETECTED` (Retry Death Spiral)**: `>= 3` consecutive identical tool invocations or consecutive non-zero command/tool error outputs.
   - **`FILE_THRASHING` (Edit Oscillation)**: `>= 5` mutations (`Edit`, `Write`, `apply_patch`, `edit_file`) to the exact same file path within a single session without passing verification.
   - **`LOW_CACHE_HIT` (Cache Starvation)**: Cumulative input tokens `> 100,000` while cached read ratio (`cached / (input + cached)`) drops below `25%`.
   - **`BUDGET_EXCEEDED` (Hard Spend Cap)**: Active session spend exceeds `--budget-usd`, exiting with status code `3` (or sending `SIGSTOP` to non-critical target PIDs with one-line `kill -CONT <pid>` recovery).

## CLI Usage

```bash
# 1. Audit a single session JSONL transcript (exits code 3 if loop or budget tripped)
node <skill_dir>/scripts/token-guard.mjs --log ./session.jsonl --budget-usd 5.00

# 2. Machine-readable JSON telemetry for pre-tool hooks / CI pipelines
node <skill_dir>/scripts/token-guard.mjs --log ./session.jsonl --budget-usd 5.00 --max-repeats 3 --json

# 3. Scan a directory of active logs modified within the last 60 seconds
node <skill_dir>/scripts/token-guard.mjs --dir ~/.codex/sessions --since-ms 60000 --budget-usd 8.00
```

## Integration Patterns for Coding Agents
1. **Pre-Commit / CI Gate**: Wrap autonomous agent runners in a shell loop checking exit code `3` from `token-guard.mjs` before granting another iteration batch.
2. **Prompt-Cache Hygiene**: Keep system prompts and tool definitions static across turns; batch parallel file reads into a single turn to avoid N× full-context re-billings.
3. **Operational Safety**: Review [CHECKLIST.md](./CHECKLIST.md) before enabling automated process freezing (`SIGSTOP`).
