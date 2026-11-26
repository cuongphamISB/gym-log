// node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const L = require('../js/logic.js');
global.self = global;
require('../js/seed.js');
const SEED = global.SEED;

function doneWorkout(db, date, exId, sets, extra = {}) {
  const ex = db.exercises.find(e => e.id === exId);
  const t = db.templates.find(t => t.items.some(i => i.exerciseId === exId));
  const w = L.newWorkout(db, null, date);
  const it = L.newItem(db, ex, t.items.find(i => i.exerciseId === exId));
  it.sets = sets.map(s => ({ done: true, ...s }));
  w.items.push(it);
  Object.assign(w, { status: 'done', endedAt: w.startedAt }, extra);
  db.workouts.push(w);
  return w;
}

test('seed has stable ids and parsed targets', () => {
  const db = L.seedDB(SEED);
  assert.equal(db.exercises.length, 25);
  const a = db.templates.find(t => t.id === 'strength-a');
  assert.deepEqual(a.items[0], { exerciseId: 'strength-a-0', sets: 3, repLow: 8, repHigh: 12, rest: 90 });
  assert.ok(!db.templates.some(t => t.items.some(i => i.exerciseId === 'cardio-3')), 'info card not in templates');
});

test('num accepts comma decimal and rejects junk', () => {
  assert.equal(L.num('12,5'), 12.5);
  assert.equal(L.num(''), null);
  assert.equal(L.num('abc'), null);
  assert.equal(L.num(0), 0);
});

test('e1rm and volume per type', () => {
  assert.equal(L.e1rm({ kg: 20, reps: 10 }, 'weight'), 26.7);
  assert.equal(L.e1rm({ kg: 20, reps: 10, repsB: 8 }, 'unilateral'), 25.3); // uses weaker side
  assert.equal(L.e1rm({ kg: 20, reps: 20 }, 'weight'), null);
  assert.equal(L.e1rm({ kg: 10, reps: 10 }, 'band'), null);
  assert.equal(L.setVolume({ kg: 20, reps: 10, repsB: 9 }, 'unilateral'), 380);
});

test('CSV: one row per done set, skips unchecked, escapes, BOM', () => {
  const db = L.seedDB(SEED);
  const w = doneWorkout(db, '2026-11-02', 'strength-a-0', [{ kg: 20, reps: 10, rir: 2 }, { kg: 20, reps: 9, rir: 1, note: 'vai hơi đau, "nhẹ"' }], { notes: 'a,b' });
  w.items[0].sets.push({ done: false, kg: 99, reps: 1 });
  const csv = L.toCSV(db);
  assert.ok(csv.startsWith('﻿'));
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0].replace('﻿', ''), L.CSV_COLS.join(','));
  assert.ok(lines[2].includes('"vai hơi đau, ""nhẹ"""'));
  assert.ok(lines[1].includes('"a,b"'));
  assert.ok(!csv.includes(',99,'));
});

test('legacy v4 import maps index->exercise id and cardio fields', () => {
  const raw = {
    type: 'FitnessCoachBackup', version: 4, data: {
      history: [
        { id: 'abc', date: '2026-10-01', session: 'strength-a', duration: '50', rpe: '7', sleep: '6.5', notes: 'ok', timestamp: '2026-10-01T01:00:00Z',
          sets: { 1: [{ kg: '14', reps: '10', rir: '2', repsOther: '9', rirOther: '1', at: 'x' }], 0: [{ kg: '20', reps: '8', rir: '' }] } },
        { id: 'def', date: '2026-10-02', session: 'cardio', sets: { 0: [{ kg: '3.2', reps: '25', rir: '4' }] } },
      ],
      drafts: { '2026-10-03|strength-b': { date: '2026-10-03', session: 'strength-b', sets: { 4: [{ kg: '8', reps: '12', rir: '2' }] } }, 'empty|x': { sets: {} } },
    },
  };
  const r = L.parseBackup(raw, SEED);
  assert.equal(r.kind, 'legacy');
  assert.equal(r.workouts.length, 3);
  assert.equal(r.drafts, 1);
  const a = r.workouts[0];
  assert.deepEqual(a.items.map(i => i.exerciseId), ['strength-a-0', 'strength-a-1']);
  assert.equal(a.items[1].sets[0].repsB, 9);
  assert.equal(a.items[1].sets[0].rirB, 1);
  assert.equal(a.items[0].sets[0].rir, null);
  assert.equal(a.durationMin, 50);
  const c = r.workouts[1].items[0].sets[0];
  assert.deepEqual([c.min, c.km, c.rpe], [25, 3.2, 4]);
  assert.equal(r.workouts[2].items[0].name, 'Biceps Curl');
  // re-import does not duplicate
  const db = L.seedDB(SEED);
  assert.equal(L.mergeWorkouts(db, r.workouts), 3);
  assert.equal(L.mergeWorkouts(db, L.parseBackup(raw, SEED).workouts), 0);
});

test('full backup roundtrip', () => {
  const db = L.seedDB(SEED);
  doneWorkout(db, '2026-11-02', 'strength-a-0', [{ kg: 20, reps: 10 }]);
  const r = L.parseBackup(JSON.parse(L.backupJSON(db)), SEED);
  assert.equal(r.kind, 'full');
  assert.equal(r.db.workouts.length, 1);
  assert.throws(() => L.parseBackup({ foo: 1 }, SEED));
});

test('double progression suggestion', () => {
  const db = L.seedDB(SEED);
  doneWorkout(db, '2026-11-02', 'strength-a-0', [{ kg: 20, reps: 12 }, { kg: 20, reps: 12 }, { kg: 20, reps: 12, warmup: false }]);
  const it = L.newItem(db, db.exercises[0], db.templates[0].items[0]);
  // 1st repHigh session holds for 2-session confirmation by default
  const sHold = L.suggestion(db, it, null, 1);
  assert.equal(sHold.status, 'hold_confirm');
  assert.equal(sHold.kg, 20);
  assert.ok(!sHold.up);
  // 2nd consecutive repHigh session at same load advances to 21kg
  doneWorkout(db, '2026-11-03', 'strength-a-0', [{ kg: 20, reps: 12 }, { kg: 20, reps: 12 }, { kg: 20, reps: 12 }]);
  const s = L.suggestion(db, it, null, 1);
  assert.equal(s.kg, 21); assert.ok(s.up);
  doneWorkout(db, '2026-11-04', 'strength-a-0', [{ kg: 21, reps: 9 }, { kg: 21, reps: 8 }]);
  const s2 = L.suggestion(db, it, null, 1);
  assert.equal(s2.kg, 21); assert.equal(s2.reps, 9);
  doneWorkout(db, '2026-11-06', 'strength-a-0', [{ kg: 22, reps: 6 }]);
  assert.match(L.suggestion(db, it, null, 1).text, /dưới 8/);
});

test('PR detection ignores first-ever session and warmups', () => {
  const db = L.seedDB(SEED);
  const w1 = L.newWorkout(db, db.templates[0], '2026-11-01');
  w1.items[0].sets[0] = { done: true, kg: 20, reps: 10 };
  assert.deepEqual(L.detectPR(db, w1, w1.items[0], w1.items[0].sets[0]), []);
  w1.status = 'done';
  db.workouts.push(w1);
  const w2 = L.newWorkout(db, db.templates[0], '2026-11-03');
  const s = w2.items[0].sets[0] = { done: true, kg: 22, reps: 10 };
  const prs = L.detectPR(db, w2, w2.items[0], s);
  assert.deepEqual(prs.map(p => p.kind).sort(), ['e1rm', 'kg']);
  s.warmup = true;
  assert.deepEqual(L.detectPR(db, w2, w2.items[0], s), []);
});

test('weekly muscle sets: primary 1, secondary 0.5, warmups excluded', () => {
  const db = L.seedDB(SEED);
  doneWorkout(db, '2026-11-03', 'strength-a-0', [{ kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 10, reps: 10, warmup: true }]);
  const m = L.muscleSetsByWeek(db, 2, '2026-11-05');
  assert.deepEqual(m['2026-11-02'], { 'Ngực': 2, 'Tay sau': 1, 'Vai': 1 });
  assert.equal(L.weekStart('2026-11-08'), '2026-11-02'); // Sunday belongs to the Monday week
});

test('mergeSeed keeps user edits and adds new built-ins', () => {
  const db = L.seedDB(SEED);
  db.exercises[0].name = 'My press';
  db.exercises.pop();
  L.mergeSeed(db, SEED);
  assert.equal(db.exercises.length, 25);
  assert.equal(db.exercises[0].name, 'My press');
});

// ---------- health + nutrition ----------
function rawHealth() {
  return {
    sleep: [
      { startDate: '2026-11-05T16:30:00.000Z', endDate: '2026-11-05T23:30:00.000Z', hasStageData: true, stages: [
        { stage: 'light', durationMinutes: 240 }, { stage: 'deep', durationMinutes: 90 }, { stage: 'rem', durationMinutes: 60 }, { stage: 'awake', durationMinutes: 30 }] },
      // same night written by another app without stages -> must be de-duplicated
      { startDate: '2026-11-05T16:35:00.000Z', endDate: '2026-11-05T23:20:00.000Z' },
    ],
    steps: [{ startDate: '2026-11-05T17:00:00.000Z', value: 8123.4 }],
    activeKcal: [{ startDate: '2026-11-05T17:00:00.000Z', value: 512 }],
    totalKcal: [],
    restHr: [{ startDate: '2026-11-06T01:00:00.000Z', value: 58 }, { startDate: '2026-11-06T05:00:00.000Z', value: 55 }],
    hrv: [],
    weight: [{ startDate: '2026-11-06T00:30:00.000Z', value: 70.84 }],
    workouts: [{ platformId: 'hc1', workoutType: 'strengthTraining', duration: 3000, totalEnergyBurned: 310.6, startDate: '2026-11-06T01:00:00.000Z', endDate: '2026-11-06T01:50:00.000Z', avgHr: 121, maxHr: 158 }],
  };
}

