'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const L = require('../js/logic.js');
const GymTools = require('../js/tools-pro.js');
const CatalogPro = require('../js/catalog-pro.js');

function loadSeedWithProgram() {
  const ctx = { self: {} };
  ctx.self = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'seed.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'program.js'), 'utf8'), ctx);
  CatalogPro.install(ctx.SEED);
  return ctx.SEED;
}

const SEED = loadSeedWithProgram();

function addDoneWorkout(db, date, entries) {
  const w = L.newWorkout(db, null, date);
  for (const { exId, sets } of entries) {
    const ex = db.exercises.find(e => e.id === exId);
    assert.ok(ex, `missing exercise ${exId}`);
    const it = L.newItem(db, ex, { sets: sets.length, repLow: 8, repHigh: 12, rest: 90 });
    it.sets = sets.map(s => Object.assign({ done: true }, s));
    w.items.push(it);
  }
  w.status = 'done';
  w.endedAt = w.startedAt;
  db.workouts.push(w);
  L.bumpRev(db);
  return w;
}

// =========================================================================
// A. WEEKLY SETS VS TARGETS (CHEST+SHOULDERS & BACK+LATS PRIORITY)
// =========================================================================

test('Weekly Sets vs Targets: highlights Chest+Shoulders and Back+Lats priority groups with accurate lat breakdown', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const wed = '2026-12-16'; // week 2026-12-14..2026-12-20

  // Session 1: Bench (Ngực 1.0, Tay sau 0.5, Vai 0.5) + Pull-up (Lưng 1.0, Tay trước 0.5; latCredit 1.0) + Warmup excluded
  addDoneWorkout(db, '2026-12-14', [
    {
      exId: 'strength-a-0',
      sets: [
        { kg: 15, reps: 10, warmup: true }, // warmup excluded
        { kg: 25, reps: 10 },
        { kg: 25, reps: 10 },
        { kg: 25, reps: 10 },
        { kg: 25, reps: 10 },
        { kg: 25, reps: 10, done: false }, // unchecked excluded
      ],
    },
    {
      exId: 'x-pullup',
      sets: [{ kg: 0, reps: 8 }, { kg: 0, reps: 8 }, { kg: 0, reps: 8 }, { kg: 0, reps: 8 }],
    },
  ]);

  // Session 2: Chest-supported DB Row (Lưng 1.0, Vai 0.5, Tay trước 0.5; latCredit 0.5) + Lateral Raise (Vai 1.0)
  addDoneWorkout(db, wed, [
    {
      exId: 'x-csrow',
      sets: [{ kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 20, reps: 10 }],
    },
    {
      exId: 'strength-a-3',
      sets: [{ kg: 8, reps: 15 }, { kg: 8, reps: 15 }, { kg: 8, reps: 15 }, { kg: 8, reps: 15 }],
    },
  ]);

  const mp = GymTools.muscleTargetProgress(db, wed);

  // Priority muscles appear first by default: Ngực, Vai, Lưng
  assert.deepEqual(mp.muscles.slice(0, 3).map(m => m.muscle), ['Ngực', 'Vai', 'Lưng']);
  assert.equal(mp.byMuscle['Ngực'].priority, true);
  assert.equal(mp.byMuscle['Vai'].priority, true);
  assert.equal(mp.byMuscle['Lưng'].priority, true);
  assert.equal(mp.byMuscle['Bắp chân'].priority, false);

  // Exact set accounting:
  // Ngực = 4 (Bench primary)
  // Vai = 2 (Bench 0.5*4) + 2 (CS Row 0.5*4) + 4 (Lat Raise 1.0*4) = 8
  // Lưng = 4 (Pull-up 1.0*4) + 4 (CS Row 1.0*4) = 8; latSets = 4*1.0 + 4*0.5 = 6; upperBackSets = 2
  assert.equal(mp.byMuscle['Ngực'].sets, 4);
  assert.equal(mp.byMuscle['Vai'].sets, 8);
  assert.equal(mp.byMuscle['Lưng'].sets, 8);
  assert.equal(mp.latSets, 6);

  // Combined priority groups
  const cs = mp.priorityGroups.find(g => g.id === 'chest_shoulders');
  const bl = mp.priorityGroups.find(g => g.id === 'back_lats');
  assert.ok(cs && bl);
  assert.equal(cs.sets, 12);
  assert.equal(cs.min, 20);
  assert.equal(cs.max, 32);
  assert.equal(cs.deficit, 8);
  assert.equal(cs.status, 'below');
  assert.equal(cs.pctOfMin, 60);

  assert.equal(bl.sets, 8);
  assert.equal(bl.min, 10);
  assert.equal(bl.max, 16);
  assert.equal(bl.latSets, 6);
  assert.equal(bl.upperBackSets, 2);
  assert.equal(bl.deficit, 2);
  assert.equal(bl.status, 'below');
  assert.equal(bl.pctOfMin, 80);

  // Priority deficits are surfaced ahead of non-priority deficits
  assert.equal(mp.deficits[0].priority, true);
  assert.ok(mp.priorityDeficits.length === 3);

  // Vietnamese progress bar renderer includes priority focus cards, target band ticks, and lat breakdown
  const html = GymTools.renderMuscleTargetsHTML(mp, { lang: 'vi' });
  assert.ok(html.includes('data-prio-group="chest_shoulders"'));
  assert.ok(html.includes('data-prio-group="back_lats"'));
  assert.ok(html.includes('Ngực + Vai'));
  assert.ok(html.includes('Lưng + Xô'));
  assert.ok(html.includes('Xô (lats): 6 hiệp'));
  assert.ok(html.includes('mt-row-prio'));
  assert.ok(html.includes('mt-track'));
  assert.ok(html.includes('mt-band'));

  // Compact mode renders priority cards without full 10-row list
  const compact = GymTools.renderMuscleTargetsHTML(mp, { lang: 'vi', compact: true });
  assert.ok(compact.includes('Ngực + Vai'));
  assert.ok(compact.includes('Lưng + Xô'));
  assert.ok(!compact.includes('mt-list'));
});

