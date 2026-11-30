# Changelog

## 1.3.0
- New 정리 view: summary tiles (approvals waiting, restorable trash, waiting for deletion, last scan and schedule),
  approval cards that show what is inside as chips with a "무엇이 들었는지 보기" button, content reports rendered as
  tables, trash grouped per folder, last scan and history folded away, a 설정 button that leads to the app settings.
- Clearer confirmations: moving to the trash (restorable) vs purging (cannot be undone).

## 1.2.1
- Purge reports list each file under its original path from the trash manifest (case kept), also for files inside moved folders.

## 1.2.0
- Content report before anything is moved or purged: kinds of data (documents, images, models, data, code …), extensions,
  original folders, largest files and the full list, written to the app's reports folder and linked from the approval
  (the approval message says in one line what kind of data it is). The 정리 view shows the reports.
- New settings: never-delete extensions (a file with one is never moved; a folder holding one is never moved as a whole),
  old files (patterns + days unchanged, always with approval), duplicates minimum size. Old backups can be turned off (0).
- Settings are read again before every scan: a change applies from the next run, no hub restart.
- The 정리 view shows the rules in force. Reports keep the original case of paths.

## 1.1.0
- Plugin API v1: routes under /api/plugins/hub-cleanup (old /api/cleanup kept one minor version), own English texts.

## 1.0.0
- Packaged as an Agent CLI Hub store app. Scans only the folders you choose; the trash lives inside them.
- Duplicates and old versions wait for approval by default; purge always needs approval.
- ~/.claude, the hub folder and pinned hub outputs are always protected.
- A sandbox test folder makes the app safe to try on a side hub instance.
