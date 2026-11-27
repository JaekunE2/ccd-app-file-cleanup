'use strict';
// Make a small synthetic folder to try the cleanup safely: <hub>/data/plugins/hub-cleanup/sandbox/demo
// (duplicates and old backup files, dated in the past). Point the "Folders to clean" setting at it; a side hub
// instance allows actions only when every chosen folder is inside this sandbox.
const fs = require('fs');
const path = require('path');

const hub = process.env.HUB_DIR;
if (!hub) { console.error('run this from the hub (HUB_DIR is not set)'); process.exit(1); }
const dir = path.join(hub, 'data', 'plugins', 'hub-cleanup', 'sandbox', 'demo');
fs.mkdirSync(path.join(dir, 'reports', 'copy'), { recursive: true });
const old = (f, days) => { const t = new Date(Date.now() - days * 864e5); fs.utimesSync(f, t, t); };
const blob = Buffer.alloc(2 * 1024 * 1024, 7); // 2 MB, over the 1 MB duplicate threshold
for (const f of ['reports/data.bin', 'reports/copy/data.bin', 'reports/copy/data (1).bin']) { fs.writeFileSync(path.join(dir, f), blob); old(path.join(dir, f), 10); }
fs.writeFileSync(path.join(dir, 'notes.md'), '# notes\n');
fs.writeFileSync(path.join(dir, 'notes.md.bak_old'), '# old notes\n'); old(path.join(dir, 'notes.md.bak_old'), 60);
fs.writeFileSync(path.join(dir, 'keep.txt'), 'recent file, never a candidate\n');
console.log(`sandbox ready: ${dir}`);
console.log('set "Folders to clean" to this folder, restart the hub, then 정리 → 지금 검사·정리');
