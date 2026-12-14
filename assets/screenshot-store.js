/* ==========================================================================
   CivilBook v3.3 — Local Screenshot Archive & Lightbox (screenshot-store.js)
   IndexedDB storage with automatic WebP/JPEG compression for handwritten notes
   & web subnotes, drag-and-drop, Ctrl+V paste, fullscreen zoomable lightbox,
   and JSON export/import backup.
   ========================================================================== */
(function () {
  'use strict';

  const DB_NAME = 'civil_pe_shots_db_v1';
  const DB_VER = 1;
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('shots')) {
          const st = db.createObjectStore('shots', { keyPath: 'id' });
          st.createIndex('by_item', 'itemKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('customCards')) {
          db.createObjectStore('customCards', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function txPromise(storeName, mode, fn) {
    return openDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      let val;
      if (req && typeof req.onsuccess !== 'undefined') {
        req.onsuccess = () => { val = req.result; };
        req.onerror = () => reject(req.error);
      }
      tx.oncomplete = () => resolve(val);
      tx.onerror = () => reject(tx.error);
    }));
  }

  function compressImage(file, maxDim = 1600, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('이미지 읽기 실패'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('이미지 디코딩 실패'));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = '';
          try {
            dataUrl = canvas.toDataURL('image/webp', quality);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
          } catch (_) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve({
            dataUrl,
            width: w,
            height: h,
            size: Math.round((dataUrl.length * 3) / 4),
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function addFiles(itemKey, files) {
    const arr = Array.from(files || []).filter(f => f && f.type && f.type.startsWith('image/'));
    if (!arr.length) return [];
    const added = [];
    for (const f of arr) {
      const comp = await compressImage(f);
      const rec = {
        id: 'sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        itemKey,
        name: f.name || 'screenshot.webp',
        dataUrl: comp.dataUrl,
        width: comp.width,
        height: comp.height,
        size: comp.size,
        createdAt: Date.now(),
      };
      await txPromise('shots', 'readwrite', st => st.put(rec));
      added.push(rec);
    }
    return added;
  }

  function getAllShots() {
    return txPromise('shots', 'readonly', st => st.getAll()).then(list => (list || []).sort((a, b) => a.createdAt - b.createdAt));
  }

  function deleteShot(id) {
    return txPromise('shots', 'readwrite', st => st.delete(id));
  }

  function getCustomCards() {
    return txPromise('customCards', 'readonly', st => st.getAll()).then(list => (list || []).sort((a, b) => b.createdAt - a.createdAt));
  }

  function addCustomCard(card) {
    const rec = {
      id: 'cc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: card.title,
      category: card.category || '내 스샷 자료',
      platform: card.platform || '직접 캡처',
      author: card.author || '',
      url: card.url || '',
      summary: card.summary || '',
      createdAt: Date.now(),
    };
    return txPromise('customCards', 'readwrite', st => st.put(rec)).then(() => rec);
  }

  async function deleteCustomCard(cardId) {
    const all = await getAllShots();
    const key = 'custom:' + cardId;
    for (const s of all) {
      if (s.itemKey === key) await deleteShot(s.id);
    }
    return txPromise('customCards', 'readwrite', st => st.delete(cardId));
  }

  async function exportAll() {
    const [shots, customCards] = await Promise.all([getAllShots(), getCustomCards()]);
    return { version: 'shots-v1', exportedAt: new Date().toISOString(), shots, customCards };
  }

  async function importAll(payload) {
    const shots = Array.isArray(payload && payload.shots) ? payload.shots : [];
    const customCards = Array.isArray(payload && payload.customCards) ? payload.customCards : [];
    for (const c of customCards) {
      if (c && c.id) await txPromise('customCards', 'readwrite', st => st.put(c));
    }
    for (const s of shots) {
      if (s && s.id && s.dataUrl) await txPromise('shots', 'readwrite', st => st.put(s));
    }
    return { shots: shots.length, customCards: customCards.length };
  }

  // ---- Fullscreen Lightbox Viewer ----
  function openLightbox(shots, startIdx, onDelete) {
    if (!shots || !shots.length) return;
    let idx = Math.max(0, Math.min(startIdx || 0, shots.length - 1));
    let zoomed = false;

    const existing = document.getElementById('sb-lightbox');
    if (existing) existing.remove();

    const lb = document.createElement('div');
    lb.id = 'sb-lightbox';
    lb.className = 'sb-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');

    function render() {
      if (!shots.length) { close(); return; }
      idx = Math.max(0, Math.min(idx, shots.length - 1));
      const cur = shots[idx];
      lb.innerHTML = `
        <div class="sb-lb-bar">
          <div class="sb-lb-meta">
            <span class="mono" style="font-weight:700">${idx + 1} / ${shots.length}</span>
            <span style="opacity:0.8;font-size:0.8rem">${(cur.name || '').replace(/</g, '&lt;')}</span>
          </div>
          <div class="sb-lb-actions">
            <button type="button" class="sb-lb-btn" id="lb-zoom">${zoomed ? '화면 맞춤' : '확대 보기'}</button>
            ${onDelete ? `<button type="button" class="sb-lb-btn danger" id="lb-del">삭제</button>` : ''}
            <button type="button" class="sb-lb-btn" id="lb-close" aria-label="닫기">닫기 ✕</button>
          </div>
        </div>
        <div class="sb-lb-stage ${zoomed ? 'zoomed' : ''}" id="lb-stage">
          ${shots.length > 1 ? `<button type="button" class="sb-lb-nav prev" id="lb-prev" aria-label="이전">‹</button>` : ''}
          <img src="${cur.dataUrl}" alt="${(cur.name || '스샷').replace(/"/g, '&quot;')}" class="sb-lb-img" id="lb-img" />
          ${shots.length > 1 ? `<button type="button" class="sb-lb-nav next" id="lb-next" aria-label="다음">›</button>` : ''}
        </div>
      `;
      lb.querySelector('#lb-close').addEventListener('click', close);
      lb.querySelector('#lb-zoom').addEventListener('click', () => { zoomed = !zoomed; render(); });
      lb.querySelector('#lb-img').addEventListener('click', (e) => { e.stopPropagation(); zoomed = !zoomed; render(); });
      lb.querySelector('#lb-stage').addEventListener('click', (e) => { if (e.target.id === 'lb-stage') close(); });
      const prev = lb.querySelector('#lb-prev');
      const next = lb.querySelector('#lb-next');
      if (prev) prev.addEventListener('click', (e) => { e.stopPropagation(); zoomed = false; idx = (idx - 1 + shots.length) % shots.length; render(); });
      if (next) next.addEventListener('click', (e) => { e.stopPropagation(); zoomed = false; idx = (idx + 1) % shots.length; render(); });
      const del = lb.querySelector('#lb-del');
      if (del && onDelete) {
        del.addEventListener('click', async () => {
          const target = shots[idx];
          await deleteShot(target.id);
          shots.splice(idx, 1);
          onDelete(target.id);
          render();
        });
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft' && shots.length > 1) { zoomed = false; idx = (idx - 1 + shots.length) % shots.length; render(); }
      else if (e.key === 'ArrowRight' && shots.length > 1) { zoomed = false; idx = (idx + 1) % shots.length; render(); }
    }

    function close() {
      document.removeEventListener('keydown', onKey);
      lb.remove();
    }

    document.addEventListener('keydown', onKey);
    document.body.appendChild(lb);
    render();
  }

  window.CivilShots = {
    addFiles,
    getAllShots,
    deleteShot,
    getCustomCards,
    addCustomCard,
    deleteCustomCard,
    exportAll,
    importAll,
    openLightbox,
  };
})();
