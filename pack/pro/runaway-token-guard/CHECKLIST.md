# Runaway Token Guard Deployment Checklist

- [ ] **Active Mtime Filter**: Watcher filters out historical transcripts (`mtime < watchStartTime - 5000`) so old sessions never false-trip new runs.
- [ ] **Cumulative Token Deduplication**: For agents emitting cumulative `total_token_usage` snapshots (e.g., Codex CLI) or duplicate `message.id` chunks, take max snapshot / deduplicate IDs instead of summing blindly.
- [ ] **Read-File Error Immunity**: Source code reads containing the word `"Error:"` are excluded from `ERROR_LOOP` counters; only genuine non-zero exit codes and `is_error: true` tool results increment error streaks.
- [ ] **Protected PID Allowlist**: Never send `SIGSTOP`/`SIGTERM` to PID `<= 1`, current process/parent PID, `launchd`, `systemd`, `WindowServer`, `sshd`, or `Finder`.
- [ ] **Reversible Pause**: Prefer `SIGSTOP` + printing `kill -CONT <pid>` over destructive `SIGKILL` so in-flight work is never corrupted.
