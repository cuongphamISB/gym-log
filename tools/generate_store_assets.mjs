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
    db.settings.theme = 'dark';
    db.settings.lang = mode === 'active-workout-en' ? 'en' : 'vi';
    db.settings.autoRest = true;
    db.settings.lastBackupAt = new Date().toISOString();
    db.nutrition = { goal: 'bulk', proteinPerKg: 2.0, days: {} };

    // 10 weeks of realistic progressive overload workouts (3 sessions / week)
    const tplIds = ['strength-a', 'strength-b', 'strength-c'];
    const exMap = L.byId(db.exercises);
    let sessionIdx = 0;

    for (let wk = 10; wk >= 0; wk--) {
      const ws = L.addDays(L.weekStart(today), -wk * 7);
      const offsets = [0, 2, 4]; // Mon, Wed, Fri
      for (let k = 0; k < offsets.length; k++) {
        const d = L.addDays(ws, offsets[k]);
        if (d >= today) continue;
        const tpl = db.templates.find(t => t.id === tplIds[k]) || db.templates[0];
        if (!tpl) continue;
        const prog = Math.floor(sessionIdx / 3); // +2.5 kg progression across mesocycle
        const startT = new Date(L.parseDate(d).getTime() + 5.5 * 3600e3); // 17:30
        const durMin = 48 + (sessionIdx % 4) * 4;
        const endT = new Date(startT.getTime() + durMin * 60e3);

        const items = tpl.items.slice(0, 5).map((ti, idx) => {
          const ex = exMap[ti.exerciseId] || { id: ti.exerciseId, name: ti.exerciseId, type: 'weight' };
          const baseKg = idx === 0 ? 20 + Math.min(7.5, prog * 1.25) : idx === 1 ? 22.5 + Math.min(5, prog) : 12.5 + Math.min(5, Math.floor(prog / 2) * 2.5);
          const roundKg = Math.round(baseKg / 2.5) * 2.5;
          const sets = [];
          for (let s = 0; s < (ti.sets || 3); s++) {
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
            target: { sets: ti.sets || 3, repLow: ti.repLow || 8, repHigh: ti.repHigh || 12, rest: ti.rest || 90 },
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

function featureGraphicHTML(lang, iconDataUri, phoneShotDataUri) {
  const isVi = lang === 'vi';
  const eyebrow = isVi ? 'NHẬT KÝ TẬP GYM OFFLINE · ANDROID & PWA v2.0' : 'OFFLINE WORKOUT TRACKER · ANDROID & PWA v2.0';
  const title1 = isVi ? 'Ghi hiệp 1 chạm.' : 'One-Tap Set Logger.';
  const title2 = isVi ? 'Hồi phục từ đồng hồ.' : 'Watch-Synced Readiness.';
  const sub = isVi
    ? 'Không tài khoản · Không quảng cáo · Superset, tính bánh tạ, 239 bài tập, 10 giáo án & Health Connect ngay trên máy.'
    : 'No accounts · Zero ads · Supersets, plate calculator, 239 exercises, 10 programs & read-only Health Connect.';
  const pills = isVi
    ? ['✓ Thanh ghi 1 chạm', '⚡ Superset & Bánh tạ', '♥ Giấc ngủ & SpO2', '📊 239 bài · 10 giáo án']
    : ['✓ 1-Tap Logging Dock', '⚡ Supersets & Plates', '♥ Sleep & SpO2 Sync', '📊 239 Lifts · 10 Programs'];

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1024px;height:500px;overflow:hidden;background:#0a0c0f;color:#eef1f5;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
  .canvas{position:relative;width:1024px;height:500px;display:flex;align-items:center;justify-content:space-between;padding:44px 54px;background:
    radial-gradient(640px 420px at 82% 52%, rgba(212,255,58,.18), transparent 70%),
    radial-gradient(500px 340px at 14% 12%, rgba(61,220,151,.10), transparent 70%),
    linear-gradient(135deg, #0a0c0f 0%, #11161d 55%, #161d10 100%)}
  .grid-bg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.028) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.028) 1px,transparent 1px);background-size:32px 32px;mask-image:radial-gradient(circle at 75% 50%,#000 20%,transparent 85%)}
  .left{position:relative;z-index:2;max-width:575px}
  .brand{display:flex;align-items:center;gap:14px;margin-bottom:18px}
  .brand img{width:54px;height:54px;border-radius:15px;box-shadow:0 10px 26px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.12)}
  .brand-txt b{display:block;font-size:22px;font-weight:850;letter-spacing:-.5px}
  .brand-txt span{display:block;font-size:11px;font-weight:750;letter-spacing:1.5px;color:#d4ff3a;margin-top:2px}
  h1{font-size:44px;line-height:1.08;font-weight:900;letter-spacing:-1.3px;margin-bottom:14px}
  h1 em{font-style:normal;color:#d4ff3a;display:block}
  .sub{font-size:16px;line-height:1.45;color:#a3acb9;max-width:530px;margin-bottom:22px}
  .pills{display:flex;flex-wrap:wrap;gap:9px}
  .pill{padding:8px 14px;border-radius:999px;background:rgba(26,30,37,.92);border:1px solid #2d3440;font-size:13px;font-weight:700;color:#eef1f5}
  .pill:first-child{background:rgba(212,255,58,.14);border-color:rgba(212,255,58,.45);color:#d4ff3a}
  .right{position:relative;z-index:2;width:320px;height:500px;display:flex;align-items:center;justify-content:center}
  .phone{width:262px;height:466px;border-radius:32px;padding:9px;background:linear-gradient(160deg,#2c3340,#14181f);box-shadow:0 28px 60px rgba(0,0,0,.72),0 0 0 1px rgba(212,255,58,.25);transform:rotate(-4deg) translateY(8px)}
  .phone-in{width:100%;height:100%;border-radius:24px;overflow:hidden;background:#0a0c0f}
  .phone-in img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
  .float-badge{position:absolute;left:-32px;bottom:48px;background:#13161b;border:1px solid rgba(61,220,151,.45);border-radius:16px;padding:10px 14px;box-shadow:0 16px 34px rgba(0,0,0,.6)}
  .float-badge small{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#8d95a3;font-weight:700}
  .float-badge b{font-size:18px;color:#3ddc97;font-weight:850}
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
      <div class="phone"><div class="phone-in"><img src="${phoneShotDataUri}" alt="App preview"></div></div>
      <div class="float-badge">
        <small>${isVi ? 'Kỷ lục mới' : 'New PR Detected'}</small>
        <b>🏆 e1RM 36,7 kg</b>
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

      await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
      await page.evaluate(seedFn, 'standard');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(250);

      // Phone 01: Today + Morning Readiness + Week Strip + Nutrition
      await page.screenshot({ path: path.join(OUT_DIR, 'phone-01-today-readiness.png') });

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

      // Also capture English active workout preview for feature-graphic-en.png
      await page.evaluate(seedFn, 'active-workout-en');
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
      await page.waitForTimeout(120);
      var shotWorkoutEnBuf = await page.screenshot();

      await ctx.close();
    }

    const iconUri = toDataUri(path.join(ROOT, 'icons', 'icon-512.png'));
    const shotWorkoutUri = toDataUri(path.join(OUT_DIR, 'phone-02-workout-dock.png'));
    const shotWorkoutEnUri = `data:image/png;base64,${shotWorkoutEnBuf.toString('base64')}`;

    // ---- 2. Feature Graphics: exact 1024x500 (VI & EN) ----
    {
      extraRoutes['/__feature_vi.html'] = { body: featureGraphicHTML('vi', iconUri, shotWorkoutUri) };
      extraRoutes['/__feature_en.html'] = { body: featureGraphicHTML('en', iconUri, shotWorkoutEnUri) };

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
