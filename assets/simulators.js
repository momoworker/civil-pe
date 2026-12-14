/* ==========================================================================
   CivilBook v3.0 — 5 Interactive Civil Engineering Simulators (simulators.js)
   1. CPM 공정표 & 주공정선(CP) 시뮬레이터 (also mounts as Home Hero mini-sim)
   2. Rankine 토압(Ka/Ko/Kp) & 옹벽 활동·전도 안전율 시뮬레이터
   3. 흙막이 보일링(Terzaghi) & 히빙(Heaving) 안전율 시뮬레이터
   4. 한중·강우 콘크리트 배합강도(fcr) & KCS 14 20 10/40 판정기
   5. 도로 토공·다짐·평판재하(K30) 2026 품질관리편람 판정기
   ========================================================================== */
(function () {
  'use strict';

  function mountCPM(container, compact) {
    const acts = [
      { id: 'A', name: '가시설·흙막이', dur: 12, preds: [] },
      { id: 'B', name: '기초 말뚝·터파기', dur: 16, preds: ['A'] },
      { id: 'C', name: '교각·교대 하부공', dur: 18, preds: ['B'] },
      { id: 'D', name: 'PSC 거더 제작(병행)', dur: 14, preds: ['A'] },
      { id: 'E', name: '상부 거더 가설·슬래브', dur: 15, preds: ['C', 'D'] },
      { id: 'F', name: '교면포장·부대공', dur: 8, preds: ['E'] },
    ];

    function solve() {
      const map = {};
      acts.forEach(a => { map[a.id] = { ...a, es: 0, ef: 0, ls: 0, lf: 0, tf: 0 }; });
      acts.forEach(a => {
        const n = map[a.id];
        n.es = n.preds.length ? Math.max(...n.preds.map(p => map[p].ef)) : 0;
        n.ef = n.es + n.dur;
      });
      const total = Math.max(...acts.map(a => map[a.id].ef));
      [...acts].reverse().forEach(a => {
        const n = map[a.id];
        const succs = acts.filter(x => x.preds.includes(a.id));
        n.lf = succs.length ? Math.min(...succs.map(s => map[s.id].ls)) : total;
        n.ls = n.lf - n.dur;
        n.tf = n.ls - n.es;
      });
      return { nodes: acts.map(a => map[a.id]), total };
    }

    container.innerHTML = `
      <div class="sb-sim">
        <div class="sb-sim-head">
          <h3 class="sb-sim-title">${compact ? '기준 교량공사 CPM 간트 차트 (실시간 조작)' : '1. CPM 공정표 & 주공정선(CP) · 여유시간 시뮬레이터'}</h3>
          <span class="sb-badge accent">주공정선(TF=0) 자동 강조</span>
        </div>
        <div class="sb-sim-body ${compact ? '' : 'split'}">
          <div class="sb-sim-controls">
            ${acts.filter((_, i) => !compact || i === 2 || i === 3 || i === 4).map(a => `
              <div class="sb-slider-row">
                <label><span>${a.id}. ${a.name}</span><span class="mono" id="cpm-v-${a.id}-${compact?'c':'f'}">${a.dur}주</span></label>
                <input type="range" min="4" max="32" value="${a.dur}" data-cpm-id="${a.id}" />
              </div>
            `).join('')}
          </div>
          <div>
            <div class="sb-sim-view" id="cpm-svg-${compact?'c':'f'}"></div>
            <div class="sb-sim-readout" id="cpm-out-${compact?'c':'f'}"></div>
          </div>
        </div>
      </div>
    `;

    function render() {
      const { nodes, total } = solve();
      const cpIds = nodes.filter(n => n.tf === 0).map(n => n.id).join(' → ');
      const maxW = Math.max(total, 60);
      const rowH = 30, leftPad = 145, rightPad = 24, chartW = 360;
      const svgH = nodes.length * rowH + 34;
      const bars = nodes.map((n, idx) => {
        const y = 22 + idx * rowH;
        const x = leftPad + (n.es / maxW) * chartW;
        const w = Math.max(4, (n.dur / maxW) * chartW);
        const tfW = (n.tf / maxW) * chartW;
        const isCP = n.tf === 0;
        const fill = isCP ? 'var(--red)' : 'var(--accent-2)';
        return `
          <text x="6" y="${y + 15}" font-size="11.5" fill="var(--text)" font-weight="${isCP ? '700' : '500'}">${n.id}. ${n.name}</text>
          <rect x="${leftPad}" y="${y + 4}" width="${chartW}" height="16" rx="4" fill="var(--surface)" />
          ${tfW > 0 ? `<rect x="${x + w}" y="${y + 8}" width="${tfW}" height="8" rx="2" fill="var(--border)" opacity="0.7" />` : ''}
          <rect x="${x}" y="${y + 4}" width="${w}" height="16" rx="4" fill="${fill}" />
          <text x="${x + w + 5}" y="${y + 15}" font-size="10.5" font-family="var(--font-mono)" fill="var(--muted)">${n.dur}w${n.tf > 0 ? ` (TF ${n.tf})` : ' CP'}</text>
        `;
      }).join('');

      container.querySelector(`#cpm-svg-${compact?'c':'f'}`).innerHTML = `
        <svg viewBox="0 0 ${leftPad + chartW + rightPad + 48} ${svgH}" width="100%" style="display:block">
          <text x="${leftPad}" y="13" font-size="10" font-family="var(--font-mono)" fill="var(--muted)">0주</text>
          <text x="${leftPad + chartW / 2}" y="13" font-size="10" font-family="var(--font-mono)" fill="var(--muted)">${Math.round(maxW / 2)}주</text>
          <text x="${leftPad + chartW}" y="13" font-size="10" font-family="var(--font-mono)" fill="var(--muted)">${maxW}주</text>
          ${bars}
        </svg>
      `;
      container.querySelector(`#cpm-out-${compact?'c':'f'}`).innerHTML = `
        <div class="sb-kpi"><div class="sb-kpi-label">총 공기 (Total)</div><div class="sb-kpi-val" style="color:var(--accent)">${total}주</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">주공정선 (CP)</div><div class="sb-kpi-val" style="color:var(--red);font-size:0.9rem">${cpIds}</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">D(거더제작) 여유(TF)</div><div class="sb-kpi-val">${nodes.find(n => n.id === 'D').tf}주</div></div>
      `;
    }

    container.querySelectorAll('input[data-cpm-id]').forEach(inp => {
      inp.addEventListener('input', () => {
        const a = acts.find(x => x.id === inp.dataset.cpmId);
        a.dur = parseInt(inp.value, 10);
        container.querySelector(`#cpm-v-${a.id}-${compact?'c':'f'}`).textContent = a.dur + '주';
        render();
      });
    });
    render();
  }

  function mountEarthPressure(container) {
    const st = { phi: 30, gamma: 18, H: 6.0, q: 10, B: 3.6, mu: 0.55 };
    container.innerHTML = `
      <div class="sb-sim">
        <div class="sb-sim-head">
          <h3 class="sb-sim-title">2. Rankine 토압(Ka · Ko · Kp) & 옹벽 활동·전도 안전율 시뮬레이터</h3>
          <span class="sb-badge blue">KDS 11 80 05</span>
        </div>
        <div class="sb-sim-body split">
          <div class="sb-sim-controls">
            <div class="sb-slider-row"><label><span>내부마찰각 φ</span><span class="mono" id="ep-phi">${st.phi}°</span></label><input type="range" min="20" max="42" step="1" value="${st.phi}" data-k="phi" /></div>
            <div class="sb-slider-row"><label><span>단위중량 γ</span><span class="mono" id="ep-gamma">${st.gamma} kN/m³</span></label><input type="range" min="15" max="22" step="0.5" value="${st.gamma}" data-k="gamma" /></div>
            <div class="sb-slider-row"><label><span>옹벽 높이 H</span><span class="mono" id="ep-H">${st.H.toFixed(1)} m</span></label><input type="range" min="2" max="10" step="0.5" value="${st.H}" data-k="H" /></div>
            <div class="sb-slider-row"><label><span>상재하중 q</span><span class="mono" id="ep-q">${st.q} kN/m²</span></label><input type="range" min="0" max="30" step="2" value="${st.q}" data-k="q" /></div>
            <div class="sb-slider-row"><label><span>저판 폭 B</span><span class="mono" id="ep-B">${st.B.toFixed(1)} m</span></label><input type="range" min="1.6" max="7.0" step="0.1" value="${st.B}" data-k="B" /></div>
          </div>
          <div>
            <div class="sb-sim-view" id="ep-svg"></div>
            <div class="sb-sim-readout" id="ep-out"></div>
          </div>
        </div>
      </div>
    `;
    function render() {
      const rad = st.phi * Math.PI / 180;
      const Ka = Math.pow(Math.tan(Math.PI / 4 - rad / 2), 2);
      const Ko = 1 - Math.sin(rad);
      const Kp = 1 / Ka;
      const pTop = st.q * Ka;
      const pBot = (st.q + st.gamma * st.H) * Ka;
      const Pa1 = st.q * Ka * st.H;
      const Pa2 = 0.5 * st.gamma * st.H * st.H * Ka;
      const Pa = Pa1 + Pa2;
      const yBar = Pa > 0 ? (Pa1 * (st.H / 2) + Pa2 * (st.H / 3)) / Pa : st.H / 3;
      // Approximate gravity/cantilever wall weight + heel soil
      const W = 24 * (0.5 * st.H + 0.6 * st.B) + st.gamma * st.H * (st.B * 0.55);
      const FsSlide = (W * st.mu) / Math.max(Pa, 0.1);
      const Mo = Pa * yBar;
      const Mr = W * (st.B * 0.52);
      const FsOver = Mr / Math.max(Mo, 0.1);
      const slideOk = FsSlide >= 1.5;
      const overOk = FsOver >= 2.0;

      const scaleW = Math.min(120, Math.max(30, pBot * 1.4));
      const topW = Math.min(scaleW, pTop * 1.4);
      container.querySelector('#ep-svg').innerHTML = `
        <svg viewBox="0 0 460 190" width="100%" style="display:block">
          <rect x="0" y="155" width="460" height="35" fill="var(--surface)" />
          <!-- Retaining wall -->
          <polygon points="160,30 185,30 192,140 245,140 245,155 140,155 140,140 160,140" fill="var(--border)" stroke="var(--text-2)" stroke-width="1.5" />
          <!-- Backfill -->
          <rect x="192" y="30" width="100" height="110" fill="var(--accent-soft)" opacity="0.45" />
          <!-- Active pressure trapezoid -->
          <polygon points="292,30 ${292 + topW},30 ${292 + scaleW},155 292,155" fill="var(--accent)" opacity="0.35" stroke="var(--accent)" stroke-width="2" />
          <line x1="${292 + scaleW + 18}" y1="${155 - (yBar / st.H) * 125}" x2="296" y2="${155 - (yBar / st.H) * 125}" stroke="var(--red)" stroke-width="2.5" />
          <text x="${292 + scaleW + 22}" y="${159 - (yBar / st.H) * 125}" font-size="11.5" font-weight="700" fill="var(--red)">Pa = ${Pa.toFixed(1)} kN/m</text>
          <text x="20" y="50" font-size="11" font-family="var(--font-mono)" fill="var(--text)">Ka = ${Ka.toFixed(3)}</text>
          <text x="20" y="68" font-size="11" font-family="var(--font-mono)" fill="var(--accent-2)">Ko = ${Ko.toFixed(3)}</text>
          <text x="20" y="86" font-size="11" font-family="var(--font-mono)" fill="var(--green)">Kp = ${Kp.toFixed(2)}</text>
          <text x="20" y="112" font-size="10.5" fill="var(--muted)">작용점 y = ${yBar.toFixed(2)}m</text>
          <text x="20" y="128" font-size="10.5" fill="var(--muted)">저면 토압 ${pBot.toFixed(1)} kN/m²</text>
        </svg>
      `;
      container.querySelector('#ep-out').innerHTML = `
        <div class="sb-kpi"><div class="sb-kpi-label">총 주동토압 Pa</div><div class="sb-kpi-val">${Pa.toFixed(1)} kN/m</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">활동 안전율 (≥1.5)</div><div class="sb-kpi-val" style="color:${slideOk?'var(--green)':'var(--red)'}">${FsSlide.toFixed(2)} ${slideOk?'적합':'부족'}</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">전도 안전율 (≥2.0)</div><div class="sb-kpi-val" style="color:${overOk?'var(--green)':'var(--red)'}">${FsOver.toFixed(2)} ${overOk?'적합':'부족'}</div></div>
      `;
    }
    container.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.k;
        st[k] = parseFloat(inp.value);
        const unit = k === 'phi' ? '°' : (k === 'gamma' ? ' kN/m³' : (k === 'q' ? ' kN/m²' : ' m'));
        container.querySelector('#ep-' + k).textContent = (k === 'H' || k === 'B' ? st[k].toFixed(1) : st[k]) + unit;
        render();
      });
    });
    render();
  }

  function mountExcavation(container) {
    const st = { H: 10, D: 5, dh: 6, gsat: 19, cu: 30, q: 10 };
    container.innerHTML = `
      <div class="sb-sim">
        <div class="sb-sim-head">
          <h3 class="sb-sim-title">3. 흙막이 보일링(Boiling) & 히빙(Heaving) 안전율 시뮬레이터</h3>
          <span class="sb-badge accent">Terzaghi 근사식</span>
        </div>
        <div class="sb-sim-body split">
          <div class="sb-sim-controls">
            <div class="sb-slider-row"><label><span>굴착깊이 H</span><span class="mono" id="ex-H">${st.H} m</span></label><input type="range" min="4" max="20" step="0.5" value="${st.H}" data-k="H" /></div>
            <div class="sb-slider-row"><label><span>벽체 근입깊이 D</span><span class="mono" id="ex-D">${st.D} m</span></label><input type="range" min="2" max="15" step="0.5" value="${st.D}" data-k="D" /></div>
            <div class="sb-slider-row"><label><span>지하수위차 Δh</span><span class="mono" id="ex-dh">${st.dh} m</span></label><input type="range" min="1" max="16" step="0.5" value="${st.dh}" data-k="dh" /></div>
            <div class="sb-slider-row"><label><span>점토 비배수전단강도 cu</span><span class="mono" id="ex-cu">${st.cu} kPa</span></label><input type="range" min="10" max="80" step="2" value="${st.cu}" data-k="cu" /></div>
          </div>
          <div>
            <div class="sb-sim-view" id="ex-svg"></div>
            <div class="sb-sim-readout" id="ex-out"></div>
          </div>
        </div>
      </div>
    `;
    function render() {
      const gw = 9.81;
      const gsub = st.gsat - gw;
      // Terzaghi boiling: Fs = (2 * D * gsub) / (dh * gw)
      const FsBoil = (2 * st.D * gsub) / Math.max(st.dh * gw, 0.1);
      // Terzaghi heaving (clay): Fs = (5.7 * cu) / (gsat * H + q)
      const FsHeave = (5.7 * st.cu) / Math.max(st.gsat * st.H + st.q, 1);
      const boilOk = FsBoil >= 2.0;
      const heaveOk = FsHeave >= 1.2;

      const excY = 30 + (st.H / 22) * 110;
      const wallBot = Math.min(178, excY + (st.D / 22) * 110);
      const wtY = Math.max(32, excY - (st.dh / 22) * 110);
      container.querySelector('#ex-svg').innerHTML = `
        <svg viewBox="0 0 460 190" width="100%" style="display:block">
          <!-- Left retained soil -->
          <rect x="10" y="30" width="175" height="150" fill="var(--surface)" />
          <!-- Groundwater behind wall -->
          <rect x="10" y="${wtY}" width="175" height="${180 - wtY}" fill="var(--accent-2-soft)" />
          <line x1="10" y1="${wtY}" x2="185" y2="${wtY}" stroke="var(--accent-2)" stroke-width="2" stroke-dasharray="5 3" />
          <!-- Excavated zone -->
          <rect x="193" y="${excY}" width="257" height="${180 - excY}" fill="var(--surface)" />
          <!-- Retaining wall -->
          <rect x="185" y="24" width="8" height="${wallBot - 24}" fill="var(--text-2)" rx="2" />
          <!-- Seepage arrow -->
          <path d="M 155 ${wtY + 25} Q 189 ${wallBot + 10} 220 ${excY + 12}" fill="none" stroke="${boilOk ? 'var(--accent-2)' : 'var(--red)'}" stroke-width="2.2" stroke-dasharray="4 3" />
          <text x="20" y="${wtY - 5}" font-size="10.5" fill="var(--accent-2)" font-weight="700">배면 수위 (Δh=${st.dh}m)</text>
          <text x="215" y="${excY - 8}" font-size="11" fill="var(--text)" font-weight="700">굴착저면 (H=${st.H}m)</text>
          <text x="215" y="${wallBot}" font-size="10.5" fill="var(--muted)">근입 D=${st.D}m</text>
        </svg>
      `;
      container.querySelector('#ex-out').innerHTML = `
        <div class="sb-kpi"><div class="sb-kpi-label">보일링 안전율 (≥2.0)</div><div class="sb-kpi-val" style="color:${boilOk?'var(--green)':'var(--red)'}">${FsBoil.toFixed(2)} ${boilOk?'안전':'위험'}</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">히빙 안전율 (≥1.2)</div><div class="sb-kpi-val" style="color:${heaveOk?'var(--green)':'var(--red)'}">${FsHeave.toFixed(2)} ${heaveOk?'안전':'위험'}</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">권장 대책</div><div class="sb-kpi-val" style="font-size:0.78rem;color:var(--text-2)">${!boilOk ? '근입장 증대·차수벽·웰포인트' : (!heaveOk ? '지반개량(JSP)·저면압성토' : '현행 근입·배수 적정')}</div></div>
      `;
    }
    container.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.k;
        st[k] = parseFloat(inp.value);
        container.querySelector('#ex-' + k).textContent = st[k] + (k === 'cu' ? ' kPa' : ' m');
        render();
      });
    });
    render();
  }

  function mountConcrete(container) {
    const st = { fck: 27, temp: 2, water: 175, cl: 0.25, rain: 1.5 };
    container.innerHTML = `
      <div class="sb-sim">
        <div class="sb-sim-head">
          <h3 class="sb-sim-title">4. 한중·강우 콘크리트 배합강도(fcr) & KCS 14 20 10/40 판정기</h3>
          <span class="sb-badge amber">고시 제2024-879호 반영</span>
        </div>
        <div class="sb-sim-body split">
          <div class="sb-sim-controls">
            <div class="sb-slider-row"><label><span>설계기준강도 fck</span><span class="mono" id="cc-fck">${st.fck} MPa</span></label><input type="range" min="18" max="50" step="3" value="${st.fck}" data-k="fck" /></div>
            <div class="sb-slider-row"><label><span>예상평균기온 T</span><span class="mono" id="cc-temp">${st.temp} ℃</span></label><input type="range" min="-5" max="28" step="1" value="${st.temp}" data-k="temp" /></div>
            <div class="sb-slider-row"><label><span>단위수량 W (≤185)</span><span class="mono" id="cc-water">${st.water} kg/m³</span></label><input type="range" min="150" max="205" step="5" value="${st.water}" data-k="water" /></div>
            <div class="sb-slider-row"><label><span>염화물 이온량 (≤0.30)</span><span class="mono" id="cc-cl">${st.cl.toFixed(2)} kg/m³</span></label><input type="range" min="0.05" max="0.50" step="0.05" value="${st.cl}" data-k="cl" /></div>
            <div class="sb-slider-row"><label><span>시간당 강우량</span><span class="mono" id="cc-rain">${st.rain.toFixed(1)} mm/hr</span></label><input type="range" min="0" max="6" step="0.5" value="${st.rain}" data-k="rain" /></div>
          </div>
          <div>
            <div class="sb-sim-view" id="cc-svg"></div>
            <div class="sb-sim-readout" id="cc-out"></div>
          </div>
        </div>
      </div>
    `;
    function render() {
      // KCS 14 20 40: T <= 4C -> +9 MPa, 4 < T <= 8 -> +6 MPa, 8 < T <= 15 -> +3 MPa, >15 -> 0
      const dT = st.temp <= 4 ? 9 : (st.temp <= 8 ? 6 : (st.temp <= 15 ? 3 : 0));
      const fcr = st.fck + dT;
      const wOk = st.water <= 185;
      const clOk = st.cl <= 0.30;
      const rainStatus = st.rain === 0 ? '정상 타설' : (st.rain >= 3 ? '타설 금지 (≥3mm/hr)' : '사전 승인·수분차단 필수');
      const rainColor = st.rain === 0 ? 'var(--green)' : (st.rain >= 3 ? 'var(--red)' : 'var(--amber)');

      const barMax = 65;
      const wFck = (st.fck / barMax) * 320;
      const wDt = (dT / barMax) * 320;
      container.querySelector('#cc-svg').innerHTML = `
        <svg viewBox="0 0 460 135" width="100%" style="display:block">
          <text x="12" y="24" font-size="11.5" font-weight="700" fill="var(--text)">배합강도 구성 (fcr = fck + 기온보정강도 ΔT)</text>
          <rect x="12" y="38" width="${wFck}" height="28" rx="4" fill="var(--accent-2)" />
          <text x="${12 + wFck / 2}" y="56" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">fck ${st.fck}</text>
          ${dT > 0 ? `<rect x="${12 + wFck + 2}" y="38" width="${wDt}" height="28" rx="4" fill="var(--accent)" /><text x="${12 + wFck + 2 + wDt / 2}" y="56" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">+${dT}</text>` : ''}
          <text x="${12 + wFck + wDt + 12}" y="56" font-size="12" font-family="var(--font-mono)" font-weight="800" fill="var(--text)">= ${fcr} MPa</text>
          <text x="12" y="96" font-size="11" fill="var(--muted)">• ${st.temp <= 4 ? '일평균기온 4℃ 이하: 한중콘크리트 적용 (+9 MPa 보정·초기동해 방지·현장양생공시체 5MPa 확인)' : '일반/저온 기온 구간 (10℃ 이상 타설온도·현장양생공시체 관리)'}</text>
          <text x="12" y="116" font-size="11" fill="${rainColor}" font-weight="700">• 강우 판정(${st.rain.toFixed(1)} mm/hr): ${rainStatus}</text>
        </svg>
      `;
      container.querySelector('#cc-out').innerHTML = `
        <div class="sb-kpi"><div class="sb-kpi-label">기온보정강도 ΔT</div><div class="sb-kpi-val" style="color:var(--accent)">+${dT} MPa</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">단위수량 (≤185)</div><div class="sb-kpi-val" style="color:${wOk?'var(--green)':'var(--red)'}">${wOk?'적합':'초과'}</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">염화물 (≤0.30)</div><div class="sb-kpi-val" style="color:${clOk?'var(--green)':'var(--red)'}">${clOk?'적합':'초과'}</div></div>
      `;
    }
    container.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.k;
        st[k] = parseFloat(inp.value);
        const mapU = { fck: ' MPa', temp: ' ℃', water: ' kg/m³', cl: ' kg/m³', rain: ' mm/hr' };
        container.querySelector('#cc-' + k).textContent = (k === 'cl' ? st[k].toFixed(2) : (k === 'rain' ? st[k].toFixed(1) : st[k])) + mapU[k];
        render();
      });
    });
    render();
  }

  function mountCompaction(container) {
    const layers = {
      subbase: { name: '보조기층', maxSz: 100, pi: 6, cbr: 50, comp: 95, k30: 294.2, freq: '현장밀도 500㎥·200m마다, 평판재하 100m·500㎥마다' },
      frost: { name: '동상방지층', maxSz: 100, pi: 10, cbr: 10, comp: 95, k30: 294.2, freq: '0.08mm 통과 8%↓, 현장밀도 500㎥·200m마다' },
      subgrade: { name: '노상', maxSz: 100, pi: 10, cbr: 10, comp: 95, k30: 196.1, freq: '현장밀도 1,000㎥·400m마다, 프루프롤링 전구간 3회↑' },
      backfill: { name: '구조물 뒷채움', maxSz: 100, pi: 6, cbr: 30, comp: 95, k30: 294.2, freq: '독립 3층마다 / 연속 3층·50m / 관로 3층·100m' },
      body: { name: '노체(일반쌓기)', maxSz: 300, pi: 99, cbr: 2.5, comp: 90, k30: 147.1, freq: '1층 30cm, 현장밀도 2,000㎥·450m마다' },
    };
    const st = { layer: 'subbase', pi: 5, cbr: 55, comp: 96, k30: 300 };
    container.innerHTML = `
      <div class="sb-sim">
        <div class="sb-sim-head">
          <h3 class="sb-sim-title">5. 도로 토공·다짐·평판재하(K30) 품질 판정기</h3>
          <span class="sb-badge green">2026 품질관리편람 기준</span>
        </div>
        <div class="sb-sim-body split">
          <div class="sb-sim-controls">
            <div>
              <label style="font-size:0.82rem;font-weight:700;display:block;margin-bottom:4px">포장·토공 층 선택</label>
              <select id="cp-layer" class="sb-select" style="width:100%">
                ${Object.entries(layers).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}
              </select>
            </div>
            <div class="sb-slider-row"><label><span>소성지수 PI</span><span class="mono" id="cp-pi">${st.pi}</span></label><input type="range" min="0" max="20" step="1" value="${st.pi}" data-k="pi" /></div>
            <div class="sb-slider-row"><label><span>수정 CBR (%)</span><span class="mono" id="cp-cbr">${st.cbr}%</span></label><input type="range" min="2" max="80" step="1" value="${st.cbr}" data-k="cbr" /></div>
            <div class="sb-slider-row"><label><span>현장 다짐도 (%)</span><span class="mono" id="cp-comp">${st.comp}%</span></label><input type="range" min="85" max="100" step="0.5" value="${st.comp}" data-k="comp" /></div>
            <div class="sb-slider-row"><label><span>평판재하 K30 (아스팔트)</span><span class="mono" id="cp-k30">${st.k30} MN/m³</span></label><input type="range" min="100" max="350" step="5" value="${st.k30}" data-k="k30" /></div>
          </div>
          <div>
            <div class="sb-sim-view" id="cp-svg"></div>
            <div class="sb-sim-readout" id="cp-out"></div>
          </div>
        </div>
      </div>
    `;
    function render() {
      const L = layers[st.layer];
      const piOk = st.pi <= L.pi;
      const cbrOk = st.cbr >= L.cbr;
      const compOk = st.comp >= L.comp;
      const k30Ok = st.k30 >= L.k30;
      const allOk = piOk && cbrOk && compOk && k30Ok;

      const order = ['subbase', 'frost', 'subgrade', 'body'];
      const rects = order.map((k, i) => {
        const active = k === st.layer;
        return `
          <rect x="20" y="${18 + i * 28}" width="170" height="24" rx="4" fill="${active ? 'var(--accent)' : 'var(--surface)'}" stroke="var(--border)" />
          <text x="105" y="${34 + i * 28}" text-anchor="middle" font-size="11" font-weight="${active ? '800' : '600'}" fill="${active ? '#fff' : 'var(--text-2)'}">${layers[k].name}</text>
        `;
      }).join('');

      container.querySelector('#cp-svg').innerHTML = `
        <svg viewBox="0 0 460 140" width="100%" style="display:block">
          ${rects}
          <text x="210" y="34" font-size="12" font-weight="800" fill="var(--text)">${L.name} 판정 결과: <tspan fill="${allOk ? 'var(--green)' : 'var(--red)'}">${allOk ? '전 항목 합격' : '기준 미달 항목 있음'}</tspan></text>
          <text x="210" y="56" font-size="11" font-family="var(--font-mono)" fill="${piOk?'var(--green)':'var(--red)'}">• PI: ${st.pi} (기준 ≤${L.pi === 99 ? '제한없음' : L.pi})</text>
          <text x="210" y="74" font-size="11" font-family="var(--font-mono)" fill="${cbrOk?'var(--green)':'var(--red)'}">• 수정CBR: ${st.cbr}% (기준 ≥${L.cbr}%)</text>
          <text x="210" y="92" font-size="11" font-family="var(--font-mono)" fill="${compOk?'var(--green)':'var(--red)'}">• 다짐도: ${st.comp}% (기준 ≥${L.comp}%)</text>
          <text x="210" y="110" font-size="11" font-family="var(--font-mono)" fill="${k30Ok?'var(--green)':'var(--red)'}">• K30: ${st.k30} MN/m³ (기준 ≥${L.k30})</text>
          <text x="210" y="130" font-size="10" fill="var(--muted)">시험빈도: ${L.freq}</text>
        </svg>
      `;
      container.querySelector('#cp-out').innerHTML = `
        <div class="sb-kpi"><div class="sb-kpi-label">최대치수 기준</div><div class="sb-kpi-val">${L.maxSz}mm 이하</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">기준 K30</div><div class="sb-kpi-val">${L.k30} MN/m³</div></div>
        <div class="sb-kpi"><div class="sb-kpi-label">종합 판정</div><div class="sb-kpi-val" style="color:${allOk?'var(--green)':'var(--red)'}">${allOk?'합격':'재다짐 필요'}</div></div>
      `;
    }
    container.querySelector('#cp-layer').addEventListener('change', (e) => { st.layer = e.target.value; render(); });
    container.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.k;
        st[k] = parseFloat(inp.value);
        const u = k === 'cbr' || k === 'comp' ? '%' : (k === 'k30' ? ' MN/m³' : '');
        container.querySelector('#cp-' + k).textContent = st[k] + u;
        render();
      });
    });
    render();
  }

  window.CivilSimulators = {
    mountCPM, mountEarthPressure, mountExcavation, mountConcrete, mountCompaction,
  };
})();
