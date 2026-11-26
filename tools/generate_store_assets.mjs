#!/usr/bin/env node
// Automated Store Promotional Asset Generator for Gym Log.
// Renders 1024x500 Feature Graphics (VI/EN), 1080x1920 Phone screenshots (4 screens),
// and 1600x2560 + 2048x1536 Tablet split-screen screenshots into store-assets/.

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'store-assets');

const PLAYWRIGHT_CANDIDATES = [
  process.env.PLAYWRIGHT_PATH,
  'C:\\Users\\Admin\\Anzi app\\gatero-web.wave5\\node_modules\\playwright',
  'playwright'
].filter(Boolean);

async function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const candidate of PLAYWRIGHT_CANDIDATES) {
    try {
      const resolved = req.resolve(candidate);
      const mod = await import(pathToFileURL(resolved).href);
      return mod.default || mod;
    } catch (_) {
      // try next candidate
    }
  }
  throw new Error(
    `Could not load Playwright from any candidate path:\n  - ${PLAYWRIGHT_CANDIDATES.join('\n  - ')}`
  );
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

function startStaticServer(rootDir, extraRoutes = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (extraRoutes[urlPath]) {
        const r = extraRoutes[urlPath];
        res.writeHead(200, { 'Content-Type': r.type || 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(r.body);
        return;
      }
      const rel = urlPath === '/' ? '/index.html' : urlPath;
      const safePath = path.resolve(rootDir, '.' + rel);
      if (!safePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(safePath, (err, buf) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        res.end(buf);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

// Builds realistic athlete training, sleep, HR, nutrition, and active-workout demo state
// inside the browser using Gym Log's own SEED + L helpers so schemas match 100%.
function buildDemoSeedEvaluateFn() {
  return async function seedDemoDatabase(mode) {
    const L = window.L;
    const SEED = window.SEED;
    const Store = window.Store;
    if (window.CatalogPro && window.CatalogPro.install) {
      window.CatalogPro.install(SEED);
    }
    const db = L.seedDB(SEED);
    if (window.CatalogPro) {
      for (const e of db.exercises) window.CatalogPro.enrichExercise(e);
    }
    if (window.PROGRAM_V1 && window.PROGRAM_V2) {
      L.migrateProgramV2(db, window.PROGRAM_V1, window.PROGRAM_V2);
    }

    const today = L.localDate();
    db.profile = { sex: 'male', heightCm: 178, age: 22 };
    db.settings.dumbbells = [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35];
    db.settings.kgStep = 2.5;
    db.settings.stepGoal = 8000;
    db.settings.hcConnected = true;
    db.settings.onboardingDone = true;
    db.settings.theme = String(mode || '').includes('oled') ? 'oled' : 'dark';
    db.settings.lang = String(mode || '').endsWith('-en') ? 'en' : 'vi';
    db.settings.autoRest = true;
    db.settings.lastBackupAt = new Date().toISOString();
    db.nutrition = { goal: 'bulk', proteinPerKg: 2.0, days: {} };

    // 16 weeks of realistic progressive overload workouts (3-4 sessions / week) for full 16-week grid & muscle tiers
    const tplIds = ['strength-a', 'strength-b', 'strength-c', 'outdoor'];
    const exMap = L.byId(db.exercises);
    let sessionIdx = 0;

    for (let wk = 15; wk >= 0; wk--) {
      const ws = L.addDays(L.weekStart(today), -wk * 7);
      const offsets = wk % 2 === 0 ? [0, 2, 4] : [0, 2, 4, 5]; // Mon, Wed, Fri (+ Sat outdoor on odd weeks)
      for (let k = 0; k < offsets.length; k++) {
        const d = L.addDays(ws, offsets[k]);
        if (d >= today) continue;
        const tpl = db.templates.find(t => t.id === tplIds[k]) || db.templates[0];
        if (!tpl) continue;
        const prog = Math.floor(sessionIdx / 4); // +2.5 kg progression across mesocycle
        const startT = new Date(L.parseDate(d).getTime() + 5.5 * 3600e3); // 17:30
        const durMin = 48 + (sessionIdx % 4) * 4;
        const endT = new Date(startT.getTime() + durMin * 60e3);
        const tplItems = k === 3 ? tpl.items.slice(0, 3) : tpl.items;

        const items = tplItems.map((ti, idx) => {
          const ex = exMap[ti.exerciseId] || { id: ti.exerciseId, name: ti.exerciseId, type: 'weight' };
          const baseKg = idx === 0 ? 20 + Math.min(7.5, prog * 1.25) : idx === 1 ? 22.5 + Math.min(5, prog) : 12.5 + Math.min(5, Math.floor(prog / 2) * 2.5);
          const roundKg = Math.round(baseKg / 2.5) * 2.5;
          const baseSets = ti.sets || 3;
          const setCount = k === 3 ? 2 : (wk === 0 || sessionIdx % 3 === 0) && idx < 3 ? baseSets + 1 : baseSets;
          const sets = [];
          for (let s = 0; s < setCount; s++) {
            const reps = Math.max(ti.repLow || 8, (ti.repHigh || 10) - s + (sessionIdx % 2));
            if (ex.type === 'band') {
              sets.push({ band: '7–11 kg', reps: String(15 - s), rir: String(1 + (s === 0 ? 1 : 0)), done: true, at: startT.toISOString() });
            } else if (ex.type === 'bodyweight') {
              sets.push({ kg: '', reps: String(9 - s), rir: '1', done: true, at: startT.toISOString() });
            } else if (ex.type === 'unilateral') {
              sets.push({ kg: String(roundKg), reps: String(reps), repsB: String(reps), rir: String(2 - Math.min(1, s)), done: true, at: startT.toISOString() });
            } else {
              sets.push({ kg: String(roundKg), reps: String(reps), rir: String(2 - Math.min(1, s)), done: true, at: startT.toISOString() });
            }
          }
          return {
            id: 'it_' + d + '_' + idx,
            exerciseId: ex.id,
            name: ex.name,
            type: ex.type,
            target: { sets: setCount, repLow: ti.repLow || 8, repHigh: ti.repHigh || 12, rest: ti.rest || 90 },
            sets
          };
        });

        db.workouts.push({
          id: 'w_' + d,
          date: d,
          name: tpl.name,
          templateId: tpl.id,
          status: 'done',
          startedAt: startT.toISOString(),
          endedAt: endT.toISOString(),
          durationMin: durMin,
          avgHr: 128 + (sessionIdx % 7),
          maxHr: 164 + (sessionIdx % 6),
          kcal: 340 + (sessionIdx % 5) * 18,
          rpe: 8,
          items
        });
        sessionIdx++;
      }
    }

    // Body-weight gentle lean-bulk trend (66.8 -> 68.4 kg over 28 days)
    for (let i = 28; i >= 0; i -= 2) {
      const d = L.addDays(today, -i);
      const kg = Math.round((66.8 + ((28 - i) / 28) * 1.6 + Math.sin(i) * 0.15) * 10) / 10;
      db.body.push({ date: d, kg });
    }

    // 14 days of realistic sleep stages, resting HR, HRV, steps & calories
    db.health = { v: 3, lastSync: new Date().toISOString(), days: {}, sessions: [] };
    for (let i = 13; i >= 0; i--) {
      const d = L.addDays(today, -i);
      const dayNoon = L.parseDate(d);
      // Bedtime ~23:00 previous night -> wake ~06:45 morning of `d` (clean non-overlapping hypnogram ticks)
      const bedDate = new Date(dayNoon.getFullYear(), dayNoon.getMonth(), dayNoon.getDate() - 1, 23, i === 0 ? 0 : (i % 3) * 10);
      const bedMin = Math.round(bedDate.getTime() / 60000);
      const pattern = [
        [24, 'l'], [44, 'd'], [36, 'l'], [28, 'r'],
        [48, 'l'], [38, 'd'], [8, 'a'], [42, 'l'],
        [34, 'r'], [52, 'l'], [22, 'd'], [34, 'r'], [55, 'l']
      ];
      let cur = bedMin;
      const seg = [];
      let deepMin = 0, lightMin = 0, remMin = 0, awakeMin = 0;
      for (const [dur, stage] of pattern) {
        const adj = i === 0 ? dur : Math.max(8, dur + ((i % 3) - 1) * 3);
        seg.push([cur, cur + adj, stage]);
        cur += adj;
        if (stage === 'd') deepMin += adj;
        else if (stage === 'l') lightMin += adj;
        else if (stage === 'r') remMin += adj;
        else awakeMin += adj;
      }
      const asleepMin = deepMin + lightMin + remMin;
      const hrH = {};
      for (let h = 0; h < 24; h++) {
        const base = h < 7 ? 52 : h === 18 ? 118 : 68 + (h % 5) * 3;
        hrH[h] = [base - 6, h === 18 ? 166 : base + 14, base];
      }
      const stepsH = {};
      for (let h = 7; h <= 21; h++) stepsH[h] = h === 7 ? 1450 : h === 18 ? 2200 : 420 + (h % 4) * 140;
      const steps = Object.values(stepsH).reduce((a, b) => a + b, 0);

      db.health.days[d] = {
        sleep: {
          start: new Date(bedMin * 60000).toISOString(),
          end: new Date(cur * 60000).toISOString(),
          h: Math.round((asleepMin / 60) * 10) / 10,
          inBedH: Math.round(((asleepMin + awakeMin) / 60) * 10) / 10,
          deepMin,
          lightMin,
          remMin,
          awakeMin,
          awakeCount: 1,
          score: i === 0 ? 87 : 80 + (i % 9),
          avgHr: 55,
          minHr: 49,
          spo2: 97,
          breath: 14,
          seg
        },
        restHr: i === 0 ? 53 : 55 + (i % 3),
        hrv: i === 0 ? 71 : 64 + (i % 8),
        hrMin: 49,
        hrMax: 166,
        hrH,
        spo2: { avg: 97, min: 95 },
        steps,
        stepsH,
        activeKcal: 620 + (i % 4) * 45,
        totalKcal: 2490 + (i % 4) * 55
      };
    }

    // Also log one Outdoor calisthenics session 6 days ago so Today recommends Strength C
    const tplOut = db.templates.find(t => t.id === 'outdoor');
    if (tplOut) {
      const dOut = L.addDays(today, -6);
      const outStart = new Date(L.parseDate(dOut).getTime() + 4.5 * 3600e3);
      db.workouts.push({
        id: 'w_' + dOut + '_out',
        date: dOut,
        name: tplOut.name,
        templateId: tplOut.id,
        status: 'done',
        startedAt: outStart.toISOString(),
        endedAt: new Date(outStart.getTime() + 42 * 60e3).toISOString(),
        durationMin: 42,
        rpe: 8,
        items: tplOut.items.slice(0, 3).map((ti, idx) => ({
          id: 'it_out_' + idx,
          exerciseId: ti.exerciseId,
          name: (exMap[ti.exerciseId] && exMap[ti.exerciseId].name) || ti.exerciseId,
          type: (exMap[ti.exerciseId] && exMap[ti.exerciseId].type) || 'bodyweight',
          target: { sets: 3, repLow: 8, repHigh: 12, rest: 90 },
          sets: [{ kg: '', reps: '10', rir: '1', done: true, at: outStart.toISOString() }]
        }))
      });
    }

    // 7 days of nutrition entries so Weekly TDEE Auto-Tune (EMA 10d) is live & ready
    for (let i = 7; i >= 1; i--) {
      const dn = L.addDays(today, -i);
      db.nutrition.days[dn] = {
        entries: [
          { t: new Date().toISOString(), kcal: 680, p: 48, label: 'Cơm ức gà + trứng' },
          { t: new Date().toISOString(), kcal: 560, p: 28, label: 'Yến mạch + sữa tươi' },
          { t: new Date().toISOString(), kcal: 920 + (i % 3) * 40, p: 52, label: 'Bò áp chảo + khoai lang' },
          { t: new Date().toISOString(), kcal: 520, p: 32, label: 'Whey Isolate + chuối' }
        ]
      };
    }
    db.nutrition.days[today] = {
      entries: [
        { t: new Date(Date.now() - 5 * 3600e3).toISOString(), kcal: 560, p: 28, label: 'Yến mạch + sữa tươi' },
        { t: new Date(Date.now() - 2 * 3600e3).toISOString(), kcal: 680, p: 48, label: 'Cơm ức gà + trứng' },
        { t: new Date(Date.now() - 3600e3).toISOString(), kcal: 240, p: 27, label: 'Whey Isolate' }
      ]
    };

    // Active workout mode for screenshot 02 (shows 1-tap logging dock + PR badge + active rest bar + superset)
    if (mode === 'active-workout' || mode === 'active-workout-en') {
      const tplB = db.templates.find(t => t.id === 'strength-b') || db.templates[0];
      const w = L.newWorkout(db, tplB, today);
      w.startedAt = new Date(Date.now() - 24 * 60e3).toISOString();
      if (w.items.length >= 3 && L.toggleSuperset) {
        L.toggleSuperset(w.items, 1);
      }
      if (w.items[0]) {
        w.items[0].sets[0] = { kg: '27.5', reps: '10', rir: '1', done: true, pr: ['e1rm'], at: new Date(Date.now() - 4 * 60e3).toISOString() };
        w.items[0].sets[1] = { kg: '27.5', reps: '9', rir: '1', done: false };
        if (w.items[0].sets[2]) {
          w.items[0].sets[2] = { kg: '27.5', reps: '9', rir: '2', done: false };
        }
      }
      db.workouts.push(w);
    }

    await Store.put('db', db);
    return { workouts: db.workouts.length };
  };
}

function featureGraphicHTML(lang, iconDataUri, hook) {
  const isVi = lang === 'vi';
  const eyebrow = isVi ? '100% OFFLINE · KHÔNG TÀI KHOẢN · MIỄN PHÍ' : '100% OFFLINE · NO ACCOUNT · ZERO ADS';
  const title1 = isVi ? 'Sổ tạ 100% Offline.' : '100% Offline Gym Log.';
  const title2 = isVi ? 'Heatmap cơ & Hồi phục.' : 'Muscle Map & Readiness.';
  const sub = isVi
    ? '239 bài tập · Lưới nhiệt 16 tuần · Điểm hồi phục Watch · Không gói thuê bao.'
    : '239 exercises · 16-week grid · Watch readiness · No subscriptions ever.';
  const pills = isVi
    ? ['✓ 239 bài · 10 giáo án', '⚡ Ghi hiệp 1 chạm', '♥ Health Connect']
    : ['✓ 239 Lifts · 10 Programs', '⚡ 1-Tap Logger', '♥ Watch Sync'];

  const r = hook.readiness || { score: 95, sleepH: 7.6, spo2: 97, restHr: 55 };
  const readyLabel = isVi ? 'Tốt' : 'Optimal';
  const streakLabel = isVi ? `Chuỗi ${hook.streakWeeks} tuần` : `${hook.streakWeeks}-wk streak`;
  const workoutsLabel = isVi ? `${hook.totalWorkouts} buổi tập` : `${hook.totalWorkouts} workouts`;
  const setsLabel = isVi ? `${hook.totalHardSets} hiệp` : `${hook.totalHardSets} sets`;
  const targetFooter = isVi
    ? `${hook.inBandCount}/${hook.muscleCount} nhóm cơ đạt ngưỡng`
    : `${hook.inBandCount}/${hook.muscleCount} muscles on target`;

  const topBarsHtml = (hook.topMuscles || []).slice(0, 3).map(m => {
    const pct = Math.min(100, Math.round((m.sets / Math.max(m.max, 1)) * 100));
    const col = m.status === 'in_band' ? '#d4ff3a' : m.status === 'above' ? '#7cb8ff' : '#ffb627';
    return `<div class="mb-row">
      <span class="mb-name">${m.label}</span>
      <div class="mb-track"><div class="mb-fill" style="width:${pct}%;background:${col}"></div></div>
      <span class="mb-val">${m.sets}<small>/${m.min}–${m.max}</small></span>
    </div>`;
  }).join('');

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1024px;height:500px;overflow:hidden;background:#000000;color:#f4f7fb;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
  .canvas{position:relative;width:1024px;height:500px;display:flex;align-items:center;justify-content:space-between;padding:28px 40px;background:
    radial-gradient(560px 420px at 82% 52%, rgba(212,255,58,.15), transparent 72%),
    radial-gradient(420px 320px at 56% 24%, rgba(61,220,151,.10), transparent 70%),
    #000000}
  .grid-bg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);background-size:28px 28px;mask-image:radial-gradient(circle at 74% 50%,#000 18%,transparent 82%)}
  .left{position:relative;z-index:2;width:444px}
  .brand{display:flex;align-items:center;gap:13px;margin-bottom:18px}
  .brand img{width:50px;height:50px;border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.7);border:1px solid rgba(255,255,255,.14)}
  .brand-txt b{display:block;font-size:22px;font-weight:850;letter-spacing:-.5px}
  .brand-txt span{display:block;font-size:10.5px;font-weight:800;letter-spacing:1.3px;color:#d4ff3a;margin-top:2px}
  h1{font-size:35px;line-height:1.12;font-weight:900;letter-spacing:-1px;margin-bottom:14px}
  h1 em{font-style:normal;color:#d4ff3a;display:block}
  .sub{font-size:15px;line-height:1.48;color:#adb6c4;max-width:426px;margin-bottom:22px}
  .pills{display:flex;flex-wrap:wrap;gap:8px}
  .pill{padding:7px 12px;border-radius:999px;background:#0a0d12;border:1px solid #232a36;font-size:12.5px;font-weight:700;color:#eef1f5;white-space:nowrap}
  .pill:first-child{background:rgba(212,255,58,.14);border-color:rgba(212,255,58,.45);color:#d4ff3a}
  .right{position:relative;z-index:2;width:484px;height:444px;display:grid;grid-template-columns:224px 246px;gap:14px;align-items:stretch}
  .bento-left{display:flex;flex-direction:column;gap:12px;justify-content:space-between}
  .oled-card{background:#06080b;border:1px solid #1e2531;border-radius:18px;padding:13px 14px;box-shadow:0 16px 36px rgba(0,0,0,.75)}
  .ready-card{border-color:rgba(61,220,151,.36);background:linear-gradient(165deg,rgba(61,220,151,.09) 0%,#06080b 55%)}
  .card-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px}
  .ey{font-size:9.5px;font-weight:800;letter-spacing:.9px;text-transform:uppercase;color:#8e97a6;white-space:nowrap}
  .tag-ok{padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(61,220,151,.16);color:#3ddc97;border:1px solid rgba(61,220,151,.35);white-space:nowrap}
  .tag-acc{padding:2px 7px;border-radius:999px;font-size:9.5px;font-weight:800;background:rgba(212,255,58,.14);color:#d4ff3a;border:1px solid rgba(212,255,58,.35);white-space:nowrap}
  .ready-score{display:flex;align-items:baseline;gap:4px;margin-bottom:10px}
  .ready-score b{font-size:38px;line-height:1;font-weight:900;letter-spacing:-1.5px;color:#3ddc97;font-variant-numeric:tabular-nums}
  .ready-score span{font-size:14px;font-weight:700;color:#8e97a6}
  .ready-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding-top:8px;border-top:1px solid #1a202b}
  .ready-stats small{display:block;font-size:9.5px;color:#8e97a6;font-weight:600}
  .ready-stats b{font-size:12.5px;font-weight:800;color:#eef1f5;font-variant-numeric:tabular-nums}
  .heat-card{flex:1;display:flex;flex-direction:column;justify-content:space-between;border-color:rgba(212,255,58,.24)}
  .heat{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,1fr);gap:2.8px;width:100%;margin:auto 0}
  .heat i{display:block;aspect-ratio:1;border-radius:2.5px;background:#151922}
  .heat i.l1{background:#5d7a14}.heat i.l2{background:#9cc61f}.heat i.l3{background:#d4ff3a}
  .heat i.today{outline:1.5px solid #f4f7fb;outline-offset:-1px}
  .heat i.future{background:transparent}
  .heat-foot{display:flex;align-items:center;justify-content:space-between;font-size:10px;color:#8e97a6;margin-top:8px}
  .heat-foot b{color:#d4ff3a;font-weight:700}
  .heat-leg{display:flex;align-items:center;gap:3px}
  .heat-leg span{display:inline-block;width:7px;height:7px;border-radius:2px}
  .phone-shell{background:#06080b;border-radius:26px;padding:11px 12px;border:1px solid rgba(212,255,58,.32);box-shadow:0 24px 52px rgba(0,0,0,.85),0 0 0 3px #0d1016;display:flex;flex-direction:column;justify-content:space-between}
  .phone-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
  .phone-head b{font-size:11px;letter-spacing:.9px;text-transform:uppercase;color:#eef1f5;font-weight:800}
  .phone-head span{font-size:11px;font-weight:800;color:#d4ff3a;font-variant-numeric:tabular-nums}
  .bmap-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
  .bmap-wrap svg.body-map{width:100%;height:auto;max-height:262px;display:block}
  .mb-list{display:flex;flex-direction:column;gap:5px;margin-top:6px;padding-top:7px;border-top:1px solid #1a202b}
  .mb-row{display:grid;grid-template-columns:56px 1fr 50px;align-items:center;gap:6px;font-size:10px}
  .mb-name{color:#cfd5de;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mb-track{height:6px;border-radius:999px;background:#151922;overflow:hidden}
  .mb-fill{height:100%;border-radius:999px}
  .mb-val{text-align:right;font-weight:800;color:#eef1f5;font-variant-numeric:tabular-nums}
  .mb-val small{color:#6d7685;font-weight:600}
  .phone-foot{margin-top:5px;font-size:10px;color:#3ddc97;font-weight:700;text-align:center}
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="left">
      <div class="brand">
        <img src="${iconDataUri}" alt="Gym Log">
        <div class="brand-txt">
          <b>Gym Log</b>
          <span>${eyebrow}</span>
        </div>
      </div>
      <h1>${title1}<em>${title2}</em></h1>
      <p class="sub">${sub}</p>
      <div class="pills">${pills.map(p => `<span class="pill">${p}</span>`).join('')}</div>
    </div>
    <div class="right">
      <div class="bento-left">
        <div class="oled-card ready-card">
          <div class="card-top">
            <span class="ey">${isVi ? 'HỒI PHỤC HÔM NAY' : 'MORNING READINESS'}</span>
            <span class="tag-ok">${readyLabel}</span>
          </div>
          <div class="ready-score"><b>${r.score}</b><span>/100</span></div>
          <div class="ready-stats">
            <div><small>${isVi ? 'Ngủ' : 'Sleep'}</small><b>${r.sleepH}h</b></div>
            <div><small>SpO2</small><b>${r.spo2}%</b></div>
            <div><small>${isVi ? 'Nhịp nghỉ' : 'Rest HR'}</small><b>${r.restHr}</b></div>
          </div>
        </div>
        <div class="oled-card heat-card">
          <div class="card-top">
            <span class="ey">${isVi ? 'LỊCH NHIỆT 16 TUẦN' : '16-WEEK CONSISTENCY'}</span>
            <span class="tag-acc">${streakLabel}</span>
          </div>
          <div class="heat">${hook.heatCellsHtml}</div>
          <div class="heat-foot">
            <b>${workoutsLabel}</b>
            <span class="heat-leg">${isVi ? 'Ít' : 'Less'} <span style="background:#151922"></span><span style="background:#5d7a14"></span><span style="background:#9cc61f"></span><span style="background:#d4ff3a"></span> ${isVi ? 'Nhiều' : 'More'}</span>
          </div>
        </div>
      </div>
      <div class="phone-shell">
        <div class="phone-head">
          <b>${isVi ? 'Heatmap nhóm cơ' : 'Muscle Heatmap'}</b>
          <span>${setsLabel}</span>
        </div>
        <div class="bmap-wrap">${hook.bodyMapSvg}</div>
        <div class="mb-list">${topBarsHtml}</div>
        <div class="phone-foot">${targetFooter}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function tabletSplitHTML({ orientation, iconDataUri, leftImg, rightTopImg, rightBottomImg }) {
  const isLandscape = orientation === 'landscape';
  const W = isLandscape ? 1024 : 800;
  const H = isLandscape ? 768 : 1280;

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0a0c0f;color:#eef1f5;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
  .shell{width:${W}px;height:${H}px;display:flex;flex-direction:column;padding:${isLandscape ? '22px 26px' : '28px 26px'};background:
    radial-gradient(700px 420px at 85% 12%, rgba(212,255,58,.11), transparent 70%),
    #0a0c0f}
  .bar{display:flex;align-items:center;justify-content:space-between;padding:0 4px 16px;border-bottom:1px solid #232833;margin-bottom:18px}
  .brand{display:flex;align-items:center;gap:12px}
  .brand img{width:40px;height:40px;border-radius:11px}
  .brand b{font-size:20px;font-weight:850;letter-spacing:-.4px}
  .brand span{font-size:12px;color:#8d95a3;margin-left:8px;font-weight:600}
  .tags{display:flex;gap:8px}
  .tag{padding:6px 12px;border-radius:999px;background:#151920;border:1px solid #272c35;font-size:12px;font-weight:700;color:#c9d0da}
  .tag.acc{background:rgba(212,255,58,.13);border-color:rgba(212,255,58,.4);color:#d4ff3a}
  .split{flex:1;min-height:0;display:grid;grid-template-columns:${isLandscape ? '1.04fr 0.96fr' : '1fr 1fr'};gap:18px}
  .pane{background:#13161b;border:1px solid #272c35;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 16px 40px rgba(0,0,0,.42)}
  .pane-h{padding:11px 16px;border-bottom:1px solid #232833;display:flex;align-items:center;justify-content:space-between;background:#161a21}
  .pane-h b{font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:#d4ff3a}
  .pane-h span{font-size:12px;color:#8d95a3;font-weight:600}
  .pane-body{flex:1;min-height:0;background:#0a0c0f;overflow:hidden}
  .pane-body img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
  .stack{display:grid;grid-template-rows:1fr 1fr;gap:18px;min-height:0}
</style>
</head>
<body>
  <div class="shell">
    <div class="bar">
      <div class="brand">
        <img src="${iconDataUri}" alt="Gym Log">
        <div><b>Gym Log</b><span>Không gian tập luyện & phân tích hồi phục</span></div>
      </div>
      <div class="tags">
        <span class="tag acc">1-Tap Logging Dock</span>
        <span class="tag">Health Connect · Chỉ đọc</span>
        <span class="tag">100% Offline</span>
      </div>
    </div>
    <div class="split">
      <div class="pane">
        <div class="pane-h"><b>Đang tập · Ghi hiệp 1 chạm</b><span>Đồng hồ nghỉ & PR tự động</span></div>
        <div class="pane-body"><img src="${leftImg}" alt="Workout pane"></div>
      </div>
      <div class="stack">
        <div class="pane">
          <div class="pane-h"><b>Giấc ngủ & Hồi phục</b><span>Hypnogram 4 giai đoạn · HRV</span></div>
          <div class="pane-body"><img src="${rightTopImg}" alt="Sleep pane"></div>
        </div>
        <div class="pane">
          <div class="pane-h"><b>Tiến bộ & Khối lượng cơ</b><span>Lịch nhiệt 16 tuần · e1RM</span></div>
          <div class="pane-body"><img src="${rightBottomImg}" alt="Progress pane"></div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function toDataUri(filePath, mime = 'image/png') {
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

async function launchBrowser(pw) {
  const attempts = [
    { headless: true },
    { headless: true, channel: 'chrome' },
    { headless: true, channel: 'msedge' },
    ...[
      process.env.CHROME_PATH,
      path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe')
    ]
      .filter(p => p && fs.existsSync(p))
      .map(executablePath => ({ headless: true, executablePath }))
  ];

  let lastErr = null;
  for (const opts of attempts) {
    try {
      return await pw.chromium.launch(opts);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Failed to launch Chromium/Chrome/Edge via Playwright.');
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const pw = await loadPlaywright();
  const extraRoutes = {};
  const { server, baseUrl } = await startStaticServer(ROOT, extraRoutes);

  let browser;
  try {
    browser = await launchBrowser(pw);

    // Standalone mock hides the browser-only PWA install banner so store screenshots look native
    const standaloneInitScript = () => {
      const origMatchMedia = window.matchMedia ? window.matchMedia.bind(window) : null;
      window.matchMedia = query => {
        if (String(query).includes('display-mode: standalone')) {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false
          };
        }
        return origMatchMedia ? origMatchMedia(query) : { matches: false, media: query };
      };
    };

    const seedFn = buildDemoSeedEvaluateFn();

    // ---- 1. Phone Screenshots: 432x768 @ 2.5x = exact 1080x1920 (matches flagship ~412-432px CSS width) ----
    let hookViData = null;
    let hookEnData = null;
    {
      const ctx = await browser.newContext({
        viewport: { width: 432, height: 768 },
        deviceScaleFactor: 2.5,
        locale: 'vi-VN',
        timezoneId: 'Asia/Ho_Chi_Minh',
        colorScheme: 'dark'
      });
      await ctx.addInitScript(standaloneInitScript);
      const page = await ctx.newPage();

      // Capture Phone 01 (Dark OLED 1-Second Visual Hook: Readiness + 16-Week Grid + Body Muscle Heatmap)
      await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
      await page.evaluate(seedFn, 'oled');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(250);

      const extractHookData = async () => {
        await page.click('#nav button[data-tab="progress"]');
        await page.waitForTimeout(180);
        const data = await page.evaluate(async () => {
          const db = await window.Store.get('db');
          const today = window.L.localDate();
          const lang = (db && db.settings && db.settings.lang) === 'en' ? 'en' : 'vi';
          const rd2 = window.GymTools.computeReadinessV2(db, today);
          const mp = window.GymTools.muscleTargetProgress(db, today);
          const heatEl = document.querySelector('#app .heat');
          const bmapEl = document.querySelector('#app svg.body-map');
          const labelsEn = (window.BodyMap && window.BodyMap.LABELS_EN) || {};
          const topMuscles = [...mp.muscles]
            .sort((a, b) => b.sets - a.sets)
            .slice(0, 4)
            .map(m => ({
              muscle: m.muscle,
              label: lang === 'en' ? (labelsEn[m.muscle] || m.muscle) : m.muscle,
              sets: m.sets,
              min: m.min,
              max: m.max,
              status: m.status
            }));
          return {
            readiness: {
              score: rd2 ? rd2.score : 95,
              level: rd2 ? rd2.level : 'good',
              sleepH: (rd2 && rd2.metrics && rd2.metrics.sleepH) || 7.6,
              spo2: (rd2 && rd2.metrics && rd2.metrics.spo2) || 97,
              restHr: (rd2 && rd2.metrics && rd2.metrics.hrValue) || 55,
              hrDelta: (rd2 && rd2.metrics && rd2.metrics.hrDelta) ?? 0
            },
            streakWeeks: window.L.streakWeeks(db),
            totalWorkouts: window.L.finished(db).length,
            totalHardSets: mp.totalHardSets,
            inBandCount: mp.inBandCount + mp.aboveCount,
            muscleCount: mp.muscles.length,
            topMuscles,
            heatCellsHtml: heatEl ? heatEl.innerHTML : '',
            bodyMapSvg: bmapEl ? bmapEl.outerHTML : ''
          };
        });
        return data;
      };

      hookViData = await extractHookData();

      // Switch back to Today tab and compose the genuine 3-card Dark OLED Hero screen
      await page.click('#nav button[data-tab="today"]');
      await page.waitForTimeout(160);
      await page.addStyleTag({
        content: `
          #app { padding-top: 2px !important; padding-bottom: 58px !important; }
          .topbar { padding: 6px 0 6px !important; }
          .topbar h1 { font-size: 23px !important; }
          .hero-hook-card { background: #06080b; border: 1px solid #1c212b; border-radius: 16px; padding: 9px 12px; margin: 0 0 8px; }
          .hero-ready { border-color: rgba(61,220,151,.36); background: linear-gradient(165deg, rgba(61,220,151,.08) 0%, #06080b 58%); }
          .hero-heat { border-color: rgba(212,255,58,.24); }
          .hero-heat .heat { max-width: 286px; margin: 0 auto; gap: 3px; }
          .hero-map { border-color: rgba(212,255,58,.28); padding-bottom: 8px; margin-bottom: 0 !important; }
          .hero-map svg.body-map { max-height: 266px !important; width: auto !important; max-width: 100% !important; margin: 0 auto !important; display: block !important; }
          .hook-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
          .hook-h .ey { font-size: 10.5px; letter-spacing: 1px; text-transform: uppercase; color: #8e97a6; font-weight: 800; }
        `
      });
      await page.evaluate(d => {
        const app = document.getElementById('app');
        const topbar = app.querySelector('.topbar');
        const topbarHtml = topbar ? topbar.outerHTML : '';
        const deltaStr = (d.readiness.hrDelta >= 0 ? '+' : '') + d.readiness.hrDelta;
        app.innerHTML = `${topbarHtml}
          <div class="hero-hook-card hero-ready">
            <div class="between" style="gap:8px;align-items:center">
              <div class="row" style="gap:8px">
                <span class="badge" style="background:var(--ok);color:#050608;font-size:13.5px;padding:4px 10px;font-weight:900">${d.readiness.score}/100</span>
                <b style="color:var(--ok);font-size:17px">Tốt · Sẵn sàng</b>
              </div>
              <span class="badge acc" style="font-size:10.5px">100% OFFLINE</span>
            </div>
            <div class="grid3" style="margin-top:8px">
              <div><div class="tiny muted">Ngủ</div><b class="num">${d.readiness.sleepH}h</b></div>
              <div><div class="tiny muted">SpO2</div><b class="num">${d.readiness.spo2}%</b></div>
              <div><div class="tiny muted">Nhịp nghỉ</div><b class="num">${d.readiness.restHr} (${deltaStr})</b></div>
            </div>
          </div>
          <div class="hero-hook-card hero-heat">
            <div class="hook-h">
              <span class="ey">Lịch nhiệt 16 tuần</span>
              <span class="badge acc num">${d.totalWorkouts} buổi · chuỗi ${d.streakWeeks} tuần</span>
            </div>
            <div class="heat">${d.heatCellsHtml}</div>
            <div class="between tiny dim" style="margin-top:6px">
              <span>16 tuần trước</span>
              <span>ít ▢ <span style="color:#5d7a14">■</span> <span style="color:#9cc61f">■</span> <span style="color:var(--acc)">■</span> nhiều</span>
              <span>hôm nay</span>
            </div>
          </div>
          <div class="hero-hook-card hero-map">
            <div class="hook-h">
              <span class="ey">Heatmap nhóm cơ tuần này</span>
              <span class="badge ok num">${d.totalHardSets} hiệp · ${d.inBandCount}/${d.muscleCount} đạt ngưỡng</span>
            </div>
            ${d.bodyMapSvg}
          </div>`;
        window.scrollTo(0, 0);
      }, hookViData);
      await page.waitForTimeout(160);
      await page.screenshot({ path: path.join(OUT_DIR, 'phone-01-today-readiness.png') });

      // Reload clean 'standard' dark mode for remaining phone screenshots (no leaked showcase styles)
      await page.evaluate(seedFn, 'standard');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(220);

      // Phone 03: Health Tab -> Sleep Hypnogram & Score
      await page.click('#nav button[data-tab="health"]');
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT_DIR, 'phone-03-health-hypnogram.png') });

      // Phone 04: Progress Tab -> Anatomical BodyMap Heatmap, Weekly Muscle Target Bands & Volume
      await page.click('#nav button[data-tab="progress"]');
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        const bmap = document.querySelector('.muscle-bands');
        const card = bmap ? bmap.closest('.card') : null;
        const sec = card ? card.previousElementSibling : document.querySelectorAll('#app .section-t')[0];
        if (sec) window.scrollTo(0, Math.max(0, sec.offsetTop - 10));
      });
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(OUT_DIR, 'phone-04-progress-volume.png') });

      // Phone 02: Active Workout + One-Tap Logging Dock + Live Rest Timer + PR Badge
      await page.evaluate(seedFn, 'active-workout');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(220);
      await page.evaluate(() => {
        const tickBtn = document.querySelector('[data-act="dockTick"]');
        if (tickBtn) tickBtn.click();
        const dockBtn = document.querySelector('[data-act="dockRir"][data-v="2"]');
        if (dockBtn && !dockBtn.classList.contains('on')) dockBtn.click();
        const pg = document.querySelector('#page-root > .page');
        if (pg) pg.scrollTop = 0;
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(140);
      await page.screenshot({ path: path.join(OUT_DIR, 'phone-02-workout-dock.png') });

      // Extract EN hook data for feature-graphic-en.png
      await page.evaluate(seedFn, 'oled-en');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(200);
      hookEnData = await extractHookData();

      await ctx.close();
    }

    const iconUri = toDataUri(path.join(ROOT, 'icons', 'icon-512.png'));

    // ---- 2. Feature Graphics: exact 1024x500 (VI & EN) ----
    {
      extraRoutes['/__feature_vi.html'] = { body: featureGraphicHTML('vi', iconUri, hookViData) };
      extraRoutes['/__feature_en.html'] = { body: featureGraphicHTML('en', iconUri, hookEnData) };

      const ctx = await browser.newContext({
        viewport: { width: 1024, height: 500 },
        deviceScaleFactor: 1,
        colorScheme: 'dark'
      });
      const page = await ctx.newPage();

      await page.goto(baseUrl + '/__feature_vi.html', { waitUntil: 'networkidle' });
      await page.screenshot({ path: path.join(OUT_DIR, 'feature-graphic-vi.png') });

      await page.goto(baseUrl + '/__feature_en.html', { waitUntil: 'networkidle' });
      await page.screenshot({ path: path.join(OUT_DIR, 'feature-graphic-en.png') });

      await ctx.close();
    }

    // ---- 3. Tablet Split-Screen Screenshots: 1600x2560 & 2048x1536 ----
    // Pane body aspect ratios in tabletSplitHTML:
    //   Portrait (800x1280): left = 365x1108 (0.329), rightTop/Bottom = 365x523 (0.698)
    //   Landscape (1024x768): left = 502x603 (0.833), rightTop/Bottom = 464x270 (1.718)
    {
      const paneCtx = await browser.newContext({
        viewport: { width: 585, height: 340 },
        deviceScaleFactor: 2,
        locale: 'vi-VN',
        timezoneId: 'Asia/Ho_Chi_Minh',
        colorScheme: 'dark'
      });
      await paneCtx.addInitScript(standaloneInitScript);
      const panePage = await paneCtx.newPage();

      await panePage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
      await panePage.evaluate(seedFn, 'standard');
      await panePage.reload({ waitUntil: 'networkidle' });

      // Right-top: Sleep Hypnogram card cleanly framed (1:1 aspect match, zero edge crop)
      await panePage.click('#nav button[data-tab="health"]');
      await panePage.waitForTimeout(160);
      await panePage.addStyleTag({ content: '#nav,.topbar{display:none!important}#app{padding-top:8px!important;padding-bottom:16px!important}' });
      await panePage.evaluate(() => {
        const card = document.querySelector('#app .card');
        if (card) window.scrollTo(0, Math.max(0, card.offsetTop - 4));
      });
      await panePage.waitForTimeout(80);
      const healthLandBuf = await panePage.screenshot();

      await panePage.setViewportSize({ width: 392, height: 562 });
      await panePage.evaluate(() => window.scrollTo(0, 0));
      await panePage.waitForTimeout(80);
      const healthPortBuf = await panePage.screenshot();

      // Right-bottom: Progress Anatomical BodyMap + Muscle Target Bands (1:1 aspect match)
      await panePage.setViewportSize({ width: 585, height: 340 });
      await panePage.evaluate(() => document.querySelector('#nav button[data-tab="progress"]').click());
      await panePage.waitForTimeout(160);
      await panePage.evaluate(() => {
        const bmap = document.querySelector('.muscle-bands');
        const card = bmap ? bmap.closest('.card') : null;
        if (card) window.scrollTo(0, Math.max(0, card.offsetTop - 6));
      });
      await panePage.waitForTimeout(80);
      const progLandBuf = await panePage.screenshot();

      await panePage.setViewportSize({ width: 392, height: 562 });
      await panePage.evaluate(() => {
        const bmap = document.querySelector('.muscle-bands');
        const card = bmap ? bmap.closest('.card') : null;
        const sec = card ? card.previousElementSibling : null;
        if (sec) window.scrollTo(0, Math.max(0, sec.offsetTop - 6));
      });
      await panePage.waitForTimeout(80);
      const progPortBuf = await panePage.screenshot();

      // Left pane: Active Workout + Live Rest Bar + Full One-Tap Dock (1:1 aspect match -> 0 crop!)
      await panePage.setViewportSize({ width: 502, height: 603 });
      await panePage.evaluate(seedFn, 'active-workout');
      await panePage.reload({ waitUntil: 'networkidle' });
      await panePage.waitForTimeout(200);
      await panePage.evaluate(() => {
        const tickBtn = document.querySelector('[data-act="dockTick"]');
        if (tickBtn) tickBtn.click();
        const dockBtn = document.querySelector('[data-act="dockRir"][data-v="2"]');
        if (dockBtn && !dockBtn.classList.contains('on')) dockBtn.click();
        const pg = document.querySelector('#page-root > .page');
        if (pg) pg.scrollTop = 0;
      });
      await panePage.waitForTimeout(120);
      const workoutLandBuf = await panePage.screenshot();

      await panePage.setViewportSize({ width: 392, height: 1190 });
      await panePage.waitForTimeout(120);
      const workoutPortBuf = await panePage.screenshot();
      await paneCtx.close();

      extraRoutes['/__tablet_portrait.html'] = {
        body: tabletSplitHTML({
          orientation: 'portrait',
          iconDataUri: iconUri,
          leftImg: `data:image/png;base64,${workoutPortBuf.toString('base64')}`,
          rightTopImg: `data:image/png;base64,${healthPortBuf.toString('base64')}`,
          rightBottomImg: `data:image/png;base64,${progPortBuf.toString('base64')}`
        })
      };
      extraRoutes['/__tablet_landscape.html'] = {
        body: tabletSplitHTML({
          orientation: 'landscape',
          iconDataUri: iconUri,
          leftImg: `data:image/png;base64,${workoutLandBuf.toString('base64')}`,
          rightTopImg: `data:image/png;base64,${healthLandBuf.toString('base64')}`,
          rightBottomImg: `data:image/png;base64,${progLandBuf.toString('base64')}`
        })
      };

      // 800x1280 @ 2x = exact 1600x2560
      const pCtx = await browser.newContext({
        viewport: { width: 800, height: 1280 },
        deviceScaleFactor: 2,
        colorScheme: 'dark'
      });
      const pPage = await pCtx.newPage();
      await pPage.goto(baseUrl + '/__tablet_portrait.html', { waitUntil: 'networkidle' });
      await pPage.screenshot({ path: path.join(OUT_DIR, 'tablet-portrait-1600x2560.png') });
      await pCtx.close();

      // 1024x768 @ 2x = exact 2048x1536
      const lCtx = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        deviceScaleFactor: 2,
        colorScheme: 'dark'
      });
      const lPage = await lCtx.newPage();
      await lPage.goto(baseUrl + '/__tablet_landscape.html', { waitUntil: 'networkidle' });
      await lPage.screenshot({ path: path.join(OUT_DIR, 'tablet-landscape-2048x1536.png') });
      await lCtx.close();
    }

    const generated = [
      'feature-graphic-vi.png',
      'feature-graphic-en.png',
      'phone-01-today-readiness.png',
      'phone-02-workout-dock.png',
      'phone-03-health-hypnogram.png',
      'phone-04-progress-volume.png',
      'tablet-portrait-1600x2560.png',
      'tablet-landscape-2048x1536.png'
    ];

    console.log('Store assets generated successfully in store-assets/:');
    for (const file of generated) {
      const full = path.join(OUT_DIR, file);
      const dim = readPngDimensions(full);
      console.log(`  - ${file}: ${dim ? `${dim.width}x${dim.height}` : '?'} (${Math.round((dim?.bytes || 0) / 1024)} KB)`);
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