test('sleepByNight: wake-date bucketing, stages, de-dup', () => {
  const n = L.sleepByNight(rawHealth().sleep);
  const d = L.localDate(new Date('2026-11-05T23:30:00.000Z'));
  assert.deepEqual(Object.keys(n), [d]);
  assert.equal(n[d].asleepMin, 390);
  assert.equal(n[d].deepMin, 90);
  assert.equal(n[d].sessions, 1);
});

test('ingestHealth fills days, body weight (not over manual), and matches workouts', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const w = doneWorkout(db, L.localDate(new Date('2026-11-06T01:10:00.000Z')), 'strength-a-0', [{ kg: 20, reps: 10 }]);
  w.startedAt = '2026-11-06T01:05:00.000Z'; w.endedAt = '2026-11-06T01:55:00.000Z';
  const r = L.ingestHealth(db, rawHealth());
  assert.equal(r.matched, 1);
  assert.equal(w.avgHr, 121); assert.equal(w.kcal, 311);
  const wd = L.localDate(new Date('2026-11-05T23:30:00.000Z'));
  assert.equal(db.health.days[wd].sleep.h, 6.5);
  assert.equal(db.body.length, 1); assert.equal(db.body[0].src, 'hc');
  // a manual weight on the same day is never overwritten; re-sync is idempotent
  db.body[0] = { date: db.body[0].date, kg: 71.5 };
  L.ingestHealth(db, rawHealth());
  assert.equal(db.body[0].kg, 71.5);
  assert.equal(db.health.sessions.length, 1);
});

test('readiness levels from sleep and resting HR baseline', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const today = '2026-11-07';
  for (let i = 1; i <= 14; i++) db.health.days[L.addDays(today, -i)] = { restHr: 55 };
  db.health.days[today] = { sleep: { h: 7.4 }, restHr: 56 };
  assert.equal(L.readiness(db, today).level, 'good');
  db.health.days[today] = { sleep: { h: 5.5 }, restHr: 63 };
  const r = L.readiness(db, today);
  assert.equal(r.level, 'low'); assert.equal(r.rhrDelta, 8);
  assert.equal(L.readiness(L.normalizeDB(L.seedDB(SEED)), today), null);
});

test('nutrition targets: BMR fallback, watch TDEE, goal offsets, trend', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const today = '2026-11-07';
  assert.equal(L.nutritionTargets(db, today).kcal, null);
  db.profile = { sex: 'male', heightCm: 180, age: 30 };
  db.body.push({ date: '2026-10-20', kg: 72 }, { date: '2026-10-27', kg: 71.5 }, { date: '2026-11-03', kg: 71 });
  assert.equal(L.bmr(db.profile, 71), 1690);
  let t = L.nutritionTargets(db, today);
  assert.equal(t.kcal, Math.round(1690 * 1.45 / 10) * 10);
  assert.equal(t.protein, 128);
  assert.equal(t.trend, -0.5);
  for (let i = 1; i <= 4; i++) db.health.days[L.addDays(today, -i)] = { totalKcal: 2600 };
  db.nutrition.goal = 'cut';
  t = L.nutritionTargets(db, today);
  assert.equal(t.tdee.value, 2600); assert.equal(t.kcal, 2200); assert.equal(t.protein, 142);
  db.nutrition.days[today] = { entries: [{ kcal: 600, p: 40 }, { kcal: '450,5', p: 30 }] };
  assert.deepEqual([L.intake(db, today).kcal, L.intake(db, today).protein], [1051, 70]);
  const csv = L.toDailyCSV(db).trim().split('\r\n');
  assert.equal(csv[0].replace('﻿', ''), L.DAILY_COLS.join(','));
  assert.ok(csv.some(l => l.startsWith(today) && l.includes(',1051,70,')));
});

test('detail health data: sleep segments, summed total kcal, hourly HR/steps, workout HR zones', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const raw = rawHealth();
  raw.sleep[0].stages = [
    { stage: 'light', startDate: '2026-11-05T16:30:00.000Z', endDate: '2026-11-05T20:30:00.000Z', durationMinutes: 240 },
    { stage: 'deep', startDate: '2026-11-05T20:30:00.000Z', endDate: '2026-11-05T22:00:00.000Z', durationMinutes: 90 },
  ];
  raw.totalKcal = [{ startDate: '2026-11-06T01:00:00.000Z', value: 1200.4 }, { startDate: '2026-11-06T09:00:00.000Z', value: 1300.2 }];
  raw.hrHourly = [{ startDate: '2026-11-06T01:00:00.000Z', values: { min: 60, max: 150, average: 98.6 } }, { startDate: '2026-11-06T02:00:00.000Z', values: { min: 55, max: 80, average: 66 } }];
  raw.stepsHourly = [{ startDate: '2026-11-06T01:00:00.000Z', value: 1500 }];
  raw.workouts[0].hrSeries = [[0, 100], [30, 140], [60, 160], [90, 175]];
  L.ingestHealth(db, raw);
  const wd = L.localDate(new Date('2026-11-05T23:30:00.000Z'));
  assert.equal(db.health.days[wd].sleep.seg.length, 2);
  assert.equal(db.health.days[wd].sleep.seg[1][2], 'd');
  const d6 = L.localDate(new Date('2026-11-06T01:00:00.000Z'));
  assert.equal(db.health.days[d6].totalKcal, 2501);
  assert.equal(db.health.days[d6].hrMin, 55); assert.equal(db.health.days[d6].hrMax, 150);
  assert.deepEqual(Object.values(db.health.days[d6].stepsH), [1500]);
  assert.equal(db.health.sessions[0].hr.length, 4);
  // zones with max HR 190: 100=52%->z0, 140=73%->z2, 160=84%->z3, 175=92%->z4
  assert.deepEqual(L.zoneMinutes(db.health.sessions[0].hr, 190), [0.5, 0, 0.5, 0.5, 0.5]);
  assert.equal(L.maxHrFor({ profile: { age: 30 } }), 187);
});

test('sleepByNight keeps naps out of the night and joins split nights', () => {
  const n = L.sleepByNight([
    { startDate: '2026-11-22T18:04:00Z', endDate: '2026-11-23T00:00:00Z' },   // night part 1
    { startDate: '2026-11-23T00:40:00Z', endDate: '2026-11-23T02:04:00Z' },   // night part 2 (40 min gap)
    { startDate: '2026-11-23T09:48:00Z', endDate: '2026-11-23T10:13:00Z' },   // afternoon nap
  ]);
  const d = L.localDate(new Date('2026-11-23T02:04:00Z'));
  assert.equal(n[d].sessions, 2);
  assert.equal(n[d].napMin, 25);
  assert.equal(n[d].end, '2026-11-23T02:04:00Z');
  assert.equal(Math.round(n[d].asleepMin), 356 + 84);
});

test('ingestMiCloud: sleep with stages+score, resting HR, hourly HR, steps, watch workouts', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const bed = 1795458900, wake = 1795483500; // 2026-11-24 local night
  const data = {
    sleepDaily: [{ time: 1795478400, value: JSON.stringify({ sleep_score: 87, avg_spo2: 96, segment_details: [
      { bedtime: bed, wake_up_time: wake, duration: 410, sleep_deep_duration: 154, sleep_light_duration: 153, sleep_rem_duration: 103, sleep_awake_duration: 0, avg_hr: 52, min_hr: 45, awake_count: 0 },
      { bedtime: 1795512000, wake_up_time: 1795513500, duration: 25 }] }) }],
    sleepRaw: [{ value: JSON.stringify({ bedtime: bed, avg_breath: 17, items: [{ start_time: bed, end_time: bed + 1200, state: 3 }, { start_time: bed + 1200, end_time: bed + 4000, state: 2 }, { start_time: bed + 4000, end_time: bed + 4300, state: 4 }] }) }],
    hrDaily: [{ time: 1795478400, value: JSON.stringify({ avg_hr: 57, avg_rhr: 69, min_hr: 45, max_hr: 102, fat_burning_hr_zone_duration: 600 }) }],
    restRaw: [{ value: JSON.stringify({ bpm: 59, date_time: 1795392000 }) }],
    hrRaw: [{ value: JSON.stringify({ time: 1795500000, bpm: 90 }) }, { value: JSON.stringify({ time: 1795500060, bpm: 110 }) }, { value: JSON.stringify({ time: 1795500120, bpm: 130 }) }],
    stepsDaily: [{ time: 1795478400, value: JSON.stringify({ steps: 3970, calories: 117, distance: 2543 }) }],
    sports: [{ sid: 'x', value: JSON.stringify({ start_time: 1795499990, end_time: 1795500200, duration: 210, calories: 30, avg_hrm: 110, max_hrm: 130, hrm_fat_burning_duration: 120, hrm_aerobic_duration: 60, train_effect: 2.1, train_load: 15, recover_time: 6, sport_type: 320 }) }],
  };
  // a Health Connect copy of the same workout must be replaced
  db.health.sessions.push({ id: 'hc1', start: new Date(1795499990000).toISOString(), end: new Date(1795500200000).toISOString(), avgHr: 1 });
  const r = L.ingestMiCloud(db, data);
  assert.equal(r.nights, 1); assert.equal(r.sessions, 1);
  const d = db.health.days['2026-11-24'];
  assert.equal(d.sleep.h, 6.8); assert.equal(d.sleep.score, 87); assert.equal(d.sleep.napMin, 25); assert.equal(d.sleep.breath, 17);
  assert.deepEqual(d.sleep.seg.map(s => s[2]), ['l', 'd', 'r']);
  assert.equal(d.restHr, 69); assert.equal(d.restHrEst, false); assert.deepEqual(d.hrZonesMin, [0, 10, 0, 0, 0]);
  assert.equal(d.steps, 3970); assert.equal(d.activeKcal, 117); assert.equal(d.distanceKm, 2.5);
  assert.equal(db.health.days['2026-11-23'].restHr, 59);
  assert.equal(db.health.sessions.length, 1);
  const s = db.health.sessions[0];
  assert.equal(s.src, 'mi'); assert.deepEqual(s.zonesMin, [0, 2, 1, 0, 0]); assert.equal(s.trainEffect, 2.1);
  assert.deepEqual(s.hr.map(p => p[1]), [90, 110, 130]);
  // idempotent
  L.ingestMiCloud(db, data); assert.equal(db.health.sessions.length, 1);
});

