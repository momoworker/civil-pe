/* ==========================================================================
   CivilBook v5.0 — Minimalist 4-Tab Study Studio Shell (book-shell.js)
   4 Primary Tabs (오늘 · 수기답안 · 용어·기초 · 참고 서랍),
   Overlay Search Modal (/), Context Sub-bar, Last-Visited Resume,
   100-min Exam Timer, Theme/Font Persistence, Math Renderer, localStorage API
   ========================================================================== */
(function () {
  'use strict';

  const CHAPTERS = [
    { part: '1군 메인 학습', id: '00', title: '오늘의 1회독 루틴', href: 'index.html' },
    { part: '1군 메인 학습', id: '12', title: '수기답안 · 합격자 교재양식 (1군 메인)', href: 'chapters/12-handwritten-notes.html?tab=passer' },
    { part: '1군 메인 학습', id: '04', title: '1교시 용어 암기 (SRS · 퀴즈)', href: 'chapters/04-practice.html' },

    { part: '참고 서랍 · 이론 & 기출', id: '01', title: '참고 서브노트 · SVG 도해', href: 'chapters/01-concepts.html' },
    { part: '참고 서랍 · 이론 & 기출', id: '08', title: '공식(67) · 암기법(50) · 용어사전(290)', href: 'chapters/08-formulas-glossary.html' },
    { part: '참고 서랍 · 이론 & 기출', id: '02', title: '기출문제 은행 (제63~140회 · 2,418)', href: 'chapters/02-exam-bank.html' },
    { part: '참고 서랍 · 이론 & 기출', id: '03', title: '출제기준 & 빈출 TOP 20', href: 'chapters/03-exam-standard.html' },

    { part: '참고 서랍 · 실전 & 면접', id: '05', title: '22줄 답안지 & 100분 전략', href: 'chapters/05-answer-strategy.html' },
    { part: '참고 서랍 · 실전 & 면접', id: '06', title: '구술 면접 대비 (45문항)', href: 'chapters/06-interview.html' },
    { part: '참고 서랍 · 실전 & 면접', id: '07', title: '공학 시뮬레이터 5종', href: 'chapters/07-simulators.html' },

    { part: '참고 서랍 · 기준 · 동향 · 관리', id: '09', title: 'KCS·KDS 기준 & 법령·주기표', href: 'chapters/09-standards-laws.html' },
    { part: '참고 서랍 · 기준 · 동향 · 관리', id: '10', title: '2026 최신 개정 & 트렌드', href: 'chapters/10-revisions-trends.html' },
    { part: '참고 서랍 · 기준 · 동향 · 관리', id: '11', title: '건설신기술 NET & 사고사례', href: 'chapters/11-newtech-cases.html' },
    { part: '참고 서랍 · 기준 · 동향 · 관리', id: '13', title: '유튜브 강의 & 수험 카페', href: 'chapters/13-lectures-cafes.html' },
    { part: '참고 서랍 · 기준 · 동향 · 관리', id: '14', title: '학습 히트맵 · 드라이브 백업', href: 'chapters/14-progress-backup.html' },
  ];

  const SVG = {
    menu: '<svg class="ui-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
    close: '<svg class="ui-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    search: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    sun: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    clock: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    ext: '<svg class="ui-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    lock: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    focus: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    home: '<svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    note: '<svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h6"/></svg>',
    cards: '<svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 20h10"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>',
    drawer: '<svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  };

  const KEYS = {
    THEME: 'civil_pe_theme_v1',
    FONT: 'civil_pe_font_size_v1',
    BANK: 'civil_pe_study_v2',
    SRS: 'civil_pe_srs_v1',
    ESSAYS: 'civil_pe_essays_v1',
    DAILY: 'civil_pe_daily_v1',
    INTERVIEW: 'civil_pe_interview_v1',
    NOTES: 'civil_pe_user_notes_v1',
    GIST: 'civil_pe_gist_cfg_v1',
    CH04: 'civil_pe_ch04_v1',
    PASSER_TOP25: 'civil_pe_passer_top25_v1',
    CH01_STUDY: 'civil_pe_ch01_study_v1',
    HW_READ: 'civil_pe_hw_read_v1',
    LAST_VISIT: 'civil_pe_last_visit_v1',
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderMathText(raw) {
    return esc(raw).replace(/\$([^$\n]+)\$/g, (_, expr) => {
      let f = expr
        .replace(/\\sigma/g, 'σ')
        .replace(/\\tau/g, 'τ')
        .replace(/\\phi/g, 'φ')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\gamma/g, 'γ')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\tan/g, 'tan')
        .replace(/\\sin/g, 'sin')
        .replace(/\\cos/g, 'cos')
        .replace(/\\ge/g, '≥')
        .replace(/\\le/g, '≤')
        .replace(/\\sim/g, '~')
        .replace(/\\times/g, '×')
        .replace(/\\cdot/g, '·')
        .replace(/\\pm/g, '±')
        .replace(/\\infty/g, '∞')
        .replace(/\\_\{([^}]+)\}/g, '<sub>$1</sub>')
        .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
        .replace(/_([A-Za-z0-9]+)/g, '<sub>$1</sub>')
        .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
        .replace(/\^([A-Za-z0-9-]+)/g, '<sup>$1</sup>');
      return `<span class="sb-math">${f}</span>`;
    });
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
    if (window.CivilDriveSync && String(key || '').startsWith('civil_pe_') && key !== window.CivilDriveSync.CFG_KEY && key !== window.CivilDriveSync.LOCAL_MOD_KEY && key !== KEYS.LAST_VISIT) {
      window.CivilDriveSync.scheduleAutoBackup();
    }
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getTodayCount() {
    const daily = loadJSON(KEYS.DAILY, {});
    return Number(daily[getTodayKey()] || 0);
  }

  function updateDailyPill() {
    const el = document.getElementById('sb-daily-count');
    if (el) el.textContent = `오늘 ${getTodayCount()}회`;
  }

  function bumpDaily(count) {
    const key = getTodayKey();
    const daily = loadJSON(KEYS.DAILY, {});
    daily[key] = (daily[key] || 0) + (count || 1);
    saveJSON(KEYS.DAILY, daily);
    updateDailyPill();
    if (window.CivilDriveSync) window.CivilDriveSync.scheduleAutoBackup();
  }

  function toast(msg) {
    let el = document.getElementById('sb-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sb-toast';
      el.className = 'sb-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function mdToHtml(md) {
    if (!md) return '';
    const lines = String(md).split('\n');
    let out = [], inList = false, inTable = false, tableRows = [];
    const flushList = () => { if (inList) { out.push('</ul>'); inList = false; } };
    const flushTable = () => {
      if (!inTable) return;
      let html = '<div class="sb-table-wrap" style="margin:12px 0"><table class="sb-table">';
      tableRows.forEach((r, idx) => {
        if (idx === 1 && r.every(c => /^[-:\s]+$/.test(c))) return;
        const tag = idx === 0 ? 'th' : 'td';
        html += '<tr>' + r.map(c => `<${tag}>${inlineMd(c.trim())}</${tag}>`).join('') + '</tr>';
      });
      html += '</table></div>';
      out.push(html);
      tableRows = [];
      inTable = false;
    };
    const inlineMd = (s) => renderMathText(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\{\{([^}]+)\}\}/g, '<span class="sb-cloze" onclick="this.classList.toggle(\'masked\')">$1</span>');

    for (const raw of lines) {
      const ln = raw.trimEnd();
      if (/^\|.*\|$/.test(ln.trim())) {
        flushList();
        inTable = true;
        tableRows.push(ln.trim().slice(1, -1).split('|'));
        continue;
      } else if (inTable) {
        flushTable();
      }
      if (/^###\s+/.test(ln)) { flushList(); out.push(`<h3 class="sb-h3">${inlineMd(ln.replace(/^###\s+/, ''))}</h3>`); }
      else if (/^##\s+/.test(ln)) { flushList(); out.push(`<h2 class="sb-h2">${inlineMd(ln.replace(/^##\s+/, ''))}</h2>`); }
      else if (/^>\s?/.test(ln)) { flushList(); out.push(`<div class="sb-callout" style="margin:10px 0">${inlineMd(ln.replace(/^>\s?/, ''))}</div>`); }
      else if (/^[-*]\s+/.test(ln) || /^\d+\.\s+/.test(ln)) {
        if (!inList) { out.push('<ul style="margin:8px 0;padding-left:20px">'); inList = true; }
        out.push(`<li style="margin:4px 0">${inlineMd(ln.replace(/^([-*]|\d+\.)\s+/, ''))}</li>`);
      } else if (ln.trim() === '---') {
        flushList();
      } else if (ln.trim()) {
        flushList();
        out.push(`<p style="margin:8px 0">${inlineMd(ln)}</p>`);
      }
    }
    flushList();
    flushTable();
    return out.join('\n');
  }

  function dday(targetIso) {
    const t = new Date(targetIso + 'T00:00:00+09:00');
    const now = new Date();
    const diff = Math.ceil((t - now) / 86400000);
    return diff > 0 ? `D-${diff}` : (diff === 0 ? 'D-Day' : `D+${Math.abs(diff)}`);
  }

  function getActiveTab(chapterId) {
    if (chapterId === '00') return 'today';
    if (chapterId === '12') return 'handwritten';
    if (chapterId === '04' || chapterId === '08' || chapterId === '01') return 'basics';
    return 'drawer';
  }

  function initShell() {
    const chapterId = document.body.dataset.chapter || '00';
    const rootPrefix = chapterId === '00' ? '' : '../';
    const resolveHref = (h) => rootPrefix + h;
    const activeTab = getActiveTab(chapterId);

    // Track last visited study page (excluding Home)
    if (chapterId !== '00') {
      const chObj = CHAPTERS.find(c => c.id === chapterId);
      if (chObj) {
        try {
          localStorage.setItem(KEYS.LAST_VISIT, JSON.stringify({
            id: chObj.id,
            title: chObj.title,
            href: chObj.href,
            ts: Date.now(),
          }));
        } catch (_) {}
      }
    }

    // Apply saved font size
    const savedFont = localStorage.getItem(KEYS.FONT) || 'md';
    document.documentElement.classList.remove('font-lg', 'font-xl');
    if (savedFont === 'lg') document.documentElement.classList.add('font-lg');
    if (savedFont === 'xl') document.documentElement.classList.add('font-xl');

    // Theme attribute
    const savedTheme = localStorage.getItem(KEYS.THEME);
    const curTheme = (savedTheme === 'sepia' || savedTheme === 'dark' || savedTheme === 'light')
      ? savedTheme
      : (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', curTheme);

    const isDark = curTheme === 'dark';

    // Topbar — v5.0 Minimalist 4-Tab Bar
    const topbar = document.createElement('header');
    topbar.className = 'sb-topbar sb-v5-topbar no-print';
    topbar.innerHTML = `
      <div class="sb-topbar-inner sb-v5-topbar-inner">
        <a href="${resolveHref('index.html')}" class="sb-brand sb-v5-brand">
          <span class="sb-brand-mark">PE</span>
          <span>CivilBook</span>
        </a>

        <nav class="sb-v5-nav" aria-label="주요 학습 메뉴">
          <a href="${resolveHref('index.html')}" class="sb-v5-nav-item ${activeTab === 'today' ? 'active' : ''}">오늘</a>
          <a href="${resolveHref('chapters/12-handwritten-notes.html?tab=passer')}" class="sb-v5-nav-item ${activeTab === 'handwritten' ? 'active' : ''}">수기답안</a>
          <a href="${resolveHref('chapters/04-practice.html')}" class="sb-v5-nav-item ${activeTab === 'basics' ? 'active' : ''}">용어·기초</a>
          <button type="button" id="sb-menu-btn" class="sb-v5-nav-item sb-v5-nav-btn ${activeTab === 'drawer' ? 'active' : ''}" aria-label="참고 서랍 열기">참고 서랍 ▾</button>
        </nav>

        <div class="sb-topbar-right sb-v5-tools">
          <button type="button" id="sb-search-open" class="sb-icon-btn" title="통합 검색 (/)" aria-label="통합 검색">${SVG.search}</button>
          <button type="button" id="sb-timer-toggle" class="sb-icon-btn" title="시험 타이머" aria-label="시험 타이머">${SVG.clock}</button>
          <button type="button" id="sb-font-btn" class="sb-icon-btn" title="글꼴 크기 전환" aria-label="글꼴 크기 전환">가+</button>
          <button type="button" id="sb-theme-btn" class="sb-icon-btn" title="테마 전환 (Alt+D)" aria-label="테마 전환">${isDark ? SVG.sun : SVG.moon}</button>
          <button type="button" id="sb-lock-btn" class="sb-icon-btn" title="화면 잠금 (PIN)" aria-label="화면 잠금">${SVG.lock}</button>
        </div>
      </div>
      <div class="sb-progress-track"><div id="sb-progress-bar" class="sb-progress-bar"></div></div>
    `;
    document.body.prepend(topbar);

    // Context Sub-bar for 용어·기초 (04 / 08 / 01)
    let afterHeaderEl = topbar;
    if (activeTab === 'basics') {
      const subbar = document.createElement('div');
      subbar.className = 'sb-v5-subbar no-print';
      subbar.innerHTML = `
        <div class="sb-v5-subbar-inner">
          <a href="${resolveHref('chapters/04-practice.html')}" class="sb-v5-subpill ${chapterId === '04' ? 'active' : ''}">1교시 용어 암기 (SRS · 퀴즈)</a>
          <a href="${resolveHref('chapters/08-formulas-glossary.html')}" class="sb-v5-subpill ${chapterId === '08' ? 'active' : ''}">공식 · 암기법 · 용어사전</a>
          <a href="${resolveHref('chapters/01-concepts.html')}" class="sb-v5-subpill ${chapterId === '01' ? 'active' : ''}">참고 서브노트 · SVG 도해</a>
        </div>
      `;
      topbar.after(subbar);
      afterHeaderEl = subbar;
    }

    // Timer bar (hidden until toggled)
    const timerBar = document.createElement('div');
    timerBar.id = 'sb-timer-bar';
    timerBar.className = 'sb-timer-bar no-print';
    timerBar.innerHTML = `
      <div class="sb-timer-inner">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <strong style="font-size:0.86rem">실전 타이머</strong>
          <span id="sb-timer-display" class="mono" style="font-size:1.15rem;font-weight:800;color:var(--accent)">100:00</span>
          <span class="sb-badge">제141회 ${dday('2027-01-30')}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="sb-btn" data-tpreset="6000">100분</button>
          <button type="button" class="sb-btn" data-tpreset="1500">25분</button>
          <button type="button" class="sb-btn" data-tpreset="600">10분</button>
          <button type="button" id="sb-timer-start" class="sb-btn sb-btn-primary">시작</button>
          <button type="button" id="sb-timer-reset" class="sb-btn">초기화</button>
        </div>
      </div>
    `;
    afterHeaderEl.after(timerBar);

    // Search Overlay Modal (v5.0)
    const searchModal = document.createElement('div');
    searchModal.id = 'sb-search-modal';
    searchModal.className = 'sb-v5-search-modal no-print';
    searchModal.innerHTML = `
      <div class="sb-v5-search-box" role="dialog" aria-modal="true" aria-label="통합 검색">
        <div class="sb-v5-search-head">
          <span class="sb-v5-search-ico">${SVG.search}</span>
          <input type="search" id="sb-global-search" class="sb-v5-search-inp" placeholder="수기답안·용어·서브노트·기출·KCS 키워드 검색..." autocomplete="off" />
          <button type="button" id="sb-search-close" class="sb-icon-btn" aria-label="검색 닫기">${SVG.close}</button>
        </div>
        <div id="sb-search-drop" class="sb-v5-search-results">
          <div class="sb-v5-search-empty">키워드를 입력하면 수기답안, 1교시 용어, 서브노트, 기출문제를 한 번에 찾습니다.</div>
        </div>
      </div>
    `;
    document.body.appendChild(searchModal);

    // Reference Drawer + Backdrop
    const backdrop = document.createElement('div');
    backdrop.id = 'sb-backdrop';
    backdrop.className = 'sb-backdrop no-print';
    const drawer = document.createElement('aside');
    drawer.id = 'sb-drawer';
    drawer.className = 'sb-drawer no-print';
    let lastPart = '';
    const navHtml = CHAPTERS.map(ch => {
      let partHdr = '';
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        partHdr = `<div class="sb-drawer-part">${esc(ch.part)}</div>`;
      }
      const cls = ch.id === chapterId ? 'sb-drawer-link current' : 'sb-drawer-link';
      return `${partHdr}<a class="${cls}" href="${resolveHref(ch.href)}"><span class="sb-ch-num">${ch.id}</span><span>${esc(ch.title)}</span></a>`;
    }).join('');
    drawer.innerHTML = `
      <div class="sb-drawer-head">
        <div>
          <div style="font-weight:800;font-size:0.96rem">참고 서랍</div>
          <div style="font-size:0.75rem;color:var(--muted)">필요할 때만 꺼내 보는 전체 자료</div>
        </div>
        <button type="button" id="sb-drawer-close" class="sb-icon-btn" aria-label="참고 서랍 닫기">${SVG.close}</button>
      </div>
      <div class="sb-drawer-body">${navHtml}</div>
    `;
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openDrawer = (on) => {
      drawer.classList.toggle('open', on);
      backdrop.classList.toggle('open', on);
    };
    const openSearchModal = (on) => {
      searchModal.classList.toggle('open', on);
      if (on) {
        setTimeout(() => {
          const inp = document.getElementById('sb-global-search');
          if (inp) inp.focus();
        }, 40);
      }
    };

    document.getElementById('sb-menu-btn').addEventListener('click', () => openDrawer(true));
    document.getElementById('sb-drawer-close').addEventListener('click', () => openDrawer(false));
    backdrop.addEventListener('click', () => openDrawer(false));

    document.getElementById('sb-search-open').addEventListener('click', () => openSearchModal(true));
    document.getElementById('sb-search-close').addEventListener('click', () => openSearchModal(false));
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) openSearchModal(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { openDrawer(false); openSearchModal(false); }
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        openSearchModal(true);
      }
      if (e.altKey && (e.key === 'd' || e.key === 'D')) toggleTheme();
    });

    // Theme toggle
    function applyThemeIcon(themeName) {
      const btn = document.getElementById('sb-theme-btn');
      if (!btn) return;
      if (themeName === 'dark') {
        btn.innerHTML = SVG.sun;
        btn.title = '테마: 다크 → 라이트 (Alt+D)';
      } else if (themeName === 'sepia') {
        btn.innerHTML = '<span style="font-size:0.74rem;font-weight:800">종이</span>';
        btn.title = '테마: 세피아 → 다크 (Alt+D)';
      } else {
        btn.innerHTML = SVG.moon;
        btn.title = '테마: 라이트 → 세피아 (Alt+D)';
      }
    }
    applyThemeIcon(curTheme);
    function toggleTheme() {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'light' ? 'sepia' : (cur === 'sepia' ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(KEYS.THEME, next);
      applyThemeIcon(next);
      toast(next === 'sepia' ? '세피아(종이책) 모드' : (next === 'dark' ? '다크 모드' : '라이트 모드'));
    }
    document.getElementById('sb-theme-btn').addEventListener('click', toggleTheme);

    const lockBtn = document.getElementById('sb-lock-btn');
    if (lockBtn) {
      lockBtn.addEventListener('click', async () => {
        if (!confirm('지금 화면을 잠글까요? 다시 열려면 PIN 번호를 입력해야 합니다.')) return;
        try {
          await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', cache: 'no-store' });
        } catch (_) {}
        location.reload();
      });
    }

    // Make chapter objectives box collapsible by default
    document.querySelectorAll('.sb-objectives').forEach((box) => {
      const titleEl = box.querySelector('.sb-objectives-title');
      if (!titleEl || box.dataset.collapsibleInit) return;
      box.dataset.collapsibleInit = '1';
      box.classList.add('sb-obj-collapsible', 'is-collapsed');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sb-obj-toggle-btn';
      btn.innerHTML = `<span>${esc(titleEl.textContent || '이용 안내')}</span><span class="sb-obj-chev">펼치기 ▾</span>`;
      titleEl.replaceWith(btn);
      btn.addEventListener('click', () => {
        const collapsed = box.classList.toggle('is-collapsed');
        const chev = btn.querySelector('.sb-obj-chev');
        if (chev) chev.textContent = collapsed ? '펼치기 ▾' : '접기 ▴';
      });
    });

    // Font size cycle
    document.getElementById('sb-font-btn').addEventListener('click', () => {
      const cur = localStorage.getItem(KEYS.FONT) || 'md';
      const next = cur === 'md' ? 'lg' : (cur === 'lg' ? 'xl' : 'md');
      localStorage.setItem(KEYS.FONT, next);
      document.documentElement.classList.remove('font-lg', 'font-xl');
      if (next !== 'md') document.documentElement.classList.add('font-' + next);
      toast(next === 'md' ? '기본 글꼴 크기' : (next === 'lg' ? '큰 글꼴 크기' : '매우 큰 글꼴 크기'));
    });

    // Timer logic
    let rem = 6000, running = false, iv = null;
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const renderT = () => {
      const disp = document.getElementById('sb-timer-display');
      if (disp) disp.textContent = fmt(rem);
    };
    document.getElementById('sb-timer-toggle').addEventListener('click', () => {
      timerBar.classList.toggle('open');
    });
    timerBar.querySelectorAll('[data-tpreset]').forEach(b => b.addEventListener('click', () => {
      running = false; clearInterval(iv);
      rem = parseInt(b.dataset.tpreset, 10);
      document.getElementById('sb-timer-start').textContent = '시작';
      renderT();
    }));
    document.getElementById('sb-timer-start').addEventListener('click', (e) => {
      running = !running;
      e.target.textContent = running ? '일시정지' : '시작';
      if (running) {
        iv = setInterval(() => {
          if (rem > 0) { rem--; renderT(); }
          else { clearInterval(iv); running = false; e.target.textContent = '시작'; toast('시험 시간이 종료되었습니다.'); }
        }, 1000);
      } else { clearInterval(iv); }
    });
    document.getElementById('sb-timer-reset').addEventListener('click', () => {
      running = false; clearInterval(iv); rem = 6000;
      document.getElementById('sb-timer-start').textContent = '시작';
      renderT();
    });

    // Global instant search (inside overlay modal)
    const searchInput = document.getElementById('sb-global-search');
    const searchDrop = document.getElementById('sb-search-drop');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchDrop.innerHTML = '<div class="sb-v5-search-empty">키워드를 입력하면 수기답안, 1교시 용어, 서브노트, 기출문제를 한 번에 찾습니다.</div>';
        return;
      }
      const idx = (window.__CIVIL_DATA && window.__CIVIL_DATA.searchIndex) || [];
      const terms = q.split(/\s+/).filter(Boolean);
      const hits = idx.filter(it => {
        const hay = ((it.t || '') + ' ' + (it.s || '') + ' ' + (it.k || '')).toLowerCase();
        return terms.every(t => hay.includes(t));
      }).slice(0, 14);
      if (!hits.length) {
        searchDrop.innerHTML = `<div class="sb-v5-search-empty">일치하는 항목이 없습니다. <a href="${resolveHref('chapters/02-exam-bank.html?q=' + encodeURIComponent(searchInput.value.trim()))}" style="color:var(--accent);font-weight:700">기출 2,418문항에서 검색 →</a></div>`;
      } else {
        searchDrop.innerHTML = hits.map(it => `
          <a class="sb-search-item" href="${resolveHref(it.u)}">
            <span class="sb-search-tag">${esc(it.k)}</span>
            <div style="min-width:0">
              <div class="sb-search-title">${esc(it.t)}</div>
              <div class="sb-search-sub">${esc(it.s)}</div>
            </div>
          </a>
        `).join('');
      }
    });

    // Reading progress bar
    const progBar = document.getElementById('sb-progress-bar');
    const updateProg = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      progBar.style.width = pct.toFixed(1) + '%';
    };
    window.addEventListener('scroll', updateProg, { passive: true });
    updateProg();

    // Build Right TOC if .sb-toc exists
    buildToc();

    // Minimalist Footer
    const footer = document.createElement('footer');
    footer.className = 'sb-footer no-print';
    footer.innerHTML = `
      <div class="sb-footer-inner">
        <div><strong>CivilBook v5.0</strong> · 토목시공기술사 1회독 학습 스튜디오</div>
        <div><a href="${resolveHref('chapters/14-progress-backup.html#sec-drive-sync')}">구글 드라이브 동기화 · 백업</a></div>
      </div>
    `;
    document.body.appendChild(footer);

    // Mobile Fixed Bottom Tabbar — 4 Core Tabs matching Desktop 1:1
    const mtab = document.createElement('nav');
    mtab.className = 'sb-mobile-tabbar sb-v5-mtabbar no-print';
    mtab.setAttribute('aria-label', '모바일 주요 메뉴');
    mtab.innerHTML = `
      <a class="sb-mtab ${activeTab === 'today' ? 'active' : ''}" href="${resolveHref('index.html')}">
        ${SVG.home}
        <span>오늘</span>
      </a>
      <a class="sb-mtab ${activeTab === 'handwritten' ? 'active' : ''}" href="${resolveHref('chapters/12-handwritten-notes.html?tab=passer')}">
        ${SVG.note}
        <span>수기답안</span>
      </a>
      <a class="sb-mtab ${activeTab === 'basics' ? 'active' : ''}" href="${resolveHref('chapters/04-practice.html')}">
        ${SVG.cards}
        <span>용어·기초</span>
      </a>
      <button type="button" id="sb-mtab-drawer" class="sb-mtab ${activeTab === 'drawer' ? 'active' : ''}">
        ${SVG.drawer}
        <span>참고 서랍</span>
      </button>
    `;
    document.body.appendChild(mtab);
    const mDrawerBtn = document.getElementById('sb-mtab-drawer');
    if (mDrawerBtn) {
      mDrawerBtn.addEventListener('click', () => openDrawer(true));
    }

    // Expose drawer opener for Home page quiet link
    window.CivilShell.openDrawer = openDrawer;
    window.CivilShell.openSearch = openSearchModal;
  }

  function buildToc() {
    const toc = document.getElementById('sb-toc');
    if (!toc) return;
    const heads = [...document.querySelectorAll('.sb-main h2[id], .sb-main section[id][data-toc]')];
    if (!heads.length) return;
    toc.innerHTML = `<div class="sb-toc-title">ON THIS PAGE</div>` + heads.map(h => {
      const lbl = h.dataset.toc || h.textContent;
      return `<a href="#${h.id}">${esc(lbl)}</a>`;
    }).join('');
  }

  window.CivilShell = {
    CHAPTERS, SVG, KEYS, esc, renderMathText, loadJSON, saveJSON, bumpDaily, getTodayCount, toast, mdToHtml, dday, buildToc,
    getQueryParam: (k) => new URLSearchParams(window.location.search).get(k) || '',
    openDrawer: function () {},
    openSearch: function () {},
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
