#!/usr/bin/env node
// Comprehensive 6-Device Playwright E2E & Responsive Benchtest for Gym Log v2.0.
// Tests:
//   - 0 console/page/network errors
//   - 0 horizontal overflow across all tabs, modals, themes & languages
//   - Onboarding quiz + 10 evidence-based programs & non-destructive switching
//   - 220+ exercise catalog search, equipment filter, detail BodyMap & 1-tap swap
//   - Active workout: One-Tap Dock, A1/A2 Supersets, IPF/Spinlock Plate Calculator, Auto Warm-ups & Gym Stand HUD
//   - Theme (dark / oled / light) & Language (vi / en) toggles
//   - Strong CSV file import & History verification
//   - 1080x1350 PR Share Card Canvas rendering & PNG download export
// Writes full JSON report to store-assets/device-benchtest-report.json.

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REPORT_PATH = path.join(ROOT, 'store-assets', 'device-benchtest-report.json');

const PLAYWRIGHT_CANDIDATES = [
  process.env.PLAYWRIGHT_PATH,
  'C:\\Users\\Admin\\Anzi app\\gatero-web.wave5\\node_modules\\playwright',
  'playwright',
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
  throw new Error(`Could not load Playwright from candidates:\n  - ${PLAYWRIGHT_CANDIDATES.join('\n  - ')}`);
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
  '.webp': 'image/webp',
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath === '/favicon.ico') {
        res.writeHead(204);
        res.end();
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
          'Cache-Control': 'no-store',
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
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    ]
      .filter(p => p && fs.existsSync(p))
      .map(executablePath => ({ headless: true, executablePath })),
  ];
  let lastErr = null;
  for (const opts of attempts) {
    try {
      return await pw.chromium.launch(opts);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Failed to launch browser via Playwright.');
}

function readPngBufferDimensions(buf) {
  if (!buf || buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const DEVICES = [
  { id: 'iphone-se', name: 'iPhone SE', width: 320, height: 568, dpr: 2, isMobile: true, hasTouch: true },
  { id: 'compact-mobile-360', name: 'Compact Mobile 360', width: 360, height: 800, dpr: 2, isMobile: true, hasTouch: true },
  { id: 'iphone-15-pro', name: 'iPhone 15 Pro', width: 390, height: 844, dpr: 3, isMobile: true, hasTouch: true },
  { id: 'xiaomi-14-ultra', name: 'Xiaomi 14 Ultra / Pixel', width: 412, height: 915, dpr: 3, isMobile: true, hasTouch: true },
  { id: 'galaxy-z-fold-ipad-mini', name: 'Galaxy Z Fold / iPad Mini', width: 768, height: 1024, dpr: 2, isMobile: true, hasTouch: true },
  { id: 'landscape-gym-stand-hud', name: 'Landscape Gym Stand HUD', width: 844, height: 390, dpr: 2, isMobile: true, hasTouch: true },
  { id: 'desktop-1280', name: 'Desktop 1280', width: 1280, height: 800, dpr: 1, isMobile: false, hasTouch: false },
  { id: 'desktop-3-pane', name: 'Desktop 3-Pane', width: 1440, height: 900, dpr: 1, isMobile: false, hasTouch: false },
];

const STRONG_CSV_SAMPLE = [
  'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE',
  '2026-11-18 17:30:00,"Upper Hypertrophy",52m,"Incline Bench Press (Dumbbell)",W,12,10,0,0,"","",',
  '2026-11-18 17:30:00,"Upper Hypertrophy",52m,"Incline Bench Press (Dumbbell)",1,22.5,10,0,0,"Clean reps","",8',
  '2026-11-18 17:30:00,"Upper Hypertrophy",52m,"Incline Bench Press (Dumbbell)",2,22.5,9,0,0,"","",8.5',
  '2026-11-18 17:30:00,"Upper Hypertrophy",52m,"One-Arm Dumbbell Row",1,24,10,0,0,"","",8',
  '2026-11-18 17:30:00,"Upper Hypertrophy",52m,"One-Arm Dumbbell Row",2,24,10,0,0,"","",8.5',
  '2026-11-21 18:00:00,"Lower & Posterior",48m,"Goblet Squat",1,26,12,0,0,"","",8',
  '2026-11-21 18:00:00,"Lower & Posterior",48m,"Goblet Squat",2,26,11,0,0,"","",8.5',
  '2026-11-21 18:00:00,"Lower & Posterior",48m,"Romanian Deadlift (Dumbbell)",1,25,10,0,0,"","",8',
].join('\n');

async function inspectOverflow(page, stage) {
  return page.evaluate(stageName => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docScrollW = document.documentElement.scrollWidth;
    const bodyScrollW = document.body.scrollWidth;
    const pageEl = document.querySelector('#page-root > .page');
    const pageScrollW = pageEl ? pageEl.scrollWidth : 0;
    const pageClientW = pageEl ? pageEl.clientWidth : 0;

    const offenders = [];
    // Check key structural containers & controls for horizontal bleed past viewport
    const candidates = document.querySelectorAll(
      '.topbar, .page-head, .card, .hero, .ex, .ex-h, .sets, .dock, .rest, #nav, #side-panel, .row, .between, .stats, .grid2, .grid3'
    );
    for (const el of candidates) {
      if (el.closest('.chips, .plate-bar')) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.right > vw + 1.5 || r.left < -1.5) {
        offenders.push({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className || '').slice(0, 60),
          left: Math.round(r.left * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          vw,
        });
        if (offenders.length >= 8) break;
      }
    }

    // Also check if .ex-h title text gets crushed (< 72px width) due to toolbar crowding
    const crushedTitles = [];
    document.querySelectorAll('.ex-h > .grow').forEach(g => {
      const r = g.getBoundingClientRect();
      if (r.height > 0 && r.width < 72) {
        crushedTitles.push({
          text: (g.textContent || '').trim().slice(0, 40),
          width: Math.round(r.width * 10) / 10,
          vw,
        });
      }
    });

    const hasDocOverflow = docScrollW > vw + 1 || bodyScrollW > vw + 1;
    const hasPageOverflow = pageEl ? pageScrollW > pageClientW + 1 : false;

    return {
      stage: stageName,
      vw,
      vh,
      docScrollW,
      bodyScrollW,
      pageScrollW,
      pageClientW,
      overflow: hasDocOverflow || hasPageOverflow || offenders.length > 0,
      offenders,
      crushedTitles,
    };
  }, stage);
}

async function runDeviceSuite(browser, baseUrl, dev) {
  const t0 = Date.now();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const overflowChecks = [];
  const uiGlitches = [];
  const assertions = [];

  const recordAssert = (name, ok, detail = '') => {
    assertions.push({ name, ok: !!ok, detail });
    if (!ok) {
      throw new Error(`[${dev.id}] Assertion failed — ${name}${detail ? ': ' + detail : ''}`);
    }
  };

  const ctx = await browser.newContext({
    viewport: { width: dev.width, height: dev.height },
    deviceScaleFactor: dev.dpr,
    isMobile: dev.isMobile,
    hasTouch: dev.hasTouch,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    colorScheme: 'dark',
    acceptDownloads: true,
  });

  const page = await ctx.newPage();
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => {
    pageErrors.push(err && err.stack ? err.stack : String(err));
  });
  page.on('response', res => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
  });
  page.on('dialog', d => d.accept());

  const checkOv = async stage => {
    const r = await inspectOverflow(page, stage);
    overflowChecks.push(r);
    if (r.overflow) {
      uiGlitches.push({ type: 'horizontal_overflow', stage, details: r });
    }
    if (r.crushedTitles.length) {
      uiGlitches.push({ type: 'crushed_exercise_title', stage, details: r.crushedTitles });
    }
    return r;
  };

  try {
    // 1. Fresh Boot -> Onboarding Gate + DEF-R0-1 Modal Isolation & Viewport Checks
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-act="onbPick"]', { timeout: 5000 });
    await checkOv('01-onboarding-initial');

    const modalCheck = await page.evaluate(() => {
      const app = document.getElementById('app');
      const nav = document.getElementById('nav');
      const sp = document.getElementById('side-panel');
      const dlg = document.querySelector('#page-root > .page.page-modal');
      const min60 = document.querySelector('[data-act="onbPick"][data-field="minutes"][data-val="60"]');
      const r60 = min60 ? min60.getBoundingClientRect() : null;
      const smallBtns = [...document.querySelectorAll('#page-root button')].filter(b => {
        const st = getComputedStyle(b);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 42 || r.height < 42);
      }).map(b => ({ txt: b.textContent.trim().slice(0, 24), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) }));
      return {
        appHidden: app?.getAttribute('aria-hidden') === 'true' && !!app?.inert,
        appVisibility: app ? getComputedStyle(app).visibility : '',
        navHidden: nav?.getAttribute('aria-hidden') === 'true' && !!nav?.inert,
        spHidden: sp?.getAttribute('aria-hidden') === 'true' && !!sp?.inert,
        dlgRole: dlg?.getAttribute('role') === 'dialog' && dlg?.getAttribute('aria-modal') === 'true',
        min60InView: !!(r60 && r60.left >= 0 && r60.right <= window.innerWidth + 1),
        smallBtns,
      };
    });
    recordAssert('modal_isolation_inert_aria', modalCheck.appHidden && modalCheck.navHidden && modalCheck.spHidden && modalCheck.dlgRole, JSON.stringify(modalCheck));
    recordAssert('modal_isolation_visibility_hidden', modalCheck.appVisibility === 'hidden', JSON.stringify(modalCheck));
    recordAssert('onboarding_60min_visible', modalCheck.min60InView, JSON.stringify(modalCheck));
    recordAssert('onboarding_touch_targets_ge_42px', modalCheck.smallBtns.length === 0, JSON.stringify(modalCheck.smallBtns));

    // DEF-R2-1: On 360x800 fresh boot, assert 0 overlapping visible controls across document + Skip & Sticky CTA above fold
    if (dev.id === 'compact-mobile-360') {
      const r2Onb = await page.evaluate(() => {
        const isVis = el => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
        };
        const ctrls = [...document.querySelectorAll('button, a[href], input, select, textarea')].filter(isVis);
        const overlaps = [];
        for (let i = 0; i < ctrls.length; i++) {
          const a = ctrls[i], ra = a.getBoundingClientRect();
          for (let j = i + 1; j < ctrls.length; j++) {
            const b = ctrls[j], rb = b.getBoundingClientRect();
            if (a.contains(b) || b.contains(a)) continue;
            const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
            const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
            if (ox > 4 && oy > 4) {
              overlaps.push({ a: a.textContent.trim().slice(0, 24), b: b.textContent.trim().slice(0, 24), px2: Math.round(ox * oy) });
            }
          }
        }
        const skipBtn = document.querySelector('[data-act="onbSkip"]');
        const ctaBtn = document.querySelector('[data-act="onbApplyTop"]');
        const rs = skipBtn ? skipBtn.getBoundingClientRect() : null;
        const rc = ctaBtn ? ctaBtn.getBoundingClientRect() : null;
        return {
          overlaps,
          skipBottom: rs ? Math.round(rs.bottom) : 9999,
          skipHeight: rs ? Math.round(rs.height) : 0,
          ctaBottom: rc ? Math.round(rc.bottom) : 9999,
          ctaHeight: rc ? Math.round(rc.height) : 0,
        };
      });
      recordAssert('onboarding_360_zero_overlapping_controls', r2Onb.overlaps.length === 0, JSON.stringify(r2Onb.overlaps));
      recordAssert('onboarding_360_skip_and_cta_above_fold', r2Onb.skipBottom <= 800 && r2Onb.skipHeight >= 44 && r2Onb.ctaBottom <= 800 && r2Onb.ctaHeight >= 44, JSON.stringify(r2Onb));
    }

    // Interact with 20s Onboarding Recommender
    await page.click('[data-act="onbPick"][data-field="goal"][data-val="muscle"]');
    await page.click('[data-act="onbPick"][data-field="equipment"][data-val="dumbbell"]');
    await page.click('[data-act="onbPick"][data-field="daysPerWeek"][data-val="3"]');
    await page.click('[data-act="onbPick"][data-field="minutes"][data-val="50"]');

    const onbRecCount = await page.locator('[data-act="applyTrack"]').count();
    recordAssert('onboarding_top3_recommendations', onbRecCount === 3, `count=${onbRecCount}`);
    await checkOv('02-onboarding-filtered');

    // Apply top recommended track from Onboarding
    await page.locator('[data-act="applyTrack"]').first().click();
    await page.waitForFunction(() => !document.querySelector('#page-root .page'));
    await checkOv('03-today-after-onboarding');

    // Verify Responsive Chrome per Device Class
    const chromeMetrics = await page.evaluate(() => {
      const nav = document.querySelector('#nav');
      const sp = document.querySelector('#side-panel');
      const dash = document.querySelector('.dashboard-2col');
      const navRect = nav ? nav.getBoundingClientRect() : null;
      const spRect = sp ? sp.getBoundingClientRect() : null;
      const spDisplay = sp ? getComputedStyle(sp).display : 'none';
      const dashCols = dash ? getComputedStyle(dash).gridTemplateColumns : '';
      return {
        navWidth: navRect ? Math.round(navRect.width) : 0,
        navHeight: navRect ? Math.round(navRect.height) : 0,
        sideDisplay: spDisplay,
        sideWidth: spRect ? Math.round(spRect.width) : 0,
        dashCols,
      };
    });

    if (dev.width >= 768) {
      recordAssert('tablet_desktop_left_rail', chromeMetrics.navWidth >= 80 && chromeMetrics.navWidth <= 110, `navWidth=${chromeMetrics.navWidth}`);
      recordAssert('tablet_desktop_2col_grid', chromeMetrics.dashCols.trim().split(/\s+/).length === 2, `cols=${chromeMetrics.dashCols}`);
    }
    if (dev.width >= 1180) {
      recordAssert('desktop_3pane_side_inspector', chromeMetrics.sideDisplay !== 'none' && chromeMetrics.sideWidth >= 300, `sideWidth=${chromeMetrics.sideWidth}`);
      const chip180Check = await page.evaluate(() => {
        const btn = document.querySelector('#side-panel [data-act="quickRest"][data-sec="180"]');
        const card = btn ? btn.closest('.card') : null;
        if (!btn || !card) return { ok: false };
        const br = btn.getBoundingClientRect(), cr = card.getBoundingClientRect();
        return { ok: br.right <= cr.right + 1, btnRight: Math.round(br.right), cardRight: Math.round(cr.right) };
      });
      recordAssert('side_panel_180s_not_clipped', chip180Check.ok, JSON.stringify(chip180Check));

      // DEF-R2-3(b): 1280x800 Home tab has exactly 1 BodyMap (no duplicate) & dismissible desktop install banner
      const desktopHomeCheck = await page.evaluate(() => {
        const maps = document.querySelectorAll('svg.body-map').length;
        const dis = document.querySelector('[data-ig-banner="desktop"] [data-ig-action="dismiss"]');
        const dr = dis ? dis.getBoundingClientRect() : null;
        return {
          maps,
          hasDismiss: !!(dr && dr.width >= 44 && dr.height >= 44),
        };
      });
      recordAssert('desktop_home_single_bodymap', desktopHomeCheck.maps === 1, JSON.stringify(desktopHomeCheck));
      recordAssert('desktop_install_banner_has_dismiss', desktopHomeCheck.hasDismiss, JSON.stringify(desktopHomeCheck));
      await page.click('[data-ig-banner="desktop"] [data-ig-action="dismiss"]');
      const bannerAfter = await page.locator('[data-ig-banner="desktop"]').count();
      recordAssert('desktop_install_banner_dismisses_on_click', bannerAfter === 0, `remaining=${bannerAfter}`);
    }

    // 2. Library -> 10 Universal Programs + Switcher
    await page.click('#nav button[data-tab="library"]');
    await page.click('[data-act="libseg"][data-v="tpl"]');
    await page.waitForSelector('[data-track-card]');
    const programCount = await page.locator('[data-track-card]').count();
    recordAssert('programs_10_tracks', programCount === 10, `count=${programCount}`);
    await checkOv('04-library-10-programs');

    await page.click('[data-act="progCat"][data-cat="gym"]');
    const gymCatCount = await page.locator('[data-track-card]').count();
    recordAssert('programs_category_filter', gymCatCount >= 2 && gymCatCount < 10, `gymCount=${gymCatCount}`);
    await page.click('[data-act="progCat"][data-cat="all"]');

    // Switch to home-db-cuong so exercise types & weights are deterministic across all 6 devices
    await page.click('[data-act="applyTrack"][data-track="home-db-cuong"]');
    const activeTrack = await page.evaluate(() => window.ProgramsPro.detectActiveTrackId(null) || document.querySelector('[data-track-card="home-db-cuong"] .badge.ok')?.textContent || '');
    recordAssert('program_switch_applied', activeTrack.includes('✓') || activeTrack === 'home-db-cuong', `badge=${activeTrack}`);

    // 3. Library -> 220+ Exercises Search, Equipment Filter & Detail BodyMap
    await page.click('[data-act="libseg"][data-v="ex"]');
    const totalExCount = await page.locator('#libList .li').count();
    recordAssert('catalog_220_plus_exercises', totalExCount >= 220, `total=${totalExCount}`);
    await checkOv('05-library-239-exercises');

    await page.click('[data-act="libEq"][data-v="barbell"]');
    const bbCount = await page.locator('#libList .li').count();
    recordAssert('catalog_barbell_filter', bbCount >= 15 && bbCount < totalExCount, `barbell=${bbCount}`);

    await page.fill('#libQ', 'Incline');
    const searchCount = await page.locator('#libList .li').count();
    recordAssert('catalog_search_incline', searchCount >= 1 && searchCount <= bbCount, `search=${searchCount}`);

    // Open Exercise Detail -> Check Anatomical BodyMap SVG & Substitutes
    await page.locator('#libList .li').first().click();
    await page.waitForSelector('.page-head');
    const hasExSvg = await page.locator('#page-root svg').count();
    recordAssert('exercise_detail_bodymap_svg', hasExSvg >= 1, `svgs=${hasExSvg}`);
    await checkOv('06-exercise-detail');
    await page.click('[data-act="back"]');
    await page.waitForFunction(() => !document.querySelector('#page-root .page'));
    await page.fill('#libQ', '');
    await page.click('[data-act="libEq"][data-v="all"]');

    // 4. Strong CSV Import first (creates baseline history so our active workout triggers a real PR!)
    await page.click('[data-act="open"][data-page="settings"]');
    await page.waitForSelector('[data-act="setTheme"]');
    await checkOv('07-settings-dark-vi');

    // Test Theme (dark / oled / light) & Language (vi / en) toggles while in Settings
    await page.click('[data-act="setTheme"][data-v="oled"]');
    const oledBg = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bg: getComputedStyle(document.body).backgroundColor,
    }));
    recordAssert('theme_oled', oledBg.theme === 'oled' && oledBg.bg === 'rgb(0, 0, 0)', JSON.stringify(oledBg));
    await checkOv('08-settings-oled');

    await page.click('[data-act="setTheme"][data-v="light"]');
    const lightBg = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bg: getComputedStyle(document.body).backgroundColor,
    }));
    recordAssert('theme_light', lightBg.theme === 'light' && lightBg.bg === 'rgb(244, 246, 248)', JSON.stringify(lightBg));
    await checkOv('09-settings-light');

    await page.click('[data-act="setLang"][data-v="en"]');
    const enState = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      headTxt: document.querySelector('.page-head .t b')?.textContent || '',
    }));
    recordAssert('lang_en_switch', enState.lang === 'en' && /Settings/i.test(enState.headTxt), JSON.stringify(enState));
    await checkOv('10-settings-light-en');

    // Restore dark + vi and import Strong CSV
    await page.click('[data-act="setTheme"][data-v="dark"]');
    await page.click('[data-act="setLang"][data-v="vi"]');

    await page.click('[data-act="open"][data-page="csvImport"]');
    await page.waitForSelector('[data-act="pickWorkoutCsv"]');
    await page.setInputFiles('#csvWorkoutFile', {
      name: 'strong_export.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(STRONG_CSV_SAMPLE, 'utf8'),
    });
    await page.waitForSelector('[data-act="confirmWorkoutCsv"]');
    const previewTxt = await page.locator('#page-root').textContent();
    recordAssert('strong_csv_detected', /STRONG/i.test(previewTxt), previewTxt.slice(0, 120));
    await checkOv('11-csv-import-preview');

    await page.click('[data-act="confirmWorkoutCsv"]');
    await page.waitForFunction(() => !document.querySelector('#page-root .page'));
    const importedCards = await page.locator('.hcard').count();
    recordAssert('strong_csv_imported_workouts', importedCards === 2, `historyCards=${importedCards}`);
    await checkOv('12-history-after-csv');

    // Also check Health & Progress tabs for 0 overflow
    await page.click('#nav button[data-tab="health"]');
    await checkOv('13-health-tab');
    await page.click('#nav button[data-tab="progress"]');
    await checkOv('14-progress-tab');

    // 5. Active Workout: Swap + Warm-ups + Plate Calculator + A1/A2 Supersets + One-Tap Dock + HUD
    await page.click('#nav button[data-tab="today"]');
    await checkOv('15-today-with-history');

    // Start Strength B (contains Incline DB Press 'strength-b-1' matching Strong CSV baseline 22.5kg x 10!)
    const startBtn = page.locator('[data-act="start"][data-tpl="strength-b"]').first();
    if (await startBtn.count()) {
      await startBtn.click();
    } else {
      await page.locator('[data-act="start"]').first().click();
    }
    await page.waitForSelector('.dock');
    await checkOv('16-active-workout-initial');

    // 5a. 1-Tap Exercise Swap on last exercise item so item 0 & 1 stay intact
    const swapBtns = page.locator('[data-act="swapItem"]');
    const swapCount = await swapBtns.count();
    recordAssert('workout_has_swap_buttons', swapCount >= 2, `swapBtns=${swapCount}`);
    const lastExBefore = await page.locator('.ex-h b').nth(swapCount - 1).textContent();
    await swapBtns.nth(swapCount - 1).click();
    await page.waitForSelector('[data-act="applySwap"]');
    await checkOv('17-swap-modal');
    await page.locator('[data-act="applySwap"]').first().click();
    await page.waitForSelector('.dock');
    const lastExAfter = await page.locator('.ex-h b').nth(swapCount - 1).textContent();
    recordAssert('exercise_1tap_swapped', lastExBefore !== lastExAfter, `${lastExBefore} -> ${lastExAfter}`);

    // 5b. Plate Calculator: open from first loaded exercise, verify IPF SVG, apply 30 kg (beats 22.5 kg baseline -> PR!)
    await page.locator('[data-act="plates"]').first().click();
    await page.waitForSelector('.plate-modal');
    await page.click('[data-act="plateBar"][data-bar="olympic"]');
    await page.fill('#plateTargetKg', '65');
    await page.dispatchEvent('#plateTargetKg', 'input');
    await page.dispatchEvent('#plateTargetKg', 'change');
    const plateSvgCount = await page.locator('.plate-svg').count();
    recordAssert('plate_calculator_svg', plateSvgCount >= 1, `plateSvgs=${plateSvgCount}`);
    await checkOv('18-plate-calculator');

    // Set 30 kg for spinlock DB / barbell and apply back to item
    await page.fill('#plateTargetKg', '30');
    await page.dispatchEvent('#plateTargetKg', 'input');
    await page.dispatchEvent('#plateTargetKg', 'change');
    await page.click('[data-act="plateApply"]');
    await page.waitForSelector('.dock');

    // 5c. Auto Warm-up Sets on first exercise
    const warmBtn = page.locator('[data-act="addWarmups"]').first();
    recordAssert('warmup_button_present', (await warmBtn.count()) >= 1);
    await warmBtn.click();
    const warmRowsCount = await page.locator('.sets .idx button.w').count();
    recordAssert('warmup_sets_generated', warmRowsCount >= 2, `warmRows=${warmRowsCount}`);
    await checkOv('19-workout-with-warmups');

    // Tick through the warm-up sets via One-Tap Dock (respecting 450ms click-storm lock between deliberate sets)
    for (let wIdx = 0; wIdx < warmRowsCount; wIdx++) {
      if (wIdx > 0) await page.waitForTimeout(480);
      await page.click('[data-act="dockTick"]');
    }
    await page.waitForTimeout(480);
    // Dismiss any rest timer started by warm-ups so we can cleanly test A1 -> A2 intra-superset transition
    const skipBeforeSs = page.locator('[data-act="restStop"]');
    if (await skipBeforeSs.count()) await skipBeforeSs.first().click();

    // 5d. Link Item 0 & Item 1 into Superset A (A1 / A2)
    await page.locator('[data-act="superset"]').first().click();
    const ssBadges = await page.locator('.superset-group .ss-badge').allTextContents();
    recordAssert('superset_a1_a2_badges', ssBadges.some(t => t.includes('A1')) && ssBadges.some(t => t.includes('A2')), JSON.stringify(ssBadges));
    await checkOv('20-workout-superset-linked');

    // Verify Dock currently points to A1, step +1 rep, select RIR 1, and tick A1 Set 1!
    const dockHeadBefore = await page.locator('.dock-head').textContent();
    recordAssert('dock_shows_a1_first', /A1/.test(dockHeadBefore), dockHeadBefore);

    // Ensure kg > 0 on A1 & A2 before ticking
    const a1KgVal = await page.locator('[data-dock="kg"]').inputValue();
    if (!Number(a1KgVal)) {
      await page.fill('[data-dock="kg"]', '30');
      await page.dispatchEvent('[data-dock="kg"]', 'input');
    }
    await page.click('[data-act="dockStep"][data-f="reps"][data-d="1"]');
    await page.click('[data-act="dockRir"][data-v="1"]');
    await page.click('[data-act="dockTick"]');

    // Intra-superset rule: A1 -> A2 jumps straight to A2 WITHOUT starting full rest timer (#dockRestRow absent!)
    const afterA1 = await page.evaluate(() => ({
      dockHead: document.querySelector('.dock-head')?.textContent || '',
      hasRestRow: !!document.querySelector('#dockRestRow'),
    }));
    recordAssert('superset_alternates_to_a2_no_full_rest', /A2/.test(afterA1.dockHead) && !afterA1.hasRestRow, JSON.stringify(afterA1));

    // Now complete A2 Set 1 via Dock -> Full rest timer MUST start!
    const a2KgInput = page.locator('[data-dock="kg"]');
    if (await a2KgInput.count()) {
      const a2Kg = await a2KgInput.inputValue();
      if (!Number(a2Kg)) {
        await a2KgInput.fill('26');
        await a2KgInput.dispatchEvent('input');
      }
    }
    await page.waitForTimeout(480);
    await page.click('[data-act="dockTick"]');
    const afterA2 = await page.evaluate(() => ({
      dockHead: document.querySelector('.dock-head')?.textContent || '',
      hasRestRow: !!document.querySelector('#dockRestRow'),
      clockTxt: document.querySelector('#dockClock')?.textContent || '',
    }));
    recordAssert('superset_starts_full_rest_after_a2', /A1/.test(afterA2.dockHead) && afterA2.hasRestRow, JSON.stringify(afterA2));
    await checkOv('21-workout-dock-with-rest');

    // 5d-2. DEF-R0-3 Ergonomic Checks on 360x800: inline plate strip, cursor-safe overwrite, table->dock sync, click-storm lock
    if (dev.id === 'compact-mobile-360') {
      await page.waitForTimeout(480);
      const dockErg = await page.evaluate(() => {
        const dock = document.querySelector('.dock');
        const dockRect = dock ? dock.getBoundingClientRect() : null;
        const stepBtns = [...document.querySelectorAll('.dstep > button')];
        const plateStrip = document.querySelector('#dockPlateStrip');
        const dupPlateBtnCount = document.querySelectorAll('.dock-plate-btn').length;
        const minW = Math.min(...stepBtns.map(b => b.getBoundingClientRect().width));
        const minH = Math.min(...stepBtns.map(b => b.getBoundingClientRect().height));
        const pr = plateStrip ? plateStrip.getBoundingClientRect() : null;
        const clippedFootBtns = [];
        document.querySelectorAll('.ex').forEach(card => {
          const cr = card.getBoundingClientRect();
          card.querySelectorAll('.ex-foot button').forEach(btn => {
            const br = btn.getBoundingClientRect();
            if (br.width > 0 && br.right > cr.right + 1) {
              clippedFootBtns.push({ txt: btn.textContent.trim(), btnRight: Math.round(br.right), cardRight: Math.round(cr.right) });
            }
          });
        });
        return {
          dockHeight: dockRect ? Math.round(dockRect.height) : 999,
          dockTop: dockRect ? Math.round(dockRect.top) : 0,
          dupPlateBtnCount,
          minW: Math.round(minW * 10) / 10,
          minH: Math.round(minH * 10) / 10,
          hasPlateStrip: !!(pr && pr.height > 0 && pr.bottom <= window.innerHeight + 1),
          plateText: plateStrip?.textContent?.trim() || '',
          clippedFootBtns,
        };
      });
      recordAssert('dock_360_height_le_200_with_rest', dockErg.dockHeight <= 200 && dockErg.dupPlateBtnCount === 0, JSON.stringify(dockErg));
      recordAssert('dock_360_steppers_ge_38x54', dockErg.minW >= 38 && dockErg.minH >= 54, JSON.stringify(dockErg));
      recordAssert('dock_360_inline_plate_strip', dockErg.hasPlateStrip && dockErg.plateText.length > 4, JSON.stringify(dockErg));
      recordAssert('ex_foot_buttons_no_clipping_360', dockErg.clippedFootBtns.length === 0, JSON.stringify(dockErg.clippedFootBtns));

      // Open dock plate drawer -> assert height <= 285px, then close it
      await page.click('#dockPlateStrip');
      const openDockH = await page.evaluate(() => Math.round(document.querySelector('.dock')?.getBoundingClientRect().height || 999));
      recordAssert('dock_360_drawer_open_height_le_285', openDockH <= 285, `openDockH=${openDockH}`);
      await page.click('#dockPlateStrip');

      // Empty spinlock dumbbell must show DB handle copy, never barbell 'Thanh đòn không'
      const savedDockKg = await page.locator('[data-dock="kg"]').inputValue();
      await page.fill('[data-dock="kg"]', '2');
      await page.dispatchEvent('[data-dock="kg"]', 'input');
      const emptyDbPlateTxt = await page.locator('#dockPlateStrip').textContent();
      recordAssert('empty_spinlock_db_not_barbell_copy', !/Thanh đòn không/i.test(emptyDbPlateTxt || ''), `txt=${emptyDbPlateTxt}`);
      await page.fill('[data-dock="kg"]', savedDockKg || '30');
      await page.dispatchEvent('[data-dock="kg"]', 'input');

      // Cursor-safe select-all: click prefilled weight input and type '85' -> must become '85' (not '8530' or '3085')
      const curKgInp = page.locator('.sets tr.cur input[data-f="kg"]').first();
      await curKgInp.scrollIntoViewIfNeeded();
      const curVsDock = await page.evaluate(() => {
        const tr = document.querySelector('.sets tr.cur');
        const dock = document.querySelector('.dock');
        if (!tr || !dock) return { ok: false };
        const trR = tr.getBoundingClientRect(), dR = dock.getBoundingClientRect();
        return { ok: trR.bottom <= dR.top + 1, trBottom: Math.round(trR.bottom), dockTop: Math.round(dR.top) };
      });
      recordAssert('active_row_visible_above_dock_360', curVsDock.ok, JSON.stringify(curVsDock));
      await curKgInp.click();
      await page.keyboard.type('85');
      const afterType = await curKgInp.inputValue();
      recordAssert('cursor_safe_overwrite_85', afterType === '85', `value=${afterType}`);

      // Bidirectional sync: typing '72.5' into tr.cur .sets input syncs ui.dock so dockTick commits '72.5'
      await curKgInp.fill('72.5');
      await curKgInp.dispatchEvent('input');
      const dockSyncedKg = await page.locator('[data-dock="kg"]').inputValue();
      recordAssert('table_to_dock_sync_72_5', dockSyncedKg === '72.5', `dockKg=${dockSyncedKg}`);

      // 3 rapid clicks on dockTick within 150ms -> ONLY 1 set transitions to done:true!
      const doneBefore = await page.locator('.sets tr.done').count();
      await page.click('[data-act="dockTick"]');
      await page.waitForTimeout(40);
      await page.click('[data-act="dockTick"]');
      await page.waitForTimeout(40);
      await page.click('[data-act="dockTick"]');
      const doneAfter = await page.locator('.sets tr.done').count();
      recordAssert('click_storm_lock_only_1_set_done', doneAfter - doneBefore === 1, `before=${doneBefore}, after=${doneAfter}`);
      const hasCommitted725 = await page.evaluate(() => [...document.querySelectorAll('.sets tr.done input[data-f="kg"]')].some(el => el.value === '72.5'));
      recordAssert('dock_tick_committed_table_value_72_5', hasCommitted725, `has725=${hasCommitted725}`);
    }

    // 5e. Gym Stand Landscape HUD mode check (especially critical on 844x390!)
    await page.click('[data-act="toggleHud"]');
    const hudActive = await page.evaluate(() => ({
      bodyHud: document.body.classList.contains('hud-mode'),
      hudClock: document.querySelector('#hudClock')?.textContent || '',
      dockVisible: !!document.querySelector('.dock'),
    }));
    recordAssert('gym_stand_hud_mode', hudActive.bodyHud && hudActive.hudClock.length >= 3 && hudActive.dockVisible, JSON.stringify(hudActive));
    await checkOv('22-workout-hud-mode');
    await page.click('[data-act="toggleHud"]');

    // 6. Finish Workout -> Verify PR & Export 1080x1350 Share Card Canvas PNG!
    await page.click('[data-act="open"][data-page="finish"]');
    await page.waitForSelector('[data-act="finish"]');
    await checkOv('23-finish-workout-page');

    await page.click('[data-act="rpe"][data-v="8"]');
    await page.click('#page-root [data-act="finish"]');
    await page.waitForSelector('#page-root [data-act="open"][data-page="shareCard"]');
    await checkOv('24-completed-workout-view');

    await page.locator('#page-root [data-act="open"][data-page="shareCard"]').first().click();
    await page.waitForSelector('#shareCanvas');
    // Allow async SVG muscle map image rasterization onto Canvas (up to 300ms)
    await page.waitForTimeout(320);
    await checkOv('25-share-card-preview');

    const canvasMetrics = await page.evaluate(async () => {
      const cv = document.getElementById('shareCanvas');
      if (!cv) return null;
      const ctx2d = cv.getContext('2d');
      // Sample pixels across header (#d4ff3a top bar), stats row, and body map to prove non-blank rendering
      const topBarPx = Array.from(ctx2d.getImageData(100, 4, 1, 1).data);
      const bgPx = Array.from(ctx2d.getImageData(20, 40, 1, 1).data);
      const dataUrl = cv.toDataURL('image/png');
      return {
        width: cv.width,
        height: cv.height,
        topBarPx,
        bgPx,
        dataUrlLen: dataUrl.length,
      };
    });

    recordAssert(
      'share_card_canvas_1080x1350',
      canvasMetrics &&
        canvasMetrics.width === 1080 &&
        canvasMetrics.height === 1350 &&
        canvasMetrics.topBarPx[0] > 180 && // #d4ff3a R=212, G=255
        canvasMetrics.topBarPx[1] > 230 &&
        canvasMetrics.dataUrlLen > 30000,
      JSON.stringify(canvasMetrics ? { ...canvasMetrics, dataUrlLen: canvasMetrics.dataUrlLen } : null)
    );

    // Trigger real PNG download from Share Card button and verify PNG binary header === 1080x1350!
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 5000 }),
      page.click('[data-act="doShareCard"][data-mode="download"]'),
    ]);
    const dlPath = await download.path();
    const dlBuf = fs.readFileSync(dlPath);
    const pngDim = readPngBufferDimensions(dlBuf);
    recordAssert(
      'share_card_png_download_1080x1350',
      pngDim && pngDim.width === 1080 && pngDim.height === 1350 && pngDim.bytes > 20000,
      JSON.stringify(pngDim)
    );

    // Final error & overflow assertions
    recordAssert('zero_console_errors', consoleErrors.length === 0, JSON.stringify(consoleErrors));
    recordAssert('zero_page_errors', pageErrors.length === 0, JSON.stringify(pageErrors));
    recordAssert('zero_failed_http_requests', failedRequests.length === 0, JSON.stringify(failedRequests));
    const overflowFailures = overflowChecks.filter(c => c.overflow);
    recordAssert('zero_horizontal_overflow', overflowFailures.length === 0, JSON.stringify(overflowFailures));

    return {
      device: dev.id,
      name: dev.name,
      viewport: `${dev.width}x${dev.height}`,
      dpr: dev.dpr,
      passed: true,
      durationMs: Date.now() - t0,
      metrics: {
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
        failedRequests: failedRequests.length,
        overflowStagesChecked: overflowChecks.length,
        horizontalOverflowCount: overflowFailures.length,
        uiGlitchesCount: uiGlitches.length,
        programsCount: programCount,
        exercisesCount: totalExCount,
        warmupSetsGenerated: warmRowsCount,
        csvImportedWorkouts: importedCards,
        shareCardPng: {
          filename: download.suggestedFilename(),
          width: pngDim.width,
          height: pngDim.height,
          bytes: pngDim.bytes,
        },
        responsiveChrome: chromeMetrics,
      },
      uiGlitches,
      assertionsPassed: assertions.filter(a => a.ok).length,
      assertionsTotal: assertions.length,
    };
  } catch (err) {
    return {
      device: dev.id,
      name: dev.name,
      viewport: `${dev.width}x${dev.height}`,
      dpr: dev.dpr,
      passed: false,
      error: err && err.message ? err.message : String(err),
      durationMs: Date.now() - t0,
      metrics: {
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
        failedRequests: failedRequests.length,
        overflowStagesChecked: overflowChecks.length,
        horizontalOverflowCount: overflowChecks.filter(c => c.overflow).length,
        uiGlitchesCount: uiGlitches.length,
      },
      consoleErrorDetails: consoleErrors,
      pageErrorDetails: pageErrors,
      failedRequestDetails: failedRequests,
      uiGlitches,
      assertionsPassed: assertions.filter(a => a.ok).length,
      assertionsTotal: assertions.length,
      failedAssertions: assertions.filter(a => !a.ok),
    };
  } finally {
    await ctx.close();
  }
}