test('ingestMiCloud: stages found by overlap when raw night is shifted/split; stages kept across syncs', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const bed = 1795545000, wake = bed + 6 * 3600;
  const daily = [{ time: 1795564800, value: JSON.stringify({ sleep_score: 80, segment_details: [{ bedtime: bed, wake_up_time: wake, duration: 350 }] }) }];
  const raw = [
    { value: JSON.stringify({ bedtime: bed + 120, wake_up_time: bed + 3 * 3600, items: [{ start_time: bed + 120, end_time: bed + 3600, state: 3 }, { start_time: bed + 3600, end_time: bed + 3 * 3600, state: 2 }] }) },
    { value: JSON.stringify({ bedtime: bed + 3 * 3600, wake_up_time: wake, items: [{ start_time: bed + 3 * 3600, end_time: wake, state: 4 }] }) },
  ];
  L.ingestMiCloud(db, { sleepDaily: daily, sleepRaw: raw });
  const d = Object.values(db.health.days).find(x => x.sleep);
  assert.deepEqual(d.sleep.seg.map(s => s[2]), ['l', 'd', 'r']);
  L.ingestMiCloud(db, { sleepDaily: daily, sleepRaw: [] });   // later sync without raw rows
  assert.deepEqual(d.sleep.seg.map(s => s[2]), ['l', 'd', 'r']);
});

test('Health Connect fills stages for a Mi night without them; HC workouts never duplicate Mi ones', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const bed = 1795544400, wake = 1795572840;
  L.ingestMiCloud(db, { sleepDaily: [{ time: 1795564800, value: JSON.stringify({ sleep_score: 90, segment_details: [{ bedtime: bed, wake_up_time: wake, duration: 474 }] }) }], sleepRaw: [],
    sports: [{ sid: 's', value: JSON.stringify({ start_time: 1795500000, end_time: 1795503600, avg_hrm: 120 }) }] });
  const d = Object.values(db.health.days).find(x => x.sleep);
  assert.deepEqual(d.sleep.seg.map(x => x[2]), ['u']);
  const iso = t => new Date(t * 1000).toISOString();
  L.ingestHealth(db, { sleep: [{ startDate: iso(bed), endDate: iso(wake), hasStageData: true, stages: [
    { stage: 'light', startDate: iso(bed), endDate: iso(bed + 3600), durationMinutes: 60 }, { stage: 'deep', startDate: iso(bed + 3600), endDate: iso(wake), durationMinutes: 414 }] }],
    workouts: [{ platformId: 'hc', startDate: iso(1795500060), endDate: iso(1795503500), duration: 3440, hrSeries: [[0, 100], [30, 110]] }] });
  assert.equal(d.sleep.score, 90);                       // Mi totals kept
  assert.deepEqual(d.sleep.seg.map(x => x[2]), ['l', 'd']); // HC stages used
  assert.equal(db.health.sessions.length, 1);              // no duplicate
  assert.equal(db.health.sessions[0].hr.length, 2);        // HC HR curve copied onto the Mi session
  // next Mi sync without raw keeps the HC stages
  L.ingestMiCloud(db, { sleepDaily: [{ time: 1795564800, value: JSON.stringify({ sleep_score: 90, segment_details: [{ bedtime: bed, wake_up_time: wake, duration: 474 }] }) }], sleepRaw: [] });
  assert.deepEqual(d.sleep.seg.map(x => x[2]), ['l', 'd']);
});

test('progression v2: owned dumbbells, big jumps, RIR 0 grinding', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  db.settings.dumbbells = [4, 6, 8, 12];
  const ex = db.exercises.find(e => e.id === 'strength-c-2'); // DB Shoulder Press 8-12
  const tpl = db.templates.find(t => t.id === 'strength-c').items.find(i => i.exerciseId === ex.id);
  const it = L.newItem(db, ex, tpl);
  doneWorkout(db, '2026-11-11', ex.id, [{ kg: 6, reps: 12, rir: 2 }, { kg: 6, reps: 12, rir: 2 }]);
  doneWorkout(db, '2026-11-13', ex.id, [{ kg: 6, reps: 12, rir: 2 }, { kg: 6, reps: 12, rir: 2 }]);
  assert.equal(L.suggestion(db, it, null, 1).kg, 8);              // next owned dumbbell, not 7
  doneWorkout(db, '2026-11-14', ex.id, [{ kg: 8, reps: 12, rir: 1 }, { kg: 8, reps: 12, rir: 2 }]);
  doneWorkout(db, '2026-11-15', ex.id, [{ kg: 8, reps: 12, rir: 1 }, { kg: 8, reps: 12, rir: 2 }]);
  const s = L.suggestion(db, it, null, 1);                          // 8 -> 12 is +50%: grow reps first
  assert.equal(s.kg, 8); assert.match(s.text, /nhảy quá lớn/);
  doneWorkout(db, '2026-11-17', ex.id, [{ kg: 8, reps: 12, rir: 0 }, { kg: 8, reps: 12, rir: 1 }]);
  assert.match(L.suggestion(db, it, null, 1).text, /RIR 0/);        // ground out: hold the weight
  // barbell-type lift is not snapped to dumbbells
  const rdl = db.exercises.find(e => e.id === 'strength-b-0');
  doneWorkout(db, '2026-11-16', rdl.id, [{ kg: 80, reps: 12, rir: 2 }, { kg: 80, reps: 12, rir: 2 }]);
  doneWorkout(db, '2026-11-18', rdl.id, [{ kg: 80, reps: 12, rir: 2 }, { kg: 80, reps: 12, rir: 2 }]);
  assert.equal(L.suggestion(db, L.newItem(db, rdl, db.templates[1].items[0]), null, 2.5).kg, 82.5);
});

test('nextTemplate picks the strength template trained least recently', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const mk = (id, date) => { const w = L.newWorkout(db, db.templates.find(t => t.id === id), date); w.status = 'done'; db.workouts.push(w); };
  mk('strength-a', '2026-11-10'); mk('strength-b', '2026-11-12'); mk('outdoor', '2026-11-14'); mk('strength-c', '2026-11-15');
  assert.equal(L.nextTemplate(db, '2026-11-18').due.id, 'strength-a');
});

test('program v2: replaces only untouched GPT templates, adds exercises, halves the 11/11 totals once', () => {
  const vm = require('vm');
  const ctx = { self: {} }; ctx.self.SEED = JSON.parse(JSON.stringify(SEED));
  vm.runInNewContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'program.js'), 'utf8'), ctx);
  const db = L.normalizeDB(L.seedDB(SEED));               // old v1 templates as on the phone
  db.templates.find(t => t.id === 'strength-c').items.pop(); // user edited C: must stay untouched
  L.mergeSeed(db, ctx.self.SEED);
  assert.ok(db.exercises.some(e => e.id === 'x-csrow'));
  const w = doneWorkout(db, '2026-11-11', 'strength-b-0', [{ kg: 40, reps: 12 }, { kg: '80', reps: 8 }]);
  const r = L.migrateProgramV2(db, ctx.self.PROGRAM_V1, ctx.self.PROGRAM_V2, '2026-11-25');
  assert.deepEqual(r.templates.sort(), ['Outdoor / PowerBand', 'Strength A', 'Strength B']);
  assert.equal(db.templates.find(t => t.id === 'strength-b').items[1].exerciseId, 'x-csrow');
  assert.equal(db.templates.find(t => t.id === 'strength-c').items.length, 4);
  assert.deepEqual(w.items[0].sets.map(s => +s.kg), [20, 40]);
  const again = L.migrateProgramV2(db, ctx.self.PROGRAM_V1, ctx.self.PROGRAM_V2);
  assert.equal(again.kgFixed, 0); assert.deepEqual(w.items[0].sets.map(s => +s.kg), [20, 40]);
  assert.equal(db.exercises.find(e => e.id === 'strength-b-0').name, 'Romanian Deadlift (tạ đơn)');
});

// =========================================================================
// v2.0 Integration & Zero-Regression Suite
// =========================================================================
const fs = require('fs');
const vm = require('vm');
const { performance } = require('perf_hooks');
const CatalogPro = require('../js/catalog-pro.js');
const BodyMap = require('../js/body-map.js');
const ProgramsPro = require('../js/programs-library.js');
const GymTools = require('../js/tools-pro.js');
const I18n = require('../js/i18n.js');
const InstallGuide = require('../js/install-guide.js');

function buildFullV2Seed() {
  const ctx = { self: {} };
  ctx.self.SEED = JSON.parse(JSON.stringify(SEED));
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'program.js'), 'utf8'), ctx);
  CatalogPro.install(ctx.self.SEED);
  return ctx.self.SEED;
}

