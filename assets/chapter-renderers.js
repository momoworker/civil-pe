/* ==========================================================================
   CivilBook v3.2 — Chapter Interactive Renderers (chapter-renderers.js)
   Modular renderers for Chapters 01 ~ 14 with Korean SVG titles, math formatting,
   comma-formatted numbers, clean schedule/pass-rate tables, and separated actions.
   ========================================================================== */
(function () {
  'use strict';

  const S = () => window.CivilShell;
  const D = () => window.__CIVIL_DATA || {};

  function formatHwRawText(raw) {
    return S().esc(raw || '')
      .replace(/^(\[(?:도식|도해|그래프|순서도|공정도|표|상자|그림|4분면)[^\n]*\])$/gm, '<span class="sb-hw-diag">$1</span>')
      .replace(/^((?:[ⅠⅡⅢⅣⅤⅥ]|\d+\.)\s[^\n]+)/gm, '<span class="sb-hw-sec-hd">$1</span>');
  }

  function renderHwAnswerHtml(hwAns, opts) {
    if (!hwAns || (!hwAns.answer && !(hwAns.digest && hwAns.digest.length))) return '';
    const openAttr = (opts && opts.open) ? ' open' : '';
    const hasDigest = Array.isArray(hwAns.digest) && hwAns.digest.length > 0;
    const summaryTitle = hasDigest
      ? '수기답안 핵심 정리본 · 원문 보기'
      : '수기답안 텍스트 보기';
    const digestHtml = hasDigest ? `
      <div class="sb-hw-digest">
        <div class="sb-hw-digest-hd">
          <span>핵심 정답 정리본${hwAns.problem ? ' · ' + S().esc(hwAns.problem) : ''}</span>
          <button type="button" class="sb-hw-copy-btn" data-hw-copy="${S().esc(opts && opts.id || '')}" data-hw-mode="digest">정리본 복사</button>
        </div>
        <ul class="sb-hw-digest-list">
          ${hwAns.digest.map(it => `<li>${it.label ? `<strong>${S().esc(it.label)}:</strong> ` : ''}${S().esc(it.text)}</li>`).join('')}
        </ul>
      </div>
    ` : '';
    const rawHtml = hwAns.answer ? `
      <div class="${hasDigest ? 'sb-hw-raw-wrap' : ''}">
        <div class="sb-hw-raw-hd">
          <span>${hasDigest ? '답안 정리 전문' : '수기답안 전문'}</span>
          <button type="button" class="sb-hw-copy-btn" data-hw-copy="${S().esc(opts && opts.id || '')}" data-hw-mode="raw">전문 복사</button>
        </div>
        <div class="sb-hw-ans-body">${formatHwRawText(hwAns.answer)}</div>
      </div>
    ` : '';
    return `
      <details class="sb-hw-ans"${openAttr}>
        <summary>${summaryTitle}</summary>
        ${digestHtml}
        ${rawHtml}
      </details>
    `;
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-hw-copy]');
    if (!btn) return;
    const id = btn.getAttribute('data-hw-copy');
    const mode = btn.getAttribute('data-hw-mode');
    const hwAns = (D().hwAnswers || {})[id];
    if (!hwAns) return;
    let txt = '';
    if (mode === 'digest' && Array.isArray(hwAns.digest)) {
      txt = (hwAns.problem ? hwAns.problem + '\n' : '') + hwAns.digest.map(it => `- ${it.label ? it.label + ': ' : ''}${it.text}`).join('\n');
    } else {
      txt = hwAns.answer || '';
    }
    if (txt && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => S().toast('수기답안 텍스트를 복사했습니다.')).catch(() => {});
    }
  });

  const SVG_TITLES = {
    liquefaction: '액상화(Liquefaction) 발생 메커니즘',
    mass_concrete: '매스콘크리트 온도균열 제어 단면',
    natm: 'NATM 터널 지보공 및 계측 단면',
    pbd: '연약지반 PBD(연직배수) 압밀 공법',
    fcm: 'FCM(캔틸레버) 교량 가설 공법',
    safety: '건설현장 추락·붕괴 안전관리 핵심',
    reinforced_wall: '보강토 옹벽 구조 및 배수 단면',
    buoyancy: '지하구조물 부력(양압력) 방지 대책',
    piping: '흙막이 굴착 보일링·파이핑 메커니즘',
    earth_retaining: '흙막이 가시설(CIP·SCW·SLW) 단면',
    negative_friction: '말뚝 부마찰력(Negative Skin Friction)',
    bridge_bearing: '교량 받침(탄성·포트·면진) 구조',
  };

  // ---- Global Full-Screen SVG Zoom Lightbox (v4.19) ----
  let _svgModalState = { keys: [], idx: 0, zoom: 100 };

  function ensureSvgModal() {
    let el = document.getElementById('sb-svg-lightbox');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'sb-svg-lightbox';
    el.className = 'sb-svg-modal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="sb-svg-modal-panel">
        <div class="sb-svg-modal-bar">
          <div class="sb-svg-modal-title-wrap">
            <span class="sb-svg-modal-title" id="sb-svg-m-title"></span>
            <span class="sb-svg-modal-count" id="sb-svg-m-count"></span>
          </div>
          <div class="sb-svg-modal-tools">
            <button type="button" class="sb-svg-mbtn" data-svg-act="prev" title="이전 도해 (←)">← 이전</button>
            <button type="button" class="sb-svg-mbtn" data-svg-act="next" title="다음 도해 (→)">다음 →</button>
            <span class="sb-svg-msep"></span>
            <button type="button" class="sb-svg-mbtn" data-svg-act="out" title="축소 (-)">−</button>
            <button type="button" class="sb-svg-mbtn sb-svg-mzoom" data-svg-act="reset" id="sb-svg-m-pct" title="100% 초기화">100%</button>
            <button type="button" class="sb-svg-mbtn" data-svg-act="in" title="확대 (+)">+</button>
            <button type="button" class="sb-svg-mbtn" data-svg-act="fit" title="화면 맞춤">화면 맞춤</button>
            <button type="button" class="sb-svg-mbtn sb-svg-mclose" data-svg-act="close" title="닫기 (Esc)">닫기</button>
          </div>
        </div>
        <div class="sb-svg-modal-stage" id="sb-svg-m-stage">
          <div class="sb-svg-modal-canvas" id="sb-svg-m-canvas"></div>
        </div>
        <div class="sb-svg-modal-hint">마우스 휠 또는 +/− 버튼으로 확대·축소 · 드래그로 이동 · ←/→ 도해 전환 · Esc 닫기</div>
      </div>
    `;
    document.body.appendChild(el);

    const stage = el.querySelector('#sb-svg-m-stage');
    // Backdrop click closes
    el.addEventListener('click', (e) => {
      if (e.target === el) closeSvgModal();
      const actBtn = e.target.closest && e.target.closest('[data-svg-act]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-svg-act');
      if (act === 'close') closeSvgModal();
      else if (act === 'prev') stepSvgModal(-1);
      else if (act === 'next') stepSvgModal(1);
      else if (act === 'in') setSvgZoom(_svgModalState.zoom + 25);
      else if (act === 'out') setSvgZoom(_svgModalState.zoom - 25);
      else if (act === 'reset') setSvgZoom(100);
      else if (act === 'fit') setSvgZoom(100);
    });

    // Mouse wheel zoom inside stage
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 20 : -20;
      setSvgZoom(_svgModalState.zoom + delta);
    }, { passive: false });

    // Drag to pan inside stage
    let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    stage.addEventListener('mousedown', (e) => {
      dragging = true;
      stage.classList.add('is-dragging');
      sx = e.clientX; sy = e.clientY;
      sl = stage.scrollLeft; st = stage.scrollTop;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      stage.scrollLeft = sl - (e.clientX - sx);
      stage.scrollTop = st - (e.clientY - sy);
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
    });

    // Keyboard shortcuts when open
    document.addEventListener('keydown', (e) => {
      if (!el.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeSvgModal();
      else if (e.key === 'ArrowLeft') stepSvgModal(-1);
      else if (e.key === 'ArrowRight') stepSvgModal(1);
      else if (e.key === '+' || e.key === '=') setSvgZoom(_svgModalState.zoom + 25);
      else if (e.key === '-' || e.key === '_') setSvgZoom(_svgModalState.zoom - 25);
      else if (e.key === '0') setSvgZoom(100);
    });
    return el;
  }

  function applySvgZoom() {
    const canvas = document.getElementById('sb-svg-m-canvas');
    const pctEl = document.getElementById('sb-svg-m-pct');
    if (!canvas) return;
    const z = _svgModalState.zoom;
    canvas.style.width = `${z}%`;
    if (pctEl) pctEl.textContent = `${z}%`;
  }

  function setSvgZoom(val) {
    _svgModalState.zoom = Math.max(50, Math.min(260, Math.round(val)));
    applySvgZoom();
  }

  function renderSvgModalContent() {
    const diagrams = (D().concepts && D().concepts.SVG_DIAGRAMS) || {};
    const key = _svgModalState.keys[_svgModalState.idx];
    const svg = diagrams[key];
    if (!svg) return;
    const titleEl = document.getElementById('sb-svg-m-title');
    const countEl = document.getElementById('sb-svg-m-count');
    const canvas = document.getElementById('sb-svg-m-canvas');
    const stage = document.getElementById('sb-svg-m-stage');
    const prevBtn = document.querySelector('#sb-svg-lightbox [data-svg-act="prev"]');
    const nextBtn = document.querySelector('#sb-svg-lightbox [data-svg-act="next"]');
    if (titleEl) titleEl.textContent = SVG_TITLES[key] || key;
    if (countEl) countEl.textContent = _svgModalState.keys.length > 1 ? `${_svgModalState.idx + 1} / ${_svgModalState.keys.length}` : '';
    if (prevBtn) prevBtn.style.display = _svgModalState.keys.length > 1 ? '' : 'none';
    if (nextBtn) nextBtn.style.display = _svgModalState.keys.length > 1 ? '' : 'none';
    if (canvas) canvas.innerHTML = svg;
    _svgModalState.zoom = 100;
    applySvgZoom();
    if (stage) { stage.scrollLeft = 0; stage.scrollTop = 0; }
  }

  function stepSvgModal(dir) {
    const n = _svgModalState.keys.length;
    if (n <= 1) return;
    _svgModalState.idx = (_svgModalState.idx + dir + n) % n;
    renderSvgModalContent();
  }

  function openSvgModal(key, customKeys) {
    const diagrams = (D().concepts && D().concepts.SVG_DIAGRAMS) || {};
    if (!diagrams[key]) return;
    const keys = (Array.isArray(customKeys) && customKeys.length) ? customKeys : Object.keys(diagrams);
    const idx = Math.max(0, keys.indexOf(key));
    _svgModalState = { keys, idx, zoom: 100 };
    const el = ensureSvgModal();
    renderSvgModalContent();
    el.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeSvgModal() {
    const el = document.getElementById('sb-svg-lightbox');
    if (el) el.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest && e.target.closest('[data-svg-zoom]');
    if (!trigger) return;
    const key = trigger.getAttribute('data-svg-zoom');
    if (key) openSvgModal(key);
  });

  // ---- Chapter 01: Core Concepts, 3-Step Active Recall Studio, Subcat Answers, SVG Diagrams & Personal Notes ----
  function renderCh01() {
    const root = document.getElementById('ch-app');
    const data = D().concepts || {};
    const notes = data.INITIAL_NOTES || [];
    const subcats = Object.entries(data.SUBCAT_ANSWERS || {});
    const diagrams = data.SVG_DIAGRAMS || {};
    let userNotes = S().loadJSON(S().KEYS.NOTES, []);
    const STUDY_KEY = (S().KEYS && S().KEYS.CH01_STUDY) || 'civil_pe_ch01_study_v1';
    let studyMap = S().loadJSON(STUDY_KEY, {});
    let tab = 'core', q = S().getQueryParam('q'), catFilter = '', statusFilter = '', masked = false;
    let openStudio = {}; // noteId -> 'skeleton' | 'sheet22'
    let showRefInStudio = {}; // noteId -> boolean
    let lastGrade = {}; // noteId -> { pct, hits, misses }
    let activeTimers = {}; // noteId -> { sec, total, running, iv }

    function saveStudy() {
      S().saveJSON(STUDY_KEY, studyMap);
    }

    function getRec(id) {
      if (!studyMap[id]) studyMap[id] = { rounds: 0, status: '', skeleton: '', sheet22: '', updatedAt: '' };
      return studyMap[id];
    }

    function stopAllTimers() {
      Object.values(activeTimers).forEach(t => { if (t && t.iv) clearInterval(t.iv); });
      activeTimers = {};
    }

    function fmtSec(sec) {
      const m = Math.floor(Math.max(0, sec) / 60);
      const s = Math.max(0, sec) % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function extractClozeKeywords(content) {
      const seen = new Set();
      const out = [];
      const re = /\{\{([^}]+)\}\}/g;
      let m;
      while ((m = re.exec(content || '')) !== null) {
        const kw = m[1].trim();
        if (kw && !seen.has(kw)) { seen.add(kw); out.push(kw); }
      }
      return out;
    }

    function normStr(s) {
      return String(s || '').toLowerCase().replace(/[\s·\-(),./:;'"`\[\]]+/g, '');
    }

    function gradeText(content, typed) {
      const kws = extractClozeKeywords(content);
      const nt = normStr(typed);
      const hits = [], misses = [];
      kws.forEach(kw => {
        const nk = normStr(kw);
        if (!nk) return;
        // Match full normalized keyword or core Korean/alphanumeric token (>= 2 chars)
        const parts = kw.split(/[·,/()]+/).map(normStr).filter(p => p.length >= 2);
        const ok = nt.includes(nk) || (parts.length > 1 && parts.some(p => nt.includes(p)));
        if (ok) hits.push(kw); else misses.push(kw);
      });
      const pct = kws.length ? Math.round((hits.length / kws.length) * 100) : 100;
      return { pct, hits, misses, total: kws.length };
    }

    function countLines(text) {
      if (!text || !text.trim()) return 0;
      return text.split('\n').reduce((acc, ln) => acc + Math.max(1, Math.ceil(ln.length / 32)), 0);
    }

    function draw() {
      const ql = q.trim().toLowerCase();
      const allNotes = [...userNotes, ...notes];
      const cats = Array.from(new Set(allNotes.map(n => n.category || '개인 노트')));
      const masteredCnt = allNotes.filter(n => (studyMap[n.id] && studyMap[n.id].status === 'mastered')).length;
      const totalRounds = allNotes.reduce((sum, n) => sum + ((studyMap[n.id] && studyMap[n.id].rounds) || 0), 0);

      let bodyHtml = '';
      if (tab === 'core') {
        const list = allNotes.filter(n => {
          const rec = studyMap[n.id] || {};
          if (catFilter && (n.category || '개인 노트') !== catFilter) return false;
          if (statusFilter === 'todo' && rec.status === 'mastered') return false;
          if (statusFilter === 'review' && rec.status !== 'review') return false;
          if (statusFilter === 'mastered' && rec.status !== 'mastered') return false;
          if (ql && !`${n.title} ${n.category} ${n.summary} ${n.content}`.toLowerCase().includes(ql)) return false;
          return true;
        });

        bodyHtml = `
          <div class="sb-c1-stats">
            <span>숙달 현황: <strong>${masteredCnt} / ${allNotes.length}주제</strong></span>
            <span>·</span>
            <span>누적 인출 회독: <strong>${totalRounds}회</strong></span>
            <span>·</span>
            <span style="color:var(--muted)">추천 루틴: ① 빈칸 가리기(3분) → ② 백지 뼈대 인출·채점(5분) → ③ 22줄 타이머 실전(10·25분)</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px">${list.map(n => {
            const rec = studyMap[n.id] || { rounds: 0, status: '', skeleton: '', sheet22: '' };
            const mode = openStudio[n.id] || '';
            const hideBody = !!mode && !showRefInStudio[n.id];
            const isTerm = String(n.session || '').includes('1교시');
            const defaultSec = mode === 'sheet22' ? (isTerm ? 600 : 1500) : 300;
            const tState = activeTimers[n.id] || { sec: defaultSec, total: defaultSec, running: false };
            const draftVal = mode === 'sheet22' ? (rec.sheet22 || '') : (rec.skeleton || '');
            const gr = lastGrade[n.id] || null;
            const diagSvg = n.diagramKey && diagrams[n.diagramKey] ? diagrams[n.diagramKey] : '';
            const outlineHint = isTerm
              ? '1교시 뼈대 공식: 1.정의(개요) → 2.특징·종류(모식도) → 3.원인·대책·시공유의사항 → 4.현장적용(차별화)'
              : '2~4교시 뼈대 공식: 1.개요 → 2.분류·메커니즘(도해) → 3.원인·문제점 → 4.대책·시공관리(표) → 5.결론·현장사례';
            return `
              <article class="sb-card" data-note-card="${S().esc(n.id)}">
                <div class="sb-c1-card-hd">
                  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                    <span class="sb-badge accent">${S().esc(n.category || '개인 노트')}</span>
                    ${n.session ? `<span class="sb-badge">${S().esc(n.session)}</span>` : ''}
                    ${n.tag ? `<span class="sb-badge blue">${S().esc(n.tag)}</span>` : ''}
                    ${rec.rounds ? `<span class="sb-badge mono">${rec.rounds}회독</span>` : ''}
                    ${rec.status === 'mastered' ? `<span class="sb-badge green">암기 완료</span>` : (rec.status === 'review' ? `<span class="sb-badge amber">다시 복습</span>` : '')}
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <button type="button" class="sb-btn ${rec.status==='review'?'sb-btn-primary':''}" data-c1-status="${S().esc(n.id)}" data-val="review" style="min-height:28px;padding:2px 9px;font-size:0.74rem">복습 필요</button>
                    <button type="button" class="sb-btn ${rec.status==='mastered'?'sb-btn-primary':''}" data-c1-status="${S().esc(n.id)}" data-val="mastered" style="min-height:28px;padding:2px 9px;font-size:0.74rem">암기 완료</button>
                  </div>
                </div>
                <h3 class="sb-h3" style="margin-top:4px">${S().esc(n.title)}</h3>
                ${!hideBody && n.summary ? `<p style="font-size:0.86rem;color:var(--muted);margin:0 0 10px">${S().renderMathText(n.summary)}</p>` : ''}
                ${hideBody ? `
                  <div class="sb-callout" style="margin:8px 0;font-size:0.84rem">
                    <strong>백지 인출 모드 진행 중</strong> — 본문과 요약을 가렸습니다. 기억나는 대제목·핵심 키워드·수치를 먼저 써 본 뒤 채점해 보세요.
                    <button type="button" class="sb-btn" data-c1-togref="${S().esc(n.id)}" style="min-height:26px;padding:2px 9px;font-size:0.75rem;margin-left:8px">본문 잠깐 보기</button>
                  </div>
                ` : `
                  <div style="font-size:0.9rem">${S().mdToHtml(n.content || '')}</div>
                  ${diagSvg ? `
                    <details class="sb-hw-ans" style="margin-top:10px">
                      <summary>답안지 표준 모식도 보기 (${S().esc(SVG_TITLES[n.diagramKey] || n.diagramKey)})</summary>
                      <div class="sb-c1-svg-box sb-svg-zoomable" data-svg-zoom="${S().esc(n.diagramKey)}" title="클릭하여 크게 확대 보기">
                        ${diagSvg}
                        <span class="sb-svg-zoom-badge">클릭하여 확대</span>
                      </div>
                    </details>
                  ` : ''}
                `}
                <div class="sb-c1-actions">
                  <button type="button" class="sb-btn ${mode==='skeleton'?'sb-btn-primary':''}" data-c1-mode="${S().esc(n.id)}" data-mode="skeleton">${mode==='skeleton'?'백지 뼈대 닫기':'2단계 · 백지 뼈대 인출 (5분)'}</button>
                  <button type="button" class="sb-btn ${mode==='sheet22'?'sb-btn-primary':''}" data-c1-mode="${S().esc(n.id)}" data-mode="sheet22">${mode==='sheet22'?'22줄 답안지 닫기':`3단계 · 22줄 실전 타이머 (${isTerm?'10분':'25분'})`}</button>
                  ${mode ? `<button type="button" class="sb-btn" data-c1-togref="${S().esc(n.id)}">${showRefInStudio[n.id]?'본문 다시 가리기':'본문 비교 보기'}</button>` : ''}
                  ${(rec.skeleton || rec.sheet22) && !mode ? `<span style="font-size:0.76rem;color:var(--muted);margin-left:auto">저장된 연습 답안 있음</span>` : ''}
                </div>
                ${mode ? `
                  <div class="sb-c1-studio" data-studio="${S().esc(n.id)}">
                    <div class="sb-c1-studio-bar">
                      <strong style="font-size:0.88rem">${mode==='skeleton' ? '2단계 · 백지 뼈대 인출 & 키워드 자동 채점' : `3단계 · 22줄 실전 답안지 (${isTerm?'1교시 10분':'2~4교시 25분'})`}</strong>
                      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        <span class="sb-c1-timer" id="t-disp-${S().esc(n.id)}">${fmtSec(tState.sec)}</span>
                        <button type="button" class="sb-btn" data-t-toggle="${S().esc(n.id)}" style="min-height:28px;padding:2px 9px;font-size:0.76rem">${tState.running?'일시정지':'타이머 시작'}</button>
                        <button type="button" class="sb-btn" data-t-reset="${S().esc(n.id)}" style="min-height:28px;padding:2px 9px;font-size:0.76rem">초기화</button>
                      </div>
                    </div>
                    <div class="sb-c1-hint">${outlineHint}</div>
                    <textarea class="sb-c1-lined ${mode==='sheet22'?'full22':''}" data-c1-input="${S().esc(n.id)}" placeholder="${mode==='skeleton'
                      ? '문장을 다 쓰지 말고 대제목 + 핵심 키워드 + 수치(KCS 기준·공식)만 빠르게 적어 보세요. (종이에 손으로 쓴 뒤 핵심어만 입력해 채점해도 좋습니다 · Ctrl+Enter 채점)'
                      : '1. 개요부터 22줄 실전 답안지처럼 작성해 보세요. (자동 줄 수 계산 · Ctrl+Enter 채점 및 저장)'}">${S().esc(draftVal)}</textarea>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">
                      <span style="font-size:0.78rem;color:var(--muted)" id="l-cnt-${S().esc(n.id)}">예상 분량: <strong>${countLines(draftVal)}</strong> / ${isTerm?'22':'66'}줄 · ${draftVal.length}자</span>
                      <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button type="button" class="sb-btn" data-c1-save="${S().esc(n.id)}" style="min-height:32px;padding:4px 11px;font-size:0.79rem">임시 저장</button>
                        <button type="button" class="sb-btn sb-btn-primary" data-c1-grade="${S().esc(n.id)}" style="min-height:32px;padding:4px 12px;font-size:0.79rem">채점 및 정답 대조 (Ctrl+Enter)</button>
                      </div>
                    </div>
                    ${gr ? `
                      <div class="sb-c1-grade">
                        <div class="sb-c1-grade-hd">
                          <span>핵심 키워드 적중률: <strong style="color:var(--accent)">${gr.pct}%</strong> (${gr.hits.length} / ${gr.total}개)</span>
                          <span style="font-size:0.76rem;color:var(--muted)">회독 +1 자동 반영됨</span>
                        </div>
                        ${gr.hits.length ? `
                          <div style="font-size:0.78rem;font-weight:700;color:#15803d;margin-top:4px">맞힌 키워드 (${gr.hits.length})</div>
                          <div class="sb-c1-chips">${gr.hits.map(k => `<span class="sb-c1-chip hit">${S().esc(k)}</span>`).join('')}</div>
                        ` : ''}
                        ${gr.misses.length ? `
                          <div style="font-size:0.78rem;font-weight:700;color:#b45309;margin-top:8px">놓친 키워드 — 다음 회독 때 꼭 챙길 포인트 (${gr.misses.length})</div>
                          <div class="sb-c1-chips">${gr.misses.map(k => `<span class="sb-c1-chip miss">${S().esc(k)}</span>`).join('')}</div>
                        ` : '<div style="font-size:0.8rem;color:#15803d;margin-top:6px">핵심 키워드를 모두 빠짐없이 인출했습니다!</div>'}
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('') || '<div class="sb-callout">조건에 맞는 핵심 개념이 없습니다.</div>'}</div>
        `;
      } else if (tab === 'subcats') {
        const list = subcats.filter(([k, v]) => !ql || `${k} ${v.join(' ')}`.toLowerCase().includes(ql));
        bodyHtml = `<div class="sb-grid-2">${list.map(([k, v]) => `
          <div class="sb-card">
            <h3 class="sb-h3" style="margin:0 0 8px;color:var(--accent)">${S().esc(k)}</h3>
            <p style="font-size:0.86rem;margin:0 0 6px"><strong>정의·개요:</strong> ${S().renderMathText(v[0] || '')}</p>
            <p style="font-size:0.85rem;margin:0 0 6px;color:var(--text-2)"><strong>핵심 원리:</strong> ${S().renderMathText(v[1] || '')}</p>
            <p style="font-size:0.85rem;margin:0;color:var(--muted)"><strong>시공·관리:</strong> ${S().renderMathText(v[2] || '')}</p>
          </div>
        `).join('')}</div>`;
      } else if (tab === 'diagrams') {
        const diagEntries = Object.entries(diagrams).filter(([k]) => !q || (SVG_TITLES[k] || k).toLowerCase().includes(q) || k.toLowerCase().includes(q));
        bodyHtml = diagEntries.length ? `<div class="sb-svg-grid">${diagEntries.map(([k, svg]) => `
          <div class="sb-card sb-svg-card">
            <div class="sb-svg-card-hd">
              <h3 class="sb-h3" style="margin:0">${S().esc(SVG_TITLES[k] || k)}</h3>
              <button type="button" class="sb-svg-expand-btn" data-svg-zoom="${S().esc(k)}">확대 보기</button>
            </div>
            <div class="sb-svg-preview sb-svg-zoomable" data-svg-zoom="${S().esc(k)}" title="클릭하여 크게 확대 보기">
              ${svg}
            </div>
          </div>
        `).join('')}</div>` : `<div class="sb-card" style="text-align:center;color:var(--muted);padding:32px">검색어와 일치하는 도해가 없습니다.</div>`;
      } else if (tab === 'add') {
        bodyHtml = `
          <div class="sb-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
              <h3 class="sb-h3" style="margin:0">새 개인 서브노트 작성</h3>
              <button type="button" id="nn-cancel" class="sb-btn" style="min-height:34px;padding:4px 12px;font-size:0.8rem">목록으로</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <input id="nn-title" class="sb-input" placeholder="주제 제목 (예: 한중콘크리트 기온보정강도)" />
              <input id="nn-cat" class="sb-input" placeholder="분류 (예: 콘크리트, 토공, 기초)" />
              <textarea id="nn-content" class="sb-textarea" placeholder="핵심 내용을 작성하세요. 중요 키워드를 중괄호 두 개로 감싸면 빈칸 암기·자동 채점이 지원됩니다."></textarea>
              <div><button type="button" id="nn-save" class="sb-btn sb-btn-primary">노트 저장</button></div>
            </div>
          </div>
        `;
      }

      root.innerHTML = `
        <div class="sb-tabs-row">
          <div class="sb-tabs" role="tablist">
            <button class="sb-tab ${tab==='core'?'active':''}" data-t="core">핵심 서브노트 (${allNotes.length.toLocaleString()})</button>
            <button class="sb-tab ${tab==='subcats'?'active':''}" data-t="subcats">세부주제 요약 (${subcats.length.toLocaleString()})</button>
            <button class="sb-tab ${tab==='diagrams'?'active':''}" data-t="diagrams">답안지 SVG 도해 (${Object.keys(diagrams).length})</button>
          </div>
          <button type="button" id="c1-add-btn" class="sb-btn ${tab==='add'?'sb-btn-primary':''}">+ 새 노트</button>
        </div>
        ${tab !== 'add' ? `
          <div class="sb-toolbar">
            <input id="c1-q" class="sb-input" value="${S().esc(q)}" placeholder="개념·키워드 검색..." />
            ${tab === 'core' ? `
              <select id="c1-cat" class="sb-select">
                <option value="">전체 공종 (${allNotes.length})</option>
                ${cats.map(c => `<option value="${S().esc(c)}" ${catFilter===c?'selected':''}>${S().esc(c)}</option>`).join('')}
              </select>
              <select id="c1-status" class="sb-select">
                <option value="">전체 상태</option>
                <option value="todo" ${statusFilter==='todo'?'selected':''}>미완료만 (${allNotes.length - masteredCnt})</option>
                <option value="review" ${statusFilter==='review'?'selected':''}>복습 필요만</option>
                <option value="mastered" ${statusFilter==='mastered'?'selected':''}>암기 완료만 (${masteredCnt})</option>
              </select>
              <button type="button" id="c1-mask" class="sb-btn ${masked?'sb-btn-primary':''}">${masked ? '빈칸 모두 보기' : '1단계 · 빈칸 가리기'}</button>
            ` : ''}
          </div>
        ` : ''}
        ${bodyHtml}
      `;

      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { stopAllTimers(); tab = b.dataset.t; draw(); }));
      root.querySelector('#c1-add-btn').addEventListener('click', () => { stopAllTimers(); tab = (tab === 'add' ? 'core' : 'add'); draw(); });
      const cancelBtn = root.querySelector('#nn-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', () => { tab = 'core'; draw(); });
      const qi = root.querySelector('#c1-q');
      if (qi) qi.addEventListener('input', (e) => { q = e.target.value; draw(); });
      const cf = root.querySelector('#c1-cat');
      if (cf) cf.addEventListener('change', (e) => { catFilter = e.target.value; draw(); });
      const sf = root.querySelector('#c1-status');
      if (sf) sf.addEventListener('change', (e) => { statusFilter = e.target.value; draw(); });
      const mb = root.querySelector('#c1-mask');
      if (mb) mb.addEventListener('click', () => {
        masked = !masked;
        root.querySelectorAll('.sb-cloze').forEach(el => el.classList.toggle('masked', masked));
        mb.textContent = masked ? '빈칸 모두 보기' : '1단계 · 빈칸 가리기';
        mb.classList.toggle('sb-btn-primary', masked);
      });
      if (masked) root.querySelectorAll('.sb-cloze').forEach(el => el.classList.add('masked'));

      // Status buttons (복습 필요 / 암기 완료)
      root.querySelectorAll('[data-c1-status]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.c1Status;
          const val = btn.dataset.val;
          const rec = getRec(id);
          rec.status = (rec.status === val) ? '' : val;
          rec.updatedAt = new Date().toISOString();
          saveStudy();
          S().bumpDaily(1);
          draw();
        });
      });

      // Open / Close 2단계·3단계 studio
      root.querySelectorAll('[data-c1-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.c1Mode;
          const nextMode = btn.dataset.mode;
          if (activeTimers[id] && activeTimers[id].iv) { clearInterval(activeTimers[id].iv); delete activeTimers[id]; }
          if (openStudio[id] === nextMode) {
            delete openStudio[id];
            delete showRefInStudio[id];
          } else {
            openStudio[id] = nextMode;
            showRefInStudio[id] = false;
            delete lastGrade[id];
          }
          draw();
        });
      });

      // Toggle reference visibility inside studio
      root.querySelectorAll('[data-c1-togref]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.c1Togref;
          showRefInStudio[id] = !showRefInStudio[id];
          draw();
        });
      });

      // Live textarea line counter & Ctrl+Enter grading
      root.querySelectorAll('[data-c1-input]').forEach(ta => {
        const id = ta.dataset.c1Input;
        const noteObj = allNotes.find(x => x.id === id);
        const isTerm = noteObj && String(noteObj.session || '').includes('1교시');
        ta.addEventListener('input', () => {
          const rec = getRec(id);
          if (openStudio[id] === 'sheet22') rec.sheet22 = ta.value;
          else rec.skeleton = ta.value;
          const el = root.querySelector('#l-cnt-' + CSS.escape(id));
          if (el) el.innerHTML = `예상 분량: <strong>${countLines(ta.value)}</strong> / ${isTerm?'22':'66'}줄 · ${ta.value.length}자`;
        });
        ta.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            const gbtn = root.querySelector(`[data-c1-grade="${CSS.escape(id)}"]`);
            if (gbtn) gbtn.click();
          }
        });
      });

      // Save draft
      root.querySelectorAll('[data-c1-save]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.c1Save;
          const ta = root.querySelector(`[data-c1-input="${CSS.escape(id)}"]`);
          const rec = getRec(id);
          if (ta) {
            if (openStudio[id] === 'sheet22') rec.sheet22 = ta.value;
            else rec.skeleton = ta.value;
          }
          rec.updatedAt = new Date().toISOString();
          saveStudy();
          S().toast('연습 답안을 저장했습니다 (클라우드 자동동기화).');
        });
      });

      // Grade & reveal reference
      root.querySelectorAll('[data-c1-grade]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.c1Grade;
          const noteObj = allNotes.find(x => x.id === id);
          const ta = root.querySelector(`[data-c1-input="${CSS.escape(id)}"]`);
          if (!noteObj || !ta) return;
          const typed = ta.value;
          const rec = getRec(id);
          if (openStudio[id] === 'sheet22') rec.sheet22 = typed;
          else rec.skeleton = typed;
          rec.rounds = (rec.rounds || 0) + 1;
          rec.updatedAt = new Date().toISOString();
          const res = gradeText(noteObj.content || '', typed);
          if (res.pct >= 80 && !rec.status) rec.status = 'mastered';
          else if (res.pct < 50 && rec.status !== 'mastered') rec.status = 'review';
          lastGrade[id] = res;
          showRefInStudio[id] = true;
          if (activeTimers[id] && activeTimers[id].iv) { clearInterval(activeTimers[id].iv); activeTimers[id].running = false; }
          saveStudy();
          S().bumpDaily(1);
          S().toast(`채점 완료! 키워드 적중률 ${res.pct}% (누적 ${rec.rounds}회독)`);
          draw();
        });
      });

      // Timer toggle & reset
      root.querySelectorAll('[data-t-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tToggle;
          const noteObj = allNotes.find(x => x.id === id);
          const isTerm = noteObj && String(noteObj.session || '').includes('1교시');
          const defSec = openStudio[id] === 'sheet22' ? (isTerm ? 600 : 1500) : 300;
          if (!activeTimers[id]) activeTimers[id] = { sec: defSec, total: defSec, running: false, iv: null };
          const t = activeTimers[id];
          if (t.running) {
            clearInterval(t.iv); t.iv = null; t.running = false;
            btn.textContent = '타이머 시작';
          } else {
            if (t.sec <= 0) t.sec = t.total;
            t.running = true;
            btn.textContent = '일시정지';
            t.iv = setInterval(() => {
              t.sec = Math.max(0, t.sec - 1);
              const d = root.querySelector('#t-disp-' + CSS.escape(id));
              if (d) d.textContent = fmtSec(t.sec);
              if (t.sec <= 0) {
                clearInterval(t.iv); t.iv = null; t.running = false;
                const tb = root.querySelector(`[data-t-toggle="${CSS.escape(id)}"]`);
                if (tb) tb.textContent = '타이머 시작';
                S().toast('설정한 연습 시간이 종료되었습니다! 채점 및 정답 대조를 눌러 확인해 보세요.');
              }
            }, 1000);
          }
        });
      });

      root.querySelectorAll('[data-t-reset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tReset;
          const noteObj = allNotes.find(x => x.id === id);
          const isTerm = noteObj && String(noteObj.session || '').includes('1교시');
          const defSec = openStudio[id] === 'sheet22' ? (isTerm ? 600 : 1500) : 300;
          if (activeTimers[id] && activeTimers[id].iv) clearInterval(activeTimers[id].iv);
          activeTimers[id] = { sec: defSec, total: defSec, running: false, iv: null };
          const d = root.querySelector('#t-disp-' + CSS.escape(id));
          if (d) d.textContent = fmtSec(defSec);
          const tb = root.querySelector(`[data-t-toggle="${CSS.escape(id)}"]`);
          if (tb) tb.textContent = '타이머 시작';
        });
      });

      const sb = root.querySelector('#nn-save');
      if (sb) sb.addEventListener('click', () => {
        const title = root.querySelector('#nn-title').value.trim();
        const content = root.querySelector('#nn-content').value.trim();
        if (!title || !content) return S().toast('제목과 내용을 입력해 주세요.');
        userNotes.unshift({ id: 'u_' + Date.now(), title, category: root.querySelector('#nn-cat').value.trim() || '개인 노트', content, tag: '내 노트' });
        S().saveJSON(S().KEYS.NOTES, userNotes);
        S().bumpDaily(1);
        S().toast('개인 노트가 저장되었습니다.');
        tab = 'core'; draw();
      });
    }
    draw();
  }

  // ---- Chapter 02: Exam Bank (2,418 questions) ----
  function renderCh02() {
    const root = document.getElementById('ch-app');
    const data = D().bank || {};
    const bank = data.BANK_DATA || [];
    const hwList = data.HANDWRITTEN_SAMPLES || [];
    const hwByQk = {};
    hwList.forEach(h => { if (h.qk) hwByQk[h.qk] = h; });

    // Concepts & model answers (TERM_ANSWERS 130, ESSAY_ANSWERS 48, SUBCAT_ANSWERS 144, INITIAL_NOTES 40, SVG_DIAGRAMS 12)
    const concepts = D().concepts || {};
    const termAns = concepts.TERM_ANSWERS || {};
    const essayAns = concepts.ESSAY_ANSWERS || {};
    const subcatAns = concepts.SUBCAT_ANSWERS || {};
    const initNotes = concepts.INITIAL_NOTES || [];
    const svgDiagrams = concepts.SVG_DIAGRAMS || {};

    // Pre-tokenize handwritten samples for smart topic-based cross-linking
    const STOP = new Set([
      '답안지','양식','손글씨','서브노트','수기답안','수기','사진','원본','무료','공개','실전',
      '정리','요약','대책','관리','시공','공법','문제점','원인','특징','개요','방안','방법',
      '주의사항','유의사항','일반','기준','검토','종류','분류','비교','적용','설계','현장','건설공사',
      '발생','방지','저감','향상','확보','절차','고려사항','유의','착안사항','및','시','의'
    ]);
    const hwTokens = hwList.map(h => {
      const cleanTitle = String(h.title || '').replace(/\(.*?\)/g, ' ');
      const raw = cleanTitle.split(/[\s·,/+&:()\[\]-]+/).map(s => s.trim()).filter(s => s.length >= 2 && !STOP.has(s) && !/^제?\d+회?$/.test(s) && !/^\d+교시$/.test(s) && !/^\d+번$/.test(s) && !/^\d+쪽$/.test(s));
      const shortTitle = cleanTitle.trim().slice(0, 22);
      return { hw: h, tokens: [...new Set(raw)], shortTitle };
    });

    // Pre-tokenize INITIAL_NOTES (40 deep notes + SVG diagrams) for question-to-note matching
    const noteTokens = initNotes.map(n => {
      const cleanTitle = String(n.title || '').replace(/\(.*?\)/g, ' ');
      const raw = cleanTitle.split(/[\s·,/+&:()\[\]-]+/).map(s => s.trim()).filter(s => s.length >= 2 && !STOP.has(s));
      return { note: n, cat: String(n.category || ''), tokens: [...new Set(raw)] };
    });
    const noteCache = {};
    function findRelatedNote(r, qk) {
      if (noteCache[qk] !== undefined) return noteCache[qk];
      const hay = `${r[4] || ''} ${r[6] || ''}`.toLowerCase();
      let best = null, bestScore = 0;
      for (const entry of noteTokens) {
        let score = 0;
        for (const tok of entry.tokens) {
          if (hay.includes(tok.toLowerCase())) score += (tok.length >= 3 ? 2 : 1);
        }
        if (score >= 3 && entry.cat && r[3] && (entry.cat.includes(r[3]) || r[3].includes(entry.cat.split('·')[0]))) {
          score += 1;
        }
        if (score >= 3 && score > bestScore) {
          bestScore = score;
          best = entry.note;
        }
      }
      noteCache[qk] = best;
      return best;
    }

    const passerData = D().passer || {};
    const passerVolMap = {};
    (passerData.VOLUMES || []).forEach(v => { passerVolMap[v.id] = v; });
    const passerTerms = (passerData.TERMS || []).map(pt => {
      const clean = String(pt.t || '').replace(/\(.*?\)/g, ' ').trim();
      const core = clean.toLowerCase();
      return { pt, clean, core, len: core.length };
    }).filter(x => x.len >= 3);
    const passerCache = {};
    function findPasserTerms(r, qk) {
      if (passerCache[qk] !== undefined) return passerCache[qk];
      const hay = `${r[4] || ''} ${r[6] || ''}`.toLowerCase();
      const hits = [];
      for (const item of passerTerms) {
        if (hay.includes(item.core)) {
          hits.push(item);
          if (hits.length >= 2) break;
        }
      }
      passerCache[qk] = hits;
      return hits;
    }

    // Match passer TOP25 essential essays
    const top25Tokens = (passerData.TOP25 || []).map(item => {
      const raw = `${item.q || ''} ${item.kw || ''}`.split(/[\s·,/+&:()\[\]-]+/).map(s => s.trim()).filter(s => s.length >= 2 && !STOP.has(s));
      return { item, tokens: [...new Set(raw)] };
    });
    const top25Cache = {};
    function findTop25(r, qk) {
      if (top25Cache[qk] !== undefined) return top25Cache[qk];
      const hay = `${r[4] || ''} ${r[6] || ''}`.toLowerCase();
      let best = null, bestScore = 0;
      for (const entry of top25Tokens) {
        let score = 0;
        for (const tok of entry.tokens) {
          if (hay.includes(tok.toLowerCase())) score += (tok.length >= 3 ? 2 : 1);
        }
        if (score >= 4 && score > bestScore) {
          bestScore = score;
          best = entry.item;
        }
      }
      top25Cache[qk] = best;
      return best;
    }

    const relCache = {};
    function findRelatedHw(r, qk) {
      if (relCache[qk] !== undefined) return relCache[qk];
      const hay = `${r[4] || ''} ${r[6] || ''}`.toLowerCase();
      const scored = [];
      for (const entry of hwTokens) {
        if (entry.hw.qk === qk || !entry.tokens.length) continue;
        let score = 0;
        for (const tok of entry.tokens) {
          const tl = tok.toLowerCase();
          if (hay.includes(tl)) {
            score += (tok.length >= 4 ? 2 : 1);
          }
        }
        if (score >= 2) {
          scored.push({ hw: entry.hw, shortTitle: entry.shortTitle, score: score + (entry.hw.pdfUrl ? 0.5 : 0) });
        }
      }
      scored.sort((a, b) => b.score - a.score);
      const res = scored.slice(0, 2);
      relCache[qk] = res;
      return res;
    }

    function getExactAnswer(r, qk, pNum) {
      if (pNum === '1') {
        const t = termAns[`${r[0]}-${r[2]}`];
        if (Array.isArray(t) && t.length) return { kind: 'term', steps: t };
      } else {
        const e = essayAns[qk];
        if (Array.isArray(e) && e.length) return { kind: 'essay', steps: e };
      }
      return null;
    }

    function formatCloze(text) {
      return S().esc(String(text || '')).replace(/\{\{([^}]+)\}\}/g, '<span class="sb-bank-ans-cloze">$1</span>').replace(/\n/g, '<br/>');
    }

    function buildAnswerHtml(r, qk, pNum, hw, rels, pHits) {
      const exact = getExactAnswer(r, qk, pNum);
      const sub = subcatAns[r[4]];
      const relNote = findRelatedNote(r, qk);
      const top25 = findTop25(r, qk);
      const isTerm = pNum === '1';
      const stepLabels = isTerm
        ? ['1. 정의·개요', '2. 메커니즘·특성', '3. 시공·품질기준', '4. 현장관리·차별화']
        : ['1. 개요·정의', '2. 문제점·발생원인', '3. 공법·시공기준', '4. 도해·결론(차별화)'];

      const parts = [];

      if (exact) {
        parts.push(`
          <div>
            <div class="sb-bank-ans-head">
              <span>문항 전용 모범답안 (${isTerm ? '1교시 용어 1쪽 구성' : '2~4교시 서술 3쪽 구성'})</span>
              <span class="sb-badge accent">정밀 모범답안</span>
            </div>
            <div class="sb-bank-ans-steps" style="margin-top:6px">
              ${exact.steps.map((st, idx) => `
                <div class="sb-bank-ans-step">
                  <div class="sb-bank-ans-step-lbl">${stepLabels[idx] || `${idx + 1}. 핵심 내용`}</div>
                  <div>${S().esc(st)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `);
      }

      if (Array.isArray(sub) && sub.length >= 3) {
        parts.push(`
          <div>
            <div class="sb-bank-ans-head">
              <span>${exact ? `세부유형 핵심 기준 보강 (${S().esc(r[4])})` : `핵심 정답 가이드 · ${S().esc(r[4])}`}</span>
              ${!exact ? `<span class="sb-badge">유형 핵심정답</span>` : ''}
            </div>
            <div class="sb-bank-ans-sub" style="margin-top:6px">
              <div class="sb-bank-ans-sub-row"><span class="sb-bank-ans-sub-k">핵심 정의</span><span>${S().esc(sub[0])}</span></div>
              <div class="sb-bank-ans-sub-row"><span class="sb-bank-ans-sub-k">기준·공법</span><span>${S().esc(sub[1])}</span></div>
              <div class="sb-bank-ans-sub-row"><span class="sb-bank-ans-sub-k">현장·차별화</span><span>${S().esc(sub[2])}</span></div>
            </div>
          </div>
        `);
      }

      if (relNote) {
        const svgHtml = (relNote.diagramKey && svgDiagrams[relNote.diagramKey]) ? `<div class="sb-bank-ans-svg sb-svg-zoomable" data-svg-zoom="${S().esc(relNote.diagramKey)}" title="클릭하여 크게 확대 보기">${svgDiagrams[relNote.diagramKey]}<span class="sb-svg-zoom-badge">클릭하여 확대</span></div>` : '';
        parts.push(`
          <div>
            <div class="sb-bank-ans-head">
              <span>연계 심화 서브노트 · ${S().esc(relNote.title)}</span>
              <a href="06-core-concepts.html?q=${encodeURIComponent(relNote.title.slice(0, 12))}" class="sb-bank-hw-btn" style="min-height:24px;padding:2px 8px;font-size:0.72rem">06장 자세히 보기 →</a>
            </div>
            <div class="sb-bank-ans-step" style="margin-top:6px">
              <div style="color:var(--muted);font-size:0.8rem;margin-bottom:4px">${S().esc(relNote.summary || '')}</div>
              <div>${formatCloze(relNote.content || '')}</div>
              ${svgHtml}
            </div>
          </div>
        `);
      }

      if (hw && hw.summary) {
        const hwAns = (D().hwAnswers || {})[hw.id] || null;
        parts.push(`
          <div class="sb-bank-ans-step">
            <div class="sb-bank-ans-step-lbl">공개 수기답안 (${S().esc(hw.author || hw.platform || '')})</div>
            <div>${S().esc(hw.summary)}</div>
            ${renderHwAnswerHtml(hwAns, { id: hw.id, open: true })}
          </div>
        `);
      }

      const typeLine = isTerm
        ? '1교시 용어 대제목 공식: 1.정의(개요) → 2.특징·종류(모식도) → 3.원인·대책·시공유의사항 → 4.현장적용(차별화)'
        : '2~4교시 서술 대제목 공식: 1.개요 → 2.분류·메커니즘(도해) → 3.원인·문제점 → 4.대책·시공관리(표) → 5.결론·현장사례';
      const essayVol = passerVolMap['p-essay'];
      const memoVol = passerVolMap['p-memo'];
      const diagVol = passerVolMap['p-diagrams'];

      parts.push(`
        <div class="sb-bank-ans-foot">
          <span style="width:100%;color:var(--ink-soft)">${typeLine}</span>
          <a href="05-answer-strategy.html#sec-passer-types" class="sb-bank-hw-btn">합격자 문제풀이 공식표 →</a>
          ${top25 && essayVol ? `<a href="${S().esc(essayVol.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn pdf">합격자 중요 25문제 #${top25.n} · 서술 서브노트 ↗</a>` : (essayVol && !isTerm ? `<a href="${S().esc(essayVol.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn rel">합격자 서술 서브노트 PDF ↗</a>` : '')}
          ${memoVol ? `<a href="${S().esc(memoVol.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn">03.필수암기 PDF ↗</a>` : ''}
          ${diagVol ? `<a href="${S().esc(diagVol.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn">그림모음 PDF ↗</a>` : ''}
        </div>
      `);

      return parts.join('');
    }

    const cats = [...new Set(bank.map(r => r[3]))];
    const rounds = [...new Set(bank.map(r => r[0]))].sort((a, b) => b - a);
    let progress = S().loadJSON(S().KEYS.BANK, {});
    let q = S().getQueryParam('q'), cat = '', round = '', period = '', page = 1, mockMode = false, hwOnly = false, exactOnly = false, expandAll = false;
    const openAnswers = new Set();
    const pageSize = 30;
    let shotsByKey = {};
    let pendingAttachQk = '';

    // Hidden shared file input for attaching user handwritten photos to any question
    let fileInput = document.getElementById('sb-bank-file-input');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.id = 'sb-bank-file-input';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.style.display = 'none';
      document.body.appendChild(fileInput);
    }

    async function refreshShots() {
      if (!window.CivilShots) return;
      try {
        const all = await window.CivilShots.getAllShots();
        const map = {};
        all.forEach(sh => {
          if (!map[sh.itemKey]) map[sh.itemKey] = [];
          map[sh.itemKey].push(sh);
        });
        shotsByKey = map;
      } catch (_) {}
    }

    fileInput.onchange = async () => {
      const files = fileInput.files;
      const targetQk = pendingAttachQk;
      fileInput.value = '';
      if (!files || !files.length || !targetQk || !window.CivilShots) return;
      try {
        const added = await window.CivilShots.addFiles('bank:' + targetQk, files);
        await refreshShots();
        S().bumpDaily(1);
        S().toast(`내 수기답안 ${added.length}장을 첨부했습니다. (14장 스샷 백업으로 클라우드 동기화 가능)`);
        draw();
      } catch (err) {
        S().toast('이미지 첨부 중 오류가 발생했습니다.');
      }
    };

    function getStatus(qk) { return (progress[qk] && progress[qk].status) || ''; }
    function setStatus(qk, st) {
      progress[qk] = { ...(progress[qk] || {}), status: st, updatedAt: Date.now() };
      S().saveJSON(S().KEYS.BANK, progress);
      S().bumpDaily(1);
      draw();
    }

    function draw() {
      const ql = q.trim().toLowerCase();
      let rows = bank;
      if (mockMode) {
        const p1 = bank.filter(r => r[1] === '1교시').sort(() => Math.random() - 0.5).slice(0, 13);
        const p2 = bank.filter(r => r[1] !== '1교시').sort(() => Math.random() - 0.5).slice(0, 6);
        rows = [...p1, ...p2];
      } else {
        rows = bank.filter(r => {
          if (cat && r[3] !== cat) return false;
          if (round && String(r[0]) !== round) return false;
          if (period && r[1] !== period) return false;
          if (ql && !`${r[0]} ${r[3]} ${r[4]} ${r[5]} ${r[6]}`.toLowerCase().includes(ql)) return false;
          if (exactOnly) {
            const pNum = String(r[1]).replace(/\D/g, '');
            const qk = `제${r[0]}회-${pNum}-${r[2]}`;
            if (!getExactAnswer(r, qk, pNum)) return false;
          }
          if (hwOnly) {
            const pNum = String(r[1]).replace(/\D/g, '');
            const qk = `제${r[0]}회-${pNum}-${r[2]}`;
            const hasMy = (shotsByKey['bank:' + qk] || []).length > 0;
            const hasExact = !!hwByQk[qk];
            const hasRel = findRelatedHw(r, qk).length > 0;
            if (!hasMy && !hasExact && !hasRel) return false;
          }
          return true;
        });
      }
      const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      page = Math.min(page, totalPages);
      const slice = mockMode ? rows : rows.slice((page - 1) * pageSize, page * pageSize);

      // Lookup map for lazy answer rendering on toggle
      const rowMetaByQk = {};

      root.innerHTML = `
        <div class="sb-toolbar">
          <input id="b-q" class="sb-input" value="${S().esc(q)}" placeholder="문항·키워드 검색 (예: 액상화, 한중콘크리트, 보강토)..." />
          <select id="b-cat" class="sb-select"><option value="">전체 분야</option>${cats.map(c => `<option value="${S().esc(c)}" ${cat===c?'selected':''}>${S().esc(c)}</option>`).join('')}</select>
          <select id="b-round" class="sb-select"><option value="">전체 회차 (${rounds.length}회)</option>${rounds.map(r => `<option value="${r}" ${round===String(r)?'selected':''}>제${r}회</option>`).join('')}</select>
          <select id="b-per" class="sb-select"><option value="">전체 교시</option>${['1교시','2교시','3교시','4교시'].map(p => `<option value="${p}" ${period===p?'selected':''}>${p}</option>`).join('')}</select>
          <button type="button" id="b-exactonly" class="sb-btn ${exactOnly?'sb-btn-primary':''}">정밀 모범답안만</button>
          <button type="button" id="b-hwonly" class="sb-btn ${hwOnly?'sb-btn-primary':''}">수기답안만</button>
          <button type="button" id="b-expandall" class="sb-btn ${expandAll?'sb-btn-primary':''}">${expandAll ? '정답 모두 접기' : '정답 모두 펼치기'}</button>
          <button type="button" id="b-mock" class="sb-btn ${mockMode?'sb-btn-primary':''}">${mockMode ? '전체 목록 복귀' : '랜덤 모의고사'}</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;font-size:0.84rem;color:var(--muted)">
          <span>${mockMode ? '실전 랜덤 모의고사 (1교시 13문 + 서술 6문)' : `검색 결과 ${rows.length.toLocaleString()}문항 · 문항을 클릭하면 정답·답안 가이드가 열립니다`}</span>
          ${!mockMode ? `<div style="display:flex;gap:6px;align-items:center"><button class="sb-btn" id="b-prev" ${page<=1?'disabled':''}>이전</button><span class="mono">${page} / ${totalPages}</span><button class="sb-btn" id="b-next" ${page>=totalPages?'disabled':''}>다음</button></div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${slice.map(r => {
            const pNum = String(r[1]).replace(/\D/g, '');
            const qk = `제${r[0]}회-${pNum}-${r[2]}`;
            const st = getStatus(qk);
            const hw = hwByQk[qk];
            const rels = hw ? [] : findRelatedHw(r, qk);
            const pHits = findPasserTerms(r, qk);
            const exact = getExactAnswer(r, qk, pNum);
            const myShots = shotsByKey['bank:' + qk] || [];
            const isOpen = expandAll || openAnswers.has(qk);
            rowMetaByQk[qk] = { r, pNum, hw, rels, pHits };
            return `
              <div class="sb-card" style="padding:14px 16px" data-card-qk="${qk}">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px">
                  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                    <span class="sb-badge accent mono">제${r[0]}회 (${r[7] || ''}) · ${S().esc(r[1])} ${r[2]}번</span>
                    <span class="sb-badge">${S().esc(r[3])} / ${S().esc(r[4])}</span>
                    ${exact ? `<span class="sb-badge blue">모범답안</span>` : ''}
                    ${myShots.length ? `<span class="sb-badge blue">내 수기 ${myShots.length}장</span>` : ''}
                  </div>
                  <div style="display:flex;gap:4px">
                    ${[['seen','봤음'],['review','복습'],['done','완료']].map(([code, lbl]) => `
                      <button type="button" class="sb-btn ${st===code?'sb-btn-primary':''}" style="min-height:28px;padding:3px 9px;font-size:0.75rem" data-st="${code}" data-qk="${qk}">${lbl}</button>
                    `).join('')}
                  </div>
                </div>
                <button type="button" class="sb-bank-q-btn" data-toggle-ans="${qk}" aria-expanded="${isOpen ? 'true' : 'false'}">
                  <span>${S().esc(r[6])}</span>
                  <span class="sb-bank-q-chev">${isOpen ? '정답 접기 ▴' : '정답 보기 ▾'}</span>
                </button>
                <div class="sb-bank-ans-panel" data-ans-panel="${qk}" ${isOpen ? '' : 'hidden'}>${isOpen ? buildAnswerHtml(r, qk, pNum, hw, rels, pHits) : ''}</div>
                <div class="sb-bank-hw-row">
                  <button type="button" class="sb-bank-hw-btn ans" data-toggle-ans="${qk}">${isOpen ? '정답 접기 ▴' : (exact ? '모범답안 보기 ▾' : '핵심정답 보기 ▾')}</button>
                  ${hw ? (hw.pdfUrl
                    ? `<a href="${S().esc(hw.pdfUrl)}" target="_blank" rel="noopener" class="sb-bank-hw-btn pdf">수기답안 PDF 바로보기 ↗</a><a href="${S().esc(hw.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn">원본 릴 ↗</a>`
                    : `<a href="${S().esc(hw.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn pdf">공개 수기답안 ↗</a>`) : ''}
                  ${rels.map(rel => {
                    const href = rel.hw.pdfUrl || rel.hw.url;
                    const tag = rel.hw.pdfUrl ? '관련 수기 PDF' : '관련 수기';
                    return `<a href="${S().esc(href)}" target="_blank" rel="noopener" class="sb-bank-hw-btn rel">${tag} · ${S().esc(rel.shortTitle)} ↗</a>`;
                  }).join('')}
                  ${pHits.map(h => {
                    const vol = passerVolMap[h.pt.vid] || {};
                    const href = vol.url || '../chapters/12-handwritten-notes.html?tab=passer';
                    return `<a href="${S().esc(href)}" target="_blank" rel="noopener" class="sb-bank-hw-btn rel" title="합격자 ${S().esc(h.pt.v)} p.${h.pt.p}">합격자 ${S().esc(h.pt.v)} p.${h.pt.p} · ${S().esc(h.clean.slice(0, 16))} ↗</a>`;
                  }).join('')}
                  <button type="button" class="sb-bank-hw-btn" data-attach-qk="${qk}">+ 내 수기답안 ${myShots.length ? `추가 (${myShots.length}장)` : '첨부'}</button>
                </div>
                ${myShots.length ? `
                  <div class="sb-bank-shots">
                    ${myShots.map((sh, i) => `
                      <button type="button" class="sb-bank-shot-thumb" data-open-qk="${qk}" data-shot-idx="${i}" title="클릭하여 크게 보기">
                        <img src="${sh.dataUrl}" alt="내 수기답안 ${i + 1}" loading="lazy" />
                        <span class="sb-bank-shot-idx">${i + 1}</span>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
      root.querySelector('#b-q').addEventListener('input', e => { q = e.target.value; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-cat').addEventListener('change', e => { cat = e.target.value; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-round').addEventListener('change', e => { round = e.target.value; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-per').addEventListener('change', e => { period = e.target.value; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-exactonly').addEventListener('click', () => { exactOnly = !exactOnly; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-hwonly').addEventListener('click', () => { hwOnly = !hwOnly; page = 1; mockMode = false; draw(); });
      root.querySelector('#b-expandall').addEventListener('click', () => {
        expandAll = !expandAll;
        if (!expandAll) openAnswers.clear();
        draw();
      });
      root.querySelector('#b-mock').addEventListener('click', () => { mockMode = !mockMode; draw(); });
      const prev = root.querySelector('#b-prev'), next = root.querySelector('#b-next');
      if (prev) prev.addEventListener('click', () => { if (page > 1) { page--; draw(); window.scrollTo(0, 0); } });
      if (next) next.addEventListener('click', () => { if (page < totalPages) { page++; draw(); window.scrollTo(0, 0); } });
      root.querySelectorAll('[data-qk]').forEach(b => b.addEventListener('click', () => setStatus(b.dataset.qk, b.dataset.st)));
      root.querySelectorAll('[data-toggle-ans]').forEach(btn => btn.addEventListener('click', () => {
        const qk = btn.dataset.toggleAns;
        const card = root.querySelector(`[data-card-qk="${CSS.escape(qk)}"]`);
        if (!card) return;
        const panel = card.querySelector(`[data-ans-panel="${CSS.escape(qk)}"]`);
        const meta = rowMetaByQk[qk];
        if (!panel || !meta) return;
        const willOpen = panel.hidden;
        if (willOpen) {
          if (!panel.innerHTML) {
            panel.innerHTML = buildAnswerHtml(meta.r, qk, meta.pNum, meta.hw, meta.rels, meta.pHits);
          }
          panel.hidden = false;
          openAnswers.add(qk);
        } else {
          panel.hidden = true;
          openAnswers.delete(qk);
        }
        const qBtn = card.querySelector('.sb-bank-q-btn');
        if (qBtn) {
          qBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          const chev = qBtn.querySelector('.sb-bank-q-chev');
          if (chev) chev.textContent = willOpen ? '정답 접기 ▴' : '정답 보기 ▾';
        }
        const pillBtn = card.querySelector('.sb-bank-hw-btn.ans');
        if (pillBtn) {
          const hasExact = !!getExactAnswer(meta.r, qk, meta.pNum);
          pillBtn.textContent = willOpen ? '정답 접기 ▴' : (hasExact ? '모범답안 보기 ▾' : '핵심정답 보기 ▾');
        }
      }));
      root.querySelectorAll('[data-attach-qk]').forEach(b => b.addEventListener('click', () => {
        pendingAttachQk = b.dataset.attachQk;
        fileInput.click();
      }));
      root.querySelectorAll('[data-open-qk]').forEach(b => b.addEventListener('click', () => {
        const key = 'bank:' + b.dataset.openQk;
        const list = (shotsByKey[key] || []).slice();
        const startIdx = Number(b.dataset.shotIdx) || 0;
        if (window.CivilShots && list.length) {
          window.CivilShots.openLightbox(list, startIdx, async () => {
            await refreshShots();
            draw();
          });
        }
      }));
    }

    refreshShots().then(draw);
  }

  // ---- Chapter 03: Exam Standard & Recent 15-Round Stats ----
  function renderCh03() {
    const root = document.getElementById('ch-app');
    const ref = D().reference || {};
    const pass = ref.PASS_RATE_RECENT || [];
    const r15 = ref.RECENT15_STATS || {};
    const kws = (r15.keywords || []).slice(0, 20);
    const allSched = (ref.SCHEDULE_DATA && ref.SCHEDULE_DATA.rounds) || [];
    const sched2027 = allSched.filter(s => s.year === 2027);
    const schedRows = sched2027.length ? sched2027 : allSched;

    root.innerHTML = `
      <h2 class="sb-h2" id="sec-schedule">2027년 시험 일정 (제141~143회)</h2>
      <div class="sb-table-wrap"><table class="sb-table">
        <tr><th>회차</th><th>필기 원서접수</th><th>필기 시험일</th><th>필기 발표</th><th>면접 시험</th><th>최종 발표</th></tr>
        ${schedRows.map(s => `
          <tr>
            <td class="mono nowrap"><strong>제${S().esc(s.round)}회</strong></td>
            <td class="nowrap">${S().esc(s.written_apply || '-')}</td>
            <td class="mono nowrap" style="color:var(--accent);font-weight:700">${S().esc(s.written_exam || '-')}</td>
            <td class="mono nowrap">${S().esc(s.written_pass_announce || '-')}</td>
            <td class="nowrap">${S().esc(s.practical_exam || '-')}</td>
            <td class="mono nowrap">${S().esc(s.final_announce || '-')}</td>
          </tr>
        `).join('')}
      </table></div>

      <h2 class="sb-h2" id="sec-pass">최근 5개년 합격률 추이 및 역대 누적 (Q-Net)</h2>
      <div class="sb-table-wrap"><table class="sb-table">
        <tr><th>연도</th><th>필기 응시</th><th>필기 합격</th><th>필기 합격률</th><th>면접 응시</th><th>최종 합격</th><th>면접 합격률</th></tr>
        ${pass.map(p => {
          const isTotal = p.year === '소계' || p.year === '역대 누적';
          const lbl = isTotal ? '역대 누적' : p.year;
          return `
            <tr class="${isTotal ? 'sb-row-total' : ''}">
              <td class="mono nowrap"><strong>${S().esc(lbl)}</strong></td>
              <td class="mono nowrap">${Number(p.written_applicants).toLocaleString()}</td>
              <td class="mono nowrap">${Number(p.written_pass).toLocaleString()}</td>
              <td class="mono nowrap" style="color:var(--accent);font-weight:700">${S().esc(p.written_pass_rate)}%</td>
              <td class="mono nowrap">${Number(p.practical_applicants).toLocaleString()}</td>
              <td class="mono nowrap">${Number(p.practical_pass).toLocaleString()}</td>
              <td class="mono nowrap" style="color:var(--green);font-weight:700">${S().esc(p.practical_pass_rate)}%</td>
            </tr>
          `;
        }).join('')}
      </table></div>

      <h2 class="sb-h2" id="sec-hot">최근 15회차(제126~140회) 최다 출제 키워드 TOP 20</h2>
      <div class="sb-grid-4">
        ${kws.map(k => `<a class="sb-card-link" href="02-exam-bank.html?q=${encodeURIComponent(k.keyword)}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>${k.rank}. ${S().esc(k.keyword)}</strong><span class="sb-badge accent mono">${k.count}회</span></div></a>`).join('')}
      </div>

      ${(() => {
        const pTypes = (D().passer && D().passer.TYPES) || null;
        if (!pTypes) return '';
        const hwpVol = ((D().passer && D().passer.VOLUMES) || []).find(v => v.id === 'p-types');
        return `
          <h2 class="sb-h2" id="sec-passer-types">합격자 문제풀이 타입별 대제목 공식 (원본 HWP 반영)</h2>
          <p style="font-size:0.86rem;color:var(--muted);margin:-4px 0 12px">
            합격자 원본 자료(<code>문제풀이 타입.hwp</code>)의 1교시 용어 5-Type 및 2~4교시 서술 4-Type 대제목 전개 공식입니다.
            ${hwpVol ? `<a href="${S().esc(hwpVol.url)}" target="_blank" rel="noopener" style="margin-left:6px;font-weight:700">원본 HWP 열기 ↗</a>` : ''}
          </p>
          <h3 class="sb-h3">1교시 용어형 5-Type (대제목 Ⅰ~Ⅴ)</h3>
          <div class="sb-table-wrap" style="margin-bottom:18px">
            <table class="sb-table">
              <thead>
                <tr><th>구분</th><th>문제 유형</th><th>Ⅰ</th><th>Ⅱ</th><th>Ⅲ</th><th>Ⅳ</th><th>Ⅴ</th></tr>
              </thead>
              <tbody>
                ${(pTypes.term || []).map(x => `
                  <tr>
                    <td><span class="sb-badge accent">${S().esc(x.type)}</span></td>
                    <td><strong>${S().esc(x.kind)}</strong></td>
                    <td>${S().esc(x.h1)}</td>
                    <td>${S().esc(x.h2)}</td>
                    <td>${S().esc(x.h3)}</td>
                    <td>${S().esc(x.h4)}</td>
                    <td>${S().esc(x.h5)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <h3 class="sb-h3">2~4교시 서술형 4-Type (대제목 Ⅰ~Ⅶ)</h3>
          <div class="sb-table-wrap">
            <table class="sb-table">
              <thead>
                <tr><th>구분</th><th>문제 유형</th><th>Ⅰ</th><th>Ⅱ</th><th>Ⅲ</th><th>Ⅳ</th><th>Ⅴ</th><th>Ⅵ</th><th>Ⅶ</th></tr>
              </thead>
              <tbody>
                ${(pTypes.essay || []).map(x => `
                  <tr>
                    <td><span class="sb-badge blue">${S().esc(x.type)}</span></td>
                    <td><strong>${S().esc(x.kind)}</strong></td>
                    <td>${S().esc(x.h1)}</td>
                    <td>${S().esc(x.h2)}</td>
                    <td>${S().esc(x.h3)}</td>
                    <td>${S().esc(x.h4)}</td>
                    <td>${S().esc(x.h5)}</td>
                    <td>${S().esc(x.h6)}</td>
                    <td>${S().esc(x.h7)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      })()}
    `;
    S().buildToc();
  }

  // ---- Chapter 04: SRS Flashcard + 4-Choice Quiz + Essay Practice ----
  function renderCh04() {
    const root = document.getElementById('ch-app');
    const ref = D().reference || {};
    const terms = ref.GLOSSARY_DB || [];
    const termById = {};
    const termByName = {};
    const termIdxByName = {};
    terms.forEach((t, i) => {
      termById[t.id] = t;
      const key = String(t.term || '').trim().toLowerCase();
      termByName[key] = t;
      termIdxByName[key] = i;
    });

    // Optional enrichment sources (passer 911 terms + bank 2,418 exam questions)
    const passerData = D().passer || {};
    const passerVolMap = {};
    (passerData.VOLUMES || []).forEach(v => { passerVolMap[v.id] = v; });
    const passerTerms = (passerData.TERMS || []).map(pt => ({
      pt,
      core: String(pt.t || '').replace(/\(.*?\)/g, ' ').trim().toLowerCase(),
    })).filter(x => x.core.length >= 2);
    const bankRows = (D().bank && D().bank.BANK_DATA) || [];

    const enrichCache = {};
    function getCardEnrichment(cur) {
      if (enrichCache[cur.id]) return enrichCache[cur.id];
      const cleanName = String(cur.term || '').replace(/\(.*?\)/g, '').trim().toLowerCase();
      // 1) Related terms with full definitions
      const relatedDetails = (cur.related || []).map(name => {
        const key = String(name || '').trim().toLowerCase();
        const found = termByName[key];
        return {
          name,
          def: found ? found.definition : '',
          jumpIdx: termIdxByName[key] !== undefined ? termIdxByName[key] : -1,
        };
      });
      // 2) Matching passer subnote volume/page
      let passerHit = null;
      if (cleanName.length >= 2) {
        for (const item of passerTerms) {
          if (item.core.includes(cleanName) || (item.core.length >= 3 && cleanName.includes(item.core))) {
            passerHit = { pt: item.pt, vol: passerVolMap[item.pt.vid] || {} };
            break;
          }
        }
      }
      // 3) Matching recent past exam appearances
      const examHits = [];
      if (cleanName.length >= 2 && bankRows.length) {
        for (let i = 0; i < bankRows.length; i++) {
          const r = bankRows[i];
          if (String(r[6] || '').toLowerCase().includes(cleanName)) {
            examHits.push({ round: r[0], period: r[1], qNo: r[2], text: r[6] });
            if (examHits.length >= 3) break;
          }
        }
      }
      const res = { relatedDetails, passerHit, examHits };
      enrichCache[cur.id] = res;
      return res;
    }

    // Extract core keywords from a term for active typing self-check
    const EVAL_STOP = new Set([
      '현상','방법','상태','기준','특성','영향','발생','적용','사용','관리','시공','구조','토목','건설','경우','이상','이하',
      '통해','대한','따른','위한','되는','하는','있는','있다','이다','한다','으로','에서','이다','구조다','된다','커진다','작아진다','유리하다','나타내는','기본','말한다'
    ]);
    function extractEvalKeywords(cur) {
      const src = [cur.definition || '', cur.mechanism || '', ...(cur.notes || [])].join(' ');
      const raw = src
        .replace(/[^가-힣A-Za-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map(w => w.trim())
        .map(w => w.replace(/(은|는|이|가|을|를|의|에|에서|으로|로|와|과|도|만|부터|까지|이다|하다|된다|한다)$/, ''))
        .filter(w => w.length >= 2 && !EVAL_STOP.has(w) && !/^\d+$/.test(w));
      const uniq = [];
      const seen = new Set();
      for (const w of raw) {
        const lw = w.toLowerCase();
        if (!seen.has(lw)) {
          seen.add(lw);
          uniq.push(w);
        }
        if (uniq.length >= 8) break;
      }
      return uniq;
    }

    function evaluateTypedAnswer(cur, typed) {
      const cleanTyped = String(typed || '').trim().toLowerCase().replace(/\s+/g, '');
      const kws = extractEvalKeywords(cur);
      const hits = [], misses = [];
      kws.forEach(kw => {
        const lk = kw.toLowerCase();
        if (cleanTyped.includes(lk) || (lk.length >= 3 && cleanTyped.includes(lk.slice(0, -1)))) {
          hits.push(kw);
        } else {
          misses.push(kw);
        }
      });
      const pct = kws.length ? Math.round((hits.length / kws.length) * 100) : 0;
      return { kws, hits, misses, pct };
    }

    // Precompute reverse-related map & keyword tokens for smart hard-mode distractors
    const QUIZ_STOP = new Set(['현상','방법','상태','기준','특성','영향','발생','적용','사용','관리','시공','구조','토목','건설','지반','콘크리트','경우','이상','이하','통해','대한','따른','위한','되는','하는','있는','있다','이다','한다']);
    function extractQuizTokens(t) {
      const text = `${t.term || ''} ${t.definition || ''} ${t.mechanism || ''}`;
      return [...new Set(
        text.replace(/[^가-힣A-Za-z0-9\s]/g, ' ')
          .split(/\s+/)
          .map(w => w.trim().toLowerCase())
          .filter(w => w.length >= 2 && !QUIZ_STOP.has(w))
      )];
    }
    const tokenMap = {};
    const reverseRelMap = {};
    terms.forEach(t => {
      tokenMap[t.id] = new Set(extractQuizTokens(t));
      (t.related || []).forEach(relName => {
        const matched = termByName[String(relName || '').trim().toLowerCase()];
        if (matched && matched.id !== t.id) {
          if (!reverseRelMap[matched.id]) reverseRelMap[matched.id] = new Set();
          reverseRelMap[matched.id].add(t.id);
        }
      });
    });

    function getTermSuffix(name) {
      const clean = String(name || '').replace(/\(.*?\)/g, '').trim();
      return clean.length >= 2 ? clean.slice(-2) : clean;
    }

    function pickSmartDistractors(target, isHard) {
      if (!isHard) {
        const pool = terms.filter(t => t.id !== target.id && t.category === target.category);
        const src = pool.length >= 3 ? pool : terms.filter(t => t.id !== target.id);
        return src.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      }

      const directRelIds = new Set();
      (target.related || []).forEach(relName => {
        const m = termByName[String(relName || '').trim().toLowerCase()];
        if (m && m.id !== target.id) directRelIds.add(m.id);
      });
      if (reverseRelMap[target.id]) {
        reverseRelMap[target.id].forEach(id => { if (id !== target.id) directRelIds.add(id); });
      }

      const tTokens = tokenMap[target.id] || new Set();
      const tSuffix = getTermSuffix(target.term);
      const scored = [];

      for (const cand of terms) {
        if (cand.id === target.id) continue;
        let score = 0;
        if (directRelIds.has(cand.id)) score += 30;
        if (cand.category === target.category) score += 10;
        if (tSuffix && getTermSuffix(cand.term) === tSuffix) score += 7;
        const cTokens = tokenMap[cand.id] || new Set();
        let overlap = 0;
        tTokens.forEach(tok => { if (cTokens.has(tok)) overlap++; });
        score += Math.min(overlap * 3, 18);
        score += Math.random() * 2.5;
        scored.push({ cand, score });
      }

      scored.sort((a, b) => b.score - a.score);
      const topPool = scored.slice(0, 6).map(x => x.cand);
      return topPool.sort(() => Math.random() - 0.5).slice(0, 3);
    }

    function maskTargetHints(text, target) {
      let out = String(text || '');
      const cleanTerm = String(target.term || '').replace(/\(.*?\)/g, '').trim();
      if (cleanTerm.length >= 2) {
        const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(escaped, 'gi'), '( ? )');
      }
      out = out.replace(/\(([^)]{1,26})\)/g, (full, inner) => {
        if (/[=×÷/]|^[A-Za-z0-9\s,.-]{1,14}$/.test(inner.trim())) return '( ? )';
        return full;
      });
      return out;
    }

    function buildQuizPrompt(target, isHard) {
      if (!isHard) {
        return { promptText: target.definition, promptKind: '정의' };
      }
      const hasMech = target.mechanism && target.mechanism.length >= 18;
      const useMech = hasMech && Math.random() < 0.4;
      if (useMech) {
        const extraNote = (Array.isArray(target.notes) && target.notes.length) ? ` ${target.notes[0]}` : '';
        return {
          promptText: maskTargetHints(`${target.mechanism}${extraNote}`, target),
          promptKind: '원리·현장응용',
        };
      }
      return {
        promptText: maskTargetHints(target.definition, target),
        promptKind: '핵심 정의 (힌트 가림)',
      };
    }

    let srs = S().loadJSON(S().KEYS.SRS, {});
    let essays = S().loadJSON(S().KEYS.ESSAYS, []);
    const saved = S().loadJSON(S().KEYS.CH04, {});
    let mode = ['flash', 'quiz', 'essay'].includes(saved.mode) ? saved.mode : 'flash';
    let idx = Number.isFinite(saved.idx) && saved.idx >= 0 ? saved.idx : 0;
    let flipped = false;
    let flashTyped = '';
    let quizScore = Number.isFinite(saved.quizScore) ? saved.quizScore : 0;
    let quizTotal = Number.isFinite(saved.quizTotal) ? saved.quizTotal : 0;
    let quizHard = saved.quizHard === undefined ? true : !!saved.quizHard;
    let wrongQueue = (saved.wrongQueue && typeof saved.wrongQueue === 'object' && !Array.isArray(saved.wrongQueue)) ? { ...saved.wrongQueue } : {};
    Object.keys(wrongQueue).forEach(id => { if (!termById[id]) delete wrongQueue[id]; });
    let wrongOnly = !!saved.wrongOnly && Object.keys(wrongQueue).length > 0;
    let lastTermId = '';
    let draftTitle = typeof saved.draftTitle === 'string' ? saved.draftTitle : '';
    let draftBody = typeof saved.draftBody === 'string' ? saved.draftBody : '';

    function saveCh04State() {
      S().saveJSON(S().KEYS.CH04, {
        mode,
        idx,
        quizScore,
        quizTotal,
        quizHard,
        wrongQueue,
        wrongOnly,
        draftTitle,
        draftBody,
        updatedAt: Date.now(),
      });
    }

    function pickNextTarget() {
      const wrongIds = Object.keys(wrongQueue);
      if (!wrongIds.length) wrongOnly = false;

      if (wrongOnly && wrongIds.length) {
        const sorted = wrongIds
          .filter(id => wrongIds.length === 1 || id !== lastTermId)
          .sort((a, b) => (wrongQueue[a].dueAfter || 0) - (wrongQueue[b].dueAfter || 0));
        const pickId = sorted[0] || wrongIds[0];
        return { target: termById[pickId], isRetry: true, missCount: (wrongQueue[pickId] && wrongQueue[pickId].miss) || 1 };
      }

      const dueIds = wrongIds
        .filter(id => id !== lastTermId && ((wrongQueue[id] && wrongQueue[id].dueAfter) || 0) <= quizTotal)
        .sort((a, b) => (wrongQueue[a].dueAfter || 0) - (wrongQueue[b].dueAfter || 0));
      if (dueIds.length) {
        const pickId = dueIds[0];
        return { target: termById[pickId], isRetry: true, missCount: (wrongQueue[pickId] && wrongQueue[pickId].miss) || 1 };
      }

      let target = terms[Math.floor(Math.random() * terms.length)];
      for (let tries = 0; tries < 8 && terms.length > 1 && target.id === lastTermId; tries++) {
        target = terms[Math.floor(Math.random() * terms.length)];
      }
      const inWrong = wrongQueue[target.id];
      return { target, isRetry: !!inWrong, missCount: inWrong ? (inWrong.miss || 1) : 0 };
    }

    function nextQuiz() {
      const pickedInfo = pickNextTarget();
      const target = pickedInfo.target;
      lastTermId = target.id;
      const wrongs = pickSmartDistractors(target, quizHard);
      const opts = [target, ...wrongs].sort(() => Math.random() - 0.5);
      const promptInfo = buildQuizPrompt(target, quizHard);
      return {
        target,
        opts,
        picked: null,
        isRetry: pickedInfo.isRetry,
        missCount: pickedInfo.missCount,
        resolvedResult: '',
        promptText: promptInfo.promptText,
        promptKind: promptInfo.promptKind,
      };
    }
    let quiz = terms.length ? nextQuiz() : null;

    function selectQuizOption(i) {
      if (!quiz || quiz.picked !== null || !quiz.opts[i]) return;
      quiz.picked = i;
      quizTotal++;
      const isCorrect = quiz.opts[i].id === quiz.target.id;
      if (isCorrect) {
        quizScore++;
        if (wrongQueue[quiz.target.id]) {
          delete wrongQueue[quiz.target.id];
          quiz.resolvedResult = 'graduated';
          if (!Object.keys(wrongQueue).length) wrongOnly = false;
          S().toast('오답 극복! 오답 대기열에서 해제되었습니다.');
        }
      } else {
        const prev = wrongQueue[quiz.target.id] || { miss: 0 };
        wrongQueue[quiz.target.id] = {
          miss: (prev.miss || 0) + 1,
          dueAfter: quizTotal + 3,
          lastMissedAt: Date.now(),
        };
        quiz.resolvedResult = 'missed';
      }
      S().bumpDaily(1);
      saveCh04State();
      draw();
    }

    function submitFlashTyping() {
      const cur = terms[idx % terms.length];
      if (cur && flashTyped.trim()) {
        srs[cur.id] = { ...(srs[cur.id] || {}), lastTyped: flashTyped.trim(), updatedAt: Date.now() };
        S().saveJSON(S().KEYS.SRS, srs);
      }
      flipped = true;
      draw();
    }

    function moveFlash(newIdx) {
      idx = ((newIdx % terms.length) + terms.length) % terms.length;
      flipped = false;
      flashTyped = '';
      saveCh04State();
      draw();
    }

    function rateFlash(days) {
      const cur = terms[idx % terms.length];
      srs[cur.id] = {
        ...(srs[cur.id] || {}),
        due: Date.now() + days * 86400000,
        count: ((srs[cur.id] && srs[cur.id].count) || 0) + 1,
        ...(flashTyped.trim() ? { lastTyped: flashTyped.trim() } : {}),
      };
      S().saveJSON(S().KEYS.SRS, srs);
      S().bumpDaily(1);
      moveFlash(idx + 1);
    }

    if (!window.__civilCh04KeyBound) {
      window.__civilCh04KeyBound = true;
      document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (document.body.dataset.chapter !== '04') return;
        // Ctrl+Enter inside flashcard textarea submits & flips
        if (tag === 'textarea' && e.target.id === 'f-typed' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          submitFlashTyping();
          return;
        }
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return;
        if (mode === 'quiz' && quiz) {
          if (quiz.picked === null && ['1', '2', '3', '4'].includes(e.key)) {
            e.preventDefault();
            selectQuizOption(parseInt(e.key, 10) - 1);
          } else if (quiz.picked !== null && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            quiz = nextQuiz();
            draw();
          }
        } else if (mode === 'flash' && terms.length) {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (!flipped) submitFlashTyping();
          } else if (flipped && e.key === '1') { e.preventDefault(); rateFlash(1); }
          else if (flipped && e.key === '2') { e.preventDefault(); rateFlash(3); }
          else if (flipped && e.key === '3') { e.preventDefault(); rateFlash(7); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); moveFlash(idx + 1); }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); moveFlash(idx - 1); }
        }
      });
    }

    function draw() {
      const wrongIds = Object.keys(wrongQueue);
      const wrongCount = wrongIds.length;
      const todayCnt = S().getTodayCount ? S().getTodayCount() : 0;
      const dailyPct = Math.min(100, Math.round((todayCnt / 20) * 100));
      let body = '';

      if (mode === 'flash' && terms.length) {
        const safeIdx = ((idx % terms.length) + terms.length) % terms.length;
        idx = safeIdx;
        const cur = terms[safeIdx];
        const rec = srs[cur.id];
        const enrich = flipped ? getCardEnrichment(cur) : null;
        const evalRes = (flipped && flashTyped.trim()) ? evaluateTypedAnswer(cur, flashTyped) : null;
        const prevTyped = (rec && rec.lastTyped) ? rec.lastTyped : '';

        body = `
          <div class="sb-card sb-flash-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:0.78rem;color:var(--muted)">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <span class="sb-badge accent">${S().esc(cur.category)}</span>
                <span class="sb-badge mono">${safeIdx + 1} / ${terms.length}</span>
                ${rec && rec.count ? `<span class="sb-badge green">학습 ${rec.count}회</span>` : ''}
              </div>
              <span class="mono">오늘 목표 ${todayCnt} / 20</span>
            </div>
            <div class="sb-study-progress-bar"><div class="sb-study-progress-fill" style="width:${dailyPct}%"></div></div>
            <h2 style="font-size:1.75rem;margin:16px 0 6px;letter-spacing:-0.02em">${S().esc(cur.term)}</h2>
            ${cur.en ? `<div class="mono" style="font-size:0.86rem;color:var(--muted);margin-bottom:14px">${S().esc(cur.en)}</div>` : ''}
            ${flipped ? `
              ${evalRes ? `
                <div class="sb-flash-eval">
                  <div class="sb-flash-eval-head">
                    <span>내 타이핑 답안 · 핵심 키워드 반영률 <span style="color:var(--accent)">${evalRes.pct}%</span> (${evalRes.hits.length}/${evalRes.kws.length})</span>
                    <button type="button" class="sb-btn" id="f-retype" style="min-height:26px;padding:2px 10px;font-size:0.75rem">다시 써보기</button>
                  </div>
                  <div class="sb-flash-my-ans">${S().esc(flashTyped.trim())}</div>
                  <div class="sb-kw-row">
                    ${evalRes.hits.map(k => `<span class="sb-kw-chip hit">✓ ${S().esc(k)}</span>`).join('')}
                    ${evalRes.misses.map(k => `<span class="sb-kw-chip miss">○ ${S().esc(k)}</span>`).join('')}
                  </div>
                </div>
              ` : (prevTyped ? `
                <div class="sb-flash-eval" style="padding:10px 14px">
                  <div class="sb-flash-eval-head" style="margin-bottom:4px"><span>이전 내 타이핑 메모</span></div>
                  <div style="font-size:0.84rem;color:var(--text-2);white-space:pre-wrap">${S().esc(prevTyped)}</div>
                </div>
              ` : '')}

              <div class="sb-flash-rich">
                <div class="sb-flash-sec">
                  <div class="sb-flash-sec-lbl">1. 핵심 정의 (1교시 개요)</div>
                  <div>${S().esc(cur.definition)}</div>
                </div>
                ${cur.mechanism ? `
                  <div class="sb-flash-sec">
                    <div class="sb-flash-sec-lbl">2. 공학적 메커니즘 · 특성</div>
                    <div>${S().esc(cur.mechanism)}</div>
                  </div>
                ` : ''}
                ${(cur.notes && cur.notes.length) ? `
                  <div class="sb-flash-sec">
                    <div class="sb-flash-sec-lbl">3. 현장 적용 · 시공 핵심 포인트</div>
                    <ul class="sb-flash-notes-ul">${cur.notes.map(n => `<li>${S().esc(n)}</li>`).join('')}</ul>
                  </div>
                ` : ''}
                ${(enrich && enrich.relatedDetails.length) ? `
                  <div class="sb-flash-sec">
                    <div class="sb-flash-sec-lbl">4. 비교 · 연관 용어 (대비 암기)</div>
                    <div class="sb-flash-rel-list">
                      ${enrich.relatedDetails.map(rel => `
                        <div class="sb-flash-rel-item">
                          ${rel.jumpIdx >= 0
                            ? `<button type="button" class="sb-flash-rel-jump" data-jump-idx="${rel.jumpIdx}" title="이 카드로 이동">${S().esc(rel.name)} →</button>`
                            : `<span class="sb-badge">${S().esc(rel.name)}</span>`}
                          <span>${S().esc(rel.def || '연관 핵심 용어')}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
                ${(enrich && (enrich.passerHit || enrich.examHits.length)) ? `
                  <div class="sb-flash-sec" style="display:flex;flex-direction:column;gap:8px">
                    <div class="sb-flash-sec-lbl">5. 기출 출제 이력 & 합격자 자료 연결</div>
                    ${enrich.examHits.length ? `
                      <div style="display:flex;flex-wrap:wrap;gap:6px">
                        ${enrich.examHits.map(eh => `<span class="sb-badge mono">제${eh.round}회 ${S().esc(eh.period)} ${eh.qNo}번</span>`).join('')}
                      </div>
                    ` : ''}
                    <div style="display:flex;flex-wrap:wrap;gap:6px">
                      ${enrich.passerHit && enrich.passerHit.vol.url ? `<a href="${S().esc(enrich.passerHit.vol.url)}" target="_blank" rel="noopener" class="sb-bank-hw-btn pdf">합격자 ${S().esc(enrich.passerHit.pt.v)} p.${enrich.passerHit.pt.p} 바로열기 ↗</a>` : ''}
                      <a href="02-exam-bank.html?q=${encodeURIComponent(cur.term)}" class="sb-bank-hw-btn">02장 기출·모범답안 검색 →</a>
                    </div>
                  </div>
                ` : ''}
              </div>

              <div style="display:flex;justify-content:center;gap:10px;margin-top:18px;flex-wrap:wrap">
                <button class="sb-btn" data-rate="1"><span class="sb-kbd">1</span> 다시 (1일)</button>
                <button class="sb-btn" data-rate="3"><span class="sb-kbd">2</span> 보통 (3일)</button>
                <button class="sb-btn sb-btn-primary" data-rate="7"><span class="sb-kbd">3</span> 완벽 (7일)</button>
              </div>
            ` : `
              <div class="sb-flash-type-wrap">
                <textarea id="f-typed" class="sb-flash-textarea" placeholder="정답을 보기 전에 내 말로 정의·메커니즘·시공 포인트를 직접 타이핑해 보세요... (Ctrl+Enter로 채점·정답 확인)">${S().esc(flashTyped)}</textarea>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px">
                  <span style="font-size:0.78rem;color:var(--muted)"><span class="sb-kbd">Ctrl+Enter</span> 키워드 자동 채점 · ${prevTyped ? '이전 작성 메모 있음' : '입력 없이 바로 확인도 가능'}</span>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button class="sb-btn" id="f-flip-quick">바로 확인</button>
                    <button class="sb-btn sb-btn-primary" id="f-flip">채점 · 정답 확인</button>
                  </div>
                </div>
              </div>
            `}
            <div style="display:flex;justify-content:center;gap:8px;margin-top:20px;padding-top:14px;border-top:1px solid var(--border-soft);flex-wrap:wrap">
              <button class="sb-btn" id="f-prev">← 이전 카드</button>
              <button class="sb-btn" id="f-next">다음 카드 →</button>
              <button class="sb-btn" id="f-reset">1번으로</button>
            </div>
          </div>
        `;
      } else if (mode === 'quiz' && quiz) {
        const pickedOpt = quiz.picked !== null ? quiz.opts[quiz.picked] : null;
        const isCorrectPicked = pickedOpt && pickedOpt.id === quiz.target.id;
        const acc = quizTotal > 0 ? Math.round((quizScore / quizTotal) * 100) : 0;
        body = `
          <div class="sb-card sb-quiz-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="sb-badge blue">${S().esc(quiz.target.category)}</span>
                <span class="sb-badge">${S().esc(quiz.promptKind)}</span>
                ${quiz.isRetry ? `<span class="sb-badge accent">오답 재출제 · ${quiz.missCount}회 오답</span>` : ''}
                ${wrongOnly ? `<span class="sb-badge">오답 집중 모드</span>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <button class="sb-btn ${quizHard ? 'sb-btn-primary' : ''}" id="q-hard-toggle" style="padding:5px 11px;font-size:0.78rem" title="유사 개념·동일 공종 보기 + 힌트 가림 + 원리 출제">${quizHard ? '고난도 (유사 보기)' : '기본 난이도'}</button>
                ${wrongCount > 0 ? `<button class="sb-btn ${wrongOnly ? 'sb-btn-primary' : ''}" id="q-wrong-only" style="padding:5px 12px;font-size:0.78rem">${wrongOnly ? `전체 출제로 복귀` : `오답 집중 복습 (${wrongCount})`}</button>` : ''}
                <span class="mono" style="font-size:0.84rem;font-weight:700">${quizScore} / ${quizTotal}${quizTotal > 0 ? ` (${acc}%)` : ''}</span>
                ${quizTotal > 0 ? `<button class="sb-btn" id="q-reset" style="padding:4px 10px;font-size:0.76rem">초기화</button>` : ''}
              </div>
            </div>
            <div class="sb-study-progress-bar" title="오늘 학습 목표 진행률 (${todayCnt}/20)"><div class="sb-study-progress-fill" style="width:${dailyPct}%"></div></div>
            <div class="sb-quiz-prompt">${S().esc(quiz.promptText)}</div>
            <div class="sb-quiz-grid">
              ${quiz.opts.map((o, i) => {
                let cls = 'sb-quiz-opt';
                if (quiz.picked !== null) {
                  if (o.id === quiz.target.id) cls += ' is-correct';
                  else if (i === quiz.picked) cls += ' is-wrong';
                }
                return `<button type="button" class="${cls}" data-qopt="${i}" ${quiz.picked !== null ? 'disabled' : ''}><span class="sb-quiz-num">${i + 1}</span><span>${S().esc(o.term)}</span></button>`;
              }).join('')}
            </div>
            ${quiz.picked !== null ? `
              <div class="sb-callout" style="margin-top:16px;border-radius:14px;font-size:0.86rem;line-height:1.65">
                ${isCorrectPicked
                  ? (quiz.resolvedResult === 'graduated'
                      ? `<strong>오답 극복!</strong> 이 용어는 오답 대기열에서 해제되었습니다.`
                      : `<strong>정답입니다!</strong>`)
                  : `<strong>오답 등록:</strong> 3문제 뒤 다시 출제됩니다.`}
                <div style="margin-top:6px"><strong>정답 (${S().esc(quiz.target.term)}${quiz.target.en ? ` · ${S().esc(quiz.target.en)}` : ''}):</strong> ${S().esc(quiz.target.definition)}</div>
                ${quiz.target.mechanism ? `<div style="margin-top:4px;color:var(--text-2)"><strong>핵심 원리:</strong> ${S().esc(quiz.target.mechanism)}</div>` : ''}
                ${!isCorrectPicked && pickedOpt ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--border-soft);color:var(--red-text)"><strong>내가 고른 보기 (${S().esc(pickedOpt.term)}):</strong> ${S().esc(pickedOpt.definition)}</div>` : ''}
              </div>
              <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <span class="sb-kbd-hint" style="margin:0"><span class="sb-kbd">Enter</span> 또는 <span class="sb-kbd">Space</span>로 다음 문제</span>
                <button class="sb-btn sb-btn-primary" id="q-next" style="padding:9px 20px">다음 문제 →</button>
              </div>
            ` : `
              <div class="sb-kbd-hint">
                <span>키보드 단축키:</span>
                <span><span class="sb-kbd">1</span>~<span class="sb-kbd">4</span> 바로 선택</span>
                <span>·</span>
                <span><span class="sb-kbd">Alt+F</span> 집중 공부 모드</span>
              </div>
            `}
            ${wrongCount > 0 ? `
              <div style="margin-top:18px;padding-top:14px;border-top:1px dashed var(--border-soft)">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
                  <span style="font-size:0.8rem;font-weight:700;color:var(--muted)">재출제 예정 오답 (${wrongCount}문항 · 맞히면 자동 해제)</span>
                  <button type="button" class="sb-btn" id="q-clear-wrong" style="min-height:26px;padding:2px 8px;font-size:0.74rem">오답 비우기</button>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  ${wrongIds.map(id => {
                    const t = termById[id];
                    const rec = wrongQueue[id] || {};
                    const remain = Math.max(0, (rec.dueAfter || 0) - quizTotal);
                    return `<span class="sb-badge" title="${S().esc(t.category)}">${S().esc(t.term)} (${rec.miss || 1}회 · ${remain === 0 ? '다음 출제' : `${remain}문제 뒤`})</span>`;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        `;
      } else {
        body = `
          <div class="sb-card" style="margin-bottom:16px;padding:22px 24px">
            <h3 class="sb-h3" style="margin-top:0">나만의 1·2교시 연습 답안 작성</h3>
            <input class="sb-input" id="es-title" placeholder="문제 제목 (예: 연약지반 압밀촉진공법 비교)" style="width:100%;margin-bottom:10px" value="${S().esc(draftTitle)}" />
            <textarea class="sb-textarea" id="es-body" placeholder="1. 개요&#10;2. 메커니즘 / 비교표&#10;3. 시공 시 유의사항">${S().esc(draftBody)}</textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:10px">
              <button class="sb-btn sb-btn-primary" id="es-save">내 답안 저장</button>
            </div>
          </div>
          ${essays.length ? `<div style="display:grid;gap:12px">${essays.map(e => `<div class="sb-card"><strong>${S().esc(e.title)}</strong><div style="font-size:0.78rem;color:var(--muted);margin:4px 0">${new Date(e.at).toLocaleDateString('ko-KR')}</div><pre style="white-space:pre-wrap;font-family:inherit;font-size:0.86rem;margin:6px 0 0">${S().esc(e.body)}</pre></div>`).join('')}</div>` : ''}
        `;
      }

      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${mode==='flash'?'active':''}" data-m="flash">SRS 플래시카드 (${terms.length})</button>
          <button class="sb-tab ${mode==='quiz'?'active':''}" data-m="quiz">4지선다 퀴즈${wrongCount ? ` · 오답 ${wrongCount}` : ''}</button>
          <button class="sb-tab ${mode==='essay'?'active':''}" data-m="essay">서술형 연습장 (${essays.length})</button>
        </div>
        ${body}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => {
        mode = b.dataset.m;
        saveCh04State();
        draw();
      }));
      const typedEl = root.querySelector('#f-typed');
      if (typedEl) {
        typedEl.addEventListener('input', () => { flashTyped = typedEl.value; });
      }
      const flipBtn = root.querySelector('#f-flip');
      if (flipBtn) flipBtn.addEventListener('click', submitFlashTyping);
      const flipQuickBtn = root.querySelector('#f-flip-quick');
      if (flipQuickBtn) flipQuickBtn.addEventListener('click', () => { flipped = true; draw(); });
      const retypeBtn = root.querySelector('#f-retype');
      if (retypeBtn) retypeBtn.addEventListener('click', () => { flipped = false; draw(); const el = root.querySelector('#f-typed'); if (el) el.focus(); });
      root.querySelectorAll('[data-jump-idx]').forEach(b => b.addEventListener('click', () => moveFlash(parseInt(b.dataset.jumpIdx, 10))));
      const prevBtn = root.querySelector('#f-prev');
      if (prevBtn) prevBtn.addEventListener('click', () => moveFlash(idx - 1));
      const nextBtn = root.querySelector('#f-next');
      if (nextBtn) nextBtn.addEventListener('click', () => moveFlash(idx + 1));
      const resetBtn = root.querySelector('#f-reset');
      if (resetBtn) resetBtn.addEventListener('click', () => moveFlash(0));
      root.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => rateFlash(parseInt(b.dataset.rate, 10))));
      root.querySelectorAll('[data-qopt]').forEach(b => b.addEventListener('click', () => selectQuizOption(parseInt(b.dataset.qopt, 10))));
      const qn = root.querySelector('#q-next');
      if (qn) qn.addEventListener('click', () => { quiz = nextQuiz(); draw(); });
      const qht = root.querySelector('#q-hard-toggle');
      if (qht) qht.addEventListener('click', () => {
        quizHard = !quizHard;
        saveCh04State();
        quiz = nextQuiz();
        S().toast(quizHard ? '고난도 (유사 개념·힌트 가림) 모드로 전환했습니다.' : '기본 난이도로 전환했습니다.');
        draw();
      });
      const qwo = root.querySelector('#q-wrong-only');
      if (qwo) qwo.addEventListener('click', () => {
        wrongOnly = !wrongOnly;
        saveCh04State();
        quiz = nextQuiz();
        draw();
      });
      const qcw = root.querySelector('#q-clear-wrong');
      if (qcw) qcw.addEventListener('click', () => {
        if (!confirm('저장된 오답 대기열을 모두 비울까요?')) return;
        wrongQueue = {};
        wrongOnly = false;
        saveCh04State();
        draw();
      });
      const qr = root.querySelector('#q-reset');
      if (qr) qr.addEventListener('click', () => { quizScore = 0; quizTotal = 0; saveCh04State(); draw(); });
      const esTitleEl = root.querySelector('#es-title');
      const esBodyEl = root.querySelector('#es-body');
      if (esTitleEl) esTitleEl.addEventListener('input', () => { draftTitle = esTitleEl.value; saveCh04State(); });
      if (esBodyEl) esBodyEl.addEventListener('input', () => { draftBody = esBodyEl.value; saveCh04State(); });
      const es = root.querySelector('#es-save');
      if (es) es.addEventListener('click', () => {
        const t = esTitleEl.value.trim(), b = esBodyEl.value.trim();
        if (!t || !b) return S().toast('제목과 답안을 입력해 주세요.');
        essays.unshift({ id: Date.now(), title: t, body: b, at: Date.now() });
        S().saveJSON(S().KEYS.ESSAYS, essays);
        S().bumpDaily(2);
        draftTitle = '';
        draftBody = '';
        saveCh04State();
        S().toast('연습 답안이 저장되었습니다.');
        draw();
      });
    }
    draw();
  }
  // ---- Chapter 05: 22-Line Answer Sheet & 100-Min Strategy ----
  function renderCh05() {
    const root = document.getElementById('ch-app');
    const ref = D().reference || {};
    const templates = ref.STRATEGY_TEMPLATES || [];
    root.innerHTML = `
      <h2 class="sb-h2" id="sec-time">1~4교시 100분 시간 배분 황금률</h2>
      <div class="sb-grid-2">
        <div class="sb-card">
          <span class="sb-badge accent">1교시 · 용어 (13문 중 10문 선택)</span>
          <h3 class="sb-h3">문항당 10분 · 1~1.2페이지 압축</h3>
          <ul style="padding-left:18px;font-size:0.88rem">
            <li>문제 선별(5분) → 문항당 9.5분(개요 3줄 + 핵심원리/비교표 + 시공 유의사항 + 도식)</li>
            <li>정의 첫 문장에 <strong>공학적 키워드·단위·KCS 기준</strong>을 반드시 배치</li>
          </ul>
        </div>
        <div class="sb-card">
          <span class="sb-badge blue">2~4교시 · 서술 (6문 중 4문 선택)</span>
          <h3 class="sb-h3">문항당 25분 · 3페이지(66줄) 전개</h3>
          <ul style="padding-left:18px;font-size:0.88rem">
            <li>문제정독·목차 잡기(2분) → 필수답안(15분) → 차별화(현장경험·최신개정·신기술, 8분)</li>
            <li>페이지마다 최소 1개의 <strong>비교표 또는 단면도/흐름도</strong> 배치로 채점 가독성 확보</li>
          </ul>
        </div>
      </div>

      <h2 class="sb-h2" id="sec-templates">유형별 서술 답안 대제목 템플릿 (4종)</h2>
      <div class="sb-grid-2">
        ${templates.map(t => `
          <div class="sb-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
              <span class="sb-badge accent">${S().esc(t.badge)}</span>
              <span class="sb-badge">${S().esc(t.session)}</span>
            </div>
            <p style="font-size:0.82rem;color:var(--muted);margin:4px 0 10px">대표 문항: ${S().esc(t.examples)}</p>
            <ol style="padding-left:18px;margin:0;font-size:0.86rem">
              ${(t.sections || []).map(s => `<li style="margin:4px 0">${S().esc(s)}</li>`).join('')}
            </ol>
          </div>
        `).join('')}
      </div>
    `;
    S().buildToc();
  }

  // ---- Chapter 06: Oral Interview Prep (45 Q&As) ----
  function renderCh06() {
    const root = document.getElementById('ch-app');
    const items = (D().practice && D().practice.INTERVIEW_QA) || [];
    const fields = [...new Set(items.map(x => x.field))];
    let done = S().loadJSON(S().KEYS.INTERVIEW, {});
    let q = S().getQueryParam('q'), field = '';

    function draw() {
      const ql = q.trim().toLowerCase();
      const list = items.filter(x => (!field || x.field === field) && (!ql || `${x.field} ${x.detailItem} ${x.question} ${(x.answerOutline||[]).join(' ')}`.toLowerCase().includes(ql)));
      root.innerHTML = `
        <div class="sb-toolbar">
          <input id="iv-q" class="sb-input" value="${S().esc(q)}" placeholder="면접 질문·키워드 검색 (예: 설계변경, 그라우팅, 복합말뚝, 신안산선)..." />
          <select id="iv-f" class="sb-select"><option value="">전체 분야 (${items.length})</option>${fields.map(f => `<option value="${S().esc(f)}" ${field===f?'selected':''}>${S().esc(f)}</option>`).join('')}</select>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${list.map(x => `
            <details class="sb-card" style="padding:14px 18px">
              <summary style="cursor:pointer;list-style:none">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px">
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <span class="sb-badge accent">${S().esc(x.field)}</span>
                    <span class="sb-badge">${S().esc(x.detailItem)}</span>
                  </div>
                  <button type="button" class="sb-btn ${done[x.id]?'sb-btn-primary':''}" style="min-height:28px;padding:3px 10px;font-size:0.75rem" data-iv="${x.id}">${done[x.id]?'연습 완료':'체크'}</button>
                </div>
                <div style="font-size:0.96rem;font-weight:700">${S().esc(x.question)}</div>
              </summary>
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-soft)">
                <ul style="margin:0 0 10px;padding-left:18px;font-size:0.88rem">
                  ${(x.answerOutline || []).map(a => `<li style="margin:5px 0">${S().esc(a)}</li>`).join('')}
                </ul>
                <div style="font-size:0.78rem;color:var(--muted)">근거: ${S().esc(x.basis || '')} ${x.sourceUrl ? `· <a href="${S().esc(x.sourceUrl)}" target="_blank" rel="noopener">출처 ↗</a>` : ''}</div>
              </div>
            </details>
          `).join('')}
        </div>
      `;
      root.querySelector('#iv-q').addEventListener('input', e => { q = e.target.value; draw(); });
      root.querySelector('#iv-f').addEventListener('change', e => { field = e.target.value; draw(); });
      root.querySelectorAll('[data-iv]').forEach(b => b.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        done[b.dataset.iv] = !done[b.dataset.iv];
        S().saveJSON(S().KEYS.INTERVIEW, done);
        S().bumpDaily(1);
        draw();
      }));
    }
    draw();
  }

  // ---- Chapter 07: 5 Interactive Civil Engineering Simulators ----
  function renderCh07() {
    const sim = window.CivilSimulators;
    sim.mountCPM(document.getElementById('sim-1'), false);
    sim.mountEarthPressure(document.getElementById('sim-2'));
    sim.mountExcavation(document.getElementById('sim-3'));
    sim.mountConcrete(document.getElementById('sim-4'));
    sim.mountCompaction(document.getElementById('sim-5'));
    S().buildToc();
  }

  // ---- Chapter 08: Formulas (67), Mnemonics (50), Glossary (290) ----
  function renderCh08() {
    const root = document.getElementById('ch-app');
    const ref = D().reference || {};
    const formulas = ref.FORMULAS_DB || [];
    const mnem = ref.MNEMONICS_DB || [];
    const gloss = ref.GLOSSARY_DB || [];
    let tab = S().getQueryParam('tab') || 'formulas';
    let q = S().getQueryParam('q');

    function draw() {
      const ql = q.trim().toLowerCase();
      let html = '';
      if (tab === 'formulas') {
        const list = formulas.filter(f => !ql || `${f.name} ${f.category} ${f.formula}`.toLowerCase().includes(ql));
        html = `<div class="sb-grid-2">${list.map(f => `
          <div class="sb-card">
            <span class="sb-badge accent">${S().esc(f.category)}</span>
            <h3 class="sb-h3" style="margin:6px 0">${S().esc(f.name)}</h3>
            <div class="sb-formula-box">${S().renderMathText(f.formula)}</div>
            <div style="font-size:0.82rem;color:var(--muted)">${(f.notes || []).map(n => `• ${S().renderMathText(n)}`).join('<br>')}</div>
          </div>
        `).join('')}</div>`;
      } else if (tab === 'mnemonics') {
        const list = mnem.filter(m => !ql || `${m.target} ${m.mnemonic} ${m.category} ${(m.items||[]).join(' ')}`.toLowerCase().includes(ql));
        html = `<div class="sb-grid-2">${list.map(m => `
          <div class="sb-card">
            <span class="sb-badge blue">${S().esc(m.category)}</span>
            <h3 class="sb-h3" style="margin:6px 0">${S().esc(m.target)}</h3>
            <div style="font-size:1.05rem;font-weight:800;color:var(--accent);margin:6px 0">${S().esc(m.mnemonic)}</div>
            <div style="font-size:0.83rem;color:var(--text-2)">${(m.items || []).join(' · ')}</div>
          </div>
        `).join('')}</div>`;
      } else {
        const list = gloss.filter(g => !ql || `${g.term} ${g.en||''} ${g.category} ${g.definition}`.toLowerCase().includes(ql));
        html = `<div style="display:grid;gap:10px">${list.slice(0, 120).map(g => `
          <div class="sb-card" style="padding:14px 16px">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
              <strong>${S().esc(g.term)}</strong>
              ${g.en ? `<span class="mono" style="font-size:0.78rem;color:var(--muted)">${S().esc(g.en)}</span>` : ''}
              <span class="sb-badge" style="margin-left:auto">${S().esc(g.category)}</span>
            </div>
            <p style="font-size:0.86rem;margin:0">${S().renderMathText(g.definition)}</p>
          </div>
        `).join('')}</div>`;
      }
      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${tab==='formulas'?'active':''}" data-t="formulas">핵심 공식 (${formulas.length})</button>
          <button class="sb-tab ${tab==='mnemonics'?'active':''}" data-t="mnemonics">두문자 암기법 (${mnem.length})</button>
          <button class="sb-tab ${tab==='glossary'?'active':''}" data-t="glossary">용어사전 (${gloss.length})</button>
        </div>
        <div class="sb-toolbar"><input id="c8-q" class="sb-input" value="${S().esc(q)}" placeholder="공식·암기법·용어 검색..." /></div>
        ${html}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      root.querySelector('#c8-q').addEventListener('input', e => { q = e.target.value; draw(); });
    }
    draw();
  }

  // ---- Chapter 09: KCS/KDS (1,339), Laws (26/437), Cycles (45) ----
  function renderCh09() {
    const root = document.getElementById('ch-app');
    const lk = D().lawsKcs || {};
    const kcs = lk.KCS_DB || [];
    const laws = lk.LAWS_DB || [];
    const cycles = lk.LAW_CYCLES || [];
    let tab = 'cycles', q = S().getQueryParam('q');

    function draw() {
      const ql = q.trim().toLowerCase();
      let html = '';
      if (tab === 'cycles') {
        const list = cycles.filter(c => !ql || `${c.category} ${c.subject} ${c.item} ${c.threshold} ${c.basis}`.toLowerCase().includes(ql));
        html = `<div class="sb-table-wrap"><table class="sb-table">
          <tr><th>분야</th><th>대상</th><th>기준·주기·수치</th><th>근거</th></tr>
          ${list.map(c => `
            <tr>
              <td class="nowrap"><span class="sb-badge accent">${S().esc(c.category)}</span></td>
              <td style="min-width:140px"><strong>${S().esc(c.subject)}</strong><div style="font-size:0.78rem;color:var(--muted)">${S().esc(c.item)}</div></td>
              <td style="font-size:0.84rem;min-width:200px">${S().esc(c.threshold)}</td>
              <td style="font-size:0.78rem;color:var(--muted);min-width:120px">${S().esc(c.basis)}</td>
            </tr>
          `).join('')}
        </table></div>`;
      } else if (tab === 'kcs') {
        const list = kcs.filter(r => !ql || `${r[1]} ${r[2]} ${r[3]}`.toLowerCase().includes(ql)).slice(0, 100);
        html = `<div class="sb-table-wrap"><table class="sb-table">
          <tr><th>코드</th><th>명칭</th><th>분야</th><th>개정일</th><th>원문</th></tr>
          ${list.map(r => `
            <tr>
              <td class="mono nowrap"><strong>${S().esc(r[1])}</strong></td>
              <td style="min-width:200px">${S().esc(r[2])}</td>
              <td class="nowrap">${S().esc(r[3])}</td>
              <td class="mono nowrap">${S().esc(r[4])}</td>
              <td class="nowrap"><a href="${S().esc(r[5])}" target="_blank" rel="noopener">열람 ↗</a></td>
            </tr>
          `).join('')}
        </table></div>`;
      } else {
        const list = laws.filter(r => !ql || `${r[0]} ${r[1]} ${r[2]} ${r[3]}`.toLowerCase().includes(ql)).slice(0, 120);
        html = `<div style="display:grid;gap:8px">${list.map(r => `
          <div class="sb-card" style="padding:12px 16px">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px"><span class="sb-badge blue">${S().esc(r[0])}</span><strong class="mono">${S().esc(r[1])}</strong><span>${S().esc(r[2])}</span></div>
            <div style="font-size:0.85rem;color:var(--text-2)">${S().esc(r[3])}</div>
          </div>
        `).join('')}</div>`;
      }
      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${tab==='cycles'?'active':''}" data-t="cycles">안전·품질 점검주기표 (${cycles.length.toLocaleString()})</button>
          <button class="sb-tab ${tab==='kcs'?'active':''}" data-t="kcs">KCS·KDS 기준 (${kcs.length.toLocaleString()})</button>
          <button class="sb-tab ${tab==='laws'?'active':''}" data-t="laws">법령 핵심 조문 (${laws.length.toLocaleString()})</button>
        </div>
        <div class="sb-toolbar"><input id="c9-q" class="sb-input" value="${S().esc(q)}" placeholder="코드·법령·기준 수치 검색 (예: 185, KCS 10 50 10, 비계, 안전관리계획)..." /></div>
        ${html}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      root.querySelector('#c9-q').addEventListener('input', e => { q = e.target.value; draw(); });
    }
    draw();
  }

  // ---- Chapter 10: Revisions (27) & 2026 Trends (15) ----
  function renderCh10() {
    const root = document.getElementById('ch-app');
    const tt = D().trendsTech || {};
    const revs = tt.REVISION_FEED || [];
    const trends = tt.TRENDS_2026 || [];
    let tab = 'revs', q = S().getQueryParam('q');

    function draw() {
      const ql = q.trim().toLowerCase();
      let html = '';
      if (tab === 'revs') {
        const list = revs.filter(r => !ql || `${r.code} ${r.title} ${r.summary} ${r.examPoint}`.toLowerCase().includes(ql));
        html = `<div style="display:grid;gap:12px">${list.map(r => `
          <article class="sb-card">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px">
              <span class="sb-badge accent mono">${S().esc(r.code)}</span>
              <span class="sb-badge mono">${S().esc(r.effectiveDate)}</span>
              ${r.sourceUrl ? `<a href="${S().esc(r.sourceUrl)}" target="_blank" rel="noopener" style="margin-left:auto;font-size:0.8rem">원문 ↗</a>` : ''}
            </div>
            <h3 class="sb-h3" style="margin:4px 0 8px">${S().esc(r.title)}</h3>
            <p style="font-size:0.88rem;margin:0 0 8px">${S().esc(r.summary)}</p>
            ${r.examPoint ? `<div class="sb-callout" style="font-size:0.84rem"><strong>답안 활용 포인트:</strong> ${S().esc(r.examPoint)}</div>` : ''}
          </article>
        `).join('')}</div>`;
      } else {
        const list = trends.filter(t => !ql || `${t.title} ${t.body}`.toLowerCase().includes(ql));
        html = `<div style="display:grid;gap:14px">${list.map(t => `
          <article class="sb-card">
            <h3 class="sb-h3" style="margin-top:0;color:var(--accent)">${S().esc(t.title)}</h3>
            <div style="font-size:0.88rem">${S().mdToHtml(t.body)}</div>
          </article>
        `).join('')}</div>`;
      }
      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${tab==='revs'?'active':''}" data-t="revs">최근 개정 피드 (${revs.length})</button>
          <button class="sb-tab ${tab==='trends'?'active':''}" data-t="trends">2026 트렌드·정책·품질표 (${trends.length})</button>
        </div>
        <div class="sb-toolbar"><input id="c10-q" class="sb-input" value="${S().esc(q)}" placeholder="개정 고시·정책·기준 검색..." /></div>
        ${html}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      root.querySelector('#c10-q').addEventListener('input', e => { q = e.target.value; draw(); });
    }
    draw();
  }

  // ---- Chapter 11: NET (776) & CSI Accident Cases ----
  function renderCh11() {
    const root = document.getElementById('ch-app');
    const tt = D().trendsTech || {};
    const net = tt.NET_CIVIL_TECH || [];
    const csi = tt.CSI_SUMMARY || [];
    const cats = [...new Set(net.map(x => x[3]))];
    let tab = 'net', q = S().getQueryParam('q'), cat = '', limit = 40;

    function draw() {
      const ql = q.trim().toLowerCase();
      let html = '';
      if (tab === 'net') {
        const list = net.filter(x => (!cat || x[3] === cat) && (!ql || `${x[0]} ${x[3]} ${x[5]} ${x[6]} ${x[7]}`.toLowerCase().includes(ql)));
        html = `
          <div style="font-size:0.84rem;color:var(--muted);margin-bottom:10px">총 ${list.length.toLocaleString()}건 (2026 KAIA 최신 공고 상단 배치)</div>
          <div style="display:grid;gap:10px">
            ${list.slice(0, limit).map(x => `
              <div class="sb-card" style="padding:14px 16px">
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                  <span class="sb-badge accent mono">제${x[0]}호</span>
                  <span class="sb-badge blue">${S().esc(x[3])}</span>
                  <span class="sb-badge mono">${S().esc(x[2])}</span>
                </div>
                <div style="font-weight:700;font-size:0.94rem;margin-bottom:6px">${S().esc(x[5])}</div>
                <div style="font-size:0.84rem;color:var(--text-2)">${S().esc(String(x[7] || '').slice(0, 260))}</div>
              </div>
            `).join('')}
          </div>
          ${list.length > limit ? `<div style="text-align:center;margin-top:16px"><button id="net-more" class="sb-btn">더 보기 (${limit.toLocaleString()} / ${list.length.toLocaleString()})</button></div>` : ''}
        `;
      } else {
        html = `<div style="display:grid;gap:14px">${csi.map(c => `<div class="sb-card"><h3 class="sb-h3" style="margin-top:0">${S().esc(c.title)}</h3><div style="font-size:0.88rem">${S().mdToHtml(c.body)}</div></div>`).join('')}</div>`;
      }
      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${tab==='net'?'active':''}" data-t="net">건설신기술 NET (${net.length.toLocaleString()})</button>
          <button class="sb-tab ${tab==='csi'?'active':''}" data-t="csi">CSI 건설사고 사례 (${csi.length})</button>
        </div>
        ${tab === 'net' ? `
          <div class="sb-toolbar">
            <input id="c11-q" class="sb-input" value="${S().esc(q)}" placeholder="신기술명·공법·키워드 검색..." />
            <select id="c11-cat" class="sb-select"><option value="">전체 분야</option>${cats.map(c => `<option value="${S().esc(c)}" ${cat===c?'selected':''}>${S().esc(c)}</option>`).join('')}</select>
          </div>
        ` : ''}
        ${html}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      const qi = root.querySelector('#c11-q'); if (qi) qi.addEventListener('input', e => { q = e.target.value; limit = 40; draw(); });
      const ci = root.querySelector('#c11-cat'); if (ci) ci.addEventListener('change', e => { cat = e.target.value; limit = 40; draw(); });
      const mb = root.querySelector('#net-more'); if (mb) mb.addEventListener('click', () => { limit += 40; draw(); });
    }
    draw();
  }

  // ---- Chapter 12: Handwritten (41), Web Subnotes (188) & Local Screenshot Archive ----
  function renderCh12() {
    const root = document.getElementById('ch-app');
    const ar = D().archive || {};
    const hw = ar.HANDWRITTEN_SAMPLES || [];
    const sub = ar.SUBNOTES_INDEX || [];
    const Shots = window.CivilShots;
    const passer = D().passer || { VOLUMES: [], TERMS: [], TOP25: [], TYPES: {} };
    const passerVolMap = {};
    (passer.VOLUMES || []).forEach(v => { passerVolMap[v.id] = v; });
    const initTabParam = S().getQueryParam('tab');
    let tab = (initTabParam === 'passer' || initTabParam === 'hw' || initTabParam === 'sub' || initTabParam === 'vault') ? initTabParam : 'passer';
    let q = S().getQueryParam('q'), cat = '', onlyWithShots = false, onlyWithPdf = false, onlyWithAns = false, expandAllAns = false, subLimit = 80;
    let pVol = '', pLimit = 80, pSubTab = 'volumes';
    let top25Done = S().loadJSON('civil_pe_passer_top25_v1', {});
    let pasteTargetKey = '';
    let allShots = [];
    let customCards = [];

    function shotsByKey() {
      const map = {};
      allShots.forEach(s => {
        if (!map[s.itemKey]) map[s.itemKey] = [];
        map[s.itemKey].push(s);
      });
      return map;
    }

    async function reloadShots() {
      if (!Shots) return;
      try {
        [allShots, customCards] = await Promise.all([Shots.getAllShots(), Shots.getCustomCards()]);
      } catch (_) {}
      draw();
    }

    function copyText(txt, label) {
      if (!txt) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => S().toast(`${label} 복사됨: ${txt}`));
      } else {
        S().toast(`${label}: ${txt}`);
      }
    }

    function shotBlockHtml(itemKey, byKey, extraCopyText, extraCopyLabel, isCustom, customId) {
      const list = byKey[itemKey] || [];
      const isPasteActive = pasteTargetKey === itemKey;
      const thumbs = list.length ? `
        <div class="sb-shot-strip">
          ${list.map((sh, i) => `
            <div class="sb-shot-thumb" data-open-key="${S().esc(itemKey)}" data-open-idx="${i}" title="클릭하여 크게 보기">
              <img src="${sh.dataUrl}" alt="${S().esc(sh.name)}" loading="lazy" />
              <button type="button" class="sb-shot-del" data-del-shot="${S().esc(sh.id)}" aria-label="스샷 삭제">✕</button>
            </div>
          `).join('')}
        </div>
      ` : '';
      return `
        ${thumbs}
        <div class="sb-shot-actions">
          <label class="sb-shot-btn" title="갤러리·파일에서 스샷 여러 장 첨부">
            + 스샷 첨부${list.length ? ` (${list.length})` : ''}
            <input type="file" accept="image/*" multiple data-upload-key="${S().esc(itemKey)}" style="display:none" />
          </label>
          <button type="button" class="sb-shot-btn ${isPasteActive ? 'active' : ''}" data-paste-key="${S().esc(itemKey)}" title="버튼을 누른 뒤 Ctrl+V로 캡처 이미지를 바로 붙입니다">
            ${isPasteActive ? 'Ctrl+V 대기 중' : 'Ctrl+V 붙이기'}
          </button>
          ${extraCopyText ? `<button type="button" class="sb-shot-btn" data-copy-val="${S().esc(extraCopyText)}" data-copy-lbl="${S().esc(extraCopyLabel)}">${S().esc(extraCopyLabel)} 복사</button>` : ''}
          ${isCustom ? `<button type="button" class="sb-shot-btn" data-del-custom="${S().esc(customId)}" style="margin-left:auto;color:var(--red-text)">카드 삭제</button>` : ''}
        </div>
      `;
    }

    function draw() {
      const ql = q.trim().toLowerCase();
      const byKey = shotsByKey();
      const totalSavedCount = allShots.length;
      let html = '';

      const hasRaw = (x) => !!(x.pdfUrl || (x.imageUrls && x.imageUrls.length));
      const hwAnsMap = D().hwAnswers || {};
      const hasAns = (x) => !!(hwAnsMap[x.id] && (hwAnsMap[x.id].answer || (hwAnsMap[x.id].digest && hwAnsMap[x.id].digest.length)));
      const pdfCount = hw.filter(hasRaw).length;
      const ansCount = hw.filter(hasAns).length;
      if (tab === 'passer') {
        const coreVols = (passer.VOLUMES || []).filter(v => v.group === '핵심 패키지');
        const termVols = (passer.VOLUMES || []).filter(v => v.group === '용어 1~9권');
        const filteredTerms = (passer.TERMS || []).filter(pt => {
          if (pVol && pt.v !== pVol) return false;
          if (ql && !`${pt.t} ${pt.v} ${pt.c} p.${pt.p}`.toLowerCase().includes(ql)) return false;
          return true;
        });
        const filteredTop25 = (passer.TOP25 || []).filter(item => !ql || `${item.n} ${item.field} ${item.q} ${item.kw}`.toLowerCase().includes(ql));
        const doneCnt = Object.values(top25Done).filter(Boolean).length;
        const essayPdf = passerVolMap['p-essay'] ? passerVolMap['p-essay'].url : '#';

        html = `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
            <button type="button" class="sb-btn ${pSubTab==='volumes'?'sb-btn-primary':''}" data-psub="volumes">원본 자료 16종</button>
            <button type="button" class="sb-btn ${pSubTab==='terms'?'sb-btn-primary':''}" data-psub="terms">용어 1~9권 색인 (${(passer.TERMS||[]).length})</button>
            <button type="button" class="sb-btn ${pSubTab==='top25'?'sb-btn-primary':''}" data-psub="top25">중요 25문제 체크 (${doneCnt}/25)</button>
          </div>
        `;

        if (pSubTab === 'volumes' && !ql) {
          html += `
            <h2 class="sb-h2" style="margin-top:6px">핵심 패키지 (7종)</h2>
            <div class="sb-grid-2" style="margin-bottom:20px">
              ${coreVols.map(v => `
                <div class="sb-card">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                    <span class="sb-badge accent">${S().esc(v.code)}</span>
                    <span class="sb-badge">${S().esc(v.size)}</span>
                  </div>
                  <h3 class="sb-h3" style="margin:4px 0"><a href="${S().esc(v.url)}" target="_blank" rel="noopener">${S().esc(v.title)} ↗</a></h3>
                  <p style="font-size:0.84rem;color:var(--muted);margin:0 0 10px">${S().esc(v.desc)}</p>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <a href="${S().esc(v.url)}" target="_blank" rel="noopener" class="sb-btn sb-btn-primary" style="min-height:32px;padding:4px 12px;font-size:0.8rem">드라이브 바로보기 ↗</a>
                    ${v.id === 'p-types' ? `<a href="05-answer-strategy.html#sec-passer-types" class="sb-btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem">05장 공식표 보기 →</a>` : ''}
                    ${v.id === 'p-top25' ? `<button type="button" class="sb-btn" data-psub="top25" style="min-height:32px;padding:4px 10px;font-size:0.78rem">25문제 체크리스트 →</button>` : ''}
                    ${v.id === 'p-mokcha' ? `<button type="button" class="sb-btn" data-psub="terms" style="min-height:32px;padding:4px 10px;font-size:0.78rem">911용어 색인 검색 →</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>

            <h2 class="sb-h2">합격자 용어 서브노트 1~9권 (제1~16장 · 총 953p)</h2>
            <div class="sb-grid-2">
              ${termVols.map(v => {
                const cnt = (passer.TERMS || []).filter(t => t.vid === v.id).length;
                return `
                  <div class="sb-card">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                      <span class="sb-badge blue">${S().esc(v.code)}</span>
                      <span class="sb-badge">${S().esc(v.size)}</span>
                      <span class="sb-badge green">색인 ${cnt}건</span>
                    </div>
                    <h3 class="sb-h3" style="margin:4px 0"><a href="${S().esc(v.url)}" target="_blank" rel="noopener">${S().esc(v.title)} ↗</a></h3>
                    <p style="font-size:0.84rem;color:var(--muted);margin:0 0 10px">${S().esc(v.desc)}</p>
                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                      <a href="${S().esc(v.url)}" target="_blank" rel="noopener" class="sb-btn sb-btn-primary" style="min-height:32px;padding:4px 12px;font-size:0.8rem">PDF 열기 ↗</a>
                      <button type="button" class="sb-btn" data-jump-vol="${S().esc(v.code)}" style="min-height:32px;padding:4px 10px;font-size:0.78rem">수록 용어 ${cnt}건 보기 →</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `;
        } else if (pSubTab === 'top25') {
          html += `
            <div class="sb-callout" style="margin-bottom:14px">
              <strong>21세기 토목시공기술사 중요 25문제</strong> — 학습 완료 체크 시 이 기기에 자동 저장됩니다.
              <a href="${S().esc(essayPdf)}" target="_blank" rel="noopener" style="margin-left:8px;font-weight:700">01.서술(서브노트).pdf 열기 ↗</a>
            </div>
            <div style="display:grid;gap:10px">
              ${filteredTop25.map(it => {
                const checked = !!top25Done[it.n];
                return `
                  <div class="sb-card" style="padding:14px 16px;${checked ? 'border-color:var(--green-border, #2e7d32);opacity:0.92' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
                      <div style="flex:1;min-width:220px">
                        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                          <span class="sb-badge accent mono">#${String(it.n).padStart(2, '0')}</span>
                          <span class="sb-badge blue">${S().esc(it.field)}</span>
                          ${checked ? '<span class="sb-badge green">완료</span>' : ''}
                        </div>
                        <div style="font-weight:700;font-size:0.93rem;line-height:1.5">${S().esc(it.q)}</div>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                        <a href="02-exam-bank.html?q=${encodeURIComponent(it.kw.split(' ')[0])}" class="sb-btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem">관련 기출 →</a>
                        <button type="button" class="sb-btn ${checked?'sb-btn-primary':''}" data-top25="${it.n}" style="min-height:32px;padding:4px 10px;font-size:0.78rem">${checked?'완료됨':'완료 체크'}</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `;
        } else {
          const volOptions = ['용어 1권','용어 2권','용어 3권','용어 4권','용어 5권','용어 6권','용어 7권','용어 8권','용어 9권'];
          html += `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
              <select id="p-vol-sel" class="sb-select">
                <option value="">전체 권수 (${(passer.TERMS||[]).length}건)</option>
                ${volOptions.map(vn => `<option value="${vn}" ${pVol===vn?'selected':''}>${vn}</option>`).join('')}
              </select>
              <span style="font-size:0.84rem;color:var(--muted)">검색 결과 <strong>${filteredTerms.length}</strong>건 · 클릭 시 해당 권수 PDF로 이동합니다</span>
            </div>
            <div class="sb-grid-2">
              ${filteredTerms.slice(0, pLimit).map(pt => {
                const vol = passerVolMap[pt.vid] || {};
                return `
                  <div class="sb-card" style="padding:12px 14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px">
                      <div style="display:flex;gap:5px;flex-wrap:wrap">
                        <span class="sb-badge blue">${S().esc(pt.v)}</span>
                        <span class="sb-badge">${S().esc(pt.c)}</span>
                        <span class="sb-badge accent mono">p.${pt.p}</span>
                      </div>
                      <a href="${S().esc(vol.url || '#')}" target="_blank" rel="noopener" class="sb-btn" style="min-height:28px;padding:2px 9px;font-size:0.75rem">PDF ↗</a>
                    </div>
                    <div style="font-weight:700;font-size:0.91rem">${S().esc(pt.t)}</div>
                  </div>
                `;
              }).join('') || '<div class="sb-callout">조건에 맞는 합격자 용어가 없습니다.</div>'}
            </div>
            ${filteredTerms.length > pLimit ? `<div style="text-align:center;margin-top:16px"><button id="p-more" class="sb-btn">더 보기 (${pLimit} / ${filteredTerms.length})</button></div>` : ''}
          `;
        }
      } else if (tab === 'hw') {
        const list = hw.map((x, idx) => ({ x, key: 'hw:' + (x.id || idx) })).filter(({ x, key }) => {
          if (cat && x.category !== cat) return false;
          if (onlyWithPdf && !hasRaw(x)) return false;
          if (onlyWithAns && !hasAns(x)) return false;
          if (onlyWithShots && !(byKey[key] && byKey[key].length)) return false;
          if (ql) {
            const ha = hwAnsMap[x.id];
            const ansText = ha ? `${ha.problem||''} ${ha.answer||''} ${(ha.digest||[]).map(d => d.label + ' ' + d.text).join(' ')}` : '';
            if (!`${x.title} ${x.author} ${x.platform} ${x.summary} ${x.subcat||''} ${x.qk||''} ${ansText}`.toLowerCase().includes(ql)) return false;
          }
          return true;
        });
        html = `<div class="sb-grid-2">${list.map(({ x, key }) => {
          const handleMatch = String(x.author || '').match(/@[A-Za-z0-9_.-]+/);
          const copyVal = handleMatch ? handleMatch[0] : (x.url || '');
          const copyLbl = handleMatch ? '계정' : '링크';
          const imgs = Array.isArray(x.imageUrls) ? x.imageUrls : [];
          const primaryHref = x.pdfUrl || (imgs[0] ? imgs[0].url : x.url);
          const hwAns = (D().hwAnswers || {})[x.id] || null;
          return `
            <div class="sb-card" data-drop-key="${S().esc(key)}">
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                <span class="sb-badge ${x.category==='무료 공개'?'green':'amber'}">${S().esc(x.category)}</span>
                <span class="sb-badge">${S().esc(x.platform)}</span>
                ${x.pdfUrl ? `<span class="sb-badge blue">PDF 확보${x.pdfPages ? ` · ${x.pdfPages}p` : ''}</span>` : ''}
                ${imgs.length ? `<span class="sb-badge blue">원본 JPG ${imgs.length}장</span>` : ''}
                ${x.isPracticeSheet ? `<span class="sb-badge accent">출력용 연습지</span>` : ''}
                ${x.qk ? `<span class="sb-badge blue mono">${S().esc(x.qk)}</span>` : ''}
                ${x.subcat ? `<span class="sb-badge">${S().esc(x.subcat)}</span>` : ''}
                ${hwAns && hwAns.digest && hwAns.digest.length ? `<span class="sb-badge accent">핵심 정리본</span>` : (hwAns && hwAns.answer ? `<span class="sb-badge green">텍스트 전사</span>` : '')}
                ${(byKey[key] && byKey[key].length) ? `<span class="sb-badge accent">스샷 ${byKey[key].length}장</span>` : ''}
              </div>
              <h3 class="sb-h3" style="margin:4px 0"><a href="${S().esc(primaryHref)}" target="_blank" rel="noopener">${S().esc(x.title)} ↗</a></h3>
              <div style="font-size:0.78rem;color:var(--muted);margin-bottom:6px">${S().esc(x.author)} · 확인일 ${S().esc(x.checkedAt || '')}</div>
              <p style="font-size:0.85rem;margin:0">${S().esc(x.summary)}</p>
              ${renderHwAnswerHtml(hwAns, { id: x.id, open: expandAllAns })}
              ${x.pdfUrl ? `
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
                  <a href="${S().esc(x.pdfUrl)}" target="_blank" rel="noopener" class="sb-btn sb-btn-primary" style="min-height:32px;padding:4px 12px;font-size:0.8rem">PDF 바로보기 ↗</a>
                  <a href="${S().esc(x.url)}" target="_blank" rel="noopener" class="sb-btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem">원본 링크 ↗</a>
                </div>
              ` : imgs.length ? `
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
                  ${imgs.map((im, ii) => `<a href="${S().esc(im.url)}" target="_blank" rel="noopener" class="sb-btn ${ii===0?'sb-btn-primary':''}" style="min-height:32px;padding:4px 11px;font-size:0.8rem">${S().esc(im.label)} 보기 ↗</a>`).join('')}
                  <a href="${S().esc(x.url)}" target="_blank" rel="noopener" class="sb-btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem">원본 링크 ↗</a>
                </div>
              ` : ''}
              ${shotBlockHtml(key, byKey, copyVal, copyLbl, false, '')}
            </div>
          `;
        }).join('') || '<div class="sb-callout">조건에 맞는 수기답안이 없습니다.</div>'}</div>`;
      } else if (tab === 'sub') {
        const list = sub.map((x, idx) => ({ x, key: 'sub:' + (x.id || x.url || idx) })).filter(({ x, key }) => {
          if (onlyWithShots && !(byKey[key] && byKey[key].length)) return false;
          if (ql && !`${x.title} ${x.category} ${x.author} ${x.platform} ${(x.topics||[]).join(' ')}`.toLowerCase().includes(ql)) return false;
          return true;
        });
        html = `
          <div style="display:grid;gap:10px">
            ${list.slice(0, subLimit).map(({ x, key }) => `
              <div class="sb-card" style="padding:14px 16px" data-drop-key="${S().esc(key)}">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px">
                  <span class="sb-badge accent">${S().esc(x.category)}</span>
                  <span style="font-size:0.78rem;color:var(--muted)">${S().esc(x.platform)} · ${S().esc(x.author)}</span>
                  ${(byKey[key] && byKey[key].length) ? `<span class="sb-badge green">스샷 ${byKey[key].length}장</span>` : ''}
                </div>
                <div style="font-weight:700;font-size:0.93rem"><a href="${S().esc(x.url)}" target="_blank" rel="noopener">${S().esc(x.title)} ↗</a></div>
                ${shotBlockHtml(key, byKey, x.url || '', '링크', false, '')}
              </div>
            `).join('') || '<div class="sb-callout">조건에 맞는 웹 서브노트가 없습니다.</div>'}
          </div>
          ${list.length > subLimit ? `<div style="text-align:center;margin-top:16px"><button id="sub-more" class="sb-btn">더 보기 (${subLimit} / ${list.length})</button></div>` : ''}
        `;
      } else if (tab === 'vault') {
        // Show all custom cards + all built-in hw/sub items that have attached screenshots
        const items = [];
        customCards.forEach(c => {
          const key = 'custom:' + c.id;
          items.push({ key, title: c.title, badge: c.category, platform: c.platform, author: c.author, url: c.url, summary: c.summary, isCustom: true, customId: c.id });
        });
        hw.forEach((x, idx) => {
          const key = 'hw:' + (x.id || idx);
          if (byKey[key] && byKey[key].length) {
            items.push({ key, title: x.title, badge: '수기답안', platform: x.platform, author: x.author, url: x.url, summary: x.summary, isCustom: false, customId: '' });
          }
        });
        sub.forEach((x, idx) => {
          const key = 'sub:' + (x.id || x.url || idx);
          if (byKey[key] && byKey[key].length) {
            items.push({ key, title: x.title, badge: '웹 서브노트', platform: x.platform, author: x.author, url: x.url, summary: (x.topics || []).join(', '), isCustom: false, customId: '' });
          }
        });
        const filtered = items.filter(it => !ql || `${it.title} ${it.badge} ${it.platform} ${it.author} ${it.summary}`.toLowerCase().includes(ql));
        html = filtered.length ? `
          <div class="sb-grid-2">
            ${filtered.map(it => `
              <div class="sb-card" data-drop-key="${S().esc(it.key)}">
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                  <span class="sb-badge accent">${S().esc(it.badge)}</span>
                  <span class="sb-badge">${S().esc(it.platform)}</span>
                  <span class="sb-badge green">스샷 ${(byKey[it.key] || []).length}장</span>
                </div>
                <h3 class="sb-h3" style="margin:4px 0">${it.url ? `<a href="${S().esc(it.url)}" target="_blank" rel="noopener">${S().esc(it.title)} ↗</a>` : S().esc(it.title)}</h3>
                ${it.author ? `<div style="font-size:0.78rem;color:var(--muted);margin-bottom:4px">${S().esc(it.author)}</div>` : ''}
                ${it.summary ? `<p style="font-size:0.84rem;color:var(--text-2);margin:0">${S().esc(it.summary)}</p>` : ''}
                ${shotBlockHtml(it.key, byKey, it.url || it.author || '', it.url ? '링크' : '출처', it.isCustom, it.customId)}
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="sb-card" style="text-align:center;padding:30px 20px">
            <div style="font-weight:700;font-size:0.98rem;margin-bottom:6px">아직 보관된 스샷이 없습니다.</div>
            <p style="font-size:0.86rem;color:var(--muted);margin:0 0 14px">수기답안(${hw.length})·웹 서브노트(${sub.length}) 카드에서 <strong>+ 스샷 첨부</strong>나 <strong>Ctrl+V</strong>로 이미지를 붙이거나, 우측 상단 <strong>+ 새 스샷 자료</strong>로 직접 추가해 보세요.</p>
          </div>
        `;
      } else if (tab === 'add') {
        html = `
          <div class="sb-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
              <h3 class="sb-h3" style="margin:0">새 스샷 자료 추가 (내 기기 보관함)</h3>
              <button type="button" id="cs-cancel" class="sb-btn" style="min-height:34px;padding:4px 12px;font-size:0.8rem">목록으로</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <input id="cs-title" class="sb-input" placeholder="제목 (예: 제140회 흙막이 수기답안 인스타 캡처)" />
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input id="cs-cat" class="sb-input" placeholder="분류 (예: 토공·흙막이, 콘크리트, 기초)" />
                <input id="cs-plat" class="sb-input" placeholder="출처 (예: Instagram, Threads, 카페, 교재)" />
              </div>
              <input id="cs-url" class="sb-input" placeholder="원본 링크 또는 @계정명 (선택)" />
              <textarea id="cs-sum" class="sb-textarea" style="min-height:80px" placeholder="핵심 포인트 메모 (선택)"></textarea>
              <div>
                <label class="sb-btn" style="cursor:pointer">
                  스샷 이미지 선택 (여러 장 가능)
                  <input type="file" id="cs-files" accept="image/*" multiple style="display:none" />
                </label>
                <span id="cs-file-cnt" style="font-size:0.82rem;color:var(--muted);margin-left:8px">선택된 파일 없음</span>
              </div>
              <div><button type="button" id="cs-save" class="sb-btn sb-btn-primary">보관함에 저장</button></div>
            </div>
          </div>
        `;
      }

      root.innerHTML = `
        <div class="sb-tabs-row">
          <div class="sb-tabs" role="tablist">
            <button class="sb-tab ${tab==='passer'?'active':''}" data-t="passer">합격자 자료 (${(passer.VOLUMES||[]).length}종)</button>
            <button class="sb-tab ${tab==='hw'?'active':''}" data-t="hw">수기답안 샘플 (${hw.length})</button>
            <button class="sb-tab ${tab==='sub'?'active':''}" data-t="sub">웹 서브노트 (${sub.length})</button>
            <button class="sb-tab ${tab==='vault'?'active':''}" data-t="vault">내 스샷 보관함 (${totalSavedCount})</button>
          </div>
          <button type="button" id="c12-add-btn" class="sb-btn ${tab==='add'?'sb-btn-primary':''}">+ 새 스샷 자료</button>
        </div>
        ${tab !== 'add' ? `
          <div class="sb-toolbar">
            <input id="c12-q" class="sb-input" value="${S().esc(q)}" placeholder="주제·회차·플랫폼·작성자 검색..." />
            ${tab === 'hw' ? `<select id="c12-cat" class="sb-select"><option value="">전체 (${hw.length})</option><option value="무료 공개" ${cat==='무료 공개'?'selected':''}>무료 공개</option><option value="유료 수기 답안집" ${cat==='유료 수기 답안집'?'selected':''}>유료 수기 답안집</option></select>` : ''}
            ${tab === 'hw' ? `<button type="button" id="c12-only-ans" class="sb-btn ${onlyWithAns?'sb-btn-primary':''}">텍스트 정리본만 (${ansCount})</button>` : ''}
            ${tab === 'hw' ? `<button type="button" id="c12-expand-ans" class="sb-btn ${expandAllAns?'sb-btn-primary':''}">${expandAllAns?'텍스트 모두 접기':'텍스트 모두 펼치기'}</button>` : ''}
            ${tab === 'hw' ? `<button type="button" id="c12-only-pdf" class="sb-btn ${onlyWithPdf?'sb-btn-primary':''}">원본 확보분만 (${pdfCount})</button>` : ''}
            ${(tab === 'hw' || tab === 'sub') ? `<button type="button" id="c12-only-shots" class="sb-btn ${onlyWithShots?'sb-btn-primary':''}">스샷 첨부됨만</button>` : ''}
          </div>
        ` : ''}
        ${html}
      `;

      // Bind tabs & toolbar
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      root.querySelector('#c12-add-btn').addEventListener('click', () => { tab = (tab === 'add' ? 'vault' : 'add'); draw(); });
      const qi = root.querySelector('#c12-q'); if (qi) qi.addEventListener('input', e => { q = e.target.value; draw(); });
      const ci = root.querySelector('#c12-cat'); if (ci) ci.addEventListener('change', e => { cat = e.target.value; draw(); });
      const oaBtn = root.querySelector('#c12-only-ans'); if (oaBtn) oaBtn.addEventListener('click', () => { onlyWithAns = !onlyWithAns; draw(); });
      const eaBtn = root.querySelector('#c12-expand-ans'); if (eaBtn) eaBtn.addEventListener('click', () => { expandAllAns = !expandAllAns; draw(); });
      const opBtn = root.querySelector('#c12-only-pdf'); if (opBtn) opBtn.addEventListener('click', () => { onlyWithPdf = !onlyWithPdf; draw(); });
      const osBtn = root.querySelector('#c12-only-shots'); if (osBtn) osBtn.addEventListener('click', () => { onlyWithShots = !onlyWithShots; draw(); });
      const sm = root.querySelector('#sub-more'); if (sm) sm.addEventListener('click', () => { subLimit += 80; draw(); });
      root.querySelectorAll('[data-psub]').forEach(b => b.addEventListener('click', () => { pSubTab = b.dataset.psub; draw(); }));
      root.querySelectorAll('[data-jump-vol]').forEach(b => b.addEventListener('click', () => { pVol = b.dataset.jumpVol; pSubTab = 'terms'; pLimit = 80; draw(); }));
      const pvs = root.querySelector('#p-vol-sel'); if (pvs) pvs.addEventListener('change', e => { pVol = e.target.value; pLimit = 80; draw(); });
      const pm = root.querySelector('#p-more'); if (pm) pm.addEventListener('click', () => { pLimit += 80; draw(); });
      root.querySelectorAll('[data-top25]').forEach(b => b.addEventListener('click', () => {
        const num = b.dataset.top25;
        top25Done[num] = !top25Done[num];
        S().saveJSON('civil_pe_passer_top25_v1', top25Done);
        S().bumpDaily(1);
        draw();
      }));

      // Upload files per card
      root.querySelectorAll('[data-upload-key]').forEach(inp => {
        inp.addEventListener('change', async (e) => {
          if (!Shots || !e.target.files.length) return;
          const added = await Shots.addFiles(inp.dataset.uploadKey, e.target.files);
          if (added.length) {
            S().bumpDaily(1);
            S().toast(`스샷 ${added.length}장을 보관함에 저장했습니다.`);
            reloadShots();
          }
        });
      });

      // Drag & drop onto cards
      root.querySelectorAll('[data-drop-key]').forEach(card => {
        card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('sb-drop-over'); });
        card.addEventListener('dragleave', () => card.classList.remove('sb-drop-over'));
        card.addEventListener('drop', async (e) => {
          e.preventDefault();
          card.classList.remove('sb-drop-over');
          if (!Shots || !e.dataTransfer || !e.dataTransfer.files.length) return;
          const added = await Shots.addFiles(card.dataset.dropKey, e.dataTransfer.files);
          if (added.length) {
            S().bumpDaily(1);
            S().toast(`스샷 ${added.length}장을 저장했습니다.`);
            reloadShots();
          }
        });
      });

      // Paste target toggle
      root.querySelectorAll('[data-paste-key]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.pasteKey;
          pasteTargetKey = (pasteTargetKey === k) ? '' : k;
          if (pasteTargetKey) S().toast('지금 Ctrl+V를 누르면 캡처한 스샷이 이 카드에 바로 저장됩니다.');
          draw();
        });
      });

      // Copy handle / URL
      root.querySelectorAll('[data-copy-val]').forEach(btn => {
        btn.addEventListener('click', () => copyText(btn.dataset.copyVal, btn.dataset.copyLbl || '텍스트'));
      });

      // Open lightbox
      root.querySelectorAll('[data-open-key]').forEach(el => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-del-shot]')) return;
          const k = el.dataset.openKey;
          const i = parseInt(el.dataset.openIdx, 10) || 0;
          const list = [...(byKey[k] || [])];
          if (Shots && list.length) {
            Shots.openLightbox(list, i, () => reloadShots());
          }
        });
      });

      // Delete individual shot
      root.querySelectorAll('[data-del-shot]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (!Shots) return;
          await Shots.deleteShot(btn.dataset.delShot);
          S().toast('스샷을 삭제했습니다.');
          reloadShots();
        });
      });

      // Delete custom card
      root.querySelectorAll('[data-del-custom]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!Shots) return;
          await Shots.deleteCustomCard(btn.dataset.delCustom);
          S().toast('사용자 스샷 카드를 삭제했습니다.');
          reloadShots();
        });
      });

      // Add custom card form
      const csCancel = root.querySelector('#cs-cancel');
      if (csCancel) csCancel.addEventListener('click', () => { tab = 'vault'; draw(); });
      const csFiles = root.querySelector('#cs-files');
      if (csFiles) csFiles.addEventListener('change', () => {
        const cnt = csFiles.files ? csFiles.files.length : 0;
        const lbl = root.querySelector('#cs-file-cnt');
        if (lbl) lbl.textContent = cnt ? `${cnt}장 선택됨` : '선택된 파일 없음';
      });
      const csSave = root.querySelector('#cs-save');
      if (csSave) csSave.addEventListener('click', async () => {
        const title = root.querySelector('#cs-title').value.trim();
        if (!title) return S().toast('제목을 입력해 주세요.');
        const rec = await Shots.addCustomCard({
          title,
          category: root.querySelector('#cs-cat').value.trim() || '내 스샷 자료',
          platform: root.querySelector('#cs-plat').value.trim() || '직접 캡처',
          url: root.querySelector('#cs-url').value.trim(),
          summary: root.querySelector('#cs-sum').value.trim(),
        });
        const fInput = root.querySelector('#cs-files');
        if (fInput && fInput.files && fInput.files.length) {
          await Shots.addFiles('custom:' + rec.id, fInput.files);
        }
        S().bumpDaily(1);
        S().toast('새 스샷 자료를 보관함에 저장했습니다.');
        tab = 'vault';
        reloadShots();
      });
    }

    // Global Ctrl+V clipboard image paste listener for Chapter 12
    document.addEventListener('paste', async (e) => {
      if (!Shots || !pasteTargetKey) return;
      const items = (e.clipboardData && e.clipboardData.items) || [];
      const imgs = [];
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) imgs.push(f);
        }
      }
      if (!imgs.length) return;
      e.preventDefault();
      const added = await Shots.addFiles(pasteTargetKey, imgs);
      if (added.length) {
        S().bumpDaily(1);
        S().toast(`클립보드 스샷 ${added.length}장을 저장했습니다.`);
        pasteTargetKey = '';
        reloadShots();
      }
    });

    reloadShots();
  }

  // ---- Chapter 13: YouTube (195) & Naver Cafes (15) ----
  function renderCh13() {
    const root = document.getElementById('ch-app');
    const ar = D().archive || {};
    const yt = ar.YT_LECTURES || [];
    const cafes = ar.NAVER_CAFES || [];
    let tab = 'yt', q = S().getQueryParam('q'), limit = 24;

    function draw() {
      const ql = q.trim().toLowerCase();
      let html = '';
      if (tab === 'yt') {
        const list = yt.filter(v => !ql || `${v[2]} ${v[3]} ${v[6]}`.toLowerCase().includes(ql));
        html = `
          <div class="sb-grid-2">
            ${list.slice(0, limit).map(v => `
              <a class="sb-card-link" href="${S().esc(v[1])}" target="_blank" rel="noopener">
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="sb-badge accent">${S().esc(v[6])}</span><span class="sb-badge mono">${S().esc(v[4])}</span></div>
                <div style="font-weight:700;font-size:0.92rem;line-height:1.4;margin-bottom:6px">${S().esc(v[2])} ↗</div>
                <div style="font-size:0.78rem;color:var(--muted)">${S().esc(v[3])}</div>
              </a>
            `).join('')}
          </div>
          ${list.length > limit ? `<div style="text-align:center;margin-top:16px"><button id="yt-more" class="sb-btn">더 보기 (${limit} / ${list.length})</button></div>` : ''}
        `;
      } else {
        html = `<div class="sb-grid-2">${cafes.map(c => `
          <a class="sb-card-link" href="${S().esc(c[2])}" target="_blank" rel="noopener">
            <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px"><strong>${S().esc(c[1])} ↗</strong><span class="sb-badge mono">${Number(c[3]).toLocaleString()}명</span></div>
            <div style="font-size:0.83rem;color:var(--muted)">${S().esc(c[7] || c[6] || '')}</div>
          </a>
        `).join('')}</div>`;
      }
      root.innerHTML = `
        <div class="sb-tabs">
          <button class="sb-tab ${tab==='yt'?'active':''}" data-t="yt">유튜브 무료 강의 (${yt.length})</button>
          <button class="sb-tab ${tab==='cafe'?'active':''}" data-t="cafe">네이버 수험 카페 (${cafes.length})</button>
        </div>
        ${tab === 'yt' ? `<div class="sb-toolbar"><input id="c13-q" class="sb-input" value="${S().esc(q)}" placeholder="강의 제목·채널·분야 검색..." /></div>` : ''}
        ${html}
      `;
      root.querySelectorAll('.sb-tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
      const qi = root.querySelector('#c13-q'); if (qi) qi.addEventListener('input', e => { q = e.target.value; limit = 24; draw(); });
      const mb = root.querySelector('#yt-more'); if (mb) mb.addEventListener('click', () => { limit += 24; draw(); });
    }
    draw();
  }

  // ---- Chapter 14: Progress, Heatmap, Google Drive PIN Sync & Backup ----
  function renderCh14() {
    const root = document.getElementById('ch-app');
    const Shots = window.CivilShots;
    const Drive = window.CivilDriveSync;
    const cfg = Drive ? Drive.loadCfg() : {};
    const bankProg = S().loadJSON(S().KEYS.BANK, {});
    const srs = S().loadJSON(S().KEYS.SRS, {});
    const essays = S().loadJSON(S().KEYS.ESSAYS, []);
    const iv = S().loadJSON(S().KEYS.INTERVIEW, {});
    const daily = S().loadJSON(S().KEYS.DAILY, {});
    const doneBank = Object.values(bankProg).filter(x => x.status === 'done').length;
    const seenBank = Object.keys(bankProg).length;
    const ivDone = Object.values(iv).filter(Boolean).length;

    const fmtDate = (iso) => {
      if (!iso) return '기록 없음';
      try { return new Date(iso).toLocaleString('ko-KR'); } catch (_) { return iso; }
    };

    // 56-day heatmap
    const cells = [];
    for (let i = 55; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const v = daily[k] || 0;
      const bg = v === 0 ? 'var(--surface)' : (v < 5 ? 'var(--accent-soft)' : 'var(--accent)');
      cells.push(`<div title="${k}: ${v}건" style="width:16px;height:16px;border-radius:4px;background:${bg};border:1px solid var(--border-soft)"></div>`);
    }

    root.innerHTML = `
      <div class="sb-grid-4" style="margin-bottom:20px">
        <div class="sb-card"><div class="sb-kpi-label">제141회 필기까지</div><div class="sb-kpi-val" style="color:var(--accent);font-size:1.5rem">${S().dday('2027-01-30')}</div></div>
        <div class="sb-card"><div class="sb-kpi-label">기출 학습 / 완료</div><div class="sb-kpi-val" style="font-size:1.4rem">${seenBank.toLocaleString()} / ${doneBank.toLocaleString()}</div></div>
        <div class="sb-card"><div class="sb-kpi-label">SRS 암기</div><div class="sb-kpi-val" style="font-size:1.4rem">${Object.keys(srs).length.toLocaleString()}개</div></div>
        <div class="sb-card"><div class="sb-kpi-label">면접 체크 · 서술 연습</div><div class="sb-kpi-val" style="font-size:1.4rem">${ivDone} · ${essays.length}</div></div>
      </div>

      <div class="sb-card" style="margin-bottom:20px">
        <h3 class="sb-h3" style="margin-top:0">최근 8주 일일 학습 히트맵</h3>
        <div style="display:flex;flex-wrap:wrap;gap:5px">${cells.join('')}</div>
      </div>

      <section class="sb-card" id="sec-drive-sync" style="margin-bottom:20px;border-left:4px solid var(--accent)">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <h3 class="sb-h3" style="margin:0">구글 드라이브 PIN 동기화 (PC ↔ 모바일)</h3>
          <span id="ds-badge" class="sb-badge ${cfg.autoSync ? 'green' : 'accent'}">${cfg.autoSync ? '양방향 자동동기화 켜짐' : '수동 동기화'}</span>
        </div>
        <p style="font-size:0.86rem;color:var(--muted);margin:0 0 14px">
          사이트 PIN 잠금을 해제하면 <strong>별도 PIN 재입력 없이 양방향 자동 동기화</strong>됩니다. 집·회사·모바일 어디서 열어도 최신 기록을 자동으로 불러오고, 학습할 때마다 구글 드라이브(<code>civil_pe_cloud_backup.json</code>)에 자동 저장됩니다.
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:14px">
          <div style="flex:1;min-width:180px;max-width:260px">
            <label style="display:block;font-size:0.78rem;font-weight:700;color:var(--text-2);margin-bottom:4px">동기화 PIN 번호</label>
            <input id="ds-pin" type="password" inputmode="numeric" maxlength="16" class="sb-input" style="width:100%" value="${S().esc(cfg.pin || '')}" placeholder="세션 자동인증 (선택 입력)" autocomplete="off" />
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.84rem;cursor:pointer;min-height:38px">
            <input type="checkbox" id="ds-rem" ${cfg.rememberPin ? 'checked' : ''} /> 이 기기에 PIN 기억
          </label>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.84rem;cursor:pointer;min-height:38px">
            <input type="checkbox" id="ds-auto" ${cfg.autoSync ? 'checked' : ''} /> 양방향 자동 동기화 (열 때 자동 복원 + 학습 시 자동 백업)
          </label>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <button type="button" id="ds-ping" class="sb-btn">PIN 연결 확인</button>
          <button type="button" id="ds-save" class="sb-btn sb-btn-primary">드라이브에 백업</button>
          <button type="button" id="ds-load" class="sb-btn">드라이브에서 복원</button>
        </div>
        <div id="ds-status" class="sb-callout" style="font-size:0.82rem">
          마지막 드라이브 동기화: <strong>${S().esc(fmtDate(cfg.lastSyncAt))}</strong>
        </div>
      </section>

      <div class="sb-card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h3 class="sb-h3" style="margin:0">수기답안·서브노트 스샷 보관함 백업 · 복원</h3>
          <span id="bk-shots-stat" class="sb-badge accent mono">확인 중...</span>
        </div>
        <p style="font-size:0.86rem;color:var(--muted);margin-top:0">12장에 첨부한 스샷 이미지와 사용자 카드를 위 PIN으로 구글 드라이브에 백업·복원하거나 로컬 JSON 파일로 저장할 수 있습니다.</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button type="button" id="ds-shots-save" class="sb-btn sb-btn-primary">스샷 드라이브 백업</button>
          <button type="button" id="ds-shots-load" class="sb-btn">스샷 드라이브 복원</button>
          <button type="button" id="bk-shots-export" class="sb-btn">로컬 JSON 다운로드</button>
          <label class="sb-btn" style="cursor:pointer">로컬 JSON 복원<input type="file" id="bk-shots-import" accept=".json" style="display:none" /></label>
        </div>
      </div>

      <div class="sb-card">
        <h3 class="sb-h3" style="margin-top:0">오프라인 로컬 JSON 파일 백업 · 복원</h3>
        <p style="font-size:0.86rem;color:var(--muted);margin-top:0">드라이브 연결 없이도 학습 진도·노트·암기 기록을 파일로 내려받거나 복원할 수 있습니다.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px">
          <button type="button" id="bk-export" class="sb-btn">JSON 백업 파일 다운로드</button>
          <label class="sb-btn" style="cursor:pointer">JSON 복원 파일 선택<input type="file" id="bk-import" accept=".json" style="display:none" /></label>
        </div>
      </div>
    `;

    const pinInput = root.querySelector('#ds-pin');
    const remInput = root.querySelector('#ds-rem');
    const autoInput = root.querySelector('#ds-auto');
    const statusBox = root.querySelector('#ds-status');
    const dsBadge = root.querySelector('#ds-badge');

    function persistDriveInputs() {
      if (!Drive) return '';
      const pin = pinInput.value.trim();
      if (autoInput.checked && !remInput.checked) {
        remInput.checked = true;
      }
      Drive.saveCfg({ pin, rememberPin: remInput.checked, autoSync: autoInput.checked });
      return pin;
    }

    function setStatus(msg, isErr) {
      statusBox.innerHTML = msg;
      statusBox.style.borderColor = isErr ? 'var(--red)' : 'var(--border)';
      statusBox.style.color = isErr ? 'var(--red-text)' : 'var(--text)';
    }

    [pinInput, remInput, autoInput].forEach(el => el.addEventListener('change', persistDriveInputs));

    root.querySelector('#ds-ping').addEventListener('click', async () => {
      if (!Drive) return;
      const pin = persistDriveInputs();
      setStatus('구글 드라이브 연결 및 PIN 확인 중...', false);
      try {
        const res = await Drive.ping(pin);
        dsBadge.textContent = '연결 완료';
        dsBadge.className = 'sb-badge green';
        setStatus(`연결 성공 · 폴더: <strong>${S().esc(res.folderName || '토목시공기술사_웹_백데이터')}</strong> · 학습 백업: <strong>${S().esc(fmtDate(res.studyUpdatedAt))}</strong> · 스샷 백업: <strong>${S().esc(fmtDate(res.shotsUpdatedAt))}</strong>`, false);
        S().toast('구글 드라이브 PIN 인증에 성공했습니다.');
      } catch (err) {
        dsBadge.textContent = '인증 실패';
        dsBadge.className = 'sb-badge red';
        setStatus(S().esc(err.message), true);
      }
    });

    root.querySelector('#ds-save').addEventListener('click', async () => {
      if (!Drive) return;
      const pin = persistDriveInputs();
      setStatus('구글 드라이브에 백업 중...', false);
      try {
        const res = await Drive.backupStudy(pin, false);
        dsBadge.textContent = '백업 완료';
        dsBadge.className = 'sb-badge green';
        setStatus(`구글 드라이브 백업 완료 (<strong>${S().esc(res.fileName)}</strong>, ${Number(res.bytes || 0).toLocaleString()}바이트) · 시각: <strong>${S().esc(fmtDate(res.updatedAt))}</strong>`, false);
      } catch (err) {
        setStatus(S().esc(err.message), true);
      }
    });

    root.querySelector('#ds-load').addEventListener('click', async () => {
      if (!Drive) return;
      const pin = persistDriveInputs();
      setStatus('구글 드라이브에서 복원 중...', false);
      try {
        const res = await Drive.restoreStudy(pin);
        setStatus(`복원 완료 (${res.count}개 항목 · 백업 시각: ${S().esc(fmtDate(res.updatedAt))}). 새로고침합니다...`, false);
        S().toast('구글 드라이브에서 학습 기록을 복원했습니다.');
        setTimeout(() => location.reload(), 700);
      } catch (err) {
        setStatus(S().esc(err.message), true);
      }
    });

    root.querySelector('#ds-shots-save').addEventListener('click', async () => {
      if (!Drive) return;
      const pin = persistDriveInputs();
      if (!pin) return setStatus('스샷 드라이브 백업을 위해 PIN 번호를 입력해 주세요.', true);
      setStatus('스샷 보관함을 구글 드라이브에 업로드 중...', false);
      try {
        const res = await Drive.backupShots(pin);
        setStatus(`스샷 ${res.shots}장 드라이브 백업 완료 · 시각: <strong>${S().esc(fmtDate(res.updatedAt))}</strong>`, false);
        S().toast(`스샷 ${res.shots}장을 구글 드라이브에 백업했습니다.`);
      } catch (err) {
        setStatus(S().esc(err.message), true);
      }
    });

    root.querySelector('#ds-shots-load').addEventListener('click', async () => {
      if (!Drive) return;
      const pin = persistDriveInputs();
      if (!pin) return setStatus('스샷 드라이브 복원을 위해 PIN 번호를 입력해 주세요.', true);
      setStatus('구글 드라이브에서 스샷 보관함 불러오는 중...', false);
      try {
        const res = await Drive.restoreShots(pin);
        setStatus(`스샷 ${res.shots}장, 사용자 카드 ${res.customCards}건 드라이브 복원 완료!`, false);
        S().toast(`스샷 ${res.shots}장을 복원했습니다.`);
        refreshShotStat();
      } catch (err) {
        setStatus(S().esc(err.message), true);
      }
    });

    root.querySelector('#bk-export').addEventListener('click', () => {
      const payload = { version: 'v4.6', exportedAt: new Date().toISOString(), data: {} };
      Object.values(S().KEYS).forEach(k => { const v = localStorage.getItem(k); if (v) payload.data[k] = v; });
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'civil_pe_backup_v4.6.json';
      a.click();
      S().toast('학습 기록 백업 파일을 다운로드했습니다.');
    });
    root.querySelector('#bk-import').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const obj = JSON.parse(rd.result);
          const src = obj.data || obj;
          Object.entries(src).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
          S().toast('백업을 복원했습니다. 새로고침합니다.');
          setTimeout(() => location.reload(), 600);
        } catch (_) { S().toast('올바른 JSON 백업 파일이 아닙니다.'); }
      };
      rd.readAsText(f);
    });

    async function refreshShotStat() {
      const badge = root.querySelector('#bk-shots-stat');
      if (!Shots || !badge) return;
      try {
        const list = await Shots.getAllShots();
        const bytes = list.reduce((acc, s) => acc + (s.size || 0), 0);
        const mb = (bytes / (1024 * 1024)).toFixed(2);
        badge.textContent = `${list.length.toLocaleString()}장 · ${mb} MB`;
      } catch (_) {
        badge.textContent = '0장';
      }
    }
    refreshShotStat();

    root.querySelector('#bk-shots-export').addEventListener('click', async () => {
      if (!Shots) return;
      const bundle = await Shots.exportAll();
      if (!bundle.shots.length && !bundle.customCards.length) {
        return S().toast('백업할 스샷이 아직 없습니다.');
      }
      const blob = new Blob([JSON.stringify(bundle)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'civil_pe_screenshots_v4.6.json';
      a.click();
      S().toast(`스샷 ${bundle.shots.length}장을 백업했습니다.`);
    });
    root.querySelector('#bk-shots-import').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f || !Shots) return;
      const rd = new FileReader();
      rd.onload = async () => {
        try {
          const obj = JSON.parse(rd.result);
          const res = await Shots.importAll(obj);
          S().toast(`스샷 ${res.shots}장, 사용자 카드 ${res.customCards}건을 복원했습니다.`);
          refreshShotStat();
        } catch (_) { S().toast('올바른 스샷 백업 파일이 아닙니다.'); }
      };
      rd.readAsText(f);
    });
  }
  window.CivilChapters = {
    '01': renderCh01, '02': renderCh02, '03': renderCh03, '04': renderCh04,
    '05': renderCh05, '06': renderCh06, '07': renderCh07, '08': renderCh08,
    '09': renderCh09, '10': renderCh10, '11': renderCh11, '12': renderCh12,
    '13': renderCh13, '14': renderCh14,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const ch = document.body.dataset.chapter;
    if (ch && window.CivilChapters[ch]) {
      window.CivilChapters[ch]();
    }
  });
})();
