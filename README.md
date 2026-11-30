# File Cleanup

Frees disk space in **the folders you choose** without losing work:

1. **Scan** finds exact duplicates (size → sampled hash → full hash; the oldest copy is kept) and old backup versions
   (`*.bak*`, `*.orig`, `*.old`, `backup_YYYYMMDD…` folders) older than the age you set.
2. Finds are **moved**, never deleted, into a trash inside the same folder: `<folder>\.hub-trash\stage1\<date>\…`.
   Duplicates move without asking only if you turn that on; everything else waits in **승인 대기** for your OK.
3. After *Days in the restorable trash*, a day folder moves to `stage2`; after *Days in stage 2* the app asks
   whether to **purge** it. Only an approved purge deletes anything.
4. **Restore** puts items back by any part of their original path, from stage 1 or stage 2.
5. **Content reports**: before a batch is moved and before a purge is asked, the app writes a report of what kind of
   data it is (by type, extension and original folder, the largest files and the full list). The approval links it and
   says in one line what is inside (e.g. `문서 3개 1.2 GB · 이미지 40개 300 MB`); the 정리 view opens it.

Every move is logged in `<folder>\.hub-trash\manifest.jsonl`.

## Always protected

- anything outside *Folders to clean*;
- `~/.claude`, the hub's own folder, files pinned as hub outputs (artifacts), and the trash itself;
- your *Never touch* globs (default: `.git`, `node_modules`, `.env`, `secrets` folders);
- your *Never delete these extensions* (default: `.hwp .hwpx .docx .xlsx .pptx .pdf .tex .bib`); a folder holding such a
  file is never moved as a whole;
- files changed in the last *Ignore files newer than* days.

## Periods and rules (settings)

| Setting | Default | Meaning |
|---|---|---|
| Ignore files newer than | 3 days | nothing changed more recently is ever proposed |
| Duplicates: only files from | 1 MB | smaller duplicates are ignored |
| Old backups after | 30 days | `*.bak*`, `*.orig`, `*.old`, `backup_YYYYMMDD…` folders; 0 = off |
| Old files: unchanged for / patterns | 0 (off) / `*.log;*.tmp;*.dmp` | e.g. 90 days and `*.mp4;*.zip` |
| Days in the restorable trash | 14 | then stage 2 |
| Days in stage 2 before a purge request | 7 | then a purge approval, with its content report |

Settings are read again before every scan, so a change applies from the next run without restarting the hub.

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
