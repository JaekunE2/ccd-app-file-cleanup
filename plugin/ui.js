// File Cleanup UI: summary tiles, approvals with their content reports (rendered as tables), rules in force, trash per
// folder with restore, last scan, history. Styles are injected once (a plugin ships scripts only).
'use strict';
(function () {
  if (document.getElementById('clStyle')) return;
  const st = document.createElement('style');
  st.id = 'clStyle';
  st.textContent = `
  .cl-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .cl-tile { border: 1px solid var(--line); border-radius: var(--radius-lg, 12px); background: var(--panel); padding: 10px 12px; }
  .cl-tile b { display: block; font-size: 1.35rem; line-height: 1.2; }
  .cl-tile span { color: var(--muted); font-size: 12px; }
  .cl-tile.warn b { color: var(--warn); }
  .cl-pend { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; margin-top: 8px; display: grid; gap: 6px; }
  .cl-pend.purge { border-color: color-mix(in srgb, var(--danger) 45%, var(--line)); }
  .cl-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .cl-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .cl-md { font-size: 13px; max-height: 65vh; overflow: auto; }
  .cl-md table { border-collapse: collapse; margin: 6px 0 10px; width: 100%; }
  .cl-md th, .cl-md td { border-bottom: 1px solid var(--line); padding: 3px 8px; text-align: left; vertical-align: top; }
  .cl-md td.num, .cl-md th.num { text-align: right; white-space: nowrap; }
  .cl-md h1 { font-size: 1.05rem; margin: 4px 0 8px; } .cl-md h2 { font-size: .95rem; margin: 12px 0 4px; }
  .cl-md ul { margin: 4px 0 8px; padding-left: 18px; } .cl-md code { font-size: 12px; word-break: break-all; }
  .cl-trash-dir { margin-top: 6px; } .cl-trash-dir summary { cursor: pointer; }
  `;
  document.head.appendChild(st);
})();

// a small markdown renderer for the worker's reports: headings, tables, lists, `code`, **bold**
function clMarkdown(md) {
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const out = [];
  const lines = String(md || '').replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\|/.test(l) && /^\|[-:| ]+\|$/.test(lines[i + 1] || '')) {
      const cells = (x) => x.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
      const align = cells(lines[i + 1]).map((c) => (/:$/.test(c) ? ' class="num"' : ''));
      let h = `<table><tr>${cells(l).map((c, k) => `<th${align[k] || ''}>${inline(c)}</th>`).join('')}</tr>`;
      i += 2;
      for (; i < lines.length && /^\|/.test(lines[i]); i++) h += `<tr>${cells(lines[i]).map((c, k) => `<td${align[k] || ''}>${inline(c)}</td>`).join('')}</tr>`;
      i--; out.push(h + '</table>'); continue;
    }
    if (/^- /.test(l)) {
      let h = '<ul>';
      for (; i < lines.length && /^- /.test(lines[i]); i++) h += `<li>${inline(lines[i].slice(2))}</li>`;
      i--; out.push(h + '</ul>'); continue;
    }
    const m = /^(#{1,3}) (.*)$/.exec(l);
    if (m) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  return out.join('');
}

