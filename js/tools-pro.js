// Pro offline tools & analytics (100% client-side, $0 API):
// 1. Barbell & Spinlock Dumbbell Plate Calculator + IPF SVG renderer
// 2. Auto Warm-Up Set Generator (kgStep / owned dumbbells)
// 3. Strong / Hevy / FitNotes & Garmin / Apple Health / Google Fit CSV Importers
// 4. Readiness v2 (0-100, 3d sleep debt, 28d MAD z-score, early illness check; no stress) & Weekly TDEE Auto-Tune (10d EMA)
// 5. Weekly Muscle Target Bands (customizable hypertrophy set bands + deficit highlights)
// 6. Viral 1080x1350 Workout & PR Share Card PNG (Canvas + mini SVG muscle map + Web Share / Capacitor / PNG download)
(function (root) {
  'use strict';

  const getL = () => {
    if (root && root.L) return root.L;
    if (typeof require === 'function') {
      try { return require('./logic.js'); } catch (e) { /* standalone fallback */ }
    }
    return null;
  };

  // ---------- core standalone-safe helpers ----------
  const pad2 = n => String(n).padStart(2, '0');
  const round1 = n => Math.round(n * 10) / 10;
  const round2 = n => Math.round(n * 100) / 100;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function localDate(d = new Date()) {
    const L = getL();
    return L ? L.localDate(d) : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function parseDate(s) {
    const L = getL();
    if (L) return L.parseDate(s);
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12);
  }
  function addDays(s, n) {
    const L = getL();
    if (L) return L.addDays(s, n);
    const d = parseDate(s);
    d.setDate(d.getDate() + n);
    return localDate(d);
  }
  function weekStartOf(s) {
    const L = getL();
    if (L) return L.weekStart(s);
    const d = parseDate(s);
    const wd = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - wd);
    return localDate(d);
  }
  function num(v) {
    if (v === null || v === undefined || typeof v === 'boolean') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const s = String(v).trim().replace(',', '.');
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  function median(arr) {
    const s = (arr || []).filter(x => x !== null && x !== undefined && Number.isFinite(x)).sort((a, b) => a - b);
    if (!s.length) return null;
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function fmtCleanNum(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '0';
    const r = round1(n);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  }
  function isDumbbellExercise(name, exOrMeta) {
    const L = getL();
    if (L && typeof L.isDumbbellName === 'function') return L.isDumbbellName(name, exOrMeta);
    if (exOrMeta && typeof exOrMeta === 'object') {
      if (exOrMeta.loadMode === 'per_side_db' || exOrMeta.equipment === 'dumbbell') return true;
      if (exOrMeta.loadMode && exOrMeta.loadMode !== 'per_side_db') return false;
      if (exOrMeta.equipment && exOrMeta.equipment !== 'dumbbell') return false;
    }
    const s = String(name || '');
    if (/\b(barbell|machine|cable|smith|pec\s*deck|ez[- ]?bar|band|kettlebell|máy|tạ đòn|cáp|dây)\b/i.test(s)) return false;
    return /\bDB\b|dumbbell|tạ đơn|goblet/i.test(s);
  }

  // =========================================================================
  // 1. BARBELL & SPINLOCK DUMBBELL PLATE CALCULATOR + IPF COLOR-CODED SVG
  // =========================================================================

  const BAR_TYPES = {
    olympic:  { id: 'olympic',  kg: 20, sides: 2, labelVi: 'Olympic 20kg',          labelEn: 'Olympic Bar 20kg',   shortVi: '20kg' },
    womens:   { id: 'womens',   kg: 15, sides: 2, labelVi: 'Thanh Nữ 15kg',         labelEn: "Women's Bar 15kg",   shortVi: '15kg' },
    ez:       { id: 'ez',       kg: 10, sides: 2, labelVi: 'Thanh EZ 10kg',         labelEn: 'EZ-Bar 10kg',        shortVi: '10kg' },
    smith:    { id: 'smith',    kg: 0,  sides: 2, labelVi: 'Máy Smith 0kg',         labelEn: 'Smith Machine 0kg',  shortVi: '0kg' },
    spinlock: { id: 'spinlock', kg: 2,  sides: 2, labelVi: 'Đòn tạ đơn 2kg',        labelEn: 'Spinlock DB 2kg',    shortVi: 'DB 2kg' },
  };

  const BAR_ALIASES = {
    'olympic': 'olympic', 'mens': 'olympic', 'standard': 'olympic', 'barbell': 'olympic', '20': 'olympic', '20kg': 'olympic',
    'womens': 'womens', 'women': 'womens', 'female': 'womens', '15': 'womens', '15kg': 'womens',
    'ez': 'ez', 'ezbar': 'ez', 'ez-bar': 'ez', 'curl': 'ez', '10': 'ez', '10kg': 'ez',
    'smith': 'smith', 'sled': 'smith', '0': 'smith', '0kg': 'smith',
    'spinlock': 'spinlock', 'dumbbell': 'spinlock', 'db': 'spinlock', 'handle': 'spinlock', '2': 'spinlock', '2kg': 'spinlock',
  };

  // Authentic IPF competition plate colors + home spinlock fractional/change plates
  const PLATE_SPECS = {
    25:   { kg: 25,   color: '#ef4444', rim: '#991b1b', text: '#ffffff', h: 112, w: 20 },
    20:   { kg: 20,   color: '#2563eb', rim: '#1d4ed8', text: '#ffffff', h: 112, w: 18 },
    15:   { kg: 15,   color: '#eab308', rim: '#a16207', text: '#0b0d10', h: 98,  w: 16 },
    10:   { kg: 10,   color: '#16a34a', rim: '#15803d', text: '#ffffff', h: 86,  w: 15 },
    5:    { kg: 5,    color: '#f8fafc', rim: '#94a3b8', text: '#0b0d10', h: 70,  w: 12 },
    3:    { kg: 3,    color: '#f59e0b', rim: '#b45309', text: '#0b0d10', h: 60,  w: 11 },
    2.5:  { kg: 2.5,  color: '#334155', rim: '#64748b', text: '#eef1f5', h: 58,  w: 11 },
    2:    { kg: 2,    color: '#38bdf8', rim: '#0284c7', text: '#0b0d10', h: 53,  w: 10 },
    1.5:  { kg: 1.5,  color: '#facc15', rim: '#ca8a04', text: '#0b0d10', h: 49,  w: 9 },
    1.25: { kg: 1.25, color: '#cbd5e1', rim: '#64748b', text: '#0b0d10', h: 46,  w: 9 },
    1:    { kg: 1,    color: '#4ade80', rim: '#16a34a', text: '#0b0d10', h: 42,  w: 8 },
    0.5:  { kg: 0.5,  color: '#e2e8f0', rim: '#94a3b8', text: '#0b0d10', h: 38,  w: 7 },
    0.25: { kg: 0.25, color: '#94a3b8', rim: '#475569', text: '#0b0d10', h: 34,  w: 6 },
  };

  const DEFAULT_BARBELL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
  const DEFAULT_SPINLOCK_PLATES = [10, 5, 3, 2.5, 2, 1.25, 0.5];

  function plateSpecFor(kg) {
    if (PLATE_SPECS[kg]) return PLATE_SPECS[kg];
    const h = clamp(Math.round(38 + Math.sqrt(Math.max(0.25, kg)) * 15), 34, 114);
    const w = clamp(Math.round(7 + Math.sqrt(Math.max(0.25, kg)) * 2.6), 6, 22);
    return { kg, color: '#475569', rim: '#94a3b8', text: '#eef1f5', h, w };
  }

  function resolveBar(barInput, opts) {
    if (barInput && typeof barInput === 'object' && !Array.isArray(barInput)) {
      if (barInput.bar !== undefined || barInput.barType !== undefined || barInput.barKg !== undefined) {
        return resolveBar(barInput.bar ?? barInput.barType ?? barInput.barKg ?? 'olympic', barInput);
      }
    }
    if (typeof barInput === 'number' && Number.isFinite(barInput)) {
      const k = BAR_ALIASES[String(barInput)];
      if (k) return BAR_TYPES[k];
      return { id: 'custom', kg: Math.max(0, barInput), sides: 2, labelVi: `Thanh ${barInput}kg`, labelEn: `${barInput}kg Bar`, shortVi: `${barInput}kg` };
    }
    if (typeof barInput === 'string') {
      const clean = barInput.trim().toLowerCase();
      if (BAR_ALIASES[clean]) return BAR_TYPES[BAR_ALIASES[clean]];
      const n = num(clean.replace(/kg$/i, ''));
      if (n !== null && n >= 0) return resolveBar(n, opts);
    }
    if (opts && opts.barKg !== undefined && num(opts.barKg) !== null) return resolveBar(num(opts.barKg), null);
    return BAR_TYPES.olympic;
  }

  // Normalize owned plate inventory into { [plateKg]: totalOwnedCount }
  function normalizeInventory(inv) {
    if (!inv) return null;
    const out = {};
    if (Array.isArray(inv)) {
      // Either [{ kg: 10, count: 10 }, ...] or flat list of owned plates [10, 10, 5, 5, ...]
      if (inv.length && typeof inv[0] === 'object' && inv[0] !== null) {
        for (const row of inv) {
          const k = num(row.kg ?? row.weight), c = num(row.count ?? row.qty);
          if (k > 0 && c >= 0) out[k] = (out[k] || 0) + Math.floor(c);
        }
      } else {
        for (const v of inv) {
          const k = num(v);
          if (k > 0) out[k] = (out[k] || 0) + 1;
        }
      }
    } else if (typeof inv === 'object') {
      for (const [kRaw, cRaw] of Object.entries(inv)) {
        const k = num(kRaw), c = num(cRaw);
        if (k > 0 && c >= 0) out[k] = Math.floor(c);
      }
    }
    return Object.keys(out).length ? out : null;
  }

  // Exact-first, fewest-plates, IPF heaviest-first bounded solver per sleeve
  function solvePlatesPerSide(targetPerSideKg, plateList, maxPerSideMap) {
    if (!(targetPerSideKg > 0) || !plateList.length) return { plates: [], actualPerSide: 0, nextUpPerSide: null };
    const sorted = [...new Set(plateList.map(num).filter(v => v > 0))].sort((a, b) => b - a);
    if (!sorted.length) return { plates: [], actualPerSide: 0, nextUpPerSide: null };

    // Peel large multiples if target is huge (> 150kg per side) and top plate is unlimited
    const prefix = [];
    let remTarget = targetPerSideKg;
    const biggest = sorted[0];
    if (!maxPerSideMap && remTarget > 150 && biggest >= 10) {
      const peel = Math.floor((remTarget - 100) / biggest);
      for (let i = 0; i < peel; i++) prefix.push(biggest);
      remTarget = round2(remTarget - peel * biggest);
    }

    const fineScale = sorted.some(p => Math.abs(Math.round(p * 20) - p * 20) > 1e-6) || Math.abs(Math.round(remTarget * 20) - remTarget * 20) > 1e-6;
    const SCALE = fineScale ? 100 : 20;
    const targetU = Math.round(remTarget * SCALE);
    const maxPlateU = Math.round(sorted[0] * SCALE);
    const limitU = targetU + maxPlateU;
    const dp = new Array(limitU + 1).fill(null);
    dp[0] = [];

    const isBetter = (cand, cur) => {
      if (!cur) return true;
      if (cand.length !== cur.length) return cand.length < cur.length;
      for (let i = 0; i < cand.length; i++) {
        if (cand[i] !== cur[i]) return cand[i] > cur[i];
      }
      return false;
    };

    for (const p of sorted) {
      const u = Math.round(p * SCALE);
      if (u <= 0) continue;
      const cap = maxPerSideMap ? (maxPerSideMap[p] || 0) : (Math.ceil(limitU / u) + 1);
      if (cap <= 0) continue;
      for (let w = limitU - u; w >= 0; w--) {
        const base = dp[w];
        if (!base) continue;
        for (let c = 1; c <= cap; c++) {
          const nw = w + c * u;
          if (nw > limitU) break;
          const cand = base.concat(Array(c).fill(p));
          if (isBetter(cand, dp[nw])) dp[nw] = cand;
        }
      }
    }

    let bestU = 0;
    for (let w = Math.min(targetU, limitU); w >= 0; w--) {
      if (dp[w]) { bestU = w; break; }
    }
    let nextU = null;
    if (bestU < targetU) {
      for (let w = targetU + 1; w <= limitU; w++) {
        if (dp[w]) { nextU = w; break; }
      }
    }
    const chosen = prefix.concat(dp[bestU] || []);
    const prefixKg = prefix.reduce((a, b) => a + b, 0);
    return {
      plates: chosen,
      actualPerSide: round2(prefixKg + bestU / SCALE),
      nextUpPerSide: nextU !== null ? round2(prefixKg + nextU / SCALE) : null,
    };
  }

  function renderPlateSVG(result, opts = {}) {
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const plates = (result && result.platesPerSide) || [];
    const isSpin = result && result.barType === 'spinlock';
    const H = 136;
    const totalThickness = plates.reduce((s, kg) => s + plateSpecFor(kg).w + 3, 0);
    const W = Math.max(300, Math.min(540, 118 + totalThickness + 52));
    const cy = H / 2;

    let body = '';
    // Subtle dark platform backdrop
    body += `<rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="#0f1318" stroke="#272c35"/>`;

    // Left grip shaft + collar shoulder + loadable sleeve
    const shaftEnd = isSpin ? 54 : 62;
    const collarW = isSpin ? 10 : 14;
    const sleeveX = shaftEnd + collarW;
    const sleeveLen = W - sleeveX - 18;
    const shaftH = isSpin ? 10 : 12;
    const sleeveH = isSpin ? 12 : 18;

    // Knurled shaft
    body += `<rect x="10" y="${cy - shaftH / 2}" width="${shaftEnd - 10}" height="${shaftH}" rx="3" fill="#64748b"/>`;
    body += `<line x1="16" y1="${cy - shaftH / 2 + 2}" x2="${shaftEnd - 4}" y2="${cy - shaftH / 2 + 2}" stroke="#cbd5e1" stroke-width="1.2" opacity=".45"/>`;
    // Inner collar stop
    body += `<rect x="${shaftEnd}" y="${cy - 18}" width="${collarW}" height="36" rx="3" fill="#94a3b8" stroke="#475569"/>`;
    // Sleeve
    body += `<rect x="${sleeveX}" y="${cy - sleeveH / 2}" width="${sleeveLen}" height="${sleeveH}" rx="4" fill="#475569"/>`;
    body += `<rect x="${sleeveX}" y="${cy - sleeveH / 2 + 2}" width="${sleeveLen}" height="3" rx="1.5" fill="#94a3b8" opacity=".45"/>`;
    if (isSpin) {
      // Spinlock thread ridges along exposed sleeve
      for (let tx = sleeveX + 6; tx < sleeveX + sleeveLen - 6; tx += 6) {
        body += `<line x1="${tx}" y1="${cy - sleeveH / 2}" x2="${tx}" y2="${cy + sleeveH / 2}" stroke="#1e293b" stroke-width="1" opacity=".55"/>`;
      }
    }

    // Stack IPF color-coded plates inside-out
    let x = sleeveX + 4;
    for (const kg of plates) {
      const sp = plateSpecFor(kg);
      const py = cy - sp.h / 2;
      body += `<rect x="${x}" y="${py}" width="${sp.w}" height="${sp.h}" rx="3.5" fill="${sp.color}" stroke="${sp.rim}" stroke-width="1.4"/>`;
      body += `<rect x="${x + 1.5}" y="${py + 3}" width="2" height="${sp.h - 6}" rx="1" fill="#ffffff" opacity=".24"/>`;
      const label = String(kg);
      const fontSize = label.length >= 4 ? 7.2 : label.length === 3 ? 8.2 : 9.5;
      if (sp.w >= 12 && label.length <= 2) {
        body += `<text x="${(x + sp.w / 2).toFixed(1)}" y="${(cy + 3.2).toFixed(1)}" text-anchor="middle" fill="${sp.text}" font-size="${fontSize}" font-weight="800" font-family="system-ui,-apple-system,sans-serif">${esc(label)}</text>`;
      } else {
        const cxp = (x + sp.w / 2).toFixed(1);
        body += `<text x="${cxp}" y="${cy.toFixed(1)}" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${cxp} ${cy.toFixed(1)})" fill="${sp.text}" font-size="${fontSize}" font-weight="800" font-family="system-ui,-apple-system,sans-serif">${esc(label)}</text>`;
      }
      x += sp.w + 3;
    }

    // Spinlock star-collar nut when spinlock handle is selected and plates are loaded
    if (isSpin && plates.length) {
      body += `<rect x="${x}" y="${cy - 15}" width="9" height="30" rx="2.5" fill="#d4ff3a" stroke="#65a30d" stroke-width="1.2"/>`;
    }

    if (!plates.length) {
      const emptyTxt = isSpin
        ? (lang === 'en' ? `DB handle (${result.barKg}kg) / no plates` : `Tay cầm DB ${result.barKg}kg (không lắp bánh)`)
        : (lang === 'en' ? 'Empty bar / no plates needed' : 'Chỉ dùng thanh đòn (không lắp bánh tạ)');
      body += `<text x="${(sleeveX + sleeveLen / 2).toFixed(1)}" y="${(cy - 18).toFixed(1)}" text-anchor="middle" fill="#8d95a3" font-size="11" font-weight="600" font-family="system-ui,-apple-system,sans-serif">${esc(emptyTxt)}</text>`;
    }

    // Corner badge: bar + per-side weight
    const sideLabel = lang === 'en' ? `${fmtCleanNum(result ? result.perSideKg : 0)} kg / side` : `${fmtCleanNum(result ? result.perSideKg : 0)} kg / bên`;
    body += `<text x="12" y="18" fill="#8d95a3" font-size="10.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">${esc(result ? (lang === 'en' ? result.barLabelEn : result.barName) : '')}</text>`;
    body += `<text x="${W - 12}" y="18" text-anchor="end" fill="#d4ff3a" font-size="11" font-weight="800" font-family="system-ui,-apple-system,sans-serif">${esc(sideLabel)}</text>`;

    const aria = lang === 'en' ? 'IPF plate loading per side' : 'Sơ đồ lắp bánh tạ mỗi bên';
    return `<svg class="chart plate-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${body}</svg>`;
  }

  function calcPlates(targetKg, barOrOptions = 'olympic', extraOptions = {}) {
    let tKg = targetKg;
    let opts = Object.assign({}, extraOptions || {});
    let barArg = barOrOptions;

    if (targetKg && typeof targetKg === 'object') {
      opts = Object.assign({}, targetKg, extraOptions || {});
      tKg = opts.targetKg ?? opts.kg ?? opts.weight ?? 0;
      barArg = opts.bar ?? opts.barType ?? opts.barKg ?? 'olympic';
    } else if (barOrOptions && typeof barOrOptions === 'object' && !Array.isArray(barOrOptions)) {
      opts = Object.assign({}, barOrOptions, extraOptions || {});
      barArg = opts.bar ?? opts.barType ?? opts.barKg ?? 'olympic';
    }

    const bar = resolveBar(barArg, opts);
    const reqKg = Math.max(0, num(tKg) || 0);
    const collarKg = Math.max(0, num(opts.collarKg) || 0);
    const pair = !!(opts.pair && bar.id === 'spinlock');
    const lang = opts.lang === 'en' ? 'en' : 'vi';

    // Resolve owned plate inventory if supplied on opts or db.settings
    const dbSettings = (opts.db && opts.db.settings) || {};
    const inv = normalizeInventory(opts.inventory || opts.ownedPlates || dbSettings.plateInventory || (bar.id === 'spinlock' ? dbSettings.spinlockPlates : null));
    const sleevesNeeded = pair ? 4 : bar.sides;

    let plateList = Array.isArray(opts.plates) && opts.plates.length
      ? opts.plates.map(num).filter(v => v > 0)
      : inv
        ? Object.keys(inv).map(Number).filter(v => v > 0)
        : Array.isArray(dbSettings.plates) && dbSettings.plates.length && bar.id !== 'spinlock'
          ? dbSettings.plates.map(num).filter(v => v > 0)
          : (bar.id === 'spinlock' ? DEFAULT_SPINLOCK_PLATES : DEFAULT_BARBELL_PLATES);

    let maxPerSideMap = null;
    if (inv) {
      maxPerSideMap = {};
      for (const p of plateList) maxPerSideMap[p] = Math.floor((inv[p] || 0) / sleevesNeeded);
    }

    const baseKg = bar.kg + collarKg;
    const underBar = reqKg < baseKg;
    const targetPerSideKg = underBar ? 0 : round2((reqKg - baseKg) / bar.sides);
    const solved = underBar
      ? { plates: [], actualPerSide: 0, nextUpPerSide: 0 }
      : solvePlatesPerSide(targetPerSideKg, plateList, maxPerSideMap);

    const actualKg = round2(baseKg + solved.actualPerSide * bar.sides);
    const remainderKg = round2(reqKg - actualKg);
    const exact = !underBar && Math.abs(remainderKg) < 1e-6;
    const nextUpKg = solved.nextUpPerSide !== null ? round2(baseKg + solved.nextUpPerSide * bar.sides) : null;

    // Aggregate per-side counts in inside-out order
    const grouped = [];
    for (const kg of solved.plates) {
      const last = grouped[grouped.length - 1];
      if (last && last.kg === kg) last.count++;
      else {
        const sp = plateSpecFor(kg);
        grouped.push({ kg, count: 1, color: sp.color, rim: sp.rim, text: sp.text });
      }
    }

    const res = {
      targetKg: reqKg,
      actualKg,
      nextUpKg,
      barType: bar.id,
      barName: lang === 'en' ? bar.labelEn : bar.labelVi,
      barLabelVi: bar.labelVi,
      barLabelEn: bar.labelEn,
      barKg: bar.kg,
      collarKg,
      sides: bar.sides,
      pair,
      targetPerSideKg,
      perSideKg: solved.actualPerSide,
      platesPerSide: solved.plates,
      plateCountsPerSide: grouped,
      totalPlates: solved.plates.length * sleevesNeeded,
      remainderKg,
      exact,
      underBar,
      availablePlates: [...new Set(plateList)].sort((a, b) => b - a),
      svg: '',
    };
    res.svg = renderPlateSVG(res, { lang });
    return res;
  }

  function renderPlateModalHTML(targetKg = 60, options = {}) {
    const lang = options.lang === 'en' ? 'en' : 'vi';
    const res = calcPlates(targetKg, options);
    const step = res.barType === 'spinlock' ? 1 : 2.5;
    const barsOrder = ['olympic', 'womens', 'ez', 'smith', 'spinlock'];
    const allCandidatePlates = res.barType === 'spinlock'
      ? [15, 10, 5, 3, 2.5, 2, 1.25, 0.5]
      : [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
    const activeSet = new Set(res.availablePlates);

    const barChips = barsOrder.map(id => {
      const b = BAR_TYPES[id];
      const on = res.barType === id ? 'on' : '';
      return `<button type="button" class="chip ${on}" data-act="plateBar" data-bar="${id}">${esc(lang === 'en' ? b.labelEn : b.labelVi)}</button>`;
    }).join('');

    const plateChips = allCandidatePlates.map(kg => {
      const sp = plateSpecFor(kg);
      const on = activeSet.has(kg);
      return `<button type="button" class="chip ${on ? 'on' : ''}" data-act="plateToggle" data-kg="${kg}"><span style="width:9px;height:9px;border-radius:50%;background:${sp.color};border:1px solid ${sp.rim};display:inline-block"></span>${kg}kg</button>`;
    }).join('');

    const badges = res.plateCountsPerSide.length
      ? res.plateCountsPerSide.map(g => `<span class="badge" style="background:${g.color};color:${g.text};border:1px solid ${g.rim};font-size:12.5px;padding:4px 10px">${g.count} × ${g.kg}kg</span>`).join(' ')
      : `<span class="small muted">${lang === 'en' ? 'No plates needed' : 'Không cần lắp thêm bánh tạ'}</span>`;

    let warn = '';
    if (res.underBar) {
      warn = `<div class="notice" style="margin-top:10px;margin-bottom:0">${lang === 'en'
        ? `Target (${res.targetKg}kg) is lighter than ${res.barLabelEn} (${res.barKg}kg).`
        : `Mức tạ mục tiêu (${res.targetKg}kg) nhẹ hơn ${res.barLabelVi} (${res.barKg}kg).`}</div>`;
    } else if (!res.exact) {
      warn = `<div class="notice" style="margin-top:10px;margin-bottom:0">${lang === 'en'
        ? `Closest match: <b>${res.actualKg}kg</b> (short by ${fmtCleanNum(res.remainderKg)}kg)${res.nextUpKg ? ` · next up: <b>${res.nextUpKg}kg</b>` : ''}.`
        : `Gần nhất lắp được: <b>${res.actualKg}kg</b> (thiếu ${fmtCleanNum(res.remainderKg)}kg)${res.nextUpKg ? ` · mức trên: <b>${res.nextUpKg}kg</b>` : ''}.`}</div>`;
    }

    const pairNote = res.barType === 'spinlock'
      ? `<div class="tiny muted" style="margin-top:8px">${lang === 'en'
        ? `Per single dumbbell (${res.barKg}kg handle + 2 × ${fmtCleanNum(res.perSideKg)}kg). Double plate counts for a pair.`
        : `Tính cho 1 quả tạ đơn (đòn + khoá ${res.barKg}kg + 2 bên × ${fmtCleanNum(res.perSideKg)}kg). Nếu lắp 1 cặp 2 tay cần nhân đôi số bánh.`}</div>`
      : '';

    return `<div class="plate-modal" data-bar-type="${esc(res.barType)}" data-target-kg="${res.targetKg}">
      <div class="card">
        <label class="f">${lang === 'en' ? 'Bar / Handle' : 'Loại thanh đòn / tay cầm'}</label>
        <div class="chips" style="margin-bottom:12px">${barChips}</div>
        <label class="f">${lang === 'en' ? (res.barType === 'spinlock' ? 'Target per dumbbell (kg)' : 'Target total weight (kg)') : (res.barType === 'spinlock' ? 'Mục tiêu mỗi quả tạ đơn (kg)' : 'Tổng mức tạ mục tiêu (kg)')}</label>
        <div class="row" style="gap:8px;margin-bottom:12px">
          <button type="button" class="btn sm" data-act="plateStep" data-d="${-step}">−${step}</button>
          <input class="inp num" id="plateTargetKg" inputmode="decimal" value="${res.targetKg}" style="text-align:center;font-weight:800;font-size:20px;flex:1">
          <button type="button" class="btn sm" data-act="plateStep" data-d="${step}">+${step}</button>
        </div>
        ${res.svg}
        <div class="between" style="margin-top:12px">
          <span class="small muted">${lang === 'en' ? 'Load per side' : 'Lắp mỗi bên'}</span>
          <b class="num" style="color:var(--acc);font-size:17px">${fmtCleanNum(res.perSideKg)} kg</b>
        </div>
        <div class="row wrap" style="gap:6px;margin-top:8px">${badges}</div>
        ${pairNote}
        ${warn}
      </div>
      <div class="card">
        <label class="f">${lang === 'en' ? 'Available plates (kg)' : 'Bánh tạ sẵn có (kg)'}</label>
        <div class="row wrap" style="gap:6px">${plateChips}</div>
      </div>
    </div>`;
  }

  // =========================================================================
  // 2. AUTO WARM-UP SET GENERATOR
  // =========================================================================

  function snapToStep(kg, step) {
    const s = step > 0 ? step : 2.5;
    return round2(Math.round(kg / s) * s);
  }

  function snapToOwnedDumbbell(desiredKg, ownedSorted, workKg) {
    const candidates = ownedSorted.filter(k => k > 0 && k < workKg);
    if (!candidates.length) return null;
    let best = candidates[0];
    let bestDiff = Math.abs(best - desiredKg);
    for (const k of candidates) {
      const diff = Math.abs(k - desiredKg);
      if (diff < bestDiff - 1e-6 || (Math.abs(diff - bestDiff) <= 1e-6 && k < best)) {
        best = k;
        bestDiff = diff;
      }
    }
    return best;
  }

  /**
   * Generates progressive warm-up sets:
   *   1) Bar / 40% x 8
   *   2) 60% x 5
   *   3) 80% x 2
   * Rounded to `kgStep` OR snapped to `db.settings.dumbbells` (or `options.dumbbells`).
   */
  function generateWarmups(workKg, workReps = 8, options = {}) {
    const wKg = num(workKg);
    if (!wKg || wKg <= 0) return [];
    const opts = options || {};
    const db = opts.db || null;
    const settings = (db && db.settings) || {};
    const exName = opts.exerciseName || (opts.item && opts.item.name) || (opts.exercise && opts.exercise.name) || '';
    const exType = opts.type || (opts.item && opts.item.type) || (opts.exercise && opts.exercise.type) || 'weight';
    if (exType === 'cardio' || exType === 'info' || exType === 'band' || exType === 'timed') return [];

    // Determine if dumbbell snapping applies
    const explicitDbs = Array.isArray(opts.dumbbells) ? opts.dumbbells : null;
    const dbOwned = explicitDbs || (Array.isArray(settings.dumbbells) ? settings.dumbbells : []);
    const ownedSorted = dbOwned.map(num).filter(v => v > 0).sort((a, b) => a - b);
    const isDb = opts.isDumbbell !== undefined
      ? !!opts.isDumbbell
      : (opts.bar === 'spinlock' || exType === 'unilateral' || isDumbbellExercise(exName) || !!explicitDbs);
    const useDbSnap = isDb && ownedSorted.length > 0;

    // Resolve bar minimum & step increment
    let barKg = 20;
    if (opts.barKg !== undefined && num(opts.barKg) !== null) barKg = Math.max(0, num(opts.barKg));
    else if (opts.bar !== undefined) barKg = resolveBar(opts.bar, opts).kg;
    else if (isDb) barKg = 0;

    if (!isDb && barKg > 0 && wKg <= barKg) return [];

    const kgStep = num(opts.kgStep) || num(settings.kgStep) || (isDb ? 1 : 2.5);
    const wReps = Math.max(1, num(workReps) || 8);

    const stages = Array.isArray(opts.scheme) && opts.scheme.length
      ? opts.scheme
      : [
          { pct: 0.40, reps: 8, rest: 45, useBarFloor: true },
          { pct: 0.60, reps: 5, rest: 60, useBarFloor: false },
          { pct: 0.80, reps: 2, rest: 90, useBarFloor: false },
        ];

    const out = [];
    // Optional empty-bar primer for heavy barbell lifts (> 75kg) when explicitly enabled
    if (opts.includeEmptyBar && !useDbSnap && barKg > 0 && wKg * 0.40 >= barKg + kgStep * 2) {
      out.push({ kg: barKg, reps: 10, warmup: true, done: false, pct: Math.round((barKg / wKg) * 100), rest: 45 });
    }

    for (const st of stages) {
      const raw = wKg * st.pct;
      let kg = null;
      if (useDbSnap) {
        kg = snapToOwnedDumbbell(raw, ownedSorted, wKg);
      } else {
        const snapped = snapToStep(raw, kgStep);
        kg = barKg > 0 ? Math.max(barKg, snapped) : Math.max(kgStep, snapped);
      }
      if (kg === null || !(kg > 0) || kg >= wKg) continue;
      // Avoid duplicate warm-up weights; keep strictly ascending weights
      const prev = out[out.length - 1];
      if (prev && kg <= prev.kg) {
        if (useDbSnap) {
          const nextDb = ownedSorted.find(k => k > prev.kg && k < wKg);
          if (!nextDb || nextDb > raw * 1.25) continue;
          kg = nextDb;
        } else {
          continue;
        }
      }
      const setObj = {
        kg,
        reps: st.reps,
        warmup: true,
        done: false,
        pct: Math.round((kg / wKg) * 100),
        rest: st.rest || 60,
        targetWorkReps: wReps,
      };
      if (exType === 'unilateral') setObj.repsB = st.reps;
      out.push(setObj);
    }
    return out;
  }

  // =========================================================================
  // 3. EXTERNAL CSV IMPORTERS (STRONG / HEVY / FITNOTES & GARMIN / APPLE / GFIT)
  // =========================================================================

  function detectDelimiter(headerLine) {
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let inQ = false;
    for (let i = 0; i < headerLine.length; i++) {
      const ch = headerLine[i];
      if (ch === '"') {
        if (inQ && headerLine[i + 1] === '"') i++;
        else inQ = !inQ;
      } else if (!inQ && counts[ch] !== undefined) {
        counts[ch]++;
      }
    }
    if (counts['\t'] > counts[','] && counts['\t'] >= counts[';']) return '\t';
    if (counts[';'] > counts[',']) return ';';
    return ',';
  }

  function parseCSV(csvText) {
    if (!csvText || typeof csvText !== 'string') return { headers: [], rows: [], delimiter: ',' };
    const text = csvText.replace(/^\uFEFF/, '');
    const rawLines = [];
    // Split into logical CSV records respecting multiline quotes
    let cur = '';
    let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        cur += ch;
        if (inQ && text[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (!inQ && (ch === '\n' || ch === '\r')) {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        if (cur.trim()) rawLines.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) rawLines.push(cur);
    if (!rawLines.length) return { headers: [], rows: [], delimiter: ',' };

    const splitRow = (line, delim) => {
      const cells = [];
      let v = '', q = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (q && line[i + 1] === '"') { v += '"'; i++; }
          else q = !q;
        } else if (!q && ch === delim) {
          cells.push(v.trim());
          v = '';
        } else {
          v += ch;
        }
      }
      cells.push(v.trim());
      return cells;
    };

    // Skip single-column preamble lines (e.g. Garmin section title "Weight" or "Sleep" or "# Exported...")
    let headerIdx = 0;
    while (headerIdx < Math.min(5, rawLines.length - 1)) {
      const line = rawLines[headerIdx].trim();
      if (line.startsWith('#')) { headerIdx++; continue; }
      const d = detectDelimiter(line);
      const cells = splitRow(line, d);
      const dNext = detectDelimiter(rawLines[headerIdx + 1]);
      const nextCells = splitRow(rawLines[headerIdx + 1], dNext);
      if (cells.length <= 1 && nextCells.length >= 2) { headerIdx++; continue; }
      break;
    }

    const FORBIDDEN_CSV_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
    const delimiter = detectDelimiter(rawLines[headerIdx]);
    const rawHeaders = splitRow(rawLines[headerIdx], delimiter).map(h => h.replace(/^\uFEFF/, '').trim());
    const headers = rawHeaders.filter(h => !FORBIDDEN_CSV_KEYS.has(h));
    const rows = [];
    for (let i = headerIdx + 1; i < rawLines.length; i++) {
      const vals = splitRow(rawLines[i], delimiter);
      if (vals.every(c => c === '')) continue;
      const obj = Object.create(null);
      rawHeaders.forEach((h, k) => {
        if (!h || FORBIDDEN_CSV_KEYS.has(h)) return;
        obj[h] = vals[k] !== undefined ? vals[k] : '';
      });
      obj.__cells = vals;
      rows.push(obj);
    }
    return { headers, rows, delimiter };
  }

  const MONTHS_EN = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

  function parseFlexibleDateTime(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    if (!s) return null;

    // 1) ISO or YYYY-MM-DD[ HH:MM[:SS]] or YYYY/MM/DD
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) {
      const y = +m[1], mo = +m[2], d = +m[3];
      const hh = m[4] !== undefined ? +m[4] : 12, mm = m[5] !== undefined ? +m[5] : 0, ss = m[6] !== undefined ? +m[6] : 0;
      const dt = new Date(y, mo - 1, d, hh, mm, ss);
      return { date: `${y}-${pad2(mo)}-${pad2(d)}`, iso: m[4] !== undefined ? dt.toISOString() : null, ms: dt.getTime() };
    }

    // 2) Hevy / Garmin: "25 Nov 2026, 18:05" or "25 Nov 2026"
    m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i);
    if (m) {
      const d = +m[1], mo = MONTHS_EN[m[2].slice(0, 3).toLowerCase()], y = +m[3];
      if (mo) {
        let hh = m[4] !== undefined ? +m[4] : 12;
        const mm = m[5] !== undefined ? +m[5] : 0, ss = m[6] !== undefined ? +m[6] : 0;
        const ap = (m[7] || '').toUpperCase();
        if (ap === 'PM' && hh < 12) hh += 12;
        if (ap === 'AM' && hh === 12) hh = 0;
        const dt = new Date(y, mo - 1, d, hh, mm, ss);
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, iso: m[4] !== undefined ? dt.toISOString() : null, ms: dt.getTime() };
      }
    }

    // 3) Garmin US: "Nov 25, 2026"
    m = s.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2}))?/i);
    if (m) {
      const mo = MONTHS_EN[m[1].slice(0, 3).toLowerCase()], d = +m[2], y = +m[3];
      if (mo) {
        const hh = m[4] !== undefined ? +m[4] : 12, mm = m[5] !== undefined ? +m[5] : 0;
        const dt = new Date(y, mo - 1, d, hh, mm, 0);
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, iso: m[4] !== undefined ? dt.toISOString() : null, ms: dt.getTime() };
      }
    }

    // 4) Slash date DD/MM/YYYY or MM/DD/YYYY
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    if (m) {
      let a = +m[1], b = +m[2], y = +m[3];
      // Disambiguate: if first > 12 -> DD/MM/YYYY; else default MM/DD/YYYY unless second > 12
      let mo = a, d = b;
      if (a > 12) { d = a; mo = b; }
      else if (b <= 12) { mo = a; d = b; }
      const dt = new Date(y, mo - 1, d, m[4] ? +m[4] : 12, m[5] ? +m[5] : 0, 0);
      return { date: `${y}-${pad2(mo)}-${pad2(d)}`, iso: m[4] ? dt.toISOString() : null, ms: dt.getTime() };
    }

    const fallback = new Date(s);
    if (!Number.isNaN(fallback.getTime())) {
      return { date: localDate(fallback), iso: fallback.toISOString(), ms: fallback.getTime() };
    }
    return null;
  }

  function parseDurationMin(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const s = String(raw).trim();
    if (!s) return null;
    // "1h 15m", "52m", "45m 30s", "90s"
    const hm = s.match(/(?:(\d+(?:\.\d+)?)\s*h(?:ours?|r|rs)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?)?/i);
    if (hm && (hm[1] || hm[2] || hm[3]) && /[hms]/i.test(s)) {
      const h = +(hm[1] || 0), m = +(hm[2] || 0), sec = +(hm[3] || 0);
      return Math.max(1, Math.round(h * 60 + m + sec / 60));
    }
    // "01:15:30" or "45:00"
    const col = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if (col) {
      if (col[3] !== undefined) return Math.max(1, Math.round(+col[1] * 60 + +col[2] + +col[3] / 60));
      return Math.max(1, Math.round(+col[1] + +col[2] / 60));
    }
    const n = num(s);
    return n !== null && n > 0 ? Math.round(n) : null;
  }

  function parseTimeSec(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const s = String(raw).trim();
    const col = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if (col) {
      return col[3] !== undefined ? (+col[1] * 3600 + +col[2] * 60 + +col[3]) : (+col[1] * 60 + +col[2]);
    }
    const n = num(s.replace(/s(?:ec(?:ond)?s?)?$/i, ''));
    return n !== null && n > 0 ? Math.round(n) : null;
  }

  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  const CATEGORY_TO_MUSCLE = {
    chest: ['Ngực', 'Tay sau', 'Vai'],
    pectorals: ['Ngực'],
    back: ['Lưng', 'Tay trước'],
    lats: ['Lưng', 'Tay trước'],
    shoulders: ['Vai'],
    delts: ['Vai'],
    biceps: ['Tay trước'],
    triceps: ['Tay sau'],
    arms: ['Tay trước', 'Tay sau'],
    legs: ['Đùi trước', 'Mông'],
    quadriceps: ['Đùi trước', 'Mông'],
    quads: ['Đùi trước', 'Mông'],
    hamstrings: ['Đùi sau', 'Mông'],
    glutes: ['Mông', 'Đùi sau'],
    calves: ['Bắp chân'],
    abs: ['Core'],
    core: ['Core'],
    abdominals: ['Core'],
    cardio: ['Cardio'],
  };

  function inferMuscles(exName, category = '') {
    const catKey = String(category || '').trim().toLowerCase();
    if (CATEGORY_TO_MUSCLE[catKey]) return [...CATEGORY_TO_MUSCLE[catKey]];
    const n = String(exName || '').toLowerCase();
    if (/run|jog|walk|treadmill|cycling|bike|row(?:ing)? machine|jump rope|elliptical|cardio|swim|hiit/i.test(n)) return ['Cardio'];
    if (/incline.*press|bench press|floor press|chest press|push[- ]?up|pec|chest fly|cable fly|dip/i.test(n)) return ['Ngực', 'Tay sau', 'Vai'];
    if (/pull[- ]?up|chin[- ]?up|lat pulldown|pulldown|row|t-bar|pullover|australian/i.test(n)) return ['Lưng', 'Tay trước'];
    if (/face pull|rear delt|reverse fly/i.test(n)) return ['Vai', 'Lưng'];
    if (/lateral raise|shoulder press|overhead press|military press|arnold press|front raise|upright row|shrug/i.test(n)) return ['Vai'];
    if (/romanian deadlift|\brdl\b|stiff[- ]leg|leg curl|hamstring|good morning|nordic/i.test(n)) return ['Đùi sau', 'Mông', 'Lưng'];
    if (/deadlift/i.test(n)) return ['Lưng', 'Đùi sau', 'Mông'];
    if (/hip thrust|glute bridge|kickback|abduction/i.test(n)) return ['Mông', 'Đùi sau'];
    if (/squat|leg press|leg extension|lunge|step[- ]?up|hack squat/i.test(n)) return ['Đùi trước', 'Mông'];
    if (/calf|calves/i.test(n)) return ['Bắp chân'];
    if (/curl|preacher|brachialis/i.test(n) && !/leg curl|nordic/i.test(n)) return ['Tay trước'];
    if (/tricep|skull\s?crusher|pushdown|pressdown|jm press|kickback/i.test(n)) return ['Tay sau'];
    if (/plank|dead bug|pallof|crunch|sit[- ]?up|leg raise|knee raise|ab wheel|hollow|core/i.test(n)) return ['Core'];
    return [];
  }

  // Canonical matcher for built-in SEED & CatalogPro exercises (only maps when movement + modality match!)
  const BUILTIN_MATCHERS = [
    { id: 'mach-assisted-pullup', re: /^(pull[- ]?up|chin[- ]?up)s?\s*\(assisted\)|^assisted\s+(pull[- ]?up|chin[- ]?up)/i },
    { id: 'mach-assisted-dip',    re: /^(chest\s+|triceps?\s+)?dips?\s*\(assisted\)|^assisted\s+(chest\s+|triceps?\s+)?dip/i },
    { id: 'bb-bench-press', re: /^(flat\s+)?(barbell\s+)?bench\s+press\s*\(barbell\)$|^(flat\s+)?barbell\s+bench\s+press$/i, mustNot: /incline|decline|close[- ]?grip|smith|machine|dumbbell/i },
    { id: 'bb-incline-bench', re: /^incline\s+(barbell\s+)?bench\s+press(\s*\(barbell\))?$/i, mustNot: /dumbbell|smith|machine/i },
    { id: 'bb-back-squat', re: /^(barbell\s+)?(back\s+)?squat\s*\(barbell\)$|^barbell\s+back\s+squat$/i },
    { id: 'bb-conventional-deadlift', re: /^(conventional\s+)?deadlift\s*\(barbell\)$|^conventional\s+deadlift$/i, mustNot: /romanian|sumo|stiff|dumbbell/i },
    { id: 'bb-overhead-press', re: /^(standing\s+)?(overhead|shoulder|military)\s+press\s*\(barbell\)$/i },
    { id: 'bb-bent-over-row', re: /^bent\s+over\s+row\s*\(barbell\)$|^barbell\s+(bent[- ]over\s+)?row$/i },
    { id: 'bb-rdl', re: /^romanian\s+deadlift\s*\(barbell\)$|^barbell\s+romanian\s+deadlift$/i },
    { id: 'strength-b-1', re: /^incline\b.*\b(db|dumbbell|bench)?\s*press(\s*\(dumbbell\))?$/i, mustNot: /barbell|smith|machine/i },
    { id: 'strength-a-0', re: /^(flat\s+)?(dumbbell|db)?\s*(bench|floor)\s+press(\s*\(dumbbell\))?$/i, mustNot: /barbell|incline|decline|machine|smith/i },
    { id: 'strength-a-1', re: /^(one[- ]arm|single[- ]arm)\s+(db|dumbbell)\s+row|^dumbbell\s+row$|^bent\s+over\s+one\s+arm\s+row\s*\(dumbbell\)$/i },
    { id: 'x-csrow',      re: /^chest[- ]supported\s+(db|dumbbell)?\s*row/i },
    { id: 'strength-a-2', re: /^goblet\s+squat/i },
    { id: 'strength-a-3', re: /^lateral\s+raise(\s*\((dumbbell|db)\))?$/i, mustNot: /machine|cable/i },
    { id: 'strength-a-4', re: /^dead\s+bug/i },
    { id: 'strength-b-0', re: /^romanian\s+deadlift\s*\((dumbbell|db)\)|^(db|dumbbell)\s+romanian\s+deadlift/i },
    { id: 'strength-b-2', re: /^reverse\s+lunge/i },
    { id: 'strength-b-3', re: /^rear\s+delt\s+(reverse\s+)?fly/i, mustNot: /machine|cable|pec\s*deck/i },
    { id: 'strength-b-4', re: /^(biceps?|dumbbell)\s+curl(\s*\(dumbbell\))?$/i, mustNot: /barbell|ez|cable|machine|incline|hammer|preacher/i },
    { id: 'x-hammer',     re: /^hammer\s+curl/i, mustNot: /cable|rope/i },
    { id: 'x-ohtri',      re: /^overhead\s+(db|dumbbell)?\s*triceps?\s+extension/i, mustNot: /cable|rope/i },
    { id: 'x-pushdown',   re: /^(band\s+)?triceps?\s+(pushdown|pressdown)/i, mustNot: /cable|rope/i },
    { id: 'cab-rope-pushdown', re: /^(cable\s+)?triceps?\s+(pushdown|pressdown)(\s*\(cable.*\))?$/i, mustNot: /band/i },
    { id: 'mach-lat-pulldown', re: /^(wide[- ]?grip\s+)?lat\s+pulldown\s*\(machine\)|^machine\s+lat\s+pulldown$/i },
    { id: 'cab-lat-pulldown', re: /^lat\s+pulldown\s*\(cable\)|^cable\s+lat\s+pulldown$/i },
    { id: 'cab-seated-row', re: /^seated\s+row\s*\(cable\)|^seated\s+cable\s+row$/i },
    { id: 'cab-lateral-raise', re: /^(single[- ]?arm\s+|one[- ]?arm\s+)?(cable\s+)?lateral\s+raise\s*\(cable\)|^(single[- ]?arm\s+|one[- ]?arm\s+)?cable\s+lateral\s+raise$/i },
    { id: 'cab-mid-fly', re: /^(standing\s+)?cable\s+(chest\s+)?(fly|crossover)|^(chest\s+)?fly\s*\(cable\)$/i },
    { id: 'mach-seated-calf', re: /^seated\s+(machine\s+)?calf\s+raise(\s*\(machine\))?$/i },
    { id: 'x-pullup',     re: /^(weighted\s+)?(pull[- ]?ups?|chin[- ]?ups?)(\s*\((bodyweight|weighted)\))?$/i, mustNot: /assisted|machine/i },
    { id: 'x-dip',        re: /^(weighted\s+)?(chest\s+|triceps?\s+|parallel\s+bar\s+)?dips?(\s*\((bodyweight|weighted)\))?$/i, mustNot: /assisted|machine|bench/i },
    { id: 'strength-c-0', re: /^push[- ]?ups?(\s*\(bodyweight\))?$/i },
    { id: 'strength-c-1', re: /^bulgarian\s+split\s+squat|^split\s+squat/i, mustNot: /smith|machine/i },
    { id: 'strength-c-2', re: /^(seated\s+)?(db|dumbbell)\s+shoulder\s+press|^shoulder\s+press\s*\(dumbbell\)$/i },
    { id: 'strength-c-3', re: /^(standing\s+)?(dumbbell\s+)?calf\s+raise(\s*\(dumbbell\))?$/i, mustNot: /machine|seated/i },
    { id: 'outdoor-4',    re: /^inverted\s+row|^australian\s+pull[- ]?up|^bodyweight\s+row/i },
    { id: 'outdoor-5',    re: /^hanging\s+(knee|leg)\s+raise/i },
    { id: 'cardio-0',     re: /^(running|treadmill|jogging|outdoor\s+run|walking|run[-–]walk)(\s*\(.*\))?$/i },
    { id: 'cardio-1',     re: /^jump\s+rope|^skipping/i },
  ];

  function normExKey(s) {
    return String(s || '').trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  }

  function strongFlipForms(rawName) {
    const out = new Set();
    const clean = String(rawName || '').trim();
    const base = normExKey(clean);
    out.add(base);
    // "Bench Press (Barbell)" -> "barbell bench press"
    const m = clean.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (m) {
      const move = normExKey(m[1]);
      const eq = normExKey(m[2]);
      out.add(normExKey(`${eq} ${move}`));
      out.add(normExKey(`${move} ${eq}`));
    }
    return out;
  }

  function inferImportedMeta(cleanName, type, hasWeight) {
    const n = String(cleanName || '').toLowerCase();
    const isAss = /\bassist(ed)?\b.*(pull[- ]?up|chin[- ]?up|dip)|^(pull[- ]?up|chin[- ]?up|.*dip)s?\s*\(assisted\)|trợ lực/i.test(n);
    let equipment = 'other';
    let loadMode = 'stack';
    if (isAss && !/\bband\b/.test(n)) {
      equipment = 'machine';
      loadMode = 'assisted_counterweight';
    } else if (type === 'cardio') {
      equipment = 'cardio';
      loadMode = 'bodyweight_plus';
    } else if (/\bbarbell\b|\bez[- ]?bar\b|tạ đòn/i.test(n)) {
      equipment = 'barbell';
      loadMode = 'barbell_total';
    } else if (/\bdumbbell\b|\bdb\b|tạ đơn|goblet/i.test(n)) {
      equipment = 'dumbbell';
      loadMode = 'per_side_db';
    } else if (/\bcable\b|cáp|rope\s+pushdown/i.test(n)) {
      equipment = 'cable';
      loadMode = 'stack';
    } else if (/\bmachine\b|smith|pec\s*deck|leg\s+press|hack\s+squat/i.test(n)) {
      equipment = 'machine';
      loadMode = 'stack';
    } else if (/\bkettlebell\b|\bkb\b/i.test(n)) {
      equipment = 'kettlebell';
      loadMode = 'per_side_db';
    } else if (/\bband\b|resistance/i.test(n)) {
      equipment = 'band';
      loadMode = isAss ? 'assisted_band' : 'bodyweight_plus';
    } else if (type === 'bodyweight' || (!hasWeight && /bodyweight|push[- ]?up|pull[- ]?up|chin[- ]?up|plank|dip/i.test(n))) {
      equipment = 'bodyweight';
      loadMode = 'bodyweight_plus';
    }
    const barType = /\bez[- ]?bar\b/i.test(n) ? 'ez' : /smith/i.test(n) ? 'smith' : equipment === 'barbell' ? 'olympic' : equipment === 'dumbbell' ? 'spinlock' : null;
    return { equipment, loadMode, barType, category: type === 'cardio' ? 'cardio' : 'strength' };
  }

  function resolveOrCreateExercise(db, rawName, hints = {}) {
    const cleanName = String(rawName || '').trim() || 'Unknown Exercise';
    const key = normExKey(cleanName);
    const forms = strongFlipForms(cleanName);

    // 1. Exact ID, name, nameEn, or alias match in db.exercises (including Strong/Hevy parenthetical flip forms)
    let found = db.exercises.find(e => {
      if (!e) return false;
      if (hints.exerciseId && e.id === hints.exerciseId) return true;
      if (forms.has(normExKey(e.name))) return true;
      if (e.nameEn && forms.has(normExKey(e.nameEn))) return true;
      if (Array.isArray(e.aliases) && e.aliases.some(a => forms.has(normExKey(a)))) return true;
      return false;
    });
    if (found) return { ex: found, created: false };

    // 2. Built-in movement matcher (equipment-safe)
    for (const m of BUILTIN_MATCHERS) {
      if (m.re.test(cleanName) && (!m.mustNot || !m.mustNot.test(cleanName))) {
        const hit = db.exercises.find(e => e.id === m.id);
        if (hit) return { ex: hit, created: false };
      }
    }

    // 3. Create unseen custom exercise with proper biomechanical metadata
    let type = hints.type || 'weight';
    const isAssCw = /\bassist(ed)?\b.*(pull[- ]?up|chin[- ]?up|dip)|^(pull[- ]?up|chin[- ]?up|.*dip)s?\s*\(assisted\)|trợ lực/i.test(cleanName) && !/\bband\b/i.test(cleanName);
    if (!hints.type) {
      if (isAssCw) {
        type = 'weight';
      } else if (hints.hasDistance || /cardio/i.test(hints.category || '') || /^(running|cycling|swimming|rowing machine|elliptical|walking|stair|hiking)/i.test(cleanName)) {
        type = 'cardio';
      } else if (hints.hasSecOnly && !hints.hasWeight && !hints.hasReps) {
        type = 'timed';
      } else if (!hints.hasWeight && hints.hasReps && /bodyweight|push[- ]?up|pull[- ]?up|chin[- ]?up|sit[- ]?up|crunch|burpee|air squat|plank|dip/i.test(cleanName)) {
        type = 'bodyweight';
      }
    }
    const rawMuscles = inferMuscles(cleanName, hints.category);
    const muscles = rawMuscles.filter(m => m !== 'Cardio' && m !== 'Mobility' && m !== 'Toàn thân');
    const meta = inferImportedMeta(cleanName, type, hints.hasWeight);
    const createdEx = {
      id: 'imp-' + simpleHash(key),
      name: cleanName,
      nameEn: cleanName,
      type,
      muscles,
      secondaryMuscles: muscles.slice(1),
      equipment: meta.equipment,
      loadMode: meta.loadMode,
      barType: meta.barType,
      category: meta.category,
      focus: hints.category ? `Nhập từ CSV (${hints.category})` : 'Nhập từ CSV',
      custom: true,
      image: null,
      guide: {},
    };
    // Guard against hash collision with different exercise name
    while (db.exercises.some(e => e.id === createdEx.id && normExKey(e.name) !== key)) {
      createdEx.id = 'imp-' + simpleHash(key + '-' + db.exercises.length);
    }
    const existingById = db.exercises.find(e => e.id === createdEx.id);
    if (existingById) return { ex: existingById, created: false };

    db.exercises.push(createdEx);
    return { ex: createdEx, created: true };
  }

  function ensureTargetDB(db) {
    if (db && Array.isArray(db.exercises) && Array.isArray(db.workouts)) {
      db.body = Array.isArray(db.body) ? db.body : [];
      db.health = db.health || { days: {}, sessions: [], lastSync: null };
      db.health.days = db.health.days || {};
      return db;
    }
    const L = getL();
    if (L && root && root.SEED) return L.seedDB(root.SEED);
    if (L) return L.emptyDB();
    return {
      schema: 1,
      exercises: (root && root.SEED && Array.isArray(root.SEED.exercises)) ? JSON.parse(JSON.stringify(root.SEED.exercises)) : [],
      templates: [],
      workouts: [],
      body: [],
      settings: { kgStep: 1, dumbbells: [] },
      profile: { sex: 'male', heightCm: null, age: null },
      nutrition: { goal: 'maintain', days: {} },
      health: { days: {}, sessions: [], lastSync: null },
    };
  }

  function detectWorkoutCSVFormat(headers) {
    const lc = (headers || []).map(h => h.toLowerCase().trim());
    const has = k => lc.includes(k);
    const some = re => lc.some(h => re.test(h));
    if (has('workout_id') && has('exercise_id') && has('e1rm_kg')) return 'gymlog';
    if (has('exercise_title') && (has('start_time') || has('set_index') || has('weight_kg') || has('weight_lbs'))) return 'hevy';
    if (has('exercise name') && has('set order')) return 'strong';
    if (has('exercise') && (has('category') || some(/^weight\s*\((kgs?|lbs?)\)$/))) return 'fitnotes';
    if (some(/exercise/) && (some(/reps/) || some(/weight/))) return 'generic';
    return null;
  }

  function findCol(headers, patterns) {
    for (const pat of patterns) {
      const hit = headers.find(h => typeof pat === 'string' ? h.toLowerCase() === pat.toLowerCase() : pat.test(h));
      if (hit !== undefined) return hit;
    }
    return null;
  }

  function importExternalWorkoutCSV(csvText, db = null, options = {}) {
    const targetDb = ensureTargetDB(db);
    const { headers, rows } = parseCSV(csvText);
    const warnings = [];
    if (!headers.length || !rows.length) {
      return { format: null, workouts: [], addedWorkouts: 0, skippedDuplicates: 0, createdExercises: [], setsCount: 0, warnings: ['CSV trống hoặc không có dòng dữ liệu.'], db: targetDb };
    }

    const format = detectWorkoutCSVFormat(headers);
    if (!format) {
      throw new Error('Không nhận diện được định dạng CSV buổi tập (hỗ trợ Strong, Hevy, FitNotes, GymLog).');
    }

    // Column bindings across Strong / Hevy / FitNotes / GymLog / Generic
    const colDate        = findCol(headers, ['date', 'start_time', 'start date', /^date/i]);
    const colEnd         = findCol(headers, ['end_time', 'end date']);
    const colWorkout     = findCol(headers, ['workout name', 'title', 'workout', /^workout\s*name/i]);
    const colDuration    = findCol(headers, ['duration', 'duration_min', 'workout duration']);
    const colEx          = findCol(headers, ['exercise name', 'exercise_title', 'exercise', /^exercise/i]);
    const colExId        = findCol(headers, ['exercise_id']);
    const colCat         = findCol(headers, ['category', 'muscle']);
    const colSetOrder    = findCol(headers, ['set order', 'set_index', 'set']);
    const colSetType     = findCol(headers, ['set_type', 'is warmup', 'warmup']);
    const colSuperset    = findCol(headers, ['superset_id']);
    const colWeight      = findCol(headers, ['weight_kg', 'weight (kgs)', 'weight (kg)', 'weight_lbs', 'weight (lbs)', 'weight (lb)', 'weight', 'kg', /^weight/i]);
    const colWeightUnit  = findCol(headers, ['unit', 'weight unit']);
    const colReps        = findCol(headers, ['reps', 'repetitions', /^reps/i]);
    const colRepsB       = findCol(headers, ['reps_b']);
    const colRpe         = findCol(headers, ['rpe']);
    const colRir         = findCol(headers, ['rir']);
    const colSessionRpe  = findCol(headers, ['session_rpe']);
    const colDist        = findCol(headers, ['distance_km', 'distance_miles', 'distance (km)', 'distance (mi)', 'distance', 'km', /^distance/i]);
    const colDistUnit    = findCol(headers, ['distance unit']);
    const colSec         = findCol(headers, ['duration_seconds', 'seconds', 'time']);
    const colMin         = findCol(headers, ['minutes']);
    const colSetNote     = findCol(headers, ['notes', 'comment', 'set_note']);
    const colExNote      = findCol(headers, ['exercise_notes', 'exercise_note']);
    const colWorkoutNote = findCol(headers, ['workout notes', 'description', 'workout_note']);

    const weightHeaderIsLbs = colWeight && /\blbs?\b/i.test(colWeight) && options.unit !== 'kg';
    const distHeaderIsMiles = colDist && /\bmi(les?)?\b/i.test(colDist);

    const workoutGroups = new Map();
    const createdExercises = [];
    let setsCount = 0;

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const r = rows[rIdx];
      const setOrderRaw = colSetOrder ? String(r[colSetOrder] || '').trim() : '';
      if (/^rest\s*timer$/i.test(setOrderRaw)) continue; // Strong rest-timer pseudo-row

      const exRaw = colEx ? String(r[colEx] || '').trim() : '';
      if (!exRaw) continue;

      const dtInfo = parseFlexibleDateTime(colDate ? r[colDate] : '');
      if (!dtInfo) {
        warnings.push(`Dòng ${rIdx + 2}: không đọc được ngày "${colDate ? r[colDate] : ''}".`);
        continue;
      }
      const endInfo = colEnd ? parseFlexibleDateTime(r[colEnd]) : null;
      const wNameRaw = colWorkout ? String(r[colWorkout] || '').trim() : '';
      const groupKey = `${format}|${dtInfo.date}|${dtInfo.iso || ''}|${wNameRaw}`;

      let wg = workoutGroups.get(groupKey);
      if (!wg) {
        let dur = colDuration ? parseDurationMin(r[colDuration]) : null;
        if (!dur && dtInfo.iso && endInfo && endInfo.ms > dtInfo.ms) {
          dur = Math.max(1, Math.round((endInfo.ms - dtInfo.ms) / 60000));
        }
        wg = {
          key: groupKey,
          date: dtInfo.date,
          startedAt: dtInfo.iso,
          endedAt: (endInfo && endInfo.iso) || dtInfo.iso,
          name: wNameRaw,
          durationMin: dur,
          rpe: colSessionRpe ? num(r[colSessionRpe]) : null,
          notes: colWorkoutNote ? String(r[colWorkoutNote] || '').trim() : '',
          categories: new Set(),
          itemsMap: new Map(),
          itemsOrder: [],
        };
        workoutGroups.set(groupKey, wg);
      }

      const cat = colCat ? String(r[colCat] || '').trim() : '';
      if (cat) wg.categories.add(cat);

      // Parse metrics
      let wVal = colWeight ? num(String(r[colWeight] || '').replace(/\s*(kgs?|lbs?)$/i, '')) : null;
      const rowUnit = colWeightUnit ? String(r[colWeightUnit] || '').trim().toLowerCase() : '';
      if (wVal !== null && (weightHeaderIsLbs || rowUnit === 'lb' || rowUnit === 'lbs' || options.unit === 'lbs')) {
        wVal = round1(wVal * 0.45359237);
      }

      const repsVal = colReps ? num(r[colReps]) : null;
      const repsBVal = colRepsB ? num(r[colRepsB]) : null;
      let distVal = colDist ? num(String(r[colDist] || '').replace(/\s*(km|mi|miles?|m)$/i, '')) : null;
      const dUnit = colDistUnit ? String(r[colDistUnit] || '').trim().toLowerCase() : '';
      if (distVal !== null) {
        if (distHeaderIsMiles || dUnit === 'mi' || dUnit === 'miles' || dUnit === 'mile') distVal = round2(distVal * 1.60934);
        else if (dUnit === 'm' || dUnit === 'meters') distVal = round2(distVal / 1000);
      }

      const secVal = colSec ? parseTimeSec(r[colSec]) : null;
      const minExplicit = colMin ? num(r[colMin]) : null;
      const rpeVal = colRpe ? num(r[colRpe]) : null;
      const rirExplicit = colRir ? num(r[colRir]) : null;

      const { ex, created } = resolveOrCreateExercise(targetDb, exRaw, {
        exerciseId: colExId ? r[colExId] : null,
        category: cat,
        hasWeight: wVal !== null && wVal !== 0,
        hasReps: repsVal !== null && repsVal > 0,
        hasDistance: distVal !== null && distVal > 0,
        hasSecOnly: secVal !== null && secVal > 0,
      });
      if (created) createdExercises.push(ex);

      const isAssCw = ex.loadMode === 'assisted_counterweight' || (wVal !== null && wVal < 0 && /assist|trợ lực/i.test(exRaw));
      if (isAssCw && ex.loadMode !== 'assisted_counterweight') ex.loadMode = 'assisted_counterweight';

      const supersetId = colSuperset && r[colSuperset] !== '' ? String(r[colSuperset]).trim() : null;
      const itemKey = `${ex.id}|${supersetId || ''}`;
      let item = wg.itemsMap.get(itemKey);
      if (!item) {
        item = {
          id: 'i-' + simpleHash(groupKey + '|' + itemKey + '|' + wg.itemsOrder.length),
          exerciseId: ex.id,
          name: ex.name,
          type: ex.type,
          note: colExNote ? String(r[colExNote] || '').trim() : '',
          target: { sets: 0, repLow: null, repHigh: null, rest: 90 },
          sets: [],
        };
        if (supersetId) item.supersetId = supersetId;
        wg.itemsMap.set(itemKey, item);
        wg.itemsOrder.push(item);
      }

      // Warmup / dropset / failure flags
      const setTypeRaw = colSetType ? String(r[colSetType] || '').trim().toLowerCase() : '';
      const isWarmup = /^w$/i.test(setOrderRaw) || setTypeRaw === 'warmup' || setTypeRaw === 'warm-up' || setTypeRaw === '1' || setTypeRaw === 'true';
      const isFailure = /^f$/i.test(setOrderRaw) || setTypeRaw === 'failure';
      const isDropset = /^d$/i.test(setOrderRaw) || setTypeRaw === 'dropset';

      const setObj = { done: true };
      if (isWarmup) setObj.warmup = true;

      if (ex.type === 'cardio') {
        const mins = minExplicit !== null ? minExplicit : (secVal !== null ? round1(secVal / 60) : null);
        if (mins !== null) setObj.min = mins;
        if (distVal !== null && distVal > 0) setObj.km = distVal;
        if (rpeVal !== null) setObj.rpe = rpeVal;
        if (setObj.min === undefined && setObj.km === undefined && repsVal !== null) setObj.min = repsVal;
      } else if (ex.type === 'timed') {
        if (secVal !== null) setObj.sec = secVal;
        else if (repsVal !== null) setObj.sec = repsVal;
        if (wVal !== null && wVal > 0) setObj.kg = wVal;
        if (rirExplicit !== null) setObj.rir = rirExplicit;
        else if (rpeVal !== null) setObj.rir = round1(Math.max(0, 10 - rpeVal));
      } else {
        if (isAssCw) {
          if (wVal !== null) setObj.kg = Math.abs(wVal);
        } else if (wVal !== null && (wVal > 0 || ex.type === 'weight' || ex.type === 'unilateral')) {
          setObj.kg = wVal;
        }
        if (repsVal !== null) setObj.reps = repsVal;
        else if (secVal !== null) setObj.reps = secVal;
        if (ex.type === 'unilateral') setObj.repsB = repsBVal !== null ? repsBVal : setObj.reps;
        if (rirExplicit !== null) setObj.rir = rirExplicit;
        else if (isFailure) setObj.rir = 0;
        else if (rpeVal !== null && rpeVal <= 10) setObj.rir = round1(Math.max(0, 10 - rpeVal));
      }

      const rowNote = colSetNote ? String(r[colSetNote] || '').trim() : '';
      const noteParts = [isDropset ? 'Dropset' : '', rowNote].filter(Boolean);
      if (noteParts.length) setObj.note = noteParts.join(' · ');

      item.sets.push(setObj);
      setsCount++;
    }

    const workouts = [];
    for (const wg of workoutGroups.values()) {
      const items = wg.itemsOrder.filter(it => it.sets.length > 0);
      if (!items.length) continue;
      for (const it of items) {
        it.target.sets = Math.max(1, it.sets.filter(s => !s.warmup).length || it.sets.length);
      }
      const fallbackName = wg.categories.size
        ? `${format === 'fitnotes' ? 'FitNotes' : 'Buổi tập'} · ${[...wg.categories].slice(0, 3).join(' & ')}`
        : `Buổi nhập (${format})`;
      workouts.push({
        id: `${format}-${simpleHash(wg.key + '|' + items.map(i => i.exerciseId + ':' + i.sets.length).join(','))}`,
        status: 'done',
        templateId: null,
        name: wg.name || fallbackName,
        date: wg.date,
        startedAt: wg.startedAt || `${wg.date}T12:00:00.000Z`,
        endedAt: wg.endedAt || wg.startedAt || `${wg.date}T12:45:00.000Z`,
        durationMin: wg.durationMin,
        rpe: wg.rpe,
        sleepH: null,
        notes: wg.notes,
        items,
        source: `csv:${format}`,
      });
    }

    workouts.sort((a, b) => (a.date + (a.startedAt || '')).localeCompare(b.date + (b.startedAt || '')));

    // Idempotent merge into targetDb.workouts
    const existingIds = new Set(targetDb.workouts.map(w => w.id));
    let addedWorkouts = 0;
    for (const w of workouts) {
      if (!existingIds.has(w.id)) {
        targetDb.workouts.push(w);
        existingIds.add(w.id);
        addedWorkouts++;
      }
    }

    return {
      format,
      workouts,
      addedWorkouts,
      skippedDuplicates: workouts.length - addedWorkouts,
      createdExercises,
      exercises: targetDb.exercises,
      setsCount,
      warnings,
      db: targetDb,
    };
  }

  // ---------- Health CSV Importer (Garmin / Apple Health / Google Fit / Daily) ----------

  function parseHealthNumber(raw, opts = {}) {
    if (raw === null || raw === undefined) return null;
    let s = String(raw).trim();
    if (!s || s === '--' || s === '-' || /^n\/?a$/i.test(s)) return null;
    // Strip trailing units like "68.4 kg", "152.1 lbs", "54 bpm", "97 %", "8,420 steps"
    s = s.replace(/\s*(kgs?|lbs?|pounds?|bpm|ms|%|kcal|cal|steps?|bước|min|hrs?|hours?)$/i, '').trim();
    if (opts.thousandComma && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function parseSleepHoursValue(raw, headerName = '') {
    if (raw === null || raw === undefined) return null;
    const s = String(raw).trim();
    if (!s || s === '--' || s === '-') return null;
    // "7h 24m" or "7 hr 24 min"
    const hm = s.match(/(\d+(?:\.\d+)?)\s*h(?:ours?|r|rs)?(?:\s*(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?)?/i);
    if (hm) return round1(+hm[1] + (+(hm[2] || 0)) / 60);
    // "440 min"
    const mm = s.match(/^(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)$/i);
    if (mm) return round1(+mm[1] / 60);
    // "07:30" or "07:30:00"
    const col = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (col) return round1(+col[1] + +col[2] / 60 + (+(col[3] || 0)) / 3600);

    const n = parseHealthNumber(s);
    if (n === null || n <= 0) return null;
    if (/\bmin(ute)?s?\b|\(min\)/i.test(headerName) || n > 24) return round1(n / 60);
    if (/\bsec(ond)?s?\b/i.test(headerName)) return round1(n / 3600);
    return round1(n);
  }

  function parseMinutesValue(raw, headerName = '') {
    if (raw === null || raw === undefined) return null;
    const s = String(raw).trim();
    if (!s || s === '--') return null;
    const hm = s.match(/(\d+(?:\.\d+)?)\s*h(?:ours?|r|rs)?(?:\s*(\d+(?:\.\d+)?)\s*m)?/i);
    if (hm) return Math.round(+hm[1] * 60 + (+(hm[2] || 0)));
    const col = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (col) return Math.round(+col[1] * 60 + +col[2]);
    const n = parseHealthNumber(s);
    if (n === null || n < 0) return null;
    if (/\bhr|hour|\(h\)/i.test(headerName) && n <= 16) return Math.round(n * 60);
    return Math.round(n);
  }

  function detectHealthCSVFormat(headers) {
    const lc = (headers || []).map(h => h.toLowerCase().trim());
    if (lc.includes('type') && lc.includes('value') && (lc.includes('startdate') || lc.includes('start date'))) return 'apple_health_samples';
    if (lc.some(h => h.includes('average weight (kg)') || h.includes('step count') || h.includes('move minutes'))) return 'google_fit';
    if (lc.some(h => /hkquantity|apple|resting heart rate \(bpm\)|heart rate variability \(ms\)|step count \(count\)/i.test(h))) return 'apple_health';
    if (lc.some(h => /sleep score|body battery|pulse ox|calendar date|floors climbed|resting heart rate/i.test(h))) return 'garmin';
    if (lc.includes('sleep_h') && lc.includes('rest_hr') && lc.includes('body_kg')) return 'gymlog_daily';
    if (lc.some(h => /date|day|timestamp/i.test(h)) && lc.some(h => /weight|steps|sleep|heart|hrv|spo2|calor/i.test(h))) return 'health_daily';
    return null;
  }

  function upsertBodyWeight(db, date, kg, src, overwriteManual = false) {
    if (!date || !(kg >= 20 && kg <= 350)) return { added: false, updated: false };
    const cleanKg = round1(kg);
    const cur = db.body.find(b => b.date === date);
    if (!cur) {
      db.body.push({ date, kg: cleanKg, src });
      return { added: true, updated: false };
    }
    if (overwriteManual || cur.src) {
      if (cur.kg !== cleanKg) { cur.kg = cleanKg; cur.src = cur.src || src; return { added: false, updated: true }; }
    }
    return { added: false, updated: false };
  }

  function importExternalHealthCSV(csvText, db = null, options = {}) {
    const targetDb = ensureTargetDB(db);
    const { headers, rows } = parseCSV(csvText);
    const warnings = [];
    if (!headers.length || !rows.length) {
      return { format: null, daysUpdated: 0, bodyAdded: 0, bodyUpdated: 0, weightDays: 0, stepDays: 0, sleepDays: 0, hrDays: 0, warnings: ['CSV sức khoẻ trống.'], body: targetDb.body, healthDays: targetDb.health.days, db: targetDb };
    }

    // Garmin multi-line Weight export quirk: row 1 has Date ("Nov 24, 2026") and empty Weight, row 2 has "  68.4 kg" in first cell!
    let normalizedRows = rows;
    if (headers.length >= 2 && /^date$/i.test(headers[0]) && /^weight/i.test(headers[1])) {
      const stitched = [];
      let pendingDate = null;
      for (const r of rows) {
        const c0 = r[headers[0]], c1 = r[headers[1]];
        const dt = parseFlexibleDateTime(c0);
        if (dt && (!c1 || c1 === '--')) { pendingDate = dt.date; continue; }
        if (!dt && pendingDate && /\d/.test(c0)) {
          const copy = Object.assign({}, r);
          copy[headers[0]] = pendingDate;
          copy[headers[1]] = c0;
          stitched.push(copy);
          pendingDate = null;
          continue;
        }
        pendingDate = null;
        stitched.push(r);
      }
      normalizedRows = stitched;
    }

    const format = detectHealthCSVFormat(headers);
    if (!format) {
      throw new Error('Không nhận diện được định dạng CSV sức khoẻ (hỗ trợ Garmin, Apple Health, Google Fit).');
    }

    const H = targetDb.health || (targetDb.health = { days: {}, sessions: [], lastSync: null });
    const dayObj = d => H.days[d] || (H.days[d] = {});
    const touchedDates = new Set();
    let bodyAdded = 0, bodyUpdated = 0, weightDays = 0, stepDays = 0, sleepDays = 0, hrDays = 0;

    // Mode A: Apple Health row-per-sample CSV (type, startDate, endDate, value, unit)
    if (format === 'apple_health_samples') {
      const colType = findCol(headers, ['type']);
      const colStart = findCol(headers, ['startdate', 'start date']);
      const colEnd = findCol(headers, ['enddate', 'end date']);
      const colVal = findCol(headers, ['value']);
      const colUnit = findCol(headers, ['unit']);

      const stepSum = {}, actSum = {}, sleepMin = {}, rhrArr = {}, hrvArr = {}, spoArr = {}, breathArr = {};
      for (const r of normalizedRows) {
        const tp = String(r[colType] || '');
        const st = parseFlexibleDateTime(r[colStart]);
        const en = colEnd ? parseFlexibleDateTime(r[colEnd]) : st;
        if (!st) continue;
        const d = (en || st).date;
        const unit = colUnit ? String(r[colUnit] || '').toLowerCase() : '';
        const valRaw = r[colVal];
        const v = parseHealthNumber(valRaw);

        if (/BodyMass$/i.test(tp) && v !== null) {
          const kg = /lb/.test(unit) ? v * 0.45359237 : v;
          const up = upsertBodyWeight(targetDb, st.date, kg, 'apple', !!options.overwriteManual);
          if (up.added) bodyAdded++;
          if (up.updated) bodyUpdated++;
          weightDays++;
          touchedDates.add(st.date);
        } else if (/StepCount$/i.test(tp) && v > 0) {
          stepSum[st.date] = (stepSum[st.date] || 0) + v;
        } else if (/ActiveEnergyBurned$/i.test(tp) && v > 0) {
          actSum[st.date] = (actSum[st.date] || 0) + (/kj/.test(unit) ? v / 4.184 : v);
        } else if (/RestingHeartRate$/i.test(tp) && v > 25 && v < 200) {
          (rhrArr[st.date] = rhrArr[st.date] || []).push(v);
        } else if (/HeartRateVariabilitySDNN$/i.test(tp) && v > 0) {
          (hrvArr[st.date] = hrvArr[st.date] || []).push(v);
        } else if (/OxygenSaturation$/i.test(tp) && v > 0) {
          (spoArr[st.date] = spoArr[st.date] || []).push(v <= 1 ? v * 100 : v);
        } else if (/RespiratoryRate$/i.test(tp) && v > 0) {
          (breathArr[d] = breathArr[d] || []).push(v);
        } else if (/SleepAnalysis$/i.test(tp) && st.ms && en && en.ms > st.ms) {
          const sv = String(valRaw || '').toLowerCase();
          if (!/inbed|awake/.test(sv)) {
            sleepMin[d] = (sleepMin[d] || 0) + (en.ms - st.ms) / 60000;
          }
        }
      }
      for (const [d, v] of Object.entries(stepSum)) { dayObj(d).steps = Math.round(v); stepDays++; touchedDates.add(d); }
      for (const [d, v] of Object.entries(actSum)) { dayObj(d).activeKcal = Math.round(v); touchedDates.add(d); }
      for (const [d, m] of Object.entries(sleepMin)) {
        const o = dayObj(d);
        o.sleep = Object.assign(o.sleep || {}, { h: round1(m / 60), src: 'apple' });
        if (breathArr[d]) o.sleep.breath = round1(median(breathArr[d]));
        sleepDays++; touchedDates.add(d);
      }
      for (const [d, vs] of Object.entries(rhrArr)) { const o = dayObj(d); o.restHr = Math.round(median(vs)); o.restHrEst = false; o.restSrc = 'apple'; hrDays++; touchedDates.add(d); }
      for (const [d, vs] of Object.entries(hrvArr)) { dayObj(d).hrv = Math.round(median(vs)); touchedDates.add(d); }
      for (const [d, vs] of Object.entries(spoArr)) { dayObj(d).spo2 = { avg: round1(median(vs)), min: round1(Math.min(...vs)), max: round1(Math.max(...vs)) }; touchedDates.add(d); }
    } else {
      // Mode B: Daily tabular CSV (Garmin / Apple Health Auto Export / Google Fit / GymLog Daily)
      const colDate     = findCol(headers, ['date', 'calendar date', 'start date', 'startdate', 'day', 'timestamp', /^date/i]);
      const colWeight   = findCol(headers, ['average weight (kg)', 'body mass (kg)', 'body mass (lb)', 'body mass (lbs)', 'weight (kg)', 'weight (kgs)', 'weight (lbs)', 'weight (lb)', 'body_kg', 'weight', /^weight/i, /^body\s*mass/i]);
      const colSteps    = findCol(headers, ['steps', 'step count', 'step count (count)', 'total steps', /^steps/i]);
      const colSleep    = findCol(headers, ['sleep_h', 'sleep duration', 'total sleep', 'sleep (hours)', 'sleep hours', 'time asleep', 'asleep', 'sleep', /^sleep\s*(duration|hours|time)?/i]);
      const colDeep     = findCol(headers, ['deep_min', 'deep sleep', /^deep\s*sleep/i]);
      const colRem      = findCol(headers, ['rem_min', 'rem sleep', /^rem\s*sleep/i]);
      const colLight    = findCol(headers, ['light_min', 'light sleep', /^light\s*sleep/i]);
      const colAwake    = findCol(headers, ['awake_min', 'awake time', 'awake', /^awake/i]);
      const colSlpScore = findCol(headers, ['sleep score', /^sleep\s*score/i]);
      const colNightHr  = findCol(headers, ['sleep avg hr', 'sleeping heart rate', 'night hr', /^sleep.*hr/i]);
      const colBreath   = findCol(headers, ['respiration', 'respiratory rate', 'breathing rate', /^respirat/i, /^breath/i]);
      const colRestHr   = findCol(headers, ['rest_hr', 'resting heart rate', 'resting heart rate (bpm)', 'resting hr', 'rhr', /^resting\s*(heart\s*rate|hr)/i]);
      const colHrv      = findCol(headers, ['hrv_ms', 'hrv', 'heart rate variability', 'heart rate variability (ms)', 'rmssd', 'sdnn', /^hrv/i]);
      const colSpo2     = findCol(headers, ['spo2', 'pulse ox', 'blood oxygen', 'oxygen saturation', 'oxygen saturation (%)', /^spo2|pulse\s*ox|blood\s*oxygen|oxygen\s*sat/i]);
      const colActKcal  = findCol(headers, ['active_kcal', 'active calories', 'active energy', 'active energy (kcal)', /^active\s*(cal|energy|kcal)/i]);
      const colTotKcal  = findCol(headers, ['total_kcal', 'calories (kcal)', 'total calories', 'calories burned', /^total\s*(cal|energy|kcal)|^calories\s*\(kcal\)/i]);
      // Note: any Stress / Body Battery stress column is intentionally ignored per user preference.

      const weightIsLbs = colWeight && /\blbs?\b|\bpounds?\b/i.test(colWeight) && options.unit !== 'kg';

      for (let i = 0; i < normalizedRows.length; i++) {
        const r = normalizedRows[i];
        const dt = parseFlexibleDateTime(colDate ? r[colDate] : '');
        if (!dt) {
          warnings.push(`Dòng ${i + 2}: bỏ qua vì ngày không hợp lệ.`);
          continue;
        }
        const d = dt.date;
        let rowTouched = false;

        if (colWeight) {
          const rawW = String(r[colWeight] || '');
          let w = parseHealthNumber(rawW);
          if (w !== null && w > 0) {
            if (weightIsLbs || /\blbs?\b/i.test(rawW) || options.unit === 'lbs') w = w * 0.45359237;
            const up = upsertBodyWeight(targetDb, d, w, format, !!options.overwriteManual);
            if (up.added) bodyAdded++;
            if (up.updated) bodyUpdated++;
            weightDays++;
            rowTouched = true;
          }
        }

        if (colSteps) {
          const st = parseHealthNumber(r[colSteps], { thousandComma: true });
          if (st !== null && st >= 0) {
            dayObj(d).steps = Math.round(st);
            stepDays++;
            rowTouched = true;
          }
        }

        if (colSleep) {
          const sh = parseSleepHoursValue(r[colSleep], colSleep);
          if (sh !== null && sh > 0 && sh <= 24) {
            const o = dayObj(d);
            const slp = o.sleep || { src: format };
            slp.h = sh;
            if (colDeep) { const v = parseMinutesValue(r[colDeep], colDeep); if (v !== null) slp.deepMin = v; }
            if (colRem)  { const v = parseMinutesValue(r[colRem], colRem); if (v !== null) slp.remMin = v; }
            if (colLight){ const v = parseMinutesValue(r[colLight], colLight); if (v !== null) slp.lightMin = v; }
            if (colAwake){ const v = parseMinutesValue(r[colAwake], colAwake); if (v !== null) slp.awakeMin = v; }
            if (colSlpScore) { const v = parseHealthNumber(r[colSlpScore]); if (v !== null) slp.score = Math.round(v); }
            if (colNightHr)  { const v = parseHealthNumber(r[colNightHr]); if (v !== null && v > 25) slp.avgHr = Math.round(v); }
            if (colBreath)   { const v = parseHealthNumber(r[colBreath]); if (v !== null && v > 4) slp.breath = round1(v); }
            o.sleep = slp;
            sleepDays++;
            rowTouched = true;
          }
        } else if (colBreath) {
          const v = parseHealthNumber(r[colBreath]);
          if (v !== null && v > 4 && dayObj(d).sleep) { dayObj(d).sleep.breath = round1(v); rowTouched = true; }
        }

        if (colRestHr) {
          const rhr = parseHealthNumber(r[colRestHr]);
          if (rhr !== null && rhr >= 28 && rhr <= 180) {
            const o = dayObj(d);
            o.restHr = Math.round(rhr);
            o.restHrEst = false;
            o.restSrc = format;
            hrDays++;
            rowTouched = true;
          }
        }

        if (colHrv) {
          const hrv = parseHealthNumber(r[colHrv]);
          if (hrv !== null && hrv > 0 && hrv < 400) {
            dayObj(d).hrv = Math.round(hrv);
            rowTouched = true;
          }
        }

        if (colSpo2) {
          let sp = parseHealthNumber(r[colSpo2]);
          if (sp !== null && sp > 0) {
            if (sp <= 1) sp *= 100;
            if (sp >= 60 && sp <= 100) {
              dayObj(d).spo2 = Object.assign(dayObj(d).spo2 || {}, { avg: round1(sp) });
              rowTouched = true;
            }
          }
        }

        if (colActKcal) {
          const ak = parseHealthNumber(r[colActKcal], { thousandComma: true });
          if (ak !== null && ak >= 0) { dayObj(d).activeKcal = Math.round(ak); rowTouched = true; }
        }
        if (colTotKcal) {
          const tk = parseHealthNumber(r[colTotKcal], { thousandComma: true });
          if (tk !== null && tk >= 0) { dayObj(d).totalKcal = Math.round(tk); rowTouched = true; }
        }

        if (rowTouched) touchedDates.add(d);
      }
    }

    targetDb.body.sort((a, b) => a.date.localeCompare(b.date));
    H.lastSync = new Date().toISOString();

    return {
      format,
      daysUpdated: touchedDates.size,
      bodyAdded,
      bodyUpdated,
      weightDays,
      stepDays,
      sleepDays,
      hrDays,
      warnings,
      body: targetDb.body,
      healthDays: H.days,
      db: targetDb,
    };
  }

  // =========================================================================
  // 4A. READINESS V2 (0-100 + ROBUST 28D MAD Z-SCORE + EARLY ILLNESS WARNING)
  // =========================================================================

  /**
   * Robust z-score against baseline: (x - median) / max(minScale, 1.4826 * MAD)
   */
  function robustZ(value, baselineValues, minScale = 1.0) {
    if (value === null || value === undefined || !Number.isFinite(value)) return null;
    const vals = (baselineValues || []).filter(v => v !== null && v !== undefined && Number.isFinite(v));
    if (vals.length < 3) return null;
    const med = median(vals);
    const mad = median(vals.map(v => Math.abs(v - med)));
    const sigma = Math.max(minScale, 1.4826 * (mad || 0));
    return round2((value - med) / sigma);
  }

  function spo2OfDay(dObj) {
    if (!dObj) return null;
    if (dObj.spo2 && num(dObj.spo2.avg) !== null) return num(dObj.spo2.avg);
    if (dObj.sleep && num(dObj.sleep.spo2) !== null) return num(dObj.sleep.spo2);
    return null;
  }

  function cleanRestHr(dObj, reqSrc) {
    if (!dObj || dObj.restHrEst) return null;
    const v = num(dObj.restHr);
    if (v === null || v <= 0) return null;
    if (reqSrc && dObj.restSrc && dObj.restSrc !== reqSrc) return null;
    return v;
  }

  // Graceful fallback: derive overnight HR from hourly HR map (00:00-05:59) or estimated restHr when optical sleep/RHR is missing
  function overnightHourlyHr(dObj) {
    if (!dObj) return null;
    if (dObj.hrH && typeof dObj.hrH === 'object') {
      const vals = [];
      for (const hr of [0, 1, 2, 3, 4, 5]) {
        const slot = dObj.hrH[hr] || dObj.hrH[String(hr)];
        if (Array.isArray(slot)) {
          const v = num(slot[2]) ?? num(slot[0]);
          if (v !== null && v >= 30 && v <= 140) vals.push(v);
        }
      }
      if (vals.length >= 2) return round1(median(vals));
    }
    if (dObj.restHrEst && num(dObj.restHr) !== null && num(dObj.restHr) > 0) {
      return num(dObj.restHr);
    }
    return null;
  }

  // Extract sleep stage architecture from Mi Fitness cloud or Health Connect sleep record
  function sleepStageMetrics(sleepObj) {
    if (!sleepObj || typeof sleepObj !== 'object') return null;
    let deepMin = Math.max(0, num(sleepObj.deepMin) || 0);
    let remMin = Math.max(0, num(sleepObj.remMin) || 0);
    let lightMin = Math.max(0, num(sleepObj.lightMin) || 0);
    let awakeMin = Math.max(0, num(sleepObj.awakeMin) || 0);

    // Fallback to hypnogram segments if summary stage counters are empty
    if (deepMin === 0 && remMin === 0 && Array.isArray(sleepObj.seg) && sleepObj.seg.length) {
      for (const sg of sleepObj.seg) {
        if (!Array.isArray(sg) || sg.length < 3) continue;
        const dur = Math.max(0, (num(sg[1]) || 0) - (num(sg[0]) || 0));
        if (!dur) continue;
        if (sg[2] === 'd') deepMin += dur;
        else if (sg[2] === 'r') remMin += dur;
        else if (sg[2] === 'l') lightMin += dur;
        else if (sg[2] === 'a') awakeMin += dur;
      }
    }

    if (deepMin <= 0 && remMin <= 0) return null;
    const hMin = num(sleepObj.h) > 0 ? Math.round(num(sleepObj.h) * 60) : 0;
    const stageSum = deepMin + remMin + lightMin;
    const asleepMin = stageSum > 0 ? stageSum : hMin;
    if (!(asleepMin > 0)) return null;

    const restorativeMin = Math.round(deepMin + remMin);
    const restorativePct = round1((restorativeMin / asleepMin) * 100);
    const deepPct = round1((deepMin / asleepMin) * 100);
    const remPct = round1((remMin / asleepMin) * 100);
    const inBedMin = num(sleepObj.inBedH) > 0 ? Math.round(num(sleepObj.inBedH) * 60) : (asleepMin + awakeMin);
    const efficiencyPct = inBedMin > 0 ? clamp(round1((asleepMin / inBedMin) * 100), 0, 100) : null;

    return {
      deepMin: Math.round(deepMin),
      remMin: Math.round(remMin),
      lightMin: Math.round(lightMin),
      awakeMin: Math.round(awakeMin),
      asleepMin: Math.round(asleepMin),
      restorativeMin,
      restorativePct,
      deepPct,
      remPct,
      efficiencyPct,
    };
  }

  /**
   * Readiness v2 (strictly NO stress metric):
   * - 3-day sleep debt + sleep duration/score
   * - 28-day robust MAD z-score on night HR (`sleep.avgHr`), same-source resting HR, or overnight hourly HR fallback
   * - Sleep-stage trend (Deep + REM restorative share, 7-day rolling vs 28-day baseline + MAD z-score + sleep efficiency)
   * - Breathing rate & SpO2 delta / MAD z-score (`z >= 2` -> gentle recovery / illness warning)
   * - Remaining watch recovery hours (if any) + graceful sparse-data fallback & confidence telemetry
   */
  function computeReadinessV2(db, date = localDate(), options = {}) {
    const opts = options || {};
    const H = (db && db.health) || {};
    const days = H.days || {};
    const d = days[date] || {};
    const yest = days[addDays(date, -1)] || {};

    let sleepH = d.sleep && num(d.sleep.h) !== null ? num(d.sleep.h) : null;
    let usedManualSleep = false;
    if (sleepH === null) {
      const optManual = num(opts.manualSleepH);
      if (optManual !== null && optManual > 0) {
        sleepH = round1(optManual);
        usedManualSleep = true;
      } else if (db && Array.isArray(db.workouts)) {
        const wToday = db.workouts.find(w => w && w.date === date && num(w.sleepH) !== null && num(w.sleepH) > 0);
        if (wToday) {
          sleepH = round1(num(wToday.sleepH));
          usedManualSleep = true;
        }
      }
    }

    const sleepScore = d.sleep && num(d.sleep.score) !== null ? num(d.sleep.score) : null;
    const nightHr = d.sleep && num(d.sleep.avgHr) !== null ? num(d.sleep.avgHr) : (d.sleep && num(d.sleep.minHr) !== null ? num(d.sleep.minHr) : null);
    const todayRestHr = cleanRestHr(d, null);
    const yestRestHr = cleanRestHr(yest, null);
    const overnightEst = overnightHourlyHr(d);
    const breath = d.sleep && num(d.sleep.breath) !== null ? num(d.sleep.breath) : null;
    const spo2 = spo2OfDay(d);
    const hrv = num(d.hrv);

    const hasDirectToday = sleepH !== null || nightHr !== null || todayRestHr !== null || overnightEst !== null || hrv !== null || spo2 !== null || breath !== null;

    // Graceful recent-3d fallback only when explicitly requested; otherwise return null on empty day so UI prompts sync/manual pick
    let usedRecentFallback = false;
    let fallbackSleepH = null;
    let fallbackHrVal = null;
    if (!hasDirectToday) {
      if (opts.allowRecentFallback) {
        const recDays = [1, 2, 3].map(k => days[addDays(date, -k)] || {});
        const recSleep = recDays.map(x => x.sleep && num(x.sleep.h)).filter(v => v !== null && v > 0);
        const recHr = recDays.map(x => (x.sleep && num(x.sleep.avgHr)) ?? cleanRestHr(x, null) ?? overnightHourlyHr(x)).filter(v => v !== null && v > 0);
        if (recSleep.length || recHr.length) {
          usedRecentFallback = true;
          fallbackSleepH = recSleep.length ? round1(median(recSleep)) : null;
          fallbackHrVal = recHr.length ? round1(median(recHr)) : null;
          sleepH = fallbackSleepH;
        } else {
          return null;
        }
      } else {
        return null;
      }
    }

    const prev28 = [...Array(28)].map((_, i) => days[addDays(date, -i - 1)] || {});
    const targetSleepH = num(db && db.settings && db.settings.sleepGoalH) || 7.5;

    // 1. 3-day sleep debt (date, date-1, date-2)
    const sleep3 = [date, addDays(date, -1), addDays(date, -2)]
      .map((dt, idx) => {
        if (idx === 0 && sleepH !== null) return sleepH;
        return days[dt] && days[dt].sleep ? num(days[dt].sleep.h) : null;
      })
      .filter(v => v !== null);
    const sleepDebt3d = sleep3.length
      ? round1(Math.max(0, sleep3.reduce((acc, h) => acc + (targetSleepH - h), 0)))
      : null;

    // 2. 28-day robust MAD z-score on Night HR (preferred), Resting HR (same source), yesterday RHR, or overnight hourly HR fallback
    let hrValue = null, hrSource = null, hrBaselineArr = [];
    if (nightHr !== null) {
      hrValue = nightHr;
      hrSource = 'night_hr';
      const useAvg = d.sleep && num(d.sleep.avgHr) !== null;
      hrBaselineArr = prev28.map(x => x.sleep ? num(useAvg ? x.sleep.avgHr : x.sleep.minHr) : null).filter(v => v !== null);
    } else if (todayRestHr !== null) {
      hrValue = todayRestHr;
      hrSource = 'rest_hr';
      const src = d.restSrc || null;
      hrBaselineArr = prev28.map(x => cleanRestHr(x, src)).filter(v => v !== null);
    } else if (yestRestHr !== null) {
      hrValue = yestRestHr;
      hrSource = 'rest_hr_prev';
      const src = yest.restSrc || null;
      hrBaselineArr = [...Array(28)].map((_, i) => cleanRestHr(days[addDays(date, -i - 2)] || {}, src)).filter(v => v !== null);
    } else if (overnightEst !== null) {
      hrValue = overnightEst;
      hrSource = 'night_hr_est';
      hrBaselineArr = prev28.map(overnightHourlyHr).filter(v => v !== null);
    } else if (fallbackHrVal !== null) {
      hrValue = fallbackHrVal;
      hrSource = 'recent_hr_fallback';
      hrBaselineArr = prev28.map(x => (x.sleep && num(x.sleep.avgHr)) ?? cleanRestHr(x, null) ?? overnightHourlyHr(x)).filter(v => v !== null);
    }
    const hrBaselineDays = hrBaselineArr.length;
    const hrBaseline = hrBaselineDays >= 1 ? round1(median(hrBaselineArr)) : null;
    const hrDelta = hrValue !== null && hrBaseline !== null ? round1(hrValue - hrBaseline) : null;
    const hrZ = hrBaselineDays >= 3 ? robustZ(hrValue, hrBaselineArr, 1.2) : null;
    const usedEstimatedHr = hrSource === 'night_hr_est' || hrSource === 'recent_hr_fallback';
    const usedPrevDayHr = hrSource === 'rest_hr_prev';

    // 2B. Sleep-Stage Trend (Deep + REM restorative share, 7-day rolling vs 28-day baseline + MAD z-score)
    const todayStages = sleepStageMetrics(d.sleep);
    const recent7Stages = [...Array(7)]
      .map((_, i) => sleepStageMetrics(days[addDays(date, -i)] && days[addDays(date, -i)].sleep))
      .filter(Boolean);
    const base28Stages = prev28.map(x => sleepStageMetrics(x.sleep)).filter(Boolean);
    const stageBaselineDays = base28Stages.length;
    const trend7dPct = recent7Stages.length
      ? round1(recent7Stages.reduce((a, x) => a + x.restorativePct, 0) / recent7Stages.length)
      : null;
    const stageBaselinePct = stageBaselineDays >= 1
      ? round1(median(base28Stages.map(x => x.restorativePct)))
      : null;
    const stageZ = (todayStages && stageBaselineDays >= 3)
      ? robustZ(todayStages.restorativePct, base28Stages.map(x => x.restorativePct), 4.0)
      : null;
    const stageDeltaPct = todayStages && stageBaselinePct !== null
      ? round1(todayStages.restorativePct - stageBaselinePct)
      : (trend7dPct !== null && stageBaselinePct !== null && stageBaselineDays >= 3 ? round1(trend7dPct - stageBaselinePct) : null);

    let stageStatus = 'unavailable';
    if (todayStages || recent7Stages.length) {
      const lowAbs = todayStages && (
        todayStages.restorativePct < 25 ||
        (sleepH !== null && sleepH >= 5 && todayStages.deepMin < 40 && todayStages.remMin < 50)
      );
      const dropVsBase = (stageZ !== null && stageZ <= -1.0) || (stageBaselineDays >= 3 && stageDeltaPct !== null && stageDeltaPct <= -5);
      const gainVsBase = (stageZ !== null && stageZ >= 0.8) || (stageBaselineDays >= 3 && stageDeltaPct !== null && stageDeltaPct >= 4);
      const strongAbs = todayStages && todayStages.restorativePct >= 44 && todayStages.deepMin >= 70 && (stageDeltaPct === null || stageDeltaPct >= 0);
      if (lowAbs || dropVsBase) stageStatus = 'declining';
      else if (gainVsBase || strongAbs) stageStatus = 'improving';
      else stageStatus = 'stable';
    }
    const STAGE_LABELS = {
      improving:   { vi: 'Sâu+REM tăng tốt',        en: 'Deep+REM improving' },
      stable:      { vi: 'Giai đoạn ổn định',       en: 'Stages steady' },
      declining:   { vi: 'Sâu+REM suy giảm',        en: 'Deep+REM declining' },
      unavailable: { vi: 'Chưa có dữ liệu giai đoạn', en: 'No stage data' },
    };
    const sleepStageTrend = {
      available: Boolean(todayStages || recent7Stages.length),
      hasToday: Boolean(todayStages),
      status: stageStatus,
      deepMin: todayStages ? todayStages.deepMin : null,
      remMin: todayStages ? todayStages.remMin : null,
      lightMin: todayStages ? todayStages.lightMin : null,
      awakeMin: todayStages ? todayStages.awakeMin : null,
      restorativeMin: todayStages ? todayStages.restorativeMin : null,
      restorativePct: todayStages ? todayStages.restorativePct : null,
      deepPct: todayStages ? todayStages.deepPct : null,
      remPct: todayStages ? todayStages.remPct : null,
      efficiencyPct: todayStages ? todayStages.efficiencyPct : null,
      trend7dPct,
      baselinePct: stageBaselinePct,
      deltaPct: stageDeltaPct,
      z: stageZ,
      baselineDays: stageBaselineDays,
      labelVi: STAGE_LABELS[stageStatus].vi,
      labelEn: STAGE_LABELS[stageStatus].en,
    };

    // 3. Breathing rate & SpO2 deltas + robust z-scores
    const breathArr = prev28.map(x => x.sleep ? num(x.sleep.breath) : null).filter(v => v !== null);
    const breathBase = breathArr.length >= 3 ? round1(median(breathArr)) : null;
    const breathDelta = breath !== null && breathBase !== null ? round1(breath - breathBase) : null;
    const breathZ = robustZ(breath, breathArr, 0.5);

    const spo2Arr = prev28.map(spo2OfDay).filter(v => v !== null);
    const spo2Base = spo2Arr.length >= 3 ? round1(median(spo2Arr)) : null;
    const spo2Delta = spo2 !== null && spo2Base !== null ? round1(spo2 - spo2Base) : null;
    // Positive dropZ means SpO2 dropped abnormally below baseline
    const spo2DropZ = spo2 !== null ? robustZ(-spo2, spo2Arr.map(v => -v), 0.8) : null;

    // 4. Optional HRV z-score
    const hrvArr = prev28.map(x => num(x.hrv)).filter(v => v !== null);
    const hrvBase = hrvArr.length >= 3 ? round1(median(hrvArr)) : null;
    const hrvZ = robustZ(hrv, hrvArr, 3.0);

    // 5. Remaining watch recovery hours as of 08:00 local on `date`
    let remainingRecoverH = 0;
    const morningMs = parseDate(date).setHours(8, 0, 0, 0);
    for (const s of (H.sessions || [])) {
      if (num(s.recoverH) > 0 && s.end) {
        const endMs = new Date(s.end).getTime();
        if (endMs <= morningMs) {
          const rem = (endMs + num(s.recoverH) * 3600000 - morningMs) / 3600000;
          if (rem > remainingRecoverH) remainingRecoverH = round1(rem);
        }
      }
    }

    // Score assembly (recovered baseline = 88, clamped 0..100; 3-day debt carries rolling sleep deficit without double-penalizing 6-7h nights)
    let score = 88;
    const why = [];

    if (sleepH !== null) {
      why.push(`ngủ ${sleepH}h`);
      if (sleepH >= targetSleepH) score += Math.min(6, Math.round((sleepH - targetSleepH) * 4));
      else if (sleepH < 6) score -= Math.round(5 + Math.min(12, (6 - sleepH) * 7));
    }

    if (sleepScore !== null) {
      if (sleepScore >= 82) score += 4;
      else if (sleepScore < 65) {
        score -= Math.min(8, Math.round((65 - sleepScore) * 0.35));
        why.push(`điểm ngủ ${sleepScore}`);
      }
    }

    if (sleepDebt3d !== null && sleepDebt3d >= 1.5) {
      const debtPen = Math.min(18, Math.round((sleepDebt3d - 1.2) * 3.5));
      score -= debtPen;
      why.push(`nợ ngủ 3 ngày ${sleepDebt3d}h`);
    }

    if (todayStages) {
      if (stageStatus === 'declining') {
        let stPen = 4;
        if ((stageZ !== null && stageZ <= -1.5) || (stageBaselineDays >= 3 && stageDeltaPct !== null && stageDeltaPct <= -8) || todayStages.restorativePct < 22) {
          stPen = 8;
        } else if ((stageZ !== null && stageZ <= -1.2) || (stageBaselineDays >= 3 && stageDeltaPct !== null && stageDeltaPct <= -6) || todayStages.restorativePct < 25) {
          stPen = 6;
        }
        score -= stPen;
        const dBit = (stageBaselineDays >= 3 && stageDeltaPct !== null) ? ` (${stageDeltaPct > 0 ? '+' : ''}${stageDeltaPct}% so nền)` : '';
        why.push(`Sâu+REM ${todayStages.restorativePct}%${dBit}`);
      } else if (stageStatus === 'improving') {
        score += (stageZ !== null && stageZ >= 1.2) ? 4 : 2;
        why.push(`Sâu+REM tốt (${todayStages.restorativePct}%)`);
      }
      if (todayStages.efficiencyPct !== null && todayStages.efficiencyPct < 80) {
        score -= Math.min(5, Math.round((82 - todayStages.efficiencyPct) * 0.5));
        why.push(`hiệu suất ngủ ${todayStages.efficiencyPct}%`);
      }
    }

    if (hrZ !== null) {
      const hrLabel = hrSource === 'night_hr' ? 'HR đêm' : hrSource === 'night_hr_est' ? 'HR đêm (ước tính)' : 'HR nghỉ';
      if (hrZ >= 0.8) {
        const cap = usedEstimatedHr ? 14 : 24;
        score -= Math.min(cap, Math.round((hrZ - 0.5) * (usedEstimatedHr ? 5.5 : 7.5)));
        why.push(`${hrLabel} +${fmtCleanNum(Math.max(0, hrDelta || 0))} bpm (z +${hrZ})`);
      } else if (hrZ <= -0.8) {
        score += Math.min(usedEstimatedHr ? 3 : 6, Math.round(Math.abs(hrZ + 0.5) * 3));
        why.push(`${hrLabel} tốt (${hrValue} bpm)`);
      }
    } else if (hrDelta !== null && hrDelta >= (hrBaselineDays < 3 ? 6 : 5)) {
      const cap = hrBaselineDays < 3 ? 8 : 15;
      score -= Math.min(cap, Math.round((hrDelta - 3) * (hrBaselineDays < 3 ? 1.8 : 2.5)));
      why.push(`HR nghỉ +${fmtCleanNum(hrDelta)} bpm`);
    }

    if ((breathDelta !== null && breathDelta >= 1.5) || (breathZ !== null && breathZ >= 2)) {
      score -= Math.min(12, Math.round(Math.max((breathDelta || 0) * 4, (breathZ || 0) * 3)));
      why.push(`nhịp thở +${fmtCleanNum(breathDelta || 0)}/phút`);
    }

    if ((spo2 !== null && spo2 < 94) || (spo2Delta !== null && spo2Delta <= -2) || (spo2DropZ !== null && spo2DropZ >= 2)) {
      const pen = Math.min(14, Math.round(Math.max(spo2 < 94 ? (95 - spo2) * 4 : 0, Math.abs(Math.min(0, spo2Delta || 0)) * 4, (spo2DropZ || 0) * 3)));
      score -= pen;
      why.push(`SpO2 ${spo2}%${spo2Delta !== null && spo2Delta <= -1.5 ? ` (${spo2Delta}%)` : ''}`);
    }

    if (hrvZ !== null) {
      if (hrvZ <= -1.5) { score -= 6; why.push(`HRV giảm (z ${hrvZ})`); }
      else if (hrvZ >= 1.0) score += 3;
    }

    if (remainingRecoverH >= 12) {
      score -= Math.min(8, Math.round(remainingRecoverH / 6));
      why.push(`còn ${Math.round(remainingRecoverH)}h hồi phục`);
    }

    // Early illness / gentle recovery warning (z >= 2 on optical night/rest HR or respiratory/SpO2 shift)
    const hrSpike = hrZ !== null && (!usedEstimatedHr ? hrZ >= 2 : hrZ >= 2.5);
    const respShift = (breathDelta !== null && breathDelta >= 1.5) || (breathZ !== null && breathZ >= 2);
    const spo2Shift = (spo2Delta !== null && spo2Delta <= -2) || (spo2DropZ !== null && spo2DropZ >= 2) || (spo2 !== null && spo2 < 94);

    let illnessWarning = { active: false, severity: null, message: null, short: null };
    if (hrSpike && !usedEstimatedHr && (respShift || spo2Shift)) {
      illnessWarning = {
        active: true,
        severity: 'high',
        short: 'Có thể sắp ốm → ưu tiên nghỉ',
        message: 'Nhịp tim ban đêm tăng cao (z ≥ 2) kèm nhịp thở/SpO2 lệch chuẩn — cơ thể có dấu hiệu chớm ốm hoặc quá tải, hôm nay nên nghỉ ngơi nhẹ nhàng.',
      };
      score = Math.min(score, 50);
    } else if (hrSpike || (breathZ !== null && breathZ >= 2) || (spo2DropZ !== null && spo2DropZ >= 2)) {
      illnessWarning = {
        active: true,
        severity: 'gentle',
        short: 'Chỉ số đêm lệch chuẩn (z ≥ 2) · tập nhẹ',
        message: 'Nhịp tim hoặc hô hấp ban đêm cao hơn nền 28 ngày (z ≥ 2) — cơ thể đang cần hồi phục thêm, nên giữ tạ vừa sức và tránh đẩy sát thất bại.',
      };
      score = Math.min(score, hrZ !== null && hrZ >= 3 && !usedEstimatedHr ? 52 : 68);
    }

    score = clamp(Math.round(score), 0, 100);
    const level = score >= 75 ? 'good' : score >= 55 ? 'mid' : 'low';

    // Data coverage & graceful sparse-watch fallback telemetry
    const hasSleep = sleepH !== null;
    const hasStages = Boolean(todayStages);
    const hasHr = hrValue !== null;
    const hasHrBaseline = hrZ !== null;
    const confidence = (hasSleep && hasHr && hasHrBaseline && !usedEstimatedHr && !usedManualSleep && !usedRecentFallback)
      ? 'high'
      : ((hasSleep && (hasHr || hasStages)) || (hasHr && hasHrBaseline)) && !usedRecentFallback
        ? 'medium'
        : 'low';
    const sparse = confidence !== 'high';

    let fallbackNote = null;
    if (usedRecentFallback) {
      fallbackNote = 'Chưa có dữ liệu đồng hồ hôm nay — ước tính tạm từ 3 ngày gần nhất.';
    } else if (usedManualSleep && !hasHr) {
      fallbackNote = 'Đang tính từ giờ ngủ tự nhập (chưa có dữ liệu nhịp tim đồng hồ).';
    } else if (!hasHr && hasSleep) {
      fallbackNote = hasStages
        ? 'Thiếu HR đêm/nghỉ từ đồng hồ — đang chấm theo giấc ngủ & giai đoạn Sâu/REM.'
        : 'Thiếu HR đêm/nghỉ & phân tầng ngủ — đang chấm tạm theo tổng giờ ngủ.';
    } else if (usedEstimatedHr) {
      fallbackNote = hasHrBaseline
        ? 'Chưa có HR ngủ chính thức — đang dùng tạm HR ước tính ban đêm từ biểu đồ giờ.'
        : `Dùng tạm HR ban đêm ước tính · đang xây nền (${hrBaselineDays}/3 ngày).`;
    } else if (hasHr && !hasHrBaseline) {
      fallbackNote = `Đang xây nền nhịp tim (${hrBaselineDays}/3 ngày) — z-score sẽ chính xác hơn khi đủ 3 đêm.`;
    } else if (!hasSleep && hasHr) {
      fallbackNote = 'Chưa có dữ liệu giấc ngủ đêm qua — đang chấm tạm theo nhịp tim nghỉ.';
    } else if (usedPrevDayHr) {
      fallbackNote = 'Chưa có HR đêm/nghỉ hôm nay — đang dùng tạm HR nghỉ hôm qua so nền 28 ngày.';
    } else if (!hasStages && hasSleep) {
      fallbackNote = 'Chưa có dữ liệu giai đoạn ngủ (Sâu/REM) — đang chấm theo giờ ngủ & HR z-score.';
    }

    let advice = 'Tập đúng giáo án, ưu tiên kỹ thuật và đẩy tiến bộ.';
    if (illnessWarning.active && illnessWarning.severity === 'high') {
      advice = 'Có thể sắp ốm → ưu tiên nghỉ, ngủ sớm hoặc chỉ giãn cơ nhẹ 10–15 phút.';
    } else if (level === 'mid') {
      advice = 'Giữ mức tạ, để dư RIR 2–3 và có thể bớt 1 hiệp cuối ở các bài cô lập.';
    } else if (level === 'low') {
      advice = 'Cắt ~40% số hiệp hôm nay, hoặc chuyển sang đi bộ Zone 2 / mobility 15–20 phút.';
    }

    return {
      score,
      level,
      advice,
      confidence,
      sparse,
      fallbackNote,
      dataCoverage: {
        hasSleep,
        hasStages,
        hasHr,
        hasHrBaseline,
        hrBaselineDays,
        stageBaselineDays,
        usedEstimatedHr,
        usedPrevDayHr,
        usedManualSleep,
        usedRecentFallback,
      },
      sleepStageTrend,
      illnessWarning,
      earlyIllnessWarning: illnessWarning.active,
      stressUsed: false, // explicit guarantee per user preference
      why,
      metrics: {
        sleepH,
        sleepScore,
        sleepDebt3d,
        deepMin: sleepStageTrend.deepMin,
        remMin: sleepStageTrend.remMin,
        restorativePct: sleepStageTrend.restorativePct,
        stageTrend7dPct: sleepStageTrend.trend7dPct,
        stageBaselinePct: sleepStageTrend.baselinePct,
        stageDeltaPct: sleepStageTrend.deltaPct,
        stageZ: sleepStageTrend.z,
        efficiencyPct: sleepStageTrend.efficiencyPct,
        hrValue,
        hrSource,
        hrBaseline,
        hrBaselineDays,
        hrDelta,
        hrZ,
        breath,
        breathBase,
        breathDelta,
        breathZ,
        spo2,
        spo2Base,
        spo2Delta,
        spo2DropZ,
        hrv,
        hrvBase,
        hrvZ,
        remainingRecoverH,
      },
      planAdjustment: {
        setMultiplier: level === 'good' ? 1.0 : level === 'mid' ? 0.85 : 0.6,
        targetRir: level === 'good' ? null : level === 'mid' ? '2–3' : '3–4',
        dropIsolationSet: level !== 'good',
        preferMobility: level === 'low',
      },
    };
  }

  function renderReadinessBreakdownHTML(rd2, options = {}) {
    if (!rd2) return '';
    const lang = options.lang === 'en' ? 'en' : 'vi';
    const isEn = lang === 'en';
    const m = rd2.metrics || {};
    const st = rd2.sleepStageTrend || {};
    const cov = rd2.dataCoverage || {};
    const col = rd2.level === 'good' ? 'var(--ok)' : rd2.level === 'mid' ? 'var(--pr)' : 'var(--bad)';
    const lvlTxt = isEn
      ? (rd2.level === 'good' ? 'Ready' : rd2.level === 'mid' ? 'Moderate' : 'Low')
      : (rd2.level === 'good' ? 'Tốt' : rd2.level === 'mid' ? 'Trung bình' : 'Thấp');

    // Confidence / sparse badge
    let confBadge = '';
    if (rd2.sparse) {
      const confTxt = isEn
        ? (rd2.confidence === 'low' ? 'Sparse data' : 'Partial data')
        : (rd2.confidence === 'low' ? 'Dữ liệu ít' : 'Đang xây nền');
      confBadge = `<span class="badge rd-conf">${esc(confTxt)}</span>`;
    }

    // 1. Sleep stat
    const sleepVal = m.sleepH !== null && m.sleepH !== undefined ? `${m.sleepH}h` : '—';
    const sleepSub = m.sleepDebt3d >= 1.5
      ? (isEn ? `3d debt ${m.sleepDebt3d}h` : `nợ 3 ngày ${m.sleepDebt3d}h`)
      : (m.sleepScore ? (isEn ? `score ${m.sleepScore}` : `điểm ${m.sleepScore}`) : '');

    // 2. Sleep-stage trend stat (falls back to SpO2 when stages missing)
    let stageLabel = isEn ? 'Deep + REM' : 'Sâu + REM';
    let stageVal = '—';
    let stageSub = '';
    let stageCol = '';
    if (st.available && st.restorativePct !== null) {
      const arrow = st.status === 'improving' ? '↑ ' : st.status === 'declining' ? '↓ ' : '';
      stageVal = `${arrow}${st.restorativePct}%`;
      stageCol = st.status === 'improving' ? 'var(--ok)' : st.status === 'declining' ? 'var(--pr)' : '';
      if (st.deltaPct !== null && st.baselineDays >= 3) {
        stageSub = `${st.deltaPct >= 0 ? '+' : ''}${st.deltaPct}% ${isEn ? 'vs base' : 'so nền'}`;
      } else if (st.deepMin !== null && st.remMin !== null) {
        stageSub = isEn ? `D ${st.deepMin}′ · R ${st.remMin}′` : `Sâu ${st.deepMin}′ · REM ${st.remMin}′`;
      }
    } else if (m.spo2) {
      stageLabel = 'SpO2';
      stageVal = `${m.spo2}%`;
      stageSub = m.spo2Delta !== null ? `${m.spo2Delta >= 0 ? '+' : ''}${m.spo2Delta}%` : '';
    } else if (st.available && st.trend7dPct !== null) {
      stageVal = `${st.trend7dPct}%`;
      stageSub = isEn ? '7d avg' : 'TB 7 ngày';
    } else {
      stageSub = isEn ? 'No stages' : 'Chưa có tầng ngủ';
    }

    // 3. HR z-score stat
    const hrLabel = m.hrSource === 'night_hr' || m.hrSource === 'night_hr_est'
      ? (isEn ? 'Night HR' : 'HR đêm')
      : (isEn ? 'Rest HR' : 'HR nghỉ');
    const hrVal = m.hrValue !== null && m.hrValue !== undefined ? `${m.hrValue} bpm` : '—';
    let hrSub = '';
    let hrCol = '';
    if (m.hrZ !== null && m.hrZ !== undefined) {
      hrSub = `z ${m.hrZ >= 0 ? '+' : ''}${m.hrZ}`;
      if (m.hrZ >= 1.5) hrCol = 'var(--bad)';
      else if (m.hrZ >= 0.8) hrCol = 'var(--pr)';
      else if (m.hrZ <= -0.8) hrCol = 'var(--ok)';
    } else if (m.hrValue !== null && m.hrValue !== undefined) {
      hrSub = isEn ? `base ${cov.hrBaselineDays || 0}/3d` : `nền ${cov.hrBaselineDays || 0}/3 đêm`;
    } else {
      hrSub = isEn ? 'No watch HR' : 'Chưa có HR';
    }

    const pills = [
      { k: isEn ? 'Sleep' : 'Giấc ngủ', v: sleepVal, sub: sleepSub, c: '' },
      { k: stageLabel, v: stageVal, sub: stageSub, c: stageCol },
      { k: hrLabel, v: hrVal, sub: hrSub, c: hrCol },
    ];

    return `<div class="rd-v2">
      <div class="between" style="gap:8px;align-items:center">
        <div class="row" style="gap:8px;min-width:0">
          <span class="badge num" style="background:${col};color:#0b0d10;font-size:13px;padding:3px 9px">${rd2.score}/100</span>
          <b style="color:${col};font-size:17px">${esc(lvlTxt)}</b>
          ${confBadge}
        </div>
        <span class="tiny muted ellipsis">${esc((rd2.why || []).slice(0, 3).join(' · '))}</span>
      </div>
      ${rd2.illnessWarning && rd2.illnessWarning.active ? `<div class="notice" style="margin:10px 0 0">${esc(rd2.illnessWarning.message)}</div>` : ''}
      <div class="grid3 rd-grid" style="margin-top:10px">${pills.map(p => `<div class="rd-cell">
        <div class="tiny muted">${esc(p.k)}</div>
        <b class="num" ${p.c ? `style="color:${p.c}"` : ''}>${esc(p.v)}</b>
        ${p.sub ? `<div class="tiny dim ellipsis">${esc(p.sub)}</div>` : ''}
      </div>`).join('')}</div>
      ${rd2.fallbackNote ? `<div class="rd-fallback tiny muted">${esc(rd2.fallbackNote)}</div>` : ''}
      <p class="small" style="margin:8px 0 0;color:${col}">${esc(rd2.advice)}</p>
    </div>`;
  }

  function adjustWorkoutForReadiness(db, workout, readinessResult) {
    const rd = readinessResult || computeReadinessV2(db);
    if (!workout || !rd || rd.level === 'good') return { changed: false, items: (workout && workout.items) || [] };
    const exById = {};
    for (const e of ((db && db.exercises) || [])) exById[e.id] = e;
    const adjusted = workout.items.map(it => {
      const copy = JSON.parse(JSON.stringify(it));
      if (copy.type === 'cardio' || copy.type === 'info') return copy;
      const ex = exById[copy.exerciseId] || {};
      const isIsolation = (ex.muscles || []).length <= 1;
      const curSets = copy.sets.length;
      let nextCount = curSets;
      if (rd.level === 'mid') {
        if (isIsolation && curSets > 1) nextCount = curSets - 1;
        copy.note = copy.note || 'Hồi phục TB: giữ tạ, mục tiêu RIR 2–3';
      } else {
        nextCount = Math.max(1, Math.round(curSets * 0.6));
        copy.note = copy.note || 'Hồi phục thấp: giảm ~40% số hiệp, RIR 3–4';
      }
      while (copy.sets.length > nextCount && !copy.sets[copy.sets.length - 1].done) copy.sets.pop();
      return copy;
    });
    return { changed: true, level: rd.level, score: rd.score, items: adjusted };
  }

  // =========================================================================
  // 4B. WEEKLY NUTRITION TDEE AUTO-TUNE (10-DAY EMA BODY-WEIGHT SLOPE)
  // =========================================================================

  const GOAL_SLOPE_BANDS = {
    bulk:     { min: 0.10, max: 0.25, kcalDelta: 250,  labelVi: 'Tăng cơ' },
    cut:      { min: -0.70, max: -0.30, kcalDelta: -400, labelVi: 'Giảm mỡ' },
    maintain: { min: -0.10, max: 0.10, kcalDelta: 0,    labelVi: 'Duy trì' },
  };

  function olsSlopePerDay(points) {
    if (!points || points.length < 2) return null;
    const n = points.length;
    const mx = points.reduce((a, p) => a + p[0], 0) / n;
    const my = points.reduce((a, p) => a + p[1], 0) / n;
    const sxx = points.reduce((a, p) => a + (p[0] - mx) * (p[0] - mx), 0);
    if (sxx <= 1e-9) return null;
    const sxy = points.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
    return sxy / sxx;
  }

  /**
   * Smooths body-weight records up to `date` using a 10-day EMA (`alpha = 2 / 11`)
   * over a continuous daily grid with linear interpolation for skipped weigh-in days,
   * seeded in steady-state so linear trends suffer zero warm-up lag bias.
   */
  function emaSmoothBodyWeight(bodyEntries, date = localDate(), spanDays = 10) {
    const byDate = {};
    for (const b of (bodyEntries || [])) {
      const k = num(b && b.kg);
      if (b && b.date && b.date <= date && k > 0) byDate[b.date] = k;
    }
    const rawDates = Object.keys(byDate).sort();
    if (!rawDates.length) return { series: [], latestEma: null, rawCount: 0 };

    // Use up to 42 days back so EMA is well-settled without scanning years of data
    const minWindowDate = addDays(date, -42);
    const startIdx = Math.max(0, rawDates.findIndex(d => d >= minWindowDate));
    const usedDates = rawDates.slice(startIdx >= 0 ? startIdx : 0);
    const d0 = usedDates[0];
    const dEnd = usedDates[usedDates.length - 1];
    const t0Ms = parseDate(d0).getTime();
    const dayIdx = d => Math.round((parseDate(d).getTime() - t0Ms) / 86400000);
    const totalDays = dayIdx(dEnd);

    const rawPts = usedDates.map(d => [dayIdx(d), byDate[d]]);
    const alpha = 2 / (spanDays + 1);

    // Pre-seed initial steady-state lag L = (1 - alpha) / alpha using early slope so short 7-14d windows aren't lag-biased
    const seedSlice = rawPts.slice(0, Math.min(rawPts.length, 10));
    const initSlope = olsSlopePerDay(seedSlice) || 0;
    const initIntercept = seedSlice.length
      ? (seedSlice.reduce((a, p) => a + p[1], 0) / seedSlice.length) - initSlope * (seedSlice.reduce((a, p) => a + p[0], 0) / seedSlice.length)
      : rawPts[0][1];
    const lag = (1 - alpha) / alpha;
    let ema = (initIntercept - (1 / alpha) * initSlope);

    // Build daily series from d0..dEnd interpolating gaps between weigh-ins
    const series = [];
    let seg = 0;
    for (let t = 0; t <= totalDays; t++) {
      while (seg + 1 < rawPts.length && rawPts[seg + 1][0] < t) seg++;
      let interpKg = rawPts[seg][1];
      if (seg + 1 < rawPts.length && rawPts[seg + 1][0] > rawPts[seg][0] && t > rawPts[seg][0]) {
        const [tA, yA] = rawPts[seg];
        const [tB, yB] = rawPts[seg + 1];
        interpKg = yA + ((t - tA) / (tB - tA)) * (yB - yA);
      }
      ema = alpha * interpKg + (1 - alpha) * ema;
      const curDate = addDays(d0, t);
      series.push({
        date: curDate,
        dayOffset: Math.round((parseDate(curDate).getTime() - parseDate(date).getTime()) / 86400000),
        rawKg: byDate[curDate] !== undefined ? byDate[curDate] : null,
        emaKg: round2(ema),
      });
    }
    return {
      series,
      latestEma: series.length ? series[series.length - 1].emaKg : null,
      rawCount: usedDates.length,
    };
  }

  function dailyIntakeKcal(db, d) {
    const day = db && db.nutrition && db.nutrition.days && db.nutrition.days[d];
    if (!day) return null;
    if (num(day.kcal) !== null && (!Array.isArray(day.entries) || !day.entries.length)) return num(day.kcal);
    const entries = day.entries || [];
    if (!entries.length) return null;
    return Math.round(entries.reduce((s, e) => s + (num(e.kcal) || 0), 0));
  }

  /**
   * Weekly Nutrition TDEE Auto-Tune:
   * - 10-day EMA body-weight slope (kg/week)
   * - Empirical TDEE = avg_intake - (weekly_slope * 7700 / 7)
   * - Weekly +100 / -100 / 0 kcal TDEE/target adjustment suggestion
   */
  function computeNutritionAutoTune(db, date = localDate()) {
    const nut = (db && db.nutrition) || {};
    const goal = GOAL_SLOPE_BANDS[nut.goal] ? nut.goal : 'maintain';
    const band = GOAL_SLOPE_BANDS[goal];
    const L = getL();

    const emaRes = emaSmoothBodyWeight((db && db.body) || [], date, 10);
    // Recent 14-day weigh-ins & EMA slope over last 10-14 days
    const recentRawCount = emaRes.series.filter(p => p.dayOffset > -21 && p.rawKg !== null).length;
    const slopeWindow = emaRes.series.filter(p => p.dayOffset >= -13 && p.dayOffset <= 0);
    const dailySlope = slopeWindow.length >= 4 ? olsSlopePerDay(slopeWindow.map(p => [p.dayOffset, p.emaKg])) : null;
    const weeklySlopeKg = dailySlope !== null ? round2(dailySlope * 7) : null;

    // Prior week slope check (days -14..-7) for 2-week persistence flag
    const prevSlopeWin = emaRes.series.filter(p => p.dayOffset >= -14 && p.dayOffset <= -7);
    const prevDailySlope = prevSlopeWin.length >= 4 ? olsSlopePerDay(prevSlopeWin.map(p => [p.dayOffset, p.emaKg])) : null;
    const prevWeekSlopeKg = prevDailySlope !== null ? round2(prevDailySlope * 7) : null;

    // Intake window: check [date-6..date] vs [date-7..date-1] so morning incomplete today doesn't skew average
    const winIncToday = [...Array(7)].map((_, i) => dailyIntakeKcal(db, addDays(date, -i))).filter(k => k !== null && k >= 500);
    const winPrev7 = [...Array(7)].map((_, i) => dailyIntakeKcal(db, addDays(date, -i - 1))).filter(k => k !== null && k >= 500);
    const intakeDays = winIncToday.length >= winPrev7.length ? winIncToday : winPrev7;
    const loggedDays = intakeDays.length;
    const avgIntakeKcal = loggedDays ? Math.round(intakeDays.reduce((a, b) => a + b, 0) / loggedDays) : null;

    const baseTargets = L ? L.nutritionTargets(db, date) : null;
    const currentTargetKcal = num(nut.customKcal) || (baseTargets && baseTargets.kcal) || null;

    if (loggedDays < 5 || recentRawCount < 3 || weeklySlopeKg === null) {
      return {
        ready: false,
        date,
        goal,
        targetSlopeBand: [band.min, band.max],
        emaWeightKg: emaRes.latestEma,
        emaSeries: emaRes.series.slice(-14),
        weeklySlopeKg,
        prevWeekSlopeKg,
        twoWeekConfirmed: false,
        loggedDays,
        weighInCount: recentRawCount,
        avgIntakeKcal,
        estimatedTdee: null,
        currentTargetKcal,
        suggestedDeltaKcal: 0,
        suggestedKcal: currentTargetKcal,
        status: 'insufficient_data',
        summary: `Cần ít nhất 5/7 ngày ghi calo (hiện ${loggedDays}/7) và 3 lần cân nặng (hiện ${recentRawCount}) để tự chỉnh TDEE.`,
      };
    }

    // Core energy balance equation: TDEE = avg_intake - (weekly_slope * 7700 / 7)
    const estimatedTdee = Math.round(avgIntakeKcal - (weeklySlopeKg * 7700 / 7));

    let suggestedDeltaKcal = 0;
    let status = 'on_track';
    if (weeklySlopeKg < band.min) {
      suggestedDeltaKcal = 100;
      status = 'increase';
    } else if (weeklySlopeKg > band.max) {
      suggestedDeltaKcal = -100;
      status = 'decrease';
    }

    const twoWeekConfirmed = prevWeekSlopeKg !== null && (
      (status === 'increase' && prevWeekSlopeKg < band.min) ||
      (status === 'decrease' && prevWeekSlopeKg > band.max)
    );

    const baselineTarget = currentTargetKcal || Math.round((estimatedTdee + band.kcalDelta) / 10) * 10;
    const suggestedKcal = Math.round((baselineTarget + suggestedDeltaKcal) / 10) * 10;

    const fmtSlope = v => `${v > 0 ? '+' : ''}${v.toFixed(2)} kg/tuần`;
    const bandStr = `${band.min > 0 ? '+' : ''}${band.min} đến ${band.max > 0 ? '+' : ''}${band.max} kg/tuần`;
    const actionStr = suggestedDeltaKcal > 0
      ? `Đề xuất +${suggestedDeltaKcal} kcal (${suggestedKcal} kcal/ngày)`
      : suggestedDeltaKcal < 0
        ? `Đề xuất ${suggestedDeltaKcal} kcal (${suggestedKcal} kcal/ngày)`
        : `Đúng tiến độ → giữ ${baselineTarget} kcal/ngày`;

    return {
      ready: true,
      date,
      goal,
      targetSlopeBand: [band.min, band.max],
      emaWeightKg: emaRes.latestEma,
      emaSeries: emaRes.series.slice(-14),
      weeklySlopeKg,
      prevWeekSlopeKg,
      twoWeekConfirmed,
      loggedDays,
      weighInCount: recentRawCount,
      avgIntakeKcal,
      estimatedTdee,
      currentTargetKcal: baselineTarget,
      suggestedDeltaKcal,
      suggestedKcal,
      status,
      summary: `EMA 10 ngày: ${fmtSlope(weeklySlopeKg)} (mục tiêu ${bandStr}) · TDEE thực tế ≈ ${estimatedTdee} kcal → ${actionStr}.`,
    };
  }

  // =========================================================================
  // 5. WEEKLY MUSCLE TARGET BANDS (WITH CHEST+SHOULDERS & BACK+LATS PRIORITY)
  // =========================================================================

  // Major muscles: 10-16 hard sets/week; Smaller muscles: 6-12 hard sets/week
  const DEFAULT_MUSCLE_TARGETS = {
    'Ngực':      { min: 10, max: 16, category: 'major' },
    'Lưng':      { min: 10, max: 16, category: 'major' },
    'Vai':       { min: 10, max: 16, category: 'major' },
    'Đùi trước': { min: 10, max: 16, category: 'major' },
    'Đùi sau':   { min: 10, max: 16, category: 'major' },
    'Mông':      { min: 10, max: 16, category: 'major' },
    'Tay trước': { min: 6,  max: 12, category: 'small' },
    'Tay sau':   { min: 6,  max: 12, category: 'small' },
    'Bắp chân':  { min: 6,  max: 12, category: 'small' },
    'Core':      { min: 6,  max: 12, category: 'small' },
  };

  // Default priority focus: Chest + Shoulders (Ngực + Vai) and Back + Lats (Lưng + Xô)
  const DEFAULT_PRIORITY_MUSCLES = ['Ngực', 'Vai', 'Lưng'];
  const DEFAULT_PRIORITY_GROUPS = [
    {
      id: 'chest_shoulders',
      labelVi: 'Ngực + Vai',
      labelEn: 'Chest + Shoulders',
      tagVi: 'Ưu tiên Ngực + Vai',
      tagEn: 'Chest + Shoulders Priority',
      muscles: ['Ngực', 'Vai'],
      trackLats: false,
    },
    {
      id: 'back_lats',
      labelVi: 'Lưng + Xô',
      labelEn: 'Back + Lats',
      tagVi: 'Ưu tiên Lưng + Xô',
      tagEn: 'Back + Lats Priority',
      muscles: ['Lưng'],
      trackLats: true,
    },
  ];

  // Fractional credit toward Lats (Xô) for back exercises (1.0 vertical pull / primary lats, 0.5 lat-involved rows)
  function latCreditOf(ex, it) {
    const obj = ex || it || {};
    const sub = obj.subMuscles || {};
    if (Array.isArray(sub.primary) && sub.primary.includes('lats')) return 1;
    if (Array.isArray(sub.secondary) && sub.secondary.includes('lats')) return 0.5;
    if (obj.movementPattern === 'vertical_pull') return 1;
    const txt = String((obj.name || '') + ' ' + (obj.nameEn || '') + ' ' + ((it && it.name) || ''));
    if (/\b(pull[- ]?up|chin[- ]?up|lat\s*pulldown|pullover|straight[- ]?arm)\b|kéo xô|kéo xà/i.test(txt)) return 1;
    const ms = (ex && ex.muscles) || (it && it.muscles) || [];
    if (ms[0] === 'Lưng' && /\b(row|lat)\b|xô/i.test(txt + ' ' + (obj.focus || ''))) return 0.5;
    return 0;
  }

  function priorityGroupOf(muscle) {
    if (muscle === 'Ngực' || muscle === 'Vai') return 'chest_shoulders';
    if (muscle === 'Lưng') return 'back_lats';
    return null;
  }

  function resolveMuscleBand(muscle, customMap) {
    const base = DEFAULT_MUSCLE_TARGETS[muscle] || { min: 6, max: 12, category: 'small' };
    const ov = customMap && customMap[muscle];
    if (!ov) return { min: base.min, max: base.max, category: base.category };
    if (Array.isArray(ov) && ov.length >= 2) {
      const lo = Math.max(0, num(ov[0]) ?? base.min);
      const hi = Math.max(lo, num(ov[1]) ?? base.max);
      return { min: lo, max: hi, category: base.category };
    }
    if (typeof ov === 'object') {
      const lo = Math.max(0, num(ov.min) ?? base.min);
      const hi = Math.max(lo, num(ov.max) ?? base.max);
      return { min: lo, max: hi, category: ov.category || base.category };
    }
    return { min: base.min, max: base.max, category: base.category };
  }

  function muscleTargetProgress(db, weekStart = null, options = {}) {
    const wk = weekStartOf(weekStart || localDate());
    const wkEnd = addDays(wk, 6);
    const opts = options || {};
    const customTargets = Object.assign({}, (db && db.settings && db.settings.muscleTargets) || {}, opts.targets || {});
    const rawPriority = Array.isArray(opts.priorityMuscles)
      ? opts.priorityMuscles
      : (db && db.settings && Array.isArray(db.settings.priorityMuscles))
        ? db.settings.priorityMuscles
        : DEFAULT_PRIORITY_MUSCLES;
    const prioritySet = new Set(rawPriority);

    const exMap = {};
    for (const e of ((db && db.exercises) || [])) exMap[e.id] = e;

    const rawCounts = {};
    let totalHardSets = 0;
    let rawLatSets = 0;
    const workouts = ((db && db.workouts) || []).filter(w =>
      (w.status === 'done' || (opts.includeActive && w.status === 'active')) && w.date >= wk && w.date <= wkEnd
    );

    for (const w of workouts) {
      for (const it of (w.items || [])) {
        if (it.type === 'cardio' || it.type === 'info') continue;
        const n = (it.sets || []).filter(s => s && s.done && !s.warmup).length;
        if (!n) continue;
        totalHardSets += n;
        const ex = exMap[it.exerciseId];
        const ms = (ex && ex.muscles) || it.muscles || [];
        const priSub = (ex && ex.subMuscles && Array.isArray(ex.subMuscles.primary)) ? ex.subMuscles.primary : [];
        const skipPrimary = priSub.length > 0 && priSub.every(sm => sm === 'adductors' || sm === 'forearms');
        ms.forEach((m, idx) => {
          if (m === 'Cardio' || m === 'Mobility' || m === 'Toàn thân') return;
          if (idx === 0 && skipPrimary && (m === 'Đùi trước' || m === 'Tay trước')) return;
          rawCounts[m] = (rawCounts[m] || 0) + n * (idx === 0 ? 1 : 0.5);
        });
        const lw = latCreditOf(ex, it);
        if (lw > 0) rawLatSets += n * lw;
      }
    }

    const latSets = round1(Math.min(rawCounts['Lưng'] || rawLatSets, rawLatSets));
    const allNames = [...new Set([...Object.keys(DEFAULT_MUSCLE_TARGETS), ...Object.keys(customTargets), ...Object.keys(rawCounts)])];
    // Order priority muscles first (Ngực, Vai, Lưng by default) while preserving canonical order within each tier
    const orderedNames = [
      ...rawPriority.filter(m => allNames.includes(m)),
      ...allNames.filter(m => !prioritySet.has(m)),
    ];
    const muscles = [];
    const byMuscle = {};

    for (const m of orderedNames) {
      const band = resolveMuscleBand(m, customTargets);
      const sets = round1(rawCounts[m] || 0);
      const deficit = sets < band.min ? round1(band.min - sets) : 0;
      const surplus = sets > band.max ? round1(sets - band.max) : 0;
      const status = sets < band.min ? 'below' : sets <= band.max ? 'in_band' : 'above';
      const pct = band.max > 0 ? clamp(Math.round((sets / band.max) * 100), 0, 100) : 100;
      const pctOfMin = band.min > 0 ? clamp(Math.round((sets / band.min) * 100), 0, 100) : 100;
      const isPriority = prioritySet.has(m);
      const pGroup = isPriority ? priorityGroupOf(m) : null;
      const message = status === 'below'
        ? `${m} còn thiếu ${fmtCleanNum(deficit)} hiệp`
        : status === 'in_band'
          ? `${m} đạt ngưỡng tối ưu (${fmtCleanNum(sets)}/${band.min}–${band.max} hiệp)`
          : `${m} vượt ngưỡng (+${fmtCleanNum(surplus)} hiệp trên ${band.max})`;

      const entry = {
        muscle: m,
        category: band.category,
        priority: isPriority,
        priorityGroup: pGroup,
        sets,
        min: band.min,
        max: band.max,
        deficit,
        remaining: deficit,
        surplus,
        status,
        pct,
        pctOfMin,
        message,
      };
      muscles.push(entry);
      byMuscle[m] = entry;
    }

    // Combined priority focus blocks: Chest + Shoulders (Ngực + Vai) and Back + Lats (Lưng + Xô)
    const priorityGroups = DEFAULT_PRIORITY_GROUPS.map(g => {
      const members = g.muscles.map(m => byMuscle[m]).filter(Boolean);
      const sets = round1(members.reduce((a, x) => a + x.sets, 0));
      const min = round1(members.reduce((a, x) => a + x.min, 0));
      const max = round1(members.reduce((a, x) => a + x.max, 0));
      const deficit = sets < min ? round1(min - sets) : 0;
      const surplus = sets > max ? round1(sets - max) : 0;
      const status = sets < min ? 'below' : sets <= max ? 'in_band' : 'above';
      const pct = max > 0 ? clamp(Math.round((sets / max) * 100), 0, 100) : 100;
      const pctOfMin = min > 0 ? clamp(Math.round((sets / min) * 100), 0, 100) : 100;
      const gLatSets = g.trackLats ? latSets : null;
      const upperBackSets = g.trackLats ? round1(Math.max(0, sets - latSets)) : null;
      const active = g.muscles.some(m => prioritySet.has(m));
      const message = status === 'below'
        ? `${g.labelVi} còn thiếu ${fmtCleanNum(deficit)} hiệp (${fmtCleanNum(sets)}/${min}–${max})`
        : status === 'in_band'
          ? `${g.labelVi} đạt chuẩn (${fmtCleanNum(sets)}/${min}–${max} hiệp)`
          : `${g.labelVi} vượt ngưỡng (+${fmtCleanNum(surplus)} hiệp)`;
      return {
        id: g.id,
        labelVi: g.labelVi,
        labelEn: g.labelEn,
        tagVi: g.tagVi,
        tagEn: g.tagEn,
        muscles: g.muscles.slice(),
        active,
        sets,
        min,
        max,
        deficit,
        surplus,
        status,
        pct,
        pctOfMin,
        latSets: gLatSets,
        upperBackSets,
        breakdown: members.map(x => ({ muscle: x.muscle, sets: x.sets, min: x.min, max: x.max, status: x.status, deficit: x.deficit, pctOfMin: x.pctOfMin })),
        message,
      };
    });

    const deficits = muscles
      .filter(x => x.status === 'below')
      .sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0) || b.deficit - a.deficit);
    const priorityDeficits = deficits.filter(x => x.priority);

    return {
      weekStart: wk,
      weekEnd: wkEnd,
      workoutCount: workouts.length,
      totalHardSets,
      latSets,
      priorityMuscles: [...prioritySet],
      priorityGroups,
      muscles,
      byMuscle,
      deficits,
      priorityDeficits,
      deficitMessages: deficits.map(d => d.message),
      inBandCount: muscles.filter(x => x.status === 'in_band').length,
      belowCount: deficits.length,
      aboveCount: muscles.filter(x => x.status === 'above').length,
    };
  }

  function renderMuscleTargetsHTML(progress, options = {}) {
    if (!progress || !progress.muscles) return '';
    const isEn = options.lang === 'en';
    const compact = Boolean(options.compact);
    const mLbl = m => isEn ? (MUSCLE_EN[m] || m) : m;

    const statusColor = st => st === 'in_band' ? 'var(--ok)' : st === 'above' ? 'var(--info)' : 'var(--pr)';
    const statusPill = (item) => {
      if (item.status === 'in_band') {
        return `<span class="badge ok">${isEn ? 'On target' : 'Đạt chuẩn'}</span>`;
      }
      if (item.status === 'above') {
        return `<span class="badge mt-above">+${fmtCleanNum(item.surplus)} ${isEn ? 'over' : 'vượt'}</span>`;
      }
      return `<span class="badge pr">${isEn ? `−${fmtCleanNum(item.deficit)} left` : `Thiếu ${fmtCleanNum(item.deficit)}`}</span>`;
    };

    const barHTML = (sets, min, max, status) => {
      const scaleMax = Math.max(max * 1.15, sets, 1);
      const fillW = clamp((sets / scaleMax) * 100, 0, 100).toFixed(1);
      const bandL = clamp((min / scaleMax) * 100, 0, 100).toFixed(1);
      const bandW = clamp(((max - min) / scaleMax) * 100, 0, 100).toFixed(1);
      const maxL = clamp((max / scaleMax) * 100, 0, 100).toFixed(1);
      const col = statusColor(status);
      return `<div class="track mt-track" aria-hidden="true">
        <div class="mt-band" style="left:${bandL}%;width:${bandW}%"></div>
        <div class="fill mt-fill" style="width:${fillW}%;background:${col}"></div>
        <div class="mt-tick" style="left:${bandL}%"></div>
        <div class="mt-tick mt-tick-max" style="left:${maxL}%"></div>
      </div>`;
    };

    // Priority Focus Blocks (Chest + Shoulders, Back + Lats)
    const activePrioGroups = (progress.priorityGroups || []).filter(g => g.active);
    let prioHTML = '';
    if (activePrioGroups.length) {
      prioHTML = `<div class="mt-prio-grid">${activePrioGroups.map(g => {
        const title = isEn ? g.labelEn : g.labelVi;
        const subLine = g.id === 'back_lats'
          ? (isEn
            ? `Lats: ${fmtCleanNum(g.latSets || 0)} sets · Mid/Upper back: ${fmtCleanNum(g.upperBackSets || 0)}`
            : `Xô (lats): ${fmtCleanNum(g.latSets || 0)} hiệp · Lưng giữa/trên: ${fmtCleanNum(g.upperBackSets || 0)}`)
          : g.breakdown.map(b => `${mLbl(b.muscle)} ${fmtCleanNum(b.sets)}/${b.min}–${b.max}`).join(' · ');
        return `<div class="mt-prio-card" data-prio-group="${esc(g.id)}">
          <div class="between" style="gap:6px">
            <span class="mt-prio-title"><span class="mt-star" aria-hidden="true">★</span><b>${esc(title)}</b></span>
            ${statusPill(g)}
          </div>
          <div class="between tiny" style="margin:6px 0 4px">
            <span class="num"><b style="font-size:15px">${fmtCleanNum(g.sets)}</b> <span class="muted">/ ${g.min}–${g.max} ${isEn ? 'sets' : 'hiệp'}</span></span>
            <span class="num muted">${g.pctOfMin}% ${isEn ? 'min goal' : 'ngưỡng tối thiểu'}</span>
          </div>
          ${barHTML(g.sets, g.min, g.max, g.status)}
          <div class="tiny muted ellipsis" style="margin-top:5px">${esc(subLine)}</div>
        </div>`;
      }).join('')}</div>`;
    }

    if (compact) {
      const topDef = (progress.priorityDeficits && progress.priorityDeficits.length ? progress.priorityDeficits : progress.deficits || []).slice(0, 3);
      const foot = topDef.length
        ? `<p class="tiny muted" style="margin:8px 0 0">${isEn ? 'Focus next: ' : 'Ưu tiên bù: '}${esc(topDef.map(d => `${mLbl(d.muscle)} −${fmtCleanNum(d.deficit)}`).join(' · '))}</p>`
        : `<p class="tiny" style="margin:8px 0 0;color:var(--ok)">${isEn ? 'Priority targets hit this week!' : 'Các nhóm cơ ưu tiên đã đạt ngưỡng tuần này!'}</p>`;
      return `<div class="muscle-bands muscle-bands-compact">${prioHTML}${foot}</div>`;
    }

    const rows = progress.muscles.map(m => {
      const tag = m.status === 'in_band'
        ? `<span class="mt-tag ok">✓</span>`
        : m.status === 'above'
          ? `<span class="mt-tag above">+${fmtCleanNum(m.surplus)}</span>`
          : `<span class="mt-tag below">−${fmtCleanNum(m.deficit)}</span>`;
      return `<div class="mbar mt-row${m.priority ? ' mt-row-prio' : ''}" data-muscle="${esc(m.muscle)}">
        <span class="mt-name ellipsis">${m.priority ? '<span class="mt-star" title="Ưu tiên">★</span>' : ''}${esc(mLbl(m.muscle))}</span>
        ${barHTML(m.sets, m.min, m.max, m.status)}
        <span class="num tiny mt-val"><b>${fmtCleanNum(m.sets)}</b><span class="dim">/${m.min}–${m.max}</span> ${tag}</span>
      </div>`;
    }).join('');

    const legendHTML = `<div class="mt-legend tiny muted">
      <span><i style="background:var(--pr)"></i>${isEn ? 'Below min' : 'Chưa đủ'}</span>
      <span><i style="background:var(--ok)"></i>${isEn ? 'Optimal band' : 'Trong ngưỡng'}</span>
      <span><i style="background:var(--info)"></i>${isEn ? 'Above max' : 'Vượt ngưỡng'}</span>
    </div>`;

    const topDef = (progress.priorityDeficits && progress.priorityDeficits.length ? progress.priorityDeficits : progress.deficits || []).slice(0, 3);
    const footer = topDef.length
      ? `<p class="tiny muted" style="margin:8px 0 0">${esc(topDef.map(d => isEn ? `${mLbl(d.muscle)} needs ${fmtCleanNum(d.deficit)} more` : d.message).join(' · '))}</p>`
      : `<p class="tiny" style="margin:8px 0 0;color:var(--ok)">${isEn ? 'All muscle groups hit target bands this week!' : 'Tất cả nhóm cơ đều đạt dải mục tiêu tuần này!'}</p>`;

    return `<div class="muscle-bands">${prioHTML}${legendHTML}<div class="mt-list">${rows}</div>${footer}</div>`;
  }

  // =========================================================================
  // 6. VIRAL 1080x1350 WORKOUT & PR SHARE CARD PNG + MINI SVG MUSCLE MAP
  // =========================================================================

  const MUSCLE_EN = {
    'Ngực': 'Chest',
    'Lưng': 'Back',
    'Vai': 'Shoulders',
    'Tay trước': 'Biceps',
    'Tay sau': 'Triceps',
    'Đùi trước': 'Quads',
    'Đùi sau': 'Hamstrings',
    'Mông': 'Glutes',
    'Bắp chân': 'Calves',
    'Core': 'Core',
  };

  function calcSetE1rm(s, type, bodyKg = null, exOrItem = null) {
    const L = getL();
    if (L && typeof L.e1rm === 'function') return L.e1rm(s, type, bodyKg, exOrItem);
    const isAss = exOrItem && exOrItem.loadMode === 'assisted_counterweight';
    const a = num(s.reps), b = num(s.repsB);
    const reps = type === 'unilateral' && a !== null && b !== null ? Math.min(a, b) : a;
    if (!reps || reps < 1 || reps > 15) return null;
    let kg = null;
    if (isAss) {
      const rawAssist = num(s.kg);
      if (rawAssist === null || !(bodyKg > 0)) return null;
      kg = Math.max(0, round1(bodyKg - Math.abs(rawAssist)));
    } else if (type === 'weight' || type === 'unilateral') {
      kg = num(s.kg);
    } else if (type === 'bodyweight') {
      const added = num(s.kg);
      if (added !== null && added >= 0 && bodyKg > 0) kg = round1(bodyKg + added);
    }
    if (!kg || kg <= 0) return null;
    return round1(reps === 1 ? kg : kg * (1 + reps / 30));
  }

  function calcSetVolume(s, type, bodyKg = null, exOrItem = null) {
    const L = getL();
    if (L && typeof L.setVolume === 'function') return L.setVolume(s, type, bodyKg, exOrItem);
    const isAss = exOrItem && exOrItem.loadMode === 'assisted_counterweight';
    if (isAss) {
      const rawAssist = num(s.kg);
      if (rawAssist === null || !(bodyKg > 0)) return 0;
      return round1(Math.max(0, bodyKg - Math.abs(rawAssist)) * (num(s.reps) || 0));
    }
    const kg = num(s.kg);
    if (!kg) return 0;
    if (type === 'unilateral') return kg * ((num(s.reps) || 0) + (num(s.repsB) || 0));
    if (type === 'weight' || type === 'bodyweight') return kg * (num(s.reps) || 0);
    return 0;
  }

  function formatTopSet(s, type, lang, exOrItem = null) {
    if (!s) return '—';
    const kg = num(s.kg);
    if (exOrItem && exOrItem.loadMode === 'assisted_counterweight') {
      return `-${kg !== null ? Math.abs(kg) : 0}kg × ${num(s.reps) || 0}`;
    }
    if (type === 'cardio') {
      const parts = [];
      if (num(s.min) !== null) parts.push(`${num(s.min)}${lang === 'en' ? ' min' : ' phút'}`);
      if (num(s.km) !== null) parts.push(`${num(s.km)} km`);
      return parts.join(' · ') || 'Cardio';
    }
    if (type === 'timed') return `${num(s.sec) || 0}s${kg ? ` +${kg}kg` : ''}`;
    if (type === 'band') return `${s.band ? s.band + ' × ' : '× '}${num(s.reps) || 0}`;
    if (type === 'bodyweight') return `${kg ? `+${kg}kg` : 'BW'} × ${num(s.reps) || 0}`;
    if (type === 'unilateral') return `${kg || 0}kg × ${num(s.reps) || 0}/${num(s.repsB) ?? (num(s.reps) || 0)}`;
    return `${kg || 0}kg × ${num(s.reps) || 0}`;
  }

  function buildShareCardData(workout, db = null, lang = 'vi') {
    const isEn = lang === 'en';
    const w = workout || { name: isEn ? 'Workout' : 'Buổi tập', date: localDate(), items: [] };
    const L = getL();
    const exMap = {};
    for (const e of ((db && db.exercises) || (root && root.SEED && root.SEED.exercises) || [])) exMap[e.id] = e;

    let hardSets = 0, totalVolumeKg = 0, prCount = 0;
    const prBadges = [];
    const exerciseRows = [];
    const muscleRaw = {};

    for (const it of (w.items || [])) {
      const doneSets = (it.sets || []).filter(s => s && (s.done || (w.status !== 'done' && (num(s.reps) !== null || num(s.min) !== null || num(s.sec) !== null))));
      const workSets = doneSets.filter(s => !s.warmup);
      const effectiveSets = workSets.length ? workSets : doneSets;
      if (!effectiveSets.length) continue;

      const exObj = exMap[it.exerciseId] || it;
      const bw = (L && db && typeof L.recentBodyWeight === 'function') ? L.recentBodyWeight(db, w.date || localDate()) : null;
      if (it.type !== 'cardio') {
        hardSets += workSets.length;
        for (const s of workSets) totalVolumeKg += calcSetVolume(s, it.type, bw, exObj);
      }

      const ms = (exMap[it.exerciseId] && exMap[it.exerciseId].muscles) || it.muscles || [];
      if (it.type !== 'cardio' && workSets.length) {
        ms.forEach((m, i) => {
          if (MUSCLE_EN[m]) muscleRaw[m] = (muscleRaw[m] || 0) + workSets.length * (i === 0 ? 1 : 0.5);
        });
      }

      let bestSet = effectiveSets[0];
      let bestScore = -1;
      let itemPrKinds = new Set();

      for (const s of effectiveSets) {
        const e1 = calcSetE1rm(s, it.type, bw, exObj);
        const sc = e1 !== null
          ? e1 * 1000
          : (exObj && exObj.loadMode === 'assisted_counterweight'
            ? (1000 - (num(s.kg) || 0)) * 100 + (num(s.reps) || 0)
            : (num(s.kg) || 0) * 100 + (num(s.reps) || num(s.sec) || num(s.min) || 0));
        if (sc > bestScore) { bestScore = sc; bestSet = s; }

        let prs = Array.isArray(s.pr) ? s.pr : [];
        if (!prs.length && L && db && Array.isArray(db.workouts)) {
          prs = L.detectPR(db, w, it, s).map(p => p.kind);
        }
        if (prs.length) {
          prCount += prs.length;
          prs.forEach(k => itemPrKinds.add(k));
        }
      }

      const bestE1rm = calcSetE1rm(bestSet, it.type, bw, exObj);
      if (itemPrKinds.size) {
        prBadges.push({
          exercise: it.name,
          kinds: [...itemPrKinds],
          topSet: formatTopSet(bestSet, it.type, lang, exObj),
          e1rm: bestE1rm,
        });
      }

      exerciseRows.push({
        name: it.name,
        type: it.type,
        setsCount: workSets.length || effectiveSets.length,
        topSet: formatTopSet(bestSet, it.type, lang, exObj),
        e1rm: bestE1rm,
        hasPR: itemPrKinds.size > 0,
        prKinds: [...itemPrKinds],
      });
    }

    let durationMin = num(w.durationMin);
    if (durationMin === null && w.startedAt && w.endedAt) {
      durationMin = Math.max(1, Math.round((new Date(w.endedAt) - new Date(w.startedAt)) / 60000));
    }

    const maxM = Math.max(3, ...Object.values(muscleRaw));
    const muscleHeat = {};
    for (const [m, v] of Object.entries(muscleRaw)) muscleHeat[m] = round2(clamp(v / maxM, 0.2, 1));

    const activeMuscles = Object.entries(muscleRaw)
      .sort((a, b) => b[1] - a[1])
      .map(([m]) => isEn ? (MUSCLE_EN[m] || m) : m);

    const dObj = parseDate(w.date || localDate());
    const dowVi = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dowEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dateLabel = isEn
      ? `${dowEn[dObj.getDay()]} · ${w.date || localDate()}`
      : `${dowVi[dObj.getDay()]} · ${pad2(dObj.getDate())}/${pad2(dObj.getMonth() + 1)}/${dObj.getFullYear()}`;

    const volRounded = Math.round(totalVolumeKg);
    const volumeDisplay = volRounded >= 10000
      ? `${(volRounded / 1000).toFixed(1)} t`
      : `${volRounded.toLocaleString(isEn ? 'en-US' : 'vi-VN')} kg`;

    return {
      lang: isEn ? 'en' : 'vi',
      title: w.name || (isEn ? 'Strength Session' : 'Buổi tập Gym'),
      date: w.date || localDate(),
      dateLabel,
      durationMin,
      durationDisplay: durationMin ? `${durationMin}′` : '—',
      hardSets,
      totalVolumeKg: volRounded,
      volumeDisplay,
      rpe: num(w.rpe),
      prCount,
      prBadges,
      exercises: exerciseRows,
      muscleHeat,
      activeMuscles,
      shareText: isEn
        ? `${w.name || 'Workout'} · ${hardSets} sets · ${volumeDisplay}${prCount ? ` · 🏆 ${prCount} PR` : ''}`
        : `${w.name || 'Buổi tập'} · ${hardSets} hiệp · ${volumeDisplay}${prCount ? ` · 🏆 ${prCount} PR` : ''}`,
    };
  }

  /**
   * Builds a sleek Front & Back anatomical mini SVG muscle map (220x260 viewBox)
   * highlighting primary (#d4ff3a) and secondary muscles on #0a0c0f / #13161b.
   */
  function buildMuscleMapSVG(muscleHeat = {}, opts = {}) {
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const W = opts.width || 240, H = opts.height || 260;
    const baseFill = '#232833';
    const baseStroke = '#323946';

    const colFor = m => {
      const intensity = num(muscleHeat && muscleHeat[m]) || 0;
      if (intensity <= 0) return `fill="${baseFill}" stroke="${baseStroke}" stroke-width="1.2"`;
      const op = clamp(0.38 + intensity * 0.62, 0.4, 1).toFixed(2);
      const fill = intensity >= 0.65 ? '#d4ff3a' : '#a3e635';
      return `fill="${fill}" fill-opacity="${op}" stroke="#d4ff3a" stroke-width="1.4"`;
    };

    // Anterior silhouette centered at x=62; Posterior silhouette centered at x=178
    const front = `
      <g transform="translate(12, 18)">
        <circle cx="50" cy="18" r="13" fill="#1e242e" stroke="${baseStroke}" stroke-width="1.3"/>
        <rect x="45" y="31" width="10" height="7" rx="3" fill="#1e242e"/>
        <!-- Shoulders (Vai) -->
        <ellipse cx="24" cy="48" rx="10" ry="12" ${colFor('Vai')}/>
        <ellipse cx="76" cy="48" rx="10" ry="12" ${colFor('Vai')}/>
        <!-- Chest (Ngực) -->
        <path d="M32 40 Q50 37 68 40 L65 64 Q50 68 35 64 Z" ${colFor('Ngực')}/>
        <!-- Core -->
        <rect x="37" y="66" width="26" height="42" rx="6" ${colFor('Core')}/>
        <line x1="50" y1="68" x2="50" y2="106" stroke="#0a0c0f" stroke-width="1.2" opacity=".45"/>
        <!-- Biceps / Forearms (Tay trước) -->
        <rect x="14" y="61" width="11" height="30" rx="5.5" ${colFor('Tay trước')}/>
        <rect x="75" y="61" width="11" height="30" rx="5.5" ${colFor('Tay trước')}/>
        <rect x="11" y="93" width="9" height="26" rx="4.5" fill="#1e242e" stroke="${baseStroke}" stroke-width="1"/>
        <rect x="80" y="93" width="9" height="26" rx="4.5" fill="#1e242e" stroke="${baseStroke}" stroke-width="1"/>
        <!-- Quads (Đùi trước) -->
        <rect x="33" y="112" width="15" height="48" rx="7" ${colFor('Đùi trước')}/>
        <rect x="52" y="112" width="15" height="48" rx="7" ${colFor('Đùi trước')}/>
        <!-- Front shins / Calves hint -->
        <rect x="35" y="164" width="11" height="40" rx="5.5" ${colFor('Bắp chân')}/>
        <rect x="54" y="164" width="11" height="40" rx="5.5" ${colFor('Bắp chân')}/>
        <text x="50" y="222" text-anchor="middle" fill="#8d95a3" font-size="10" font-weight="700" font-family="system-ui,sans-serif">${lang === 'en' ? 'FRONT' : 'TRƯỚC'}</text>
      </g>`;

    const back = `
      <g transform="translate(128, 18)">
        <circle cx="50" cy="18" r="13" fill="#1e242e" stroke="${baseStroke}" stroke-width="1.3"/>
        <rect x="45" y="31" width="10" height="7" rx="3" fill="#1e242e"/>
        <!-- Rear Shoulders -->
        <ellipse cx="24" cy="48" rx="10" ry="12" ${colFor('Vai')}/>
        <ellipse cx="76" cy="48" rx="10" ry="12" ${colFor('Vai')}/>
        <!-- Back / Lats (Lưng) -->
        <path d="M31 40 L69 40 L63 86 L37 86 Z" ${colFor('Lưng')}/>
        <line x1="50" y1="42" x2="50" y2="85" stroke="#0a0c0f" stroke-width="1.2" opacity=".45"/>
        <!-- Triceps (Tay sau) -->
        <rect x="14" y="61" width="11" height="30" rx="5.5" ${colFor('Tay sau')}/>
        <rect x="75" y="61" width="11" height="30" rx="5.5" ${colFor('Tay sau')}/>
        <rect x="11" y="93" width="9" height="26" rx="4.5" fill="#1e242e" stroke="${baseStroke}" stroke-width="1"/>
        <rect x="80" y="93" width="9" height="26" rx="4.5" fill="#1e242e" stroke="${baseStroke}" stroke-width="1"/>
        <!-- Glutes (Mông) -->
        <rect x="33" y="88" width="16" height="22" rx="8" ${colFor('Mông')}/>
        <rect x="51" y="88" width="16" height="22" rx="8" ${colFor('Mông')}/>
        <!-- Hamstrings (Đùi sau) -->
        <rect x="33" y="113" width="15" height="46" rx="7" ${colFor('Đùi sau')}/>
        <rect x="52" y="113" width="15" height="46" rx="7" ${colFor('Đùi sau')}/>
        <!-- Calves (Bắp chân) -->
        <rect x="34" y="163" width="13" height="41" rx="6.5" ${colFor('Bắp chân')}/>
        <rect x="53" y="163" width="13" height="41" rx="6.5" ${colFor('Bắp chân')}/>
        <text x="50" y="222" text-anchor="middle" fill="#8d95a3" font-size="10" font-weight="700" font-family="system-ui,sans-serif">${lang === 'en' ? 'BACK' : 'SAU'}</text>
      </g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${lang === 'en' ? 'Muscle map' : 'Bản đồ nhóm cơ'}">${front}${back}</svg>`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawMuscleMapDirectCanvas(ctx, muscleHeat, boxX, boxY, boxW, boxH, lang) {
    const scale = Math.min(boxW / 240, boxH / 260);
    ctx.save();
    ctx.translate(boxX + (boxW - 240 * scale) / 2, boxY + (boxH - 260 * scale) / 2);
    ctx.scale(scale, scale);

    const fillPart = (m, fn) => {
      const intensity = num(muscleHeat && muscleHeat[m]) || 0;
      ctx.save();
      fn();
      if (intensity > 0) {
        ctx.globalAlpha = clamp(0.4 + intensity * 0.6, 0.4, 1);
        ctx.fillStyle = intensity >= 0.65 ? '#d4ff3a' : '#a3e635';
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#d4ff3a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#232833';
        ctx.fill();
        ctx.strokeStyle = '#323946';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSide = (ox, isBack) => {
      ctx.save();
      ctx.translate(ox, 18);
      // Head & neck
      ctx.beginPath();
      ctx.arc(50, 18, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#1e242e'; ctx.fill();
      ctx.strokeStyle = '#323946'; ctx.lineWidth = 1.3; ctx.stroke();
      roundRectPath(ctx, 45, 31, 10, 7, 3); ctx.fill();

      // Shoulders
      fillPart('Vai', () => { ctx.beginPath(); ctx.ellipse(24, 48, 10, 12, 0, 0, Math.PI * 2); });
      fillPart('Vai', () => { ctx.beginPath(); ctx.ellipse(76, 48, 10, 12, 0, 0, Math.PI * 2); });

      if (!isBack) {
        fillPart('Ngực', () => { roundRectPath(ctx, 32, 40, 36, 25, 7); });
        fillPart('Core', () => { roundRectPath(ctx, 37, 67, 26, 41, 6); });
        fillPart('Tay trước', () => { roundRectPath(ctx, 14, 61, 11, 30, 5.5); });
        fillPart('Tay trước', () => { roundRectPath(ctx, 75, 61, 11, 30, 5.5); });
        fillPart('Đùi trước', () => { roundRectPath(ctx, 33, 112, 15, 48, 7); });
        fillPart('Đùi trước', () => { roundRectPath(ctx, 52, 112, 15, 48, 7); });
        fillPart('Bắp chân', () => { roundRectPath(ctx, 35, 164, 11, 40, 5.5); });
        fillPart('Bắp chân', () => { roundRectPath(ctx, 54, 164, 11, 40, 5.5); });
      } else {
        fillPart('Lưng', () => { roundRectPath(ctx, 32, 40, 36, 46, 8); });
        fillPart('Tay sau', () => { roundRectPath(ctx, 14, 61, 11, 30, 5.5); });
        fillPart('Tay sau', () => { roundRectPath(ctx, 75, 61, 11, 30, 5.5); });
        fillPart('Mông', () => { roundRectPath(ctx, 33, 88, 16, 22, 8); });
        fillPart('Mông', () => { roundRectPath(ctx, 51, 88, 16, 22, 8); });
        fillPart('Đùi sau', () => { roundRectPath(ctx, 33, 113, 15, 46, 7); });
        fillPart('Đùi sau', () => { roundRectPath(ctx, 52, 113, 15, 46, 7); });
        fillPart('Bắp chân', () => { roundRectPath(ctx, 34, 163, 13, 41, 6.5); });
        fillPart('Bắp chân', () => { roundRectPath(ctx, 53, 163, 13, 41, 6.5); });
      }
      // Forearms
      ctx.fillStyle = '#1e242e'; ctx.strokeStyle = '#323946'; ctx.lineWidth = 1;
      roundRectPath(ctx, 11, 93, 9, 26, 4.5); ctx.fill(); ctx.stroke();
      roundRectPath(ctx, 80, 93, 9, 26, 4.5); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#8d95a3';
      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isBack ? (lang === 'en' ? 'BACK' : 'SAU') : (lang === 'en' ? 'FRONT' : 'TRƯỚC'), 50, 224);
      ctx.restore();
    };

    drawSide(12, false);
    drawSide(128, true);
    ctx.restore();
  }

  function truncateText(ctx, text, maxW) {
    const s = String(text || '');
    if (!ctx.measureText || ctx.measureText(s).width <= maxW) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, Math.max(1, lo)) + '…';
  }

  async function renderShareCardCanvas(workout, db = null, lang = 'vi', canvasArg = null) {
    const W = 1080, H = 1350;
    const data = buildShareCardData(workout, db, lang);
    const svg = buildMuscleMapSVG(data.muscleHeat, { lang: data.lang, width: 320, height: 346 });
    const isEn = data.lang === 'en';
    const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

    const canvas = canvasArg || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
    if (!canvas) {
      return { canvas: null, width: W, height: H, cardData: data, muscleMapSVG: svg };
    }
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 1. Deep #0a0c0f background + subtle neon lime radial glow + architectural grid
    ctx.fillStyle = '#0a0c0f';
    ctx.fillRect(0, 0, W, H);

    if (ctx.createRadialGradient) {
      const grad = ctx.createRadialGradient(W - 140, 120, 20, W - 140, 120, 620);
      grad.addColorStop(0, 'rgba(212, 255, 58, 0.14)');
      grad.addColorStop(1, 'rgba(10, 12, 15, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let gx = 60; gx < W; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (let gy = 60; gy < H; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

    // Top #d4ff3a signature bar
    ctx.fillStyle = '#d4ff3a';
    ctx.fillRect(0, 0, W, 10);

    // 2. Header: Brand pill + Date + Workout Title + PR Trophy Banner
    const PAD = 64;
    roundRectPath(ctx, PAD, 56, 154, 42, 12);
    ctx.fillStyle = '#d4ff3a';
    ctx.fill();
    ctx.fillStyle = '#0b0d10';
    ctx.font = `900 21px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('GYM LOG', PAD + 77, 84);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8d95a3';
    ctx.font = `700 24px ${fontStack}`;
    ctx.fillText(data.dateLabel.toUpperCase(), PAD + 174, 85);

    if (data.prCount > 0) {
      const prText = isEn ? `🏆 ${data.prCount} NEW PR${data.prCount > 1 ? 'S' : ''}` : `🏆 ${data.prCount} KỶ LỤC PR`;
      ctx.font = `800 22px ${fontStack}`;
      const pw = Math.max(200, (ctx.measureText ? ctx.measureText(prText).width : 170) + 44);
      roundRectPath(ctx, W - PAD - pw, 54, pw, 46, 23);
      ctx.fillStyle = 'rgba(255, 182, 39, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#ffb627';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffb627';
      ctx.textAlign = 'center';
      ctx.fillText(prText, W - PAD - pw / 2, 85);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#eef1f5';
    ctx.font = `900 62px ${fontStack}`;
    ctx.fillText(truncateText(ctx, data.title, W - PAD * 2), PAD, 178);

    // 3. Bento Stats Row (Volume in #d4ff3a, Duration, Working Sets)
    const statY = 224, statH = 176, gap = 24;
    const cardW = (W - PAD * 2 - gap * 2) / 3;
    const statCards = [
      { label: isEn ? 'TOTAL VOLUME' : 'TỔNG KHỐI LƯỢNG', val: data.volumeDisplay, accent: true },
      { label: isEn ? 'DURATION' : 'THỜI LƯỢNG', val: data.durationDisplay, accent: false },
      { label: isEn ? 'HARD SETS' : 'HIỆP NẶNG', val: String(data.hardSets), accent: false },
    ];

    statCards.forEach((sc, idx) => {
      const cx = PAD + idx * (cardW + gap);
      roundRectPath(ctx, cx, statY, cardW, statH, 28);
      ctx.fillStyle = sc.accent ? '#182010' : '#13161b';
      ctx.fill();
      ctx.strokeStyle = sc.accent ? 'rgba(212, 255, 58, 0.45)' : '#272c35';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = sc.accent ? '#d4ff3a' : '#8d95a3';
      ctx.font = `800 19px ${fontStack}`;
      ctx.fillText(sc.label, cx + 28, statY + 46);

      ctx.fillStyle = sc.accent ? '#d4ff3a' : '#eef1f5';
      ctx.font = `900 50px ${fontStack}`;
      ctx.fillText(truncateText(ctx, sc.val, cardW - 52), cx + 28, statY + 126);
    });

    // 4. Main Content Grid: Left = Exercises + PR Badges, Right = Mini SVG Muscle Map
    const gridY = 432, gridH = 776;
    const leftW = 584, rightW = W - PAD * 2 - leftW - gap;

    // Left Exercise Breakdown Card
    roundRectPath(ctx, PAD, gridY, leftW, gridH, 28);
    ctx.fillStyle = '#13161b';
    ctx.fill();
    ctx.strokeStyle = '#272c35';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#8d95a3';
    ctx.font = `800 20px ${fontStack}`;
    ctx.fillText(isEn ? 'TOP LIFTS & SETS' : 'CHI TIẾT BÀI TẬP', PAD + 32, gridY + 48);

    const maxRows = 6;
    const shown = data.exercises.slice(0, maxRows);
    let ry = gridY + 84;
    const rowH = 102;

    if (!shown.length) {
      ctx.fillStyle = '#5d6573';
      ctx.font = `600 24px ${fontStack}`;
      ctx.fillText(isEn ? 'Completed workout' : 'Đã hoàn thành buổi tập', PAD + 32, gridY + 130);
    }

    shown.forEach((ex, idx) => {
      if (idx > 0) {
        ctx.strokeStyle = '#232833';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(PAD + 32, ry - 14);
        ctx.lineTo(PAD + leftW - 32, ry - 14);
        ctx.stroke();
      }
      ctx.fillStyle = '#eef1f5';
      ctx.font = `800 26px ${fontStack}`;
      const nameRoom = ex.hasPR ? leftW - 156 : leftW - 64;
      ctx.fillText(truncateText(ctx, ex.name, nameRoom), PAD + 32, ry + 24);

      if (ex.hasPR) {
        roundRectPath(ctx, PAD + leftW - 116, ry - 4, 84, 34, 17);
        ctx.fillStyle = 'rgba(255, 182, 39, 0.18)';
        ctx.fill();
        ctx.strokeStyle = '#ffb627';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#ffb627';
        ctx.font = `800 18px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.fillText('🏆 PR', PAD + leftW - 74, ry + 19);
        ctx.textAlign = 'left';
      }

      const subLeft = `${ex.setsCount} ${isEn ? (ex.setsCount === 1 ? 'set' : 'sets') : 'hiệp'}  ·  ${ex.topSet}`;
      ctx.fillStyle = '#d4ff3a';
      ctx.font = `700 22px ${fontStack}`;
      ctx.fillText(subLeft, PAD + 32, ry + 60);

      if (ex.e1rm) {
        ctx.fillStyle = '#8d95a3';
        ctx.font = `700 20px ${fontStack}`;
        ctx.textAlign = 'right';
        ctx.fillText(`e1RM ${ex.e1rm}kg`, PAD + leftW - 32, ry + 60);
        ctx.textAlign = 'left';
      }
      ry += rowH;
    });

    if (data.exercises.length > maxRows) {
      const more = data.exercises.length - maxRows;
      ctx.fillStyle = '#8d95a3';
      ctx.font = `700 20px ${fontStack}`;
      ctx.fillText(isEn ? `+${more} more exercise${more > 1 ? 's' : ''}` : `+${more} bài tập khác`, PAD + 32, gridY + gridH - 28);
    }

    // Right Muscle Map Card
    const rx = PAD + leftW + gap;
    roundRectPath(ctx, rx, gridY, rightW, gridH, 28);
    ctx.fillStyle = '#13161b';
    ctx.fill();
    ctx.strokeStyle = '#272c35';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#8d95a3';
    ctx.font = `800 20px ${fontStack}`;
    ctx.fillText(isEn ? 'MUSCLE ACTIVATION' : 'NHÓM CƠ TÁC ĐỘNG', rx + 28, gridY + 48);

    // Rasterize SVG onto Canvas when Image is available, with direct Canvas2D fallback
    let svgDrawn = false;
    if (typeof Image !== 'undefined' && ctx.drawImage) {
      try {
        await new Promise(resolve => {
          const img = new Image();
          const timer = setTimeout(resolve, 250);
          img.onload = () => {
            clearTimeout(timer);
            ctx.drawImage(img, rx + (rightW - 310) / 2, gridY + 76, 310, 336);
            svgDrawn = true;
            resolve();
          };
          img.onerror = () => { clearTimeout(timer); resolve(); };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        });
      } catch (e) { /* use vector fallback */ }
    }
    if (!svgDrawn) {
      drawMuscleMapDirectCanvas(ctx, data.muscleHeat, rx + 12, gridY + 76, rightW - 24, 336, data.lang);
    }

    // Active muscle tags under the SVG map
    const tags = data.activeMuscles.slice(0, 5);
    let ty = gridY + 448;
    for (const mName of tags) {
      roundRectPath(ctx, rx + 28, ty, rightW - 56, 48, 14);
      ctx.fillStyle = 'rgba(212, 255, 58, 0.11)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 255, 58, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#d4ff3a';
      ctx.font = `800 21px ${fontStack}`;
      ctx.fillText(`●  ${mName}`, rx + 46, ty + 31);
      ty += 58;
    }

    // 5. Footer bar
    ctx.strokeStyle = '#272c35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, 1252);
    ctx.lineTo(W - PAD, 1252);
    ctx.stroke();

    ctx.fillStyle = '#8d95a3';
    ctx.font = `700 22px ${fontStack}`;
    const rpeBit = data.rpe !== null ? `RPE ${data.rpe}  ·  ` : '';
    ctx.fillText(`${rpeBit}${isEn ? '100% Offline Training Log' : 'Nhật ký tập luyện 100% Offline'}`, PAD, 1298);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#d4ff3a';
    ctx.font = `900 22px ${fontStack}`;
    ctx.fillText('GYM LOG PRO', W - PAD, 1298);
    ctx.textAlign = 'left';

    return { canvas, width: W, height: H, cardData: data, muscleMapSVG: svg };
  }

  function canvasToBlob(canvas) {
    return new Promise(resolve => {
      if (canvas.toBlob) {
        canvas.toBlob(b => resolve(b), 'image/png');
        return;
      }
      if (canvas.toDataURL) {
        const dataUrl = canvas.toDataURL('image/png');
        const b64 = dataUrl.split(',')[1] || '';
        const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(typeof Blob !== 'undefined' ? new Blob([arr], { type: 'image/png' }) : arr);
        return;
      }
      resolve(null);
    });
  }

  async function exportShareCardPNG(workout, db = null, lang = 'vi', options = {}) {
    const opts = options || {};
    const rendered = await renderShareCardCanvas(workout, db, lang, opts.canvas || null);
    const stamp = String((workout && workout.date) || localDate()).replace(/-/g, '');
    const filename = opts.filename || `GymLog_${stamp}_share.png`;

    if (!rendered.canvas) {
      return {
        ok: true,
        method: 'headless',
        width: 1080,
        height: 1350,
        filename,
        cardData: rendered.cardData,
        muscleMapSVG: rendered.muscleMapSVG,
      };
    }

    const dataUrl = rendered.canvas.toDataURL ? rendered.canvas.toDataURL('image/png') : null;
    const blob = await canvasToBlob(rendered.canvas);

    if (opts.skipShare) {
      return { ok: true, method: 'canvas', width: 1080, height: 1350, filename, blob, dataUrl, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
    }

    // 1. Android Capacitor native Filesystem + Share sheet
    const Cap = typeof window !== 'undefined' && window.Capacitor;
    const P = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins;
    if (P && P.Filesystem && P.Share && dataUrl) {
      try {
        const base64Data = dataUrl.split(',')[1];
        const written = await P.Filesystem.writeFile({ path: filename, data: base64Data, directory: 'CACHE' });
        await P.Share.share({ title: rendered.cardData.title, text: rendered.cardData.shareText, files: [written.uri] });
        return { ok: true, method: 'capacitor-share', width: 1080, height: 1350, filename, blob, dataUrl, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
      } catch (e) {
        if (/cancel/i.test((e && e.message) || '')) {
          return { ok: false, cancelled: true, method: 'capacitor-share', width: 1080, height: 1350, filename, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
        }
      }
    }

    // 2. Web Share API (Level 2 file sharing on mobile Chrome / Safari)
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (opts.action !== 'download' && blob && typeof File !== 'undefined' && nav && typeof nav.share === 'function') {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: rendered.cardData.title, text: rendered.cardData.shareText });
          return { ok: true, method: 'web-share', width: 1080, height: 1350, filename, blob, dataUrl, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
        }
      } catch (e) {
        if (e && (e.name === 'AbortError' || /cancel|abort/i.test(e.message || ''))) {
          return { ok: false, cancelled: true, method: 'web-share', width: 1080, height: 1350, filename, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
        }
      }
    }

    // 3. Fallback: automatic PNG download
    if (typeof document !== 'undefined' && (blob || dataUrl)) {
      const url = blob && typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(blob) : dataUrl;
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      if (document.body) document.body.appendChild(a);
      if (typeof a.click === 'function') a.click();
      if (a.remove) a.remove();
      if (blob && typeof URL !== 'undefined' && URL.revokeObjectURL) setTimeout(() => URL.revokeObjectURL(url), 5000);
      return { ok: true, method: 'download', width: 1080, height: 1350, filename, blob, dataUrl, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
    }

    return { ok: true, method: 'canvas', width: 1080, height: 1350, filename, blob, dataUrl, cardData: rendered.cardData, muscleMapSVG: rendered.muscleMapSVG };
  }

  // ---------- Public API ----------
  const api = {
    uid,
    BAR_TYPES,
    PLATE_SPECS,
    DEFAULT_MUSCLE_TARGETS,
    DEFAULT_PRIORITY_MUSCLES,
    DEFAULT_PRIORITY_GROUPS,
    MUSCLE_EN,
    // 1. Plate Calculator
    calcPlates,
    renderPlateSVG,
    renderPlateModalHTML,
    // 2. Auto Warm-up Generator
    generateWarmups,
    // 3. CSV Importers
    parseCSV,
    detectWorkoutCSVFormat,
    detectHealthCSVFormat,
    importExternalWorkoutCSV,
    importExternalHealthCSV,
    // 4. Readiness v2 & Weekly TDEE Auto-Tune
    robustZ,
    sleepStageMetrics,
    overnightHourlyHr,
    computeReadinessV2,
    renderReadinessBreakdownHTML,
    adjustWorkoutForReadiness,
    emaSmoothBodyWeight,
    computeNutritionAutoTune,
    // 5. Weekly Muscle Target Bands
    latCreditOf,
    muscleTargetProgress,
    renderMuscleTargetsHTML,
    // 6. Viral 1080x1350 Share Card PNG
    calcSetE1rm,
    calcSetVolume,
    buildShareCardData,
    buildMuscleMapSVG,
    renderShareCardCanvas,
    exportShareCardPNG,
  };

  root.GymTools = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
