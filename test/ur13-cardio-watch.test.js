'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const L = require('../js/logic.js');
const CatalogPro = require('../js/catalog-pro.js');
const I18n = require('../js/i18n.js');

function loadBaseSeed() {
  const ctx = { self: {} };
  ctx.self = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'seed.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'program.js'), 'utf8'), ctx);
  return ctx.SEED;
}

function loadFullSeed() {
  const seed = loadBaseSeed();
  CatalogPro.install(seed);
  return seed;
}

const BASE_SEED = loadBaseSeed();
const FULL_SEED = loadFullSeed();

function localTsSec(y, m, d, h, min = 0) {
  return Math.floor(new Date(y, m - 1, d, h, min, 0).getTime() / 1000);
}

// ---------------------------------------------------------------------------
// 1. ingestMiCloud: distance km extraction alongside HR/kcal/trainEffect
// ---------------------------------------------------------------------------

test('ingestMiCloud extracts km from v.distance alongside HR, kcal, and trainEffect', () => {
  const db = L.normalizeDB(L.seedDB(FULL_SEED));
  const t0 = localTsSec(2026, 12, 16, 6, 30);
  const t1 = t0 + 32 * 60;
  const t2 = localTsSec(2026, 12, 16, 18, 0);
  const t3 = t2 + 15 * 60;

  const res = L.ingestMiCloud(db, {
    sports: [
      {
        sid: 'run1',
        value: JSON.stringify({
          start_time: t0,
          end_time: t1,
          duration: 32 * 60,
          distance: 5240,
          calories: 365,
          avg_hrm: 152,
          max_hrm: 171,
          min_hrm: 112,
          train_effect: 3.3,
          anaerobic_train_effect: 1.4,
          train_load: 84,
          recover_time: 18,
          sport_type: 1,
          hrm_warm_up_duration: 180,
          hrm_fat_burning_duration: 420,
          hrm_aerobic_duration: 1020,
          hrm_anaerobic_duration: 300,
          hrm_extreme_duration: 0,
        }),
      },
      {
        sid: 'rope1',
        value: JSON.stringify({
          start_time: t2,
          end_time: t3,
          duration: 15 * 60,
          distance: 0,
          calories: 185,
          avg_hrm: 146,
          max_hrm: 168,
          train_effect: 2.4,
          sport_type: 14,
        }),
      },
    ],
  });

  assert.equal(res.sessions, 2);
  assert.equal(db.health.sessions.length, 2);

  const runSes = db.health.sessions.find(s => s.sportType === 1);
  assert.ok(runSes);
  assert.equal(runSes.km, 5.2);
  assert.equal(runSes.durationMin, 32);
  assert.equal(runSes.kcal, 365);
  assert.equal(runSes.avgHr, 152);
  assert.equal(runSes.maxHr, 171);
  assert.equal(runSes.trainEffect, 3.3);

  const ropeSes = db.health.sessions.find(s => s.sportType === 14);
  assert.ok(ropeSes);
  assert.equal(ropeSes.km, null);
  assert.equal(ropeSes.kcal, 185);
  assert.equal(ropeSes.trainEffect, 2.4);
});

// ---------------------------------------------------------------------------
// 2. estimateWatchSessionRpe: trainEffect -> HR zones -> avgHr/maxHr -> null
// ---------------------------------------------------------------------------