test('Weekly Sets vs Targets: custom priority muscles & target bands reach in_band and above statuses cleanly', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const d = '2026-12-16';
  db.settings.muscleTargets = { 'Ngực': { min: 10, max: 14 }, 'Vai': { min: 8, max: 12 }, 'Lưng': { min: 10, max: 14 } };

  // 12 sets Bench (Ngực 12 -> in_band, Vai 6) + 8 sets Lateral Raise (Vai 14 -> above) + 12 sets Pull-up (Lưng 12 -> in_band)
  addDoneWorkout(db, '2026-12-14', [
    { exId: 'strength-a-0', sets: Array.from({ length: 6 }, () => ({ kg: 25, reps: 10 })) },
    { exId: 'x-pullup', sets: Array.from({ length: 6 }, () => ({ kg: 0, reps: 8 })) },
    { exId: 'strength-a-3', sets: Array.from({ length: 4 }, () => ({ kg: 8, reps: 15 })) },
  ]);
  addDoneWorkout(db, d, [
    { exId: 'strength-a-0', sets: Array.from({ length: 6 }, () => ({ kg: 25, reps: 10 })) },
    { exId: 'x-pullup', sets: Array.from({ length: 6 }, () => ({ kg: 0, reps: 8 })) },
    { exId: 'strength-a-3', sets: Array.from({ length: 4 }, () => ({ kg: 8, reps: 15 })) },
  ]);

  const mp = GymTools.muscleTargetProgress(db, d);
  assert.equal(mp.byMuscle['Ngực'].status, 'in_band');
  assert.equal(mp.byMuscle['Vai'].status, 'above');
  assert.equal(mp.byMuscle['Vai'].surplus, 2);
  assert.equal(mp.byMuscle['Lưng'].status, 'in_band');

  const cs = mp.priorityGroups.find(g => g.id === 'chest_shoulders');
  const bl = mp.priorityGroups.find(g => g.id === 'back_lats');
  assert.equal(cs.status, 'in_band'); // 26 within 18..26
  assert.equal(bl.status, 'in_band'); // 12 within 10..14
  assert.equal(mp.priorityDeficits.length, 0);

  const html = GymTools.renderMuscleTargetsHTML(mp, { lang: 'vi' });
  assert.ok(html.includes('Đạt chuẩn'));
});