test('zero-regression schema invariants: CSV_COLS === 30 and DAILY_COLS === 15', () => {
  assert.equal(L.CSV_COLS.length, 30);
  assert.equal(L.DAILY_COLS.length, 15);
  assert.equal(L.CSV_COLS[0], 'date');
  assert.equal(L.CSV_COLS[29], 'workout_note');
  assert.equal(L.DAILY_COLS[0], 'date');
  assert.equal(L.DAILY_COLS[14], 'hard_sets');
});

test('CatalogPro: installs 239 exercises (220+), enriches seed metadata, searches & finds 1-tap substitutes', () => {
  const proSeed = buildFullV2Seed();
  assert.ok(proSeed.exercises.length >= 220, `expected >= 220 exercises, got ${proSeed.exercises.length}`);
  assert.equal(proSeed.exercises.length, 239);

  // Existing user DB receives enriched metadata and new exercises without losing custom edits
  const db = L.seedDB(SEED);
  db.exercises[0].name = 'Custom Bench Name';
  L.mergeSeed(db, proSeed);
  assert.equal(db.exercises.length, 239);
  assert.equal(db.exercises[0].name, 'Custom Bench Name');
  assert.equal(db.exercises[0].equipment, 'dumbbell');
  assert.equal(db.exercises[0].loadMode, 'per_side_db');

  const homeSubs = CatalogPro.findSubstitutes('strength-a-0', proSeed.exercises, 'home');
  assert.ok(homeSubs.length >= 2);
  assert.ok(homeSubs.every(s => ['dumbbell', 'bodyweight', 'band', 'kettlebell'].includes(s.equipment)));

  const gymSubs = CatalogPro.findSubstitutes('strength-a-0', proSeed.exercises, 'gym');
  assert.ok(gymSubs.some(s => s.equipment === 'barbell' || s.equipment === 'machine'));

  const viHits = CatalogPro.search('day nguc ta don', proSeed.exercises);
  assert.ok(viHits.length >= 1);
});

test('exerciseHistory revision-keyed WeakMap cache renders 239 exercises in <2ms and invalidates on edits', () => {
  const proSeed = buildFullV2Seed();
  const db = L.seedDB(proSeed);
  for (let d = 0; d < 50; d++) {
    const date = L.addDays('2026-09-01', d);
    const w = L.newWorkout(db, db.templates[d % 3], date);
    for (const it of w.items) {
      it.sets = [{ done: true, kg: 20 + (d % 5), reps: 10, rir: 2 }, { done: true, kg: 20 + (d % 5), reps: 9, rir: 1 }];
    }
    w.status = 'done';
    w.endedAt = w.startedAt;
    db.workouts.push(w);
  }
  // Prime revision-keyed cache (as app.js save()/bumpRev(db) does), then benchmark 239 exercise history + bests lookups
  L.bumpRev(db);
  L.exerciseHistory(db, proSeed.exercises[0].id);
  const t0 = performance.now();
  let nonEmpty = 0;
  for (const ex of proSeed.exercises) {
    if (L.exerciseHistory(db, ex.id).length) nonEmpty++;
    L.bests(db, ex.id);
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(nonEmpty >= 10);
  assert.ok(elapsedMs < 2, `expected <2ms cached lookup for ${proSeed.exercises.length} exercises, took ${elapsedMs.toFixed(3)}ms`);

  // Mutating db.workouts + bumpRev (or length change) invalidates the cache immediately
  const targetEx = proSeed.exercises.find(e => L.exerciseHistory(db, e.id).length === 0 && e.type === 'weight');
  const wNew = L.newWorkout(db, null, '2026-11-25');
  const itNew = L.newItem(db, targetEx);
  itNew.sets = [{ done: true, kg: 30, reps: 8 }];
  wNew.items.push(itNew); wNew.status = 'done'; wNew.endedAt = wNew.startedAt;
  db.workouts.push(wNew);
  assert.equal(L.exerciseHistory(db, targetEx.id).length, 1);
});

test('weighted pull-ups/dips e1RM uses (bodyweight + added kg) when db.body has recent weight', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  // Direct helper checks
  assert.equal(L.e1rm({ kg: 15, reps: 5 }, 'bodyweight', 70), 99.2);
  assert.equal(L.e1rm({ reps: 12 }, 'bodyweight', 70), null); // unweighted stays reps-only (no fake Dead Bug e1RM)
  assert.equal(L.e1rm({ kg: 15, reps: 5 }, 'bodyweight', null), null);

  // End-to-end DB bests, PR detection & CSV export with recent body weight
  db.body.push({ date: '2026-11-20', kg: 68 });
  const w1 = L.newWorkout(db, null, '2026-11-21');
  const pullEx = db.exercises.find(e => e.id === 'x-pullup');
  const it1 = L.newItem(db, pullEx, { sets: 1, repLow: 5, repHigh: 10, rest: 120 });
  it1.sets = [{ done: true, kg: 10, reps: 6 }]; // (68 + 10) * (1 + 6/30) = 93.6
  w1.items.push(it1); w1.status = 'done'; w1.endedAt = w1.startedAt;
  db.workouts.push(w1);

  assert.equal(L.bests(db, 'x-pullup').e1rm, 93.6);
  const w2 = L.newWorkout(db, null, '2026-11-24');
  const it2 = L.newItem(db, pullEx, { sets: 1, repLow: 5, repHigh: 10, rest: 120 });
  it2.sets = [{ done: true, kg: 15, reps: 6 }]; // (68 + 15) * 1.2 = 99.6
  w2.items.push(it2);
  const prs = L.detectPR(db, w2, it2, it2.sets[0]);
  assert.deepEqual(prs.map(p => p.kind).sort(), ['e1rm', 'kg']);
  w2.status = 'done'; w2.endedAt = w2.startedAt; db.workouts.push(w2);
  assert.ok(L.toCSV(db).includes(',99.6,'));
});

test('ingestMiCloud restRaw uses local calendar day instead of UTC day shift', () => {
  const db = L.normalizeDB(L.seedDB(SEED));
  const localEarlyMorning = Math.floor(new Date(2026, 10, 25, 0, 30, 0).getTime() / 1000); // Nov 25 00:30 local
  L.ingestMiCloud(db, {
    restRaw: [{ value: JSON.stringify({ bpm: 53, date_time: localEarlyMorning }) }],
  });
  assert.ok(db.health.days['2026-11-25'], 'expected restRaw bucketed into local day 2026-11-25');
  assert.equal(db.health.days['2026-11-25'].restHr, 53);
});

test('Supersets: A1/A2 pairing, alternating dock order (A1 -> A2 without full rest, then full rest)', () => {
  const db = L.seedDB(SEED);
  const w = L.newWorkout(db, db.templates[0], '2026-11-25');
  // Pair items 0 and 1 into Superset A (A1 / A2)
  const linkRes = L.toggleSuperset(w.items, 0);
  assert.equal(linkRes.linked, true);
  const labels = L.supersetLabels(w.items);
  assert.equal(labels[0].tag, 'A1');
  assert.equal(labels[1].tag, 'A2');

  // Initial dock set is A1 set 0
  let cur = L.nextActiveSet(w);
  assert.equal(cur.it, w.items[0]);
  assert.equal(cur.i, 0);

  // Complete A1 set 0 -> must alternate to A2 set 0 with fullRest === false!
  w.items[0].sets[0].done = true;
  const r1 = L.shouldStartFullRest(w, w.items[0]);
  assert.equal(r1.fullRest, false);
  assert.equal(r1.supersetNextTag, 'A2');
  cur = L.nextActiveSet(w);
  assert.equal(cur.it, w.items[1]);
  assert.equal(cur.i, 0);

  // Complete A2 set 0 -> round 1 complete! Wraps to A1 set 1 with fullRest === true!
  w.items[1].sets[0].done = true;
  const r2 = L.shouldStartFullRest(w, w.items[1]);
  assert.equal(r2.fullRest, true);
  assert.equal(r2.supersetNextTag, 'A1');
  cur = L.nextActiveSet(w);
  assert.equal(cur.it, w.items[0]);
  assert.equal(cur.i, 1);

  // Unlinking A1 cleans up orphan partner A2
  const unlinkRes = L.toggleSuperset(w.items, 0);
  assert.equal(unlinkRes.linked, false);
  assert.equal(w.items[0].supersetGroup, undefined);
  assert.equal(w.items[1].supersetGroup, undefined);
});

test('BodyMap: renders Front + Back anatomical SVG in exercise & heatmap modes + 48x48 thumbs', () => {
  const proSeed = buildFullV2Seed();
  const exSvg = BodyMap.renderSVG({ exercise: proSeed.exercises[0], mode: 'exercise', lang: 'vi' });
  assert.ok(exSvg.startsWith('<svg'));
  assert.match(exSvg, /data-muscle="Ngực"[^>]*data-role="primary"/);
  assert.match(exSvg, /data-muscle="Tay sau"[^>]*data-role="secondary"/);

  const heatSvg = BodyMap.renderSVG({ mode: 'heatmap', heatVolumes: { 'Ngực': 11, 'Lưng': 3 }, targets: { 'Ngực': 10, 'Lưng': 12 }, lang: 'en' });
  assert.match(heatSvg, /data-muscle="Ngực"[^>]*data-tier="3"/);
  assert.match(heatSvg, /data-muscle="Lưng"[^>]*data-tier="1"/);

  const thumb = BodyMap.exerciseThumbSVG(proSeed.exercises.find(e => e.equipment === 'barbell'));
  assert.match(thumb, /width="48" height="48"/);
  assert.match(thumb, />BB</);
});