test('estimateWatchSessionRpe computes deterministic 1-10 RPE in 0.5 steps from trainEffect, zones, and avgHr/maxHr', () => {
  const isHalfStep = v => typeof v === 'number' && v >= 1 && v <= 10 && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;

  // Xiaomi trainEffect path (takes precedence over HR zones / avgHr)
  const rpeEasyTe = L.estimateWatchSessionRpe({ trainEffect: 1.0, avgHr: 120 }, 190);
  const rpeModTe = L.estimateWatchSessionRpe({ trainEffect: 2.5, avgHr: 145 }, 190);
  const rpeHardTe = L.estimateWatchSessionRpe({ trainEffect: 4.0, avgHr: 165 }, 190);
  const rpeMaxTe = L.estimateWatchSessionRpe({ trainEffect: 5.0, avgHr: 180 }, 190);
  const rpeOverTe = L.estimateWatchSessionRpe({ trainEffect: 6.5 }, 190);

  for (const v of [rpeEasyTe, rpeModTe, rpeHardTe, rpeMaxTe, rpeOverTe]) assert.ok(isHalfStep(v), `invalid RPE ${v}`);
  assert.equal(rpeEasyTe, 3.5);
  assert.equal(rpeModTe, 6.0);
  assert.equal(rpeHardTe, 8.5);
  assert.equal(rpeMaxTe, 10);
  assert.equal(rpeOverTe, 10);
  assert.ok(rpeEasyTe < rpeModTe && rpeModTe < rpeHardTe && rpeHardTe < rpeMaxTe);

  // Anaerobic TE higher than aerobic TE (e.g. sprint / jump rope HIIT)
  const rpeAnaer = L.estimateWatchSessionRpe({ trainEffect: 2.0, anaerobicEffect: 3.8 }, 190);
  assert.equal(rpeAnaer, 8);

  // HR zones fallback when trainEffect is absent or 0
  const rpeZ1 = L.estimateWatchSessionRpe({ trainEffect: 0, zonesMin: [2, 25, 3, 0, 0] }, 190);
  const rpeZ3 = L.estimateWatchSessionRpe({ zonesMin: [0, 2, 10, 18, 2] }, 190);
  assert.ok(isHalfStep(rpeZ1) && isHalfStep(rpeZ3));
  assert.equal(rpeZ1, 4.5);
  assert.equal(rpeZ3, 7.5);
  assert.ok(rpeZ3 > rpeZ1);

  // Raw hr series fallback when no trainEffect and no zonesMin
  const rpeSeries = L.estimateWatchSessionRpe({
    hr: [[0, 145], [30, 150], [60, 155], [90, 160]],
  }, 190);
  assert.ok(isHalfStep(rpeSeries));
  assert.ok(rpeSeries >= 6.5 && rpeSeries <= 8.0);

  // avgHr / maxHr fallback
  const rpeLowHr = L.estimateWatchSessionRpe({ avgHr: 114 }, 190);   // 60%
  const rpeMidHr = L.estimateWatchSessionRpe({ avgHr: 143 }, 190);   // 75%
  const rpeHighHr = L.estimateWatchSessionRpe({ avgHr: 171 }, 190);  // 90%
  const rpeVeryLow = L.estimateWatchSessionRpe({ avgHr: 70 }, 190);  // clamped to 1
  assert.equal(rpeLowHr, 4);
  assert.equal(rpeMidHr, 6.5);
  assert.equal(rpeHighHr, 9);
  assert.equal(rpeVeryLow, 1);

  // Respects custom user maxHr (age-adjusted)
  const rpeOlder = L.estimateWatchSessionRpe({ avgHr: 143 }, 170);
  assert.ok(rpeOlder > rpeMidHr);

  // Null when no HR / no trainEffect
  assert.equal(L.estimateWatchSessionRpe(null, 190), null);
  assert.equal(L.estimateWatchSessionRpe({ durationMin: 30, kcal: 200 }, 190), null);
  assert.equal(L.estimateWatchSessionRpe({ trainEffect: 0, zonesMin: [0, 0, 0, 0, 0], avgHr: null }, 190), null);
});

// ---------------------------------------------------------------------------
// 3. mapWatchSportToExercise: Mi Fitness sportType + Health Connect workoutType
// ---------------------------------------------------------------------------

