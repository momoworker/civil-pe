/* ==========================================================================
   CivilBook v4.10 — Two-Way Auto Google Drive Sync Client (drive-sync.js)
   - 사이트 PIN 잠금 해제(HttpOnly 세션 쿠키)만으로 자동 인증 (PIN 이중 입력 불필요)
   - 양방향 자동 동기화:
     1) 페이지 열기 / 탭 복귀 시 클라우드가 더 최신이면 자동 복원(PULL)
     2) 학습 진도·퀴즈·메모·테마 변경 시 2초 후 자동 백업(PUSH) + 탭 닫기 시 keepalive 플러시
   ========================================================================== */
(function () {
  'use strict';

  const CFG_KEY = 'civil_pe_drive_sync_v1';
  const LOCAL_MOD_KEY = 'civil_pe_local_mod_v1';
  const RELOAD_GUARD_KEY = 'civil_pe_auto_sync_reloaded_v1';
  const SYNC_TOAST_KEY = 'civil_pe_auto_sync_toast_v1';
  const EXCLUDE_KEYS = new Set([CFG_KEY, LOCAL_MOD_KEY, 'civil_pe_gist_cfg_v1']);
  const STUDY_DATA_KEYS = [
    'civil_pe_study_v2',
    'civil_pe_srs_v1',
    'civil_pe_essays_v1',
    'civil_pe_daily_v1',
    'civil_pe_interview_v1',
    'civil_pe_user_notes_v1',
    'civil_pe_ch04_v1',
    'civil_pe_passer_top25_v1',
  ];

  const SYNC_ENDPOINT = (/\.github\.io$/i.test(location.hostname))
    ? 'https://civil-pe.chulsung80.workers.dev/api/sync'
    : '/api/sync';

  let autoTimer = null;
  let dirtyPending = false;
  let isApplyingRemote = false;
  let lastPullAt = 0;

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {};
      return {
        pin: raw.pin || '',
        rememberPin: raw.rememberPin === undefined ? true : !!raw.rememberPin,
        autoSync: raw.autoSync === undefined ? true : !!raw.autoSync,
        lastSyncAt: raw.lastSyncAt || '',
        lastCloudTs: Number(raw.lastCloudTs || 0),
      };
    } catch (_) {
      return { pin: '', rememberPin: true, autoSync: true, lastSyncAt: '', lastCloudTs: 0 };
    }
  }

  function saveCfg(partial) {
    const cur = loadCfg();
    const next = { ...cur, ...partial };
    if (!next.rememberPin) {
      next.pin = '';
    }
    try { localStorage.setItem(CFG_KEY, JSON.stringify(next)); } catch (_) {}
    return next;
  }

  function getLocalModTs() {
    try { return Number(localStorage.getItem(LOCAL_MOD_KEY) || 0) || 0; } catch (_) { return 0; }
  }

  function setLocalModTs(ts) {
    try { localStorage.setItem(LOCAL_MOD_KEY, String(ts || Date.now())); } catch (_) {}
  }

  function hasLocalStudyData() {
    try {
      for (const k of STUDY_DATA_KEYS) {
        const v = localStorage.getItem(k);
        if (v && v !== '{}' && v !== '[]') return true;
      }
    } catch (_) {}
    return false;
  }

  function parseTs(isoOrNum) {
    if (!isoOrNum) return 0;
    if (typeof isoOrNum === 'number') return isoOrNum;
    const t = Date.parse(String(isoOrNum));
    return Number.isFinite(t) ? t : 0;
  }

  async function requestSync(method, pin, params, bodyObj, extraOpts) {
    const cleanPin = String(pin || '').trim();
    let endpoint = SYNC_ENDPOINT;
    if (method === 'GET' && params) {
      const qs = new URLSearchParams(params).toString();
      if (qs) endpoint += '?' + qs;
    }

    const headers = { 'Accept': 'application/json' };
    if (cleanPin) headers['X-Sync-Pin'] = cleanPin;

    const opts = {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      ...(extraOpts || {}),
    };

    if (method === 'POST') {
      headers['Content-Type'] = 'application/json;charset=utf-8';
      const payloadBody = { ...(bodyObj || {}) };
      if (cleanPin) payloadBody.pin = cleanPin;
      opts.body = JSON.stringify(payloadBody);
    }

    let res;
    try {
      res = await fetch(endpoint, opts);
    } catch (_) {
      throw new Error('동기화 서버(/api/sync)에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.');
    }

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      if (res.status === 404) {
        throw new Error('Cloudflare Worker에 /api/sync 프록시(worker.js)가 아직 연결되지 않았습니다.');
      }
      throw new Error(`동기화 서버 응답을 해석할 수 없습니다 (HTTP ${res.status}).`);
    }

    if (!res.ok || !json.ok) {
      throw new Error((json && json.error) || `구글 드라이브 동기화 실패 (HTTP ${res.status})`);
    }
    return json;
  }

  function collectStudyPayload() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('civil_pe_') || EXCLUDE_KEYS.has(k)) continue;
        const v = localStorage.getItem(k);
        if (v !== null) data[k] = v;
      }
    } catch (_) {}
    return {
      version: 'v4.10',
      exportedAt: new Date().toISOString(),
      data,
    };
  }

  function applyStudyPayload(payload) {
    const src = (payload && payload.data) || payload || {};
    let count = 0;
    isApplyingRemote = true;
    try {
      Object.entries(src).forEach(([k, v]) => {
        if (k.startsWith('civil_pe_') && !EXCLUDE_KEYS.has(k)) {
          localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          count++;
        }
      });
    } finally {
      isApplyingRemote = false;
    }
    return count;
  }

  async function ping(pin) {
    return requestSync('GET', pin, { action: 'ping' });
  }

  async function backupStudy(pin, silent, extraOpts) {
    const cfg = loadCfg();
    const usePin = String(pin || cfg.pin || '').trim();
    const payload = collectStudyPayload();
    const res = await requestSync('POST', usePin, null, {
      action: 'save',
      kind: 'study',
      payload,
    }, extraOpts);
    dirtyPending = false;
    const syncedIso = res.updatedAt || payload.exportedAt || new Date().toISOString();
    const syncedTs = parseTs(syncedIso) || Date.now();
    setLocalModTs(syncedTs);
    saveCfg({ lastSyncAt: syncedIso, lastCloudTs: syncedTs });
    if (!silent && window.CivilShell && window.CivilShell.toast) {
      window.CivilShell.toast('구글 드라이브에 학습 기록을 백업했습니다.');
    }
    return res;
  }

  async function restoreStudy(pin) {
    const cfg = loadCfg();
    const usePin = String(pin || cfg.pin || '').trim();
    const res = await requestSync('GET', usePin, { action: 'load', kind: 'study' });
    if (!res.found || !res.payload) {
      throw new Error('구글 드라이브에 저장된 학습 백업이 아직 없습니다.');
    }
    const count = applyStudyPayload(res.payload);
    const cloudIso = res.updatedAt || (res.payload && res.payload.exportedAt) || new Date().toISOString();
    const cloudTs = parseTs(cloudIso) || Date.now();
    setLocalModTs(cloudTs);
    saveCfg({ lastSyncAt: cloudIso, lastCloudTs: cloudTs });
    return { count, updatedAt: cloudIso };
  }

  async function backupShots(pin) {
    const Shots = window.CivilShots;
    if (!Shots) throw new Error('스샷 보관함 모듈을 불러올 수 없습니다.');
    const bundle = await Shots.exportAll();
    if (!bundle.shots.length && !bundle.customCards.length) {
      throw new Error('백업할 스샷이 아직 없습니다.');
    }
    const cfg = loadCfg();
    const usePin = String(pin || cfg.pin || '').trim();
    const res = await requestSync('POST', usePin, null, {
      action: 'save',
      kind: 'shots',
      payload: bundle,
    });
    return { ...res, shots: bundle.shots.length, customCards: bundle.customCards.length };
  }

  async function restoreShots(pin) {
    const Shots = window.CivilShots;
    if (!Shots) throw new Error('스샷 보관함 모듈을 불러올 수 없습니다.');
    const cfg = loadCfg();
    const usePin = String(pin || cfg.pin || '').trim();
    const res = await requestSync('GET', usePin, { action: 'load', kind: 'shots' });
    if (!res.found || !res.payload) {
      throw new Error('구글 드라이브에 저장된 스샷 백업이 아직 없습니다.');
    }
    const imported = await Shots.importAll(res.payload);
    return { ...imported, updatedAt: res.updatedAt };
  }

  function scheduleAutoBackup() {
    if (isApplyingRemote) return;
    setLocalModTs(Date.now());
    const cfg = loadCfg();
    if (!cfg.autoSync) return;
    dirtyPending = true;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      backupStudy(cfg.pin, true).catch(() => {});
    }, 2000);
  }

  function flushPendingPush() {
    if (!dirtyPending || isApplyingRemote) return;
    const cfg = loadCfg();
    if (!cfg.autoSync) return;
    clearTimeout(autoTimer);
    dirtyPending = false;
    backupStudy(cfg.pin, true, { keepalive: true }).catch(() => {});
  }

  async function pullLatestIfNewer(force) {
    const cfg = loadCfg();
    if (!cfg.autoSync && !force) return { action: 'disabled' };
    const now = Date.now();
    if (!force && now - lastPullAt < 30000) return { action: 'throttled' };
    lastPullAt = now;

    try {
      const res = await requestSync('GET', cfg.pin, { action: 'load', kind: 'study' });
      const localHas = hasLocalStudyData();
      const localTs = getLocalModTs();

      if (!res.found || !res.payload) {
        if (localHas) {
          await backupStudy(cfg.pin, true);
          return { action: 'pushed_initial' };
        }
        return { action: 'empty' };
      }

      const cloudIso = res.updatedAt || (res.payload && res.payload.exportedAt) || '';
      const cloudTs = parseTs(cloudIso);

      // Case 1: Empty/new device (e.g. company PC) OR cloud is newer than local
      if ((!localHas && cloudTs > 0) || (cloudTs > cfg.lastCloudTs && cloudTs > localTs + 1500)) {
        const count = applyStudyPayload(res.payload);
        setLocalModTs(cloudTs || Date.now());
        saveCfg({ lastSyncAt: cloudIso || new Date().toISOString(), lastCloudTs: cloudTs || Date.now() });

        let prevGuard = '';
        try { prevGuard = sessionStorage.getItem(RELOAD_GUARD_KEY) || ''; } catch (_) {}
        const guardVal = String(cloudTs || count);
        if (count > 0 && prevGuard !== guardVal) {
          try {
            sessionStorage.setItem(RELOAD_GUARD_KEY, guardVal);
            sessionStorage.setItem(SYNC_TOAST_KEY, '1');
          } catch (_) {}
          location.reload();
        }
        return { action: 'pulled', count, updatedAt: cloudIso };
      }

      // Case 2: Local has newer unsynced changes -> push up to Drive
      if (localHas && localTs > cloudTs + 3000) {
        await backupStudy(cfg.pin, true);
        return { action: 'pushed_newer' };
      }

      if (cloudTs && cloudTs !== cfg.lastCloudTs) {
        saveCfg({ lastSyncAt: cloudIso, lastCloudTs: cloudTs });
      }
      return { action: 'up_to_date' };
    } catch (_) {
      return { action: 'error' };
    }
  }

  function initAutoSync() {
    // Show one-time toast after automatic cloud pull reload
    try {
      if (sessionStorage.getItem(SYNC_TOAST_KEY) === '1') {
        sessionStorage.removeItem(SYNC_TOAST_KEY);
        setTimeout(() => {
          if (window.CivilShell && window.CivilShell.toast) {
            window.CivilShell.toast('구글 드라이브 최신 학습 기록을 자동 동기화했습니다.');
          }
        }, 350);
      }
    } catch (_) {}

    // Initial auto-pull on page open
    pullLatestIfNewer(false);

    // Flush pending edits on tab hide/close; re-check cloud when returning to tab
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushPendingPush();
      } else if (document.visibilityState === 'visible') {
        pullLatestIfNewer(false);
      }
    });
    window.addEventListener('pagehide', flushPendingPush);
  }

  window.CivilDriveSync = {
    CFG_KEY,
    LOCAL_MOD_KEY,
    SYNC_ENDPOINT,
    loadCfg,
    saveCfg,
    ping,
    backupStudy,
    restoreStudy,
    backupShots,
    restoreShots,
    scheduleAutoBackup,
    flushPendingPush,
    pullLatestIfNewer,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAutoSync);
  } else {
    initAutoSync();
  }
})();