async function viewCleanup() {
  const gen = viewGen;
  const R = '/api/plugins/hub-cleanup';
  setBar('<h2>🧹 정리</h2><span class="sp"></span><button class="btn-sm" id="clSettings">설정</button> <button class="btn-sm primary" id="clRun">지금 검사·정리</button>');
  const v = $('#view');
  v.innerHTML = '<div class="empty" style="padding:20px">불러오는 중…</div>';
  const r = await api(R).catch((e) => ({ error: e.message }));
  if (gen !== viewGen) return;
  if (r.error && !r.trash) { v.innerHTML = `<div class="err" style="padding:16px">${esc(r.error)}</div>`; return; }
  const size = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round((b || 0) / 1e3)} KB`);
  const sum = (stage) => (r.trash || []).filter((t) => t.stage === stage).reduce((a, t) => a + (t.bytes || 0), 0);
  const purgeN = r.pending.filter((p) => p.kind === 'cleanup-purge').length;
  const tile = (val, label, warn) => `<div class="cl-tile${warn ? ' warn' : ''}"><b>${esc(val)}</b><span>${esc(label)}</span></div>`;
  const tiles = `<div class="cl-tiles">
    ${tile(String(r.pending.length), purgeN ? `승인 대기 (완전삭제 ${purgeN})` : '승인 대기', r.pending.length > 0)}
    ${tile(size(sum('stage1')), '복구 가능한 휴지통')}
    ${tile(size(sum('stage2')), '삭제 대기 (승인 후 삭제)')}
    ${tile(r.last ? new Date(r.last.at).toLocaleDateString() : '-', r.schedule ? `마지막 검사 · 매주 ${['일', '월', '화', '수', '목', '금', '토'][r.schedule.weekday ?? 0]} ${r.schedule.at || '03:00'}` : '마지막 검사 · 정기 검사 꺼짐')}
  </div>`;
  const pend = (p) => `<div class="cl-pend${p.kind === 'cleanup-purge' ? ' purge' : ''}">
      <div><span class="badge${p.kind === 'cleanup-purge' ? ' warn' : ''}">${p.kind === 'cleanup-purge' ? '완전삭제' : '휴지통으로'}</span> <b>${esc(p.title)}</b></div>
      ${p.brief ? `<div class="cl-chips">${p.brief.split(' · ').map((c) => `<span class="badge">${esc(c)}</span>`).join('')}</div>` : ''}
      <div class="cl-row">${p.reportMd ? `<button class="btn-sm" data-rep="${esc(p.reportMd)}">무엇이 들었는지 보기</button>` : ''}
        <span class="sp" style="flex:1"></span><button class="btn-sm" data-deny="${esc(p.id)}">거절</button> <button class="btn-sm primary" data-ap="${esc(p.id)}">${p.kind === 'cleanup-purge' ? '완전삭제 승인' : '옮기기 승인'}</button></div></div>`;
  const RULE = { duplicates: '중복 파일', old_versions: '오래된 백업본', old_files: '오래된 파일', dirs: '캐시 폴더' };
  const s = r.settings || {};
  const rules = (s.rules || []).map((x) => `<span class="badge">${esc(RULE[x.type] || x.type)}${x.days ? ` ${x.days}일+` : ''}${x.min_mb ? ` ${x.min_mb}MB+` : ''}${Array.isArray(x.pattern) ? ` ${esc(x.pattern.join(' '))}` : ''} · ${x.level === 'safe' ? '자동' : '승인 후'}</span>`).join('');
  const byDir = {};
  for (const t of r.trash || []) (byDir[t.root] ||= []).push(t);
  const trash = Object.entries(byDir).map(([root, list]) => `<details class="cl-trash-dir"><summary><code>${esc(root)}</code> <span class="badge">${size(list.reduce((a, t) => a + t.bytes, 0))}</span></summary>
      ${list.map((t) => `<div class="crow"><span class="ct">${esc(t.day)} · ${t.stage === 'stage1' ? '복구 가능' : '삭제 대기'}</span> <span class="badge">${size(t.bytes)}</span></div>`).join('')}</details>`).join('');
  const reportBtns = ['safe', 'confirm'].filter((k) => r.last?.[k]?.reportMd).map((k) => `<button class="btn-sm" data-rep="${esc(r.last[k].reportMd)}">${k === 'safe' ? '자동 정리' : '승인 대상'} 내용 보기</button>`).join(' ');
  v.innerHTML = `<div class="rwrap">
    ${tiles}
    ${r.sandbox ? '<div class="empty" style="padding:0">샌드박스 시험 모드</div>' : r.main ? '' : '<div class="empty" style="padding:0">보조 인스턴스(읽기 전용)</div>'}
    <div class="rcard"><b>승인 대기</b>${r.pending.map(pend).join('') || '<div class="empty">없음. 옮기기 전과 완전삭제 전에는 어떤 데이터인지 보고서를 먼저 만들고 여기서 묻습니다.</div>'}</div>
    <div id="clReport"></div>
    <div class="rcard"><b>정리 규칙</b>
      <div class="cl-chips" style="margin-top:6px">${rules || '<span class="empty">규칙 없음</span>'}</div>
      <div class="empty" style="padding:6px 0 0;font-size:12px">검사 폴더: ${esc((r.roots || []).join(' ; ') || '없음')} · 최근 ${esc(String(s.minAgeDays ?? '-'))}일 안에 바뀐 파일 제외 · 휴지통 ${esc(String(s.stage1Days ?? '-'))}일 → 삭제 대기 ${esc(String(s.stage2Days ?? '-'))}일</div>
      <div class="empty" style="padding:0;font-size:12px">삭제 방지 확장자: ${esc((s.protectExt || []).join(' ') || '없음')}${(s.protect || []).length ? ` · 제외 경로: ${esc(s.protect.join(' ; '))}` : ''}</div></div>
    <div class="rcard"><b>휴지통</b>${trash || '<div class="empty">비어 있음</div>'}
      <div class="row" style="margin-top:8px"><input id="clRestore" placeholder="복구할 원래 경로의 일부 (예: 보고서.docx)" style="flex:1"><button class="btn-sm" id="clRestoreGo">복구</button></div></div>
    <div class="rcard"><b>마지막 검사</b> ${reportBtns}
      <details style="margin-top:6px"><summary>큰 항목 ${Math.min((r.top || []).length, 100)}개</summary>${(r.top || []).map((i) => `<div class="crow"><span class="badge">${i.level === 'safe' ? '자동' : '확인'}</span> <span class="ct mono" style="font-size:12px">${esc(i.path)}</span> <span class="badge">${size(i.size)}</span></div>`).join('') || '<div class="empty">없음</div>'}</details></div>
    <div class="rcard"><b>기록</b><details><summary>최근 ${(r.history || []).length}건</summary>${(r.history || []).map((h) => `<div class="empty" style="padding:0">${esc(new Date(h.at).toLocaleString())} · ${esc(h.msg)}</div>`).join('') || '<div class="empty">없음</div>'}</details></div>
  </div>`;
  const post = (p, b) => api(p, { method: 'POST', body: b }).catch((e) => ({ error: e.message }));
  $('#clRun').onclick = async () => { const x = await post(`${R}/run`, {}); toast(x.error || '검사·정리를 시작했습니다. 끝나면 승인 대기에 나타납니다', 5000); };
  $('#clSettings').onclick = () => { if (window.viewAppStore) window.viewAppStore({ page: 'mine' }); toast('내 앱에서 File Cleanup의 [설정]을 누르세요. 바꾼 값은 다음 검사부터 적용됩니다', 6000); };
  v.onclick = async (e) => {
    const rp = e.target.closest('[data-rep]');
    if (rp) {
      const x = await api(`${R}/report?name=${encodeURIComponent(rp.dataset.rep)}`).catch((er) => ({ error: er.message }));
      $('#clReport').innerHTML = x.error ? `<div class="err">${esc(x.error)}</div>`
        : `<div class="rcard"><div class="crow"><b class="ct">${esc(x.name)}</b> <button class="btn-sm" data-close-rep="1">닫기</button></div><div class="cl-md">${clMarkdown(x.text)}</div></div>`;
      $('#clReport').scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (e.target.closest('[data-close-rep]')) { $('#clReport').innerHTML = ''; return; }
    const ap = e.target.closest('[data-ap]'), dn = e.target.closest('[data-deny]');
    if (ap || dn) {
      const purge = (ap || dn).closest('.cl-pend')?.classList.contains('purge');
      if (ap && !confirm(purge ? '완전삭제를 승인할까요? 되돌릴 수 없습니다.' : '휴지통으로 옮길까요? (복구 가능)')) return;
      const x = await post(`${R}/approve`, { id: (ap || dn).dataset[ap ? 'ap' : 'deny'], approve: !!ap });
      toast(x.error || '처리했습니다', 5000); return viewCleanup();
    }
    if (e.target.id === 'clRestoreGo') {
      const x = await post(`${R}/restore`, { text: $('#clRestore').value });
      toast(x.error || `복구 ${x.restored?.length || 0}개`, 6000); return viewCleanup();
    }
  };
}
HubPlugins.register({
  id: 'hub-cleanup',
  nav: [{ key: 'cleanup', icon: '🧹', label: '정리', when: () => !!state.hubCleanup }],
  views: { cleanup: () => viewCleanup() },
  open(param) { if (param !== 'cleanup') return false; select({ kind: 'cleanup' }); return true; },
});