test('ProgramsPro: 10 universal tracks, 20s recommender, onboarding guard & non-destructive switcher', () => {
  const proSeed = buildFullV2Seed();
  assert.equal(ProgramsPro.TRACKS.length, 10);

  const freshDb = L.seedDB(proSeed);
  assert.equal(ProgramsPro.shouldShowOnboarding(freshDb), true);

  // Existing user with workouts/dumbbells is never prompted for onboarding
  const existingDb = L.normalizeDB(L.seedDB(proSeed));
  existingDb.settings.dumbbells = [5, 10, 15, 20];
  doneWorkout(existingDb, '2026-11-20', 'strength-a-0', [{ kg: 20, reps: 10 }]);
  assert.equal(ProgramsPro.shouldShowOnboarding(existingDb), false);

  const gluteRec = ProgramsPro.recommend({ sex: 'female', goal: 'glutes', equipment: 'full_gym', daysPerWeek: 4, minutes: 50 }, 'vi');
  assert.equal(gluteRec[0].id, 'glute-sculpt-4');
  const officeRec = ProgramsPro.recommend({ goal: 'posture', minutes: 30, daysPerWeek: 3 }, 'en');
  assert.equal(officeRec[0].id, 'busy-office-30');

  // Switching tracks preserves workouts, body weight & custom templates
  existingDb.body.push({ date: '2026-11-20', kg: 68 });
  existingDb.templates.push({ id: 'custom-sunday', name: 'My Custom Arm Day', short: 'C', days: [0], items: [] });
  const sw = ProgramsPro.applyTrack(existingDb, 'gym-ul-4', { lang: 'vi' });
  assert.equal(sw.ok, true);
  assert.equal(existingDb.workouts.length, 1);
  assert.equal(existingDb.body.length, 1);
  assert.ok(existingDb.templates.some(t => t.id === 'custom-sunday'));
  assert.equal(ProgramsPro.detectActiveTrackId(existingDb), 'gym-ul-4');
  L.mergeSeed(existingDb, proSeed); // must not resurrect removed default seed templates
  assert.ok(!existingDb.templates.some(t => t.id === 'strength-a'));
});

test('GymTools: IPF/Spinlock plate calculator, warm-up generator, Strong & Garmin CSV imports', () => {
  const p100 = GymTools.calcPlates(100, 'olympic');
  assert.equal(p100.exact, true);
  assert.deepEqual(p100.platesPerSide, [25, 15]); // IPF heaviest-first (25kg red + 15kg yellow = 40kg/side)
  assert.ok(p100.svg.includes('<svg'));

  const p100NoRed = GymTools.calcPlates(100, { bar: 'olympic', plates: [20, 15, 10, 5, 2.5, 1.25] });
  assert.deepEqual(p100NoRed.platesPerSide, [20, 20]);

  const spin = GymTools.calcPlates(22, 'spinlock');
  assert.equal(spin.actualKg, 22);
  assert.deepEqual(spin.platesPerSide, [10]);

  const bbWarms = GymTools.generateWarmups(100, 8, { bar: 'olympic', kgStep: 2.5 });
  assert.deepEqual(bbWarms.map(w => [w.kg, w.reps]), [[40, 8], [60, 5], [80, 2]]);

  const dbWarms = GymTools.generateWarmups(25, 10, { dumbbells: [5, 7.5, 10, 12.5, 15, 20, 25], isDumbbell: true });
  assert.deepEqual(dbWarms.map(w => w.kg), [10, 15, 20]);

  // Strong CSV import (warmup, lbs -> kg conversion, rest-timer skip, idempotent re-import)
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const strongCsv = [
    'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE',
    '2026-11-10 18:00:00,Push Day,55m,Incline Bench Press (Dumbbell),W,25,10,0,0,,,',
    '2026-11-10 18:00:00,Push Day,55m,Incline Bench Press (Dumbbell),1,50,10,0,0,Good depth,Solid session,8',
    '2026-11-10 18:00:00,Push Day,55m,Incline Bench Press (Dumbbell),Rest Timer,0,0,0,90,,,',
    '2026-11-10 18:00:00,Push Day,55m,Cable Tricep Pushdown,1,40,12,0,0,,,9',
  ].join('\n');
  const imp1 = GymTools.importExternalWorkoutCSV(strongCsv, db, { unit: 'lbs' });
  assert.equal(imp1.format, 'strong');
  assert.equal(imp1.addedWorkouts, 1);
  assert.equal(imp1.workouts[0].items[0].sets[0].warmup, true);
  assert.equal(imp1.workouts[0].items[0].sets[1].kg, 22.7); // 50 lbs -> 22.7 kg
  const imp2 = GymTools.importExternalWorkoutCSV(strongCsv, db, { unit: 'lbs' });
  assert.equal(imp2.addedWorkouts, 0);

  // Garmin Health CSV import (keeps SpO2, ignores Stress)
  const garminCsv = [
    'Calendar Date,Weight,Sleep Duration,Sleep Score,Resting Heart Rate,HRV,Pulse Ox,Steps,Stress',
    '2026-11-24,68.4 kg,7h 30m,86,54 bpm,68 ms,97%,9240,42',
  ].join('\n');
  const hImp = GymTools.importExternalHealthCSV(garminCsv, db);
  assert.equal(hImp.format, 'garmin');
  assert.equal(hImp.daysUpdated, 1);
  assert.equal(db.body.find(b => b.date === '2026-11-24').kg, 68.4);
  assert.equal(db.health.days['2026-11-24'].spo2.avg, 97);
  assert.equal(db.health.days['2026-11-24'].stress, undefined);
});

test('GymTools: Readiness v2 (0-100, MAD z-score, no stress), Weekly TDEE Auto-Tune, Muscle Bands & Share Card', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const today = '2026-11-25';
  for (let i = 1; i <= 20; i++) {
    const d = L.addDays(today, -i);
    db.health.days[d] = { sleep: { h: 7.6, score: 85, avgHr: 52 + (i % 2), breath: 14, spo2: 97 }, restHr: 54, spo2: { avg: 97 } };
  }
  db.health.days[today] = { sleep: { h: 7.8, score: 88, avgHr: 52, breath: 14, spo2: 97 }, restHr: 53, spo2: { avg: 97 } };
  const rdGood = GymTools.computeReadinessV2(db, today);
  assert.equal(rdGood.stressUsed, false);
  assert.equal(rdGood.level, 'good');
  assert.ok(rdGood.score >= 85);

  // Night HR spike + respiratory shift triggers early illness warning
  db.health.days[today] = { sleep: { h: 5.8, score: 58, avgHr: 64, breath: 17.5, spo2: 93 }, restHr: 64, spo2: { avg: 93 } };
  const rdSick = GymTools.computeReadinessV2(db, today);
  assert.equal(rdSick.earlyIllnessWarning, true);
  assert.equal(rdSick.level, 'low');

  // Weekly TDEE Auto-Tune: bulk with flat 68.0 kg weight over 14 days at 2700 kcal/day -> suggests +100 kcal
  db.nutrition.goal = 'bulk';
  for (let i = 0; i < 14; i++) {
    const d = L.addDays(today, -i);
    db.body.push({ date: d, kg: 68.0 });
    if (i < 7) db.nutrition.days[d] = { entries: [{ kcal: 2700, p: 140 }] };
  }
  const tune = GymTools.computeNutritionAutoTune(db, today);
  assert.equal(tune.ready, true);
  assert.equal(tune.estimatedTdee, 2700);
  assert.equal(tune.suggestedDeltaKcal, 100);

  // Muscle target bands + headless 1080x1350 Share Card
  const w = doneWorkout(db, today, 'strength-a-0', [{ kg: 25, reps: 10 }, { kg: 25, reps: 10 }, { kg: 25, reps: 10 }]);
  const mp = GymTools.muscleTargetProgress(db, today);
  assert.equal(mp.byMuscle['Ngực'].sets, 3);
  assert.equal(mp.byMuscle['Ngực'].status, 'below');
  return GymTools.exportShareCardPNG(w, db, 'vi').then(card => {
    assert.equal(card.ok, true);
    assert.equal(card.width, 1080);
    assert.equal(card.height, 1350);
    assert.ok(card.muscleMapSVG.includes('<svg'));
  });
});

test('I18n (VI default + EN switch), InstallGuide UA detection & sw.js v2.0.0 shell verification', () => {
  assert.equal(I18n.getLang(), 'vi');
  assert.equal(I18n.t('nav.today'), 'Hôm nay');
  I18n.setLang('en');
  assert.equal(I18n.t('nav.today'), 'Today');
  assert.equal(I18n.muscle('Ngực'), 'Chest');
  I18n.setLang('vi');

  const iosZalo = InstallGuide.detect('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo/24.05', { platform: 'iPhone', maxTouchPoints: 5 });
  assert.equal(iosZalo.isIOS, true);
  assert.equal(iosZalo.isInAppBrowser, true);
  assert.equal(iosZalo.inAppName, 'Zalo');

  const swSrc = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.match(swSrc, /VERSION\s*=\s*'gymlog-v2\.0\.0'/);
  assert.match(swSrc, /cache:\s*'reload'/);
  const shellMatch = swSrc.match(/const SHELL = \[([\s\S]*?)\];/);
  assert.ok(shellMatch);
  const shellFiles = [...shellMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(u => u !== './');
  for (const rel of shellFiles) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', rel)), `SHELL file missing on disk: ${rel}`);
  }
});

