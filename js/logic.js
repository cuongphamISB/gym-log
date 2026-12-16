// Pure data logic: no DOM, no storage. Shared by the app and by node tests.
(function (root) {
  'use strict';

  const SCHEMA = 1;
  const TYPES = {
    weight: { label: 'Tạ', fields: ['kg', 'reps', 'rir'] },
    unilateral: { label: 'Tạ 1 bên (A/B)', fields: ['kg', 'reps', 'repsB', 'rir'] },
    bodyweight: { label: 'Bodyweight', fields: ['kg', 'reps', 'rir'] },
    band: { label: 'Dây kháng lực', fields: ['band', 'reps', 'rir'] },
    timed: { label: 'Giữ thời gian', fields: ['kg', 'sec', 'rir'] },
    cardio: { label: 'Cardio / thời lượng', fields: ['min', 'km', 'rpe'] },
    info: { label: 'Chỉ hướng dẫn', fields: [] },
  };
  const MUSCLES = ['Ngực', 'Lưng', 'Vai', 'Tay trước', 'Tay sau', 'Đùi trước', 'Đùi sau', 'Mông', 'Bắp chân', 'Core'];

  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  function localDate(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return localDate(d); }
  function weekStart(s) { const d = parseDate(s); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return localDate(d); }
  // Number or null. Accepts "12,5" (Vietnamese decimal comma).
  function num(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim().replace(',', '.');
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  const round1 = n => Math.round(n * 10) / 10;

  function emptyDB() {
    return {
      schema: SCHEMA, exercises: [], templates: [], workouts: [], body: [], settings: defaultSettings(),
      profile: { sex: 'male', heightCm: null, age: null }, nutrition: { goal: 'maintain', proteinPerKg: null, days: {} },
      health: { days: {}, sessions: [], lastSync: null },
    };
  }
  function defaultSettings() {
    return { kgStep: 1, autoRest: true, restNotify: true, dumbbells: [], sound: true, vibrate: true, theme: 'dark', lang: 'vi', lastBackupAt: null, createdAt: new Date().toISOString() };
  }
  function seedDB(seed) {
    const db = emptyDB();
    db.exercises = clone(seed.exercises);
    db.templates = clone(seed.templates);
    return db;
  }
  // Refresh built-in exercises/templates from a newer seed without touching user data/edits.
  function mergeSeed(db, seed) {
    const have = new Set(db.exercises.map(e => e.id));
    for (const e of seed.exercises) {
      if (!have.has(e.id)) db.exercises.push(clone(e));
      else {
        const cur = db.exercises.find(x => x.id === e.id);
        if (!cur.custom) {
          cur.guide = e.guide; cur.image = e.image; cur.focus = cur.focus || e.focus; cur.dosage = cur.dosage || e.dosage;
          for (const k of ['nameEn', 'equipment', 'equipmentTags', 'loadMode', 'movementPattern', 'secondaryMuscles', 'substitutes', 'category', 'mechanic', 'force', 'subMuscles', 'barType', 'aliases', 'externalIds']) {
            if (e[k] !== undefined && cur[k] === undefined) cur[k] = clone(e[k]);
          }
          for (const k of ['mechanic', 'force', 'subMuscles', 'barType', 'aliases', 'externalIds', 'category']) {
            if (e[k] !== undefined) cur[k] = clone(e[k]);
          }
          if (e.loadMode === 'assisted_counterweight' && cur.loadMode !== 'assisted_counterweight') cur.loadMode = 'assisted_counterweight';
          if (Array.isArray(cur.muscles) && Array.isArray(e.muscles) && cur.muscles.some(m => !MUSCLES.includes(m))) {
            cur.muscles = clone(e.muscles);
          }
        }
      }
    }
    const haveT = new Set(db.templates.map(t => t.id));
    for (const t of seed.templates) if (!haveT.has(t.id) && !(db.deletedTemplates || []).includes(t.id)) db.templates.push(clone(t));
    return db;
  }
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- sets ----------
  function isDone(s) { return !!(s && s.done); }
  function isWork(s) { return isDone(s) && !s.warmup; }
  function setReps(s, type) {
    const a = num(s.reps), b = num(s.repsB);
    if (type === 'unilateral' && b !== null && a !== null) return Math.min(a, b);
    return a;
  }
  // Recent bodyweight on or near `date` (within maxDays prior, or 14 days after if first weigh-in came slightly later).
  function recentBodyWeight(dbOrKg, date = localDate(), maxDays = 90) {
    if (typeof dbOrKg === 'number') return Number.isFinite(dbOrKg) && dbOrKg > 0 ? dbOrKg : null;
    if (!dbOrKg || !Array.isArray(dbOrKg.body) || !dbOrKg.body.length) return null;
    const minDate = addDays(date, -maxDays);
    const prior = dbOrKg.body.filter(x => x && x.date <= date && x.date >= minDate && num(x.kg) > 0).sort((x, y) => x.date.localeCompare(y.date));
    if (prior.length) return num(prior[prior.length - 1].kg);
    const maxDate = addDays(date, 14);
    const nearAfter = dbOrKg.body.filter(x => x && x.date > date && x.date <= maxDate && num(x.kg) > 0).sort((x, y) => x.date.localeCompare(y.date));
    return nearAfter.length ? num(nearAfter[0].kg) : null;
  }
  // Assisted counterweight & band helpers (less counterweight = stronger lift).
  const ASSISTED_CW_RE = /\bassist(ed)?\b.*(pull[- ]?up|chin[- ]?up|dip)|^(pull[- ]?up|chin[- ]?up|chest\s+dip|triceps?\s+dip|dip)s?\s*\(assisted\)|trợ lực/i;
  function resolveExMeta(dbOrEx, item) {
    if (dbOrEx && typeof dbOrEx === 'object' && Array.isArray(dbOrEx.exercises)) {
      const id = (item && (item.exerciseId || item.id)) || null;
      return (id && dbOrEx.exercises.find(e => e && e.id === id)) || item || null;
    }
    return dbOrEx || item || null;
  }
  function isAssistedBand(dbOrEx, item) {
    const ex = resolveExMeta(dbOrEx, item);
    if (!ex) return false;
    if (ex.loadMode === 'assisted_band') return true;
    if (ex.loadMode && ex.loadMode !== 'bodyweight_plus') return false;
    if (ex.type !== 'band' && ex.equipment !== 'band') return false;
    const nm = String((ex.name || '') + ' ' + (ex.nameEn || ''));
    return ASSISTED_CW_RE.test(nm);
  }
  function isAssisted(dbOrEx, item) {
    const ex = resolveExMeta(dbOrEx, item);
    if (!ex) return false;
    if (ex.loadMode === 'assisted_counterweight') return true;
    if (ex.loadMode || ex.type === 'band' || ex.equipment === 'band') return false;
    if (ex.id === 'mach-assisted-pullup' || ex.id === 'mach-assisted-dip') return true;
    if (item && (item.exerciseId === 'mach-assisted-pullup' || item.exerciseId === 'mach-assisted-dip')) return true;
    const nm = String(((ex && (ex.name || ex.nameEn)) || '') + ' ' + ((item && item.name) || ''));
    return ASSISTED_CW_RE.test(nm) && !/pistol/i.test(nm);
  }

  // Normalize assisted counterweight magnitude (accepts user-entered "-25" as 25kg counterweight).
  function assistVal(v) {
    const k = num(v);
    return k === null ? null : Math.abs(k);
  }

  // Net effective load lifted per rep (handles assisted counterweight = BW - assistKg and BW + added >= 0).
  function effectiveKg(s, type, bodyKg, exOrItem) {
    if (!s) return null;
    if (isAssisted(exOrItem)) {
      const assistKg = assistVal(s.kg);
      if (assistKg === null) return null;
      const bw = recentBodyWeight(bodyKg);
      if (!(bw > 0)) return null;
      return Math.max(0, round1(bw - assistKg));
    }
    if (isAssistedBand(exOrItem)) return null;
    if (type === 'weight' || type === 'unilateral') {
      const kg = num(s.kg);
      return kg !== null && kg > 0 ? kg : null;
    }
    if (type === 'bodyweight') {
      const added = num(s.kg);
      const bw = recentBodyWeight(bodyKg);
      if (added !== null && added >= 0 && bw > 0) return round1(bw + added);
      return null;
    }
    return null;
  }

  // Epley e1RM, for loaded sets of 1–15 reps (including BW + added >= 0 and assisted counterweight = BW - assistKg).
  function e1rm(s, type, bodyKg, exOrItem) {
    const reps = setReps(s, type);
    if (!reps || reps < 1 || reps > 15) return null;
    const kg = effectiveKg(s, type, bodyKg, exOrItem);
    if (!kg || kg <= 0) return null;
    return round1(reps === 1 ? kg : kg * (1 + reps / 30));
  }
  function setVolume(s, type, bodyKg, exOrItem) {
    if (!s) return 0;
    if (isAssisted(exOrItem)) {
      const eff = effectiveKg(s, type, bodyKg, exOrItem);
      return eff > 0 ? round1(eff * (num(s.reps) || 0)) : 0;
    }
    const kg = num(s.kg);
    if (type === 'bodyweight') {
      const bw = recentBodyWeight(bodyKg);
      if (kg !== null && kg >= 0 && bw > 0) return round1((bw + kg) * (num(s.reps) || 0));
      if (!kg) return 0;
      return kg * (num(s.reps) || 0);
    }
    if (!kg) return 0;
    if (type === 'unilateral') return kg * ((num(s.reps) || 0) + (num(s.repsB) || 0));
    if (type === 'weight') return kg * (num(s.reps) || 0);
    return 0;
  }
  // A set is "filled" when its main metric is present.
  function setFilled(s, type) {
    if (type === 'cardio') return num(s.min) !== null || num(s.km) !== null;
    if (type === 'timed') return num(s.sec) !== null;
    return num(s.reps) !== null;
  }
  function describeSet(s, type, exOrItem) {
    const p = [];
    const kg = num(s.kg);
    if (isAssisted(exOrItem)) {
      const ak = assistVal(s.kg);
      return `-${ak ?? '–'}kg (Trợ lực) × ${num(s.reps) ?? '–'}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
    }
    switch (type) {
      case 'cardio':
        if (num(s.min) !== null) p.push(num(s.min) + ' phút');
        if (num(s.km) !== null) p.push(num(s.km) + ' km');
        if (num(s.rpe) !== null) p.push('RPE ' + num(s.rpe));
        return p.join(' · ') || '—';
      case 'timed':
        return `${num(s.sec) ?? '–'}s${kg ? ' · +' + kg + 'kg' : ''}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
      case 'band':
        return `${s.band ? s.band + ' × ' : ''}${num(s.reps) ?? '–'}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
      case 'unilateral':
        return `${kg ?? '–'}kg × ${num(s.reps) ?? '–'}/${num(s.repsB) ?? '–'}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
      case 'bodyweight':
        return `${kg ? '+' + kg + 'kg × ' : 'BW × '}${num(s.reps) ?? '–'}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
      default:
        return `${kg ?? '–'}kg × ${num(s.reps) ?? '–'}${num(s.rir) !== null ? ' · RIR ' + num(s.rir) : ''}`;
    }
  }

  // ---------- workouts ----------
  const finished = db => db.workouts.filter(w => w.status === 'done');
  function sortedDesc(ws) { return [...ws].sort((a, b) => (b.date + (b.startedAt || '')).localeCompare(a.date + (a.startedAt || ''))); }

  function newWorkout(db, template, date = localDate()) {
    const exMap = byId(db.exercises);
    const items = template ? template.items.filter(it => exMap[it.exerciseId] && exMap[it.exerciseId].type !== 'info').map(it => newItem(db, exMap[it.exerciseId], it)) : [];
    return {
      id: uid('w'), status: 'active', templateId: template ? template.id : null, name: template ? template.name : 'Buổi tự do',
      date, startedAt: new Date().toISOString(), endedAt: null, durationMin: null, rpe: null, sleepH: null, notes: '', items,
    };
  }
  function newItem(db, ex, target) {
    const t = target || { sets: ex.type === 'cardio' ? 1 : 3, repLow: null, repHigh: null, rest: 90 };
    const n = Math.max(1, t.sets || 1);
    const item = {
      id: uid('i'), exerciseId: ex.id, name: ex.name, type: ex.type, note: '',
      target: { sets: t.sets, repLow: t.repLow, repHigh: t.repHigh, rest: t.rest || 90 },
      sets: Array.from({ length: n }, () => ({ done: false })),
    };
    if (t.supersetGroup) item.supersetGroup = t.supersetGroup;
    return item;
  }

  // ---------- supersets (A1 / A2 pairing & alternating dock flow) ----------
  function ssGroupOf(it) { return (it && (it.supersetGroup || it.supersetId)) ? String(it.supersetGroup || it.supersetId) : ''; }
  function normalizeSupersetGroups(items) {
    if (!Array.isArray(items)) return items;
    const counts = {};
    for (const it of items) { const g = ssGroupOf(it); if (g) counts[g] = (counts[g] || 0) + 1; }
    const remap = {};
    let nextCode = 65; // 'A'
    for (const it of items) {
      const g = ssGroupOf(it);
      delete it.supersetId;
      if (!g || counts[g] < 2) { delete it.supersetGroup; continue; }
      if (!remap[g]) remap[g] = String.fromCharCode(nextCode++);
      it.supersetGroup = remap[g];
    }
    return items;
  }
  function supersetLabels(items) {
    const out = {};
    if (!Array.isArray(items)) return out;
    const groups = {};
    items.forEach((it, idx) => { const g = ssGroupOf(it); if (g) (groups[g] = groups[g] || []).push(idx); });
    for (const [g, idxs] of Object.entries(groups)) {
      if (idxs.length < 2) continue;
      idxs.forEach((idx, pos) => {
        out[idx] = { group: g, tag: `${g}${pos + 1}`, pos: pos + 1, total: idxs.length, indices: idxs };
      });
    }
    return out;
  }
  function toggleSuperset(items, idx) {
    if (!Array.isArray(items) || idx < 0 || idx >= items.length) return { linked: false };
    const cur = items[idx];
    const curG = ssGroupOf(cur);
    if (curG) {
      delete cur.supersetGroup;
      delete cur.supersetId;
      normalizeSupersetGroups(items);
      return { linked: false };
    }
    const partnerIdx = idx + 1 < items.length ? idx + 1 : (idx > 0 ? idx - 1 : -1);
    if (partnerIdx < 0 || !items[partnerIdx] || items[partnerIdx].type === 'info' || cur.type === 'info') return { linked: false };
    const partner = items[partnerIdx];
    const pG = ssGroupOf(partner);
    if (pG) {
      cur.supersetGroup = pG;
    } else {
      const used = new Set(items.map(ssGroupOf).filter(Boolean));
      let code = 65;
      while (used.has(String.fromCharCode(code))) code++;
      const g = String.fromCharCode(code);
      cur.supersetGroup = g;
      partner.supersetGroup = g;
    }
    normalizeSupersetGroups(items);
    const labels = supersetLabels(items);
    return { linked: true, info: labels[idx] || null, partnerIdx };
  }
  function nextActiveSet(w) {
    if (!w || !Array.isArray(w.items)) return null;
    const labels = supersetLabels(w.items);
    const seenGroups = new Set();
    for (let idx = 0; idx < w.items.length; idx++) {
      const it = w.items[idx];
      if (!it || it.type === 'info') continue;
      const lb = labels[idx];
      if (lb) {
        if (seenGroups.has(lb.group)) continue;
        seenGroups.add(lb.group);
        const activeMembers = lb.indices
          .map(k => w.items[k])
          .filter(x => x && x.type !== 'info' && Array.isArray(x.sets) && x.sets.some(s => !s.done));
        if (!activeMembers.length) continue;
        const warmMembers = activeMembers.filter(x => x.sets.some(s => !s.done && s.warmup));
        const pool = warmMembers.length ? warmMembers : activeMembers;
        const countFn = warmMembers.length
          ? x => x.sets.filter(s => s && s.done && s.warmup).length
          : x => x.sets.filter(isWork).length;
        let best = pool[0];
        let bestDone = countFn(best);
        for (let m = 1; m < pool.length; m++) {
          const dCount = countFn(pool[m]);
          if (dCount < bestDone) { best = pool[m]; bestDone = dCount; }
        }
        return { it: best, i: best.sets.findIndex(s => !s.done) };
      }
      const i = (it.sets || []).findIndex(s => !s.done);
      if (i >= 0) return { it, i };
    }
    return null;
  }
  function shouldStartFullRest(w, completedItem) {
    const nxt = nextActiveSet(w);
    if (!w || !completedItem || !nxt) return { fullRest: true, next: nxt };
    const labels = supersetLabels(w.items);
    const curIdx = w.items.indexOf(completedItem);
    const nxtIdx = w.items.indexOf(nxt.it);
    const curLb = labels[curIdx], nxtLb = labels[nxtIdx];
    if (curLb && nxtLb && curLb.group === nxtLb.group && nxtIdx > curIdx) {
      return { fullRest: false, next: nxt, supersetNextTag: nxtLb.tag };
    }
    return { fullRest: true, next: nxt, supersetNextTag: nxtLb ? nxtLb.tag : null };
  }

  // ---------- revision-keyed WeakMap cache for exerciseHistory & bests (<2ms for 220+ exercises) ----------
  const _histCache = new WeakMap();
  function bumpRev(db) {
    if (db && typeof db === 'object') {
      Object.defineProperty(db, '_rev', { value: ((db._rev || 0) + 1) | 0, writable: true, configurable: true, enumerable: false });
    }
    return db;
  }
  function workoutsRev(db) {
    const ws = db && db.workouts;
    if (!Array.isArray(ws)) return 0;
    const n = ws.length;
    const bLen = Array.isArray(db.body) ? db.body.length : 0;
    const bLast = bLen && db.body[bLen - 1] ? (Number(db.body[bLen - 1].kg) * 10) | 0 : 0;
    if (db._rev !== undefined) {
      const last = n ? ws[n - 1] : null;
      const lItems = last && last.items ? last.items.length : 0;
      return ((db._rev * 2654435761) ^ (n << 10) ^ (lItems << 4) ^ (last && last.status === 'done' ? 1 : 0) ^ (bLen << 18) ^ bLast) >>> 0;
    }
    let h = (n * 2654435761) ^ (bLen << 16) ^ bLast;
    for (let i = 0; i < n; i++) {
      const w = ws[i];
      if (!w || w.status !== 'done') continue;
      const items = w.items;
      const m = items ? items.length : 0;
      h = Math.imul(h ^ ((m << 6) + i), 16777619);
      for (let j = 0; j < m; j++) {
        const it = items[j], sets = it && it.sets;
        const sLen = sets ? sets.length : 0;
        let d = (sLen << 8) ^ (it.exerciseId ? it.exerciseId.length : 0);
        for (let k = 0; k < sLen; k++) if (sets[k] && sets[k].done) d += (k + 1) * 17;
        h = Math.imul(h ^ d, 16777619);
      }
    }
    return h >>> 0;
  }
  function ensureHistEntry(db) {
    const rev = workoutsRev(db);
    let entry = _histCache.get(db);
    if (!entry || entry.rev !== rev) {
      const byEx = new Map();
      for (const w of sortedDesc(finished(db))) {
        for (const it of (w.items || [])) {
          if (it.exerciseId && Array.isArray(it.sets) && it.sets.some(isDone)) {
            let arr = byEx.get(it.exerciseId);
            if (!arr) { arr = []; byEx.set(it.exerciseId, arr); }
            arr.push({ workout: w, item: it });
          }
        }
      }
      const byExMeta = new Map();
      if (Array.isArray(db.exercises)) {
        for (let i = 0; i < db.exercises.length; i++) {
          const ex = db.exercises[i];
          if (ex && ex.id) byExMeta.set(ex.id, ex);
        }
      }
      entry = { rev, byEx, byExMeta, bests: new Map() };
      _histCache.set(db, entry);
    }
    return entry;
  }

  function exerciseHistory(db, exId, excludeId) {
    if (!db || !Array.isArray(db.workouts)) return [];
    const entry = ensureHistEntry(db);
    const hit = entry.byEx.get(exId);
    if (!hit || !hit.length) return [];
    return excludeId ? hit.filter(x => x.workout.id !== excludeId) : hit.slice();
  }
  function lastPerformance(db, exId, excludeId) {
    if (!db || !Array.isArray(db.workouts)) return null;
    if (!excludeId) {
      const hit = ensureHistEntry(db).byEx.get(exId);
      return (hit && hit[0]) || null;
    }
    return exerciseHistory(db, exId, excludeId)[0] || null;
  }

  function bests(db, exId, excludeId) {
    const compute = (list, ex) => {
      if (!list || !list.length) return { e1rm: null, kg: null, reps: null, minAssist: null, repsAtMinAssist: null };
      const assisted = isAssisted(ex);
      const exHasNonAssMode = !!(ex && ex.loadMode && !assisted);
      let e = null, kg = null, reps = null, minAssist = null, repsAtMinAssist = null;
      for (let i = 0; i < list.length; i++) {
        const { workout, item } = list[i];
        const isAss = assisted || (!exHasNonAssMode && isAssisted(ex, item));
        const bw = (item.type === 'bodyweight' || isAss) ? recentBodyWeight(db, workout.date) : null;
        const itemRepFloor = (item.target && item.target.repLow) || 5;
        for (const s of item.sets) {
          if (!isWork(s)) continue;
          const v = e1rm(s, item.type, bw, isAss ? (ex || item) : ex);
          if (v !== null && (e === null || v > e)) e = v;
          const k = isAss ? assistVal(s.kg) : num(s.kg);
          const r = setReps(s, item.type);
          if (isAss) {
            if (k !== null && r !== null && r >= itemRepFloor) {
              if (minAssist === null || k < minAssist) { minAssist = k; repsAtMinAssist = r; }
              else if (k === minAssist && (repsAtMinAssist === null || r > repsAtMinAssist)) repsAtMinAssist = r;
            }
          } else {
            if (k !== null && (kg === null || k > kg)) kg = k;
          }
          if (r !== null && (reps === null || r > reps)) reps = r;
        }
      }
      return { e1rm: e, kg, reps, minAssist, repsAtMinAssist };
    };
    if (!excludeId && db && Array.isArray(db.workouts)) {
      const entry = ensureHistEntry(db);
      const cached = entry.bests.get(exId);
      if (cached) return { e1rm: cached.e1rm, kg: cached.kg, reps: cached.reps, minAssist: cached.minAssist, repsAtMinAssist: cached.repsAtMinAssist };
      const list = entry.byEx.get(exId);
      const res = list && list.length ? compute(list, entry.byExMeta.get(exId) || null) : { e1rm: null, kg: null, reps: null, minAssist: null, repsAtMinAssist: null };
      entry.bests.set(exId, res);
      return { e1rm: res.e1rm, kg: res.kg, reps: res.reps, minAssist: res.minAssist, repsAtMinAssist: res.repsAtMinAssist };
    }
    const ex = (db && Array.isArray(db.exercises)) ? db.exercises.find(x => x && x.id === exId) : null;
    return compute(exerciseHistory(db, exId, excludeId), ex);
  }
  // PR kinds achieved by `set` versus all finished workouts except the current one.
  function detectPR(db, workout, item, set) {
    if (!isWork(set)) return [];
    const ex = resolveExMeta(db, item);
    const assisted = isAssisted(ex, item);
    const b = bests(db, item.exerciseId, workout.id);
    const bw = (item.type === 'bodyweight' || assisted) ? recentBodyWeight(db, workout.date) : null;
    const repFloor = (item.target && item.target.repLow) || 5;
    const minRepsReq = assisted ? (bw ? repFloor : Math.max(repFloor, b.repsAtMinAssist || repFloor)) : 1;
    // also compare with earlier qualifying sets in this same workout
    outer: for (const it of workout.items) {
      if (it.exerciseId !== item.exerciseId) continue;
      for (const s of it.sets) {
        if (s === set) break outer;
        if (!isWork(s)) continue;
        const v = e1rm(s, it.type, bw, ex); if (v !== null && (b.e1rm === null || v > b.e1rm)) b.e1rm = v;
        const k = assisted ? assistVal(s.kg) : num(s.kg);
        const r = setReps(s, it.type);
        if (assisted) {
          if (k !== null && r !== null && r >= minRepsReq) {
            if (b.minAssist === null || k < b.minAssist) { b.minAssist = k; b.repsAtMinAssist = r; }
            else if (k === b.minAssist && (b.repsAtMinAssist === null || r > b.repsAtMinAssist)) b.repsAtMinAssist = r;
          }
        } else {
          if (k !== null && (b.kg === null || k > b.kg)) b.kg = k;
        }
        if (r !== null && (b.reps === null || r > b.reps)) b.reps = r;
      }
    }
    const hasHistory = exerciseHistory(db, item.exerciseId, workout.id).length > 0;
    if (!hasHistory) return [];
    const out = [];
    const v = e1rm(set, item.type, bw, ex), k = assisted ? assistVal(set.kg) : num(set.kg), r = setReps(set, item.type);
    if (assisted) {
      if (v !== null && b.e1rm !== null && v > b.e1rm) out.push({ kind: 'e1rm', value: v, prev: b.e1rm });
      if (k !== null && b.minAssist !== null && k < b.minAssist && r !== null && r >= minRepsReq) {
        out.push({ kind: 'assist_min', value: k, prev: b.minAssist });
      }
      return out;
    }
    if (v !== null && b.e1rm !== null && v > b.e1rm) out.push({ kind: 'e1rm', value: v, prev: b.e1rm });
    if (k !== null && k > 0 && b.kg !== null && k > b.kg) out.push({ kind: 'kg', value: k, prev: b.kg });
    if ((item.type === 'bodyweight' || item.type === 'band') && r !== null && b.reps !== null && r > b.reps && !k) out.push({ kind: 'reps', value: r, prev: b.reps });
    return out;
  }

  // Multi-session Double Progression v2: 2-session confirmation streak, Readiness v2 gating, 2-miss auto-deload, assisted counterweight inversion.
  const DEFAULT_PROGRESSION = { confirmSessions: 2, rirFloor: 1, deloadMisses: 2, deloadPct: 0.10, readinessGate: true };

  function classifySession(entry, target, exMeta) {
    const work = (entry && entry.item && entry.item.sets || []).filter(isWork);
    if (!work.length) return null;
    const type = entry.item.type;
    const assisted = isAssisted(exMeta, entry.item);
    const reps = work.map(s => setReps(s, type) || 0);
    const minReps = Math.min(...reps);
    const kgs = work.map(s => assisted ? assistVal(s.kg) : num(s.kg)).filter(v => v !== null);
    const load = assisted
      ? (kgs.length ? Math.min(...kgs) : 0)
      : (kgs.length ? Math.max(...kgs) : 0);
    const rirs = work.map(s => num(s.rir)).filter(v => v !== null);
    const minRir = rirs.length ? Math.min(...rirs) : null;
    const repLow = target && target.repLow ? target.repLow : null;
    const repHigh = target && target.repHigh ? target.repHigh : null;
    const rirFloor = (target && target.rirFloor !== undefined) ? target.rirFloor : 1;
    let grade = 'IN_BAND';
    if (repHigh && minReps >= repHigh) grade = (minRir !== null && minRir < rirFloor) ? 'GRIND_TOP' : 'HIT_TOP';
    else if (repLow && minReps < repLow) grade = 'BELOW_FLOOR';
    return { date: entry.workout.date, work, load, minReps, minRir, grade, assisted };
  }

  function resolveReadinessForGate(db, date, opts) {
    if (opts && opts.readiness !== undefined) return opts.readiness;
    const gt = (root && root.GymTools) || (typeof globalThis !== 'undefined' && globalThis.GymTools) || null;
    if (gt && typeof gt.computeReadinessV2 === 'function') {
      const r2 = gt.computeReadinessV2(db, date);
      if (r2) return r2;
    }
    return readiness(db, date);
  }

  function evaluateProgression(db, item, excludeId, kgStepOrOpts = 1) {
    const histRaw = exerciseHistory(db, item.exerciseId, excludeId).slice(0, 6);
    if (!histRaw.length) return null;
    const opts = (kgStepOrOpts && typeof kgStepOrOpts === 'object') ? kgStepOrOpts : { kgStep: kgStepOrOpts };
    const cfg = Object.assign({}, DEFAULT_PROGRESSION, (db && db.settings && db.settings.progression) || {}, opts);
    const kgStep = num(opts.kgStep) || num(db && db.settings && db.settings.kgStep) || 1;
    const type = item.type;
    if (type === 'cardio' || type === 'info') return null;

    const ex = resolveExMeta(db, item);
    const assisted = isAssisted(ex, item);
    const target = Object.assign({}, item.target || {}, { rirFloor: cfg.rirFloor });
    const { repLow, repHigh } = target;

    const sessions = histRaw.map(e => classifySession(e, target, ex)).filter(Boolean);
    if (!sessions.length) return null;
    const latest = sessions[0];

    if (type === 'timed') {
      const best = Math.max(...latest.work.map(s => num(s.sec) || 0));
      return { status: 'add_reps', text: `Lần trước tối đa ${best}s → thử ${best + 5}s`, sec: best + 5 };
    }
    if (!repHigh) {
      return { status: 'info', text: `Lần trước: ${latest.work.map(s => describeSet(s, type, ex)).join(', ')}` };
    }

    const latestLoad = latest.load;
    const isDb = !assisted && (type === 'unilateral' || isDumbbellName(item.name, ex));
    const owned = isDb ? ownedDumbbells(db) : [];
    const loadMode = ex && ex.loadMode ? ex.loadMode : null;
    const isCommercialStep = assisted
      || loadMode === 'barbell_total'
      || loadMode === 'stack'
      || loadMode === 'bodyweight_plus'
      || (ex && (ex.equipment === 'barbell' || ex.equipment === 'machine' || ex.equipment === 'cable'));
    const customBarbellStep = num(opts.barbellStep) || num(db && db.settings && db.settings.barbellStep);
    const step = isCommercialStep
      ? (customBarbellStep || Math.max(kgStep, 2.5))
      : (isDb ? Math.max(kgStep, 1) : kgStep);
    const fmtLoad = k => assisted ? `-${k}kg trợ lực` : (k ? `${k}kg` : 'mức cũ');

    // 1. Multi-session stall / auto-deload detector (deloadMisses consecutive BELOW_FLOOR sessions)
    if (repLow && latest.grade === 'BELOW_FLOOR') {
      let misses = 0;
      for (const sc of sessions) {
        const sameOrHarder = assisted ? (sc.load <= latestLoad + 0.01) : (sc.load >= latestLoad - 0.01);
        if (sc.grade === 'BELOW_FLOOR' && sameOrHarder) misses++;
        else break;
      }
      if (misses >= cfg.deloadMisses) {
        let deloadKg = latestLoad;
        if (assisted) {
          deloadKg = round1(latestLoad + Math.max(step, 2.5));
        } else if (owned.length) {
          const dn = owned.filter(k => k < latestLoad);
          deloadKg = dn.length ? dn[dn.length - 1] : Math.max(step, round1(latestLoad * (1 - cfg.deloadPct)));
        } else if (latestLoad > 0) {
          deloadKg = Math.max(step, round1(Math.round((latestLoad * (1 - cfg.deloadPct)) / step) * step));
        }
        return {
          status: 'deload', deload: true, up: false, kg: deloadKg, reps: repLow, misses,
          text: assisted
            ? `Thiếu reps ${misses} buổi liên tiếp dưới ${repLow} → deload tăng trợ lực lên -${deloadKg}kg để tập sạch`
            : `Dưới ${repLow} reps ${misses} buổi liên tiếp → deload giảm ~10% còn ${deloadKg}kg, lấy lại form`,
        };
      }
      return { status: 'hold_floor', up: false, kg: assisted ? latestLoad : (latestLoad || null), text: `Có hiệp dưới ${repLow} reps → giữ ${fmtLoad(latestLoad)}, ưu tiên đủ reps` };
    }

    // 2. RIR 0 grind on repHigh -> consolidate before bumping load
    if (latest.grade === 'GRIND_TOP') {
      return { status: 'consolidate', up: false, kg: assisted ? latestLoad : (latestLoad || null), reps: repHigh, text: `Đạt ${repHigh} reps nhưng có hiệp RIR 0 → giữ ${fmtLoad(latestLoad)}, lần này để dư 1–2 reps` };
    }

    // 3. HIT_TOP: count consecutive qualifying sessions at the same load
    if (latest.grade === 'HIT_TOP') {
      let streak = 0;
      for (const sc of sessions) {
        if (sc.grade === 'HIT_TOP' && Math.abs(sc.load - latestLoad) <= 0.01) streak++;
        else break;
      }

      // Compute proposed next load
      let nextKg = latestLoad;
      let bigJump = false;
      let atMaxDb = false;
      let graduateTo = null;

      if (assisted) {
        nextKg = Math.max(0, round1(latestLoad - step));
        if (nextKg === 0 && latestLoad <= step) {
          graduateTo = (ex && ex.id === 'mach-assisted-dip') ? 'x-dip' : 'x-pullup';
        }
      } else if (type === 'weight' || type === 'unilateral') {
        nextKg = round1(latestLoad + step);
        if (owned.length) {
          const up = owned.filter(k => k > latestLoad);
          if (!up.length) { atMaxDb = true; nextKg = latestLoad; }
          else {
            nextKg = up[0];
            if (nextKg - latestLoad > Math.max(2.5, latestLoad * 0.15)) bigJump = true;
          }
        }
      }

      // 3a. Readiness v2 low-day gate: hold & arm progression for next recovered session
      const rdDate = opts.date || localDate();
      const rd = cfg.readinessGate ? resolveReadinessForGate(db, rdDate, opts) : null;
      if (cfg.readinessGate && rd && rd.level === 'low') {
        return {
          status: 'armed_readiness', armed: true, up: false,
          kg: assisted ? latestLoad : (latestLoad || null), reps: repLow || repHigh,
          streak, nextKg,
          text: `Hồi phục thấp (Readiness ${rd.score ?? 'thấp'}) → giữ ${fmtLoad(latestLoad)} (RIR 3), đã sẵn sàng lên mức mới ở buổi khoẻ`,
        };
      }

      // 3b. 2-session confirmation gate (default confirmSessions: 2)
      if (streak < cfg.confirmSessions) {
        const targetNextTxt = assisted
          ? (graduateTo ? 'bỏ trợ lực (0kg)' : `giảm trợ lực còn -${nextKg}kg`)
          : (type === 'band' ? 'dây nặng hơn' : (atMaxDb ? `${repHigh + 2} reps` : `${nextKg}kg`));
        return {
          status: 'hold_confirm', up: false,
          kg: assisted ? latestLoad : (latestLoad || null), reps: repHigh,
          streak, confirmSessions: cfg.confirmSessions, nextKg, canOverrideEarly: true,
          text: `Đạt ${repHigh} reps lần ${streak}/${cfg.confirmSessions} → lặp lại sạch hôm nay để mở khoá ${targetNextTxt}`,
        };
      }

      // 3c. Confirmed progression!
      if (assisted) {
        if (graduateTo) {
          return {
            status: 'graduate', up: true, kg: 0, reps: repLow, streak, graduateTo,
            text: `Đạt ${repHigh} reps (${streak} buổi) → bỏ trợ lực (0kg) hoặc chuyển sang bài tự trọng (${graduateTo === 'x-dip' ? 'Dips' : 'Pull-up'})`,
          };
        }
        return {
          status: 'progress', up: true, kg: nextKg, reps: repLow, streak,
          text: `Đạt ${repHigh} reps (${streak} buổi) → giảm trợ lực xuống -${nextKg}kg, về ${repLow || repHigh} reps`,
        };
      }
      if (type === 'weight' || type === 'unilateral') {
        if (atMaxDb) return { status: 'progress', text: `Đã dùng quả nặng nhất (${latestLoad}kg) → tăng reps lên ${repHigh + 3}–${repHigh + 8} hoặc thêm 1 hiệp`, kg: latestLoad, reps: repHigh + 2, up: true, streak };
        if (bigJump) return { status: 'bridge', text: `Quả kế tiếp ${nextKg}kg nhảy quá lớn (+${Math.round((nextKg - latestLoad) / latestLoad * 100)}%) → giữ ${latestLoad}kg, lên ${repHigh + 2}–${repHigh + 5} reps trước`, kg: latestLoad, reps: repHigh + 2, up: true, streak };
        return { status: 'progress', text: `Đạt ${repHigh} reps mọi hiệp → tăng lên ${nextKg}kg, về ${repLow || repHigh} reps`, kg: nextKg, reps: repLow, up: true, streak };
      }
      if (type === 'band') return { status: 'progress', text: `Đạt ${repHigh} reps mọi hiệp → đổi dây nặng hơn`, up: true, streak };
      return { status: 'progress', text: `Đạt ${repHigh} reps mọi hiệp → thêm tạ/biến thể khó hơn`, up: true, streak };
    }

    // 4. In-band rep building
    return { status: 'add_reps', up: false, kg: assisted ? latestLoad : (latestLoad || null), reps: Math.min(repHigh, latest.minReps + 1), text: `Giữ ${fmtLoad(latestLoad)}, cố thêm 1 rep (mục tiêu ${repHigh})` };
  }

  function suggestion(db, item, excludeId, kgStep = 1) {
    return evaluateProgression(db, item, excludeId, kgStep);
  }

  function isDumbbellName(n, exOrMeta) {
    if (exOrMeta && typeof exOrMeta === 'object') {
      if (exOrMeta.loadMode === 'per_side_db' || exOrMeta.equipment === 'dumbbell') return true;
      if (exOrMeta.loadMode && exOrMeta.loadMode !== 'per_side_db') return false;
      if (exOrMeta.equipment && exOrMeta.equipment !== 'dumbbell') return false;
    }
    const s = String(n || '');
    if (/\b(barbell|machine|cable|smith|pec\s*deck|ez[- ]?bar|band|kettlebell|máy|tạ đòn|cáp|dây)\b/i.test(s)) return false;
    return /\bDB\b|dumbbell|tạ đơn|goblet/i.test(s);
  }
  function ownedDumbbells(db) { return ((db.settings && db.settings.dumbbells) || []).map(num).filter(v => v > 0).sort((a, b) => a - b); }

  // One-time move to program v2: replace a template only if it is still the original GPT list; log weights per dumbbell.
  function migrateProgramV2(db, v1, v2, today = localDate()) {
    db.migrations = db.migrations || {};
    const out = { templates: [], renamed: 0, kgFixed: 0 };
    if (!db.migrations.programV2 && v1 && v2) {
      for (const t of db.templates) {
        const ids = t.items.map(i => i.exerciseId);
        if (v2.templates[t.id] && v1[t.id] && ids.join() === v1[t.id].join()) {
          t.items = v2.templates[t.id].map(i => Object.assign({}, i)); t.note = v2.notes[t.id] || t.note; out.templates.push(t.name);
        }
      }
      for (const [id, name] of Object.entries(v2.renames || {})) { const e = db.exercises.find(x => x.id === id); if (e && !e.custom && e.name !== name) { e.name = name; out.renamed++; } }
      db.migrations.programV2 = today;
    }
    // 2026-11-11 Strength B logged RDL / incline press as the total of both dumbbells (user confirmed): store per dumbbell
    if (!db.migrations.kgPerDb1111) {
      for (const w of db.workouts) {
        if (w.date !== '2026-11-11') continue;
        for (const it of w.items) {
          if (!['strength-b-0', 'strength-b-1'].includes(it.exerciseId)) continue;
          if (!it.sets.some(s => num(s.kg) >= 40)) continue;
          for (const s of it.sets) if (num(s.kg)) { s.kg = String(round1(num(s.kg) / 2)); out.kgFixed++; }
          it.note = (it.note ? it.note + ' · ' : '') + 'kg/quả (đã quy từ tổng 2 quả)';
        }
      }
      db.migrations.kgPerDb1111 = today;
    }
    return out;
  }

  // A/B/C rotation: the strength template trained least recently (scheduled day wins when set)
  function nextTemplate(db, date = localDate()) {
    const dow = parseDate(date).getDay();
    const scheduled = db.templates.find(t => (t.days || []).includes(dow));
    const last = id => { const w = sortedDesc(finished(db)).find(x => x.templateId === id); return w ? w.date : ''; };
    const strength = db.templates.filter(t => t.items.some(i => { const e = (db.exercises.find(x => x.id === i.exerciseId) || {}); return e.type && e.type !== 'cardio' && e.type !== 'info'; }));
    const due = [...strength].sort((a, b) => last(a.id).localeCompare(last(b.id)))[0] || null;
    return { scheduled, due, lastOf: last };
  }

  function workoutStats(w) {
    let sets = 0, volume = 0, exercises = 0;
    for (const it of w.items) {
      const done = it.sets.filter(isWork);
      if (done.length) exercises++;
      if (it.type === 'cardio') continue; // cardio is not a "hard set"
      sets += done.length;
      for (const s of done) volume += setVolume(s, it.type);
    }
    return { sets, volume: Math.round(volume), exercises };
  }
  function durationOf(w) {
    if (num(w.durationMin) !== null) return num(w.durationMin);
    if (w.startedAt && w.endedAt) return Math.max(1, Math.round((new Date(w.endedAt) - new Date(w.startedAt)) / 60000));
    return null;
  }

  // Hard sets per muscle per week. Primary muscle = 1, secondary = 0.5.
  function muscleSetsByWeek(db, weeks = 8, today = localDate()) {
    const exMap = byId(db.exercises);
    const start = addDays(weekStart(today), -7 * (weeks - 1));
    const out = {};
    for (let i = 0; i < weeks; i++) out[addDays(start, 7 * i)] = {};
    for (const w of finished(db)) {
      if (w.date < start) continue;
      const wk = weekStart(w.date);
      if (!out[wk]) continue;
      for (const it of w.items) {
        const ex = exMap[it.exerciseId];
        const ms = (ex && ex.muscles) || [];
        const n = it.sets.filter(isWork).length;
        if (!n || it.type === 'cardio') continue;
        const priSub = (ex && ex.subMuscles && Array.isArray(ex.subMuscles.primary)) ? ex.subMuscles.primary : [];
        const skipPrimary = priSub.length > 0 && priSub.every(sm => sm === 'adductors' || sm === 'forearms');
        ms.forEach((m, i) => {
          if (i === 0 && skipPrimary && (m === 'Đùi trước' || m === 'Tay trước')) return;
          out[wk][m] = (out[wk][m] || 0) + n * (i === 0 ? 1 : 0.5);
        });
      }
    }
    return out;
  }
  function e1rmSeries(db, exId) {
    const ex = (db && Array.isArray(db.exercises)) ? db.exercises.find(x => x && x.id === exId) : null;
    const assisted = isAssisted(ex);
    const pts = [];
    for (const { workout, item } of exerciseHistory(db, exId).reverse()) {
      const isAss = assisted || isAssisted(ex, item);
      const bw = (item.type === 'bodyweight' || isAss) ? recentBodyWeight(db, workout.date) : null;
      let best = null, top = null;
      for (const s of item.sets.filter(isWork)) {
        const v = e1rm(s, item.type, bw, ex || item); if (v !== null && (best === null || v > best)) best = v;
        const k = isAss ? assistVal(s.kg) : num(s.kg);
        if (k !== null) {
          if (isAss) { if (top === null || k < top) top = k; }
          else if (top === null || k > top) top = k;
        }
      }
      const reps = Math.max(0, ...item.sets.filter(isWork).map(s => setReps(s, item.type) || 0));
      pts.push({ date: workout.date, e1rm: best, kg: top, reps });
    }
    return pts;
  }
  function streakWeeks(db, today = localDate()) {
    const weeks = new Set(finished(db).map(w => weekStart(w.date)));
    let wk = weekStart(today), n = 0;
    if (!weeks.has(wk)) wk = addDays(wk, -7);
    while (weeks.has(wk)) { n++; wk = addDays(wk, -7); }
    return n;
  }

  // ---------- export ----------
  const CSV_COLS = ['date', 'workout', 'workout_id', 'exercise_id', 'exercise', 'type', 'muscle', 'set', 'warmup', 'kg', 'reps', 'reps_b', 'rir', 'rir_b', 'band', 'seconds', 'minutes', 'km', 'rpe', 'volume_kg', 'e1rm_kg', 'set_time', 'workout_start', 'duration_min', 'session_rpe', 'sleep_h', 'body_kg', 'set_note', 'exercise_note', 'workout_note'];
  function csvCell(v) {
    if (v === null || v === undefined) return '';
    let s = String(v);
    // Neutralize spreadsheet CSV formula injection (including leading whitespace before =, +, -, @, tab, CR) on string cells
    if (typeof v === 'string' && /^\s*[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  // One row per completed set. Unfinished (unchecked) sets are never exported.
  function toCSV(db) {
    const exMap = byId(db.exercises);
    const bodyByDate = {};
    for (const b of [...db.body].sort((a, b) => a.date.localeCompare(b.date))) bodyByDate[b.date] = b.kg;
    const bodyOn = d => { let v = null; for (const k of Object.keys(bodyByDate).sort()) { if (k <= d) v = bodyByDate[k]; } return v; };
    const rows = [CSV_COLS.join(',')];
    const ws = [...finished(db)].sort((a, b) => (a.date + (a.startedAt || '')).localeCompare(b.date + (b.startedAt || '')));
    for (const w of ws) {
      for (const it of w.items) {
        const ex = exMap[it.exerciseId] || it;
        const needBw = it.type === 'bodyweight' || isAssisted(ex, it);
        const bw = needBw ? recentBodyWeight(db, w.date) : null;
        let n = 0;
        for (const s of it.sets) {
          if (!isDone(s)) continue;
          n++;
          const r = {
            date: w.date, workout: w.name, workout_id: w.id, exercise_id: it.exerciseId, exercise: it.name, type: it.type,
            muscle: ((exMap[it.exerciseId] || {}).muscles || [])[0] || '', set: n, warmup: s.warmup ? 1 : 0,
            kg: num(s.kg), reps: num(s.reps), reps_b: num(s.repsB), rir: num(s.rir), rir_b: num(s.rirB), band: s.band || '',
            seconds: num(s.sec), minutes: num(s.min), km: num(s.km), rpe: num(s.rpe),
            volume_kg: setVolume(s, it.type, bw, ex) || '', e1rm_kg: e1rm(s, it.type, bw, ex), set_time: s.at || '',
            workout_start: w.startedAt || '', duration_min: durationOf(w), session_rpe: num(w.rpe), sleep_h: num(w.sleepH),
            body_kg: bodyOn(w.date), set_note: s.note || '', exercise_note: it.note || '', workout_note: w.notes || '',
          };
          rows.push(CSV_COLS.map(c => csvCell(r[c])).join(','));
        }
      }
    }
    return '﻿' + rows.join('\r\n') + '\r\n';
  }
  function backupJSON(db) {
    return JSON.stringify({ type: 'GymLogBackup', schema: SCHEMA, exportedAt: new Date().toISOString(), data: db }, null, 1);
  }
  // Compact text for pasting into ChatGPT/Claude.
  function summaryText(db, days = 28, today = localDate()) {
    const from = addDays(today, -days + 1);
    const ws = sortedDesc(finished(db)).filter(w => w.date >= from).reverse();
    let out = `GYM LOG ${from} → ${today} (${ws.length} buổi)\n`;
    for (const w of ws) {
      const st = workoutStats(w);
      out += `\n## ${w.date} · ${w.name}` + [durationOf(w) && `${durationOf(w)}′`, num(w.rpe) !== null && `RPE ${w.rpe}`, num(w.sleepH) !== null && `ngủ ${w.sleepH}h`, st.volume && `vol ${st.volume}kg`].filter(Boolean).map(x => ' · ' + x).join('') + '\n';
      if (w.notes) out += `  ghi chú: ${w.notes}\n`;
      for (const it of w.items) {
        const done = it.sets.filter(isDone);
        if (!done.length) continue;
        out += `- ${it.name}: ${done.map(s => (s.warmup ? '(k) ' : '') + describeSet(s, it.type)).join(' | ')}${it.note ? ' — ' + it.note : ''}\n`;
      }
    }
    return out;
  }

  // ---------- import ----------
  function safeId(v, prefix = 'id') {
    const s = String(v == null ? '' : v).replace(/[<>"'`&\\\r\n\0]/g, '_').trim();
    return s || uid(prefix);
  }
  function safeDate(v, fallback) {
    const m = String(v == null ? '' : v).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : (fallback || localDate());
  }
  function parseBackup(raw, seed) {
    if (raw && raw.type === 'GymLogBackup' && raw.data) {
      const d = raw.data;
      if (!Array.isArray(d.workouts) || !Array.isArray(d.exercises)) throw new Error('File backup thiếu dữ liệu.');
      return { kind: 'full', db: normalizeDB(d) };
    }
    if (raw && raw.type === 'FitnessCoachBackup' && raw.data && Array.isArray(raw.data.history)) {
      return { kind: 'legacy', ...importLegacyV4(raw.data, seed) };
    }
    throw new Error('Không nhận ra file. Cần file backup của app này hoặc FitnessCoach_v4_backup_*.json.');
  }
  function normalizeDB(d) {
    const db = Object.assign(emptyDB(), d);
    db.settings = Object.assign(defaultSettings(), d.settings || {});
    db.exercises = Array.isArray(d.exercises) ? d.exercises : [];
    for (const e of db.exercises) if (e && typeof e === 'object') e.id = safeId(e.id, 'x');
    db.templates = Array.isArray(d.templates) ? d.templates : [];
    for (const t of db.templates) {
      if (!t || typeof t !== 'object') continue;
      t.id = safeId(t.id, 't');
      if (Array.isArray(t.items)) {
        for (const it of t.items) if (it && typeof it === 'object' && it.exerciseId != null) it.exerciseId = safeId(it.exerciseId, 'x');
      }
    }
    db.workouts = Array.isArray(d.workouts) ? d.workouts : [];
    for (const w of db.workouts) {
      if (!w || typeof w !== 'object') continue;
      w.id = safeId(w.id, 'w');
      w.date = safeDate(w.date);
      if (w.templateId) w.templateId = safeId(w.templateId, 't');
      if (Array.isArray(w.items)) {
        for (const it of w.items) {
          if (!it || typeof it !== 'object') continue;
          it.id = safeId(it.id, 'i');
          if (it.exerciseId != null) it.exerciseId = safeId(it.exerciseId, 'x');
        }
      }
    }
    db.body = Array.isArray(d.body) ? d.body : [];
    for (const b of db.body) if (b && typeof b === 'object') b.date = safeDate(b.date);
    db.profile = Object.assign({ sex: 'male', heightCm: null, age: null }, d.profile || {});
    db.nutrition = Object.assign({ goal: 'maintain', proteinPerKg: null, days: {} }, d.nutrition || {});
    db.health = Object.assign({ days: {}, sessions: [], lastSync: null }, d.health || {});
    db.schema = SCHEMA;
    return db;
  }
  // Old ChatGPT HTML v4: sets keyed by card index inside a session; cardio used reps=minutes, kg=km, rir=RPE.
  function importLegacyV4(data, seed) {
    const exMap = byId(seed.exercises);
    const tMap = byId(seed.templates);
    const workouts = [];
    const warnings = [];
    const convert = (rec, isDraft) => {
      const t = tMap[rec.session];
      const items = [];
      const keys = Object.keys(rec.sets || {}).map(Number).sort((a, b) => a - b);
      for (const idx of keys) {
        const arr = rec.sets[idx];
        if (!Array.isArray(arr) || !arr.length) continue;
        const exId = `${rec.session}-${idx}`;
        const ex = exMap[exId];
        if (!ex) { warnings.push(`Bỏ qua bài #${idx} của ${rec.session} (${rec.date}) vì không có trong danh mục.`); continue; }
        const target = t && t.items.find(i => i.exerciseId === exId);
        const it = { id: uid('i'), exerciseId: exId, name: ex.name, type: ex.type, note: '', target: target ? { ...target } : { sets: arr.length, rest: 90 }, sets: [] };
        for (const z of arr) {
          const s = { done: true, at: z.at || null };
          if (ex.type === 'cardio') { s.min = num(z.reps); s.km = num(z.kg); s.rpe = num(z.rir); }
          else {
            s.kg = num(z.kg); s.reps = num(z.reps); s.rir = num(z.rir);
            if (z.repsOther !== undefined && z.repsOther !== null) s.repsB = num(z.repsOther);
            if (z.rirOther !== undefined && z.rirOther !== null && z.rirOther !== '') s.rirB = num(z.rirOther);
          }
          it.sets.push(s);
        }
        items.push(it);
      }
      const ts = rec.timestamp || (items[0] && items[0].sets[0] && items[0].sets[0].at) || null;
      return {
        id: rec.id ? 'v4-' + safeId(rec.id, 'w') : uid('w'), status: 'done', templateId: t ? t.id : null, name: (t ? t.name : String(rec.session || '')) + (isDraft ? ' (nháp v4)' : ''),
        date: safeDate(rec.date), startedAt: ts, endedAt: ts, durationMin: num(rec.duration), rpe: num(rec.rpe), sleepH: num(rec.sleep),
        notes: rec.notes || '', items, source: isDraft ? 'v4-draft' : 'v4',
      };
    };
    for (const rec of data.history) workouts.push(convert(rec, false));
    let drafts = 0;
    for (const [k, rec] of Object.entries(data.drafts || {})) {
      if (!rec || !Object.values(rec.sets || {}).some(a => Array.isArray(a) && a.length)) continue;
      const w = convert(rec, true); w.id = 'v4d-' + k.replace(/[^\w-]/g, '_');
      workouts.push(w); drafts++;
    }
    return { workouts, drafts, warnings };
  }
  // Merge imported workouts by id (re-importing the same file never duplicates).
  function mergeWorkouts(db, workouts) {
    const ids = new Set(db.workouts.map(w => w.id));
    let added = 0;
    for (const w of workouts) if (!ids.has(w.id)) { db.workouts.push(w); added++; }
    return added;
  }

  // ---------- health (Health Connect via the Android app) ----------
  // Sleep sessions -> per wake-up date. Overlapping sessions from several writers are de-duplicated.
  function sleepByNight(samples) {
    const sorted = [...(samples || [])].sort((a, b) => (b.hasStageData ? 1 : 0) - (a.hasStageData ? 1 : 0) || (new Date(b.endDate) - new Date(b.startDate)) - (new Date(a.endDate) - new Date(a.startDate)));
    const kept = [];
    for (const s of sorted) {
      const a0 = +new Date(s.startDate), a1 = +new Date(s.endDate);
      if (!(a1 > a0)) continue;
      const dup = kept.some(k => { const b0 = +new Date(k.startDate), b1 = +new Date(k.endDate); return Math.min(a1, b1) - Math.max(a0, b0) > 0.5 * Math.min(a1 - a0, b1 - b0); });
      if (!dup) kept.push(s);
    }
    const out = {};
    const CODE = { deep: 'd', light: 'l', rem: 'r', awake: 'a', inBed: 'a', asleep: 'u' };
    const em = iso => Math.round(new Date(iso).getTime() / 60000); // epoch minutes
    const dur = s => (new Date(s.endDate) - new Date(s.startDate)) / 60000;
    // group by wake-up date; the night = longest session + pieces within 90 min of it (split nights); the rest are naps
    const groups = {};
    for (const s of kept) (groups[localDate(new Date(s.endDate))] = groups[localDate(new Date(s.endDate))] || []).push(s);
    for (const [d, list] of Object.entries(groups)) {
      const main = list.reduce((a, b) => dur(b) > dur(a) ? b : a);
      let night = [main], changed = true;
      while (changed) {
        changed = false;
        for (const s of list) {
          if (night.includes(s)) continue;
          const n0 = Math.min(...night.map(x => +new Date(x.startDate))), n1 = Math.max(...night.map(x => +new Date(x.endDate)));
          const gap = Math.max(+new Date(s.startDate) - n1, n0 - +new Date(s.endDate));
          if (gap <= 90 * 60000) { night.push(s); changed = true; }
        }
      }
      const naps = list.filter(s => !night.includes(s));
      const o = out[d] = { asleepMin: 0, inBedMin: 0, deepMin: 0, remMin: 0, lightMin: 0, awakeMin: 0, start: main.startDate, end: main.endDate, sessions: night.length, seg: [],
        napMin: Math.round(naps.reduce((a, s) => a + dur(s), 0)), naps: naps.map(s => [em(s.startDate), em(s.endDate)]) };
      for (const s of night) {
        if (s.stages && s.stages.length) for (const st of s.stages) { if (st.startDate && st.endDate) o.seg.push([em(st.startDate), em(st.endDate), CODE[st.stage] || 'u']); }
        else o.seg.push([em(s.startDate), em(s.endDate), 'u']);
        if (s.startDate < o.start) o.start = s.startDate;
        if (s.endDate > o.end) o.end = s.endDate;
        o.inBedMin += dur(s);
        if (s.stages && s.stages.length) {
          for (const st of s.stages) {
            const m = st.durationMinutes || 0;
            if (st.stage === 'awake' || st.stage === 'inBed') o.awakeMin += m;
            else { o.asleepMin += m; if (st.stage === 'deep') o.deepMin += m; else if (st.stage === 'rem') o.remMin += m; else if (st.stage === 'light') o.lightMin += m; }
          }
        } else o.asleepMin += dur(s);
      }
    }
    return out;
  }
  const median = a => { const s = a.filter(x => x !== null && x !== undefined && Number.isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // raw = { sleep, steps, activeKcal, totalKcal, restHr, hrv, weight, workouts } as returned by the plugin.
  function ingestHealth(db, raw, nowIso = new Date().toISOString()) {
    const H = db.health || (db.health = { days: {}, sessions: [], lastSync: null });
    const day = d => H.days[d] || (H.days[d] = {});
    const nights = sleepByNight(raw.sleep);
    for (const [d, n] of Object.entries(nights)) {
      const cur = day(d).sleep;
      if (cur && cur.src === 'mi') {
        const hasStages = n.seg.some(x => x[2] !== 'u'), curStages = cur.seg && cur.seg.some(x => x[2] !== 'u');
        const a0 = Math.round(new Date(cur.start) / 60000), a1 = Math.round(new Date(cur.end) / 60000);
        if (hasStages && !curStages) {
          const clip = n.seg.filter(x => Math.min(x[1], a1) - Math.max(x[0], a0) > 0).map(x => [Math.max(x[0], a0), Math.min(x[1], a1), x[2]]);
          if (clip.length) { cur.seg = clip; cur.segSrc = 'hc'; }
        }
        continue;
      }
      day(d).sleep = { h: round1(n.asleepMin / 60), inBedH: round1(n.inBedMin / 60), deepMin: Math.round(n.deepMin), remMin: Math.round(n.remMin), lightMin: Math.round(n.lightMin), awakeMin: Math.round(n.awakeMin), start: n.start, end: n.end, seg: n.seg.sort((a, b) => a[0] - b[0]), napMin: n.napMin || 0, naps: n.naps || [] };
    }
    const agg = (arr, key) => { for (const s of arr || []) { const v = s.value; if (v === null || v === undefined || !Number.isFinite(v)) continue; const o = day(localDate(new Date(s.startDate))); if (o.actSrc === 'mi') continue; o[key] = Math.round(v); } };
    agg(raw.steps, 'steps'); agg(raw.activeKcal, 'activeKcal');
    // total calories arrive as records: sum them per local day (only days actually covered are overwritten)
    const tk = {};
    for (const s of raw.totalKcal || []) if (Number.isFinite(s.value)) { const d = localDate(new Date(s.startDate)); tk[d] = (tk[d] || 0) + s.value; }
    for (const [d, v] of Object.entries(tk)) day(d).totalKcal = Math.round(v);
    // hourly heart rate [min, max, avg] and hourly steps, keyed by local hour
    for (const s of raw.hrHourly || []) {
      const v = s.values || {}; if (!Number.isFinite(v.max)) continue;
      const t = new Date(s.startDate), o = day(localDate(t));
      if (o.hrSrc === 'mi') continue;
      (o.hrH = o.hrH || {})[t.getHours()] = [Math.round(v.min), Math.round(v.max), Math.round(v.average)];
    }
    for (const o of Object.values(H.days)) if (o.hrH) {
      const hs = Object.values(o.hrH); o.hrMin = Math.min(...hs.map(x => x[0])); o.hrMax = Math.max(...hs.map(x => x[1]));
      if ((!o.restHr || o.restHrEst) && hs.length >= 6) { o.restHr = Math.min(...hs.map(x => x[2])); o.restHrEst = true; }
    }
    for (const s of raw.stepsHourly || []) {
      if (!Number.isFinite(s.value) || !s.value) continue;
      const t = new Date(s.startDate), o = day(localDate(t));
      (o.stepsH = o.stepsH || {})[t.getHours()] = Math.round(s.value);
    }
    const perDay = (arr, key, fn) => {
      const g = {};
      for (const s of arr || []) { const d = localDate(new Date(s.startDate)); (g[d] = g[d] || []).push(s.value); }
      for (const [d, vs] of Object.entries(g)) day(d)[key] = fn(vs);
    };
    perDay(raw.restHr, 'restHrHc', vs => Math.round(Math.min(...vs)));
    for (const o of Object.values(H.days)) if (o.restHrHc && o.restSrc !== 'mi') o.restHr = o.restHrHc;
    perDay(raw.hrv, 'hrv', vs => Math.round(vs.reduce((a, b) => a + b, 0) / vs.length));
    for (const s of raw.weight || []) {
      const d = localDate(new Date(s.startDate)), kg = round1(s.value);
      const cur = db.body.find(b => b.date === d);
      if (!cur) db.body.push({ date: d, kg, src: 'hc' });
      else if (cur.src === 'hc') cur.kg = kg; // never overwrite a manual entry
    }
    for (const w of raw.workouts || []) {
      const w0 = +new Date(w.startDate), w1 = +new Date(w.endDate);
      const mi = H.sessions.find(x => x.src === 'mi' && Math.min(w1, +new Date(x.end)) - Math.max(w0, +new Date(x.start)) >= 0.5 * Math.max(1, w1 - w0));
      if (mi) { if (!mi.hr && w.hrSeries && w.hrSeries.length) mi.hr = w.hrSeries; continue; }
      const id = w.platformId || w.startDate;
      const rec = {
        id, type: w.workoutType, start: w.startDate, end: w.endDate, durationMin: Math.round((w.duration || 0) / 60),
        kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned) : null, km: w.totalDistance ? round1(w.totalDistance / 1000) : null,
        avgHr: w.avgHr || null, maxHr: w.maxHr || null, source: w.sourceName || w.sourceId || '',
      };
      if (w.hrSeries && w.hrSeries.length) rec.hr = w.hrSeries;
      const i = H.sessions.findIndex(x => x.id === id);
      if (i >= 0) H.sessions[i] = Object.assign(H.sessions[i], rec); else H.sessions.push(rec);
    }
    H.sessions.sort((a, b) => a.start.localeCompare(b.start));
    let matched = 0;
    for (const w of finished(db)) if (fillFromHealth(db, w)) matched++;
    H.lastSync = nowIso;
    return { nights: Object.keys(nights).length, sessions: (raw.workouts || []).length, matched };
  }
  // Watch session that overlaps a logged workout (by time, or same date if the log has no times).
  function matchSession(db, w) {
    const ss = (db.health && db.health.sessions) || [];
    if (w.startedAt && w.endedAt && w.endedAt > w.startedAt) {
      const a0 = +new Date(w.startedAt), a1 = +new Date(w.endedAt);
      let best = null, bestOv = 0;
      for (const s of ss) { const ov = Math.min(a1, +new Date(s.end)) - Math.max(a0, +new Date(s.start)); if (ov > bestOv) { bestOv = ov; best = s; } }
      if (best) return best;
    }
    const same = ss.filter(s => localDate(new Date(s.start)) === w.date);
    return same.length === 1 ? same[0] : null;
  }
  function fillFromHealth(db, w) {
    let changed = false;
    const s = matchSession(db, w);
    if (s) {
      if (num(w.avgHr) === null && s.avgHr) { w.avgHr = s.avgHr; changed = true; }
      if (num(w.kcal) === null && s.kcal) { w.kcal = s.kcal; changed = true; }
      if (s.maxHr && num(w.maxHr) === null) { w.maxHr = s.maxHr; changed = true; }
      w.hcSessionId = s.id;
    }
    const d = db.health && db.health.days[w.date];
    if (num(w.sleepH) === null && d && d.sleep) { w.sleepH = d.sleep.h; changed = true; }
    return changed;
  }
  // Recovery signal for a date: last night's sleep + resting HR / HRV against a 14-day baseline.
  function readiness(db, date = localDate()) {
    const days = (db.health && db.health.days) || {};
    const d = days[date] || {};
    const prev = [...Array(14)].map((_, i) => days[addDays(date, -i - 1)] || {});
    const realRest = x => (x.restHrEst ? null : x.restHr);
    const rBase = median(prev.map(realRest)), hBase = median(prev.map(x => x.hrv));
    const sleepH = d.sleep ? d.sleep.h : null;
    const rhrDelta = realRest(d) && rBase ? Math.round(d.restHr - rBase) : null;
    const hrvDelta = d.hrv && hBase ? Math.round((d.hrv - hBase) / hBase * 100) : null;
    if (sleepH === null && rhrDelta === null && hrvDelta === null) return null;
    let score = 0; const why = [];
    if (sleepH !== null) { if (sleepH < 6) { score -= 2; why.push(`ngủ ${sleepH}h`); } else if (sleepH < 7) { score -= 1; why.push(`ngủ ${sleepH}h`); } else why.push(`ngủ ${sleepH}h`); }
    if (rhrDelta !== null) { if (rhrDelta >= 7) { score -= 2; why.push(`nhịp tim nghỉ +${rhrDelta}`); } else if (rhrDelta >= 4) { score -= 1; why.push(`nhịp tim nghỉ +${rhrDelta}`); } }
    if (hrvDelta !== null && hrvDelta <= -20) { score -= 1; why.push(`HRV ${hrvDelta}%`); }
    const sScore = d.sleep && d.sleep.score;
    if (sScore) { if (sScore < 60) { score -= 1; why.push(`điểm ngủ ${sScore}`); } else why.push(`điểm ngủ ${sScore}`); }
    return { level: score <= -2 ? 'low' : score < 0 ? 'mid' : 'good', sleepScore: sScore || null, sleepH, restHr: d.restHr || null, rhrDelta, hrv: d.hrv || null, hrvDelta, why, deepMin: d.sleep ? d.sleep.deepMin : null };
  }

  // ---------- Mi Fitness cloud (Xiaomi account) ----------
  // Daily report rows: `time` is UTC midnight of the local date, `value` a JSON string.
  const miDay = t => new Date(t * 1000).toISOString().slice(0, 10);
  const miJson = v => { if (v && typeof v === 'object') return v; try { return JSON.parse(v || '{}'); } catch (e) { return {}; } };
  const ISO = s => new Date(s * 1000).toISOString();
  const MI_STAGE = { 2: 'd', 3: 'l', 4: 'r', 5: 'a' };
  // data = { sleepDaily, sleepRaw, hrDaily, hrRaw, restRaw, stepsDaily, sports } as served by the cloud
  function ingestMiCloud(db, data, nowIso = new Date().toISOString()) {
    const H = db.health || (db.health = { days: {}, sessions: [], lastSync: null });
    const day = d => H.days[d] || (H.days[d] = {});
    const live = rows => (rows || []).filter(r => r && !r.deleted);
    // raw sleep sessions carry the stage timeline. Their bed/wake times need not equal the daily report's
    // (the device may split a night or shift it by a few minutes), so stages are gathered by time overlap.
    const rawSleep = [];
    for (const r of live(data.sleepRaw)) {
      const v = miJson(r.value);
      const items = Array.isArray(v.items) ? v.items.filter(i => i && i.start_time && i.end_time > i.start_time) : [];
      if (!items.length) continue;
      const b = v.bedtime || items[0].start_time, w = v.wake_up_time || items[items.length - 1].end_time;
      rawSleep.push({ b, w, items, breath: v.avg_breath || null });
    }
    const stagesFor = (b, w) => {
      const hits = rawSleep.filter(x => Math.min(w, x.w) - Math.max(b, x.b) > 0).sort((x, y) => y.items.length - x.items.length);
      const out = [];
      for (const h of hits) for (const i of h.items) {
        const s0 = Math.max(i.start_time, b), s1 = Math.min(i.end_time, w);
        if (s1 <= s0) continue;
        if (out.some(o => Math.min(o[1], s1) - Math.max(o[0], s0) > 30)) continue; // same stretch from another copy
        out.push([s0, s1, MI_STAGE[i.state] || 'u']);
      }
      out.sort((x, y) => x[0] - y[0]);
      return { seg: out.map(o => [Math.round(o[0] / 60), Math.round(o[1] / 60), o[2]]), breath: (hits[0] && hits[0].breath) || null };
    };
    let nights = 0;
    for (const r of live(data.sleepDaily)) {
      const v = miJson(r.value), segs = (v.segment_details || []).filter(s => s.bedtime && s.wake_up_time);
      if (!segs.length) continue;
      const main = segs.reduce((a, b) => (b.duration || 0) > (a.duration || 0) ? b : a);
      const naps = segs.filter(s => s !== main);
      const found = stagesFor(main.bedtime, main.wake_up_time);
      const prev = day(miDay(r.time)).sleep;
      const st = found.seg.length ? found : null;
      // keep stages from an earlier sync when this window brought none for the same night
      const b0 = Math.round(main.bedtime / 60), b1 = Math.round(main.wake_up_time / 60);
      const prevOk = prev && prev.seg && prev.seg.some(x => x[2] !== 'u') && prev.seg.some(x => Math.min(x[1], b1) - Math.max(x[0], b0) > 0);
      const seg = st ? st.seg : prevOk ? prev.seg : [[b0, b1, 'u']];
      const segSrc = st ? 'mi' : prevOk ? (prev.segSrc || (prev.src === 'mi' ? 'mi' : 'hc')) : null;
      day(miDay(r.time)).sleep = {
        h: round1((main.duration || 0) / 60), inBedH: round1((main.wake_up_time - main.bedtime) / 3600),
        deepMin: main.sleep_deep_duration || 0, lightMin: main.sleep_light_duration || 0, remMin: main.sleep_rem_duration || 0, awakeMin: main.sleep_awake_duration || 0,
        start: ISO(main.bedtime), end: ISO(main.wake_up_time), seg,
        napMin: naps.reduce((a, s) => a + (s.duration || 0), 0), naps: naps.map(s => [Math.round(s.bedtime / 60), Math.round(s.wake_up_time / 60)]),
        score: v.sleep_score || null, avgHr: main.avg_hr || null, minHr: main.min_hr || null, spo2: v.avg_spo2 || null, breath: st ? st.breath : (prev && prev.breath) || null, awakeCount: main.awake_count ?? null, src: 'mi', segSrc,
      };
      nights++;
    }
    for (const r of live(data.hrDaily)) {
      const v = miJson(r.value), o = day(miDay(r.time));
      if (v.avg_rhr) { o.restHr = v.avg_rhr; o.restHrEst = false; o.restSrc = 'mi'; }
      if (v.min_hr) o.hrMin = v.min_hr;
      if (v.max_hr) o.hrMax = v.max_hr;
      if (v.avg_hr) o.hrAvg = v.avg_hr;
      const z = [v.warm_up_hr_zone_duration, v.fat_burning_hr_zone_duration, v.aerobic_hr_zone_duration, v.anaerobic_hr_zone_duration, v.extreme_hr_zone_duration];
      if (z.some(x => x)) o.hrZonesMin = z.map(x => Math.round((x || 0) / 60));
    }
    for (const r of live(data.restRaw)) {
      const v = miJson(r.value);
      const dt = v.date_time || r.time;
      if (v.bpm && dt) {
        const o = day(localDate(new Date(dt > 1e11 ? dt : dt * 1000)));
        if (!o.restHr || o.restSrc !== 'mi') { o.restHr = v.bpm; o.restHrEst = false; o.restSrc = 'mi'; }
      }
    }
    // raw HR (per minute) -> hourly [min, max, avg] in local time
    const hours = {};
    const hrPts = [];
    for (const r of live(data.hrRaw)) {
      const v = miJson(r.value); if (!v.bpm || !v.time) continue;
      hrPts.push([v.time, v.bpm]);
      const t = new Date(v.time * 1000), k = localDate(t) + '|' + t.getHours();
      (hours[k] = hours[k] || []).push(v.bpm);
    }
    for (const [k, vs] of Object.entries(hours)) {
      const [d, hr] = k.split('|'), o = day(d);
      if (o.hrSrc !== 'mi') { o.hrH = {}; o.hrSrc = 'mi'; }
      o.hrH[hr] = [Math.min(...vs), Math.max(...vs), Math.round(vs.reduce((a, b) => a + b, 0) / vs.length)];
    }
    for (const o of Object.values(H.days)) if (o.hrH && !o.hrMin) { const hs = Object.values(o.hrH); o.hrMin = Math.min(...hs.map(x => x[0])); o.hrMax = Math.max(...hs.map(x => x[1])); }
    for (const r of live(data.stepsDaily)) {
      const v = miJson(r.value), o = day(miDay(r.time));
      o.actSrc = 'mi';
      if (v.steps !== undefined) o.steps = v.steps;
      if (v.calories !== undefined) o.activeKcal = v.calories;
      if (v.distance !== undefined) o.distanceKm = round1(v.distance / 1000);
    }
    // SpO2: daily report first, raw readings fill days without one
    for (const r of live(data.spo2Daily)) {
      const v = miJson(r.value); if (!v.avg_spo2) continue;
      day(miDay(r.time)).spo2 = { avg: v.avg_spo2, min: v.min_spo2 || null, max: v.max_spo2 || null };
    }
    const spoDays = {};
    for (const r of live(data.spo2Raw)) { const v = miJson(r.value); if (!v.spo2 || !v.time) continue; (spoDays[localDate(new Date(v.time * 1000))] = spoDays[localDate(new Date(v.time * 1000))] || []).push(v.spo2); }
    for (const [d, vs] of Object.entries(spoDays)) { const o = day(d); if (!o.spo2) o.spo2 = { avg: Math.round(vs.reduce((a, b) => a + b, 0) / vs.length), min: Math.min(...vs), max: Math.max(...vs), n: vs.length }; }
    // workouts recorded on the watch
    hrPts.sort((a, b) => a[0] - b[0]);
    let sessions = 0;
    for (const r of live(data.sports)) {
      const v = miJson(r.value); if (!v.start_time || !v.end_time) continue;
      const id = 'mi-' + (r.sid || '') + '-' + v.start_time;
      const dist = num(v.distance);
      const rec = {
        id, src: 'mi', type: 'mi:' + v.sport_type, sportType: v.sport_type, start: ISO(v.start_time), end: ISO(v.end_time),
        durationMin: Math.round((v.duration || (v.end_time - v.start_time)) / 60), kcal: v.calories || v.total_cal || null,
        km: dist && dist > 0 ? round1(dist / 1000) : null,
        avgHr: v.avg_hrm || null, maxHr: v.max_hrm || null, minHr: v.min_hrm || null,
        zonesMin: [v.hrm_warm_up_duration, v.hrm_fat_burning_duration, v.hrm_aerobic_duration, v.hrm_anaerobic_duration, v.hrm_extreme_duration].map(x => round1((x || 0) / 60)),
        trainEffect: v.train_effect ?? null, anaerobicEffect: v.anaerobic_train_effect ?? null, trainLoad: v.train_load ?? null, recoverH: v.recover_time ?? null, source: 'Mi Fitness',
      };
      const series = hrPts.filter(p => p[0] >= v.start_time && p[0] <= v.end_time).map(p => [p[0] - v.start_time, p[1]]);
      const old = H.sessions.find(x => x.id === id);
      if (series.length > 1) rec.hr = series; else if (old && old.hr) rec.hr = old.hr;
      // drop a Health Connect copy of the same workout
      const a0 = v.start_time * 1000, a1 = v.end_time * 1000;
      H.sessions = H.sessions.filter(x => x.id === id || x.src === 'mi' || Math.min(a1, +new Date(x.end)) - Math.max(a0, +new Date(x.start)) < 0.5 * (a1 - a0) || (rec.hr || (rec.hr = x.hr), false));
      const i = H.sessions.findIndex(x => x.id === id);
      if (i >= 0) H.sessions[i] = Object.assign(H.sessions[i], rec); else H.sessions.push(rec);
      sessions++;
    }
    H.sessions.sort((a, b) => a.start.localeCompare(b.start));
    let matched = 0;
    for (const w of finished(db)) if (fillFromHealth(db, w)) matched++;
    H.miSync = nowIso;
    return { nights, sessions, matched, hrPoints: hrPts.length };
  }

  // Heart-rate zones as % of max HR (warm-up 50–60, fat burn 60–70, aerobic 70–80, anaerobic 80–90, max 90+).
  const HR_ZONES = [['Khởi động', 0.5], ['Đốt mỡ', 0.6], ['Aerobic', 0.7], ['Anaerobic', 0.8], ['Tối đa', 0.9]];
  function maxHrFor(db) { const a = db.profile && db.profile.age; return a ? Math.round(208 - 0.7 * a) : 190; }
  function zoneOf(bpm, maxHr) { const p = bpm / maxHr; let z = -1; HR_ZONES.forEach(([, lo], i) => { if (p >= lo) z = i; }); return z; }
  // series: [[sec, bpm]...] -> minutes spent in each zone (index 0..4); time below zone 1 is ignored
  function zoneMinutes(series, maxHr) {
    const out = [0, 0, 0, 0, 0];
    for (let i = 0; i < series.length; i++) {
      const dt = i + 1 < series.length ? Math.min(120, series[i + 1][0] - series[i][0]) : 30;
      const z = zoneOf(series[i][1], maxHr);
      if (z >= 0) out[z] += dt / 60;
    }
    return out.map(m => Math.round(m * 10) / 10);
  }

  // ---------- Watch session RPE, sport mapping, unmatched discovery, cardio autofill & 1-tap import ----------
  const WATCH_SPORT_LABELS = {
    run: { vi: 'Chạy bộ', en: 'Running' },
    walk: { vi: 'Đi bộ', en: 'Walking' },
    cycle: { vi: 'Đạp xe', en: 'Cycling' },
    rope: { vi: 'Nhảy dây', en: 'Jump Rope' },
    swim: { vi: 'Bơi lội', en: 'Swimming' },
    row: { vi: 'Chèo thuyền', en: 'Rowing' },
    elliptical: { vi: 'Elliptical', en: 'Elliptical' },
    stairs: { vi: 'Leo cầu thang', en: 'Stair Climbing' },
    boxing: { vi: 'Boxing', en: 'Boxing' },
    mobility: { vi: 'Yoga / Mobility', en: 'Yoga / Mobility' },
    hiit: { vi: 'HIIT', en: 'HIIT' },
    strength: { vi: 'Tập tạ', en: 'Strength' },
    freestyle: { vi: 'Tập tự do', en: 'Freestyle' },
    other: { vi: 'Vận động', en: 'Workout' },
  };
  const MI_SPORT_CODE_MAP = {
    1: 'run',
    2: 'walk',
    3: 'run',
    4: 'cycle',
    5: 'walk',
    6: 'run',
    7: 'cycle',
    8: 'freestyle',
    9: 'swim',
    10: 'swim',
    11: 'elliptical',
    12: 'mobility',
    13: 'row',
    14: 'rope',
    15: 'hiit',
    16: 'hiit',
    17: 'walk',
    21: 'rope',
    320: 'freestyle',
  };
  const WATCH_SPORT_RULES = [
    ['rope', /jump[\s_-]*rope|rope[\s_-]*skip|skipping|\brope\b|nhảy\s*dây/i],
    ['run', /run|treadmill|jog|marathon|trackandfield|chạy/i],
    ['walk', /walk|hik|mountaineer|trek|đi\s*bộ/i],
    ['cycle', /cycl|bik|spin|biking|đạp\s*xe/i],
    ['swim', /swim|pool|open[\s_-]*water|bơi/i],
    ['row', /\brow(ing)?\b|chèo\s*thuyền/i],
    ['elliptical', /elliptical/i],
    ['stairs', /stair|step[\s_-]*train|climb/i],
    ['boxing', /box|kickbox|martial/i],
    ['mobility', /yoga|pilates|stretch|flexib|mobil|cooldown|recovery|mindandbody|tai[\s_-]*chi/i],
    ['hiit', /hiit|high[\s_-]*intensity|circuit|cross[\s_-]*train|burpee/i],
    ['strength', /strength|weightlift|gymnastics|core[\s_-]*train/i],
    ['freestyle', /free[\s_-]*style|free[\s_-]*train|mixed[\s_-]*cardio|cardio|workout|other/i],
  ];

  function watchSportKey(session) {
    if (!session || typeof session !== 'object') return 'other';
    const rawCode = session.sportType !== undefined && session.sportType !== null
      ? session.sportType
      : (typeof session.type === 'string' && /^mi:\d+$/i.test(session.type) ? Number(session.type.slice(3)) : null);
    if (typeof rawCode === 'number' && Number.isFinite(rawCode) && MI_SPORT_CODE_MAP[rawCode]) {
      return MI_SPORT_CODE_MAP[rawCode];
    }
    if (typeof rawCode === 'string' && /^\d+$/.test(rawCode.trim()) && MI_SPORT_CODE_MAP[Number(rawCode.trim())]) {
      return MI_SPORT_CODE_MAP[Number(rawCode.trim())];
    }
    const rawStr = [session.workoutType, typeof session.sportType === 'string' ? session.sportType : '', session.type]
      .filter(Boolean)
      .map(s => String(s).replace(/^mi:/i, ''))
      .join(' ');
    for (const [key, re] of WATCH_SPORT_RULES) {
      if (re.test(rawStr)) return key;
    }
    return 'other';
  }

  function watchSportLabel(session, lang = 'vi') {
    const key = watchSportKey(session);
    const entry = WATCH_SPORT_LABELS[key] || WATCH_SPORT_LABELS.other;
    return lang === 'en' ? entry.en : entry.vi;
  }

  // Deterministic 1–10 RPE in 0.5 steps from Xiaomi trainEffect when present, else HR zones / avgHr / maxHr; null if no HR.
  function estimateWatchSessionRpe(session, maxHr) {
    if (!session || typeof session !== 'object') return null;
    const clampHalf = v => Math.min(10, Math.max(1, Math.round(v * 2) / 2));
    const userMax = (num(maxHr) && num(maxHr) > 60) ? num(maxHr) : 190;

    const ae = num(session.trainEffect);
    const an = num(session.anaerobicEffect);
    const te = Math.max(ae && ae > 0 ? ae : 0, an && an > 0 ? an : 0);
    if (te > 0) {
      return clampHalf(2 + te * 1.6);
    }

    const ZONE_RPE = [3.0, 4.5, 6.5, 8.0, 9.5];
    let zones = null;
    if (Array.isArray(session.zonesMin) && session.zonesMin.length >= 5) {
      const sum = session.zonesMin.slice(0, 5).reduce((a, v) => a + (num(v) > 0 ? num(v) : 0), 0);
      if (sum > 0) zones = session.zonesMin.slice(0, 5).map(v => (num(v) > 0 ? num(v) : 0));
    }
    if (!zones && Array.isArray(session.hr) && session.hr.length > 0) {
      const validHr = session.hr.filter(p => Array.isArray(p) && num(p[1]) > 0);
      if (validHr.length > 0) {
        const zm = zoneMinutes(validHr, userMax);
        const sum = zm.reduce((a, v) => a + v, 0);
        if (sum > 0) zones = zm;
      }
    }
    if (zones) {
      const total = zones.reduce((a, v) => a + v, 0);
      if (total > 0) {
        const weighted = zones.reduce((a, v, i) => a + v * ZONE_RPE[i], 0) / total;
        return clampHalf(weighted);
      }
    }

    let avgHr = num(session.avgHr);
    if (!(avgHr > 0) && Array.isArray(session.hr) && session.hr.length > 0) {
      const bpms = session.hr.map(p => (Array.isArray(p) ? num(p[1]) : null)).filter(v => v > 0);
      if (bpms.length) avgHr = bpms.reduce((a, b) => a + b, 0) / bpms.length;
    }
    if (avgHr > 0) {
      const pct = avgHr / userMax;
      return clampHalf(1 + (pct - 0.40) * 16);
    }
    return null;
  }

  const CARDIO_SPORT_MATCHERS = {
    run: { ids: ['crd-zone2-run', 'crd-tempo-run', 'crd-shuttle-run'], re: /\brun|chạy/i, fallback: ['cardio-0'] },
    walk: { ids: ['crd-brisk-walk', 'crd-incline-walk'], re: /\bwalk|đi\s*bộ|hik/i, fallback: ['cardio-0'] },
    cycle: { ids: ['crd-stationary-bike', 'crd-air-bike-hiit'], re: /\bbike|cycl|đạp\s*xe/i, fallback: ['cardio-0'] },
    rope: { ids: ['cardio-1', 'crd-battle-ropes'], re: /jump\s*rope|nhảy\s*dây|skipping/i, fallback: ['cardio-1', 'cardio-0'] },
    swim: { ids: ['crd-swimming'], re: /\bswim|bơi/i, fallback: ['cardio-0'] },
    row: { ids: ['crd-rowing-erg'], re: /\brow|chèo\s*thuyền/i, fallback: ['cardio-0'] },
    elliptical: { ids: ['crd-elliptical'], re: /elliptical|trượt\s*tuyết/i, fallback: ['cardio-0'] },
    stairs: { ids: ['crd-stair-climber'], re: /stair|cầu\s*thang/i, fallback: ['cardio-0'] },
    boxing: { ids: ['crd-shadow-boxing'], re: /box|đấm/i, fallback: ['strength-c-4', 'cardio-0'] },
    mobility: { ids: ['cardio-2'], re: /mobility|yoga|giãn|stretch/i, fallback: ['cardio-2', 'cardio-0'] },
    hiit: { ids: ['strength-c-4', 'crd-burpee-emom'], re: /circuit|hiit|burpee|emom/i, fallback: ['strength-c-4', 'cardio-0'] },
    freestyle: { ids: ['strength-c-4'], re: /circuit|freestyle|tự\s*do/i, fallback: ['strength-c-4', 'cardio-0'] },
    strength: { ids: ['strength-c-4'], re: /circuit|cardio/i, fallback: ['strength-c-4', 'cardio-0'] },
    other: { ids: [], re: /run|cardio/i, fallback: ['cardio-0', 'strength-c-4'] },
  };

  function mapWatchSportToExercise(db, session) {
    const cardios = (db && Array.isArray(db.exercises) ? db.exercises : []).filter(e => e && e.type === 'cardio');
    if (!cardios.length) return null;
    const key = watchSportKey(session);
    const rule = CARDIO_SPORT_MATCHERS[key] || CARDIO_SPORT_MATCHERS.other;
    const byExId = id => cardios.find(e => e.id === id) || null;
    for (const id of rule.ids) { const hit = byExId(id); if (hit) return hit; }
    if (rule.re) {
      const hit = cardios.find(e => rule.re.test(`${e.name || ''} ${e.nameEn || ''}`));
      if (hit) return hit;
    }
    for (const id of rule.fallback) { const hit = byExId(id); if (hit) return hit; }
    return byExId('cardio-0') || cardios[0];
  }

  function sessionDurationMin(session) {
    if (!session) return null;
    const d = num(session.durationMin);
    if (d !== null && d > 0) return Math.round(d);
    if (session.start && session.end) {
      const diff = (+new Date(session.end) - +new Date(session.start)) / 60000;
      if (Number.isFinite(diff) && diff > 0) return Math.max(1, Math.round(diff));
    }
    return null;
  }

  function linkedWorkoutForSession(db, session, excludeWorkoutId) {
    if (!db || !Array.isArray(db.workouts) || !session) return null;
    const byIdMatch = db.workouts.find(w => w && w.id !== excludeWorkoutId && w.hcSessionId && w.hcSessionId === session.id);
    if (byIdMatch) return byIdMatch;
    const s0 = session.start ? +new Date(session.start) : NaN;
    const s1 = session.end ? +new Date(session.end) : NaN;
    if (!(s1 > s0)) return null;
    for (const w of db.workouts) {
      if (!w || w.id === excludeWorkoutId) continue;
      if (!w.startedAt || !w.endedAt) continue;
      const w0 = +new Date(w.startedAt), w1 = +new Date(w.endedAt);
      if (w1 > w0 && Math.min(w1, s1) - Math.max(w0, s0) > 0) return w;
    }
    return null;
  }

  function unmatchedWatchSessions(db, opts = {}) {
    const ss = (db && db.health && Array.isArray(db.health.sessions)) ? db.health.sessions : [];
    const o = opts || {};
    const fromDate = o.from || (o.days ? addDays(o.today || localDate(), -(o.days - 1)) : null);
    const toDate = o.to || (o.days ? (o.today || localDate()) : null);
    const out = [];
    for (const s of ss) {
      if (!s || !s.start) continue;
      const t = new Date(s.start);
      if (Number.isNaN(t.getTime())) continue;
      const d = localDate(t);
      if (o.date && d !== o.date) continue;
      if (fromDate && d < fromDate) continue;
      if (toDate && d > toDate) continue;
      if (linkedWorkoutForSession(db, s, o.excludeWorkoutId)) continue;
      out.push(s);
    }
    out.sort((a, b) => String(b.start).localeCompare(String(a.start)));
    return o.limit ? out.slice(0, o.limit) : out;
  }

  function autofillCardioItemFromSession(db, workout, itemIndex, sessionId) {
    if (!db || !workout || !Array.isArray(workout.items)) return null;
    const it = workout.items[itemIndex];
    if (!it || it.type !== 'cardio') return null;
    const ss = (db.health && Array.isArray(db.health.sessions)) ? db.health.sessions : [];
    const session = sessionId
      ? ss.find(s => s && s.id === sessionId)
      : unmatchedWatchSessions(db, { date: workout.date, excludeWorkoutId: workout.id })[0];
    if (!session) return null;
    if (!Array.isArray(it.sets) || !it.sets.length) it.sets = [{ done: false }];
    let setIndex = it.sets.findIndex(s => s && !s.done);
    if (setIndex < 0) setIndex = 0;
    const set = it.sets[setIndex];
    const min = sessionDurationMin(session);
    const rawKm = num(session.km);
    const km = rawKm !== null && rawKm > 0 ? round1(rawKm) : null;
    const rpe = estimateWatchSessionRpe(session, maxHrFor(db));
    if (min !== null) set.min = min;
    if (km !== null) set.km = km;
    if (rpe !== null) set.rpe = rpe;
    workout.hcSessionId = session.id;
    if (num(workout.avgHr) === null && session.avgHr) workout.avgHr = session.avgHr;
    if (num(workout.maxHr) === null && session.maxHr) workout.maxHr = session.maxHr;
    if (num(workout.kcal) === null && session.kcal) workout.kcal = session.kcal;
    bumpRev(db);
    return { workout, item: it, set, setIndex, session, min, km, rpe };
  }

  function createCardioWorkoutFromWatch(db, sessionId) {
    if (!db || !Array.isArray(db.workouts)) return null;
    const ss = (db.health && Array.isArray(db.health.sessions)) ? db.health.sessions : [];
    const session = ss.find(s => s && s.id === sessionId);
    if (!session || !session.start) return null;
    const existing = linkedWorkoutForSession(db, session);
    if (existing) {
      if (!existing.hcSessionId) existing.hcSessionId = session.id;
      return existing;
    }
    const date = localDate(new Date(session.start));
    const lang = (db.settings && db.settings.lang === 'en') ? 'en' : 'vi';
    const sportLbl = watchSportLabel(session, lang);
    const ex = mapWatchSportToExercise(db, session) || { id: 'cardio-watch', name: sportLbl, type: 'cardio' };
    const durMin = sessionDurationMin(session);
    const rawKm = num(session.km);
    const kmVal = rawKm !== null && rawKm > 0 ? round1(rawKm) : null;
    const estRpe = estimateWatchSessionRpe(session, maxHrFor(db));
    const dayHealth = db.health && db.health.days && db.health.days[date];
    const sleepH = (dayHealth && dayHealth.sleep && num(dayHealth.sleep.h) !== null) ? dayHealth.sleep.h : null;
    const item = newItem(db, ex, { sets: 1, repLow: null, repHigh: null, rest: 90 });
    const cardioSet = { done: true, at: session.end || session.start };
    if (durMin !== null) cardioSet.min = durMin;
    if (kmVal !== null) cardioSet.km = kmVal;
    if (estRpe !== null) cardioSet.rpe = estRpe;
    item.sets = [cardioSet];
    const hasCardioTpl = Array.isArray(db.templates) && db.templates.some(t => t && t.id === 'cardio');
    const workout = {
      id: safeId('wc-' + session.id, 'w'),
      status: 'done',
      templateId: hasCardioTpl ? 'cardio' : null,
      name: /cardio/i.test(sportLbl) ? sportLbl : `Cardio · ${sportLbl}`,
      date,
      startedAt: session.start,
      endedAt: session.end || session.start,
      durationMin: durMin,
      rpe: estRpe,
      sleepH,
      avgHr: num(session.avgHr),
      maxHr: num(session.maxHr),
      kcal: num(session.kcal),
      hcSessionId: session.id,
      source: session.src === 'mi' ? 'mi-watch' : 'hc-watch',
      notes: '',
      items: [item],
    };
    db.workouts.push(workout);
    bumpRev(db);
    return workout;
  }

  // ---------- nutrition ----------
  const GOALS = { cut: { label: 'Giảm mỡ', kcal: -400, protein: 2.0 }, maintain: { label: 'Duy trì', kcal: 0, protein: 1.8 }, bulk: { label: 'Tăng cơ', kcal: 250, protein: 1.8 } };
  function latestWeight(db, date = localDate()) {
    const b = [...db.body].filter(x => x.date <= date).sort((x, y) => x.date.localeCompare(y.date));
    return b.length ? b[b.length - 1].kg : null;
  }
  function bmr(profile, kg) {
    const p = profile || {};
    if (!kg || !p.heightCm || !p.age) return null;
    return Math.round(10 * kg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : 5));
  }
  // Energy expenditure: watch total kcal if ≥3 recent days, else BMR×1.2 + watch active kcal, else BMR×1.45.
  function tdee(db, date = localDate()) {
    const days = (db.health && db.health.days) || {};
    const prev = [...Array(7)].map((_, i) => days[addDays(date, -i - 1)] || {});
    const tot = prev.map(x => x.totalKcal).filter(v => v > 800);
    const kg = latestWeight(db, date), b = bmr(db.profile, kg);
    if (tot.length >= 3) return { value: Math.round(tot.reduce((a, c) => a + c, 0) / tot.length), method: `TB ${tot.length} ngày từ đồng hồ` };
    const act = prev.map(x => x.activeKcal).filter(v => v > 0);
    if (b && act.length >= 3) return { value: Math.round(b * 1.2 + act.reduce((a, c) => a + c, 0) / act.length), method: `BMR×1.2 + vận động TB ${act.length} ngày` };
    if (b) return { value: Math.round(b * 1.45), method: 'ước tính BMR×1.45 (chưa có dữ liệu đồng hồ)' };
    return null;
  }
  function weightTrend(db, days = 21, date = localDate()) {
    const pts = db.body.filter(b => b.date > addDays(date, -days) && b.date <= date).map(b => [(parseDate(b.date) - parseDate(date)) / 864e5, b.kg]);
    if (pts.length < 3) return null;
    const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
    const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    if (!sxx) return null;
    const slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx;
    return Math.round(slope * 7 * 100) / 100; // kg per week
  }
  function nutritionTargets(db, date = localDate()) {
    const n = db.nutrition || {};
    const g = GOALS[n.goal || 'maintain'];
    const kg = latestWeight(db, date), t = tdee(db, date);
    return {
      goal: n.goal || 'maintain', kg, tdee: t,
      kcal: num(n.customKcal) || (t ? Math.round((t.value + g.kcal) / 10) * 10 : null),
      protein: kg ? Math.round(kg * (n.proteinPerKg || g.protein)) : null,
      trend: weightTrend(db, 21, date),
    };
  }
  function intake(db, date) {
    const e = ((db.nutrition && db.nutrition.days && db.nutrition.days[date]) || {}).entries || [];
    return { kcal: Math.round(e.reduce((a, x) => a + (num(x.kcal) || 0), 0)), protein: Math.round(e.reduce((a, x) => a + (num(x.p) || 0), 0)), entries: e };
  }

  // One row per day: sleep, watch data, body weight, intake. For analysis next to the per-set CSV.
  const DAILY_COLS = ['date', 'sleep_h', 'deep_min', 'rem_min', 'awake_min', 'rest_hr', 'hrv_ms', 'steps', 'active_kcal', 'total_kcal', 'body_kg', 'intake_kcal', 'protein_g', 'workouts', 'hard_sets'];
  function toDailyCSV(db) {
    const days = (db.health && db.health.days) || {};
    const dates = new Set([...Object.keys(days), ...db.body.map(b => b.date), ...Object.keys((db.nutrition && db.nutrition.days) || {}), ...finished(db).map(w => w.date)]);
    const rows = [DAILY_COLS.join(',')];
    for (const d of [...dates].sort()) {
      const h = days[d] || {}, s = h.sleep || {}, it = intake(db, d), ws = finished(db).filter(w => w.date === d);
      const body = db.body.find(b => b.date === d);
      const r = { date: d, sleep_h: s.h, deep_min: s.deepMin, rem_min: s.remMin, awake_min: s.awakeMin, rest_hr: h.restHr, hrv_ms: h.hrv, steps: h.steps, active_kcal: h.activeKcal, total_kcal: h.totalKcal, body_kg: body && body.kg, intake_kcal: it.entries.length ? it.kcal : null, protein_g: it.entries.length ? it.protein : null, workouts: ws.length || null, hard_sets: ws.reduce((a, w) => a + workoutStats(w).sets, 0) || null };
      rows.push(DAILY_COLS.map(c => csvCell(r[c])).join(','));
    }
    return '﻿' + rows.join('\r\n') + '\r\n';
  }

  function byId(arr) { const o = {}; for (const x of arr) o[x.id] = x; return o; }

  const api = {
    SCHEMA, TYPES, MUSCLES, DEFAULT_PROGRESSION, uid, localDate, parseDate, addDays, weekStart, num, round1, clone, byId,
    emptyDB, seedDB, mergeSeed, normalizeDB, newWorkout, newItem, isDone, isWork, setReps, isAssisted, isAssistedBand, effectiveKg, e1rm, recentBodyWeight, setVolume, setFilled, describeSet,
    finished, sortedDesc, bumpRev, exerciseHistory, lastPerformance, bests, detectPR, classifySession, evaluateProgression, suggestion, workoutStats, durationOf,
    supersetLabels, normalizeSupersetGroups, toggleSuperset, nextActiveSet, shouldStartFullRest,
    muscleSetsByWeek, e1rmSeries, streakWeeks, CSV_COLS, csvCell, toCSV, backupJSON, summaryText, parseBackup, importLegacyV4, mergeWorkouts,
    nextTemplate, ownedDumbbells, isDumbbellName, migrateProgramV2,
    sleepByNight, ingestHealth, ingestMiCloud, matchSession, fillFromHealth, readiness, median, HR_ZONES, maxHrFor, zoneOf, zoneMinutes,
    WATCH_SPORT_LABELS, watchSportKey, watchSportLabel, estimateWatchSessionRpe, mapWatchSportToExercise, linkedWorkoutForSession, unmatchedWatchSessions, autofillCardioItemFromSession, createCardioWorkoutFromWatch,
    GOALS, latestWeight, bmr, tdee, weightTrend, nutritionTargets, intake, DAILY_COLS, toDailyCSV,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.L = api;
})(typeof self !== 'undefined' ? self : this);