test('mapWatchSportToExercise maps Mi Fitness sportType and Health Connect workoutType to cardio exercises', () => {
  const fullDb = L.normalizeDB(L.seedDB(FULL_SEED));

  // Mi Fitness numeric sportType codes (full catalog)
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 1 }).id, 'crd-zone2-run');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 3 }).id, 'crd-zone2-run');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 2 }).id, 'crd-brisk-walk');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 4 }).id, 'crd-stationary-bike');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 7 }).id, 'crd-stationary-bike');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 14 }).id, 'cardio-1');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 21 }).id, 'cardio-1');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 9 }).id, 'crd-swimming');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 10 }).id, 'crd-swimming');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 11 }).id, 'crd-elliptical');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 13 }).id, 'crd-rowing-erg');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 12 }).id, 'cardio-2');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 8 }).id, 'strength-c-4');
  assert.equal(L.mapWatchSportToExercise(fullDb, { sportType: 320 }).id, 'strength-c-4');

  // Health Connect workoutType / type strings
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'running' }).id, 'crd-zone2-run');
  assert.equal(L.mapWatchSportToExercise(fullDb, { workoutType: 'walking' }).id, 'crd-brisk-walk');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'cycling' }).id, 'crd-stationary-bike');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'jumpRope' }).id, 'cardio-1');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'swimmingPool' }).id, 'crd-swimming');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'rowing' }).id, 'crd-rowing-erg');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'stairClimbing' }).id, 'crd-stair-climber');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'highIntensityIntervalTraining' }).id, 'strength-c-4');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'mixedCardio' }).id, 'strength-c-4');
  assert.equal(L.mapWatchSportToExercise(fullDb, { type: 'mi:14' }).id, 'cardio-1');

  // Every returned exercise has type === 'cardio'
  for (const s of [{ sportType: 1 }, { sportType: 9 }, { type: 'strengthTraining' }, { type: 'unknownSport' }]) {
    const ex = L.mapWatchSportToExercise(fullDb, s);
    assert.ok(ex && ex.type === 'cardio');
  }

  // Minimal SEED-only DB gracefully falls back to base seed cardio exercises
  const baseDb = L.normalizeDB(L.seedDB(BASE_SEED));
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 1 }).id, 'cardio-0');
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 2 }).id, 'cardio-0');
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 14 }).id, 'cardio-1');
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 8 }).id, 'strength-c-4');
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 9 }).id, 'cardio-0');

  // Custom cardio exercise matched by name when catalog-pro is absent
  baseDb.exercises.push({ id: 'custom-swim', name: 'Bơi tự do 25m', type: 'cardio', muscles: ['Cardio'] });
  assert.equal(L.mapWatchSportToExercise(baseDb, { sportType: 9 }).id, 'custom-swim');

  // Empty DB returns null
  assert.equal(L.mapWatchSportToExercise(L.emptyDB(), { sportType: 1 }), null);
});

// ---------------------------------------------------------------------------
// 4. unmatchedWatchSessions: hcSessionId + time overlap + filters
// ---------------------------------------------------------------------------