test('Supersets + Warm-up sets: completed warm-ups on A1 do not skip A1 working sets in nextActiveSet', () => {
  const w = {
    id: 'w-ss-warm',
    status: 'active',
    items: [
      {
        id: 'it-a1',
        exerciseId: 'strength-b-1',
        name: 'Incline DB Press',
        type: 'weight',
        supersetGroup: 'A',
        sets: [
          { kg: '12.5', reps: '8', warmup: true, done: true },
          { kg: '20', reps: '5', warmup: true, done: true },
          { kg: '25', reps: '2', warmup: true, done: true },
          { kg: '30', reps: '8', done: false },
          { kg: '30', reps: '8', done: false },
        ],
      },
      {
        id: 'it-a2',
        exerciseId: 'x-csrow',
        name: 'Chest-supported DB Row',
        type: 'weight',
        supersetGroup: 'A',
        sets: [
          { kg: '24', reps: '10', done: false },
          { kg: '24', reps: '10', done: false },
        ],
      },
    ],
  };

  // A1 has 3 done warm-ups + 0 done working sets; A2 has 0 done working sets -> A1 working Set 1 MUST come first!
  const first = L.nextActiveSet(w);
  assert.equal(first.it.id, 'it-a1');
  assert.equal(first.i, 3);

  // Completing A1 working Set 1 jumps to A2 working Set 1 without full rest
  w.items[0].sets[3].done = true;
  const rest1 = L.shouldStartFullRest(w, w.items[0]);
  assert.equal(rest1.fullRest, false);
  assert.equal(rest1.next.it.id, 'it-a2');
  assert.equal(rest1.next.i, 0);

  // Completing A2 working Set 1 triggers full rest and returns to A1 working Set 2
  w.items[1].sets[0].done = true;
  const rest2 = L.shouldStartFullRest(w, w.items[1]);
  assert.equal(rest2.fullRest, true);
  assert.equal(rest2.next.it.id, 'it-a1');
  assert.equal(rest2.next.i, 4);
});