// =========================================================================
// B. READINESS V2: HR Z-SCORE + SLEEP-STAGE TREND + SPARSE FALLBACKS
// =========================================================================

test('Readiness v2: integrates Mi Fitness cloud night HR z-score and sleep-stage trend (declining vs improving)', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const today = '2026-12-17';

  // Seed 14 baseline nights via ingestMiCloud-equivalent structure (deep ~85m, rem ~105m, light ~260m => restorative ~42.2%)
  for (let i = 1; i <= 14; i++) {
    const d = L.addDays(today, -i);
    db.health.days[d] = {
      sleep: {
        h: 7.5, inBedH: 8.0,
        deepMin: 85 + (i % 3) * 3,
        remMin: 105 + (i % 2) * 4,
        lightMin: 260,
        awakeMin: 30,
        score: 84,
        avgHr: 52 + (i % 2),
        minHr: 48,
        breath: 14,
        spo2: 97,
        src: 'mi',
      },
      restHr: 54,
      restHrEst: false,
      restSrc: 'mi',
      spo2: { avg: 97 },
    };
  }

  // Case 1: Strong restorative sleep-stage night + low night HR -> high confidence, improving trend, high score
  db.health.days[today] = {
    sleep: {
      h: 7.8, inBedH: 8.1,
      deepMin: 112, remMin: 128, lightMin: 228, awakeMin: 18,
      score: 90, avgHr: 50, minHr: 46, breath: 14, spo2: 98, src: 'mi',
    },
    restHr: 52, restHrEst: false, restSrc: 'mi',
  };
  const rdStrong = GymTools.computeReadinessV2(db, today);
  assert.equal(rdStrong.stressUsed, false);
  assert.equal(rdStrong.confidence, 'high');
  assert.equal(rdStrong.sparse, false);
  assert.equal(rdStrong.fallbackNote, null);
  assert.equal(rdStrong.sleepStageTrend.available, true);
  assert.equal(rdStrong.sleepStageTrend.status, 'improving');
  assert.ok(rdStrong.sleepStageTrend.restorativePct > 50);
  assert.ok(rdStrong.sleepStageTrend.deltaPct > 5);
  assert.ok(rdStrong.metrics.hrZ <= -0.8);
  assert.equal(rdStrong.level, 'good');
  assert.ok(rdStrong.score >= 90);

  // Case 2: Same 7.5h total sleep duration, but Deep+REM collapsed (restorative ~20%) + elevated night HR z-score
  db.health.days[today] = {
    sleep: {
      h: 7.5, inBedH: 9.8, // poor efficiency (~76.5%)
      deepMin: 32, remMin: 58, lightMin: 360, awakeMin: 138,
      score: 62, avgHr: 58, minHr: 53, breath: 14.5, spo2: 96, src: 'mi',
    },
    restHr: 60, restHrEst: false, restSrc: 'mi',
  };
  const rdDrop = GymTools.computeReadinessV2(db, today);
  assert.equal(rdDrop.sleepStageTrend.status, 'declining');
  assert.ok(rdDrop.sleepStageTrend.deltaPct < -15);
  assert.ok(rdDrop.sleepStageTrend.z < -2);
  assert.ok(rdDrop.sleepStageTrend.efficiencyPct < 80);
  assert.ok(rdDrop.metrics.hrZ >= 2);
  assert.ok(rdDrop.score < rdStrong.score - 25);
  assert.ok(rdDrop.why.some(w => w.includes('Sâu+REM')));
  assert.ok(rdDrop.why.some(w => w.includes('HR đêm')));

  // Vietnamese breakdown renderer displays z-score and stage trend cleanly
  const html = GymTools.renderReadinessBreakdownHTML(rdDrop, { lang: 'vi' });
  assert.ok(html.includes('Sâu + REM'));
  assert.ok(html.includes('HR đêm'));
  assert.ok(html.includes('z +'));
});