test('unmatchedWatchSessions excludes hcSessionId-linked and time-overlapping sessions and supports filters', () => {
  const db = L.normalizeDB(L.seedDB(FULL_SEED));
  const iso = (y, m, d, h, min) => new Date(y, m - 1, d, h, min, 0).toISOString();

  db.health.sessions = [
    { id: 's-old', src: 'mi', sportType: 1, start: iso(2026, 12, 10, 6, 30), end: iso(2026, 12, 10, 7, 0), durationMin: 30, avgHr: 148 },
    { id: 's-linked-id', src: 'mi', sportType: 1, start: iso(2026, 12, 16, 6, 0), end: iso(2026, 12, 16, 6, 35), durationMin: 35, avgHr: 150 },
    { id: 's-overlap', src: 'mi', sportType: 8, start: iso(2026, 12, 16, 17, 0), end: iso(2026, 12, 16, 17, 50), durationMin: 50, avgHr: 132 },
    { id: 's-free-16', src: 'mi', sportType: 14, start: iso(2026, 12, 16, 19, 0), end: iso(2026, 12, 16, 19, 20), durationMin: 20, avgHr: 155 },
    { id: 's-free-17', src: 'hc', type: 'cycling', start: iso(2026, 12, 17, 7, 0), end: iso(2026, 12, 17, 7, 45), durationMin: 45, km: 14.3, avgHr: 140 },
  ];

  // Workout 1 linked explicitly by hcSessionId
  db.workouts.push({
    id: 'w-1', status: 'done', date: '2026-12-16', name: 'Cardio',
    startedAt: iso(2026, 12, 16, 6, 0), endedAt: iso(2026, 12, 16, 6, 35),
    hcSessionId: 's-linked-id', items: [],
  });
  // Workout 2 linked only by time overlap (no hcSessionId set)
  db.workouts.push({
    id: 'w-2', status: 'done', date: '2026-12-16', name: 'Strength A',
    startedAt: iso(2026, 12, 16, 17, 5), endedAt: iso(2026, 12, 16, 17, 48),
    items: [],
  });
  // Active workout on Dec 17 with no endedAt and no hcSessionId must NOT block s-free-17
  db.workouts.push({
    id: 'w-active', status: 'active', date: '2026-12-17', name: 'Cardio / Recovery',
    startedAt: iso(2026, 12, 17, 7, 5), endedAt: null,
    items: [],
  });

  // All unmatched (newest first)
  const all = L.unmatchedWatchSessions(db);
  assert.deepEqual(all.map(s => s.id), ['s-free-17', 's-free-16', 's-old']);

  // Date filter
  assert.deepEqual(L.unmatchedWatchSessions(db, { date: '2026-12-16' }).map(s => s.id), ['s-free-16']);
  assert.deepEqual(L.unmatchedWatchSessions(db, { date: '2026-12-17' }).map(s => s.id), ['s-free-17']);

  // Days window filter
  assert.deepEqual(L.unmatchedWatchSessions(db, { days: 3, today: '2026-12-17' }).map(s => s.id), ['s-free-17', 's-free-16']);

  // Limit + from/to
  assert.deepEqual(L.unmatchedWatchSessions(db, { from: '2026-12-10', to: '2026-12-16', limit: 1 }).map(s => s.id), ['s-free-16']);

  // excludeWorkoutId exposes the session linked to that workout
  assert.deepEqual(
    L.unmatchedWatchSessions(db, { date: '2026-12-16', excludeWorkoutId: 'w-1' }).map(s => s.id),
    ['s-free-16', 's-linked-id']
  );
});

// ---------------------------------------------------------------------------
// 5. autofillCardioItemFromSession: active workout cardio autofill
// ---------------------------------------------------------------------------

test('autofillCardioItemFromSession prefills min, km, rpe on active cardio set and links hcSessionId', () => {
  const db = L.normalizeDB(L.seedDB(FULL_SEED));
  db.profile.age = 24; // maxHr = Math.round(208 - 0.7*24) = 191
  const t0 = localTsSec(2026, 12, 17, 6, 15);
  const t1 = t0 + 28 * 60;
  L.ingestMiCloud(db, {
    sports: [{
      sid: 's4run',
      value: JSON.stringify({
        start_time: t0, end_time: t1, duration: 28 * 60, distance: 4650,
        calories: 320, avg_hrm: 154, max_hrm: 173, train_effect: 3.1, sport_type: 1,
      }),
    }],
  });
  const ses = db.health.sessions[0];
  assert.equal(ses.km, 4.7);

  const tpl = db.templates.find(t => t.id === 'cardio');
  const w = L.newWorkout(db, tpl, '2026-12-17');
  db.workouts.push(w);

  // Before autofill: session is unmatched
  assert.equal(L.unmatchedWatchSessions(db, { date: '2026-12-17' }).length, 1);

  const filled = L.autofillCardioItemFromSession(db, w, 0, ses.id);
  assert.ok(filled);
  assert.equal(filled.min, 28);
  assert.equal(filled.km, 4.7);
  assert.equal(filled.rpe, 7);
  assert.equal(w.items[0].sets[0].min, 28);
  assert.equal(w.items[0].sets[0].km, 4.7);
  assert.equal(w.items[0].sets[0].rpe, 7);
  assert.equal(w.items[0].sets[0].done, false); // prefilled, user still confirms
  assert.equal(w.hcSessionId, ses.id);
  assert.equal(w.avgHr, 154);
  assert.equal(w.maxHr, 173);
  assert.equal(w.kcal, 320);

  // After autofill: session is now linked via hcSessionId and no longer unmatched
  assert.equal(L.unmatchedWatchSessions(db, { date: '2026-12-17' }).length, 0);

  // Rejects non-cardio item, bad index, or unknown sessionId
  const strengthW = L.newWorkout(db, db.templates.find(t => t.id === 'strength-a'), '2026-12-17');
  assert.equal(L.autofillCardioItemFromSession(db, strengthW, 0, ses.id), null);
  assert.equal(L.autofillCardioItemFromSession(db, w, 99, ses.id), null);
  assert.equal(L.autofillCardioItemFromSession(db, w, 0, 'nonexistent'), null);
});