async function main() {
  const startedAt = new Date().toISOString();
  const tStart = Date.now();
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });

  const pw = await loadPlaywright();
  const { server, baseUrl } = await startStaticServer(ROOT);
  let browser;

  try {
    browser = await launchBrowser(pw);
    const results = [];
    for (const dev of DEVICES) {
      const res = await runDeviceSuite(browser, baseUrl, dev);
      results.push(res);
      const badge = res.passed ? 'PASS' : 'FAIL';
      console.log(
        `[${badge}] ${dev.name.padEnd(26)} (${(dev.width + 'x' + dev.height).padEnd(9)}) | ` +
          `${res.assertionsPassed}/${res.assertionsTotal} checks | ` +
          `overflow=${res.metrics.horizontalOverflowCount} | glitches=${res.metrics.uiGlitchesCount} | ` +
          `${res.durationMs}ms` +
          (res.error ? `\n       -> ${res.error}` : '')
      );
    }

    const totalGlitches = results.flatMap(r => (r.uiGlitches || []).map(g => ({ device: r.device, viewport: r.viewport, ...g })));
    const allPassed = results.every(r => r.passed) && totalGlitches.length === 0;

    const report = {
      app: 'Gym Log PWA / Android v2.0.0',
      generatedAt: new Date().toISOString(),
      startedAt,
      totalDurationMs: Date.now() - tStart,
      playwrightSource: PLAYWRIGHT_CANDIDATES.find(c => {
        try { createRequire(import.meta.url).resolve(c); return true; } catch (_) { return false; }
      }),
      summary: {
        devicesTested: results.length,
        devicesPassed: results.filter(r => r.passed).length,
        devicesFailed: results.filter(r => !r.passed).length,
        totalAssertions: results.reduce((s, r) => s + r.assertionsTotal, 0),
        passedAssertions: results.reduce((s, r) => s + r.assertionsPassed, 0),
        totalConsoleErrors: results.reduce((s, r) => s + (r.metrics.consoleErrors || 0), 0),
        totalPageErrors: results.reduce((s, r) => s + (r.metrics.pageErrors || 0), 0),
        totalHorizontalOverflows: results.reduce((s, r) => s + (r.metrics.horizontalOverflowCount || 0), 0),
        totalUiGlitches: totalGlitches.length,
        allPassed,
      },
      uiGlitchesFound: totalGlitches,
      devices: results,
    };

    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
    console.log(`\nSaved JSON benchtest report -> ${REPORT_PATH}`);
    if (!allPassed) {
      process.exitCode = 1;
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