test('Readiness v2: consumes real ingestMiCloud and ingestHealth outputs end-to-end', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const baseDay = '2026-12-10';
  const sleepDaily = [];
  const hrDaily = [];
  for (let i = 0; i < 6; i++) {
    const d = L.addDays(baseDay, i);
    const utcMidnight = Math.floor(Date.parse(d + 'T00:00:00Z') / 1000);
    const bed = utcMidnight - 2 * 3600;
    const wake = utcMidnight + 6 * 3600;
    sleepDaily.push({
      time: utcMidnight,
      value: JSON.stringify({
        sleep_score: 84,
        segment_details: [{
          bedtime: bed, wake_up_time: wake, duration: 450,
          sleep_deep_duration: 90, sleep_light_duration: 255, sleep_rem_duration: 105, sleep_awake_duration: 30,
          avg_hr: 53, min_hr: 49,
        }],
      }),
    });
    hrDaily.push({ time: utcMidnight, value: JSON.stringify({ avg_rhr: 55, min_hr: 48, max_hr: 120 }) });
  }
  L.ingestMiCloud(db, { sleepDaily, hrDaily, sleepRaw: [], hrRaw: [], restRaw: [], stepsDaily: [], sports: [] });

  const targetDate = L.addDays(baseDay, 5);
  const rdMi = GymTools.computeReadinessV2(db, targetDate);
  assert.ok(rdMi);
  assert.equal(rdMi.confidence, 'high');
  assert.equal(rdMi.metrics.hrSource, 'night_hr');
  assert.equal(rdMi.sleepStageTrend.available, true);
  assert.equal(rdMi.sleepStageTrend.deepMin, 90);
  assert.equal(rdMi.sleepStageTrend.remMin, 105);
  assert.equal(rdMi.level, 'good');

  // Health Connect path with hourly HR only (no official resting HR, no sleep.avgHr) -> graceful night_hr_est fallback
  const dbHc = L.normalizeDB(L.seedDB(SEED));
  const hcDate = '2026-12-17';
  const hrHourly = [];
  const sleepSamples = [];
  for (let i = 0; i < 5; i++) {
    const d = L.addDays(hcDate, -i);
    const startIso = `${d}T00:00:00`;
    const endIso = `${d}T07:30:00`;
    sleepSamples.push({
      startDate: startIso,
      endDate: endIso,
      hasStageData: true,
      stages: [
        { stage: 'deep', durationMinutes: 85, startDate: `${d}T00:00:00`, endDate: `${d}T01:25:00` },
        { stage: 'light', durationMinutes: 255, startDate: `${d}T01:25:00`, endDate: `${d}T05:40:00` },
        { stage: 'rem', durationMinutes: 95, startDate: `${d}T05:40:00`, endDate: `${d}T07:15:00` },
        { stage: 'awake', durationMinutes: 15, startDate: `${d}T07:15:00`, endDate: `${d}T07:30:00` },
      ],
    });
    for (const hr of [0, 1, 2, 3, 4, 5, 10, 14]) {
      const hh = String(hr).padStart(2, '0');
      const bpm = hr <= 5 ? (i === 0 ? 58 : 52) : 78;
      hrHourly.push({ startDate: `${d}T${hh}:00:00`, values: { min: bpm - 2, max: bpm + 4, average: bpm } });
    }
  }
  L.ingestHealth(dbHc, { sleep: sleepSamples, hrHourly });

  const rdHc = GymTools.computeReadinessV2(dbHc, hcDate);
  assert.ok(rdHc);
  assert.equal(rdHc.metrics.hrSource, 'night_hr_est');
  assert.equal(rdHc.dataCoverage.usedEstimatedHr, true);
  assert.equal(rdHc.sleepStageTrend.available, true);
  assert.ok(rdHc.metrics.hrZ > 0);
  assert.ok(rdHc.fallbackNote && rdHc.fallbackNote.includes('ước tính'));
});