// ---------------------------------------------------------------------------
// 6. createCardioWorkoutFromWatch: idempotent 1-tap import + 30-col CSV compat
// ---------------------------------------------------------------------------

test('createCardioWorkoutFromWatch creates completed Cardio workout idempotently and preserves 30-col CSV export', () => {
  const db = L.normalizeDB(L.seedDB(FULL_SEED));
  const d = '2026-12-17';
  db.health.days[d] = { sleep: { h: 7.4 } };
  db.body.push({ date: d, kg: 68.5 });

  const t0 = localTsSec(2026, 12, 17, 6, 0);
  const t1 = t0 + 36 * 60;
  L.ingestMiCloud(db, {
    sports: [{
      sid: 's4outdoor',
      value: JSON.stringify({
        start_time: t0, end_time: t1, duration: 36 * 60, distance: 6120,
        calories: 412, avg_hrm: 156, max_hrm: 176, train_effect: 3.5, sport_type: 1,
      }),
    }],
  });
  const ses = db.health.sessions[0];

  const w1 = L.createCardioWorkoutFromWatch(db, ses.id);
  assert.ok(w1);
  assert.equal(db.workouts.length, 1);
  assert.equal(w1.status, 'done');
  assert.equal(w1.date, d);
  assert.equal(w1.startedAt, ses.start);
  assert.equal(w1.endedAt, ses.end);
  assert.equal(w1.durationMin, 36);
  assert.equal(w1.avgHr, 156);
  assert.equal(w1.maxHr, 176);
  assert.equal(w1.kcal, 412);
  assert.equal(w1.rpe, 7.5);
  assert.equal(w1.sleepH, 7.4);
  assert.equal(w1.hcSessionId, ses.id);
  assert.equal(w1.items.length, 1);
  assert.equal(w1.items[0].type, 'cardio');
  assert.equal(w1.items[0].exerciseId, 'crd-zone2-run');
  assert.equal(w1.items[0].sets.length, 1);
  assert.deepEqual(
    { done: w1.items[0].sets[0].done, min: w1.items[0].sets[0].min, km: w1.items[0].sets[0].km, rpe: w1.items[0].sets[0].rpe },
    { done: true, min: 36, km: 6.1, rpe: 7.5 }
  );

  // Idempotent on second call
  const w2 = L.createCardioWorkoutFromWatch(db, ses.id);
  assert.equal(w2, w1);
  assert.equal(db.workouts.length, 1);

  // Linked session no longer unmatched
  assert.equal(L.unmatchedWatchSessions(db).length, 0);
  assert.equal(L.linkedWorkoutForSession(db, ses), w1);

  // Unknown sessionId returns null
  assert.equal(L.createCardioWorkoutFromWatch(db, 'missing-id'), null);

  // CSV export: 100% backward-compatible 30-col schema, 1 row per completed set
  assert.equal(L.CSV_COLS.length, 30);
  const csv = L.toCSV(db).replace(/^\uFEFF/, '');
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 2, 'header + 1 completed cardio set row');
  const header = lines[0].split(',');
  assert.deepEqual(header, L.CSV_COLS);
  const row = lines[1].split(',');
  assert.equal(row.length, 30);
  const byCol = Object.fromEntries(header.map((c, i) => [c, row[i]]));
  assert.equal(byCol.date, d);
  assert.equal(byCol.exercise_id, 'crd-zone2-run');
  assert.equal(byCol.type, 'cardio');
  assert.equal(byCol.set, '1');
  assert.equal(byCol.minutes, '36');
  assert.equal(byCol.km, '6.1');
  assert.equal(byCol.rpe, '7.5');
  assert.equal(byCol.duration_min, '36');
  assert.equal(byCol.session_rpe, '7.5');
  assert.equal(byCol.sleep_h, '7.4');
  assert.equal(byCol.body_kg, '68.5');
});

