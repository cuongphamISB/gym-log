(function () {
  'use strict';
  const L = self.L, Store = self.Store, Coach = self.Coach, SEED = self.SEED;
  const CatalogPro = self.CatalogPro, BodyMap = self.BodyMap, ProgramsPro = self.ProgramsPro;
  const GymTools = self.GymTools, I18n = self.I18n, InstallGuide = self.InstallGuide;
  const VERSION = '2.1.0';

  // ---------- helpers ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const DOW_LONG_VI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const curLang = () => (db && db.settings && db.settings.lang) || (I18n && I18n.getLang()) || 'vi';
  const isEn = () => curLang() === 'en';
  const loc = () => isEn() ? 'en-US' : 'vi-VN';
  const tr = (k, vars) => (I18n ? I18n.t(k, vars) : k);
  const dowS = d => I18n ? I18n.dow(d) : DOW_VI[d];
  const dowL = d => I18n ? I18n.dowLong(d) : DOW_LONG_VI[d];
  const mName = m => (isEn() && I18n) ? I18n.muscle(m) : m;
  const exTitle = x => {
    if (!x) return '?';
    if (!isEn()) return x.name || '?';
    if (x.custom) return x.name || '?';
    if (x.nameEn) return x.nameEn;
    const full = db && exMap()[x.exerciseId || x.id];
    if (full && full.nameEn && !full.custom) return full.nameEn;
    return I18n ? I18n.exName(x) : (x.name || '?');
  };
  const fmtDate = d => { const x = L.parseDate(d); return `${dowS(x.getDay())}, ${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`; };
  const fmtLong = d => { const x = L.parseDate(d); return `${dowL(x.getDay())}, ${x.toLocaleDateString(loc())}`; };
  const mmss = s => { const a = Math.abs(Math.round(s)); return `${s < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; };
  const daysSince = iso => iso ? (Date.now() - new Date(iso).getTime()) / 864e5 : Infinity;
  const fmtKg = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.', isEn() ? '.' : ',') + ' t' : Math.round(n) + ' kg';

  const I = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    disc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
  };
  const COLS = {
    weight: [['kg', 'kg', 'decimal'], ['reps', 'Reps', 'numeric'], ['rir', 'RIR', 'numeric']],
    unilateral: [['kg', 'kg', 'decimal'], ['reps', 'A', 'numeric'], ['repsB', 'B', 'numeric'], ['rir', 'RIR', 'numeric']],
    bodyweight: [['kg', '+kg', 'decimal'], ['reps', 'Reps', 'numeric'], ['rir', 'RIR', 'numeric']],
    band: [['band', 'Dây', 'text'], ['reps', 'Reps', 'numeric'], ['rir', 'RIR', 'numeric']],
    timed: [['sec', 'Giây', 'numeric'], ['kg', '+kg', 'decimal'], ['rir', 'RIR', 'numeric']],
    cardio: [['min', 'Phút', 'decimal'], ['km', 'km', 'decimal'], ['rpe', 'RPE', 'decimal']],
  };
  const NO_FILL = new Set(['rir', 'rpe']); // never auto-copied into a set
  const SLEEP = {
    good: ['Đủ ngủ', '≥7h', 'Tập đúng giáo án, ưu tiên kỹ thuật và đẩy tiến bộ.'],
    mid: ['Hơi thiếu', '6–7h', 'Giữ tạ, có thể bớt 1 hiệp/bài và để RIR 3–4.'],
    low: ['Thiếu ngủ', '<6h', 'Ưu tiên nghỉ. Nếu vẫn muốn: đi bộ hoặc mobility 10–20 phút.'],
  };

  // ---------- state ----------
  let db = null, aiKey = '', persisted = null, installEvt = null, miSession = null;
  const miOn = () => !!(miSession && window.MiSync && MiSync.capacitorHttp());
  const ui = {
    dock: null, lastRir: {}, openItems: {}, openNotes: {}, scrollMem: {}, tabScroll: {}, tab: 'today', stack: [],
    sleep: null, libSeg: 'ex', libQ: '', libEq: 'all', pickQ: '', pickEq: 'all', progEx: null, progCat: 'all',
    coachBusy: false, coachResult: null, hudMode: false, sideOpen: false,
    plate: { kg: 60, bar: 'olympic', itemId: null, workoutId: null },
    dockPlatesOpen: false, dockPlateBar: null,
    swapEq: 'all', onbState: null, csvPreview: null, csvUnit: 'auto',
  };
  const MODAL_PAGE_TYPES = new Set(['onboarding', 'settings', 'plates', 'swap', 'finish', 'csvImport', 'miLogin']);
  let lastModalOpener = null, lastModalKey = '';
  let _dockResizeObs = null;
  let _lastDockTickAt = 0, _lastRowTickKey = '', _lastRowTickAt = 0;
  let rest = null; // {endAt,total,label,alerted}
  let wakeLock = null, audioCtx = null;
  const save = () => { if (db) L.bumpRev(db); Store.saveSoon(db); };
  let _exMapCache = null, _exMapLen = -1;
  const exMap = () => {
    if (!db) return {};
    if (!_exMapCache || _exMapLen !== db.exercises.length) {
      _exMapCache = L.byId(db.exercises);
      _exMapLen = db.exercises.length;
    }
    return _exMapCache;
  };
  const invalidateExMap = () => { _exMapCache = null; _exMapLen = -1; };
  const top = () => ui.stack[ui.stack.length - 1] || null;
  const wById = id => db.workouts.find(w => w.id === id);
  const activeWorkout = () => db.workouts.find(w => w.status === 'active');

  // ---------- theme & language ----------
  function applyTheme(theme) {
    const t = ['dark', 'oled', 'light'].includes(theme) ? theme : 'dark';
    document.documentElement.dataset.theme = t;
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', t === 'oled' ? '#000000' : t === 'light' ? '#f4f6f8' : '#0a0c0f');
    const cs = document.querySelector('meta[name="color-scheme"]');
    if (cs) cs.setAttribute('content', t === 'light' ? 'light' : 'dark');
  }
  function applyLang(lang) {
    const clean = lang === 'en' ? 'en' : 'vi';
    if (db && db.settings) db.settings.lang = clean;
    if (I18n) I18n.setLang(clean);
  }

  // ---------- navigation (Android back button closes pages) ----------
  function open(o) { ui.stack.push(o); history.pushState({ depth: ui.stack.length }, ''); render(); }
  function back() { if (ui.stack.length) history.back(); }
  function closeAllPages() { ui.stack.length = 0; ui.hudMode = false; document.body.classList.remove('hud-mode'); history.replaceState({ depth: 0 }, ''); }
  function replaceTop(o) { ui.stack[ui.stack.length - 1] = o; render(); }
  window.addEventListener('popstate', e => {
    const d = (e.state && e.state.depth) || 0;
    while (ui.stack.length > d) ui.stack.pop();
    if (!top() || top().type !== 'workout') { ui.hudMode = false; document.body.classList.remove('hud-mode'); }
    render();
  });

  // ---------- render ----------
  let _rendering = false, _renderQueued = false;
  function render() {
    if (!db) return;
    if (_rendering) { _renderQueued = true; return; }
    _rendering = true;
    try {
      if (!top() || top().type !== 'workout') { ui.hudMode = false; document.body.classList.remove('hud-mode'); }
      else document.body.classList.toggle('hud-mode', !!ui.hudMode);
      if (I18n) I18n.syncDomLang();
      $('#app').innerHTML = ({ today: vToday, health: vHealth, history: vHistory, progress: vProgress, library: vLibrary })[ui.tab]();
      document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
      renderPage();
      renderSidePanel();
      renderRest();
      syncWakeLock();
      if (InstallGuide && InstallGuide.enhanceInstallNotice) InstallGuide.enhanceInstallNotice();
    } finally {
      _rendering = false;
      if (_renderQueued) { _renderQueued = false; render(); }
    }
  }
  function setBgIsolated(el, isolated) {
    if (!el) return;
    if (isolated) {
      el.setAttribute('aria-hidden', 'true');
      if ('inert' in el) el.inert = true;
      else el.setAttribute('inert', '');
    } else {
      el.removeAttribute('aria-hidden');
      if ('inert' in el) el.inert = false;
      el.removeAttribute('inert');
    }
  }
  function syncModalIsolation() {
    const appEl = $('#app'), navEl = $('#nav'), spEl = $('#side-panel'), pageRoot = $('#page-root'), restEl = $('#rest-root');
    const igOpen = !!document.getElementById('ig-sheet-backdrop');
    const pageEl = pageRoot && pageRoot.firstElementChild;
    const t = top();
    const isModal = !!(pageEl && t && MODAL_PAGE_TYPES.has(t.type));
    document.body.classList.toggle('has-modal-page', isModal || igOpen);
    document.body.classList.toggle('has-page', !!pageEl);

    if (igOpen) {
      setBgIsolated(appEl, true);
      setBgIsolated(navEl, true);
      setBgIsolated(spEl, true);
      setBgIsolated(pageRoot, true);
      setBgIsolated(restEl, true);
      return;
    }
    setBgIsolated(pageRoot, false);
    if (pageEl) {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 360;
      setBgIsolated(appEl, true);
      setBgIsolated(navEl, isModal || vw < 768);
      setBgIsolated(spEl, isModal || (vw < 1180 && !ui.sideOpen));
      setBgIsolated(restEl, isModal);
      return;
    }
    setBgIsolated(appEl, false);
    setBgIsolated(navEl, false);
    setBgIsolated(spEl, false);
    setBgIsolated(restEl, false);
  }
  if (typeof window !== 'undefined') window._syncModalIsolation = syncModalIsolation;

  function observeDockHeight() {
    const root = $('#page-root');
    const dockEl = root && root.querySelector('.dock');
    if (_dockResizeObs) { _dockResizeObs.disconnect(); _dockResizeObs = null; }
    if (!dockEl || !root) { if (root) root.style.removeProperty('--dock-h'); return; }
    const syncH = () => {
      const h = Math.ceil(dockEl.getBoundingClientRect().height || 0);
      if (h > 0) root.style.setProperty('--dock-h', h + 'px');
    };
    syncH();
    if (typeof ResizeObserver !== 'undefined') {
      _dockResizeObs = new ResizeObserver(syncH);
      _dockResizeObs.observe(dockEl);
    }
  }

  function renderPage() {
    const root = $('#page-root');
    const t = top();
    if (!t) {
      const el = root.firstElementChild;
      if (el) ui.scrollMem[el.dataset.key] = el.scrollTop;
      root.innerHTML = '';
      document.body.style.overflow = '';
      observeDockHeight();
      syncModalIsolation();
      if (lastModalKey && lastModalOpener && lastModalOpener.isConnected && !lastModalOpener.closest('[inert]') && typeof lastModalOpener.focus === 'function') {
        try { lastModalOpener.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
      lastModalKey = '';
      lastModalOpener = null;
      return;
    }
    document.body.style.overflow = 'hidden';
    const key = t.type + ':' + (t.id || '');
    const fn = PAGES[t.type];
    if (!fn) { root.innerHTML = ''; syncModalIsolation(); return; }
    const isModal = MODAL_PAGE_TYPES.has(t.type);
    const isNewKey = key !== lastModalKey;
    if (isModal && isNewKey && !lastModalKey) {
      lastModalOpener = document.activeElement;
    }
    let el = root.firstElementChild;
    const html = `<div class="page-in">${fn(t)}</div>`;
    if (el && el.dataset.key === key) {
      const st = el.scrollTop;
      el.classList.toggle('page-modal', isModal);
      if (isModal) {
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'pageDialogTitle');
        el.setAttribute('tabindex', '-1');
      } else {
        el.removeAttribute('role');
        el.removeAttribute('aria-modal');
        el.removeAttribute('aria-labelledby');
        el.removeAttribute('tabindex');
      }
      el.innerHTML = html;
      el.scrollTop = st;
    } else {
      if (el) ui.scrollMem[el.dataset.key] = el.scrollTop;
      const modalAttrs = isModal ? ' role="dialog" aria-modal="true" aria-labelledby="pageDialogTitle" tabindex="-1"' : '';
      root.innerHTML = `<div class="page${isModal ? ' page-modal' : ''}" data-key="${esc(key)}"${modalAttrs}>${html}</div>`;
      const st = ui.scrollMem[key]; if (st) root.firstElementChild.scrollTop = st;
    }
    if (t.type === 'shareCard') renderSharePreviewCanvas(t.id);
    observeDockHeight();
    syncModalIsolation();
    if (isModal && isNewKey) {
      lastModalKey = key;
      const dlg = root.firstElementChild;
      if (dlg && typeof dlg.focus === 'function') {
        try { dlg.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
    } else if (!isModal) {
      lastModalKey = '';
    }
  }
  function head(title, sub, right = '') {
    return `<div class="page-head"><button class="iconbtn" data-act="back" aria-label="${esc(tr('common.back'))}">${I.back}</button><div class="t"><b id="pageDialogTitle">${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;
  }
  function thumb(ex, cls = '') {
    if (ex && ex.image) return `<img src="${esc(ex.image)}" alt="" loading="lazy" class="${cls}">`;
    if (BodyMap && ex) return `<div class="ph ${cls}" style="overflow:hidden;padding:0;border:0">${BodyMap.exerciseThumbSVG(ex)}</div>`;
    return `<div class="ph ${cls}">${esc(((ex && ex.name) || '?').slice(0, 1))}</div>`;
  }

  // ---------- Desktop / Wide Tablet #side-panel Multi-Pane Inspector ----------
  function renderSidePanel() {
    const sp = $('#side-panel');
    if (!sp) return;
    const wide = typeof window !== 'undefined' && window.innerWidth >= 1180;
    if (!wide && !ui.sideOpen) {
      if (sp.innerHTML) sp.innerHTML = '';
      sp.classList.remove('open');
      document.body.classList.remove('has-side-panel');
      return;
    }
    sp.classList.toggle('open', !wide && !!ui.sideOpen);
    document.body.classList.toggle('has-side-panel', wide);

    const t = top();
    const today = L.localDate();
    const actW = (t && t.type === 'workout' && wById(t.id)) || activeWorkout();
    let h = !wide ? `<div class="between"><b>${esc(tr('nav.inspector'))}</b><button class="iconbtn" data-act="closeSide" aria-label="${esc(tr('common.close'))}">${I.x}</button></div>` : '';

    // 1. Live Rest Timer / Quick Starter
    h += `<div class="card"><div class="between" style="margin-bottom:8px"><b>${esc(tr('side.restTimer'))}</b>${rest ? `<button class="tiny" style="color:var(--acc);font-weight:700;min-height:44px;padding:0 8px" data-act="restStop">${esc(tr('dock.skip'))}</button>` : ''}</div>`;
    if (rest) {
      h += `<div class="between" style="align-items:baseline"><b class="num" id="sideRestClock" style="font-size:32px;color:var(--acc)">0:00</b><span class="small muted ellipsis">${esc(rest.label || '')}</span></div>
        <div class="mbar" style="display:block;margin:8px 0"><div class="track"><div class="fill" id="sideRestBar" style="width:100%"></div></div></div>
        <div class="grid2"><button class="btn sm" data-act="restAdj" data-v="-15">−15s</button><button class="btn sm" data-act="restAdj" data-v="15">+15s</button></div>`;
    } else {
      h += `<p class="tiny muted" style="margin:0 0 8px">${esc(tr('side.restIdle'))}</p>
        <div class="row wrap" style="gap:8px">${[45, 60, 90, 120, 180].map(sec => `<button class="chip" data-act="quickRest" data-sec="${sec}">${sec}s</button>`).join('')}</div>`;
    }
    h += `</div>`;

    // 2. Context-aware Anatomy + Plate Calculator OR Weekly Muscle Heatmap + Readiness/TDEE
    if (actW && actW.status === 'active') {
      const cur = currentSet(actW);
      const focusEx = cur ? exMap()[cur.it.exerciseId] : (actW.items[0] && exMap()[actW.items[0].exerciseId]);
      if (focusEx && BodyMap) {
        h += `<div class="card"><div class="between" style="margin-bottom:8px"><b class="ellipsis">${esc(exTitle(focusEx))}</b><span class="tiny muted">${esc((focusEx.muscles || []).map(mName).join(' · '))}</span></div>${BodyMap.renderSVG({ exercise: focusEx, mode: 'exercise', lang: curLang() })}</div>`;
      }
      if (GymTools) {
        const dKg = (ui.dock && L.num(ui.dock.kg)) || ui.plate.kg || 20;
        const bar = cur ? barTypeForItem(cur.it) : ui.plate.bar;
        const pRes = GymTools.calcPlates(dKg, { bar, db, lang: curLang() });
        h += `<div class="card"><div class="between" style="margin-bottom:8px"><b>${esc(tr('side.plateCalc'))}</b><button class="tiny" style="color:var(--acc);font-weight:700;min-height:44px;padding:0 8px" data-act="plates" ${cur ? `data-item="${esc(cur.it.id)}"` : ''}>${esc(tr('common.edit'))} ›</button></div>${pRes.svg}</div>`;
      }
    } else if (t && t.type === 'exercise' && exMap()[t.id] && BodyMap) {
      const ex = exMap()[t.id];
      h += `<div class="card"><b style="display:block;margin-bottom:8px">${esc(exTitle(ex))}</b>${BodyMap.renderSVG({ exercise: ex, mode: 'exercise', lang: curLang() })}</div>`;
    } else {
      if (BodyMap && GymTools) {
        const mp = GymTools.muscleTargetProgress(db, today);
        const hv = {}, tg = {};
        for (const m of mp.muscles) { hv[m.muscle] = m.sets; tg[m.muscle] = m.min; }
        h += `<div class="card"><div class="between" style="margin-bottom:8px"><b>${esc(tr('side.muscleMap'))}</b><span class="tiny muted num">${mp.totalHardSets} ${esc(tr('history.sets'))}</span></div>${BodyMap.renderSVG({ mode: 'heatmap', heatVolumes: hv, targets: tg, lang: curLang() })}<div style="margin-top:10px">${GymTools.renderMuscleTargetsHTML(mp, { lang: curLang(), compact: true })}</div></div>`;
      }
      if (GymTools) {
        const rd2 = GymTools.computeReadinessV2(db, today);
        const at = GymTools.computeNutritionAutoTune(db, today);
        const rdSub = rd2
          ? [rd2.metrics.hrZ !== null ? `HR z ${rd2.metrics.hrZ >= 0 ? '+' : ''}${rd2.metrics.hrZ}` : null, rd2.sleepStageTrend && rd2.sleepStageTrend.available && rd2.sleepStageTrend.restorativePct !== null ? `Sâu+REM ${rd2.sleepStageTrend.restorativePct}%` : null].filter(Boolean).join(' · ')
          : '';
        h += `<div class="card small"><b style="display:block;margin-bottom:6px">${esc(tr('side.readinessTdee'))}</b>
          <div class="between"><span>${esc(tr('today.recovery'))} v2</span><b class="num" style="color:${rd2 ? (rd2.level === 'good' ? 'var(--ok)' : rd2.level === 'mid' ? 'var(--pr)' : 'var(--bad)') : 'var(--mut)'}">${rd2 ? rd2.score + '/100' : '—'}</b></div>
          ${rdSub ? `<div class="tiny muted" style="margin-top:2px">${esc(rdSub)}</div>` : ''}
          <div class="between" style="margin-top:6px"><span>TDEE (EMA)</span><b class="num">${at && at.estimatedTdee ? at.estimatedTdee + ' kcal' : (L.tdee(db, today) ? L.tdee(db, today).value + ' kcal' : '—')}</b></div></div>`;
      }
    }
    sp.innerHTML = h;
    syncModalIsolation();
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia('(min-width: 1180px)');
    if (mq.addEventListener) mq.addEventListener('change', () => {
      if (!db) return;
      if (ui.tab === 'today' && !top()) render();
      else renderSidePanel();
    });
    const mqTab = window.matchMedia('(min-width: 768px)');
    if (mqTab.addEventListener) mqTab.addEventListener('change', () => { if (db) syncModalIsolation(); });
  }

  // ---------- TODAY ----------
  function vToday() {
    const today = L.localDate(), dow = new Date().getDay();
    const active = activeWorkout();
    const nt = L.nextTemplate(db, today);
    let rec = nt.scheduled;
    const recIsCardio = rec && rec.items.every(i => ((exMap()[i.exerciseId]) || {}).type === 'cardio');
    if ((!rec || recIsCardio) && nt.due && (!rec || nt.lastOf(nt.due.id) < L.addDays(today, -3))) rec = Object.assign({}, nt.due, { _due: !rec });
    const E = exMap();
    let h = `<div class="topbar"><div><div class="eyebrow">${dowL(dow)} · ${new Date().toLocaleDateString(loc())}</div><h1>${esc(tr('today.title'))}</h1></div><button class="iconbtn" data-act="open" data-page="settings" aria-label="${esc(tr('nav.settings'))}">${I.gear}</button></div>`;

    if (InstallGuide && InstallGuide.bannerHTML) {
      h += InstallGuide.bannerHTML({ db });
    } else if (!window.matchMedia('(display-mode: standalone)').matches && !(window.HealthSync && HealthSync.isNative())) {
      h += `<div class="notice info"><b>${esc(tr('today.installTitle'))}</b> ${esc(tr('today.installBody'))}${installEvt ? ` <button class="btn sm pri" style="margin-top:8px" data-act="install">${esc(tr('today.installBtn'))}</button>` : ' ' + esc(tr('today.installHint'))}</div>`;
    }
    if (miSession && db.health && db.health.miDead) h += `<div class="notice">${esc(tr('today.miExpired'))} <button class="btn sm pri" style="margin-top:8px" data-act="miLogin">${esc(tr('today.relogin'))}</button></div>`;
    const nDone = L.finished(db).length;
    if (nDone && daysSince(db.settings.lastBackupAt) > 7) {
      const when = db.settings.lastBackupAt ? tr('date.daysAgo', { n: Math.floor(daysSince(db.settings.lastBackupAt)) }) : tr('date.longAgo');
      h += `<div class="notice">${esc(tr('today.backupRemind', { when }))} <button class="btn sm" style="margin-top:8px" data-act="backup">${esc(tr('today.backupNow'))}</button></div>`;
    }
    if (active) {
      const st = L.workoutStats(active);
      const tStr = new Date(active.startedAt).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' });
      h += `<button class="active-banner" data-act="open" data-page="workout" data-id="${esc(active.id)}"><span class="pulse"></span><span class="grow">${esc(tr('today.activePrefix', { name: active.name }))}<br><small style="font-weight:600;opacity:.75">${esc(tr('today.activeSub', { sets: st.sets, time: tStr }))}</small></span><span>${esc(tr('today.continue'))}</span></button>`;
    }

    let leftCol = '';
    // Week strip
    const ws = L.weekStart(today);
    const doneDates = new Set(L.finished(db).map(w => w.date));
    const sessThisWk = [...Array(7)].filter((_, i) => doneDates.has(L.addDays(ws, i))).length;
    leftCol += `<div class="card" style="padding:12px 14px"><div class="between"><span class="small muted" style="font-weight:600">${esc(tr('today.thisWeek'))}</span><span class="small">${isEn() ? `<b>${sessThisWk}</b> workouts · <b>${L.streakWeeks(db)}</b>-wk streak` : `<b>${sessThisWk}</b> buổi · chuỗi <b>${L.streakWeeks(db)}</b> tuần`}</span></div><div class="row" style="justify-content:space-between;margin-top:10px">`;
    for (let i = 0; i < 7; i++) {
      const d = L.addDays(ws, i), on = doneDates.has(d), isT = d === today;
      const planned = db.templates.some(t => (t.days || []).includes(L.parseDate(d).getDay()));
      leftCol += `<div style="text-align:center;flex:1"><div class="tiny ${isT ? '' : 'dim'}" style="font-weight:700">${dowS(L.parseDate(d).getDay())}</div><div style="margin:4px auto 0;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:13px;${on ? 'background:var(--acc);color:var(--acc-ink)' : isT ? 'border:1.5px solid var(--tx)' : planned ? 'border:1px dashed var(--dim);color:var(--dim)' : 'background:var(--s2);color:var(--dim)'}">${on ? '✓' : L.parseDate(d).getDate()}</div></div>`;
    }
    leftCol += `</div></div>`;

    // Readiness v2 (0-100 score, 3d sleep debt, 28d MAD HR z-score, sleep-stage trend, SpO2/breathing; NO stress)
    const rd2 = GymTools ? GymTools.computeReadinessV2(db, today) : null;
    const rd = L.readiness(db, today);
    if (rd2) {
      ui.sleep = rd2.level;
      leftCol += `<div class="section-t"><h2>${esc(tr('today.recovery'))} v2</h2><button data-act="open" data-page="health" data-id="sleep" data-range="day">${esc(tr('today.details'))}</button></div><div class="card">${GymTools.renderReadinessBreakdownHTML(rd2, { lang: curLang() })}</div>`;
    } else if (rd) {
      const level = rd.level;
      ui.sleep = level;
      const col = level === 'good' ? 'var(--ok)' : level === 'mid' ? 'var(--pr)' : 'var(--bad)';
      const deepMin = (db.health && db.health.days[today] && db.health.days[today].sleep && db.health.days[today].sleep.deepMin) || rd.deepMin;
      leftCol += `<div class="section-t"><h2>${esc(tr('today.recovery'))}</h2><button data-act="open" data-page="health" data-id="sleep" data-range="day">${esc(tr('today.details'))}</button></div><div class="card">
        <div class="between" style="gap:8px;align-items:center">
          <div class="row" style="gap:8px"><span class="badge" style="background:${col};color:#0b0d10;font-size:13px;padding:3px 9px">●</span><b style="color:${col};font-size:18px">${esc(tr('today.readiness.' + level))}</b></div>
          <span class="small muted ellipsis">${esc((rd.why || []).join(' · '))}</span>
        </div>
        <div class="grid3" style="margin-top:10px">${[[tr('today.sleep'), rd.sleepH !== null && rd.sleepH !== undefined ? rd.sleepH + 'h' : '—'], [tr('today.deepSleep'), deepMin ? deepMin + '′' : '—'], [tr('today.restHr'), rd.restHr ? rd.restHr + (rd.rhrDelta !== null && rd.rhrDelta !== undefined ? ` (${rd.rhrDelta >= 0 ? '+' : ''}${rd.rhrDelta})` : '') : '—']].map(([k, v]) => `<div><div class="tiny muted">${esc(k)}</div><b class="num">${esc(v)}</b></div>`).join('')}</div>
        <p class="small" style="margin:10px 0 0;color:${col}">${esc(tr(level === 'good' ? 'today.sleepGoodTip' : level === 'mid' ? 'today.sleepMidTip' : 'today.sleepLowTip'))}</p></div>`;
    } else if (window.HealthSync && HealthSync.isNative() && (db.settings.hcConnected || miSession)) {
      const lr = db.health && db.health.lastResult;
      leftCol += `<div class="section-t"><h2>${esc(tr('today.recovery'))}</h2></div><div class="card"><div class="between"><span class="small"><b>${esc(tr('today.noSleepLastNight'))}</b><br><span class="muted">${lr && lr.latestSleepEnd ? esc(tr('today.latestHcSleep', { time: new Date(lr.latestSleepEnd).toLocaleString(loc(), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) })) : esc(tr('today.hcNoSleep'))}</span></span></div><div class="grid2" style="margin-top:10px"><button class="btn sm pri" data-act="openMiFit">${esc(tr('today.openMiFit'))}</button><button class="btn sm" data-act="hcSync" ${ui.hcBusy ? 'disabled' : ''}>${ui.hcBusy ? '<span class="spinner"></span>' : esc(tr('today.resync'))}</button></div><p class="tiny muted" style="margin:8px 0 0">${esc(tr('today.miFitHint'))}</p></div>`;
    } else {
      const sleepOpts = [
        ['good', tr('today.sleepGoodLabel'), tr('today.sleepGoodRange'), tr('today.sleepGoodTip')],
        ['mid', tr('today.sleepMidLabel'), tr('today.sleepMidRange'), tr('today.sleepMidTip')],
        ['low', tr('today.sleepLowLabel'), tr('today.sleepLowRange'), tr('today.sleepLowTip')],
      ];
      leftCol += `<div class="section-t"><h2>${esc(tr('today.lastNightSleep'))}</h2></div><div class="grid3">` + sleepOpts.map(([k, l0, l1]) => `<button class="chip ${ui.sleep === k ? 'on' : ''}" style="flex-direction:column;min-height:52px;border-radius:14px;justify-content:center;gap:0" data-act="sleep" data-v="${k}"><span>${esc(l0)}</span><span class="tiny muted">${esc(l1)}</span></button>`).join('') + `</div>`;
      if (ui.sleep) {
        const hit = sleepOpts.find(x => x[0] === ui.sleep);
        if (hit) leftCol += `<p class="small" style="margin:8px 2px 0;color:${ui.sleep === 'good' ? 'var(--ok)' : 'var(--pr)'}">${esc(hit[3])}</p>`;
      }
    }

    // Recommended workout & template launcher
    const effLevel = (rd2 && rd2.level) || (rd && rd.level) || ui.sleep || 'good';
    const doneToday = L.finished(db).filter(w => w.date === today);
    if (doneToday.length && !active) {
      const w0 = doneToday[doneToday.length - 1], st0 = L.workoutStats(w0);
      leftCol += `<div class="section-t"><h2>${esc(tr('today.title'))}</h2><button data-act="open" data-page="shareCard" data-id="${esc(w0.id)}">📸 Share PNG ›</button></div><button class="hero" style="width:100%;text-align:left" data-act="open" data-page="view" data-id="${esc(w0.id)}"><div class="eyebrow" style="color:var(--ok)">${esc(tr('today.doneEyebrow'))}</div><div class="big">${esc(w0.name)}</div><div class="small muted">${esc(tr('today.doneSub', { sets: st0.sets, vol: st0.volume ? ' · ' + fmtKg(st0.volume) : '', dur: L.durationOf(w0) ? ' · ' + L.durationOf(w0) + ' ' + tr('history.min') : '' }))}</div></button>`;
    } else if (rec && !active) {
      const last = L.sortedDesc(L.finished(db)).find(w => w.templateId === rec.id);
      const light = effLevel !== 'good';
      const rName = (isEn() && I18n) ? I18n.tplName(rec) : rec.name;
      const rNote = (isEn() && I18n) ? I18n.tplNote(rec) : (rec.note || '');
      leftCol += `<div class="section-t"><h2>${esc(rec._due ? tr('today.dueTitle') : tr('today.planTitle'))}</h2></div><div class="hero"><div class="eyebrow" style="color:var(--acc)">${esc(rec._due ? tr('today.dueEyebrow') : rNote ? rNote.split('•')[0] : tr('today.scheduledEyebrow'))}</div><div class="big">${esc(rName)}</div><div class="small muted">${esc(tr('today.planMeta', { n: rec.items.length, last: last ? fmtDate(last.date) : tr('today.neverDone') }))}</div><div class="ex-preview">${rec.items.map(i => `<span>${esc(exTitle(E[i.exerciseId] || { id: i.exerciseId }))}</span>`).join('')}</div>${light ? `<div class="grid2"><button class="btn pri" data-act="start" data-tpl="${esc(rec.id)}">${esc(tr('today.start'))}</button><button class="btn" data-act="start" data-tpl="${esc(rec.id)}" data-light="1">${esc(tr('today.startLight'))}</button></div><p class="tiny muted" style="margin:8px 0 0">${esc(tr('today.lightHint'))}</p>` : `<button class="btn pri wide" data-act="start" data-tpl="${esc(rec.id)}">${esc(tr('today.startWorkout'))}</button>`}</div>`;
    }
    leftCol += `<div class="section-t"><h2>${esc(rec && !active ? tr('today.pickOther') : tr('today.startWorkout'))}</h2></div><div class="tpl-grid">`;
    for (const t of db.templates) {
      if (rec && t.id === rec.id && !active) continue;
      const tName = (isEn() && I18n) ? I18n.tplName(t) : t.name;
      leftCol += `<button class="tpl" data-act="start" data-tpl="${esc(t.id)}"><span class="mark">${esc(t.short || tName.slice(0, 1))}</span><b>${esc(tName)}</b><span class="tiny muted">${esc(tr('today.exCount', { n: t.items.length }))}${t.days && t.days.length ? ' · ' + t.days.map(d => dowS(d)).join(', ') : ''}</span></button>`;
    }
    leftCol += `<button class="tpl" data-act="start" data-tpl=""><span class="mark">+</span><b>${esc(tr('today.freestyle'))}</b><span class="tiny muted">${esc(tr('today.freestyleSub'))}</span></button></div>`;

    let rightCol = nutritionCard(today);
    const hasDesktopSidePanel = typeof window !== 'undefined' && window.innerWidth >= 1180;
    if (GymTools && BodyMap && !hasDesktopSidePanel) {
      const mp = GymTools.muscleTargetProgress(db, today);
      const hv = {}, tg = {};
      for (const m of mp.muscles) { hv[m.muscle] = m.sets; tg[m.muscle] = m.min; }
      rightCol += `<div class="section-t today-bodymap-head"><h2>${esc(tr('progress.muscleSets'))}</h2><button data-act="tab" data-tab="progress">${esc(tr('today.details'))}</button></div>
        <div class="card today-bodymap-card">${BodyMap.renderSVG({ mode: 'heatmap', heatVolumes: hv, targets: tg, lang: curLang() })}
        <div class="between small" style="margin:10px 0 8px"><span class="muted">${mp.inBandCount + mp.aboveCount}/${mp.muscles.length} ${isEn() ? 'muscles on target' : 'nhóm cơ đạt ngưỡng'}</span><b class="num">${mp.totalHardSets} ${esc(tr('history.sets'))}</b></div>
        ${GymTools.renderMuscleTargetsHTML(mp, { lang: curLang(), compact: true })}</div>`;
    }

    h += `<div class="dashboard-2col"><div>${leftCol}</div><div>${rightCol}</div></div>`;
    return h;
  }

  function meter(label, val, target, unit) {
    const pct = target ? Math.min(100, val / target * 100) : 0;
    const over = target && val > target * 1.05;
    return `<div style="margin:8px 0"><div class="between small"><span class="muted">${esc(label)}</span><span class="num"><b>${val}</b>${target ? ` / ${target}` : ''} ${unit}</span></div><div class="mbar" style="display:block;margin:5px 0 0"><div class="track"><div class="fill" style="width:${pct}%;${over ? 'background:var(--pr)' : ''}"></div></div></div></div>`;
  }
  function autoTuneSummaryBlock(date) {
    if (!GymTools) return '';
    const at = GymTools.computeNutritionAutoTune(db, date);
    if (!at) return '';
    if (!at.ready) {
      return `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line)" class="tiny muted">⚡ ${isEn()
        ? `Weekly TDEE Auto-Tune: ${at.loggedDays}/5 logged kcal days · ${at.weighInCount}/3 weigh-ins${at.emaWeightKg ? ` · 10d EMA ${at.emaWeightKg} kg` : ''}`
        : `Tự chỉnh TDEE tuần: đã có ${at.loggedDays}/5 ngày calo · ${at.weighInCount}/3 lần cân${at.emaWeightKg ? ` · EMA 10 ngày ${at.emaWeightKg} kg` : ''}`}</div>`;
    }
    const deltaTxt = at.suggestedDeltaKcal > 0 ? `+${at.suggestedDeltaKcal}` : String(at.suggestedDeltaKcal);
    const hasCustom = L.num(db.nutrition && db.nutrition.customKcal) !== null;
    return `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--s2);border:1px solid var(--line)">
      <div class="between small"><b>⚡ ${isEn() ? 'Weekly TDEE Auto-Tune' : 'Tự chỉnh TDEE tuần'}</b><span class="badge ${at.suggestedDeltaKcal === 0 ? 'ok' : 'acc'} num">TDEE ≈ ${at.estimatedTdee} kcal</span></div>
      <div class="tiny muted" style="margin-top:4px">${isEn()
        ? `10d EMA: ${at.emaWeightKg} kg (${at.weeklySlopeKg > 0 ? '+' : ''}${at.weeklySlopeKg} kg/wk) · Avg intake ${at.avgIntakeKcal} kcal`
        : esc(at.summary)}</div>
      ${at.suggestedDeltaKcal !== 0 ? `<div class="row" style="margin-top:8px;gap:8px"><button class="btn sm pri" data-act="applyAutoTune" data-kcal="${at.suggestedKcal}">${isEn() ? `Apply ${at.suggestedKcal} kcal/d (${deltaTxt})` : `Áp dụng ${at.suggestedKcal} kcal/ngày (${deltaTxt})`}</button>${hasCustom ? `<button class="btn sm ghost" data-act="resetAutoTune">${isEn() ? 'Reset' : ' Tự động'}</button>` : ''}</div>` : (hasCustom ? `<button class="tiny muted" style="margin-top:6px;text-decoration:underline" data-act="resetAutoTune">${isEn() ? 'Reset custom kcal' : 'Xoá mức kcal ghim thủ công'}</button>` : '')}
    </div>`;
  }
  function nutritionCard(date) {
    const t = L.nutritionTargets(db, date), it = L.intake(db, date);
    const goalLbl = I18n ? I18n.goalLabel(t.goal) : L.GOALS[t.goal].label;
    let h = `<div class="section-t"><h2>${esc(tr('nut.title'))}</h2><button data-act="open" data-page="profile">${esc(t.kcal ? goalLbl : tr('nut.setGoal'))}</button></div><div class="card">`;
    if (!t.kcal) h += `<p class="small muted" style="margin-top:0">${esc(tr('nut.setupHint'))}</p>`;
    h += meter(tr('nut.kcal'), it.kcal, t.kcal, 'kcal') + meter(tr('nut.protein'), it.protein, t.protein, 'g');
    h += `<div class="row" style="margin-top:10px;gap:8px"><input class="inp num" id="nKcal" inputmode="numeric" placeholder="kcal" style="flex:1;min-width:0"><input class="inp num" id="nP" inputmode="numeric" placeholder="${esc(tr('nut.proteinPh'))}" style="flex:1;min-width:0"><button class="btn pri" data-act="addFood" style="padding:0 14px">＋</button></div>
      <input class="inp" id="nLabel" placeholder="${esc(tr('nut.foodPh'))}" style="margin-top:8px">`;
    const fav = {};
    for (const dd of Object.values((db.nutrition && db.nutrition.days) || {})) for (const e of dd.entries || []) { if (!e.label) continue; const k = e.label.toLowerCase(); (fav[k] = fav[k] || { label: e.label, kcal: e.kcal, p: e.p, n: 0 }).n++; }
    const favs = Object.values(fav).sort((a, b) => b.n - a.n).slice(0, 8);
    if (favs.length) h += `<div class="chips" style="margin-top:10px">${favs.map((f, i) => `<button class="chip" data-act="addFav" data-i="${i}">＋ ${esc(f.label)} <span class="dim">${L.num(f.kcal) || 0}</span></button>`).join('')}</div>`;
    ui.favs = favs;
    if (it.entries.length) h += `<div style="margin-top:8px">${it.entries.map((e, i) => `<div class="between small" style="padding:6px 0;border-top:1px solid var(--line)"><span class="grow ellipsis">${esc(e.label || tr('nut.mealN', { n: i + 1 }))} <span class="dim">${e.t ? new Date(e.t).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }) : ''}</span></span><span class="num">${L.num(e.kcal) || 0} kcal · ${L.num(e.p) || 0}g</span><button class="iconbtn" style="width:44px;height:44px;margin-left:8px;border-radius:11px" data-act="rmFood" data-i="${i}" aria-label="${esc(tr('common.delete'))}">${I.x}</button></div>`).join('')}</div>`;
    if (t.tdee) h += `<p class="tiny dim" style="margin:8px 0 0">${esc(tr('nut.tdeeLine', { kcal: t.tdee.value, method: t.tdee.method }))}${t.trend !== null ? esc(tr('nut.trendPart', { trend: (t.trend > 0 ? '+' : '') + t.trend })) : ''}</p>`;
    h += autoTuneSummaryBlock(date);
    return h + `</div>`;
  }
  function sleepChart(days) {
    const H = (db.health && db.health.days) || {};
    const today = L.localDate();
    const pts = [...Array(days)].map((_, i) => { const d = L.addDays(today, i - days + 1); const s = H[d] && H[d].sleep; return { d, h: s ? s.h : null, deep: s ? s.deepMin / 60 : 0 }; });
    if (!pts.some(p => p.h)) return '';
    const W = 320, Hh = 110, bw = (W - 20) / days;
    const y = v => Hh - 18 - v / 10 * (Hh - 26);
    let bars = '';
    pts.forEach((p, i) => {
      if (!p.h) return;
      const x = 10 + i * bw + 1;
      bars += `<rect x="${x.toFixed(1)}" y="${y(p.h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${(Hh - 18 - y(p.h)).toFixed(1)}" rx="2" fill="${p.h >= 7 ? '#3ddc97' : p.h >= 6 ? '#ffb627' : '#ff6b6b'}" opacity=".85"/>`;
      if (p.deep) bars += `<rect x="${x.toFixed(1)}" y="${y(p.deep).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${(Hh - 18 - y(p.deep)).toFixed(1)}" rx="2" fill="#0a0c0f" opacity=".35"/>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Sleep"><line x1="10" x2="${W - 10}" y1="${y(7)}" y2="${y(7)}" stroke="#8d95a3" stroke-dasharray="3 3" opacity=".6"/><text x="${W - 10}" y="${y(7) - 3}" text-anchor="end">7h</text>${bars}<text x="10" y="${Hh - 4}">${fmtDate(pts[0].d)}</text><text x="${W - 10}" y="${Hh - 4}" text-anchor="end">${esc(tr('common.today'))}</text></svg>`;
  }

  // ---------- HISTORY ----------
  function vHistory() {
    const ws = L.sortedDesc(L.finished(db));
    let h = `<div class="topbar"><div><div class="eyebrow">${esc(tr('history.eyebrow', { n: ws.length }))}</div><h1>${esc(tr('history.title'))}</h1></div><button class="iconbtn" data-act="open" data-page="settings" aria-label="${esc(tr('nav.settings'))}">${I.gear}</button></div>`;
    if (!ws.length) return h + `<div class="empty"><b>${esc(tr('history.emptyTitle'))}</b>${esc(tr('history.emptyBody'))}</div>`;
    let month = '';
    for (const w of ws) {
      const d = L.parseDate(w.date);
      const m = tr('date.monthYear', { m: d.getMonth() + 1, y: d.getFullYear() });
      if (m !== month) { h += `<div class="month">${esc(m)}</div>`; month = m; }
      const st = L.workoutStats(w), dur = L.durationOf(w);
      const prs = w.items.reduce((n, it) => n + it.sets.filter(s => s.pr && s.pr.length).length, 0);
      const cardio = w.items.filter(it => it.type === 'cardio').map(it => it.sets.filter(L.isDone).map(s => L.describeSet(s, 'cardio')).join(', ')).filter(Boolean);
      h += `<button class="hcard" data-act="open" data-page="view" data-id="${esc(w.id)}"><div class="row"><div class="d"><b>${d.getDate()}</b><small>${dowS(d.getDay())}</small></div><div class="grow"><div class="between"><b class="ellipsis">${esc(w.name)}</b>${prs ? `<span class="badge pr">🏆 ${prs}</span>` : ''}</div><div class="small muted">${esc([dur && dur + ' ' + tr('history.min'), st.sets && st.sets + ' ' + tr('history.sets'), st.volume && fmtKg(st.volume), ...cardio].filter(Boolean).join(' · ')) || esc(tr('history.noSets'))}</div><div class="tiny dim ellipsis" style="margin-top:2px">${esc(w.items.filter(it => it.sets.some(L.isDone)).map(it => exTitle(it)).join(' · '))}</div></div></div></button>`;
    }
    return h;
  }

  // ---------- PROGRESS ----------
  function vProgress() {
    const today = L.localDate();
    const fin = L.finished(db);
    let h = `<div class="topbar"><div><div class="eyebrow">${esc(tr('progress.eyebrow'))}</div><h1>${esc(tr('progress.title'))}</h1></div><button class="iconbtn" data-act="open" data-page="settings" aria-label="${esc(tr('nav.settings'))}">${I.gear}</button></div>`;
    const last28 = fin.filter(w => w.date > L.addDays(today, -28));
    const ms = L.muscleSetsByWeek(db, 5, today);
    const wks = Object.keys(ms);
    const sumW = wk => Object.values(ms[wk]).reduce((a, b) => a + b, 0);
    const prevAvg = wks.slice(0, 4).reduce((a, wk) => a + sumW(wk), 0) / 4;
    h += `<div class="stats"><div class="stat"><div class="v num">${last28.length}</div><div class="k">${esc(tr('progress.stat28d'))}</div></div><div class="stat"><div class="v num">${Math.round(prevAvg)}</div><div class="k">${esc(tr('progress.statHardSets'))}</div></div><div class="stat"><div class="v num">${L.streakWeeks(db)}</div><div class="k">${esc(tr('progress.statStreak'))}</div></div></div>`;
    // AI Coach banner
    h += `<button class="card" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin-top:12px;border-color:var(--hero-border,#3d4d14);background:var(--hero-bg,linear-gradient(160deg,#1b2210,#13161b))" data-act="open" data-page="coach"><span style="color:var(--acc);width:26px">${I.spark}</span><span class="grow"><b>${esc(tr('coach.title'))}</b><br><span class="small muted">${esc(tr('progress.coachSub'))}</span></span><span class="dim">›</span></button>`;

    let colA = '';
    let colB = '';

    // 16-week consistency heatmap
    colA += `<div class="section-t"><h2>${esc(tr('progress.last16w'))}</h2></div><div class="card">${heatmap(today)}</div>`;

    // Sleep, Readiness v2 & Nutrition Auto-Tune
    const HD = (db.health && db.health.days) || {};
    const last14 = [...Array(14)].map((_, i) => HD[L.addDays(today, -i)] || {});
    const avg = a => { const v = a.filter(x => Number.isFinite(x)); return v.length ? v.reduce((p, c) => p + c, 0) / v.length : null; };
    const sAvg = avg(last14.map(d => d.sleep && d.sleep.h)), rAvg = avg(last14.map(d => d.restHr)), stAvg = avg(last14.map(d => d.steps));
    const nd = [...Array(7)].map((_, i) => L.intake(db, L.addDays(today, -i - 1))).filter(x => x.entries.length);
    const tg = L.nutritionTargets(db, today);
    const rd2 = GymTools ? GymTools.computeReadinessV2(db, today) : null;
    if (sAvg !== null || nd.length || Object.keys(HD).length) {
      colA += `<div class="section-t"><h2>${esc(tr('progress.sleepRecNut'))}</h2><span class="tiny muted">${esc(tr('progress.14d'))}</span></div><div class="card">${sleepChart(14)}
        <div class="grid3" style="margin-top:8px">${[[tr('progress.sleepAvg'), sAvg !== null ? L.round1(sAvg) + 'h' : '—'], [tr('progress.rhrAvg'), rAvg !== null ? Math.round(rAvg) : '—'], [tr('progress.stepsDay'), stAvg !== null ? Math.round(stAvg).toLocaleString(loc()) : '—']].map(([k, v]) => `<div><div class="tiny muted">${esc(k)}</div><b class="num">${esc(v)}</b></div>`).join('')}</div>
        ${rd2 ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">${GymTools.renderReadinessBreakdownHTML(rd2, { lang: curLang() })}</div>` : ''}
        <div class="grid3" style="margin-top:12px;gap:8px"><button class="btn sm" data-act="open" data-page="health" data-id="sleep">${esc(tr('health.tab.sleep'))}</button><button class="btn sm" data-act="open" data-page="health" data-id="hr">${esc(tr('health.tab.hr'))}</button><button class="btn sm" data-act="open" data-page="health" data-id="activity">${esc(tr('health.tab.activity'))}</button></div>
        ${nd.length ? `<div class="grid2" style="margin-top:10px"><div><div class="tiny muted">${esc(tr('progress.kcalAvg', { n: nd.length }))}</div><b class="num">${Math.round(avg(nd.map(x => x.kcal)))}${tg.kcal ? ` / ${tg.kcal}` : ''}</b></div><div><div class="tiny muted">${esc(tr('progress.proteinAvg'))}</div><b class="num">${Math.round(avg(nd.map(x => x.protein)))}${tg.protein ? ` / ${tg.protein}` : ''} g</b></div></div>` : ''}
        ${autoTuneSummaryBlock(today)}</div>`;
    }

    // Anatomical BodyMap Heatmap + Weekly Muscle Target Bands
    if (GymTools && BodyMap) {
      const mp = GymTools.muscleTargetProgress(db, today);
      const hv = {}, tMap = {};
      for (const m of mp.muscles) { hv[m.muscle] = m.sets; tMap[m.muscle] = m.min; }
      colB += `<div class="section-t"><h2>${esc(tr('progress.muscleSets'))}</h2><button data-act="open" data-page="muscleTargets">${isEn() ? 'Targets ›' : 'Ngưỡng ›'}</button></div>
        <div class="card">
          ${BodyMap.renderSVG({ mode: 'heatmap', heatVolumes: hv, targets: tMap, lang: curLang() })}
          <div style="margin-top:12px">${GymTools.renderMuscleTargetsHTML(mp, { lang: curLang() })}</div>
        </div>`;
    } else {
      const cur = ms[wks[wks.length - 1]];
      const muscles = [...new Set([...L.MUSCLES, ...wks.flatMap(wk => Object.keys(ms[wk]))])];
      const rows = muscles.map(m => ({ m, v: cur[m] || 0, avg: wks.slice(0, 4).reduce((a, wk) => a + (ms[wk][m] || 0), 0) / 4 })).filter(r => r.v || r.avg);
      const max = Math.max(10, ...rows.map(r => Math.max(r.v, r.avg)));
      colB += `<div class="section-t"><h2>${esc(tr('progress.muscleSets'))}</h2><span class="tiny muted">${esc(tr('progress.muscleLegend'))}</span></div><div class="card">`;
      colB += rows.length ? rows.map(r => `<div class="mbar"><span>${esc(mName(r.m))}</span><div class="track"><div class="fill" style="width:${r.v / max * 100}%"></div><div class="avg" style="left:${r.avg / max * 100}%"></div></div><b class="num" style="text-align:right">${+r.v.toFixed(1)}</b></div>`).join('') : `<p class="muted small" style="margin:0">${esc(tr('progress.noMuscleData'))}</p>`;
      colB += `</div>`;
    }

    // Exercise progression
    const counts = {};
    for (const w of fin) for (const it of w.items) if (it.sets.some(L.isWork)) counts[it.exerciseId] = (counts[it.exerciseId] || 0) + 1;
    const exIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    colB += `<div class="section-t"><h2>${esc(tr('progress.byExercise'))}</h2></div>`;
    if (!exIds.length) colB += `<div class="card muted small">${esc(tr('progress.needMoreWorkouts'))}</div>`;
    else {
      if (!ui.progEx || !counts[ui.progEx]) ui.progEx = exIds[0];
      const E = exMap();
      colB += `<div class="chips" style="margin-bottom:10px">${exIds.map(id => `<button class="chip ${id === ui.progEx ? 'on' : ''}" data-act="progex" data-id="${esc(id)}">${esc(exTitle(E[id] || { id, name: id }))}</button>`).join('')}</div>`;
      colB += `<div class="card">${exerciseProgress(ui.progEx)}<button class="btn sm wide" style="margin-top:10px" data-act="open" data-page="exercise" data-id="${esc(ui.progEx)}">${esc(tr('progress.exDetail'))}</button></div>`;
    }

    // Body weight + 10d EMA
    const body = [...db.body].sort((a, b) => a.date.localeCompare(b.date));
    const ema = GymTools ? GymTools.emaSmoothBodyWeight(db.body, today, 10) : null;
    colA += `<div class="section-t"><h2>${esc(tr('progress.bodyWeight'))}</h2>${ema && ema.latestEma ? `<span class="tiny muted num">EMA 10d: ${ema.latestEma} kg</span>` : ''}</div><div class="card"><div class="row"><input class="inp num" id="bodyKg" inputmode="decimal" placeholder="${esc(body.length ? body[body.length - 1].kg : 'VD: 70,5')}" style="flex:1"><button class="btn pri" data-act="addBody">${esc(tr('progress.saveToday'))}</button></div>`;
    if (body.length > 1) colA += `<div style="margin-top:12px">${lineChart(body.slice(-30).map(b => ({ x: b.date, y: b.kg })), 'kg')}</div>`;
    if (body.length) colA += `<div class="small muted" style="margin-top:8px">${esc(tr('progress.latestWeight'))} <b style="color:var(--tx)">${esc(body[body.length - 1].kg)} kg</b> (${fmtDate(body[body.length - 1].date)})${body.length > 1 ? ` · ${(body[body.length - 1].kg - body[0].kg > 0 ? '+' : '') + L.round1(body[body.length - 1].kg - body[0].kg)} kg (${fmtDate(body[0].date)})` : ''}</div>`;
    colA += `</div>`;

    h += `<div class="dashboard-2col"><div>${colA}</div><div>${colB}</div></div>`;
    return h;
  }

  function heatmap(today) {
    const start = L.addDays(L.weekStart(today), -7 * 15);
    const per = {};
    for (const w of L.finished(db)) {
      const s = L.workoutStats(w).sets + w.items.filter(it => it.type === 'cardio' && it.sets.some(L.isDone)).length * 4;
      per[w.date] = (per[w.date] || 0) + Math.max(1, s);
    }
    let cells = '';
    for (let i = 0; i < 16 * 7; i++) {
      const d = L.addDays(start, i), v = per[d] || 0;
      const lv = d > today ? 'future' : !v ? '' : v >= 20 ? 'l3' : v >= 10 ? 'l2' : 'l1';
      cells += `<i class="${lv} ${d === today ? 'today' : ''}" title="${d}"></i>`;
    }
    return `<div class="heat">${cells}</div><div class="between tiny dim" style="margin-top:8px"><span>${fmtDate(start)}</span><span>${esc(tr('progress.less'))} ▢ <span style="color:#9cc61f">■</span> <span style="color:var(--acc)">■</span> ${esc(tr('progress.more'))}</span><span>${esc(tr('common.today'))}</span></div>`;
  }
  function metricFor(type, hasWeightedBw) {
    if (type === 'weight' || type === 'unilateral' || (type === 'bodyweight' && hasWeightedBw)) return ['e1rm', tr('progress.metric.e1rm')];
    if (type === 'timed') return ['sec', tr('progress.metric.sec')];
    if (type === 'cardio') return ['min', tr('progress.metric.min')];
    return ['reps', tr('progress.metric.reps')];
  }
  function exerciseProgress(exId) {
    const ex = exMap()[exId]; if (!ex) return '';
    const assisted = L.isAssisted(ex);
    const hist = L.exerciseHistory(db, exId).reverse();
    const b = L.bests(db, exId);
    const hasWeightedBw = ex.type === 'bodyweight' && b.e1rm !== null;
    const [k, label] = metricFor(ex.type, hasWeightedBw);
    const pts = hist.map(({ workout, item }) => {
      const work = item.sets.filter(L.isWork);
      const bw = (item.type === 'bodyweight' || assisted) ? L.recentBodyWeight(db, workout.date) : null;
      let y = null;
      for (const s of work) {
        const v = k === 'e1rm' ? L.e1rm(s, item.type, bw, ex) : k === 'reps' ? L.setReps(s, item.type) : L.num(s[k]);
        if (v !== null && (y === null || v > y)) y = v;
      }
      return { x: workout.date, y };
    }).filter(p => p.y !== null);
    let h = `<div class="between"><b>${esc(exTitle(ex))}</b><span class="tiny muted">${esc(label)}</span></div>`;
    h += pts.length > 1 ? lineChart(pts.slice(-24), '') : `<p class="small muted">${esc(tr('progress.need2Sessions'))}</p>`;
    const kgStat = assisted
      ? [isEn() ? 'Min Assist' : 'Trợ lực thấp nhất', b.minAssist !== null && b.minAssist !== undefined ? `-${b.minAssist} kg` : null]
      : [tr('progress.bestKg'), b.kg && (ex.type === 'bodyweight' ? '+' : '') + b.kg + ' kg'];
    h += `<div class="grid3" style="margin-top:8px">${[[tr('progress.bestE1rm'), b.e1rm && b.e1rm + ' kg'], kgStat, [tr('progress.bestReps'), b.reps]].map(([a, v]) => `<div><div class="tiny muted">${esc(a)}</div><b class="num">${esc(v || '—')}</b></div>`).join('')}</div>`;
    return h;
  }
  function lineChart(pts) {
    const W = 320, H = 130, P = { l: 30, r: 10, t: 12, b: 20 };
    const ys = pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys);
    const pad = (hi - lo) * 0.15 || Math.max(1, hi * 0.05);
    const y0 = lo - pad, y1 = hi + pad;
    const X = i => P.l + (pts.length === 1 ? 0 : i * (W - P.l - P.r) / (pts.length - 1));
    const Y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    const area = path + `L${X(pts.length - 1).toFixed(1)},${H - P.b}L${X(0).toFixed(1)},${H - P.b}Z`;
    const bestI = ys.indexOf(hi);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d4ff3a" stop-opacity=".28"/><stop offset="1" stop-color="#d4ff3a" stop-opacity="0"/></linearGradient></defs>
      <line x1="${P.l}" x2="${W - P.r}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="#272c35" stroke-dasharray="3 3"/><line x1="${P.l}" x2="${W - P.r}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="#272c35" stroke-dasharray="3 3"/>
      <text x="${P.l - 4}" y="${Y(hi) + 3}" text-anchor="end">${+hi.toFixed(1)}</text><text x="${P.l - 4}" y="${Y(lo) + 3}" text-anchor="end">${+lo.toFixed(1)}</text>
      <path d="${area}" fill="url(#g)"/><path d="${path}" fill="none" stroke="#d4ff3a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${i === bestI ? 4 : 2.6}" fill="${i === bestI ? '#ffb627' : '#d4ff3a'}"/>`).join('')}
      <text x="${P.l}" y="${H - 4}">${fmtDate(pts[0].x)}</text><text x="${W - P.r}" y="${H - 4}" text-anchor="end">${fmtDate(pts[pts.length - 1].x)}</text></svg>`;
  }

  // ---------- LIBRARY (239+ Exercises + 10 Universal Programs) ----------
  function eqChipsHTML(activeEq, actName) {
    const opts = isEn()
      ? [['all', 'All'], ['home', '🏠 Home'], ['gym', '🏢 Gym'], ['dumbbell', 'Dumbbell'], ['barbell', 'Barbell'], ['machine,cable', 'Machine / Cable'], ['bodyweight', 'Bodyweight'], ['band', 'Band'], ['mobility', 'Mobility']]
      : [['all', 'Tất cả'], ['home', '🏠 Tại nhà'], ['gym', '🏢 Phòng Gym'], ['dumbbell', 'Tạ đơn'], ['barbell', 'Tạ đòn'], ['machine,cable', 'Máy & Cáp'], ['bodyweight', 'Bodyweight'], ['band', 'Dây band'], ['mobility', 'Mobility']];
    return `<div class="chips" style="margin-bottom:10px">${opts.map(([k, lbl]) => `<button class="chip ${activeEq === k ? 'on' : ''}" data-act="${actName}" data-v="${k}">${esc(lbl)}</button>`).join('')}</div>`;
  }
  function vLibrary() {
    const exCount = db.exercises.filter(e => e.type !== 'info').length;
    let h = `<div class="topbar"><div><div class="eyebrow">${esc(tr('library.eyebrow', { ex: exCount, tpl: db.templates.length }))}</div><h1>${esc(tr('library.title'))}</h1></div><button class="iconbtn" data-act="open" data-page="settings" aria-label="${esc(tr('nav.settings'))}">${I.gear}</button></div>`;
    h += `<div class="seg"><button class="${ui.libSeg === 'ex' ? 'on' : ''}" data-act="libseg" data-v="ex">${esc(tr('library.segEx'))}</button><button class="${ui.libSeg === 'tpl' ? 'on' : ''}" data-act="libseg" data-v="tpl">${esc(tr('library.segTpl'))}</button></div>`;
    if (ui.libSeg === 'tpl') {
      if (ProgramsPro && ProgramsPro.renderProgramCatalog) {
        return h + ProgramsPro.renderProgramCatalog(db, curLang(), { category: ui.progCat || 'all' });
      }
      h += `<div class="list">` + db.templates.map(t => `<button class="li" data-act="open" data-page="template" data-id="${esc(t.id)}"><div class="ph" style="color:var(--acc)">${esc(t.short || t.name.slice(0, 1))}</div><div class="grow"><b>${esc(t.name)}</b><span class="small muted">${t.items.length} ${esc(tr('today.exCount', { n: '' }).trim())}</span></div><span class="chev">›</span></button>`).join('') + `</div>`;
      return h + `<button class="btn wide" data-act="newTpl">${esc(tr('library.newTpl'))}</button>`;
    }
    h += `<input class="inp" id="libQ" type="search" placeholder="${esc(tr('library.searchPh'))}" value="${esc(ui.libQ)}" style="margin-bottom:10px">`;
    h += eqChipsHTML(ui.libEq || 'all', 'libEq');
    h += `<div class="list" id="libList">${libraryList()}</div><button class="btn wide" data-act="open" data-page="exEdit" data-id="">${esc(tr('library.newEx'))}</button>`;
    return h;
  }
  function filterExercises(query, eqFilter, includeInfo) {
    if (CatalogPro && CatalogPro.search && !includeInfo) {
      return CatalogPro.search(query, db.exercises, { equipment: eqFilter });
    }
    const q = (query || '').trim().toLowerCase();
    return db.exercises.filter(e => (includeInfo || e.type !== 'info') && (!q || (e.name + ' ' + (e.nameEn || '') + ' ' + (e.muscles || []).join(' ') + ' ' + ((L.TYPES[e.type] || {}).label || '')).toLowerCase().includes(q)));
  }
  function libraryList() {
    const list = filterExercises(ui.libQ, ui.libEq, false);
    if (!list.length) return `<div class="empty">${esc(tr('common.notFound'))}</div>`;
    return list.map(e => {
      const b = L.bests(db, e.id);
      const eqInfo = CatalogPro && e.equipment && CatalogPro.EQUIPMENT[e.equipment];
      const eqLbl = eqInfo ? (isEn() ? eqInfo.labelEn : eqInfo.label) : '';
      const musclesTxt = (e.muscles || []).map(mName).join(', ') || tr('type.' + e.type);
      return `<button class="li" data-act="open" data-page="exercise" data-id="${esc(e.id)}">${thumb(e)}<div class="grow"><b class="ellipsis">${esc(exTitle(e))}</b><span class="small muted">${esc(musclesTxt)}${eqLbl ? ` · ${esc(eqLbl)}` : ''}${b.e1rm ? ` · e1RM ${b.e1rm}` : b.reps ? ` · max ${b.reps} reps` : ''}</span></div><span class="chev">›</span></button>`;
    }).join('');
  }

  // ---------- PAGES ----------
  const PAGES = {};

  PAGES.onboarding = () => {
    if (!ProgramsPro) return head('Onboarding');
    if (!ui.onbState) ui.onbState = ProgramsPro.defaultOnboardingState(db);
    const showBack = !!(db && db.settings && db.settings.onboardingDone);
    return ProgramsPro.renderOnboardingPage(Object.assign({ exercises: db.exercises, db, showBack }, ui.onbState), curLang());
  };

  PAGES.muscleTargets = () => {
    const custom = (db.settings && db.settings.muscleTargets) || {};
    const prioList = (db.settings && Array.isArray(db.settings.priorityMuscles))
      ? db.settings.priorityMuscles
      : (GymTools && GymTools.DEFAULT_PRIORITY_MUSCLES) || ['Ngực', 'Vai', 'Lưng'];
    const prioSet = new Set(prioList);
    let h = head(isEn() ? 'Weekly Muscle Targets' : 'Ngưỡng hiệp nặng / tuần', isEn() ? 'Hypertrophy set bands & priority muscles' : 'Ưu tiên Ngực+Vai & Lưng+Xô · 10–16 (lớn) · 6–12 (nhỏ)');
    h += `<div class="card"><div class="between small" style="margin-bottom:8px"><b>★ ${isEn() ? 'Priority Muscles' : 'Nhóm cơ ưu tiên'}</b><span class="tiny muted">${isEn() ? 'Tap ★ to highlight' : 'Chạm ★ để đánh dấu'}</span></div>
      <div class="grid2" style="gap:8px;margin-bottom:4px">
        <button class="btn sm pri" data-act="presetPriorityUpper">★ ${isEn() ? 'Chest+Shoulders & Back' : 'Ưu tiên Ngực+Vai & Lưng+Xô'}</button>
        <button class="btn sm" data-act="resetMuscleTargets">${isEn() ? 'Science Defaults' : 'Mặc định khoa học'}</button>
      </div></div>`;
    h += `<div class="card">`;
    for (const m of L.MUSCLES) {
      const def = (GymTools && GymTools.DEFAULT_MUSCLE_TARGETS[m]) || { min: 8, max: 14 };
      const cur = custom[m] || def;
      const lo = Array.isArray(cur) ? cur[0] : (cur.min ?? def.min);
      const hi = Array.isArray(cur) ? cur[1] : (cur.max ?? def.max);
      const isPrio = prioSet.has(m);
      h += `<div class="between" style="padding:8px 0;border-bottom:1px solid var(--line);gap:8px">
        <button type="button" class="chip ${isPrio ? 'on' : ''}" style="min-height:40px;padding:4px 10px" data-act="togglePriorityMuscle" data-muscle="${esc(m)}" aria-pressed="${isPrio}">${isPrio ? '★' : '☆'} ${esc(mName(m))}</button>
        <div class="row" style="gap:6px"><input class="inp num" style="width:62px;min-height:44px;text-align:center" inputmode="numeric" data-mtarget="${esc(m)}" data-bound="min" value="${lo}"><span class="muted">–</span><input class="inp num" style="width:62px;min-height:44px;text-align:center" inputmode="numeric" data-mtarget="${esc(m)}" data-bound="max" value="${hi}"><span class="tiny muted">${esc(tr('history.sets'))}</span></div></div>`;
    }
    h += `</div>`;
    return h;
  };

  PAGES.plates = () => {
    if (!GymTools) return head(tr('plate.title'));
    const p = ui.plate;
    let h = head(esc(tr('plate.title')), p.itemId ? esc(isEn() ? 'Tap Apply to copy weight to set' : 'Bấm Dùng mức tạ này để điền vào hiệp') : '');
    h += GymTools.renderPlateModalHTML(p.kg, { bar: p.bar, db, lang: curLang() });
    if (p.itemId) {
      const calc = GymTools.calcPlates(p.kg, { bar: p.bar, db, lang: curLang() });
      h += `<button class="btn pri wide" data-act="plateApply" data-kg="${calc.actualKg}">${esc(tr('plate.applyWeight'))} (${calc.actualKg} kg)</button>`;
    }
    return h;
  };

  PAGES.swap = t => {
    const srcEx = exMap()[t.exId] || { id: t.exId, name: t.exName || '?' };
    let h = head(isEn() ? '1-Tap Exercise Swap' : 'Đổi bài tập tương đương', esc(exTitle(srcEx)));
    h += eqChipsHTML(ui.swapEq || 'all', 'swapEq');
    const cands = CatalogPro ? CatalogPro.findSubstitutes(srcEx, db.exercises, ui.swapEq || 'all') : [];
    if (!cands.length) {
      h += `<div class="card empty"><b>${esc(tr('common.notFound'))}</b>${isEn() ? 'Try switching the equipment filter above.' : 'Hãy thử chọn bộ lọc dụng cụ "Tất cả" ở trên.'}</div>`;
      return h;
    }
    h += `<div class="list">` + cands.map(c => {
      const eq = CatalogPro && CatalogPro.EQUIPMENT[c.equipment];
      const eqTxt = eq ? (isEn() ? eq.labelEn : eq.label) : '';
      const b = L.bests(db, c.id);
      return `<button class="li" data-act="applySwap" data-cid="${esc(c.id)}">
        ${thumb(c)}
        <div class="grow">
          <b class="ellipsis">${esc(exTitle(c))}</b>
          <span class="small muted">${esc((c.muscles || []).map(mName).join(', '))}${eqTxt ? ` · ${esc(eqTxt)}` : ''}${b.e1rm ? ` · e1RM ${b.e1rm}kg` : ''}</span>
        </div>
        <span class="badge acc">${isEn() ? 'Swap' : 'Đổi'}</span>
      </button>`;
    }).join('') + `</div>`;
    return h;
  };

  PAGES.shareCard = t => {
    const w = wById(t.id);
    if (!w) return head(tr('common.notFound'));
    let h = head(isEn() ? 'Share Workout Card' : 'Ảnh thành tích & PR', '1080 × 1350 PNG');
    h += `<div class="card" style="text-align:center;padding:14px">
      <canvas id="shareCanvas" width="1080" height="1350" style="width:100%;max-width:380px;height:auto;border-radius:16px;border:1px solid var(--line);display:block;margin:0 auto;background:#0a0c0f"></canvas>
    </div>
    <div class="grid2">
      <button class="btn pri" data-act="doShareCard" data-id="${esc(w.id)}" data-mode="share">${I.share} ${isEn() ? 'Share Image' : 'Chia sẻ ảnh'}</button>
      <button class="btn" data-act="doShareCard" data-id="${esc(w.id)}" data-mode="download">${isEn() ? 'Download PNG' : 'Tải ảnh PNG'}</button>
    </div>`;
    return h;
  };
  function renderSharePreviewCanvas(wId) {
    if (!GymTools) return;
    const w = wById(wId);
    const cv = $('#shareCanvas');
    if (w && cv) GymTools.renderShareCardCanvas(w, db, curLang(), cv).catch(() => {});
  }

  PAGES.csvImport = () => {
    let h = head(esc(tr('csvImport.title')), esc(tr('csvImport.sub')));
    h += `<div class="card">
      <label class="f">${esc(tr('csvImport.unitLabel'))}</label>
      <div class="chips" style="margin-bottom:12px">
        ${[['auto', tr('csvImport.unitAuto')], ['kg', tr('csvImport.unitKg')], ['lbs', tr('csvImport.unitLbs')]].map(([k, l]) => `<button class="chip ${ui.csvUnit === k ? 'on' : ''}" data-act="csvUnit" data-v="${k}">${esc(l)}</button>`).join('')}
      </div>
      <button class="btn pri wide" data-act="pickWorkoutCsv">${esc(tr('csvImport.pickBtn'))}</button>
      <p class="tiny muted" style="margin:8px 0 0">${esc(tr('csvImport.mergeNote'))}</p>
    </div>`;
    if (ui.csvPreview) {
      const p = ui.csvPreview;
      h += `<div class="card" style="border-color:var(--acc-border,rgba(212,255,58,.45))">
        <div class="between" style="margin-bottom:6px"><b>${esc(tr('csvImport.detected', { format: (p.format || '').toUpperCase() }))}</b><span class="badge acc num">${p.setsCount} ${esc(tr('history.sets'))}</span></div>
        <p class="small" style="margin:0 0 10px">${esc(tr('csvImport.preview', { workouts: p.workouts.length, sets: p.setsCount, newEx: p.newExCount }))}</p>
        ${p.warnings && p.warnings.length ? `<p class="tiny" style="color:var(--pr);margin:0 0 10px">${esc(p.warnings.slice(0, 3).join(' · '))}</p>` : ''}
        <button class="btn pri wide" data-act="confirmWorkoutCsv">${esc(tr('csvImport.importBtn', { n: p.workouts.length }))}</button>
      </div>`;
    }
    return h;
  };

  PAGES.workout = t => {
    const w = wById(t.id);
    if (!w) return head(tr('workout.notFound'));
    const editing = w.status === 'done';
    const st = L.workoutStats(w);
    const ssMap = L.supersetLabels(w.items);

    const hudBtn = !editing ? `<button class="btn sm ${ui.hudMode ? 'pri' : ''}" data-act="toggleHud" title="${esc(tr('hud.standMode'))}">${esc(ui.hudMode ? tr('hud.exit') : 'HUD')}</button>` : '';
    let h = head(esc(w.name), editing ? esc(tr('workout.editingSaved')) : `<span id="elapsed">${mmss((Date.now() - new Date(w.startedAt)) / 1000)}</span> · ${esc(tr('workout.setsDone', { n: st.sets }))}`,
      `<div class="row" style="gap:6px">${hudBtn}${editing ? `<button class="btn sm pri" data-act="back">${esc(tr('common.done'))}</button>` : `<button class="btn sm pri" data-act="open" data-page="finish" data-id="${esc(w.id)}">${esc(tr('workout.finishBtn'))}</button>`}</div>`);

    // Dedicated Gym Stand Landscape HUD panel when active
    if (ui.hudMode && !editing) {
      const cur = currentSet(w);
      const curIdx = cur ? w.items.indexOf(cur.it) : -1;
      const curLb = curIdx >= 0 ? ssMap[curIdx] : null;
      const sug = cur ? L.suggestion(db, cur.it, w.id, db.settings.kgStep) : null;
      const leftSec = rest ? (rest.endAt - Date.now()) / 1000 : (Date.now() - new Date(w.startedAt)) / 1000;
      h += `<div class="hud-panel">
        <div style="text-align:center">
          <div class="eyebrow">${rest ? esc(tr('dock.rest')) + (rest.label ? ' · ' + esc(rest.label) : '') : esc(w.name)}</div>
          <div class="hud-clock ${rest && leftSec <= 0 ? 'over' : ''}" id="hudClock">${mmss(rest ? (leftSec > 0 ? Math.ceil(leftSec) : leftSec) : leftSec)}</div>
        </div>
        ${cur ? `<div class="card" style="text-align:center;padding:18px">
          <div>${curLb ? `<span class="ss-badge" style="font-size:14px;margin-right:8px">⚡ ${esc(curLb.tag)}</span>` : ''}<b style="font-size:clamp(22px,4vw,34px)">${esc(exTitle(cur.it))}</b></div>
          ${sug && sug.text ? `<div class="small" style="color:var(--acc);margin-top:8px">${esc(sug.text)}</div>` : ''}
        </div>` : ''}
      </div>` + dockHtml(w, ssMap);
      return h;
    }

    h += `<div class="row" style="margin:4px 0 8px;gap:6px"><input class="inp" id="wDate" type="date" value="${esc(w.date)}" data-wf="date" aria-label="${esc(tr('workout.date'))}" style="flex:0 0 132px;min-height:44px;padding:0 8px"><input class="inp" value="${esc(w.name)}" data-wf="name" aria-label="${esc(tr('workout.nameAria'))}" style="min-height:44px"></div>`;
    if (!w.items.length) h += `<div class="empty"><b>${esc(tr('workout.emptyTitle'))}</b>${esc(tr('workout.emptyBody'))}</div>`;

    // Render exercise cards, wrapping consecutive Superset pairs in .superset-group brackets
    let idx = 0;
    while (idx < w.items.length) {
      const lb = ssMap[idx];
      if (lb) {
        h += `<div class="superset-group"><div class="between" style="margin:2px 4px 8px"><span class="ss-badge">⚡ Superset ${esc(lb.group)} (${lb.total} ${isEn() ? 'exercises' : 'bài luân phiên'})</span></div>`;
        while (idx < w.items.length && ssMap[idx] && ssMap[idx].group === lb.group) {
          h += itemCard(w, w.items[idx], idx, ssMap[idx]);
          idx++;
        }
        h += `</div>`;
      } else {
        h += itemCard(w, w.items[idx], idx, null);
        idx++;
      }
    }

    h += `<button class="btn wide" data-act="pick" data-mode="workout" data-id="${esc(w.id)}">${esc(tr('workout.addEx'))}</button>`;
    if (!editing) h += `<button class="btn ghost danger wide" style="margin-top:10px" data-act="discard" data-id="${esc(w.id)}">${esc(tr('workout.discard'))}</button>`;
    if (!editing) h += `<div class="dock-spacer" aria-hidden="true"></div>` + dockHtml(w, ssMap);
    return h;
  };

  // ---------- one-tap logging dock (Superset A1 -> A2 aware) ----------
  function currentSet(w) {
    return L.nextActiveSet(w);
  }
  function isAssistedItem(it) {
    return !!(it && L.isAssisted(db, it));
  }
  function isDbItem(it) {
    const ex = exMap()[it.exerciseId];
    if (isAssistedItem(it)) return false;
    if (ex && (ex.loadMode === 'per_side_db' || ex.equipment === 'dumbbell')) return true;
    if (ex && (ex.loadMode === 'barbell_total' || ex.loadMode === 'stack' || ex.loadMode === 'assisted_counterweight')) return false;
    return it.type === 'unilateral' || L.isDumbbellName(it.name, ex);
  }
  function barTypeForItem(it) {
    const ex = it && exMap()[it.exerciseId];
    if (ex && ex.barType) return ex.barType;
    if (it && isDbItem(it)) return 'spinlock';
    return 'olympic';
  }
  function stepKg(it, kg, dir) {
    const v = L.num(kg) || 0;
    if (isAssistedItem(it)) {
      const step = Math.max(db.settings.kgStep || 2.5, 2.5);
      return Math.max(0, L.round1(Math.abs(v) + dir * step));
    }
    const owned = isDbItem(it) && it.type !== 'bodyweight' ? L.ownedDumbbells(db) : [];
    if (owned.length) {
      if (dir > 0) { const up = owned.find(k => k > v); return up !== undefined ? up : v; }
      const dn = owned.filter(k => k < v); return dn.length ? dn[dn.length - 1] : 0;
    }
    const ex = it && exMap()[it.exerciseId];
    const isCommercial = it.type === 'bodyweight'
      || (ex && (ex.loadMode === 'barbell_total' || ex.loadMode === 'stack' || ex.loadMode === 'bodyweight_plus' || ex.equipment === 'barbell' || ex.equipment === 'machine' || ex.equipment === 'cable'));
    const step = isCommercial
      ? (L.num(db.settings.barbellStep) || Math.max(db.settings.kgStep || 2.5, 2.5))
      : (db.settings.kgStep || 1);
    return Math.max(0, L.round1(v + dir * step));
  }
  function dockInit(w, cur) {
    const { it, i } = cur, s = it.sets[i];
    const key = it.id + ':' + i;
    if (ui.dock && ui.dock.key === key) return ui.dock;
    const last = L.lastPerformance(db, it.exerciseId, w.id);
    const sug = L.suggestion(db, it, w.id, db.settings.kgStep);
    const { ph, lastSet } = placeholders(w, it, i, last, sug);
    const pick = f => { const own = L.num(s[f]); if (own !== null) return own; const p = L.num(ph[f]); return p; };
    const tg = it.target || {};
    const ex = exMap()[it.exerciseId] || it;
    ui.dockPlateBar = barTypeForItem(it);
    ui.dock = {
      key, kg: pick('kg'), reps: pick('reps') ?? (tg.repLow || 10), sec: pick('sec') ?? 30, min: pick('min') ?? 20,
      band: s.band || ph.band || '', rir: ui.lastRir[it.id] ?? null, lastTxt: lastSet ? shortSet(lastSet, it.type, ex) : '', sug,
    };
    return ui.dock;
  }
  function dockPlateBlockHTML(it, kgVal) {
    if (!GymTools || !it || !(it.type === 'weight' || it.type === 'unilateral') || isAssistedItem(it)) return '';
    const bar = ui.dockPlateBar || barTypeForItem(it);
    const pRes = GymTools.calcPlates(L.num(kgVal) || 0, { bar, db, lang: curLang() });
    const isSpin = pRes.barType === 'spinlock';
    const perSideTxt = pRes.plateCountsPerSide.length
      ? pRes.plateCountsPerSide.map(g => g.count > 1 ? `${g.count}×${g.kg}` : `${g.kg}`).join(' + ') + (isEn() ? ' kg/side' : ' kg/bên')
      : (isSpin
        ? (isEn() ? `DB handle (${pRes.barKg}kg)` : `Tay cầm DB ${pRes.barKg}kg`)
        : (isEn() ? 'Empty bar' : 'Thanh đòn không'));
    const barShort = (GymTools.BAR_TYPES && GymTools.BAR_TYPES[pRes.barType] && GymTools.BAR_TYPES[pRes.barType].shortVi) || `${pRes.barKg}kg`;
    const strip = `<button class="dock-plate-strip" id="dockPlateStrip" data-act="toggleDockPlates" aria-expanded="${ui.dockPlatesOpen ? 'true' : 'false'}">
      <span class="dp-lbl">${I.disc}<span class="num">${esc(barShort)} · <b>${esc(perSideTxt)}</b></span></span>
      <span class="tiny muted">${ui.dockPlatesOpen ? '▴' : '▾'}</span>
    </button>`;
    if (!ui.dockPlatesOpen) return `<div class="dock-plates" id="dockPlatesWrap">${strip}</div>`;
    const barsOrder = ['olympic', 'spinlock', 'ez', 'womens', 'smith'];
    const barBtns = barsOrder.map(id => {
      const b = GymTools.BAR_TYPES[id];
      return `<button class="${pRes.barType === id ? 'on' : ''}" data-act="dockPlateBar" data-bar="${id}">${esc(b.shortVi)}</button>`;
    }).join('');
    const badges = pRes.plateCountsPerSide.length
      ? pRes.plateCountsPerSide.map(g => `<span class="badge" style="background:${g.color};color:${g.text};border:1px solid ${g.rim};font-size:11.5px;padding:3px 8px">${g.count} × ${g.kg}kg</span>`).join(' ')
      : `<span class="tiny muted">${esc(isEn() ? 'No plates needed' : 'Không cần lắp bánh')}</span>`;
    return `<div class="dock-plates" id="dockPlatesWrap">${strip}
      <div class="dock-plate-drawer" id="dockPlateDrawer">
        <div class="dp-bars">${barBtns}</div>
        <div class="between" style="gap:8px;flex-wrap:wrap">
          <div class="row wrap" style="gap:5px">${badges}</div>
          <button class="tiny dp-full-btn" style="color:var(--acc);font-weight:700;padding:0 6px" data-act="plates" data-item="${esc(it.id)}">${esc(isEn() ? 'Full Calc ›' : 'Chi tiết ›')}</button>
        </div>
      </div>
    </div>`;
  }
  function dockHtml(w, ssMapArg) {
    const cur = currentSet(w);
    const ssMap = ssMapArg || L.supersetLabels(w.items);
    const restRow = rest ? `<div class="dock-rest" id="dockRestRow"><span class="small muted">${esc(tr('dock.rest'))}</span><b class="num" id="dockClock">0:00</b><span class="grow small muted ellipsis">${esc(rest.label || '')}</span><button class="btn sm" data-act="restAdj" data-v="-15">−15</button><button class="btn sm" data-act="restAdj" data-v="15">+15</button><button class="btn sm" data-act="restStop">${esc(tr('dock.skip'))}</button><i class="dock-bar" id="dockBar"></i></div>` : '';
    if (!cur) return w.items.length ? `<div class="dock">${restRow}<button class="btn pri wide" style="min-height:58px;font-size:17px" data-act="open" data-page="finish" data-id="${esc(w.id)}">${esc(tr('dock.finishWorkout'))}</button></div>` : '';
    const { it, i } = cur, d = dockInit(w, cur);
    const curIdx = w.items.indexOf(it);
    const lb = ssMap[curIdx];
    const n = it.sets.slice(0, i + 1).filter(x => !x.warmup).length, total = it.sets.filter(x => !x.warmup).length;
    const warm = it.sets[i].warmup;
    const assisted = isAssistedItem(it);
    const stepper = (f, label, val, mode = 'decimal') => `<div class="dstep"><button data-act="dockStep" data-f="${f}" data-d="-1" aria-label="-${esc(label)}">−</button><div class="dval"><input class="num" data-dock="${f}" inputmode="${mode}" value="${esc(val ?? '')}" aria-label="${esc(label)}"><small>${esc(label)}</small></div><button data-act="dockStep" data-f="${f}" data-d="1" aria-label="+${esc(label)}">+</button></div>`;
    let controls;
    if (it.type === 'cardio') controls = stepper('min', tr('workout.colMin').toLowerCase(), d.min, 'decimal');
    else if (it.type === 'timed') controls = stepper('sec', tr('workout.colSec').toLowerCase(), d.sec, 'numeric') + stepper('kg', '+kg', d.kg, 'decimal');
    else if (it.type === 'band') controls = `<div class="dstep"><div class="dval" style="width:100%"><input data-dock="band" maxlength="12" value="${esc(d.band)}" placeholder="${esc(tr('workout.colBand').toLowerCase())}" aria-label="${esc(tr('workout.colBand'))}"><small>${esc(tr('workout.colBand').toLowerCase())}</small></div></div>` + stepper('reps', it.type === 'unilateral' ? tr('workout.colRepsSide') : 'reps', d.reps, 'numeric');
    else controls = stepper('kg', assisted ? (isEn() ? '-kg' : '-kg trợ lực') : (it.type === 'bodyweight' ? '+kg' : isDbItem(it) ? tr('workout.colKgDb') : 'kg'), d.kg, 'decimal') + stepper('reps', it.type === 'unilateral' ? tr('workout.colRepsSide') : 'reps', d.reps, 'numeric');
    const canPlates = (it.type === 'weight' || it.type === 'unilateral') && !assisted;
    const rir = it.type === 'cardio' ? '' : `<div class="drir"><span class="tiny muted">RIR</span>${[0, 1, 2, 3].map(v => `<button class="${d.rir === v ? 'on' : ''}" data-act="dockRir" data-v="${v}">${v === 3 ? '3+' : v}</button>`).join('')}</div>`;
    const plateBlock = canPlates ? dockPlateBlockHTML(it, d.kg) : '';
    return `<div class="dock">${restRow}
      <div class="dock-head">${lb ? `<span class="ss-badge">${esc(lb.tag)}</span>` : ''}<b class="ellipsis">${esc(exTitle(it))}</b><span class="dock-meta small muted num">${esc(warm ? tr('dock.warmup') : tr('dock.setOf', { n, total }))}${d.lastTxt ? ` · ${esc(tr('dock.prevSet', { val: d.lastTxt }))}` : ''}</span></div>
      <div class="dock-main"><div class="dock-ctrls">${controls}</div><button class="dock-ok" data-act="dockTick" aria-label="${esc(tr('dock.completeAria'))}">${I.check}</button></div>${rir}${plateBlock}</div>`;
  }
  function refreshDockPlateStrip() {
    const wrap = $('#dockPlatesWrap');
    if (!wrap || !ui.dock) return;
    const t = top();
    const w = t && t.type === 'workout' ? wById(t.id) : activeWorkout();
    const cur = w && currentSet(w);
    if (!cur) return;
    wrap.outerHTML = dockPlateBlockHTML(cur.it, ui.dock.kg);
    observeDockHeight();
  }
  function updateDockValues() {
    const d = ui.dock; if (!d) return;
    document.querySelectorAll('[data-dock]').forEach(inp => { const f = inp.dataset.dock; if (document.activeElement !== inp) inp.value = d[f] ?? ''; });
    const [itemId, setIdxStr] = String(d.key || '').split(':');
    if (itemId && setIdxStr !== undefined) {
      for (const inp of readRowInputs(itemId, +setIdxStr)) {
        const f = inp.dataset.f;
        if (document.activeElement !== inp && f in d && d[f] !== null && d[f] !== undefined) {
          inp.value = String(d[f]);
        }
      }
    }
    refreshDockPlateStrip();
  }

  function shortSet(s, type, exOrItem) {
    if (!s) return '';
    const n = L.num;
    if (L.isAssisted(exOrItem)) {
      const ak = n(s.kg);
      return `-${ak !== null ? Math.abs(ak) : '–'}×${n(s.reps) ?? '–'}`;
    }
    switch (type) {
      case 'cardio': return [n(s.min) !== null && n(s.min) + '′', n(s.km) !== null && n(s.km) + 'km'].filter(Boolean).join(' ');
      case 'timed': return `${n(s.sec) ?? '–'}s`;
      case 'band': return `${s.band ? s.band + '×' : ''}${n(s.reps) ?? '–'}`;
      case 'unilateral': return `${n(s.kg) ?? '–'}×${n(s.reps) ?? '–'}/${n(s.repsB) ?? '–'}`;
      case 'bodyweight': return `${n(s.kg) ? '+' + n(s.kg) + '×' : ''}${n(s.reps) ?? '–'}`;
      default: return `${n(s.kg) ?? '–'}×${n(s.reps) ?? '–'}`;
    }
  }
  function placeholders(w, it, i, last, sug) {
    // previous done row in this workout > suggestion > same set last session
    const prevRow = it.sets.slice(0, i).reverse().find(s => L.isDone(s) && !s.warmup);
    const lastSet = last ? last.item.sets.filter(L.isDone)[i] || last.item.sets.filter(L.isWork).slice(-1)[0] : null;
    const ph = {};
    for (const [f] of COLS[it.type] || []) {
      let v = null;
      if (prevRow && prevRow[f] !== undefined && prevRow[f] !== '' && prevRow[f] !== null) v = prevRow[f];
      else if (sug && f === 'kg' && sug.kg !== null && sug.kg !== undefined) v = sug.kg;
      else if (sug && (f === 'reps' || f === 'repsB') && sug.reps) v = sug.reps;
      else if (sug && f === 'sec' && sug.sec) v = sug.sec;
      else if (lastSet && lastSet[f] !== undefined && lastSet[f] !== null && lastSet[f] !== '') v = lastSet[f];
      if (v !== null) ph[f] = String(v);
    }
    return { ph, lastSet };
  }
  function itemCard(w, it, idx, ssLb) {
    const ex = exMap()[it.exerciseId] || { id: it.exerciseId, name: it.name, type: it.type };
    if (w.status === 'active' && it.sets.length && it.sets.every(s => s.done) && !ui.openItems[it.id]) {
      return `<button class="ex" id="it-${esc(it.id)}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px" data-act="openItem" data-item="${esc(it.id)}"><span class="badge ok">✓</span>${ssLb ? `<span class="ss-badge">${esc(ssLb.tag)}</span>` : ''}<span class="grow"><b class="ellipsis" style="display:block">${esc(exTitle(it))}</b><span class="small muted num">${esc(it.sets.map(s => (s.warmup ? tr('workout.warmShort') + ' ' : '') + shortSet(s, it.type, ex)).join(' · '))}</span></span>${it.sets.some(s => s.pr && s.pr.length) ? '<span class="badge pr">PR</span>' : ''}<span class="dim small">${esc(tr('common.edit'))}</span></button>`;
    }
    const cols = COLS[it.type] || COLS.weight;
    const last = L.lastPerformance(db, it.exerciseId, w.id);
    const sug = w.status === 'active' ? L.suggestion(db, it, w.id, db.settings.kgStep) : null;
    const curSet = w.status === 'active' ? currentSet(w) : null;
    const tg = it.target || {};
    const tgt = it.type === 'cardio' ? '' : `${tg.sets || it.sets.length} × ${tg.repLow ? (tg.repLow === tg.repHigh ? tg.repLow : tg.repLow + '–' + tg.repHigh) : '?'} · ${tr('workout.restTarget', { sec: tg.rest || 90 })}`;
    const canSuperset = w.items.length >= 2 && it.type !== 'info';
    const assisted = isAssistedItem(it);
    const isLoaded = (it.type === 'weight' || it.type === 'unilateral') && !assisted;
    const hasWarmups = it.sets.some(s => s.warmup);
    const noteOpen = !!(it.note || ui.openNotes[it.id]);

    let h = `<div class="ex" id="it-${esc(it.id)}"><div class="ex-h">${thumb(ex)}<div class="grow"><b>${ssLb ? `<span class="ss-badge" style="margin-right:6px">${esc(ssLb.tag)}</span>` : ''}${esc(exTitle(it))}</b><span class="small muted">${esc(tgt)}${last ? ` · ${esc(tr('workout.lastDate', { date: fmtDate(last.workout.date) }))}` : ''}</span></div>
      <div class="ex-tools">
        ${canSuperset ? `<button data-act="superset" data-id="${esc(w.id)}" data-i="${idx}" title="${esc(ssLb ? tr('superset.unlink') : tr('superset.linkNext'))}" style="${ssLb ? 'color:var(--acc);background:var(--acc-soft)' : ''}">${I.link}</button>` : ''}
        <button data-act="swapItem" data-id="${esc(w.id)}" data-item="${esc(it.id)}" title="Swap" aria-label="Swap">${I.swap}</button>
        <button data-act="open" data-page="exercise" data-id="${esc(it.exerciseId)}" aria-label="${esc(tr('library.guide'))}">${I.info}</button>
        <button data-act="moveItem" data-id="${esc(w.id)}" data-i="${idx}" data-d="-1" aria-label="Up">${I.up}</button>
        <button data-act="moveItem" data-id="${esc(w.id)}" data-i="${idx}" data-d="1" aria-label="Down">${I.down}</button>
        <button data-act="rmItem" data-id="${esc(w.id)}" data-i="${idx}" aria-label="${esc(tr('common.delete'))}">${I.x}</button>
      </div></div>`;
    if (sug && sug.text) {
      const deloadBtn = sug.status === 'deload' && sug.kg !== null && sug.kg !== undefined
        ? `<button class="btn sm" style="margin-top:6px" data-act="applyDeload" data-item="${esc(it.id)}" data-kg="${sug.kg}">${esc(isEn() ? `Apply Deload (${assisted ? '-' : ''}${sug.kg}kg)` : `Áp dụng Deload (${assisted ? '-' : ''}${sug.kg}kg)`)}</button>`
        : '';
      h += `<div class="hint ${sug.status === 'deload' ? 'deload' : sug.up ? 'up' : ''}">${sug.status === 'deload' ? '⚠️ ' : sug.up ? '↑ ' : '💡 '}${esc(sug.text)}${deloadBtn}</div>`;
    }
    if (w.status === 'active' && it.type === 'cardio') {
      const sameDayWatch = L.unmatchedWatchSessions(db, { date: w.date });
      if (sameDayWatch.length) {
        const ordered = [...sameDayWatch].sort((a, b) => {
          const am = (L.mapWatchSportToExercise(db, a) || {}).id === it.exerciseId ? 1 : 0;
          const bm = (L.mapWatchSportToExercise(db, b) || {}).id === it.exerciseId ? 1 : 0;
          return bm - am;
        });
        h += `<div class="chips" style="padding:0 14px 8px">` + ordered.slice(0, 3).map(s => {
          const sp = tr('health.sport.' + L.watchSportKey(s));
          const meta = [sp, s.durationMin ? s.durationMin + '′' : null, s.km ? s.km + ' km' : null].filter(Boolean).join(' · ');
          return `<button class="chip on" style="min-height:36px;padding:4px 12px;font-size:12.5px" data-act="autofillWatchCardio" data-id="${esc(w.id)}" data-i="${idx}" data-sid="${esc(s.id)}">⌚ ${esc(tr('workout.autofillWatch'))}${meta ? ` · ${esc(meta)}` : ''}</button>`;
        }).join('') + `</div>`;
      }
    }
    h += `<table class="sets"><thead><tr><th class="idx">#</th><th>${esc(tr('workout.colPrev'))}</th>${cols.map(c => `<th>${esc(c[0] === 'kg' ? (assisted ? '-kg' : it.type !== 'bodyweight' && it.type !== 'timed' && isDbItem(it) ? tr('workout.colKgDb') : c[1]) : c[1])}</th>`).join('')}<th class="ok"></th></tr></thead><tbody>`;
    it.sets.forEach((s, i) => {
      const { ph, lastSet } = placeholders(w, it, i, last, sug);
      const n = it.sets.slice(0, i + 1).filter(x => !x.warmup).length;
      const isCur = curSet && curSet.it === it && curSet.i === i;
      h += `<tr class="${s.done ? 'done' : ''}${isCur ? ' cur' : ''}" data-row="${esc(it.id)}:${i}"><td class="idx"><button class="${s.warmup ? 'w' : ''}" data-act="warm" data-item="${esc(it.id)}" data-set="${i}" aria-label="${esc(tr('workout.warmAria'))}">${s.warmup ? esc(tr('workout.warmShort')) : n}</button></td><td class="prev">${esc(shortSet(lastSet, it.type, ex)) || '—'}</td>`;
      for (const [f, , mode] of cols) {
        const v = s[f] === undefined || s[f] === null ? '' : s[f];
        h += `<td><input data-item="${esc(it.id)}" data-set="${i}" data-f="${f}" value="${esc(v)}" placeholder="${esc(NO_FILL.has(f) ? '' : ph[f] || '')}" data-ph="${esc(NO_FILL.has(f) ? '' : ph[f] || '')}" inputmode="${mode}" ${mode === 'text' ? 'type="text" maxlength="12"' : 'type="text"'} autocomplete="off" enterkeyhint="next"></td>`;
      }
      h += `<td class="ok"><button data-act="tick" data-item="${esc(it.id)}" data-set="${i}" aria-label="${esc(tr('dock.completeAria'))}">${I.check}</button>${s.pr && s.pr.length ? '<span class="pr-tag">PR</span>' : ''}</td></tr>`;
    });
    h += `</tbody></table>${noteOpen ? `<div class="ex-note"><input data-inote="${esc(it.id)}" value="${esc(it.note || '')}" placeholder="${esc(tr('workout.notePh'))}"></div>` : ''}
      <div class="ex-foot">
        <button class="btn sm" data-act="addSet" data-item="${esc(it.id)}">${esc(tr('workout.addSet'))}</button>
        <button class="btn sm ghost" data-act="rmSet" data-item="${esc(it.id)}">${esc(tr('workout.rmSet'))}</button>
        ${!noteOpen ? `<button class="btn sm ghost" data-act="toggleNote" data-item="${esc(it.id)}">${esc(isEn() ? '+ Note' : '+ Ghi chú')}</button>` : ''}
        ${isLoaded && w.status === 'active' && !hasWarmups ? `<button class="btn sm ghost" data-act="addWarmups" data-item="${esc(it.id)}">${isEn() ? '+ Warm-ups' : '+ Khởi động'}</button>` : ''}
        ${isLoaded ? `<button class="btn sm ghost" data-act="plates" data-item="${esc(it.id)}">${I.disc} ${isEn() ? 'Plates' : 'Bánh tạ'}</button>` : ''}
      </div></div>`;
    return h;
  }

  PAGES.finish = t => {
    const w = wById(t.id); if (!w) return head('');
    const st = L.workoutStats(w);
    const mins = Math.max(1, Math.round((Date.now() - new Date(w.startedAt)) / 60000));
    const prs = [];
    for (const it of w.items) for (const s of it.sets) if (s.pr && s.pr.length) prs.push(`${exTitle(it)}: ${L.describeSet(s, it.type)}`);
    const todayBody = db.body.find(b => b.date === w.date);
    let h = head(esc(tr('finish.title')), esc(w.name));
    h += `<div class="stats" style="margin-bottom:12px"><div class="stat"><div class="v num">${st.sets}</div><div class="k">${esc(tr('finish.hardSets'))}</div></div><div class="stat"><div class="v num">${st.volume ? fmtKg(st.volume) : '—'}</div><div class="k">${esc(tr('finish.volume'))}</div></div><div class="stat"><div class="v num">${prs.length}</div><div class="k">PR</div></div></div>`;
    if (prs.length) h += `<div class="card" style="border-color:#6b5112"><h3 style="color:var(--pr)">${esc(tr('finish.newPrs'))}</h3>${prs.map(p => `<div class="small">${esc(p)}</div>`).join('')}</div>`;
    h += `<div class="card"><div class="grid2"><div class="field"><label class="f">${esc(tr('finish.duration'))}</label><input class="inp num" data-wf="durationMin" inputmode="numeric" value="${esc(w.durationMin ?? mins)}"></div><div class="field"><label class="f">${esc(tr('finish.sleepLastNight'))}</label><input class="inp num" data-wf="sleepH" inputmode="decimal" value="${esc(w.sleepH ?? '')}" placeholder="${(db.health && db.health.days[w.date] && db.health.days[w.date].sleep) ? esc(tr('finish.fromWatch', { v: db.health.days[w.date].sleep.h })) : 'VD: 6,5'}"></div></div>
      <label class="f">${esc(tr('finish.sessionRpe'))}</label><div class="chips" style="margin-bottom:12px">${[5, 6, 7, 8, 9, 10].map(v => `<button class="chip ${L.num(w.rpe) === v ? 'on' : ''}" data-act="rpe" data-id="${esc(w.id)}" data-v="${v}">${v}</button>`).join('')}</div>
      <div class="grid2"><div class="field"><label class="f">${esc(tr('finish.avgHrWatch'))}</label><input class="inp num" data-wf="avgHr" inputmode="numeric" value="${esc(w.avgHr ?? '')}" placeholder="bpm"></div><div class="field"><label class="f">${esc(tr('finish.kcalWatch'))}</label><input class="inp num" data-wf="kcal" inputmode="numeric" value="${esc(w.kcal ?? '')}"></div></div>
      <div class="field"><label class="f">${esc(tr('finish.bodyToday'))}</label><input class="inp num" id="finBody" inputmode="decimal" value="${esc(todayBody ? todayBody.kg : '')}" placeholder="kg"></div>
      <div class="field" style="margin:0"><label class="f">${esc(tr('finish.notes'))}</label><textarea class="inp" data-wf="notes" placeholder="${esc(tr('finish.notesPh'))}">${esc(w.notes || '')}</textarea></div></div>`;
    h += `<button class="btn pri wide" data-act="finish" data-id="${esc(w.id)}">${esc(tr('finish.saveWorkout'))}</button><p class="tiny muted" style="text-align:center">${esc(tr('finish.uncheckedNote'))}</p>`;
    return h;
  };

  PAGES.view = t => {
    const w = wById(t.id); if (!w) return head(tr('common.deleted'));
    const st = L.workoutStats(w), dur = L.durationOf(w);
    const ssMap = L.supersetLabels(w.items);
    let h = head(esc(w.name), fmtLong(w.date), `<button class="btn sm pri" data-act="open" data-page="shareCard" data-id="${esc(w.id)}">${I.share} PNG</button>`);
    const meta = [[dur, tr('history.min')], [st.sets, tr('history.sets')], [st.volume ? fmtKg(st.volume) : null, tr('history.volume')], [w.rpe, 'RPE'], [w.sleepH, tr('history.sleepH')], [w.avgHr, tr('history.avgBpm')], [w.kcal, 'kcal']].filter(m => m[0] !== null && m[0] !== undefined && m[0] !== '');
    h += `<div class="stats" style="grid-template-columns:repeat(${Math.min(4, meta.length || 1)},1fr);margin-bottom:12px">${meta.map(m => `<div class="stat"><div class="v num" style="font-size:20px">${esc(m[0])}</div><div class="k">${esc(m[1])}</div></div>`).join('')}</div>`;
    h += `<button class="btn pri wide" style="margin-bottom:12px" data-act="open" data-page="shareCard" data-id="${esc(w.id)}">${I.share} ${isEn() ? 'Share PR & Workout Card (1080×1350 PNG)' : 'Chia sẻ ảnh thành tích & PR (1080×1350 PNG)'}</button>`;
    if (w.notes) h += `<div class="card small">${esc(w.notes)}</div>`;
    const ses = w.hcSessionId && db.health && (db.health.sessions || []).find(x => x.id === w.hcSessionId);
    if (ses) h += watchSummary(ses);
    if (ses && ses.hr && ses.hr.length > 1) {
      const mx = L.maxHrFor(db), zm = L.zoneMinutes(ses.hr, mx), zt = zm.reduce((a, c) => a + c, 0) || 1;
      h += `<div class="card"><div class="between"><b>${esc(tr('health.tab.hr'))}</b><span class="small muted">TB ${ses.avgHr || '—'} · max ${ses.maxHr || '—'} · ${ses.kcal || '—'} kcal</span></div>${Charts.hrZoneCurve(ses.hr, mx, L.HR_ZONES)}` +
        L.HR_ZONES.map(([n, f], i) => `<div class="mbar" style="grid-template-columns:118px 1fr 44px"><span class="small"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${Charts.C.zones[i]};margin-right:6px"></i>${esc(isEn() ? tr('health.zone.' + i) : n)} <span class="dim tiny">${Math.round(f * mx)}+</span></span><div class="track"><div class="fill" style="width:${zm[i] / zt * 100}%;background:${Charts.C.zones[i]}"></div></div><b class="num small" style="text-align:right">${Math.round(zm[i])}′</b></div>`).join('') +
        `<p class="tiny dim" style="margin:6px 0 0">${esc(tr('health.zoneMaxNote', { max: mx }))}</p></div>`;
    }
    const bw = L.recentBodyWeight(db, w.date);
    w.items.forEach((it, idx) => {
      const done = it.sets.filter(L.isDone);
      if (!done.length) return;
      const ex = exMap()[it.exerciseId];
      const lb = ssMap[idx];
      h += `<div class="card"><div class="row" style="margin-bottom:8px">${thumb(ex, 'thumb')}<div class="grow"><b>${lb ? `<span class="ss-badge" style="margin-right:6px">${esc(lb.tag)}</span>` : ''}${esc(exTitle(it))}</b>${it.note ? `<div class="small muted">${esc(it.note)}</div>` : ''}</div></div>`;
      let n = 0;
      h += done.map(s => {
        const e1 = L.e1rm(s, it.type, (it.type === 'bodyweight' || L.isAssisted(ex, it)) ? bw : null, ex || it);
        return `<div class="between small" style="padding:5px 0;border-top:1px solid var(--line)"><span class="dim" style="width:26px">${s.warmup ? esc(tr('workout.warmShort')) : ++n}</span><span class="grow num">${esc(L.describeSet(s, it.type, ex || it))}</span>${e1 ? `<span class="tiny dim">e1RM ${e1}</span>` : ''}${s.pr && s.pr.length ? '<span class="badge pr" style="margin-left:6px">PR</span>' : ''}</div>`;
      }).join('');
      h += `</div>`;
    });
    h += `<div class="grid2"><button class="btn" data-act="editW" data-id="${esc(w.id)}">${esc(tr('common.edit'))}</button><button class="btn" data-act="repeat" data-id="${esc(w.id)}">${esc(tr('history.repeat'))}</button><button class="btn" data-act="copyW" data-id="${esc(w.id)}">${esc(tr('history.copyText'))}</button><button class="btn danger" data-act="delW" data-id="${esc(w.id)}">${esc(tr('common.delete'))}</button></div>`;
    return h;
  };

  PAGES.exercise = t => {
    const e = exMap()[t.id]; if (!e) return head(tr('common.notFound'));
    const eq = CatalogPro && e.equipment && CatalogPro.EQUIPMENT[e.equipment];
    const pat = CatalogPro && e.movementPattern && CatalogPro.MOVEMENT_PATTERNS[e.movementPattern];
    let h = head(esc(exTitle(e)), esc(tr('type.' + e.type)), `<button class="btn sm" data-act="open" data-page="exEdit" data-id="${esc(e.id)}">${esc(tr('common.edit'))}</button>`);
    if (e.image) h += `<img class="ex-img" src="${esc(e.image)}" alt="${esc(exTitle(e))}">`;
    h += `<div class="row wrap" style="margin-bottom:10px;gap:6px">${(e.muscles || []).map((m, i) => `<span class="badge ${i === 0 ? 'acc' : ''}">${esc(mName(m))}</span>`).join('')}${eq ? `<span class="badge">${esc(isEn() ? eq.labelEn : eq.label)}</span>` : ''}${pat && !isEn() ? `<span class="badge">${esc(pat)}</span>` : ''}</div>`;
    if (e.focus) h += `<p class="small muted" style="margin:0 0 6px">${esc(e.focus)}</p>`;
    if (e.dosage) h += `<p class="small" style="margin:0 0 12px">🎯 ${esc(e.dosage)}</p>`;
    if (e.type === 'weight' || e.type === 'unilateral') {
      h += `<button class="btn sm" style="margin-bottom:12px" data-act="plates" data-ex="${esc(e.id)}">${I.disc} ${esc(tr('plate.title'))}</button>`;
    }
    if (BodyMap && e.type !== 'info' && e.type !== 'cardio') {
      h += `<div class="card">${BodyMap.renderSVG({ exercise: e, mode: 'exercise', lang: curLang() })}</div>`;
    }
    if (e.type !== 'info' && L.exerciseHistory(db, e.id).length) {
      h += `<div class="card">${exerciseProgress(e.id)}</div>`;
      h += `<div class="section-t"><h2>${esc(tr('library.recentSessions'))}</h2></div><div class="card">` + L.exerciseHistory(db, e.id).slice(0, 8).map(({ workout, item }) => `<div style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="between small"><b>${fmtDate(workout.date)}</b><span class="tiny dim">${esc(workout.name)}</span></div><div class="small muted num">${esc(item.sets.filter(L.isDone).map(s => (s.warmup ? tr('workout.warmShort') + ' ' : '') + shortSet(s, item.type)).join(' · '))}</div></div>`).join('') + `</div>`;
    }
    const g = e.guide || {};
    const keys = Object.keys(g).filter(k => (g[k] || []).length);
    if (keys.length) h += `<div class="section-t"><h2>${esc(tr('library.guide'))}</h2></div><div class="card" style="padding:0 16px">` + keys.map(k => `<details class="acc"><summary>${esc(I18n ? I18n.guideKey(k) : k)}</summary><ul>${g[k].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('') + `</div>`;
    if (CatalogPro && e.type !== 'info') {
      const subs = CatalogPro.findSubstitutes(e, db.exercises).slice(0, 6);
      if (subs.length) {
        h += `<div class="section-t"><h2>${isEn() ? 'Equivalent Substitutes' : 'Bài tập thay thế tương đương'}</h2></div><div class="list">` +
          subs.map(s => {
            const sEq = CatalogPro.EQUIPMENT[s.equipment];
            return `<button class="li" data-act="open" data-page="exercise" data-id="${esc(s.id)}">${thumb(s)}<div class="grow"><b class="ellipsis">${esc(exTitle(s))}</b><span class="small muted">${esc((s.muscles || []).map(mName).join(', '))}${sEq ? ` · ${esc(isEn() ? sEq.labelEn : sEq.label)}` : ''}</span></div><span class="chev">›</span></button>`;
          }).join('') + `</div>`;
      }
    }
    return h;
  };

  PAGES.exEdit = t => {
    const e = t.id ? exMap()[t.id] : { name: '', type: 'weight', muscles: [], focus: '' };
    if (!e) return head(tr('common.notFound'));
    const sel = t.draftMuscles || e.muscles || [];
    let h = head(t.id ? esc(tr('exEdit.editTitle')) : esc(tr('exEdit.newTitle')), '');
    h += `<div class="card"><div class="field"><label class="f">${esc(tr('exEdit.name'))}</label><input class="inp" id="exName" value="${esc(e.name)}"></div>
      <div class="field"><label class="f">${esc(tr('exEdit.type'))}</label><select class="inp" id="exType">${Object.entries(L.TYPES).map(([k, v]) => `<option value="${k}" ${e.type === k ? 'selected' : ''}>${esc(tr('type.' + k))} — ${v.fields.join(', ') || esc(tr('exEdit.noFields'))}</option>`).join('')}</select></div>
      <label class="f">${esc(tr('exEdit.muscles'))}</label><div class="row wrap" style="margin-bottom:12px">${L.MUSCLES.map(m => { const i = sel.indexOf(m); return `<button class="chip ${i >= 0 ? 'on' : ''}" data-act="muscle" data-v="${esc(m)}">${i === 0 ? '★ ' : ''}${esc(mName(m))}</button>`; }).join('')}</div>
      <div class="field" style="margin:0"><label class="f">${esc(tr('exEdit.focus'))}</label><textarea class="inp" id="exFocus">${esc(e.focus || '')}</textarea></div></div>
      <button class="btn pri wide" data-act="saveEx">${esc(tr('common.save'))}</button>`;
    if (t.id && e.custom) h += `<button class="btn ghost danger wide" style="margin-top:10px" data-act="delEx" data-id="${esc(e.id)}">${esc(tr('exEdit.deleteBtn'))}</button>`;
    return h;
  };

  PAGES.template = t => {
    const tp = db.templates.find(x => x.id === t.id); if (!tp) return head(tr('common.notFound'));
    const E = exMap();
    const ssMap = L.supersetLabels(tp.items);
    let h = head(esc(tr('tpl.title')), esc(tp.name), `<button class="btn sm pri" data-act="start" data-tpl="${esc(tp.id)}">${esc(tr('today.start'))}</button>`);
    h += `<div class="card"><div class="field"><label class="f">${esc(tr('tpl.name'))}</label><input class="inp" data-tf="name" value="${esc(tp.name)}"></div>
      <label class="f">${esc(tr('tpl.daysLabel'))}</label><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chip ${(tp.days || []).includes(d) ? 'on' : ''}" data-act="tday" data-v="${d}">${dowS(d)}</button>`).join('')}</div></div>`;
    tp.items.forEach((it, i) => {
      const e = E[it.exerciseId] || { id: it.exerciseId, name: it.exerciseId };
      const lb = ssMap[i];
      h += `<div class="card" style="padding:12px 14px;${lb ? 'border-left:3px solid var(--acc)' : ''}"><div class="row" style="margin-bottom:8px"><b class="grow ellipsis">${lb ? `<span class="ss-badge" style="margin-right:6px">${esc(lb.tag)}</span>` : `${i + 1}. `}${esc(exTitle(e))}</b><div class="ex-tools">
        ${tp.items.length >= 2 ? `<button data-act="tsuperset" data-i="${i}" title="${esc(tr('superset.label'))}" style="${lb ? 'color:var(--acc)' : ''}">${I.link}</button>` : ''}
        <button data-act="tswap" data-i="${i}" title="Swap">${I.swap}</button>
        <button data-act="tmove" data-i="${i}" data-d="-1" aria-label="Up">${I.up}</button>
        <button data-act="tmove" data-i="${i}" data-d="1" aria-label="Down">${I.down}</button>
        <button data-act="trm" data-i="${i}" aria-label="${esc(tr('common.remove'))}">${I.x}</button></div></div>
        <div class="grid3" style="grid-template-columns:repeat(4,1fr);gap:8px">${[['sets', tr('tpl.sets')], ['repLow', tr('tpl.repLow')], ['repHigh', tr('tpl.repHigh')], ['rest', tr('tpl.restSec')]].map(([f, l]) => `<div><label class="f">${esc(l)}</label><input class="inp num" style="min-height:44px;text-align:center" inputmode="numeric" data-ti="${i}" data-tif="${f}" value="${esc(it[f] ?? '')}"></div>`).join('')}</div></div>`;
    });
    h += `<button class="btn wide" data-act="pick" data-mode="template" data-id="${esc(tp.id)}">${esc(tr('tpl.addEx'))}</button><button class="btn ghost danger wide" style="margin-top:10px" data-act="delTpl" data-id="${esc(tp.id)}">${esc(tr('tpl.deleteBtn'))}</button>`;
    return h;
  };

  PAGES.picker = t => {
    let h = head(esc(tr('picker.title')), t.mode === 'workout' ? esc(tr('picker.subWorkout')) : esc(tr('picker.subTemplate')));
    h += `<input class="inp" id="pickQ" type="search" placeholder="${esc(tr('picker.searchPh'))}" value="${esc(ui.pickQ)}" style="margin-bottom:10px">`;
    h += eqChipsHTML(ui.pickEq || 'all', 'pickEq');
    h += `<div class="list" id="pickList">${pickList()}</div>`;
    return h;
  };
  function pickList() {
    const q = ui.pickQ.trim();
    const list = filterExercises(q, ui.pickEq, false);
    let h = list.map(e => `<button class="li" data-act="pickEx" data-id="${esc(e.id)}">${thumb(e)}<div class="grow"><b class="ellipsis">${esc(exTitle(e))}</b><span class="small muted">${esc((e.muscles || []).map(mName).join(', '))}</span></div><span class="chev">＋</span></button>`).join('');
    if (q && !db.exercises.some(e => e.name.toLowerCase() === q.toLowerCase())) h += `<button class="li" data-act="pickNew"><div class="ph" style="color:var(--acc)">+</div><div class="grow"><b>${esc(tr('picker.createNew', { name: q }))}</b><span class="small muted">${esc(tr('picker.createSub'))}</span></div></button>`;
    return h || `<div class="empty">${esc(tr('picker.emptyHint'))}</div>`;
  }

  PAGES.settings = () => {
    const s = db.settings;
    const fin = L.finished(db).length;
    const curTheme = s.theme || 'dark';
    const lang = curLang();
    let h = head(esc(tr('settings.title')), esc(tr('settings.sub', { w: fin, ex: db.exercises.length })));

    // 1. Appearance (dark / oled / light) & Language (vi / en)
    h += `<div class="section-t"><h2>${esc(tr('settings.appearance'))}</h2></div><div class="card">
      <label class="f">${esc(tr('settings.theme'))}</label>
      <div class="chips" style="margin-bottom:12px">
        ${[['dark', tr('theme.dark')], ['oled', tr('theme.oled')], ['light', tr('theme.light')]].map(([k, l]) => `<button class="chip ${curTheme === k ? 'on' : ''}" data-act="setTheme" data-v="${k}">${esc(l)}</button>`).join('')}
      </div>
      <label class="f">${esc(tr('settings.language'))}</label>
      <div class="chips">
        ${[['vi', tr('lang.vi')], ['en', tr('lang.en')]].map(([k, l]) => `<button class="chip ${lang === k ? 'on' : ''}" data-act="setLang" data-v="${k}">${esc(l)}</button>`).join('')}
      </div>
    </div>`;

    // 2. Export & Backup
    h += `<div class="section-t"><h2>${esc(tr('settings.exportTitle'))}</h2></div><div class="card"><p class="small muted" style="margin-top:0">${esc(tr('settings.lastBackup'))} <b style="color:var(--tx)">${s.lastBackupAt ? new Date(s.lastBackupAt).toLocaleString(loc()) : esc(tr('common.none'))}</b></p>
      <div class="grid2"><button class="btn" data-act="backup">${esc(tr('settings.backupJson'))}</button><button class="btn" data-act="csv">${esc(tr('settings.csvSets'))}</button><button class="btn" data-act="csvDaily">${esc(tr('settings.csvDaily'))}</button>${navigator.canShare ? `<button class="btn" data-act="shareBackup">${esc(tr('settings.shareBackup'))}</button>` : ''}<button class="btn" data-act="copySummary">${esc(tr('settings.copyAi'))}</button></div>
      <p class="tiny muted" style="margin-bottom:0">${esc(tr('settings.exportNote'))}</p></div>`;

    // 3. Import (JSON + Strong/Hevy/FitNotes CSV + Garmin/Apple Health CSV)
    h += `<div class="section-t"><h2>${esc(tr('settings.importTitle'))}</h2></div><div class="card">
      <button class="btn wide" data-act="import">${esc(tr('settings.importBackup'))}</button>
      <button class="btn wide" style="margin-top:8px" data-act="open" data-page="csvImport">${esc(tr('settings.importCsv'))}</button>
      <button class="btn wide" style="margin-top:8px" data-act="importHealthCsv">${isEn() ? 'Import Health CSV (Garmin / Apple Health)…' : 'Nhập CSV sức khoẻ (Garmin / Apple Health)…'}</button>
      <p class="tiny muted" style="margin:8px 0 0">${esc(tr('settings.importNote'))}</p>
      <button class="btn ghost wide" style="margin-top:8px" data-act="restoreSnap">${esc(tr('settings.restoreSnap'))}</button></div>`;

    // 4. Storage & InstallGuide
    h += `<div class="section-t"><h2>${esc(tr('settings.storageTitle'))}</h2></div><div class="card small"><div class="between"><span>${esc(tr('settings.persistLabel'))}</span><b style="color:${persisted ? 'var(--ok)' : 'var(--pr)'}">${esc(persisted ? tr('settings.persistOn') : persisted === false ? tr('settings.persistOff') : tr('settings.persistUnknown'))}</b></div><div class="between" style="margin-top:6px"><span>${esc(tr('settings.usage'))}</span><b id="usage">…</b></div>${!(window.HealthSync && HealthSync.isNative()) ? `<button class="btn sm wide" style="margin-top:10px" data-act="installGuide">${isEn() ? 'Install Guide (iPhone / iPad / Android APK)' : 'Hướng dẫn cài app (iPhone / iPad / Android APK)'}</button>` : ''}</div>`;

    // 5. Workout Preferences
    h += `<div class="section-t"><h2>${esc(tr('settings.workoutTitle'))}</h2></div><div class="card" style="padding:4px 16px">
      <div class="switch"><span>${esc(tr('settings.kgStep'))}</span><select class="inp" style="width:auto;min-height:44px" data-setting="kgStep">${[0.5, 1, 2, 2.5, 5].map(v => `<option ${s.kgStep === v ? 'selected' : ''} value="${v}">${v} kg</option>`).join('')}</select></div>
      <div class="switch"><span>${esc(tr('settings.stepGoal'))}</span><select class="inp" style="width:auto;min-height:44px" data-setting="stepGoal">${[5000, 6000, 7000, 8000, 10000, 12000].map(v => `<option ${(s.stepGoal || 8000) === v ? 'selected' : ''} value="${v}">${v.toLocaleString(loc())}</option>`).join('')}</select></div>
      <div class="switch" style="display:block;padding:10px 0"><span>${esc(tr('settings.dumbbells'))}</span><input class="inp num" style="margin-top:6px" inputmode="decimal" data-dumbbells placeholder="VD: 2, 4, 6, 8, 10, 12.5" value="${esc((s.dumbbells || []).join(', '))}"><span class="tiny muted">${esc(tr('settings.dumbbellsHint'))}</span></div>
      <label class="switch"><span>${esc(tr('settings.restNotify'))}</span><input type="checkbox" data-setting="restNotify" ${s.restNotify ? 'checked' : ''}></label>
      <label class="switch"><span>${esc(tr('settings.autoRest'))}</span><input type="checkbox" data-setting="autoRest" ${s.autoRest ? 'checked' : ''}></label>
      <label class="switch"><span>${esc(tr('settings.sound'))}</span><input type="checkbox" data-setting="sound" ${s.sound ? 'checked' : ''}></label>
      <label class="switch"><span>${esc(tr('settings.vibrate'))}</span><input type="checkbox" data-setting="vibrate" ${s.vibrate ? 'checked' : ''}></label></div>`;

    // 6. Xiaomi Mi Fitness Cloud
    h += `<div class="section-t"><h2>${esc(tr('settings.miTitle'))}</h2></div><div class="card small">`;
    if (window.HealthSync && HealthSync.isNative()) {
      if (miSession) {
        const ml = db.health && db.health.miLast;
        h += `<div class="between"><span>${esc(tr('settings.status'))}</span><b style="color:var(--ok)">${esc(tr('settings.miLoggedIn', { region: miSession.region }))}</b></div>
          <div class="between" style="margin-top:6px"><span>${esc(tr('settings.lastSync'))}</span><b>${ml ? new Date(ml.at).toLocaleString(loc()) : '—'}</b></div>
          ${ml ? `<div class="between" style="margin-top:6px"><span>Lần cuối nhận</span><b>${ml.nights} đêm · ${ml.sessions} buổi · ${ml.hr} mẫu HR</b></div>` : ''}
          ${ui.miErrors ? `<p class="tiny" style="color:var(--pr)">${esc(tr('common.error'))}: ${esc(Object.entries(ui.miErrors).map(([k, v]) => k + ': ' + v).join('; '))}</p>` : ''}
          <div class="grid2" style="margin-top:12px"><button class="btn pri" data-act="miSyncNow" ${ui.miBusy ? 'disabled' : ''}>${ui.miBusy ? '<span class="spinner"></span>' : esc(tr('health.syncNow'))}</button><button class="btn danger" data-act="miLogout">${esc(tr('settings.miLogout'))}</button></div>`;
      } else {
        h += `<p style="margin-top:0">Lấy dữ liệu đầy đủ thẳng từ tài khoản Xiaomi: <b>điểm giấc ngủ, nhịp tim nghỉ, nhịp tim cả ngày, SpO2, buổi tập đồng hồ (vùng tim, hiệu quả tập, tải)</b> — đủ hơn Health Connect.</p>
          <div class="grid2"><button class="btn pri" data-act="miLogin">${esc(tr('settings.miLoginQr'))}</button><button class="btn" data-act="miImport">${esc(tr('settings.miImportSession'))}</button></div>`;
      }
      h += `<p class="tiny muted" style="margin-bottom:0">Đăng nhập không cần mật khẩu: bạn tự xác nhận bằng Máy quét Xiaomi. Phiên chỉ lưu trên máy này (không nằm trong file sao lưu), tự gia hạn.</p>`;
    } else h += `<p style="margin:0" class="muted">${esc(tr('settings.androidOnly'))}</p>`;
    h += `</div>`;

    // 7. Health Connect
    h += `<div class="section-t"><h2>${esc(tr('settings.hcTitle'))}</h2></div><div class="card small">`;
    if (window.HealthSync && HealthSync.isNative()) {
      const H = db.health || {};
      const nights = Object.values(H.days || {}).filter(d => d.sleep).length;
      h += `<div class="between"><span>${esc(tr('settings.status'))}</span><b style="color:${db.settings.hcConnected ? 'var(--ok)' : 'var(--pr)'}">${esc(db.settings.hcConnected ? tr('settings.connected') : tr('settings.notConnected'))}</b></div>
        <div class="between" style="margin-top:6px"><span>${esc(tr('settings.lastSync'))}</span><b>${H.lastSync ? new Date(H.lastSync).toLocaleString(loc()) : '—'}</b></div>
        <div class="between" style="margin-top:6px"><span>Đã có</span><b>${nights} đêm ngủ · ${(H.sessions || []).length} buổi từ đồng hồ</b></div>
        ${H.lastResult ? `<div class="between" style="margin-top:6px"><span>Giấc ngủ mới nhất</span><b>${H.lastResult.latestSleepEnd ? new Date(H.lastResult.latestSleepEnd).toLocaleString(loc(), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—'}</b></div>` : ''}
        ${ui.hcErrors ? `<p class="tiny" style="color:var(--pr)">Lỗi đọc: ${esc(Object.entries(ui.hcErrors).map(([k, v]) => k + ': ' + v).join('; '))}</p>` : ''}
        <div class="grid2" style="margin-top:12px"><button class="btn ${db.settings.hcConnected ? '' : 'pri'}" data-act="hcConnect">${esc(db.settings.hcConnected ? tr('settings.regrant') : tr('settings.connect'))}</button><button class="btn" data-act="hcSync" ${ui.hcBusy ? 'disabled' : ''}>${ui.hcBusy ? '<span class="spinner"></span>' : esc(tr('health.syncNow'))}</button></div>
        <button class="btn ghost wide" style="margin-top:8px" data-act="hcSettings">${esc(tr('settings.openHc'))}</button>
        <p class="tiny muted" style="margin-bottom:0">Đọc: giấc ngủ, nhịp tim, nhịp tim nghỉ, HRV, bước chân, calo, cân nặng, buổi tập. Chỉ đọc, không ghi.</p>`;
    } else {
      h += `<p style="margin-top:0">Bản web không đọc được Health Connect. Cài <b>bản Android</b> để app tự lấy giấc ngủ, nhịp tim, calo, bước chân, cân nặng và buổi tập từ đồng hồ.</p>
        <a class="btn pri wide" href="https://github.com/cuongphamISB/gym-log/releases/latest/download/GymLog.apk" style="text-decoration:none">${esc(tr('settings.downloadApk'))}</a>
        <p class="tiny muted" style="margin-bottom:0">Dữ liệu bản web và bản APK tách riêng: sao lưu JSON ở đây rồi nhập vào bản APK.</p>`;
    }
    const goalKey = (db.nutrition || {}).goal || 'maintain';
    const goalTxt = I18n ? I18n.goalLabel(goalKey) : L.GOALS[goalKey].label;
    h += `</div><div class="section-t"><h2>${esc(tr('profile.title'))}</h2></div><button class="card" style="display:flex;width:100%;text-align:left;align-items:center" data-act="open" data-page="profile"><span class="grow small">${db.profile && db.profile.heightCm ? esc(tr('profile.summaryShort', { h: db.profile.heightCm, age: db.profile.age || '?', goal: goalTxt })) : esc(tr('profile.summaryEmpty'))}</span><span class="dim">›</span></button>`;
    h += `<p class="tiny dim" style="text-align:center;margin-top:20px">${esc(tr('app.footer', { v: VERSION }))}</p>`;
    setTimeout(async () => { const e = await Store.estimate(); const el = $('#usage'); if (el && e) el.textContent = (e.usage / 1048576).toFixed(1) + ' MB'; }, 0);
    return h;
  };

  // watch workout figures (Mi cloud): effect, load, recovery, zones when there is no HR curve
  function watchSummary(ses) {
    const bits = [ses.trainEffect != null && [tr('health.aerobicEffect'), ses.trainEffect], ses.anaerobicEffect != null && [tr('health.anaerobicEffect'), ses.anaerobicEffect], ses.trainLoad != null && [tr('health.trainLoad'), ses.trainLoad], ses.recoverH != null && [tr('today.recovery'), tr('health.recoveryHours', { h: ses.recoverH })]].filter(Boolean);
    let h = '';
    if (bits.length) h += `<div class="card"><div class="between" style="margin-bottom:8px"><b>${esc(tr('health.watchRecorded'))}</b><span class="small muted">${esc([ses.km ? ses.km + ' km' : null, `TB ${ses.avgHr || '—'}`, `max ${ses.maxHr || '—'}`, `${ses.kcal || '—'} kcal`].filter(Boolean).join(' · '))}</span></div><div class="grid2">${bits.map(([k, v]) => `<div><div class="tiny muted">${esc(k)}</div><b class="num">${esc(v)}</b></div>`).join('')}</div></div>`;
    if (ses.zonesMin && !(ses.hr && ses.hr.length > 1)) {
      const zt = ses.zonesMin.reduce((a, c) => a + c, 0) || 1;
      h += `<div class="card"><b>${esc(tr('health.zoneTimeTitle'))}</b>` + L.HR_ZONES.map(([n], i) => `<div class="mbar" style="grid-template-columns:110px 1fr 44px"><span class="small"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${Charts.C.zones[i]};margin-right:6px"></i>${esc(isEn() ? tr('health.zone.' + i) : n)}</span><div class="track"><div class="fill" style="width:${ses.zonesMin[i] / zt * 100}%;background:${Charts.C.zones[i]}"></div></div><b class="num small" style="text-align:right">${Math.round(ses.zonesMin[i])}′</b></div>`).join('') + `</div>`;
    }
    return h;
  }

  // ---------- health detail (sleep / heart rate / activity × day / week / month — SpO2 ON, Stress OFF) ----------
  const durTxt = m => isEn()
    ? (m >= 60 ? `${Math.floor(m / 60)}<small>h </small>${Math.round(m % 60)}<small>m</small>` : `${Math.round(m)}<small>m</small>`)
    : (m >= 60 ? `${Math.floor(m / 60)}<small> giờ </small>${Math.round(m % 60)}<small> phút</small>` : `${Math.round(m)}<small> phút</small>`);
  function healthRange(range, anchor) {
    if (range === 'day') return [anchor];
    if (range === 'week') { const s = L.weekStart(anchor); return [...Array(7)].map((_, i) => L.addDays(s, i)); }
    const d = L.parseDate(anchor), first = L.localDate(new Date(d.getFullYear(), d.getMonth(), 1));
    const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return [...Array(n)].map((_, i) => L.addDays(first, i));
  }
  function rangeLabel(range, dates) {
    if (range === 'day') return fmtLong(dates[0]);
    if (range === 'week') return `${fmtDate(dates[0])} – ${fmtDate(dates[6])}`;
    const d = L.parseDate(dates[0]); return tr('date.monthYear', { m: d.getMonth() + 1, y: d.getFullYear() });
  }
  const dayLabel = (range, d) => range === 'week' ? dowS(L.parseDate(d).getDay()) : String(L.parseDate(d).getDate());
  function bigStat(value, sub) { return `<div style="margin:6px 2px 10px"><div style="font-size:30px;font-weight:850;letter-spacing:-.8px" class="num">${value}</div>${sub ? `<div class="small muted">${sub}</div>` : ''}</div>`; }
  function legend(items) { return `<div class="row wrap" style="gap:12px;margin-top:6px">${items.map(([c, l]) => `<span class="tiny muted"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${c};margin-right:5px"></i>${esc(l)}</span>`).join('')}</div>`; }

  const syncedTxt = () => { const H = db.health || {}; const t = [H.lastSync, H.miSync].filter(Boolean).sort().pop(); return t ? tr('health.syncedAt', { time: new Date(t).toLocaleString(loc(), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) }) : tr('health.watchData'); };
  PAGES.health = t => head(esc(tr('health.title')), esc(syncedTxt())) + healthBody(t.id || 'sleep');
  function vHealth() {
    const native = window.HealthSync && HealthSync.isNative() && db.settings.hcConnected;
    return `<div class="topbar"><div><div class="eyebrow">${esc(syncedTxt())}</div><h1>${esc(tr('health.title'))}</h1></div><div class="row" style="gap:8px">${native ? `<button class="iconbtn" data-act="hcSync" aria-label="${esc(tr('health.syncNow'))}" ${ui.hcBusy ? 'disabled' : ''}>${ui.hcBusy ? '<span class="spinner"></span>' : I.sync}</button>` : ''}<button class="iconbtn" data-act="open" data-page="settings" aria-label="${esc(tr('nav.settings'))}">${I.gear}</button></div></div>` + healthBody(ui.hMetric || 'sleep');
  }
  function healthBody(metric) {
    const range = ui.hRange || 'day', anchor = ui.hDate || L.localDate();
    const HD = (db.health && db.health.days) || {};
    const dates = healthRange(range, anchor);
    const today = L.localDate();
    let h = '';
    h += `<div class="seg">${[['sleep', tr('health.tab.sleep')], ['hr', tr('health.tab.hr')], ['activity', tr('health.tab.activity')]].map(([k, l]) => `<button class="${metric === k ? 'on' : ''}" data-act="hMetric" data-v="${k}">${esc(l)}</button>`).join('')}</div>`;
    h += `<div class="row" style="margin-bottom:12px;gap:8px"><div class="chips" style="flex:1">${[['day', tr('health.range.day')], ['week', tr('health.range.week')], ['month', tr('health.range.month')]].map(([k, l]) => `<button class="chip ${range === k ? 'on' : ''}" data-act="hRange" data-v="${k}">${esc(l)}</button>`).join('')}</div></div>`;
    const canNext = dates[dates.length - 1] < today;
    h += `<div class="between" style="margin-bottom:6px"><button class="iconbtn" data-act="hNav" data-d="-1" aria-label="${esc(tr('common.prev'))}">${I.back}</button><b class="small">${esc(rangeLabel(range, dates))}</b><button class="iconbtn" data-act="hNav" data-d="1" aria-label="${esc(tr('common.next'))}" ${canNext ? '' : 'disabled style="opacity:.3"'}><span style="display:block;transform:scaleX(-1)">${I.back}</span></button></div>`;
    const days = dates.map(d => ({ d, o: HD[d] || {} }));
    if (metric === 'sleep') h += healthSleep(range, days);
    else if (metric === 'hr') h += healthHr(range, days);
    else h += healthActivity(range, days);
    const tSleep = (HD[today] || {}).sleep, noStages = tSleep && !(tSleep.seg || []).some(x => x[2] !== 'u');
    if (window.HealthSync && HealthSync.isNative() && db.settings.hcConnected && (!tSleep || noStages) && anchor === today && metric === 'sleep')
      h = `<div class="notice info" style="display:flex;gap:10px;align-items:center"><span class="grow">${esc(tSleep ? tr('health.noStagesBanner') : tr('health.noSleepBanner'))}</span><button class="btn sm pri" data-act="openMiFit">${esc(tr('today.openMiFit'))}</button></div>` + h;
    if (!Object.keys(HD).length) h += `<div class="notice info">${esc(window.HealthSync && HealthSync.isNative() ? tr('health.noDataNative') : tr('health.noDataWeb'))}</div>`;
    return h;
  }
  function healthSleep(range, days) {
    const SC = Charts.C.sleep, SN = Charts.C.sleepName;
    let h = '';
    if (range === 'day') {
      const s = days[0].o.sleep;
      if (!s) return `<div class="card empty"><b>${esc(tr('health.noSleepTitle'))}</b>${esc(tr('health.noSleepDay'))}</div>`;
      const asleep = s.h * 60;
      const napTxt = s.napMin ? ` · ${tr('health.nap', { min: s.napMin })}${s.naps && s.naps.length ? ` (${s.naps.map(n => Charts.hm(n[0])).join(', ')})` : ''}` : '';
      const scoreCol = s.score >= 80 ? 'var(--ok)' : s.score >= 60 ? 'var(--pr)' : 'var(--bad)';
      const vit = [s.avgHr && `HR ${s.avgHr}${s.minHr ? ' (min ' + s.minHr + ')' : ''}`, s.spo2 && `SpO2 ${s.spo2}%`, s.breath && `${isEn() ? 'resp' : 'thở'} ${s.breath}/min`, s.awakeCount ? `${isEn() ? 'woke' : 'thức giấc'} ${s.awakeCount}×` : null].filter(Boolean).join(' · ');
      const spanTxt = s.start && s.end ? `${Charts.hm(Math.round(new Date(s.start) / 60000))} – ${Charts.hm(Math.round(new Date(s.end) / 60000))}${s.inBedH ? ' · ' + tr('health.inBed', { dur: durTxt(s.inBedH * 60).replace(/<[^>]+>/g, '') }) : ''}${napTxt}` : napTxt;
      h += `<div class="card"><div class="between" style="align-items:flex-start">${bigStat(durTxt(asleep), esc(spanTxt))}${s.score ? `<div style="text-align:center;margin-top:8px"><div style="font-size:28px;font-weight:850;color:${scoreCol}" class="num">${s.score}</div><div class="tiny muted">${esc(tr('health.sleepScore'))}</div></div>` : ''}</div>${Charts.hypnogram(s.seg)}${vit ? `<p class="small muted" style="margin:8px 0 0">${esc(tr('health.duringSleep', { vit }))}</p>` : ''}</div>`;
      const parts = [['d', s.deepMin], ['l', s.lightMin], ['r', s.remMin], ['a', s.awakeMin]].filter(p => p[1]);
      if (parts.length) {
        const tot = parts.reduce((a, p) => a + p[1], 0);
        h += `<div class="card">` + parts.map(([k, m]) => `<div style="margin:6px 0 10px"><div class="between small"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${SC[k]};margin-right:8px"></i>${esc(SN[k])}</span><span class="num"><b>${durTxt(m).replace(/<[^>]+>/g, '')}</b> <span class="muted">· ${Math.round(m / tot * 100)}%</span></span></div><div class="mbar" style="display:block;margin:5px 0 0"><div class="track"><div class="fill" style="width:${m / tot * 100}%;background:${SC[k]}"></div></div></div></div>`).join('') +
          `<p class="tiny dim" style="margin:4px 0 0">${esc(tr('health.sleepRef'))}</p></div>`;
      }
      const rd2Day = GymTools ? GymTools.computeReadinessV2(db, days[0].d) : null;
      if (rd2Day) {
        h += `<div class="card">${GymTools.renderReadinessBreakdownHTML(rd2Day, { lang: curLang() })}</div>`;
      } else {
        const r = L.readiness(db, days[0].d);
        if (r && r.restHr) h += `<div class="card small">${esc(tr('health.morningRhr'))} <b>${r.restHr}</b>${r.rhrDelta !== null ? ` (${r.rhrDelta >= 0 ? '+' : ''}${r.rhrDelta} ${esc(tr('health.vs14d'))})` : ''}${r.hrv ? ` · HRV <b>${r.hrv}</b> ms` : ''}</div>`;
      }
      return h;
    }
    const nights = days.map(({ d, o }) => o.sleep ? { d, s: o.sleep } : { d, s: null });
    const have = nights.filter(n => n.s);
    if (!have.length) return `<div class="card empty"><b>${esc(tr('health.noSleepTitle'))}</b>${esc(tr('health.noSleepRange'))}</div>`;
    const avg = have.reduce((a, n) => a + n.s.h, 0) / have.length;
    const every = range === 'month' ? 5 : 1;
    const scored = have.filter(n => n.s.score);
    h += `<div class="card">${bigStat(durTxt(avg * 60), esc(tr('health.sleepAvgSub', { n: have.length, ok: have.filter(n => n.s.h >= 7).length }) + (scored.length ? tr('health.scoreAvgPart', { score: Math.round(scored.reduce((a, n) => a + n.s.score, 0) / scored.length) }) : '')))}` +
      Charts.bars(nights.map((n, i) => ({ d: n.d, label: dayLabel(range, n.d, i), v: n.s ? Math.max(n.s.h, n.s.inBedH || 0) : 0, parts: n.s ? (n.s.deepMin || n.s.lightMin || n.s.remMin ? [[n.s.deepMin / 60, SC.d], [n.s.lightMin / 60, SC.l], [n.s.remMin / 60, SC.r], [n.s.awakeMin / 60, SC.a]] : [[n.s.h, SC.u]]) : null })), { target: 7, color: '#8d95a3', labelEvery: every, title: tr('health.tab.sleep') }) +
      legend([[SC.d, tr('health.stageShort.deep')], [SC.l, tr('health.stageShort.light')], [SC.r, tr('health.stageShort.rem')], [SC.a, tr('health.stageShort.awake')]]) + `</div>`;
    const withTimes = have.filter(n => n.s.start && n.s.end);
    if (withTimes.length) {
      const bed = withTimes.map(n => new Date(n.s.start)), wake = withTimes.map(n => new Date(n.s.end));
      const avgClock = ds => { const m = ds.map(x => { let v = x.getHours() * 60 + x.getMinutes(); if (v < 12 * 60) v += 1440; return v; }); const a = Math.round(m.reduce((p, c) => p + c, 0) / m.length) % 1440; return `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`; };
      const avgWake = (() => { const m = wake.map(x => x.getHours() * 60 + x.getMinutes()); const a = Math.round(m.reduce((p, c) => p + c, 0) / m.length); return `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`; })();
      h += `<div class="section-t"><h2>${esc(tr('health.regularity'))}</h2><span class="tiny muted">${esc(tr('health.bedWakeAvg', { bed: avgClock(bed), wake: avgWake }))}</span></div><div class="card">${Charts.regularity(nights.map((n, i) => ({ d: n.d, label: dayLabel(range, n.d, i), every, start: n.s && n.s.start ? Math.round(new Date(n.s.start) / 60000) : null, end: n.s && n.s.end ? Math.round(new Date(n.s.end) / 60000) : null })))}</div>`;
    }
    const tot = k => have.reduce((a, n) => a + (n.s[k] || 0), 0);
    const all = tot('deepMin') + tot('lightMin') + tot('remMin');
    if (all) h += `<div class="card small">${[['d', 'deepMin'], ['l', 'lightMin'], ['r', 'remMin']].map(([k, f]) => `<div class="between" style="padding:4px 0"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${SC[k]};margin-right:8px"></i>${esc(SN[k])}</span><b class="num">${Math.round(tot(f) / have.length)}${esc(tr('health.perNight'))} · ${Math.round(tot(f) / all * 100)}%</b></div>`).join('')}</div>`;
    return h;
  }
  function lastHrDay() { const HD = (db.health && db.health.days) || {}; return Object.keys(HD).filter(k => HD[k].hrH).sort().pop() || null; }
  function healthHr(range, days) {
    let h = '';
    if (range === 'day') {
      const o = days[0].o;
      const items = [...Array(24)].map((_, hr) => { const v = o.hrH && o.hrH[hr]; return { label: hr % 6 === 0 ? String(hr) : '', min: v && v[0], max: v && v[1], avg: v && v[2] }; });
      if (!o.hrH && !o.restHr && !o.spo2) return `<div class="card empty"><b>${esc(tr('health.noHrTitle'))}</b>${esc(tr('health.noHrBody'))}</div>`;
      h += `<div class="card">${bigStat(o.hrMin ? `${o.hrMin}–${o.hrMax}<small> bpm</small>` : '—', [o.restHr && `${esc(tr('today.restHr').toLowerCase())} ${o.restHr} bpm`, o.hrv && `HRV ${o.hrv} ms`].filter(Boolean).join(' · '))}${Charts.rangeBars(items, { title: tr('health.hrByHour'), line: o.restHr })}${legend([[Charts.C.hr, tr('health.minMax')], ['#fff', tr('health.avg')], [Charts.C.hrv, o.restHrEst ? tr('health.restHrEst') : tr('today.restHr')]])}</div>`;
      if (o.spo2 || (o.sleep && o.sleep.spo2)) h += `<div class="card small"><div class="between"><span>SpO2</span><b class="num">${o.spo2 ? `TB ${o.spo2.avg}%${o.spo2.min ? ' · min ' + o.spo2.min + '%' : ''}` : ''}${o.sleep && o.sleep.spo2 ? `${o.spo2 ? ' · ' : ''}${isEn() ? 'sleep' : 'khi ngủ'} ${o.sleep.spo2}%` : ''}</b></div></div>`;
      const ws = L.finished(db).filter(w => w.date === days[0].d && w.avgHr);
      if (ws.length) h += `<div class="card small">${ws.map(w => `<div class="between"><span>${esc(w.name)}</span><b>${w.avgHr} TB${w.maxHr ? ' · ' + w.maxHr + ' max' : ''}</b></div>`).join('')}</div>`;
      return h;
    }
    const every = range === 'month' ? 5 : 1;
    const restRows = days.filter(x => x.o.restHr);
    h += `<div class="card">${bigStat(restRows.length ? Math.round(restRows.reduce((a, x) => a + x.o.restHr, 0) / restRows.length) + '<small> bpm</small>' : '—', esc(tr('health.restHrAvg')))}${Charts.rangeBars(days.map((x, i) => ({ d: x.d, label: dayLabel(range, x.d, i), min: x.o.hrMin, max: x.o.hrMax, avg: x.o.restHr })), { labelEvery: every, title: tr('health.hrByDay') }) || `<p class="small muted">${esc(tr('health.noHrBody'))}${lastHrDay() ? ' (' + fmtDate(lastHrDay()) + ')' : ''}</p>`}${legend([[Charts.C.hr, tr('health.dayRange')], ['#fff', tr('today.restHr')]])}</div>`;
    if (restRows.length > 1) h += `<div class="section-t"><h2>${esc(tr('today.restHr'))}</h2><span class="tiny muted">${esc(tr('health.lowerBetter'))}</span></div><div class="card">${lineChart(restRows.map(x => ({ x: x.d, y: x.o.restHr })), 'bpm')}</div>`;
    const sp = days.filter(x => (x.o.spo2 && x.o.spo2.avg) || (x.o.sleep && x.o.sleep.spo2));
    if (sp.length > 1) h += `<div class="section-t"><h2>SpO2</h2><span class="tiny muted">${esc(tr('health.spo2Normal'))}</span></div><div class="card">${lineChart(sp.map(x => ({ x: x.d, y: (x.o.spo2 && x.o.spo2.avg) || x.o.sleep.spo2 })), '%')}</div>`;
    const hrv = days.filter(x => x.o.hrv);
    if (hrv.length > 1) h += `<div class="section-t"><h2>HRV</h2><span class="tiny muted">${esc(tr('health.higherBetter'))}</span></div><div class="card">${lineChart(hrv.map(x => ({ x: x.d, y: x.o.hrv })), 'ms')}</div>`;
    return h;
  }
  function renderWatchSessionsBlock(d0, d1) {
    const ws = ((db.health && db.health.sessions) || []).filter(x => {
      if (!x || !x.start) return false;
      const d = L.localDate(new Date(x.start));
      return d >= d0 && d <= d1;
    }).reverse();
    if (!ws.length) return '';
    const maxHr = L.maxHrFor(db);
    return `<div class="section-t"><h2>${esc(tr('health.watchSessions'))}</h2><span class="tiny muted">${ws.length}</span></div><div class="list">` + ws.slice(0, 20).map(x => {
      const sportKey = L.watchSportKey(x);
      const sportLbl = tr('health.sport.' + sportKey);
      const estRpe = L.estimateWatchSessionRpe(x, maxHr);
      const linkedW = L.linkedWorkoutForSession(db, x);
      const hrTxt = x.avgHr ? `TB ${x.avgHr}${x.maxHr ? '/' + x.maxHr : ''} bpm` : null;
      const meta = [
        x.durationMin ? `${x.durationMin}′` : null,
        x.km ? `${x.km} km` : null,
        hrTxt,
        x.kcal ? `${x.kcal} kcal` : null,
        estRpe !== null ? tr('health.estRpe', { rpe: estRpe }) : null,
        x.trainLoad != null ? `load ${x.trainLoad}` : null,
      ].filter(Boolean).join(' · ');
      const actionEl = linkedW
        ? `<button class="badge ok" data-act="open" data-page="${linkedW.status === 'active' ? 'workout' : 'view'}" data-id="${esc(linkedW.id)}" style="flex:none;cursor:pointer;border:0;white-space:nowrap">✓ ${esc(tr('health.watchLogged'))}</button>`
        : `<button class="btn sm pri" data-act="importWatchCardio" data-sid="${esc(x.id)}" style="flex:none;white-space:nowrap">${esc(tr('health.logCardioBtn'))}</button>`;
      return `<div class="li" style="cursor:default"><div class="ph" style="color:var(--acc)">${x.trainEffect != null ? esc(x.trainEffect) : '♥'}</div><div class="grow" style="min-width:0"><b class="ellipsis">${esc(sportLbl)} <span class="tiny muted" style="font-weight:500">· ${esc(fmtDate(L.localDate(new Date(x.start))))} ${esc(Charts.hm(Math.round(new Date(x.start) / 60000)))}</span></b><span class="small muted">${esc(meta || '—')}</span></div>${actionEl}</div>`;
    }).join('') + `</div>`;
  }
  function healthActivity(range, days) {
    const goal = db.settings.stepGoal || 8000;
    let h = '';
    if (range === 'day') {
      const o = days[0].o;
      const wsHtml = renderWatchSessionsBlock(days[0].d, days[0].d);
      if (!o.steps && !o.activeKcal && !wsHtml) return `<div class="card empty"><b>${esc(tr('health.noActTitle'))}</b>${esc(tr('health.noActDay'))}</div>`;
      if (o.steps || o.activeKcal) {
        h += `<div class="card">${bigStat((o.steps || 0).toLocaleString(loc()) + `<small> ${esc(tr('health.steps'))}</small>`, esc(tr('health.stepGoalLine', { goal: goal.toLocaleString(loc()), act: o.activeKcal || 0 }) + (o.totalKcal ? ` · total ${o.totalKcal} kcal` : '')))}`;
        if (o.stepsH) h += Charts.bars([...Array(24)].map((_, hr) => ({ label: hr % 6 === 0 ? String(hr) : '', v: o.stepsH[hr] || 0 })), { color: Charts.C.steps, title: tr('health.stepsByHour') });
        h += `</div>`;
      }
      return h + wsHtml;
    }
    const every = range === 'month' ? 5 : 1;
    const st = days.filter(x => x.o.steps);
    h += `<div class="card">${bigStat(st.length ? Math.round(st.reduce((a, x) => a + x.o.steps, 0) / st.length).toLocaleString(loc()) + `<small> ${esc(tr('health.stepsPerDay'))}</small>` : '—', esc(tr('health.stepDaysHit', { hit: st.filter(x => x.o.steps >= goal).length, total: st.length, goal: goal.toLocaleString(loc()) })))}${Charts.bars(days.map((x, i) => ({ d: x.d, label: dayLabel(range, x.d, i), v: x.o.steps || 0 })), { color: Charts.C.steps, hitColor: '#36d16f', target: goal, labelEvery: every, title: tr('health.steps') })}</div>`;
    const d0 = days[0].d, d1 = days[days.length - 1].d;
    h += renderWatchSessionsBlock(d0, d1);
    const kc = days.filter(x => x.o.activeKcal);
    if (kc.length) h += `<div class="section-t"><h2>${esc(tr('health.activeKcal'))}</h2><span class="tiny muted">TB ${Math.round(kc.reduce((a, x) => a + x.o.activeKcal, 0) / kc.length)} kcal</span></div><div class="card">${Charts.bars(days.map((x, i) => ({ d: x.d, label: dayLabel(range, x.d, i), v: x.o.activeKcal || 0 })), { color: Charts.C.kcal, labelEvery: every, title: tr('health.activeKcal') })}</div>`;
    return h;
  }

  PAGES.miLogin = () => {
    const q = ui.miQr || {};
    let h = head('Đăng nhập Xiaomi', 'Bằng mã QR');
    if (q.state === 'expired') return h + `<div class="card empty"><b>Mã QR đã hết hạn</b><button class="btn pri" style="margin-top:12px" data-act="miLogin">Tạo mã mới</button></div>`;
    if (q.state === 'error') return h + `<div class="notice">${esc(q.err || 'Lỗi')}</div><button class="btn pri wide" data-act="miLogin">Thử lại</button>`;
    h += `<div class="card" style="text-align:center"><img src="${esc(q.img || '')}" alt="Mã QR đăng nhập Xiaomi" style="width:240px;height:240px;background:#fff;border-radius:12px;padding:8px"><p class="small muted"><span class="spinner"></span> Đang chờ bạn xác nhận…</p></div>
      <div class="card small"><b>Quét trên chính điện thoại này:</b><ol style="margin:8px 0 0;padding-left:20px;line-height:1.7"><li>Chụp màn hình trang này.</li><li>Mở app <b>Máy quét</b> (Scanner) của Xiaomi → biểu tượng <b>ảnh</b> → chọn ảnh vừa chụp.</li><li>Bấm <b>xác nhận đăng nhập</b> → quay lại Gym Log.</li></ol><p class="tiny muted" style="margin-bottom:0">Hoặc quét bằng điện thoại khác đã đăng nhập cùng tài khoản Xiaomi.</p></div>`;
    return h;
  };

  PAGES.profile = () => {
    const p = db.profile || {}, n = db.nutrition || {};
    const t = L.nutritionTargets(db);
    let h = head(esc(tr('profile.title')), esc(tr('profile.sub')));
    h += `<div class="card"><div class="grid3"><div class="field"><label class="f">${esc(tr('profile.sex'))}</label><select class="inp" data-prof="sex"><option value="male" ${p.sex !== 'female' ? 'selected' : ''}>${esc(tr('profile.male'))}</option><option value="female" ${p.sex === 'female' ? 'selected' : ''}>${esc(tr('profile.female'))}</option></select></div>
      <div class="field"><label class="f">${esc(tr('profile.height'))}</label><input class="inp num" inputmode="numeric" data-prof="heightCm" value="${esc(p.heightCm ?? '')}"></div><div class="field"><label class="f">${esc(tr('profile.age'))}</label><input class="inp num" inputmode="numeric" data-prof="age" value="${esc(p.age ?? '')}"></div></div>
      <p class="tiny muted" style="margin:0">${esc(tr('profile.weightNote'))} <b>${t.kg ? t.kg + ' kg' : esc(tr('common.none'))}</b></p></div>
      <div class="card"><label class="f">${esc(tr('profile.goal'))}</label><div class="chips" style="margin-bottom:12px">${Object.entries(L.GOALS).map(([k, g]) => `<button class="chip ${(n.goal || 'maintain') === k ? 'on' : ''}" data-act="goal" data-v="${k}">${esc(I18n ? I18n.goalLabel(k) : g.label)} ${g.kcal ? (g.kcal > 0 ? '+' : '') + g.kcal : '±0'}</button>`).join('')}</div>
      <div class="field" style="margin:0"><label class="f">${esc(tr('profile.proteinPerKg', { def: L.GOALS[n.goal || 'maintain'].protein }))}</label><input class="inp num" inputmode="decimal" data-nut="proteinPerKg" value="${esc(n.proteinPerKg ?? '')}"></div></div>`;
    h += `<div class="card small">${t.kcal ? `${esc(tr('profile.currentTarget', { kcal: t.kcal, protein: t.protein }))}${t.tdee ? `<br><span class="muted">${esc(tr('nut.tdeeLine', { kcal: t.tdee.value, method: t.tdee.method }))}</span>` : ''}` : `<span class="muted">${esc(tr('profile.fillPrompt'))}</span>`}${t.trend !== null ? `<br><span class="muted">${esc(tr('profile.trend21', { trend: (t.trend > 0 ? '+' : '') + t.trend }))}</span>` : ''}${autoTuneSummaryBlock(L.localDate())}</div>
      <p class="tiny muted">${esc(tr('profile.coachTip'))}</p>`;
    return h;
  };

  PAGES.coach = () => {
    const c = db.settings.ai || {};
    const configured = c.provider && c.model && (aiKey || c.provider === 'custom');
    let h = head(esc(tr('coach.title')), configured ? `${esc((Coach.PRESETS[c.provider] || {}).label || c.provider)} · ${esc(c.model)}` : esc(tr('coach.notConfigured')));
    h += `<details class="card" ${configured ? '' : 'open'} style="padding:12px 16px"><summary style="font-weight:700;cursor:pointer">${esc(tr('coach.providerConfig'))}</summary><div style="margin-top:12px">
      <div class="field"><label class="f">${esc(tr('coach.provider'))}</label><select class="inp" id="aiProv">${Object.entries(Coach.PRESETS).map(([k, v]) => `<option value="${k}" ${c.provider === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      <div class="field"><label class="f">${esc(tr('coach.baseUrl'))}</label><input class="inp" id="aiUrl" value="${esc(c.baseUrl || Coach.PRESETS[c.provider || 'anthropic'].baseUrl)}"></div>
      <div class="field"><label class="f">${esc(tr('coach.model'))}</label><input class="inp" id="aiModel" value="${esc(c.model || Coach.PRESETS[c.provider || 'anthropic'].model)}"></div>
      <div class="field"><label class="f">${esc(tr('coach.apiKey'))}</label><input class="inp" id="aiKey" type="password" autocomplete="off" value="${esc(aiKey)}"></div>
      <button class="btn pri wide" data-act="aiSave">${esc(tr('coach.saveConfig'))}</button><p class="tiny muted" style="margin-bottom:0">${esc(tr('coach.privacyNote'))}</p></div></details>`;
    h += `<button class="btn pri wide" data-act="aiReview" ${ui.coachBusy || !configured ? 'disabled' : ''}>${ui.coachBusy ? `<span class="spinner"></span> ${esc(tr('coach.analyzing'))}` : esc(tr('coach.reviewBtn'))}</button>
      <div class="card" style="margin-top:12px"><label class="f">${esc(tr('coach.askLabel'))}</label><textarea class="inp" id="aiQ" placeholder="${esc(tr('coach.askPh'))}"></textarea><button class="btn wide" style="margin-top:8px" data-act="aiAsk" ${ui.coachBusy || !configured ? 'disabled' : ''}>${esc(tr('coach.sendQ'))}</button></div>`;
    const r = ui.coachResult;
    if (r) {
      if (r.error) h += `<div class="notice">${esc(r.error)}</div>`;
      else {
        h += `<div class="card"><div class="coach-out">${esc(r.text)}</div></div>`;
        if (r.proposal) {
          h += `<div class="section-t"><h2>${esc(tr('coach.proposalTitle'))}</h2></div><div class="card">${r.proposal.summary ? `<p class="small" style="margin-top:0">${esc(r.proposal.summary)}</p>` : ''}`;
          h += r.proposal.changes.length ? r.proposal.changes.map((ch, i) => `<label class="change"><input type="checkbox" data-change="${i}" ${ch.applied ? 'disabled checked' : 'checked'}><div><b class="small">${esc(Coach.describeChange(db, ch))}</b>${ch.applied ? ` <span class="badge ok">${esc(tr('coach.applied'))}</span>` : ''}<div class="tiny muted">${esc(ch.reason || '')}</div></div></label>`).join('') + `<button class="btn pri wide" style="margin-top:10px" data-act="aiApply">${esc(tr('coach.applySelected'))}</button>` : `<p class="small muted">${esc(tr('coach.noChanges'))}</p>`;
          h += `</div>`;
        }
      }
    }
    const log = (db.coachLog || []).slice().reverse();
    if (log.length) h += `<div class="section-t"><h2>${esc(tr('coach.historyTitle'))}</h2></div>` + log.map(x => `<details class="card" style="padding:12px 16px"><summary class="small" style="cursor:pointer"><b>${new Date(x.at).toLocaleDateString(loc())}</b> · ${esc(x.q ? x.q.slice(0, 60) : tr('coach.reviewDefaultTitle'))}</summary><div class="coach-out small" style="margin-top:8px">${esc(x.text)}</div></details>`).join('');
    return h;
  };

  // ---------- rest timer ----------
  const LN = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  let lnReady = null;
  function lnSetup() {
    if (lnReady || !LN()) return lnReady;
    lnReady = (async () => {
      try {
        await LN().requestPermissions();
        await LN().createChannel({ id: 'rest', name: 'Hết giờ nghỉ', description: 'Báo khi hết thời gian nghỉ giữa hiệp', importance: 5, visibility: 1, vibration: true });
        return true;
      } catch (e) { return false; }
    })();
    return lnReady;
  }
  async function scheduleRestNote() {
    const N = LN(); if (!N) return;
    try {
      await N.cancel({ notifications: [{ id: 7001 }] });
      if (!rest || !db.settings.restNotify) return;
      if (!(await lnSetup())) return;
      await N.schedule({ notifications: [{ id: 7001, channelId: 'rest', title: isEn() ? 'Rest complete' : 'Hết giờ nghỉ', body: rest.label ? (isEn() ? 'Up next: ' : 'Tiếp: ') + rest.label : (isEn() ? 'Next set' : 'Vào hiệp tiếp theo'), schedule: { at: new Date(rest.endAt), allowWhileIdle: true } }] });
    } catch (e) { /* notification is a bonus; the in-app timer still runs */ }
  }

  // complete set i of item it; alternates A1 -> A2 before starting full rest timer when superset-paired!
  function commitSet(w, it, i) {
    const s = it.sets[i];
    if (!L.setFilled(s, it.type)) { toast(tr(it.type === 'cardio' ? 'workout.enterCardio' : it.type === 'timed' ? 'workout.enterSec' : 'workout.enterReps')); return false; }
    if (it.type === 'unilateral' && L.num(s.repsB) === null) s.repsB = s.reps;
    if (isAssistedItem(it)) {
      const ak = L.num(s.kg);
      if (ak !== null && ak < 0) s.kg = String(Math.abs(ak));
    }
    s.done = true; s.at = new Date().toISOString();
    const prs = L.detectPR(db, w, it, s);
    if (prs.length) s.pr = prs.map(p => p.kind); else delete s.pr;
    save();
    if (prs.length) {
      const p = prs[0];
      const kindLbl = p.kind === 'e1rm' ? 'e1RM' : p.kind === 'assist_min' ? (isEn() ? 'min assist' : 'trợ lực ít nhất') : p.kind === 'kg' ? (isEn() ? 'weight' : 'tạ') : 'reps';
      const valFmt = p.kind === 'assist_min' ? `-${p.value} kg` : p.value + (p.kind === 'reps' ? '' : ' kg');
      const prevFmt = p.kind === 'assist_min' ? `-${p.prev} kg` : p.prev;
      toast(tr('workout.prToast', { kind: kindLbl, val: valFmt, prev: prevFmt }), 'pr');
      if (db.settings.vibrate && navigator.vibrate) navigator.vibrate([60, 40, 60]);
    }
    if (w.status === 'active' && db.settings.autoRest && it.type !== 'cardio') {
      const restPlan = L.shouldStartFullRest(w, it);
      const nxt = restPlan.next;
      if (!restPlan.fullRest && nxt) {
        // Intra-superset transition (A1 -> A2): do NOT start full rest timer; jump straight to A2!
        rest = null;
        renderRest();
        scheduleRestNote();
        if (!prs.length) {
          toast(`⚡ ${restPlan.supersetNextTag ? restPlan.supersetNextTag + ' · ' : ''}${tr('superset.nextInPair', { name: exTitle(nxt.it) })}`);
        }
      } else {
        const isLast = it.sets.every(x => x.done);
        let restSec = (it.target && it.target.rest) || 90;
        const ssG = it.supersetGroup || it.supersetId;
        if (ssG) {
          const groupRests = w.items.filter(x => (x.supersetGroup || x.supersetId) === ssG).map(x => (x.target && x.target.rest) || 90);
          if (groupRests.length) restSec = Math.max(...groupRests);
        }
        const nxtSetNum = nxt ? nxt.it.sets.slice(0, nxt.i + 1).filter(x => !x.warmup).length : 1;
        const label = nxt
          ? `${restPlan.supersetNextTag ? restPlan.supersetNextTag + ' · ' : ''}${exTitle(nxt.it)} · ${isEn() ? 'set' : 'hiệp'} ${nxtSetNum}`
          : (isLast ? tr('dock.nextEx') : exTitle(it));
        startRest(restSec, label);
      }
    }
    return true;
  }

  function startRest(sec, label) {
    rest = { endAt: Date.now() + sec * 1000, total: sec, label, alerted: false };
    renderRest(); renderSidePanel(); scheduleRestNote();
  }
  function dockVisible() { const t = top(); const w = t && t.type === 'workout' && wById(t.id); return !!(w && w.status === 'active'); }
  function renderRest() {
    const root = $('#rest-root');
    if (dockVisible()) {
      root.innerHTML = '';
      const has = !!$('#dockRestRow');
      if (!!rest !== has) renderPage(); // add/remove the rest row inside the dock
      tick(); syncModalIsolation(); return;
    }
    if (!rest) { root.innerHTML = ''; syncModalIsolation(); return; }
    root.innerHTML = `<div class="rest" id="restBox"><div class="clock" id="restClock">0:00</div><div class="grow small"><div class="muted tiny">${esc(tr('dock.rest'))}</div><div class="ellipsis" style="font-weight:600">${esc(rest.label || '')}</div></div><button class="btn sm" data-act="restAdj" data-v="-15">−15</button><button class="btn sm" data-act="restAdj" data-v="15">+15</button><button class="btn sm pri" data-act="restStop">${esc(tr('dock.skip'))}</button><div class="bar" id="restBar"></div></div>`;
    tick(); syncModalIsolation();
  }
  function tick() {
    if (rest) {
      const left = (rest.endAt - Date.now()) / 1000;
      const fmt = mmss(left > 0 ? Math.ceil(left) : left);
      const pct = Math.max(0, Math.min(100, (left / rest.total) * 100)) + '%';
      const c = $('#restClock'), bar = $('#restBar'), box = $('#restBox');
      if (c) c.textContent = fmt;
      if (bar) bar.style.width = pct;
      if (box) box.classList.toggle('over', left <= 0);
      const dc = $('#dockClock'), db2 = $('#dockBar'), dr = $('#dockRestRow');
      if (dc) dc.textContent = fmt;
      if (db2) db2.style.width = pct;
      if (dr) dr.classList.toggle('over', left <= 0);
      const hc = $('#hudClock');
      if (hc) { hc.textContent = fmt; hc.classList.toggle('over', left <= 0); }
      const sc = $('#sideRestClock'), sb = $('#sideRestBar');
      if (sc) sc.textContent = fmt;
      if (sb) sb.style.width = pct;
      if (left <= 0 && !rest.alerted) { rest.alerted = true; alertRest(); }
      if (left < -180) { rest = null; renderRest(); renderSidePanel(); }
    }
    const t = top();
    if (t && t.type === 'workout') {
      const w = wById(t.id);
      if (w) {
        const elTxt = mmss((Date.now() - new Date(w.startedAt)) / 1000);
        const el = $('#elapsed');
        if (el) el.textContent = elTxt;
        if (!rest) {
          const hc = $('#hudClock');
          if (hc) { hc.textContent = elTxt; hc.classList.remove('over'); }
        }
      }
    }
  }
  setInterval(tick, 500);
  function alertRest() {
    if (db.settings.vibrate && navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]);
    if (db.settings.sound && audioCtx) {
      try {
        const t0 = audioCtx.currentTime;
        [0, 0.25, 0.5].forEach((d, i) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.frequency.value = i === 2 ? 1320 : 880; o.type = 'sine';
          g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
          o.connect(g).connect(audioCtx.destination); o.start(t0 + d); o.stop(t0 + d + 0.2);
        });
      } catch (e) { /* ignore */ }
    }
  }
  function unlockAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
  }

  // keep screen on while logging
  async function syncWakeLock() {
    const t = top();
    const act = activeWorkout();
    const want = !!(t && act && ui.stack.some(p => p.type === 'workout' && p.id === act.id) && document.visibilityState === 'visible');
    try {
      if (want && !wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncWakeLock(); tick(); if (db) healthSync(false); } });

  // ---------- toast / io ----------
  let toastT = null;
  function toast(msg, kind = '') {
    $('#toast-root').innerHTML = `<div class="toast ${kind}">${esc(msg)}</div>`;
    clearTimeout(toastT); toastT = setTimeout(() => { $('#toast-root').innerHTML = ''; }, kind === 'pr' ? 3800 : 2600);
  }
  function download(name, text, mime) {
    const P = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins;
    if (P && P.Filesystem && P.Share) {
      P.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' })
        .then(r => P.Share.share({ title: name, files: [r.uri], dialogTitle: 'Lưu / gửi ' + name }))
        .catch(e => { if (!/cancel/i.test(e.message || '')) alert('Không xuất được file: ' + e.message); });
      return;
    }
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast(tr('common.copied')); }
    catch (e) { const x = document.createElement('textarea'); x.value = text; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); toast(tr('common.copied')); }
  }
  const stamp = () => L.localDate().replace(/-/g, '');
  function markBackup() { db.settings.lastBackupAt = new Date().toISOString(); save(); }

  // ---------- actions ----------
  function findItem(itemId) {
    const t = top();
    const w = (t && t.type === 'workout' && wById(t.id)) || activeWorkout();
    return { w, it: w && w.items.find(i => i.id === itemId) };
  }
  function readRowInputs(itemId, i) { return [...document.querySelectorAll('.sets input[data-f]')].filter(inp => inp.dataset.item === itemId && +inp.dataset.set === i); }

  function resolveItemWorkKg(w, it) {
    for (const s of it.sets) {
      if (!s.warmup && L.num(s.kg) > 0) return L.num(s.kg);
    }
    if (ui.dock && ui.dock.key && ui.dock.key.startsWith(it.id + ':') && L.num(ui.dock.kg) > 0) return L.num(ui.dock.kg);
    const sug = L.suggestion(db, it, w ? w.id : null, db.settings.kgStep);
    if (sug && L.num(sug.kg) > 0) return L.num(sug.kg);
    const last = L.lastPerformance(db, it.exerciseId, w ? w.id : null);
    if (last) {
      const ws = last.item.sets.filter(L.isWork);
      if (ws.length) {
        const mx = Math.max(...ws.map(s => L.num(s.kg) || 0));
        if (mx > 0) return mx;
      }
    }
    return isDbItem(it) ? 14 : 60;
  }

  const ACT = {
    tab: b => { closeAllPages(); ui.tabScroll[ui.tab] = window.scrollY; const same = ui.tab === b.dataset.tab; ui.tab = b.dataset.tab; render(); window.scrollTo(0, same ? 0 : (ui.tabScroll[ui.tab] || 0)); },
    back: () => back(),
    open: b => {
      const page = b.dataset.page;
      if (page === 'picker') ui.pickQ = '';
      if (page === 'onboarding' && ProgramsPro) ui.onbState = ProgramsPro.defaultOnboardingState(db);
      if (page === 'csvImport') ui.csvPreview = null;
      if (page === 'health') { ui.hDate = null; if (b.dataset.range) ui.hRange = b.dataset.range; ui.hMetric = b.dataset.id || ui.hMetric; closeAllPages(); ui.tab = 'health'; window.scrollTo(0, 0); render(); return; }
      open({ type: page, id: b.dataset.id || '' });
    },
    install: async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); },
    closeSide: () => { ui.sideOpen = false; renderSidePanel(); },
    quickRest: b => { unlockAudio(); startRest(+b.dataset.sec || 90, ''); },
    setTheme: b => { db.settings.theme = b.dataset.v; applyTheme(b.dataset.v); save(); render(); },
    setLang: b => { applyLang(b.dataset.v); save(); render(); },
    sleep: b => { ui.sleep = ui.sleep === b.dataset.v ? null : b.dataset.v; render(); },

    // ---- Onboarding & 10 Universal Programs ----
    onbPick: b => {
      if (!ProgramsPro) return;
      const res = ProgramsPro.handleAction(ui.onbState, b.dataset, db, curLang());
      if (res && res.state) { ui.onbState = res.state; render(); }
    },
    onbSkip: () => {
      db.settings.onboardingDone = true;
      save();
      if (top() && top().type === 'onboarding') back(); else render();
    },
    onbApplyTop: b => ACT.applyTrack(b),
    progCat: b => {
      ui.progCat = b.dataset.cat || 'all';
      db._progCat = ui.progCat;
      render();
    },
    applyTrack: b => {
      if (!ProgramsPro) return;
      const trackId = b.dataset.track;
      const trk = ProgramsPro.getTrack(trackId);
      if (!trk) return;
      const onOnb = top() && top().type === 'onboarding';
      if (!onOnb && db.templates.length && !confirm(isEn()
        ? `Switch active routine templates to "${trk.nameEn}"? Your workout history, PRs & health data stay 100% intact.`
        : `Áp dụng giáo án "${trk.nameVi}"? Lịch sử tập, PR, cân nặng & dữ liệu đồng hồ được giữ nguyên 100%.`)) return;
      const res = ProgramsPro.applyTrack(db, trackId, { lang: curLang() });
      if (CatalogPro) for (const e of db.exercises) CatalogPro.enrichExercise(e);
      invalidateExMap();
      save();
      toast(isEn() ? `Activated: ${trk.nameEn}` : `Đã áp dụng: ${trk.nameVi}`);
      if (onOnb) { closeAllPages(); ui.tab = 'today'; render(); }
      else render();
    },

    // ---- TDEE Auto-Tune & Muscle Target Bands ----
    applyAutoTune: b => {
      const k = L.num(b.dataset.kcal);
      if (!k) return;
      db.nutrition = db.nutrition || { goal: 'maintain', days: {} };
      db.nutrition.customKcal = k;
      save(); render();
      toast(isEn() ? `Updated target to ${k} kcal/day` : `Đã cập nhật mục tiêu ${k} kcal/ngày`);
    },
    resetAutoTune: () => {
      if (db.nutrition) delete db.nutrition.customKcal;
      save(); render();
    },
    togglePriorityMuscle: b => {
      const m = b.dataset.muscle;
      if (!m) return;
      const base = (GymTools && GymTools.DEFAULT_PRIORITY_MUSCLES) || ['Ngực', 'Vai', 'Lưng'];
      const cur = Array.isArray(db.settings.priorityMuscles) ? db.settings.priorityMuscles.slice() : base.slice();
      const idx = cur.indexOf(m);
      if (idx >= 0) cur.splice(idx, 1);
      else cur.push(m);
      db.settings.priorityMuscles = cur;
      save(); render();
    },
    presetPriorityUpper: () => {
      db.settings.priorityMuscles = ['Ngực', 'Vai', 'Lưng'];
      db.settings.muscleTargets = Object.assign({}, db.settings.muscleTargets || {}, {
        'Ngực': { min: 12, max: 18 },
        'Vai': { min: 10, max: 16 },
        'Lưng': { min: 12, max: 18 },
      });
      save(); render();
      toast(isEn() ? 'Applied Chest+Shoulders & Back+Lats priority' : 'Đã bật ưu tiên Ngực+Vai & Lưng+Xô');
    },
    resetMuscleTargets: () => {
      delete db.settings.muscleTargets;
      delete db.settings.priorityMuscles;
      save(); render();
      toast(tr('common.saved'));
    },

    // ---- Workout Start, HUD, Supersets, Warmups, Plate Calc, Swap ----
    start: b => {
      const act = activeWorkout();
      if (act) { if (!confirm(tr('workout.confirmActive', { name: act.name }))) return; closeAllPages(); open({ type: 'workout', id: act.id }); return; }
      const tp = b.dataset.tpl ? db.templates.find(t => t.id === b.dataset.tpl) : null;
      const w = L.newWorkout(db, tp);
      if (ui.sleep) w.readiness = ui.sleep;
      if (b.dataset.light) {
        w.light = true;
        w.name += tr('today.lightSuffix');
        const rd2 = GymTools ? GymTools.computeReadinessV2(db, L.localDate()) : null;
        if (GymTools && rd2 && rd2.level !== 'good') {
          const adj = GymTools.adjustWorkoutForReadiness(db, w, rd2);
          if (adj.changed) w.items = adj.items;
        } else {
          for (const it of w.items) { if (it.sets.length > 1) it.sets.pop(); it.note = tr('today.lightNote'); }
        }
      }
      db.workouts.push(w); save();
      closeAllPages();
      ui.tab = 'today';
      open({ type: 'workout', id: w.id });
    },
    toggleHud: () => {
      ui.hudMode = !ui.hudMode;
      document.body.classList.toggle('hud-mode', ui.hudMode);
      render();
    },
    superset: b => {
      const w = wById(b.dataset.id); if (!w) return;
      const r = L.toggleSuperset(w.items, +b.dataset.i);
      ui.dock = null;
      save(); render();
      toast(r.linked ? tr('superset.linkedToast') : tr('superset.unlinkedToast'));
    },
    tsuperset: b => {
      const tp = db.templates.find(x => x.id === top().id); if (!tp) return;
      const r = L.toggleSuperset(tp.items, +b.dataset.i);
      save(); render();
      toast(r.linked ? tr('superset.linkedToast') : tr('superset.unlinkedToast'));
    },
    addWarmups: b => {
      if (!GymTools) return;
      const { w, it } = findItem(b.dataset.item); if (!it) return;
      const wKg = resolveItemWorkKg(w, it);
      const wReps = (it.target && it.target.repLow) || 8;
      const warms = GymTools.generateWarmups(wKg, wReps, { db, item: it, isDumbbell: isDbItem(it) });
      if (!warms.length) {
        toast(isEn() ? 'Weight too light for progressive warm-ups' : 'Mức tạ hiện tại chưa cần tách hiệp khởi động');
        return;
      }
      const warmRows = warms.map(ws => {
        const o = { done: false, warmup: true, kg: String(ws.kg), reps: String(ws.reps) };
        if (it.type === 'unilateral') o.repsB = String(ws.reps);
        return o;
      });
      it.sets = [...warmRows, ...it.sets];
      ui.dock = null;
      save(); render();
      toast(isEn() ? `Added ${warmRows.length} warm-up sets` : `Đã thêm ${warmRows.length} hiệp khởi động`);
    },
    plates: b => {
      let kg = ui.plate.kg || 60, bar = ui.plate.bar || 'olympic', itemId = null, workoutId = null;
      if (b.dataset.item) {
        const { w, it } = findItem(b.dataset.item);
        if (it) {
          kg = resolveItemWorkKg(w, it);
          bar = barTypeForItem(it);
          itemId = it.id;
          workoutId = w ? w.id : null;
        }
      } else if (b.dataset.ex) {
        const e = exMap()[b.dataset.ex];
        if (e) {
          const bst = L.bests(db, e.id);
          bar = e.barType || ((e.equipment === 'dumbbell' || e.loadMode === 'per_side_db') ? 'spinlock' : 'olympic');
          kg = bst.kg || (bar === 'spinlock' ? 14 : 60);
        }
      }
      ui.plate = { kg, bar, itemId, workoutId };
      open({ type: 'plates', id: itemId || '' });
    },
    toggleDockPlates: () => {
      ui.dockPlatesOpen = !ui.dockPlatesOpen;
      refreshDockPlateStrip();
    },
    dockPlateBar: b => {
      ui.dockPlateBar = b.dataset.bar || 'olympic';
      refreshDockPlateStrip();
    },
    toggleNote: b => {
      const id = b.dataset.item;
      if (!id) return;
      ui.openNotes[id] = !ui.openNotes[id];
      render();
      if (ui.openNotes[id]) {
        const inp = [...document.querySelectorAll('input[data-inote]')].find(el => el.dataset.inote === id);
        if (inp) inp.focus();
      }
    },
    applyDeload: b => {
      const { it } = findItem(b.dataset.item);
      const kg = L.num(b.dataset.kg);
      if (!it || kg === null) return;
      for (const s of it.sets) if (!s.done && !s.warmup) s.kg = String(kg);
      ui.dock = null;
      save(); render();
      toast(isEn() ? `Applied deload load (${kg} kg)` : `Đã áp dụng mức deload (${kg} kg)`);
    },
    plateBar: b => {
      ui.plate.bar = b.dataset.bar;
      if (b.dataset.bar === 'spinlock' && ui.plate.kg > 45) ui.plate.kg = 16;
      if (b.dataset.bar === 'olympic' && ui.plate.kg < 20) ui.plate.kg = 60;
      render();
    },
    plateStep: b => {
      ui.plate.kg = Math.max(0, L.round1((L.num(ui.plate.kg) || 0) + (+b.dataset.d)));
      render();
    },
    plateToggle: b => {
      const k = L.num(b.dataset.kg);
      if (!k) return;
      const curList = Array.isArray(db.settings.plates) && db.settings.plates.length
        ? [...db.settings.plates]
        : [25, 20, 15, 10, 5, 2.5, 1.25];
      const idx = curList.indexOf(k);
      if (idx >= 0 && curList.length > 1) curList.splice(idx, 1);
      else if (idx < 0) curList.push(k);
      db.settings.plates = curList.sort((a, c) => c - a);
      save(); render();
    },
    plateApply: b => {
      const kg = L.num(b.dataset.kg);
      if (kg === null || !ui.plate.itemId) { back(); return; }
      const w = ui.plate.workoutId ? wById(ui.plate.workoutId) : activeWorkout();
      const it = w && w.items.find(x => x.id === ui.plate.itemId);
      if (it) {
        for (const s of it.sets) if (!s.done && !s.warmup) s.kg = String(kg);
        ui.dock = null;
        save();
      }
      back();
    },
    swapItem: b => {
      const w = wById(b.dataset.id);
      const it = w && w.items.find(x => x.id === b.dataset.item);
      if (!it) return;
      ui.swapEq = 'all';
      open({ type: 'swap', mode: 'workout', workoutId: w.id, itemId: it.id, exId: it.exerciseId, exName: it.name });
    },
    tswap: b => {
      const tp = db.templates.find(x => x.id === top().id);
      const idx = +b.dataset.i;
      const it = tp && tp.items[idx];
      if (!it) return;
      ui.swapEq = 'all';
      open({ type: 'swap', mode: 'template', tplId: tp.id, tplIdx: idx, exId: it.exerciseId });
    },
    swapEq: b => { ui.swapEq = b.dataset.v || 'all'; render(); },
    applySwap: b => {
      const t = top();
      const cand = exMap()[b.dataset.cid];
      if (!t || !cand) return;
      if (t.mode === 'workout') {
        const w = wById(t.workoutId);
        const it = w && w.items.find(x => x.id === t.itemId);
        if (it) {
          it.exerciseId = cand.id;
          it.name = cand.name;
          it.type = cand.type;
          for (const s of it.sets) if (!s.done) { delete s.kg; delete s.reps; delete s.repsB; delete s.band; delete s.sec; }
          ui.dock = null;
          save();
        }
      } else if (t.mode === 'template') {
        const tp = db.templates.find(x => x.id === t.tplId);
        if (tp && tp.items[t.tplIdx]) {
          tp.items[t.tplIdx].exerciseId = cand.id;
          save();
        }
      }
      back();
      toast(isEn() ? `Swapped to ${exTitle(cand)}` : `Đã đổi sang ${cand.name}`);
    },

    // ---- 1080x1350 Share Card PNG ----
    doShareCard: async b => {
      if (!GymTools) return;
      const w = wById(b.dataset.id);
      if (!w) return;
      try {
        const cv = $('#shareCanvas');
        const res = await GymTools.exportShareCardPNG(w, db, curLang(), {
          canvas: cv || null,
          action: b.dataset.mode === 'download' ? 'download' : 'share',
        });
        if (res && res.ok) toast(res.method === 'download' ? (isEn() ? 'PNG saved' : 'Đã tải ảnh PNG') : (isEn() ? 'Shared!' : 'Đã xuất ảnh thành tích'));
      } catch (e) { toast((e && e.message) || 'Share error'); }
    },

    // ---- CSV Imports (Strong / Hevy / FitNotes & Garmin / Apple Health) ----
    csvUnit: b => { ui.csvUnit = b.dataset.v; render(); },
    pickWorkoutCsv: () => $('#csvWorkoutFile').click(),
    confirmWorkoutCsv: () => {
      if (!ui.csvPreview || !GymTools) return;
      const r = GymTools.importExternalWorkoutCSV(ui.csvPreview.rawText, db, { unit: ui.csvUnit === 'auto' ? undefined : ui.csvUnit });
      invalidateExMap();
      ui.csvPreview = null;
      save(); Store.flush();
      closeAllPages(); ui.tab = 'history'; render();
      toast(tr('csvImport.doneToast', { n: r.addedWorkouts }));
    },
    importHealthCsv: () => $('#csvHealthFile').click(),

    tick: b => {
      unlockAudio();
      const { w, it } = findItem(b.dataset.item); if (!it) return;
      const i = +b.dataset.set, s = it.sets[i];
      if (!s) return;
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const k = it.id + ':' + i;
      if (_lastRowTickKey === k && now - _lastRowTickAt < 450) return;
      if (s.done) {
        if (ui.untick !== k) { ui.untick = k; setTimeout(() => { if (ui.untick === k) ui.untick = null; }, 2500); toast(tr('workout.untickHint')); return; }
        ui.untick = null; s.done = false; delete s.pr; ui.dock = null; save(); render(); return;
      }
      _lastRowTickKey = k; _lastRowTickAt = now;
      for (const inp of readRowInputs(it.id, i)) { if (inp.value.trim() === '' && inp.dataset.ph) inp.value = inp.dataset.ph; s[inp.dataset.f] = inp.value.trim(); }
      if (commitSet(w, it, i)) { ui.dock = null; render(); }
    },
    // ---- dock (one-tap logging) ----
    dockStep: b => {
      const d = ui.dock; if (!d) return;
      const f = b.dataset.f, dir = +b.dataset.d;
      const cur = currentSet(wById(top().id)); if (!cur) return;
      if (f === 'kg') d.kg = stepKg(cur.it, d.kg, dir);
      else if (f === 'reps') d.reps = Math.max(0, (d.reps || 0) + dir);
      else if (f === 'sec') d.sec = Math.max(0, (d.sec || 0) + 5 * dir);
      else if (f === 'min') d.min = Math.max(0, L.round1((d.min || 0) + dir));
      if (db.settings.vibrate && navigator.vibrate) navigator.vibrate(8);
      updateDockValues();
    },
    dockRir: b => { const d = ui.dock; if (!d) return; const v = +b.dataset.v; d.rir = d.rir === v ? null : v; document.querySelectorAll('[data-act="dockRir"]').forEach(x => x.classList.toggle('on', +x.dataset.v === d.rir)); },
    dockTick: () => {
      unlockAudio();
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - _lastDockTickAt < 450) return;
      const w = wById(top().id), cur = currentSet(w), d = ui.dock;
      if (!cur || !d) return;
      const { it, i } = cur, s = it.sets[i];
      if (!s || s.done) return;
      const assisted = isAssistedItem(it);
      const kgNum = L.num(d.kg);
      if ((it.type === 'weight' || it.type === 'unilateral') && (assisted ? (kgNum === null) : !(kgNum > 0))) {
        toast(tr('workout.enterKgFirst')); const k = document.querySelector('[data-dock="kg"]'); if (k) { k.focus(); k.select(); } return;
      }
      _lastDockTickAt = now;
      const str = v => (v === null || v === undefined || v === '') ? '' : String(v);
      if (it.type === 'cardio') s.min = str(d.min);
      else if (it.type === 'timed') { s.sec = str(d.sec); s.kg = str(d.kg); }
      else if (it.type === 'band') { s.band = d.band || ''; s.reps = str(d.reps); }
      else { s.kg = assisted && kgNum !== null ? String(Math.abs(kgNum)) : str(d.kg); s.reps = str(d.reps); if (it.type === 'unilateral' && (L.num(s.repsB) === null || !s.repsB)) s.repsB = s.reps; }
      if (it.type !== 'cardio') s.rir = d.rir === null || d.rir === undefined ? '' : String(d.rir);
      if (!commitSet(w, it, i)) { _lastDockTickAt = 0; return; }
      ui.lastRir[it.id] = d.rir;
      if (db.settings.vibrate && navigator.vibrate) navigator.vibrate(18);
      ui.dock = null;
      render();
      const next = currentSet(w);
      if (next && next.it !== it && !ui.hudMode) requestAnimationFrame(() => { const el = document.getElementById('it-' + next.it.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    },
    warm: b => { const { w, it } = findItem(b.dataset.item); if (!it) return; const s = it.sets[+b.dataset.set]; s.warmup = !s.warmup; if (s.done) { const prs = L.detectPR(db, w, it, s); if (prs.length) s.pr = prs.map(p => p.kind); else delete s.pr; } ui.dock = null; save(); render(); },
    addSet: b => { const { it } = findItem(b.dataset.item); if (!it) return; it.sets.push({ done: false }); ui.dock = null; save(); render(); },
    autofillWatchCardio: b => {
      const w = wById(b.dataset.id);
      const idx = +b.dataset.i;
      const sid = b.dataset.sid;
      if (!w || Number.isNaN(idx) || !sid) return;
      const res = L.autofillCardioItemFromSession(db, w, idx, sid);
      if (!res) return;
      ui.dock = null;
      save(); render();
      const parts = [res.min != null && `${res.min}′`, res.km != null && `${res.km} km`, res.rpe != null && `RPE ${res.rpe}`].filter(Boolean);
      toast(tr('workout.autofillWatchDone', { summary: parts.join(' · ') || '—' }));
    },
    importWatchCardio: b => {
      const sid = b.dataset.sid;
      if (!sid) return;
      const ses = ((db.health && db.health.sessions) || []).find(x => x.id === sid);
      if (!ses) return;
      const existed = !!L.linkedWorkoutForSession(db, ses);
      const w = L.createCardioWorkoutFromWatch(db, sid);
      if (!w) return;
      if (existed) {
        toast(tr('health.cardioAlreadyLogged'));
        open({ type: 'view', id: w.id });
        return;
      }
      save(); Store.flush();
      render();
      toast(tr('health.cardioLoggedToast', { name: w.name }));
    },
    rmSet: b => {
      const { it } = findItem(b.dataset.item); if (!it || !it.sets.length) return;
      const s = it.sets[it.sets.length - 1];
      if (s.done && !confirm(tr('workout.confirmRmSet'))) return;
      it.sets.pop(); ui.dock = null; save(); render();
    },
    moveItem: b => { const w = wById(b.dataset.id); const i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= w.items.length) return; [w.items[i], w.items[j]] = [w.items[j], w.items[i]]; ui.dock = null; save(); render(); },
    rmItem: b => { const w = wById(b.dataset.id); const it = w.items[+b.dataset.i]; if (it.sets.some(L.isDone) && !confirm(tr('workout.confirmRmItem', { name: it.name }))) return; w.items.splice(+b.dataset.i, 1); L.normalizeSupersetGroups(w.items); ui.dock = null; save(); render(); },
    discard: b => { if (!confirm(tr('workout.confirmDiscard'))) return; db.workouts = db.workouts.filter(w => w.id !== b.dataset.id); rest = null; ui.hudMode = false; document.body.classList.remove('hud-mode'); save(); back(); },
    pick: b => { ui.pickQ = ''; ui.pickEq = 'all'; open({ type: 'picker', mode: b.dataset.mode, id: b.dataset.id }); },
    libEq: b => { ui.libEq = b.dataset.v || 'all'; render(); },
    pickEq: b => { ui.pickEq = b.dataset.v || 'all'; render(); },
    pickEx: b => addPicked(exMap()[b.dataset.id]),
    pickNew: () => {
      const name = ui.pickQ.trim(); if (!name) return;
      const e = { id: L.uid('x'), name, type: 'weight', muscles: [], focus: '', custom: true, image: null, guide: {} };
      db.exercises.push(e); invalidateExMap(); addPicked(e);
    },
    rpe: b => { const w = wById(b.dataset.id); w.rpe = L.num(w.rpe) === +b.dataset.v ? null : +b.dataset.v; save(); render(); },
    finish: b => {
      const w = wById(b.dataset.id);
      const pending = w.items.reduce((n, it) => n + it.sets.filter(s => !s.done && L.setFilled(s, it.type)).length, 0);
      const keepPending = pending ? confirm(tr('finish.pendingConfirm', { n: pending })) : false;
      const done = s => s.done || (keepPending && L.setFilled(s, w.items.find(it => it.sets.includes(s)).type));
      const anyDone = w.items.some(it => it.sets.some(done));
      if (!anyDone && !confirm(tr('finish.noSetsConfirm'))) return;
      const nowIso = new Date().toISOString();
      for (const it of w.items) { for (const s of it.sets) if (!s.done && done(s)) { s.done = true; s.at = s.at || nowIso; } it.sets = it.sets.filter(L.isDone); }
      w.items = w.items.filter(it => it.sets.length);
      w.status = 'done'; w.endedAt = new Date().toISOString();
      for (const f of ['durationMin', 'sleepH', 'avgHr', 'kcal']) w[f] = L.num(w[f]);
      const bk = L.num(($('#finBody') || {}).value);
      if (bk) { db.body = db.body.filter(x => x.date !== w.date); db.body.push({ date: w.date, kg: bk }); }
      L.fillFromHealth(db, w);
      rest = null; ui.hudMode = false; document.body.classList.remove('hud-mode');
      save(); Store.flush();
      toast(tr('finish.savedToast'));
      ui.stack.pop(); ui.stack[ui.stack.length - 1] = { type: 'view', id: w.id }; history.back();
    },
    editW: b => open({ type: 'workout', id: b.dataset.id }),
    repeat: b => {
      if (activeWorkout()) { toast(tr('history.activeExists')); return; }
      const src = wById(b.dataset.id);
      const w = L.newWorkout(db, null);
      w.name = src.name; w.templateId = src.templateId;
      w.items = src.items.map(it => {
        const ni = { ...L.newItem(db, exMap()[it.exerciseId] || { id: it.exerciseId, name: it.name, type: it.type }, it.target), name: it.name, type: it.type };
        if (it.supersetGroup) ni.supersetGroup = it.supersetGroup;
        return ni;
      });
      w.items.forEach((it, k) => { it.sets = Array.from({ length: Math.max(1, src.items[k].sets.filter(s => !s.warmup).length) }, () => ({ done: false })); });
      db.workouts.push(w); save(); replaceTop({ type: 'workout', id: w.id });
    },
    copyW: b => { const w = wById(b.dataset.id); copy(`${w.date} · ${w.name}\n` + w.items.map(it => `- ${it.name}: ${it.sets.filter(L.isDone).map(s => (s.warmup ? '(k) ' : '') + L.describeSet(s, it.type)).join(' | ')}`).join('\n') + (w.notes ? `\nGhi chú: ${w.notes}` : '')); },
    delW: b => { const w = wById(b.dataset.id); if (!confirm(tr('history.confirmDel', { name: w.name, date: fmtDate(w.date) }))) return; db.workouts = db.workouts.filter(x => x.id !== w.id); save(); back(); toast(tr('common.deleted')); },
    progex: b => { ui.progEx = b.dataset.id; render(); },
    addBody: () => { const v = L.num($('#bodyKg').value); if (!v || v < 20 || v > 300) { toast(tr('progress.weightInvalid')); return; } const d = L.localDate(); db.body = db.body.filter(x => x.date !== d); db.body.push({ date: d, kg: v }); save(); render(); toast(tr('progress.weightSaved')); },
    libseg: b => { ui.libSeg = b.dataset.v; render(); },
    muscle: b => {
      const t = top(); const e = t.id ? exMap()[t.id] : null;
      const sel = t.draftMuscles || (e ? [...(e.muscles || [])] : []);
      const m = b.dataset.v, i = sel.indexOf(m);
      if (i >= 0) sel.splice(i, 1); else sel.push(m);
      t.draftName = $('#exName').value; t.draftType = $('#exType').value; t.draftFocus = $('#exFocus').value;
      t.draftMuscles = sel; render();
      $('#exName').value = t.draftName; $('#exType').value = t.draftType; $('#exFocus').value = t.draftFocus;
    },
    saveEx: () => {
      const t = top();
      const name = $('#exName').value.trim(); if (!name) { toast(tr('exEdit.enterName')); return; }
      const data = { name, type: $('#exType').value, focus: $('#exFocus').value.trim() };
      let e = t.id ? exMap()[t.id] : null;
      if (t.draftMuscles) data.muscles = t.draftMuscles;
      if (e) Object.assign(e, data);
      else { e = Object.assign({ id: L.uid('x'), custom: true, image: null, guide: {}, muscles: [] }, data); db.exercises.push(e); invalidateExMap(); }
      save(); back(); toast(tr('common.saved'));
    },
    delEx: b => {
      const used = L.finished(db).some(w => w.items.some(it => it.exerciseId === b.dataset.id));
      if (!confirm(tr(used ? 'exEdit.confirmDelUsed' : 'exEdit.confirmDel'))) return;
      db.exercises = db.exercises.filter(e => e.id !== b.dataset.id);
      invalidateExMap();
      for (const t of db.templates) t.items = t.items.filter(i => i.exerciseId !== b.dataset.id);
      save(); ui.stack.splice(-2); history.go(-2);
    },
    newTpl: () => { const t = { id: L.uid('t'), name: tr('library.newTplDefault'), short: '', days: [], items: [] }; db.templates.push(t); save(); open({ type: 'template', id: t.id }); },
    tday: b => { const tp = db.templates.find(x => x.id === top().id); const d = +b.dataset.v; tp.days = (tp.days || []).includes(d) ? tp.days.filter(x => x !== d) : [...(tp.days || []), d]; save(); render(); },
    tmove: b => { const tp = db.templates.find(x => x.id === top().id); const i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= tp.items.length) return; [tp.items[i], tp.items[j]] = [tp.items[j], tp.items[i]]; save(); render(); },
    trm: b => { const tp = db.templates.find(x => x.id === top().id); tp.items.splice(+b.dataset.i, 1); L.normalizeSupersetGroups(tp.items); save(); render(); },
    delTpl: b => { if (!confirm(tr('tpl.confirmDel'))) return; db.templates = db.templates.filter(t => t.id !== b.dataset.id); db.deletedTemplates = [...(db.deletedTemplates || []), b.dataset.id]; save(); back(); },
    backup: () => { download(`GymLog_backup_${stamp()}.json`, L.backupJSON(db), 'application/json'); markBackup(); toast(isEn() ? 'Backup downloaded' : 'Đã tải file backup'); render(); },
    csv: () => { download(`GymLog_sets_${stamp()}.csv`, L.toCSV(db), 'text/csv;charset=utf-8'); toast(isEn() ? 'CSV downloaded' : 'Đã tải CSV'); },
    shareBackup: async () => {
      const f = new File([L.backupJSON(db)], `GymLog_backup_${stamp()}.json`, { type: 'application/json' });
      if (!navigator.canShare || !navigator.canShare({ files: [f] })) { ACT.backup(); return; }
      try { await navigator.share({ files: [f], title: 'Gym Log backup' }); markBackup(); render(); } catch (e) { /* cancelled */ }
    },
    copySummary: () => copy(L.summaryText(db, 28)),
    import: () => $('#importFile').click(),
    restoreSnap: async () => {
      const { db: snap, meta } = await Store.loadSnapshot();
      if (!snap) { toast(tr('settings.noSnap')); return; }
      if (!confirm(`Khôi phục dữ liệu về bản tự lưu ngày ${meta && meta.date}? (${(snap.workouts || []).filter(w => w.status === 'done').length} buổi). Thay đổi sau thời điểm đó sẽ mất.`)) return;
      db = L.mergeSeed(L.normalizeDB(snap), SEED);
      if (CatalogPro) for (const e of db.exercises) CatalogPro.enrichExercise(e);
      invalidateExMap(); closeAllPages(); save(); render(); toast(tr('settings.restoredToast'));
    },
    restAdj: b => { if (rest) { rest.endAt += +b.dataset.v * 1000; rest.total = Math.max(rest.total, (rest.endAt - Date.now()) / 1000); rest.alerted = false; tick(); scheduleRestNote(); } },
    restStop: () => { rest = null; renderRest(); renderSidePanel(); scheduleRestNote(); },
    aiSave: async () => {
      const provider = $('#aiProv').value;
      db.settings.ai = { provider, baseUrl: $('#aiUrl').value.trim(), model: $('#aiModel').value.trim() };
      aiKey = $('#aiKey').value.trim();
      await Store.put('aiKey', aiKey); save(); toast(tr('common.saved')); render();
    },
    openItem: b => { ui.openItems[b.dataset.item] = true; render(); },
    hMetric: b => { if (top() && top().type === 'health') replaceTop({ type: 'health', id: b.dataset.v }); else { ui.hMetric = b.dataset.v; render(); } },
    hRange: b => { ui.hRange = b.dataset.v; render(); },
    hDay: b => { if (!b.dataset.d || b.dataset.d > L.localDate()) return; ui.hRange = 'day'; ui.hDate = b.dataset.d; render(); window.scrollTo(0, 0); },
    hNav: b => {
      const r = ui.hRange || 'day', a = ui.hDate || L.localDate(), d = +b.dataset.d;
      let n = r === 'day' ? L.addDays(a, d) : r === 'week' ? L.addDays(a, 7 * d) : (() => { const x = L.parseDate(a); return L.localDate(new Date(x.getFullYear(), x.getMonth() + d, 1)); })();
      if (n > L.localDate()) n = L.localDate();
      ui.hDate = n; render();
    },
    addFood: () => {
      const kcal = L.num($('#nKcal').value), p = L.num($('#nP').value);
      if (kcal === null && p === null) { toast(tr('nut.needInput')); return; }
      const d = L.localDate();
      db.nutrition = db.nutrition || { goal: 'maintain', days: {} };
      const day = db.nutrition.days[d] || (db.nutrition.days[d] = { entries: [] });
      day.entries.push({ t: new Date().toISOString(), kcal: kcal || 0, p: p || 0, label: $('#nLabel').value.trim() });
      save(); render();
    },
    addFav: b => { const f = (ui.favs || [])[+b.dataset.i]; if (!f) return; const d = L.localDate(); db.nutrition = db.nutrition || { goal: 'maintain', days: {} }; const day = db.nutrition.days[d] || (db.nutrition.days[d] = { entries: [] }); day.entries.push({ t: new Date().toISOString(), kcal: f.kcal, p: f.p, label: f.label }); save(); render(); toast(tr('nut.addedFav', { label: f.label })); },
    rmFood: b => { const d = db.nutrition.days[L.localDate()]; if (!d) return; d.entries.splice(+b.dataset.i, 1); save(); render(); },
    goal: b => { db.nutrition.goal = b.dataset.v; delete db.nutrition.customKcal; save(); render(); },
    csvDaily: () => { download(`GymLog_daily_${stamp()}.csv`, L.toDailyCSV(db), 'text/csv;charset=utf-8'); toast(isEn() ? 'Daily CSV downloaded' : 'Đã tải CSV theo ngày'); },
    hcConnect: async () => {
      try {
        const av = await HealthSync.available();
        if (!av.available) { alert('Health Connect không khả dụng: ' + (av.reason || '')); return; }
        const st = await HealthSync.connect();
        const isIos = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios';
        db.settings.hcConnected = isIos ? true : ((st.readAuthorized || []).length > 0);
        save();
        if (!db.settings.hcConnected) { toast('Chưa cấp quyền nào'); render(); return; }
        await healthSync(true);
      } catch (e) { alert('Không kết nối được: ' + e.message); }
    },
    hcSync: () => healthSync(true),
    miLogin: async () => {
      const http = window.MiSync && MiSync.capacitorHttp();
      if (!http) { toast(tr('settings.androidOnly')); return; }
      const deviceId = MiCloud.newDeviceId();
      try {
        const ch = await MiCloud.requestQr(http, deviceId);
        ui.miQr = { img: ch.qr, state: 'wait' };
        if (top() && top().type === 'miLogin') render(); else open({ type: 'miLogin' });
        let login = null;
        for (let i = 0; i < 4 && !login && ui.miQr; i++) {
          try { login = await MiCloud.pollQr(http, ch, deviceId); } catch (e) { if (!/timeout|timed out|SocketTimeout/i.test(e.message)) throw e; }
        }
        if (!login) { if (ui.miQr) { ui.miQr.state = 'expired'; render(); } return; }
        const s = await MiCloud.exchangeSts(http, login, deviceId, null);
        ui.miQr = null; if (top() && top().type === 'miLogin') back();
        await setMiSession(s);
      } catch (e) { if (ui.miQr) { ui.miQr.state = 'error'; ui.miQr.err = e.message; render(); } else toast('Đăng nhập Xiaomi lỗi: ' + e.message); }
    },
    miImport: () => $('#miFile').click(),
    miSyncNow: () => miSync(true),
    miLogout: async () => {
      if (!confirm('Đăng xuất tài khoản Xiaomi khỏi Gym Log? Dữ liệu đã đồng bộ vẫn giữ.')) return;
      miSession = null; await Store.put('miSession', null); render(); toast('Đã đăng xuất Xiaomi');
    },
    openMiFit: async () => {
      const AL = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AppLauncher;
      if (!AL) { toast(tr('settings.androidOnly')); return; }
      try { ui.syncOnResume = true; await AL.openUrl({ url: 'com.xiaomi.wearable' }); }
      catch (e) { ui.syncOnResume = false; toast('Không mở được Mi Fitness: ' + e.message); }
    },
    hcSettings: () => HealthSync.openSettings().catch(e => toast(e.message)),
    aiReview: () => runCoach(() => Coach.review(db, db.settings.ai, aiKey), null),
    aiAsk: () => { const q = $('#aiQ').value.trim(); if (!q) { toast(tr('coach.enterQ')); return; } runCoach(() => Coach.ask(db, db.settings.ai, aiKey, q), q); },
    aiApply: () => {
      const r = ui.coachResult; if (!r || !r.proposal) return;
      let n = 0;
      document.querySelectorAll('input[data-change]').forEach(cb => { const ch = r.proposal.changes[+cb.dataset.change]; if (cb.checked && !ch.applied) { Coach.applyChange(db, ch); ch.applied = true; n++; } });
      save(); render(); toast(n ? tr('coach.appliedToast', { n }) : tr('coach.noneSelected'));
    },
  };

  function addPicked(e) {
    const t = top(); if (!e) return;
    if (t.mode === 'workout') {
      const w = wById(t.id);
      const tgt = (db.templates.find(x => x.id === w.templateId) || { items: [] }).items.find(i => i.exerciseId === e.id);
      const it = L.newItem(db, e, tgt);
      w.items.push(it);
      ui.dock = null;
      save(); back();
      setTimeout(() => { const el = document.getElementById('it-' + it.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
    } else {
      const tp = db.templates.find(x => x.id === t.id);
      tp.items.push({ exerciseId: e.id, sets: e.type === 'cardio' ? 1 : 3, repLow: e.type === 'cardio' ? null : 8, repHigh: e.type === 'cardio' ? null : 12, rest: 90 });
      save(); back();
    }
  }

  // Pull the last 30 days from Health Connect. Automatic runs are throttled.
  async function healthSync(manual) {
    if (!window.HealthSync || !HealthSync.isNative() || ui.hcBusy) return;
    if (!db.settings.hcConnected) { if (miOn()) await miSync(manual); return; }
    if (!manual && db.health && db.health.lastSync && (db.health.v || 1) >= 3) {
      const tdS = (db.health.days[L.localDate()] || {}).sleep, hr = new Date().getHours(), missing = !tdS || !(tdS.seg || []).some(x => x[2] !== 'u');
      const wait = missing && hr >= 4 && hr < 15 ? 3 * 60e3 : 15 * 60e3;
      if (Date.now() - new Date(db.health.lastSync) < wait) return;
    }
    ui.hcBusy = true; if (manual) render();
    try {
      const firstSync = !(db.health && db.health.lastSync) || (db.health.v || 1) < 3;
      const { raw, errors } = await HealthSync.fetchAll(firstSync ? 90 : 30);
      const r = L.ingestHealth(db, raw);
      const ends = (raw.sleep || []).map(x => x.endDate).sort();
      db.health.lastResult = { at: new Date().toISOString(), sleepRecords: (raw.sleep || []).length, latestSleepEnd: ends[ends.length - 1] || null, workouts: (raw.workouts || []).length, restHr: (raw.restHr || []).length, hrHours: (raw.hrHourly || []).length, steps: (raw.steps || []).length };
      db.health.v = 3;
      ui.hcErrors = Object.keys(errors).length ? errors : null;
      save();
      if (manual && !miOn()) toast(`Đồng bộ xong: ${r.nights} đêm ngủ, ${r.sessions} buổi từ đồng hồ${r.matched ? `, khớp ${r.matched} buổi tập` : ''}`);
    } catch (e) { ui.hcErrors = { sync: e.message }; if (manual) toast('Lỗi đồng bộ: ' + e.message); }
    ui.hcBusy = false;
    if (miOn()) await miSync(manual);
    safeRender();
  }
  function safeRender() {
    if (top() && !['settings', 'health'].includes(top().type)) return;
    const a = document.activeElement;
    if (a && a.matches && a.matches('input,textarea,select')) { ui.renderAfterBlur = true; return; }
    render();
  }
  document.addEventListener('focusout', () => { if (ui.renderAfterBlur) { ui.renderAfterBlur = false; setTimeout(() => { const a = document.activeElement; if (!(a && a.matches && a.matches('input,textarea,select'))) render(); }, 50); } });

  // Mi Fitness cloud: full data straight from the Xiaomi account
  async function miSync(manual) {
    if (!miOn() || ui.miBusy) return;
    const H = db.health;
    if (!manual && H.miSync) {
      const td = H.days[L.localDate()] || {}, hr = new Date().getHours();
      const missing = !td.sleep || !td.sleep.seg || !td.sleep.seg.some(x => x[2] !== 'u');
      if (Date.now() - new Date(H.miSync) < (missing && hr >= 4 && hr < 15 ? 3 : 15) * 60e3) return;
    }
    ui.miBusy = true; if (manual) render();
    try {
      const first = !H.miOkAt;
      const gap = H.miOkAt ? Math.ceil((Date.now() - new Date(H.miOkAt)) / 864e5) : 120;
      const client = new MiCloud.Client(MiSync.capacitorHttp(), miSession, async s => { miSession = s; await Store.put('miSession', s); });
      const { data, watermark, errors } = await MiSync.fetchWindow(client, { days: first ? 120 : Math.min(120, Math.max(3, gap + 2)), hrDays: first ? 10 : Math.min(10, Math.max(2, gap + 1)), watermark: H.miWm || 0 });
      const r = L.ingestMiCloud(db, data);
      H.miWm = watermark; ui.miErrors = Object.keys(errors).length ? errors : null;
      if (!errors.sleep && !errors.heart_rate && !errors.steps) { H.miOkAt = new Date().toISOString(); H.miDead = false; }
      if (Object.values(errors).some(m => /đăng nhập lại/i.test(m))) H.miDead = true;
      H.miLast = { at: new Date().toISOString(), nights: r.nights, sessions: r.sessions, hr: r.hrPoints };
      save();
      if (manual) toast(`Xiaomi: ${r.nights} đêm ngủ, ${r.sessions} buổi tập đồng hồ, ${r.hrPoints} mẫu nhịp tim${r.matched ? `, khớp ${r.matched} buổi` : ''}`);
    } catch (e) {
      ui.miErrors = { sync: e.message };
      if (e.relogin || /đăng nhập lại/i.test(e.message)) db.health.miDead = true;
      if (manual || /401|passToken|Gia hạn/i.test(e.message)) toast('Xiaomi: ' + e.message);
    }
    ui.miBusy = false;
    safeRender();
  }
  async function setMiSession(s) {
    const need = ['userId', 'cUserId', 'serviceToken', 'ssecurity', 'passToken', 'deviceId'];
    const miss = need.filter(k => !s || !s[k]);
    if (miss.length) throw new Error('Phiên thiếu: ' + miss.join(', '));
    s.region = s.region || 'sg';
    miSession = s; await Store.put('miSession', s);
    db.health.miSync = null; db.health.miOkAt = null; db.health.miWm = 0; db.health.miDead = false; save();
    await miSync(true);
  }
  async function runCoach(fn, q) {
    ui.coachBusy = true; ui.coachResult = null; render();
    try {
      const r = await fn();
      ui.coachResult = r;
      db.coachLog = [...(db.coachLog || []), { at: new Date().toISOString(), q, text: r.text }].slice(-10);
      save();
    } catch (e) {
      ui.coachResult = { error: (e && e.message) || String(e) };
      if (/Failed to fetch|NetworkError/i.test(ui.coachResult.error)) ui.coachResult.error += ' — kiểm tra mạng, Base URL, hoặc endpoint có cho phép gọi từ trình duyệt (CORS) không.';
    }
    ui.coachBusy = false; render();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const fn = ACT[b.dataset.act];
    if (fn) { e.preventDefault(); fn(b, e); }
  });
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.item !== undefined && d.f) {
      const { it } = findItem(d.item); if (!it) return;
      const s = it.sets[+d.set]; s[d.f] = t.value.trim(); save();
      // Bidirectional sync: typing in active tr.cur .sets input updates ui.dock & live plate strip
      if (ui.dock && ui.dock.key === (d.item + ':' + d.set)) {
        ui.dock[d.f] = d.f === 'band' ? t.value.trim() : L.num(t.value);
        updateDockValues();
      }
    } else if (d.inote) { const { it } = findItem(d.inote); if (it) { it.note = t.value; save(); } }
    else if (d.wf) { const w = wById(top().id); if (w) { if (d.wf === 'date') { if (t.value) w.date = t.value; } else w[d.wf] = t.value; save(); } }
    else if (d.tf) { const tp = db.templates.find(x => x.id === top().id); if (tp) { tp[d.tf] = t.value; save(); } }
    else if (d.ti !== undefined) { const tp = db.templates.find(x => x.id === top().id); if (tp) { tp.items[+d.ti][d.tif] = L.num(t.value); save(); } }
    else if (d.dock) {
      if (ui.dock) {
        ui.dock[d.dock] = d.dock === 'band' ? t.value : L.num(t.value);
        updateDockValues();
      }
    }
    else if (d.dumbbells !== undefined) { db.settings.dumbbells = t.value.split(/[;,\s]+/).map(x => L.num(x.replace(',', '.'))).filter(v => v > 0).sort((a, b) => a - b); save(); }
    else if (d.prof) { db.profile[d.prof] = d.prof === 'sex' ? t.value : L.num(t.value); save(); }
    else if (d.nut) { db.nutrition[d.nut] = L.num(t.value); save(); }
    else if (d.mtarget) {
      db.settings.muscleTargets = db.settings.muscleTargets || {};
      const def = (GymTools && GymTools.DEFAULT_MUSCLE_TARGETS[d.mtarget]) || { min: 8, max: 14 };
      const cur = db.settings.muscleTargets[d.mtarget] || { min: def.min, max: def.max };
      const obj = Array.isArray(cur) ? { min: cur[0], max: cur[1] } : Object.assign({}, cur);
      const val = L.num(t.value);
      if (val !== null && val >= 0) { obj[d.bound] = val; db.settings.muscleTargets[d.mtarget] = obj; save(); }
    }
    else if (t.id === 'plateTargetKg') {
      const v = L.num(t.value);
      if (v !== null && v >= 0) ui.plate.kg = v;
    }
    else if (t.id === 'libQ') { ui.libQ = t.value; $('#libList').innerHTML = libraryList(); }
    else if (t.id === 'pickQ') { ui.pickQ = t.value; $('#pickList').innerHTML = pickList(); }
  });
  document.addEventListener('change', e => {
    const t = e.target, d = t.dataset, k = t.dataset.setting;
    if (k) { db.settings[k] = t.type === 'checkbox' ? t.checked : Number(t.value); save(); }
    if (d && (d.prof || d.nut)) render();
    if (t.id === 'plateTargetKg') render();
    if (t.id === 'aiProv') { const p = Coach.PRESETS[t.value]; $('#aiUrl').value = p.baseUrl; $('#aiModel').value = p.model; }
  });
  // Cursor-safe select-all on focus (prevents mouseup caret collapse: |80 -> 580)
  let _justFocusedInp = null;
  function syncKeyboardClasses() {
    const vv = window.visualViewport;
    const kbOpen = !!(vv && vv.height < window.innerHeight * 0.72);
    const ae = document.activeElement;
    if (!kbOpen || !ae || !ae.matches) {
      document.body.classList.remove('kb-in-table', 'kb-in-dock');
      return;
    }
    const inTable = ae.matches('.sets input, .ex-note input');
    const inDock = ae.matches('.dval input');
    document.body.classList.toggle('kb-in-table', inTable);
    document.body.classList.toggle('kb-in-dock', inDock);
  }
  if (typeof window !== 'undefined' && window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKeyboardClasses);
  }
  document.addEventListener('focusin', e => {
    syncKeyboardClasses();
    if (!e.target || !e.target.matches || !e.target.matches('.sets input, .dval input, #plateTargetKg')) return;
    const el = e.target;
    _justFocusedInp = el;
    const selectAll = () => {
      try {
        if (document.activeElement === el && typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(0, el.value.length);
        } else if (document.activeElement === el) {
          el.select();
        }
      } catch (_) { /* ignore */ }
    };
    selectAll();
    requestAnimationFrame(selectAll);
  });
  document.addEventListener('mouseup', e => {
    if (_justFocusedInp && e.target === _justFocusedInp) {
      e.preventDefault();
      _justFocusedInp = null;
    }
  });
  document.addEventListener('focusout', e => {
    if (e.target === _justFocusedInp) _justFocusedInp = null;
    setTimeout(syncKeyboardClasses, 60);
  });
  // Modal Tab focus trap, Escape handling, and Enter jumps in set rows
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      const igDlg = document.getElementById('ig-sheet-backdrop');
      const modalDlg = igDlg || document.querySelector('#page-root > .page.page-modal');
      if (modalDlg) {
        const focusables = [...modalDlg.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')]
          .filter(el => el.offsetParent !== null && !el.closest('[inert]'));
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === modalDlg)) {
            e.preventDefault(); last.focus(); return;
          }
          if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault(); first.focus(); return;
          }
        }
      }
    }
    if (e.key === 'Escape') {
      if (document.getElementById('ig-sheet-backdrop') && InstallGuide) { e.preventDefault(); InstallGuide.closeSheet(); return; }
      const t = top();
      if (t && MODAL_PAGE_TYPES.has(t.type)) {
        e.preventDefault();
        if (t.type === 'onboarding' && !(db && db.settings && db.settings.onboardingDone)) ACT.onbSkip();
        else back();
        return;
      }
    }
    if (e.key === 'Enter' && e.target.matches('.dval input, #plateTargetKg')) { e.preventDefault(); e.target.blur(); return; }
    if (e.key !== 'Enter' || !e.target.matches('.sets input')) return;
    e.preventDefault();
    const all = [...document.querySelectorAll('.sets input')];
    const n = all[all.indexOf(e.target) + 1];
    if (n) n.focus(); else e.target.blur();
  });

  $('#miFile').addEventListener('change', async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    try { await setMiSession(JSON.parse(await f.text())); render(); } catch (e) { alert('Không nhập được phiên Xiaomi: ' + e.message); }
  });
  $('#importFile').addEventListener('change', async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    try {
      const r = L.parseBackup(JSON.parse(await f.text()), SEED);
      if (r.kind === 'full') {
        const n = r.db.workouts.filter(w => w.status === 'done').length;
        if (!confirm(`File có ${n} buổi. THAY THẾ toàn bộ dữ liệu hiện tại (${L.finished(db).length} buổi)?`)) return;
        db = L.mergeSeed(r.db, SEED);
        if (CatalogPro) for (const e of db.exercises) CatalogPro.enrichExercise(e);
        invalidateExMap();
        applyTheme(db.settings.theme || 'dark');
        applyLang(db.settings.lang || 'vi');
        closeAllPages();
      } else {
        const added = L.mergeWorkouts(db, r.workouts);
        alert(`Đã nhập ${added} buổi từ file v4 cũ${r.drafts ? ` (gồm ${r.drafts} nháp chưa xác nhận, có ghi "nháp v4")` : ''}.${r.warnings.length ? '\n\nCảnh báo:\n' + r.warnings.join('\n') : ''}${added < r.workouts.length ? `\n${r.workouts.length - added} buổi đã có sẵn nên bỏ qua.` : ''}`);
      }
      save(); Store.flush(); render(); toast(tr('common.saved'));
    } catch (e) { alert('Không nhập được: ' + e.message); }
  });
  $('#csvWorkoutFile').addEventListener('change', async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f || !GymTools) return;
    try {
      const rawText = await f.text();
      // Dry-run against a lightweight copy to show preview before mutating db
      const previewDb = { exercises: L.clone(db.exercises), workouts: [], body: [], health: { days: {}, sessions: [] } };
      const res = GymTools.importExternalWorkoutCSV(rawText, previewDb, { unit: ui.csvUnit === 'auto' ? undefined : ui.csvUnit });
      if (!res.workouts.length) { toast(tr('csvImport.emptyErr')); return; }
      ui.csvPreview = {
        rawText,
        format: res.format,
        workouts: res.workouts,
        setsCount: res.setsCount,
        newExCount: res.createdExercises.length,
        warnings: res.warnings,
      };
      if (!top() || top().type !== 'csvImport') open({ type: 'csvImport' });
      else render();
    } catch (e) { alert((e && e.message) || String(e)); }
  });
  $('#csvHealthFile').addEventListener('change', async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f || !GymTools) return;
    try {
      const rawText = await f.text();
      const r = GymTools.importExternalHealthCSV(rawText, db);
      save(); Store.flush(); render();
      toast(isEn()
        ? `Imported ${r.daysUpdated} health days (${r.format})`
        : `Đã nhập ${r.daysUpdated} ngày sức khoẻ (${r.format}): ${r.sleepDays} đêm ngủ · ${r.weightDays} cân nặng · ${r.stepDays} bước`);
    } catch (e) { alert((e && e.message) || String(e)); }
  });

  window.addEventListener('store-error', () => toast('⚠️ Không lưu được vào bộ nhớ máy — hãy sao lưu JSON ngay!'));
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (ui.tab === 'today' && !top()) render(); });
  window.addEventListener('appinstalled', () => { installEvt = null; Store.persist().then(p => { persisted = p; }); render(); });

  // Health tab: horizontal swipe = previous / next day-week-month
  (function () {
    let x0 = null, y0 = 0, t0 = 0;
    document.addEventListener('touchstart', e => {
      const inHealth = (ui.tab === 'health' && !ui.stack.length) || (top() && top().type === 'health');
      if (!inHealth || e.touches.length !== 1 || e.target.closest('.chips,.seg,input,select,textarea')) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    document.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - t0 > 600) return;
      const btn = document.querySelector(`[data-act="hNav"][data-d="${dx < 0 ? 1 : -1}"]`);
      if (btn && !btn.disabled) ACT.hNav(btn);
    }, { passive: true });
  })();

  // Android back button / back gesture
  function handleBack() {
    if (document.querySelector('.toast')) $('#toast-root').innerHTML = '';
    if (ui.hudMode) { ui.hudMode = false; document.body.classList.remove('hud-mode'); render(); return; }
    if (ui.stack.length) { back(); return; }
    if (ui.tab !== 'today') { ui.tab = 'today'; window.scrollTo(0, 0); render(); return; }
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App) App.minimizeApp();
  }

  // ---------- boot ----------
  async function boot() {
    // Expand SEED with CatalogPro (239 total exercises + biomechanical metadata) BEFORE seedDB/mergeSeed
    if (CatalogPro && CatalogPro.install) CatalogPro.install(SEED);

    let saved = null;
    try { saved = await Store.load(); aiKey = (await Store.get('aiKey')) || ''; miSession = (await Store.get('miSession')) || null; }
    catch (e) { $('#app').innerHTML = `<div class="notice" style="margin-top:20px">Không mở được bộ nhớ của trình duyệt (${esc(e.message)}). Đừng dùng tab ẩn danh.</div>`; return; }

    const isBrandNew = !saved;
    db = saved ? L.mergeSeed(L.normalizeDB(saved), SEED) : L.seedDB(SEED);
    if (CatalogPro) for (const e of db.exercises) CatalogPro.enrichExercise(e);
    invalidateExMap();

    // Zero-Regression Contract: Existing installs without an explicit saved `settings.lang` keep Vietnamese ('vi')
    if (saved && !(saved.settings && saved.settings.lang)) {
      db.settings.lang = 'vi';
    }
    applyTheme(db.settings.theme || 'dark');
    applyLang(db.settings.lang || 'vi');

    const mig = L.migrateProgramV2(db, self.PROGRAM_V1, self.PROGRAM_V2);
    if (mig.templates.length || mig.kgFixed) setTimeout(() => toast(`Đã cập nhật giáo án v2${mig.templates.length ? ' (' + mig.templates.length + ' buổi)' : ''}${mig.kgFixed ? ' · quy ' + mig.kgFixed + ' hiệp về kg/quả' : ''}`), 600);

    // Protect existing installs (workouts, programV2, body, watch sync, or dumbbells) from auto-onboarding
    if (saved && ((saved.migrations && saved.migrations.programV2) || (ProgramsPro && ProgramsPro.isExistingInstall(db)))) {
      db.settings.onboardingDone = true;
    }

    history.replaceState({ depth: 0 }, '');
    const act = activeWorkout();
    render();
    if (act) {
      open({ type: 'workout', id: act.id });
    } else if (isBrandNew && ProgramsPro && ProgramsPro.shouldShowOnboarding(db)) {
      ui.onbState = ProgramsPro.defaultOnboardingState(db);
      open({ type: 'onboarding' });
    }
    save();
    Store.snapshotDaily(db, L.localDate()).catch(() => {});
    persisted = await Store.persist();
    const native = window.HealthSync && HealthSync.isNative();
    if (native) {
      persisted = true;
      const App = window.Capacitor.Plugins.App;
      if (App) {
        App.addListener('backButton', handleBack);
        App.addListener('resume', () => { const m = ui.syncOnResume; ui.syncOnResume = false; healthSync(!!m); render(); });
      }
      healthSync(false);
    }
    if (!native && 'serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
      let had = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Đã có bản cập nhật — đóng & mở lại app để dùng'); had = true; });
    }
  }
  boot();
})();
