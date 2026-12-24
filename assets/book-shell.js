/* ==========================================================================
   CivilBook v3.2 — Common Textbook Shell Runtime (book-shell.js)
   Topbar, Reading Progress, 340px Chapter Drawer, Unified Search,
   100-min Exam Timer, Theme/Font Persistence, Math Renderer, localStorage API
   ========================================================================== */
(function () {
  'use strict';

  const CHAPTERS = [
    { part: '시작하기', id: '00', title: '홈 · 학습 로드맵', href: 'index.html' },
    { part: '제1부 · 이론 & 기출', id: '01', title: '핵심 개념 · 서브노트 (40+144)', href: 'chapters/01-concepts.html' },
    { part: '제1부 · 이론 & 기출', id: '02', title: '기출문제 은행 (제63~140회 · 2,418)', href: 'chapters/02-exam-bank.html' },
    { part: '제1부 · 이론 & 기출', id: '03', title: '출제기준 & 빈출 분석', href: 'chapters/03-exam-standard.html' },
    { part: '제2부 · 암기 & 실전', id: '04', title: '실전 암기 · 연습 (SRS · 퀴즈)', href: 'chapters/04-practice.html' },
    { part: '제2부 · 암기 & 실전', id: '05', title: '22줄 답안지 & 100분 전략', href: 'chapters/05-answer-strategy.html' },
    { part: '제2부 · 암기 & 실전', id: '06', title: '구술 면접 대비 (45문항)', href: 'chapters/06-interview.html' },
    { part: '제3부 · 시뮬레이터 & 공식', id: '07', title: '토목시공 시뮬레이터 5종', href: 'chapters/07-simulators.html' },
    { part: '제3부 · 시뮬레이터 & 공식', id: '08', title: '공식(67) · 암기법(50) · 용어(290)', href: 'chapters/08-formulas-glossary.html' },
    { part: '제4부 · 기준 · 법령 · 동향', id: '09', title: 'KCS·KDS 기준 & 법령·주기표(45)', href: 'chapters/09-standards-laws.html' },
    { part: '제4부 · 기준 · 법령 · 동향', id: '10', title: '최근 개정(27) & 2026 트렌드', href: 'chapters/10-revisions-trends.html' },
    { part: '제4부 · 기준 · 법령 · 동향', id: '11', title: '건설신기술 NET(776) & 사고사례', href: 'chapters/11-newtech-cases.html' },
    { part: '제5부 · 수기답안 & 현황', id: '12', title: '수기답안(104) & 웹 서브노트(188)', href: 'chapters/12-handwritten-notes.html' },
    { part: '제5부 · 수기답안 & 현황', id: '13', title: '유튜브 강의(171) & 카페(15)', href: 'chapters/13-lectures-cafes.html' },
    { part: '제5부 · 수기답안 & 현황', id: '14', title: '내 학습 현황 · 히트맵 · 백업', href: 'chapters/14-progress-backup.html' },
  ];

  const SVG = {
    menu: '<svg class="ui-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
    close: '<svg class="ui-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    search: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    sun: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg class="ui-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    clock: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    ext: '<svg class="ui-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    lock: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    focus: '<svg class="ui-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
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
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Convert inline $...$ LaTeX expressions into clean HTML math without raw $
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
    if (window.CivilDriveSync && String(key || '').startsWith('civil_pe_') && key !== window.CivilDriveSync.CFG_KEY && key !== window.CivilDriveSync.LOCAL_MOD_KEY) {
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

  function initShell() {
    const chapterId = document.body.dataset.chapter || '00';
    const rootPrefix = chapterId === '00' ? '' : '../';
    const resolveHref = (h) => rootPrefix + h;

    // Apply saved font size
    const savedFont = localStorage.getItem(KEYS.FONT) || 'md';
    document.documentElement.classList.remove('font-lg', 'font-xl');
    if (savedFont === 'lg') document.documentElement.classList.add('font-lg');
    if (savedFont === 'xl') document.documentElement.classList.add('font-xl');

    // Ensure explicit theme attribute so light & dark tokens never clash
    const savedTheme = localStorage.getItem(KEYS.THEME);
    const curTheme = (savedTheme === 'sepia' || savedTheme === 'dark' || savedTheme === 'light')
      ? savedTheme
      : (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', curTheme);

    const isDark = curTheme === 'dark';
    const topbar = document.createElement('header');
    topbar.className = 'sb-topbar no-print';
    topbar.innerHTML = `
      <div class="sb-topbar-inner">
        <button type="button" id="sb-menu-btn" class="sb-icon-btn" aria-label="목차 열기">${SVG.menu}</button>
        <a href="${resolveHref('index.html')}" class="sb-brand">
          <span class="sb-brand-mark">PE</span>
          <span>토목시공기술사</span>
          <span class="sb-brand-sub">· CivilBook 학습 스튜디오</span>
        </a>
        <div class="sb-search-wrap">
          <span class="sb-search-icon">${SVG.search}</span>
          <input type="search" id="sb-global-search" class="sb-search-input" placeholder="이 책 검색 (개념·기출·용어·공식·개정·면접)..." autocomplete="off" />
          <span class="sb-search-kbd">/</span>
          <div id="sb-search-drop" class="sb-search-drop"></div>
        </div>
        <div class="sb-topbar-right">
          <a href="${resolveHref('chapters/14-progress-backup.html')}" class="sb-daily-pill" title="오늘 학습 기록 보기"><span class="sb-daily-dot"></span><span id="sb-daily-count">오늘 ${getTodayCount()}회</span></a>
          <button type="button" id="sb-focus-btn" class="sb-icon-btn" title="집중 공부 모드 (Alt+F)" aria-label="집중 공부 모드">${SVG.focus}<span style="font-size:0.78rem;font-weight:600">집중</span></button>
          <button type="button" id="sb-timer-toggle" class="sb-icon-btn" title="100분 시험 타이머" aria-label="100분 시험 타이머">${SVG.clock}<span id="sb-timer-mini" class="mono">100:00</span></button>
          <button type="button" id="sb-font-btn" class="sb-icon-btn" title="글꼴 크기 전환" aria-label="글꼴 크기 전환">가+</button>
          <button type="button" id="sb-theme-btn" class="sb-icon-btn" title="데이/나이트 모드 (Alt+D)" aria-label="테마 전환">${isDark ? SVG.sun : SVG.moon}</button>
          <button type="button" id="sb-lock-btn" class="sb-icon-btn" title="화면 잠금 (PIN 로그아웃)" aria-label="화면 잠금">${SVG.lock}</button>
        </div>
      </div>
      <div class="sb-progress-track"><div id="sb-progress-bar" class="sb-progress-bar"></div></div>
    `;
    document.body.prepend(topbar);

    // Timer bar
    const timerBar = document.createElement('div');
    timerBar.id = 'sb-timer-bar';
    timerBar.className = 'sb-timer-bar no-print';
    timerBar.innerHTML = `
      <div class="sb-timer-inner">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <strong style="font-size:0.86rem">실전 시험 타이머</strong>
          <span id="sb-timer-display" class="mono" style="font-size:1.15rem;font-weight:800;color:var(--accent)">100:00</span>
          <span class="sb-badge">제141회 필기 ${dday('2027-01-30')}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="sb-btn" data-tpreset="6000">100분(1교시)</button>
          <button type="button" class="sb-btn" data-tpreset="1500">25분(서술 1문)</button>
          <button type="button" class="sb-btn" data-tpreset="600">10분(용어 1문)</button>
          <button type="button" id="sb-timer-start" class="sb-btn sb-btn-primary">시작</button>
          <button type="button" id="sb-timer-reset" class="sb-btn">초기화</button>
        </div>
      </div>
    `;
    topbar.after(timerBar);

    // Drawer + Backdrop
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
          <div style="font-weight:800;font-size:0.95rem">목차 · CHAPTERS</div>
          <div style="font-size:0.74rem;color:var(--muted)">제141회 필기 (2027-01-30 · ${dday('2027-01-30')})</div>
        </div>
        <button type="button" id="sb-drawer-close" class="sb-icon-btn" aria-label="목차 닫기">${SVG.close}</button>
      </div>
      <div class="sb-drawer-body">${navHtml}</div>
    `;
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openDrawer = (on) => {
      drawer.classList.toggle('open', on);
      backdrop.classList.toggle('open', on);
    };
    document.getElementById('sb-menu-btn').addEventListener('click', () => openDrawer(true));
    document.getElementById('sb-drawer-close').addEventListener('click', () => openDrawer(false));
    backdrop.addEventListener('click', () => openDrawer(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { openDrawer(false); closeSearch(); }
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        document.getElementById('sb-global-search').focus();
      }
      if (e.altKey && (e.key === 'd' || e.key === 'D')) toggleTheme();
    });

    // Theme toggle
    function applyThemeIcon(themeName) {
      const btn = document.getElementById('sb-theme-btn');
      if (!btn) return;
      if (themeName === 'dark') {
        btn.innerHTML = SVG.sun;
        btn.title = '테마 전환: 다크 → 라이트 (Alt+D)';
      } else if (themeName === 'sepia') {
        btn.innerHTML = '<span style="font-size:0.74rem;font-weight:800">종이</span>';
        btn.title = '테마 전환: 세피아(종이책) → 다크 (Alt+D)';
      } else {
        btn.innerHTML = SVG.moon;
        btn.title = '테마 전환: 라이트 → 세피아(종이책) (Alt+D)';
      }
    }
    applyThemeIcon(curTheme);
    function toggleTheme() {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'light' ? 'sepia' : (cur === 'sepia' ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(KEYS.THEME, next);
      applyThemeIcon(next);
      toast(next === 'sepia' ? '세피아(종이책) 모드로 전환했습니다.' : (next === 'dark' ? '다크 모드로 전환했습니다.' : '라이트 모드로 전환했습니다.'));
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
    const focusBtn = document.getElementById('sb-focus-btn');
    function applyFocusMode(on) {
      document.documentElement.classList.toggle('sb-focus-mode', !!on);
      if (focusBtn) focusBtn.classList.toggle('is-active', !!on);
      try { localStorage.setItem('civil_pe_focus_v1', on ? '1' : '0'); } catch (_) {}
    }
    try {
      if (localStorage.getItem('civil_pe_focus_v1') === '1') applyFocusMode(true);
    } catch (_) {}
    if (focusBtn) {
      focusBtn.addEventListener('click', () => {
        const next = !document.documentElement.classList.contains('sb-focus-mode');
        applyFocusMode(next);
        toast(next ? '집중 공부 모드를 켰습니다. (Alt+F로 해제)' : '기본 화면으로 돌아왔습니다.');
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        const next = !document.documentElement.classList.contains('sb-focus-mode');
        applyFocusMode(next);
      }
    });
    // Make chapter objectives box collapsible by default so study area sits above the fold
    document.querySelectorAll('.sb-objectives').forEach((box) => {
      const titleEl = box.querySelector('.sb-objectives-title');
      if (!titleEl || box.dataset.collapsibleInit) return;
      box.dataset.collapsibleInit = '1';
      box.classList.add('sb-obj-collapsible', 'is-collapsed');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sb-obj-toggle-btn';
      btn.innerHTML = `<span>${esc(titleEl.textContent || '이 장에서 다루는 것')}</span><span class="sb-obj-chev">펼치기 ▾</span>`;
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
      document.getElementById('sb-timer-mini').textContent = fmt(rem);
      document.getElementById('sb-timer-display').textContent = fmt(rem);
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

    // Global instant search
    const searchInput = document.getElementById('sb-global-search');
    const searchDrop = document.getElementById('sb-search-drop');
    const closeSearch = () => searchDrop.classList.remove('open');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) { closeSearch(); return; }
      const idx = (window.__CIVIL_DATA && window.__CIVIL_DATA.searchIndex) || [];
      const hits = idx.filter(it => (it.t + ' ' + it.s + ' ' + it.k).toLowerCase().includes(q)).slice(0, 14);
      if (!hits.length) {
        searchDrop.innerHTML = `<div style="padding:14px;font-size:0.84rem;color:var(--muted)">일치하는 항목이 없습니다. <a href="${resolveHref('chapters/02-exam-bank.html?q=' + encodeURIComponent(searchInput.value.trim()))}">기출 2,418문항에서 검색 →</a></div>`;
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
      searchDrop.classList.add('open');
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.sb-search-wrap')) closeSearch();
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

    // Bottom Chapter Prev/Next Nav
    const curIdx = CHAPTERS.findIndex(c => c.id === chapterId);
    const mainEl = document.querySelector('.sb-main');
    if (mainEl && curIdx >= 0 && chapterId !== '00') {
      const prev = curIdx > 0 ? CHAPTERS[curIdx - 1] : null;
      const next = curIdx < CHAPTERS.length - 1 ? CHAPTERS[curIdx + 1] : null;
      const nav = document.createElement('nav');
      nav.className = 'sb-chapter-nav no-print';
      nav.innerHTML = `
        ${prev ? `<a href="${resolveHref(prev.href)}"><span class="dir">← 이전 장</span><span class="lbl">${prev.id} · ${esc(prev.title)}</span></a>` : '<div></div>'}
        ${next ? `<a class="next" href="${resolveHref(next.href)}"><span class="dir">다음 장 →</span><span class="lbl">${next.id} · ${esc(next.title)}</span></a>` : '<div></div>'}
      `;
      mainEl.appendChild(nav);
    }

    // Build Right TOC if .sb-toc exists
    buildToc();

    // Footer (user-friendly, no internal/developer wording)
    const footer = document.createElement('footer');
    footer.className = 'sb-footer no-print';
    footer.innerHTML = `
      <div class="sb-footer-inner">
        <div><strong>토목시공기술사 학습 스튜디오</strong> · 시뮬레이터 수치는 교육·시험 연습용입니다.</div>
        <div>학습 진도·노트·암기 기록은 구글 드라이브 PIN 동기화로 백업·복원할 수 있습니다 · <a href="${resolveHref('chapters/14-progress-backup.html#sec-drive-sync')}">구글 드라이브 백업·복원</a></div>
      </div>
    `;
    document.body.appendChild(footer);
    // Mobile Fixed Bottom Tabbar (v4.5)
    const mtab = document.createElement('nav');
    mtab.className = 'sb-mobile-tabbar no-print';
    mtab.setAttribute('aria-label', '모바일 빠른 메뉴');
    mtab.innerHTML = `
      <a class="sb-mtab ${chapterId === '00' ? 'active' : ''}" href="${resolveHref('index.html')}">
        <svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        <span>홈</span>
      </a>
      <a class="sb-mtab ${chapterId === '02' ? 'active' : ''}" href="${resolveHref('chapters/02-exam-bank.html')}">
        <svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
        <span>기출</span>
      </a>
      <a class="sb-mtab ${chapterId === '04' ? 'active' : ''}" href="${resolveHref('chapters/04-practice.html')}">
        <svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        <span>암기</span>
      </a>
      <a class="sb-mtab ${chapterId === '12' ? 'active' : ''}" href="${resolveHref('chapters/12-handwritten-notes.html')}">
        <svg class="ui-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>
        <span>수기PDF</span>
      </a>
      <button type="button" id="sb-mtab-search" class="sb-mtab">
        ${SVG.search}
        <span>검색</span>
      </button>
    `;
    document.body.appendChild(mtab);
    const mSearchBtn = document.getElementById('sb-mtab-search');
    if (mSearchBtn) {
      mSearchBtn.addEventListener('click', () => {
        const homeInput = document.getElementById('home-hero-search');
        const globalInput = document.getElementById('sb-global-search');
        const target = homeInput || globalInput;
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => target.focus(), 180);
        }
      });
    }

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
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