test('createCardioWorkoutFromWatch does not duplicate when an overlapping workout already exists', () => {
  const db = L.normalizeDB(L.seedDB(FULL_SEED));
  const iso = (h, m) => new Date(2026, 11, 17, h, m, 0).toISOString();
  db.health.sessions = [{
    id: 'hc-bike-1', src: 'hc', type: 'cycling',
    start: iso(7, 0), end: iso(7, 40), durationMin: 40, km: 12.5, avgHr: 142, maxHr: 162, kcal: 340,
  }];
  const existing = {
    id: 'w-manual', status: 'done', date: '2026-12-17', name: 'Morning Ride',
    startedAt: iso(7, 2), endedAt: iso(7, 42), durationMin: 40, items: [],
  };
  db.workouts.push(existing);

  const res = L.createCardioWorkoutFromWatch(db, 'hc-bike-1');
  assert.equal(res, existing);
  assert.equal(db.workouts.length, 1);
  assert.equal(existing.hcSessionId, 'hc-bike-1');
});

// ---------------------------------------------------------------------------
// 7. i18n VI/EN parity & app.js UI wiring contract
// ---------------------------------------------------------------------------

test('i18n VI/EN parity and app.js UI wiring for watchSessions and cardio autofill', () => {
  const keys = [
    'health.watchLogged',
    'health.logCardioBtn',
    'health.cardioLoggedToast',
    'health.cardioAlreadyLogged',
    'health.estRpe',
    'health.sport.run',
    'health.sport.walk',
    'health.sport.cycle',
    'health.sport.rope',
    'health.sport.swim',
    'health.sport.freestyle',
    'workout.autofillWatch',
    'workout.autofillWatchDone',
  ];

  I18n.setLang('vi');
  assert.equal(I18n.t('health.watchLogged'), 'Đã ghi');
  assert.equal(I18n.t('health.logCardioBtn'), 'Ghi buổi Cardio');
  assert.equal(I18n.t('workout.autofillWatch'), 'Điền từ đồng hồ');
  for (const k of keys) {
    assert.notEqual(I18n.t(k), k, `missing VI translation for ${k}`);
  }

  I18n.setLang('en');
  for (const k of keys) {
    assert.notEqual(I18n.t(k), k, `missing EN translation for ${k}`);
  }
  I18n.setLang('vi');

  // Verify app.js wires both Health tab 1-tap import and active workout cardio chip
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(appSrc, /renderWatchSessionsBlock/);
  assert.match(appSrc, /data-act="importWatchCardio"/);
  assert.match(appSrc, /data-act="autofillWatchCardio"/);
  assert.match(appSrc, /health\.watchLogged/);
  assert.match(appSrc, /health\.logCardioBtn/);
  assert.match(appSrc, /workout\.autofillWatch/);
  assert.match(appSrc, /L\.createCardioWorkoutFromWatch/);
  assert.match(appSrc, /L\.autofillCardioItemFromSession/);
  assert.match(appSrc, /L\.unmatchedWatchSessions/);
  assert.match(appSrc, /L\.estimateWatchSessionRpe/);
});
