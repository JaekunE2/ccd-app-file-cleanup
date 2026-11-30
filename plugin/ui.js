// Hub cleanup plugin UI: last report, trash contents, pending approvals (approve / deny), restore, run now.
'use strict';
async function viewCleanup() {
  const gen = viewGen;
  setBar('<h2>🧹 정리</h2><span class="sp"></span><button class="btn-sm" id="clRun">지금 검사·정리</button>');
  const v = $('#view');
  v.innerHTML = '<div class="empty" style="padding:20px">불러오는 중…</div>';
  const r = await api('/api/plugins/hub-cleanup').catch((e) => ({ error: e.message }));
  if (gen !== viewGen) return;
  if (r.error && !r.trash) { v.innerHTML = `<div class="err" style="padding:16px">${esc(r.error)}</div>`; return; }
  const gb = (b) => `${((b || 0) / 1e9).toFixed(2)} GB`;
  const last = r.last ? `${new Date(r.last.at).toLocaleString()} · 자동 ${r.last.safe?.count || 0}개 ${gb(r.last.safe?.bytes)} · 확인 ${r.last.confirm?.count || 0}개 ${gb(r.last.confirm?.bytes)}` : '아직 검사하지 않았습니다';
  v.innerHTML = `<div class="rwrap">
    <div class="rcard"><b>마지막 검사</b><div class="empty" style="padding:0">${esc(last)} · 일정: ${esc(r.schedule ? `요일 ${r.schedule.weekday ?? 0} ${r.schedule.at || '03:00'}` : '없음')}${r.sandbox ? ' · 샌드박스 시험 모드' : r.main ? '' : ' · 보조 인스턴스(읽기 전용)'}</div>
      <div class="empty" style="padding:0">검사 폴더: ${esc((r.roots || []).join(' ; ') || '없음')} · 이 폴더들 밖은 검사하지 않습니다</div></div>
    ${clSettingsCard(r.settings)}
    <div class="rcard"><b>승인 대기</b>${r.pending.map((p) => `<div class="crow"><span class="ct">${esc(p.title)}</span>${p.reportMd ? ` <button class="btn-sm" data-rep="${esc(p.reportMd)}">보고서</button>` : ''} <button class="btn-sm primary" data-ap="${esc(p.id)}">승인</button> <button class="btn-sm" data-deny="${esc(p.id)}">거절</button></div>${p.brief ? `<div class="empty" style="padding:0 0 6px;font-size:12px">내용: ${esc(p.brief)}</div>` : ''}`).join('') || '<div class="empty">없음</div>'}</div>
    <div id="clReport"></div>
    <div class="rcard"><b>휴지통</b>${r.trash.map((t) => `<div class="crow"><span class="ct">${esc(t.root)} · ${t.stage === 'stage1' ? '복구 가능' : '삭제 대기'} · ${esc(t.day)}</span> <span class="badge">${gb(t.bytes)}</span></div>`).join('') || '<div class="empty">비어 있음</div>'}
      <div class="row" style="margin-top:6px"><input id="clRestore" placeholder="복구할 원래 경로의 일부" style="flex:1"><button class="btn-sm" id="clRestoreGo">복구</button></div></div>
    <div class="rcard"><b>마지막 보고서 (큰 순)</b>${['safe', 'confirm'].filter((k) => r.last?.[k]?.reportMd).map((k) => ` <button class="btn-sm" data-rep="${esc(r.last[k].reportMd)}">${k === 'safe' ? '자동 정리' : '승인 대상'} 내용 보고서</button>`).join('')}${(r.top || []).map((i) => `<div class="crow"><span class="badge">${i.level === 'safe' ? '자동' : '확인'}</span> <span class="ct mono" style="font-size:12px">${esc(i.path)}</span> <span class="badge">${gb(i.size)}</span></div>`).join('') || '<div class="empty">없음</div>'}</div>
    <div class="rcard"><b>기록</b>${(r.history || []).map((h) => `<div class="empty" style="padding:0">${esc(new Date(h.at).toLocaleString())} · ${esc(h.msg)}</div>`).join('') || '<div class="empty">없음</div>'}</div>
  </div>`;
  const post = (p, b) => api(p, { method: 'POST', body: b }).catch((e) => ({ error: e.message }));
  $('#clRun').onclick = async () => { const x = await post('/api/plugins/hub-cleanup/run', {}); toast(x.error || '검사·정리를 시작했습니다', 5000); };
  v.onclick = async (e) => {
    const rp = e.target.closest('[data-rep]');
    if (rp) {
      const x = await api(`/api/plugins/hub-cleanup/report?name=${encodeURIComponent(rp.dataset.rep)}`).catch((er) => ({ error: er.message }));
      $('#clReport').innerHTML = x.error ? `<div class="err">${esc(x.error)}</div>`
        : `<div class="rcard"><div class="crow"><b class="ct">${esc(x.name)}</b> <button class="btn-sm" data-close-rep="1">닫기</button></div><pre style="white-space:pre-wrap;max-height:60vh;overflow:auto;font-size:12px">${esc(x.text)}</pre></div>`;
      $('#clReport').scrollIntoView({ block: 'start' });
      return;
    }
    if (e.target.closest('[data-close-rep]')) { $('#clReport').innerHTML = ''; return; }
    const ap = e.target.closest('[data-ap]'), dn = e.target.closest('[data-deny]');
    if (ap || dn) {
      if (ap && !confirm('승인할까요? (완전삭제는 되돌릴 수 없습니다)')) return;
      const x = await post('/api/plugins/hub-cleanup/approve', { id: (ap || dn).dataset[ap ? 'ap' : 'deny'], approve: !!ap });
      toast(x.error || '처리했습니다', 5000); return viewCleanup();
    }
    if (e.target.id === 'clRestoreGo') {
      const x = await post('/api/plugins/hub-cleanup/restore', { text: $('#clRestore').value });
      toast(x.error || `복구 ${x.restored?.length || 0}개`, 6000); return viewCleanup();
    }
  };
}
// current rules, read from the app settings at every run (change them in the app's settings; no restart needed)
function clSettingsCard(st) {
  if (!st) return '';
  const RULE = { duplicates: '중복 파일', old_versions: '오래된 백업본', old_files: '오래된 파일', dirs: '캐시 폴더' };
  const rules = (st.rules || []).map((x) => `${RULE[x.type] || x.type}${x.days ? ` ${x.days}일 이상` : ''}${x.min_mb ? ` ${x.min_mb} MB 이상` : ''}${Array.isArray(x.pattern) ? ` (${x.pattern.join(', ')})` : ''} → ${x.level === 'safe' ? '자동' : '승인 후'}`);
  return `<div class="rcard"><b>정리 규칙</b>
    <div class="empty" style="padding:0">${rules.map(esc).join('<br>') || '규칙 없음'}</div>
    <div class="empty" style="padding:0">최근 ${esc(String(st.minAgeDays))}일 안에 바뀐 파일 제외 · 복구 가능한 휴지통 ${esc(String(st.stage1Days))}일 → 삭제 대기 ${esc(String(st.stage2Days))}일 → 완전삭제는 승인 후</div>
    <div class="empty" style="padding:0">삭제 방지 확장자: ${esc((st.protectExt || []).join(' ') || '없음')} · 제외 경로: ${esc((st.protect || []).join(' ; ') || '없음')}</div>
    <div class="empty" style="padding:0;font-size:12px">바꾸려면 앱 설정(기간·확장자·패턴)을 고치면 됩니다. 다음 검사부터 적용됩니다. 옮기기 전과 완전삭제 전에는 어떤 데이터인지 정리한 보고서가 만들어집니다.</div></div>`;
}
HubPlugins.register({
  id: 'hub-cleanup',
  nav: [{ key: 'cleanup', icon: '🧹', label: '정리', when: () => !!state.hubCleanup }],
  views: { cleanup: () => viewCleanup() },
  open(param) { if (param !== 'cleanup') return false; select({ kind: 'cleanup' }); return true; },
});