test('Security & CI hardening: backup ID/date sanitization, shortSet/attribute XSS escaping & workflow manifest guard', () => {
  // 1. parseBackup (GymLogBackup) strips HTML/quote injection from entity IDs and normalizes malformed dates
  const base = L.seedDB(SEED);
  base.exercises.push({ id: 'ex"><img src=x onerror=alert(1)>', name: 'Fuzz Lift', type: 'band', muscles: ['Lưng'], custom: true });
  base.templates.push({ id: 'tpl"><svg onload=1>', name: 'Fuzz Tpl', items: [{ exerciseId: 'ex"><img src=x onerror=alert(1)>', sets: 2 }] });
  base.workouts.push({
    id: 'w"><img src=x onerror=alert(1)>',
    status: 'done',
    templateId: 'tpl"><svg onload=1>',
    name: 'Fuzz Session',
    date: '2026-11-20"><img src=x onerror=alert(1)>',
    items: [{
      id: 'it"><script>alert(1)</script>',
      exerciseId: 'ex"><img src=x onerror=alert(1)>',
      name: 'Fuzz Lift',
      type: 'band',
      sets: [{ done: true, band: '<img src=x onerror=alert(1)>', reps: 12 }],
    }],
  });
  base.body.push({ date: 'bad-date"><img src=x>', kg: 68.5 });

  const parsed = L.parseBackup({ type: 'GymLogBackup', schema: 1, data: base }, SEED);
  const fw = parsed.db.workouts[0];
  assert.ok(!/[<>"'`&\\]/.test(fw.id), `workout id still contains unsafe chars: ${fw.id}`);
  assert.ok(!/[<>"'`&\\]/.test(fw.templateId), `templateId still contains unsafe chars: ${fw.templateId}`);
  assert.ok(!/[<>"'`&\\]/.test(fw.items[0].id), `item id still contains unsafe chars: ${fw.items[0].id}`);
  assert.ok(!/[<>"'`&\\]/.test(fw.items[0].exerciseId), `exerciseId still contains unsafe chars: ${fw.items[0].exerciseId}`);
  assert.equal(fw.date, '2026-11-20');
  assert.match(parsed.db.body[0].date, /^\d{4}-\d{2}-\d{2}$/);
  for (const e of parsed.db.exercises) assert.ok(!/[<>"'`&\\]/.test(e.id));
  for (const t of parsed.db.templates) assert.ok(!/[<>"'`&\\]/.test(t.id));

  // 2. parseBackup (FitnessCoachBackup v4) sanitizes rec.id and rec.date while preserving valid ids
  const v4 = L.parseBackup({
    type: 'FitnessCoachBackup',
    version: 4,
    data: {
      history: [{ id: 'bad"><img src=x>', date: '2026-10-05"><svg>', session: 'strength-a', sets: { 0: [{ kg: '20', reps: '10', rir: '2' }] } }],
    },
  }, SEED);
  assert.ok(!/[<>"'`&\\]/.test(v4.workouts[0].id));
  assert.equal(v4.workouts[0].date, '2026-10-05');

  // 3. Static audit of js/app.js: shortSet() HTML interpolations are wrapped in esc(), band dock input has maxlength, and data-id/data-item/data-tpl attributes are escaped
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(!appSrc.includes('<span class="small muted num">${it.sets.map'), 'collapsed itemCard shortSet summary must be wrapped in esc()');
  assert.ok(!appSrc.includes('<div class="small muted num">${item.sets.filter'), 'PAGES.exercise shortSet summary must be wrapped in esc()');
  assert.match(appSrc, /data-dock="band"\s+maxlength="12"/);
  const rawIdAttrs = appSrc.match(/data-(?:id|item|tpl|ex|inote)="\$\{(?!esc\()[^}]+\}"/g) || [];
  assert.deepEqual(rawIdAttrs, [], `found unescaped entity ID attributes in js/app.js: ${rawIdAttrs.join(', ')}`);

  // 4. CI workflow checks non-empty merged manifests before ! grep -q
  const wfSrc = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'android.yml'), 'utf8');
  assert.ok(wfSrc.includes('[ -s "$SIDELOAD_MF" ] && [ -s "$PLAY_MF" ]'), 'android.yml must verify non-empty manifest paths before ! grep -q');
});

// =========================================================================
// Round 2 AutoSim Regression Suite (DEF-R0-1, DEF-R0-2, DEF-R0-3)
// =========================================================================

test('DEF-R0-2(1): Assisted counterweight machines invert PR direction, compute net (BW - assist), and reduce assist on progression', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  db.body.push({ date: '2026-11-10', kg: 75 });

  const ex = db.exercises.find(e => e.id === 'mach-assisted-pullup');
  assert.equal(ex.loadMode, 'assisted_counterweight');
  assert.equal(L.isAssisted(ex), true);

  // Baseline session: 30kg counterweight x 8 reps -> net 45kg -> e1RM = 45 * (1 + 8/30) = 57.0
  const mkAssisted = (date, sets) => {
    const w = L.newWorkout(db, null, date);
    const it = L.newItem(db, ex, { sets: 2, repLow: 8, repHigh: 12, rest: 90 });
    it.sets = sets.map(s => ({ done: true, ...s }));
    w.items.push(it);
    w.status = 'done'; w.endedAt = w.startedAt;
    db.workouts.push(w);
    return { w, it };
  };
  mkAssisted('2026-11-12', [{ kg: 30, reps: 8, rir: 2 }, { kg: 30, reps: 8, rir: 2 }]);
  assert.equal(L.bests(db, ex.id).e1rm, 57);
  assert.equal(L.bests(db, ex.id).minAssist, 30);

  // Weaker set (higher counterweight 35kg x 8) MUST award [] PRs (never fake kg or e1rm PR!)
  const wWeaker = L.newWorkout(db, null, '2026-11-15');
  const itWeaker = L.newItem(db, ex, { sets: 1, repLow: 8, repHigh: 12, rest: 90 });
  itWeaker.sets = [{ done: true, kg: 35, reps: 8, rir: 2 }];
  wWeaker.items.push(itWeaker);
  assert.deepEqual(L.detectPR(db, wWeaker, itWeaker, itWeaker.sets[0]), []);

  // Stronger set (lower counterweight 20kg x 8 -> net 55kg -> e1RM 69.7) MUST award e1rm + assist_min PRs (never 'kg')
  const wStronger = L.newWorkout(db, null, '2026-11-15');
  const itStronger = L.newItem(db, ex, { sets: 1, repLow: 8, repHigh: 12, rest: 90 });
  itStronger.sets = [{ done: true, kg: 20, reps: 8, rir: 2 }];
  wStronger.items.push(itStronger);
  const prs = L.detectPR(db, wStronger, itStronger, itStronger.sets[0]);
  assert.deepEqual(prs.map(p => p.kind).sort(), ['assist_min', 'e1rm']);
  assert.equal(GymTools.calcSetE1rm({ kg: 20, reps: 8 }, 'weight', 75, ex), 69.7);

  // Two qualifying top-rep sessions at 30kg -> progression recommends REDUCING counterweight (<= 27.5kg)
  mkAssisted('2026-11-17', [{ kg: 30, reps: 12, rir: 2 }, { kg: 30, reps: 12, rir: 2 }]);
  mkAssisted('2026-11-20', [{ kg: 30, reps: 12, rir: 2 }, { kg: 30, reps: 12, rir: 2 }]);
  const sug = L.suggestion(db, L.newItem(db, ex, { sets: 2, repLow: 8, repHigh: 12, rest: 90 }), null, 2.5);
  assert.equal(sug.status, 'progress');
  assert.equal(sug.up, true);
  assert.ok(sug.kg <= 27.5, `expected reduced counterweight <= 27.5kg, got ${sug.kg}`);
});

test('DEF-R0-2(2): Bodyweight e1RM supports kg===0 continuity while keeping unweighted undefined reps-only', () => {
  assert.equal(L.e1rm({ kg: 0, reps: 10 }, 'bodyweight', 75), 100);
  assert.equal(L.e1rm({ kg: 10, reps: 10 }, 'bodyweight', 75), 113.3);
  assert.equal(L.e1rm({ reps: 10 }, 'bodyweight', 75), null);
});

test('DEF-R0-2(3): Double-progression v2 enforces 2-session confirmation, Readiness v2 low hold, and 2-miss auto-deload', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const ex = db.exercises.find(e => e.id === 'bb-bench-press');
  const it = L.newItem(db, ex, { sets: 3, repLow: 8, repHigh: 12, rest: 120 });

  const addSess = (date, sets) => {
    const w = L.newWorkout(db, null, date);
    const wi = L.newItem(db, ex, { sets: 3, repLow: 8, repHigh: 12, rest: 120 });
    wi.sets = sets.map(s => ({ done: true, ...s }));
    w.items.push(wi); w.status = 'done'; w.endedAt = w.startedAt;
    db.workouts.push(w);
  };

  // 1 repHigh session -> hold_confirm (confirmSessions: 2 default)
  addSess('2026-11-10', [{ kg: 60, reps: 12, rir: 2 }, { kg: 60, reps: 12, rir: 2 }]);
  const s1 = L.suggestion(db, it, null, { kgStep: 2.5, date: '2026-11-12' });
  assert.equal(s1.status, 'hold_confirm');
  assert.equal(s1.kg, 60);
  assert.equal(s1.up, false);

  // 2nd repHigh session -> advances to 62.5kg
  addSess('2026-11-13', [{ kg: 60, reps: 12, rir: 2 }, { kg: 60, reps: 12, rir: 2 }]);
  const s2 = L.suggestion(db, it, null, { kgStep: 2.5, date: '2026-11-15' });
  assert.equal(s2.status, 'progress');
  assert.equal(s2.kg, 62.5);
  assert.equal(s2.up, true);

  // Readiness v2 'low' day -> holds & arms progression instead of bumping load
  const today = '2026-11-16';
  for (let i = 1; i <= 20; i++) {
    db.health.days[L.addDays(today, -i)] = { sleep: { h: 7.5, score: 85, avgHr: 52, breath: 14, spo2: 97 }, restHr: 54 };
  }
  db.health.days[today] = { sleep: { h: 5.2, score: 52, avgHr: 65, breath: 17.5, spo2: 93 }, restHr: 65 };
  global.GymTools = GymTools;
  const sLow = L.suggestion(db, it, null, { kgStep: 2.5, date: today });
  assert.equal(sLow.status, 'armed_readiness');
  assert.equal(sLow.up, false);
  assert.equal(sLow.kg, 60);

  // 2 consecutive sessions below repLow -> emits status:'deload' with ~-10% load
  addSess('2026-11-18', [{ kg: 65, reps: 6, rir: 1 }, { kg: 65, reps: 5, rir: 0 }]);
  addSess('2026-11-21', [{ kg: 65, reps: 6, rir: 1 }, { kg: 65, reps: 6, rir: 1 }]);
  const sDeload = L.suggestion(db, it, null, { kgStep: 2.5, date: '2026-11-23' });
  assert.equal(sDeload.status, 'deload');
  assert.equal(sDeload.deload, true);
  assert.ok(sDeload.kg < 65 && sDeload.kg >= 55, `expected ~-10% deload load, got ${sDeload.kg}`);
});

test('DEF-R0-2(4): isDumbbellName removes non-DB false positives and catalog carries clean free-exercise-db biomechanics', () => {
  assert.equal(L.isDumbbellName('Standing Barbell Biceps Curl'), false);
  assert.equal(L.isDumbbellName('Machine Lateral Raise'), false);
  assert.equal(L.isDumbbellName('Pec Deck Machine Fly'), false);
  assert.equal(L.isDumbbellName('Seated Calf Raise'), false);
  assert.equal(L.isDumbbellName('Incline Dumbbell Press'), true);
  assert.equal(L.isDumbbellName('Goblet Squat'), true);

  const proSeed = buildFullV2Seed();
  const validAnat = new Set(L.MUSCLES);
  const validFedbMuscles = new Set(CatalogPro.FEDB_MUSCLES);
  let fedbLinked = 0;
  for (const e of proSeed.exercises) {
    assert.ok(e.muscles.every(m => validAnat.has(m)), `non-anatomical muscle in ${e.id}: ${JSON.stringify(e.muscles)}`);
    assert.ok(typeof e.category === 'string' && e.category.length > 0, `missing category on ${e.id}`);
    assert.ok(Array.isArray(e.equipmentTags) && e.equipmentTags.length > 0, `missing equipmentTags on ${e.id}`);
    assert.ok(e.subMuscles && Array.isArray(e.subMuscles.primary), `missing subMuscles on ${e.id}`);
    for (const m of [...e.subMuscles.primary, ...e.subMuscles.secondary]) {
      assert.ok(validFedbMuscles.has(m), `invalid free-exercise-db muscle key ${m} on ${e.id}`);
    }
    if (e.externalIds && e.externalIds.fedb) fedbLinked++;
  }
  assert.ok(fedbLinked >= 70, `expected >= 70 free-exercise-db linked exercises, got ${fedbLinked}`);
  assert.equal(proSeed.exercises.find(e => e.id === 'bb-ez-curl').barType, 'ez');
  assert.equal(proSeed.exercises.find(e => e.id === 'mach-smith-squat').barType, 'smith');
});

test('DEF-R0-2(5): Strong/Hevy CSV maps Barbell Bench, Incline DB Curl, Assisted Pull-Up (-30kg), blocks __proto__, and neutralizes CSV formula injection', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const csv = [
    'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE,__proto__',
    '2026-11-22 18:00:00,Upper Power,50m,Bench Press (Barbell),1,80,8,0,0,=CMD|\' /C calc\'!A0,=HYPERLINK("http://evil.example"),8,polluted',
    '2026-11-22 18:00:00,Upper Power,50m,Incline Dumbbell Curl,1,12,12,0,0,+1+1,,8.5,polluted',
    '2026-11-22 18:00:00,Upper Power,50m,Incline Dumbbell Curl,2,12,11,0,0,-2+3,,8.5,polluted',
    '2026-11-22 18:00:00,Upper Power,50m,Pull Up (Assisted),1,-30,10,0,0,@SUM(A1),,8,polluted',
  ].join('\n');

  const res = GymTools.importExternalWorkoutCSV(csv, db, { unit: 'kg' });
  assert.equal(({}).polluted, undefined, 'parseCSV must never pollute Object.prototype');
  assert.equal(res.addedWorkouts, 1);
  assert.equal(res.createdExercises.length, 0, 'all 3 exercises must match catalog instead of spawning imp-* orphans');

  const w = res.workouts[0];
  const bench = w.items[0];
  const benchEx = db.exercises.find(e => e.id === bench.exerciseId);
  assert.notEqual(bench.exerciseId, 'strength-a-0', 'Bench Press (Barbell) must NOT map to DB Floor Press');
  assert.equal(benchEx.loadMode, 'barbell_total');

  const curl = w.items[1];
  assert.equal(curl.exerciseId, 'db-incline-curl');

  const pull = w.items[2];
  const pullEx = db.exercises.find(e => e.id === pull.exerciseId);
  assert.equal(pull.exerciseId, 'mach-assisted-pullup');
  assert.equal(pullEx.loadMode, 'assisted_counterweight');
  assert.equal(pull.sets[0].kg, 30, 'negative assisted weight -30kg must be preserved as assistKg=30');

  // Formula injection neutralization while keeping all 30 CSV_COLS intact
  const exported = L.toCSV(db);
  const lines = exported.trim().split('\r\n');
  assert.equal(L.CSV_COLS.length, 30);
  assert.equal(lines[0].replace('\uFEFF', ''), L.CSV_COLS.join(','));
  assert.ok(exported.includes("'=CMD|"), 'must neutralize leading =CMD formula');
  assert.ok(exported.includes("'=HYPERLINK("), 'must neutralize leading =HYPERLINK formula');
  assert.ok(exported.includes("'+1+1"), 'must neutralize leading + formula');
  assert.ok(exported.includes("'-2+3"), 'must neutralize leading - formula');
  assert.ok(exported.includes("'@SUM(A1)"), 'must neutralize leading @ formula');
});

test('DEF-R0-1 & DEF-R0-3 static contract: modal isolation, clean theme labels, cursor-safe select & dock plate strip', () => {
  const i18nSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
  assert.ok(!i18nSrc.includes('#0a0c0f'), 'i18n theme labels must not leak raw hex #0a0c0f');
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(appSrc, /MODAL_PAGE_TYPES/);
  assert.match(appSrc, /syncModalIsolation/);
  assert.match(appSrc, /setSelectionRange/);
  assert.match(appSrc, /visualViewport/);
  assert.match(appSrc, /dockPlateStrip/);
  assert.ok(!appSrc.includes('🧮'), 'dock plate trigger must use crisp I.disc SVG, not calculator emoji');
  const respCss = fs.readFileSync(path.join(__dirname, '..', 'css', 'responsive.css'), 'utf8');
  assert.match(respCss, /\.page\.page-modal[\s\S]*z-index:\s*80/);
  assert.match(respCss, /\[inert\]\s*\{[\s\S]*pointer-events:\s*none/);
  assert.match(respCss, /body\.has-modal-page\s+#app\[inert\][\s\S]*visibility:\s*hidden/);
});

// =========================================================================
// Round 4 AutoSim Regression Suite (DEF-R2-1, DEF-R2-2, DEF-R2-3)
// =========================================================================

test('DEF-R2-2(1): Barbell/stack progression defaults to 2.5kg step & snaps deload even when db.settings.kgStep === 1', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  assert.equal(db.settings.kgStep, 1);
  const bench = db.exercises.find(e => e.id === 'bb-bench-press');
  const it = L.newItem(db, bench, { sets: 3, repLow: 8, repHigh: 12, rest: 150 });
  const log = (date, sets) => {
    const w = L.newWorkout(db, null, date);
    const wi = L.newItem(db, bench, { sets: 3, repLow: 8, repHigh: 12, rest: 150 });
    wi.sets = sets.map(s => ({ done: true, ...s }));
    w.items.push(wi); w.status = 'done'; w.endedAt = w.startedAt;
    db.workouts.push(w);
  };
  log('2026-11-10', [{ kg: 80, reps: 12, rir: 2 }, { kg: 80, reps: 12, rir: 2 }]);
  log('2026-11-13', [{ kg: 80, reps: 12, rir: 2 }, { kg: 80, reps: 12, rir: 2 }]);
  const prog = L.suggestion(db, it, null, db.settings.kgStep);
  assert.equal(prog.status, 'progress');
  assert.equal(prog.kg, 82.5, `expected 82.5kg barbell progression, got ${prog.kg}`);

  // 2 consecutive misses below repLow at 80kg -> deload snapped to 2.5kg step = 72.5kg (not 72kg)
  log('2026-11-16', [{ kg: 80, reps: 6, rir: 0 }, { kg: 80, reps: 6, rir: 0 }]);
  log('2026-11-19', [{ kg: 80, reps: 6, rir: 0 }, { kg: 80, reps: 5, rir: 0 }]);
  const deload = L.suggestion(db, it, null, db.settings.kgStep);
  assert.equal(deload.status, 'deload');
  assert.equal(deload.kg, 72.5, `expected 72.5kg deload snapped to 2.5kg step, got ${deload.kg}`);
});

test('DEF-R2-2(2): Assisted PR ignores failed 1-rep attempts, handles negative input, and avoids same-workout sub-floor suppression', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const ex = db.exercises.find(e => e.id === 'mach-assisted-pullup');

  // Negative user input "-25" normalizes cleanly via Math.abs()
  assert.equal(L.effectiveKg({ kg: -25, reps: 10 }, 'weight', 75, ex), 50);

  // Prior history: 30kg x 10 (valid) + 10kg x 1 (failed 1-rep attempt) -> minAssist stays 30, NOT poisoned to 10
  const wPrev = L.newWorkout(db, null, '2026-11-10');
  const itPrev = L.newItem(db, ex, { sets: 2, repLow: 8, repHigh: 12, rest: 90 });
  itPrev.sets = [
    { done: true, kg: 30, reps: 10, rir: 2 },
    { done: true, kg: 10, reps: 1, rir: 0 },
  ];
  wPrev.items.push(itPrev); wPrev.status = 'done'; wPrev.endedAt = wPrev.startedAt;
  db.workouts.push(wPrev);

  assert.equal(L.bests(db, ex.id).minAssist, 30);
  assert.equal(L.bests(db, ex.id).repsAtMinAssist, 10);

  // Without bodyweight logged: same-workout [25x8, 25x10] vs prior 30x10 -> Set 1 below 10 reps does NOT suppress Set 2 assist_min PR!
  const wSame = L.newWorkout(db, null, '2026-11-15');
  const itSame = L.newItem(db, ex, { sets: 2, repLow: 8, repHigh: 12, rest: 90 });
  itSame.sets = [
    { done: true, kg: 25, reps: 8, rir: 1 },
    { done: true, kg: 25, reps: 10, rir: 1 },
  ];
  wSame.items.push(itSame);
  assert.deepEqual(L.detectPR(db, wSame, itSame, itSame.sets[0]), []);
  const prsSet2 = L.detectPR(db, wSame, itSame, itSame.sets[1]);
  assert.deepEqual(prsSet2.map(p => p.kind), ['assist_min']);
  assert.equal(prsSet2[0].value, 25);
  assert.equal(prsSet2[0].prev, 30);

  // 20kg x 10 also wins assist_min PR cleanly (not blocked by failed 10kg x 1)
  const w20 = L.newWorkout(db, null, '2026-11-18');
  const it20 = L.newItem(db, ex, { sets: 1, repLow: 8, repHigh: 12, rest: 90 });
  it20.sets = [{ done: true, kg: -20, reps: 10, rir: 2 }];
  w20.items.push(it20);
  const prs20 = L.detectPR(db, w20, it20, it20.sets[0]);
  assert.deepEqual(prs20.map(p => p.kind), ['assist_min']);
  assert.equal(prs20[0].value, 20);
});

test('DEF-R2-2(3): Adductor/forearm primary subMuscles do not inflate Quad/Bicep primary sets; FEDB biomechanics & 26 supplemental exercises clean', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));

  // Hip Adduction Machine (subMuscles.primary: ['adductors']) must NOT count as 1.0 primary Quad sets
  const addEx = db.exercises.find(e => e.id === 'mach-hip-adduction');
  const wAdd = L.newWorkout(db, null, '2026-11-25');
  const itAdd = L.newItem(db, addEx, { sets: 3, repLow: 12, repHigh: 15, rest: 60 });
  itAdd.sets = [{ done: true, kg: 40, reps: 15 }, { done: true, kg: 40, reps: 15 }, { done: true, kg: 40, reps: 15 }];
  wAdd.items.push(itAdd); wAdd.status = 'done'; wAdd.endedAt = wAdd.startedAt;
  db.workouts.push(wAdd);
  const wkMap = L.muscleSetsByWeek(db, 1, '2026-11-25');
  const curWk = wkMap[L.weekStart('2026-11-25')];
  assert.equal(curWk['Đùi trước'] || 0, 0, 'adductor machine must not inflate primary Quad hypertrophy sets');
  const mp = GymTools.muscleTargetProgress(db, '2026-11-25');
  assert.equal(mp.byMuscle['Đùi trước'].sets, 0, 'muscleTargetProgress must also exclude adductors from primary Quads');

  // FEDB biomechanics accuracy
  assert.equal(proSeed.exercises.find(e => e.id === 'mach-pec-deck').mechanic, 'isolation');
  assert.equal(proSeed.exercises.find(e => e.id === 'bw-scapular-pullup').mechanic, 'isolation');
  assert.equal(proSeed.exercises.find(e => e.id === 'bw-single-glute-bridge').mechanic, 'isolation');
  assert.equal(proSeed.exercises.find(e => e.id === 'strength-a-3').force, 'push');
  assert.equal(proSeed.exercises.find(e => e.id === 'db-front-raise').force, 'push');
  assert.equal(proSeed.exercises.find(e => e.id === 'bb-hip-thrust').force, 'push');
  assert.equal(proSeed.exercises.find(e => e.id === 'bb-good-morning').force, 'push');
  assert.equal(proSeed.exercises.find(e => e.id === 'mach-assisted-pullup').externalIds.fedb, null);

  // All 26 ProgramsPro.SUPPLEMENTAL_EXERCISES have valid L.MUSCLES & non-null subMuscles after enrichment
  const validM = new Set(L.MUSCLES);
  assert.equal(ProgramsPro.SUPPLEMENTAL_EXERCISES.length, 26);
  for (const sup of ProgramsPro.SUPPLEMENTAL_EXERCISES) {
    assert.ok(sup.muscles.every(m => validM.has(m)), `invalid muscle in supplemental ${sup.id}: ${JSON.stringify(sup.muscles)}`);
    assert.ok(sup.subMuscles && Array.isArray(sup.subMuscles.primary), `missing subMuscles on supplemental ${sup.id}`);
    assert.ok(typeof sup.category === 'string' && sup.category.length > 0, `missing category on supplemental ${sup.id}`);
  }
});

test('DEF-R2-2(4): Strong/Hevy CSV matches Seated Calf Raise, Lat Pulldown (Machine), Lateral Raise (Cable), Cable Fly, Chest Dip (Weighted) & csvCell neutralizes leading-whitespace formulas', () => {
  const proSeed = buildFullV2Seed();
  const db = L.normalizeDB(L.seedDB(proSeed));
  const csv = [
    'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE',
    '2026-11-24 18:00:00,Full Gym,55m,Seated Calf Raise,1,45,15,0,0,,,8',
    '2026-11-24 18:00:00,Full Gym,55m,Lat Pulldown (Machine),1,60,10,0,0,,,8',
    '2026-11-24 18:00:00,Full Gym,55m,Lateral Raise (Cable),1,10,14,0,0,,,8.5',
    '2026-11-24 18:00:00,Full Gym,55m,Cable Fly,1,20,12,0,0,,,8',
    '2026-11-24 18:00:00,Full Gym,55m,Chest Dip (Weighted),1,15,8,0,0,,,8.5',
  ].join('\n');
  const res = GymTools.importExternalWorkoutCSV(csv, db, { unit: 'kg' });
  assert.equal(res.createdExercises.length, 0, `expected 0 custom duplicates, got ${res.createdExercises.map(e => e.name).join(', ')}`);
  assert.deepEqual(
    res.workouts[0].items.map(it => it.exerciseId),
    ['mach-seated-calf', 'mach-lat-pulldown', 'cab-lateral-raise', 'cab-mid-fly', 'x-dip']
  );

  // Leading-whitespace CSV formula injection neutralization
  assert.ok(L.csvCell(' =1+1').startsWith("'"), 'must neutralize leading space + = formula');
  assert.ok(L.csvCell('  +SUM(A1:A2)').startsWith("'"), 'must neutralize leading spaces + + formula');
  assert.ok(L.csvCell('\t-2+3').startsWith("'"), 'must neutralize leading tab + - formula');
  assert.ok(L.csvCell(' @CMD').startsWith("'"), 'must neutralize leading space + @ formula');
});