test('Readiness v2: graceful fallback when watch data is sparse (building baseline, sleep-only, manual sleep, empty DB)', () => {
  const today = '2026-12-17';

  // 1. Completely empty DB -> returns null so UI shows manual picker / sync prompt
  const empty = L.normalizeDB(L.seedDB(SEED));
  assert.equal(GymTools.computeReadinessV2(empty, today), null);

  // 2. Sparse baseline: only 1 prior night of HR -> hrZ is null, no NaN, clear Vietnamese fallbackNote
  const sparseBase = L.normalizeDB(L.seedDB(SEED));
  sparseBase.health.days[L.addDays(today, -1)] = { sleep: { h: 7.4, avgHr: 54 }, restHr: 55 };
  sparseBase.health.days[today] = { sleep: { h: 7.5, avgHr: 55 }, restHr: 56 };
  const rdBuild = GymTools.computeReadinessV2(sparseBase, today);
  assert.ok(rdBuild);
  assert.equal(rdBuild.metrics.hrZ, null);
  assert.equal(rdBuild.dataCoverage.hrBaselineDays, 1);
  assert.equal(rdBuild.sparse, true);
  assert.equal(Number.isFinite(rdBuild.score), true);
  assert.ok(rdBuild.fallbackNote.includes('1/3'));

  // 3. Sleep-only (HC stopped syncing HR) with stages -> still computes valid score & sleepStageTrend
  const sleepOnly = L.normalizeDB(L.seedDB(SEED));
  sleepOnly.health.days[today] = {
    sleep: { h: 7.2, inBedH: 7.6, deepMin: 80, remMin: 95, lightMin: 257, awakeMin: 24 },
  };
  const rdSleepOnly = GymTools.computeReadinessV2(sleepOnly, today);
  assert.ok(rdSleepOnly);
  assert.equal(rdSleepOnly.metrics.hrValue, null);
  assert.equal(rdSleepOnly.metrics.hrZ, null);
  assert.equal(rdSleepOnly.sleepStageTrend.available, true);
  assert.equal(rdSleepOnly.sparse, true);
  assert.equal(rdSleepOnly.level, 'good');
  assert.ok(rdSleepOnly.fallbackNote.includes('Thiếu HR'));

  // 4. Manual sleep fallback from today's logged workout when watch did not sync
  const manualDb = L.normalizeDB(L.seedDB(SEED));
  const w = addDoneWorkout(manualDb, today, [{ exId: 'strength-a-0', sets: [{ kg: 20, reps: 10 }] }]);
  w.sleepH = 5.5;
  const rdManual = GymTools.computeReadinessV2(manualDb, today);
  assert.ok(rdManual);
  assert.equal(rdManual.dataCoverage.usedManualSleep, true);
  assert.equal(rdManual.confidence, 'low');
  assert.equal(rdManual.metrics.sleepH, 5.5);
  assert.ok(rdManual.score < 80);

  // 5. Recent 3-day fallback when allowRecentFallback is explicitly enabled
  const recentDb = L.normalizeDB(L.seedDB(SEED));
  recentDb.health.days[L.addDays(today, -1)] = { sleep: { h: 7.2, avgHr: 54 }, restHr: 55 };
  recentDb.health.days[L.addDays(today, -2)] = { sleep: { h: 7.0, avgHr: 55 }, restHr: 56 };
  assert.equal(GymTools.computeReadinessV2(recentDb, today), null);
  const rdRec = GymTools.computeReadinessV2(recentDb, today, { allowRecentFallback: true });
  assert.ok(rdRec);
  assert.equal(rdRec.dataCoverage.usedRecentFallback, true);
  assert.equal(rdRec.confidence, 'low');
  assert.ok(rdRec.fallbackNote.includes('3 ngày'));
});

// =========================================================================
// C. 100% BACKWARD-COMPATIBLE CSV EXPORT SCHEMA INVARIANT
// =========================================================================

test('CSV export preserves 100% backward-compatible 30-column one-row-per-set schema', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  db.settings.priorityMuscles = ['Ngực', 'Vai', 'Lưng'];
  db.settings.muscleTargets = { 'Ngực': { min: 12, max: 18 } };
  addDoneWorkout(db, '2026-12-16', [
    {
      exId: 'strength-a-0',
      sets: [
        { kg: 25, reps: 10, rir: 2 },
        { kg: 25, reps: 9, rir: 1 },
        { kg: 25, reps: 8, done: false },
      ],
    },
  ]);

  assert.equal(L.CSV_COLS.length, 30);
  const csv = L.toCSV(db);
  const lines = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  assert.equal(lines.length, 3); // header + 2 done sets
  assert.equal(lines[0], L.CSV_COLS.join(','));
  assert.equal(lines[1].split(',').length, 30);
});
