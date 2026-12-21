/* ==========================================================================
   CivilBook v4.4 — Google Drive PIN Cloud Sync Client (drive-sync.js)
   MOMOFORT 동일 방식: Same-origin Cloudflare Worker 프록시(/api/sync) +
   X-Sync-Pin 헤더 인증 (브라우저에 GAS URL 노출 없음 · 사내망/행망 우회)
   ========================================================================== */
(function () {
  'use strict';

  const CFG_KEY = 'civil_pe_drive_sync_v1';
  const SYNC_ENDPOINT = (/\.github\.io$/i.test(location.hostname))
    ? 'https://civil-pe.chulsung80.workers.dev/api/sync'
    : '/api/sync';
  let autoTimer = null;

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {};
      return {
        pin: raw.pin || '',
        rememberPin: !!raw.rememberPin,
        autoSync: !!raw.autoSync,
        lastSyncAt: raw.lastSyncAt || '',
      };
    } catch (_) {
      return { pin: '', rememberPin: false, autoSync: false, lastSyncAt: '' };
    }
  }

  function saveCfg(partial) {
    const cur = loadCfg();
    const next = { ...cur, ...partial };
    if (!next.rememberPin) {
      next.pin = '';
      next.autoSync = false;
    }
    try { localStorage.setItem(CFG_KEY, JSON.stringify(next)); } catch (_) {}
    return next;
  }

  async function requestSync(method, pin, params, bodyObj) {
    const cleanPin = String(pin || '').trim();
    if (!cleanPin) {
      throw new Error('PIN 번호를 입력해 주세요.');
    }

    let endpoint = SYNC_ENDPOINT;
    if (method === 'GET' && params) {
      const qs = new URLSearchParams(params).toString();
      if (qs) endpoint += '?' + qs;
    }

    const opts = {
      method,
      headers: {
        'X-Sync-Pin': cleanPin,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    };

    if (method === 'POST') {
      opts.headers['Content-Type'] = 'application/json;charset=utf-8';
      opts.body = JSON.stringify({ ...(bodyObj || {}), pin: cleanPin });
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
    const S = window.CivilShell;
    const data = {};
    if (S && S.KEYS) {
      Object.values(S.KEYS).forEach(k => {
        const v = localStorage.getItem(k);
        if (v !== null) data[k] = v;
      });
    }
    return {
      version: 'v4.4',
      exportedAt: new Date().toISOString(),
      data,
    };
  }

  function applyStudyPayload(payload) {
    const src = (payload && payload.data) || payload || {};
    let count = 0;
    Object.entries(src).forEach(([k, v]) => {
      if (k.startsWith('civil_pe_') && k !== CFG_KEY) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        count++;
      }
    });
    return count;
  }

  async function ping(pin) {
    return requestSync('GET', pin, { action: 'ping' });
  }

  async function backupStudy(pin, silent) {
    const payload = collectStudyPayload();
    const res = await requestSync('POST', pin, null, {
      action: 'save',
      kind: 'study',
      payload,
    });
    saveCfg({ lastSyncAt: res.updatedAt || new Date().toISOString() });
    if (!silent && window.CivilShell && window.CivilShell.toast) {
      window.CivilShell.toast('구글 드라이브에 학습 기록을 백업했습니다.');
    }
    return res;
  }

  async function restoreStudy(pin) {
    const res = await requestSync('GET', pin, { action: 'load', kind: 'study' });
    if (!res.found || !res.payload) {
      throw new Error('구글 드라이브에 저장된 학습 백업이 아직 없습니다.');
    }
    const count = applyStudyPayload(res.payload);
    saveCfg({ lastSyncAt: res.updatedAt || new Date().toISOString() });
    return { count, updatedAt: res.updatedAt };
  }

  async function backupShots(pin) {
    const Shots = window.CivilShots;
    if (!Shots) throw new Error('스샷 보관함 모듈을 불러올 수 없습니다.');
    const bundle = await Shots.exportAll();
    if (!bundle.shots.length && !bundle.customCards.length) {
      throw new Error('백업할 스샷이 아직 없습니다.');
    }
    const res = await requestSync('POST', pin, null, {
      action: 'save',
      kind: 'shots',
      payload: bundle,
    });
    return { ...res, shots: bundle.shots.length, customCards: bundle.customCards.length };
  }

  async function restoreShots(pin) {
    const Shots = window.CivilShots;
    if (!Shots) throw new Error('스샷 보관함 모듈을 불러올 수 없습니다.');
    const res = await requestSync('GET', pin, { action: 'load', kind: 'shots' });
    if (!res.found || !res.payload) {
      throw new Error('구글 드라이브에 저장된 스샷 백업이 아직 없습니다.');
    }
    const imported = await Shots.importAll(res.payload);
    return { ...imported, updatedAt: res.updatedAt };
  }

  function scheduleAutoBackup() {
    const cfg = loadCfg();
    if (!cfg.autoSync || !cfg.pin) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      backupStudy(cfg.pin, true).catch(() => {});
    }, 2500);
  }

  window.CivilDriveSync = {
    CFG_KEY,
    SYNC_ENDPOINT,
    loadCfg,
    saveCfg,
    ping,
    backupStudy,
    restoreStudy,
    backupShots,
    restoreShots,
    scheduleAutoBackup,
  };
})();
