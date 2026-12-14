/* ==========================================================================
   CivilBook v3.5 — Google Drive PIN Cloud Sync Client (drive-sync.js)
   Talks to the user's private Google Apps Script Web App (civil-pe-sync.gs)
   using text/plain POST (CORS simple request) with PIN verification.
   ========================================================================== */
(function () {
  'use strict';

  const CFG_KEY = 'civil_pe_drive_sync_v1';
  let autoTimer = null;

  function loadCfg() {
    try {
      return JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function saveCfg(partial) {
    const cur = loadCfg();
    const next = { ...cur, ...partial };
    if (!next.rememberPin) {
      delete next.pin;
    }
    try { localStorage.setItem(CFG_KEY, JSON.stringify(next)); } catch (_) {}
    return next;
  }

  async function callApi(url, body) {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl || !cleanUrl.startsWith('https://script.google.com/')) {
      throw new Error('올바른 Google Apps Script 웹앱 URL(https://script.google.com/...)을 입력해 주세요.');
    }
    const res = await fetch(cleanUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow',
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw new Error('웹앱 응답을 해석할 수 없습니다. Apps Script 배포 권한을 "모든 사용자"로 설정했는지 확인해 주세요.');
    }
    if (!json.ok) {
      throw new Error(json.error || '구글 드라이브 동기화 요청이 거부되었습니다.');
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
      version: 'v3.5',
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

  async function ping(url, pin) {
    return callApi(url, { action: 'ping', pin: String(pin || '').trim() });
  }

  async function backupStudy(url, pin, silent) {
    const payload = collectStudyPayload();
    const res = await callApi(url, {
      action: 'save',
      kind: 'study',
      pin: String(pin || '').trim(),
      payload,
    });
    saveCfg({ lastSyncAt: res.updatedAt || new Date().toISOString() });
    if (!silent && window.CivilShell) {
      window.CivilShell.toast('구글 드라이브에 학습 기록을 백업했습니다.');
    }
    return res;
  }

  async function restoreStudy(url, pin) {
    const res = await callApi(url, {
      action: 'load',
      kind: 'study',
      pin: String(pin || '').trim(),
    });
    if (!res.payload) {
      throw new Error('구글 드라이브에 아직 저장된 학습 백업 파일이 없습니다.');
    }
    const count = applyStudyPayload(res.payload);
    saveCfg({ lastSyncAt: res.updatedAt || new Date().toISOString() });
    return { count, updatedAt: res.updatedAt };
  }

  async function backupShots(url, pin) {
    if (!window.CivilShots) throw new Error('스샷 저장소 모듈이 로드되지 않았습니다.');
    const bundle = await window.CivilShots.exportAll();
    if (!bundle.shots.length && !bundle.customCards.length) {
      throw new Error('백업할 스샷이 아직 없습니다.');
    }
    const rawSize = JSON.stringify(bundle).length;
    if (rawSize > 25 * 1024 * 1024) {
      throw new Error('스샷 용량이 25MB를 초과합니다. 14장 하단의 로컬 JSON 파일 백업을 이용해 주세요.');
    }
    const res = await callApi(url, {
      action: 'save',
      kind: 'shots',
      pin: String(pin || '').trim(),
      payload: bundle,
    });
    saveCfg({ lastShotsSyncAt: res.updatedAt || new Date().toISOString() });
    return { shots: bundle.shots.length, updatedAt: res.updatedAt };
  }

  async function restoreShots(url, pin) {
    if (!window.CivilShots) throw new Error('스샷 저장소 모듈이 로드되지 않았습니다.');
    const res = await callApi(url, {
      action: 'load',
      kind: 'shots',
      pin: String(pin || '').trim(),
    });
    if (!res.payload) {
      throw new Error('구글 드라이브에 아직 저장된 스샷 백업 파일이 없습니다.');
    }
    const imported = await window.CivilShots.importAll(res.payload);
    saveCfg({ lastShotsSyncAt: res.updatedAt || new Date().toISOString() });
    return { ...imported, updatedAt: res.updatedAt };
  }

  function scheduleAutoBackup() {
    const cfg = loadCfg();
    if (!cfg.autoSync || !cfg.url || !cfg.pin) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      backupStudy(cfg.url, cfg.pin, true).catch(() => {});
    }, 3500);
  }

  window.CivilDriveSync = {
    CFG_KEY,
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
