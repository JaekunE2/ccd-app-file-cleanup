# File Cleanup

Frees disk space in **the folders you choose** without losing work:

1. **Scan** finds exact duplicates (size → sampled hash → full hash; the oldest copy is kept) and old backup versions
   (`*.bak*`, `*.orig`, `*.old`, `backup_YYYYMMDD…` folders) older than the age you set.
2. Finds are **moved**, never deleted, into a trash inside the same folder: `<folder>\.hub-trash\stage1\<date>\…`.
   Duplicates move without asking only if you turn that on; everything else waits in **승인 대기** for your OK.
3. After *Days in the restorable trash*, a day folder moves to `stage2`; after *Days in stage 2* the app asks
   whether to **purge** it. Only an approved purge deletes anything.
4. **Restore** puts items back by any part of their original path, from stage 1 or stage 2.

Every move is logged in `<folder>\.hub-trash\manifest.jsonl`.

## Always protected

- anything outside *Folders to clean*;
- `~/.claude`, the hub's own folder, files pinned as hub outputs (artifacts), and the trash itself;
- your *Never touch* globs (default: `.git`, `node_modules`, `.env`, `secrets` folders);
- files changed in the last *Ignore files newer than* days.

## What it adds to the hub

A hub plugin (`plugin/` → `hub/local/plugins/hub-cleanup/`, loaded on the next hub start): the **정리** view,
`/api/cleanup*` routes, and approval files in the hub's `approvals/` folder (a notifier plugin, when present, shows
them as buttons). The weekly scan runs only on the main hub. A side (test) hub instance is read-only, except when
every chosen folder is inside its sandbox (*Make test folder* creates one with synthetic files).

## Advanced rules

*Advanced rules file* = JSON list of rules: `{ "name", "type": "duplicates" | "old_versions" | "old_files" | "dirs",
"level": "safe" | "confirm", "roots": [...] | "paths": [...], "min_mb", "days", "pattern", "max_depth", "children", "why" }`.
Rules that name a folder outside *Folders to clean* are dropped.

Requires Python 3.9+ (standard library only).

## Compatibility

An add-on for CCD (Agent CLI Hub). Requires CCD `>=1.0.0` with the App Store and Plugin API v1 (`requires` in `app.json`).
Tested on 2026-11-27 against agent-cli-hub `dev_side` 667a68f (CCD 1.0.0) with the App Store / Plugin API v1 changes: install, setup, run, open in the hub, update, uninstall.

## License

MIT (see LICENSE).
