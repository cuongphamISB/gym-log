// Guided iOS Standalone PWA + Android APK Install Helper (self.InstallGuide).
// Zero external dependencies; matches Gym Log's dark theme tokens (--bg, --s1, --acc).
// Works both standalone (auto-enhances web install notices) and via explicit API calls.
(function (root) {
  'use strict';

  const APK_URL = 'https://github.com/cuongphamISB/gym-log/releases/latest/download/GymLog.apk';
  const DISMISS_KEY = 'gymlog_ig_dismissed_v1';

  let deferredPrompt = null;
  let persistState = null; // true | false | null
  let mounted = false;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  function detect(customUA, customNav) {
    const hasWin = typeof window !== 'undefined';
    const nav = customNav || (typeof navigator !== 'undefined' ? navigator : {});
    const ua = customUA != null ? String(customUA) : String(nav.userAgent || '');
    const platform = String(nav.platform || '');
    const maxTouch = Number(nav.maxTouchPoints || 0);

    const isNative = !!(
      hasWin &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );

    const isStandalone = !!(
      isNative ||
      nav.standalone === true ||
      (hasWin && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    );

    const isIPad = /iPad/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
    const isIPhone = /iPhone|iPod/i.test(ua);
    const isIOS = (isIPhone || isIPad) && !/Windows/i.test(ua);
    const isAndroid = /Android/i.test(ua);

    let inAppName = null;
    if (/Zalo/i.test(ua)) inAppName = 'Zalo';
    else if (/FBAN|FBAV/i.test(ua)) inAppName = 'Facebook / Messenger';
    else if (/Instagram/i.test(ua)) inAppName = 'Instagram';
    else if (/Threads/i.test(ua)) inAppName = 'Threads';
    else if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) inAppName = 'TikTok';
    else if (/Telegram/i.test(ua)) inAppName = 'Telegram';
    else if (/Line\//i.test(ua)) inAppName = 'LINE';
    const isInAppBrowser = !!inAppName;

    const isOtherIOSBrowser = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\//i.test(ua);
    const isSafari = isIOS && !isInAppBrowser && !isOtherIOSBrowser && /Safari/i.test(ua);

    return {
      isNative,
      isStandalone,
      isIOS,
      isIPad,
      isIPhone,
      isSafari,
      isOtherIOSBrowser,
      isInAppBrowser,
      inAppName,
      isAndroid,
      apkUrl: APK_URL,
      canPromptInstall: !!deferredPrompt
    };
  }

  async function ensurePersistentStorage() {
    if (typeof navigator === 'undefined' || !navigator.storage) {
      return { persisted: null, usageBytes: null, quotaBytes: null };
    }
    try {
      if (root.Store && typeof root.Store.persist === 'function') {
        persistState = await root.Store.persist();
      } else if (typeof navigator.storage.persist === 'function') {
        const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
        persistState = already ? true : await navigator.storage.persist();
      }
    } catch (_) {
      persistState = null;
    }
    let usageBytes = null, quotaBytes = null;
    try {
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        if (est) {
          usageBytes = Number.isFinite(est.usage) ? est.usage : null;
          quotaBytes = Number.isFinite(est.quota) ? est.quota : null;
        }
      }
    } catch (_) { /* ignore */ }
    return { persisted: persistState, usageBytes, quotaBytes };
  }

  function backupStatus(db) {
    if (!db || typeof db !== 'object') {
      return { workoutsCount: 0, daysSinceBackup: Infinity, needsReminder: false };
    }
    const workouts = Array.isArray(db.workouts) ? db.workouts.filter(w => w && w.status === 'done') : [];
    const lastIso = db.settings && db.settings.lastBackupAt;
    const days = lastIso ? (Date.now() - new Date(lastIso).getTime()) / 864e5 : Infinity;
    return {
      workoutsCount: workouts.length,
      daysSinceBackup: Number.isFinite(days) ? Math.floor(days) : null,
      needsReminder: workouts.length > 0 && days > 7
    };
  }

  function isDismissed() {
    try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch (_) { return false; }
  }

  function setDismissed(val) {
    try {
      if (val) localStorage.setItem(DISMISS_KEY, '1');
      else localStorage.removeItem(DISMISS_KEY);
    } catch (_) { /* ignore */ }
  }

  const ICONS = {
    iosShare: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>',
    addHome: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/><path d="M9 12l2 2 4-4"/></svg>',
    apk: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="M8 10l4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('ig-styles')) return;
    const st = document.createElement('style');
    st.id = 'ig-styles';
    st.textContent = [
      '.ig-backdrop{position:fixed;inset:0;z-index:120;background:rgba(4,6,8,.74);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));animation:igFade .16s ease-out}',
      '@keyframes igFade{from{opacity:0}to{opacity:1}}',
      '.ig-sheet{width:100%;max-width:520px;max-height:88dvh;overflow-y:auto;background:var(--s1,#13161b);border:1px solid var(--line,#272c35);border-radius:22px;padding:18px 16px 16px;color:var(--tx,#eef1f5);box-shadow:0 18px 48px rgba(0,0,0,.6);animation:igUp .2s cubic-bezier(.2,.8,.2,1)}',
      '@keyframes igUp{from{transform:translateY(22px)}to{transform:none}}',
      '.ig-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}',
      '.ig-head h3{margin:2px 0 0;font-size:19px;letter-spacing:-.3px}',
      '.ig-step{display:flex;gap:12px;align-items:flex-start;background:var(--s2,#1a1e25);border:1px solid var(--line,#272c35);border-radius:15px;padding:12px 13px;margin-bottom:9px}',
      '.ig-num{width:28px;height:28px;border-radius:9px;background:var(--acc,#d4ff3a);color:var(--acc-ink,#0b0d10);font-weight:800;font-size:14px;display:grid;place-items:center;flex:none;margin-top:1px}',
      '.ig-ico{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;width:26px;height:26px;border-radius:7px;background:var(--s3,#232833);color:var(--info,#7cb8ff);margin:0 3px}',
      '.ig-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--acc-soft,rgba(212,255,58,.12));color:var(--acc,#d4ff3a)}',
      '.ig-box{background:rgba(61,220,151,.08);border:1px solid rgba(61,220,151,.26);border-radius:14px;padding:11px 13px;margin:10px 0;font-size:13px;line-height:1.45}',
      '.ig-warn{background:rgba(255,182,39,.12);border:1px solid rgba(255,182,39,.34);color:#ffd27a;border-radius:14px;padding:11px 13px;margin-bottom:10px;font-size:13px;line-height:1.45}',
      '.ig-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function bannerHTML(opts = {}) {
    const env = detect();
    if (env.isNative) return '';
    const bk = backupStatus(opts.db || null);

    if (env.isStandalone) {
      if (env.isIOS && (persistState === false || bk.needsReminder) && !opts.hideStandaloneTip) {
        return `<div class="notice info" data-ig-banner="ios-standalone">` +
          `<div class="between" style="align-items:flex-start;gap:8px">` +
          `<div><b>Gym Log đang chạy toàn màn hình (iOS)</b><br>` +
          `<span class="small">Giữ bộ nhớ bền vững và sao lưu JSON định kỳ để không mất dữ liệu khi đổi máy hoặc xoá biểu tượng.</span></div>` +
          `</div>` +
          `<div class="row wrap" style="margin-top:8px;gap:8px">` +
          `<button class="btn sm pri" data-ig-action="persist">${persistState ? 'Đã khoá bộ nhớ ✓' : 'Khoá bộ nhớ bền'}</button>` +
          `<button class="btn sm" data-ig-action="backup">Sao lưu JSON</button>` +
          `</div></div>`;
      }
      return '';
    }

    if (isDismissed() && !opts.force) return '';

    if (env.isIOS) {
      return `<div class="notice info" data-ig-banner="ios">` +
        `<div class="between" style="align-items:flex-start;gap:8px">` +
        `<div><b>Cài Gym Log lên Màn hình chính (${env.isIPad ? 'iPad' : 'iPhone'})</b><br>` +
        `<span class="small">${env.isInAppBrowser
          ? `Bạn đang mở trong ${esc(env.inAppName)}. Mở bằng <b>Safari</b> rồi thêm vào Màn hình chính để chạy toàn màn hình, offline 100% và không tự xoá lịch sử.`
          : 'Mở toàn màn hình như app gốc, chạy offline 100%, giữ lịch sử tập bền vững hoàn toàn miễn phí.'}</span></div>` +
        `<button class="iconbtn" style="width:44px;height:44px;border-radius:11px" data-ig-action="dismiss" aria-label="Ẩn">${ICONS.close}</button>` +
        `</div>` +
        `<div class="row wrap" style="margin-top:9px;gap:8px">` +
        `<button class="btn sm pri" data-ig-action="open-sheet">Hướng dẫn 2 bước (Safari)</button>` +
        `<button class="btn sm" data-ig-action="persist">Giữ bộ nhớ bền</button>` +
        `</div></div>`;
    }

    if (env.isAndroid) {
      return `<div class="notice info" data-ig-banner="android">` +
        `<div class="between" style="align-items:flex-start;gap:8px">` +
        `<div><b>Cài Gym Log trên Android</b><br>` +
        `<span class="small">Cài nhanh bản Web ra màn hình chính, hoặc tải <b>APK</b> để đồng bộ giấc ngủ, nhịp tim & đồng hồ qua Health Connect.</span></div>` +
        `<button class="iconbtn" style="width:44px;height:44px;border-radius:11px" data-ig-action="dismiss" aria-label="Ẩn">${ICONS.close}</button>` +
        `</div>` +
        `<div class="row wrap" style="margin-top:9px;gap:8px">` +
        `<a class="btn sm pri" href="${esc(env.apkUrl)}" style="text-decoration:none">${ICONS.apk} Tải APK (Health Connect)</a>` +
        `<button class="btn sm" data-ig-action="open-sheet">Cài PWA nhẹ</button>` +
        `</div></div>`;
    }

    return `<div class="notice info" data-ig-banner="desktop">` +
      `<div class="between" style="align-items:flex-start;gap:10px">` +
      `<div class="grow"><span><b>Cài Gym Log</b> ra màn hình chính để chạy offline, hoặc tải bản Android APK có Health Connect.</span>` +
      `<div class="row wrap" style="margin-top:9px;gap:8px">` +
      `${env.canPromptInstall ? '<button class="btn sm pri" data-ig-action="pwa-prompt">Cài đặt ngay</button>' : ''}` +
      `<button class="btn sm" data-ig-action="open-sheet">Hướng dẫn iOS / Android</button>` +
      `</div></div>` +
      `<button class="iconbtn" style="width:44px;height:44px;border-radius:11px" data-ig-action="dismiss" aria-label="Ẩn">${ICONS.close}</button>` +
      `</div></div>`;
  }

  function sheetHTML(opts = {}) {
    const env = detect();
    const mode = opts.platform || (env.isIOS ? 'ios' : env.isAndroid ? 'android' : 'both');
    const pBadge = persistState === true
      ? '<span class="badge ok">Bộ nhớ bền: Đã bật ✓</span>'
      : persistState === false
        ? '<span class="badge pr">Bộ nhớ bền: Cần cài ra MH chính</span>'
        : '<span class="badge">Bộ nhớ cục bộ IndexedDB</span>';

    let body = '';

    if (mode === 'ios' || mode === 'both') {
      if (env.isInAppBrowser) {
        body += `<div class="ig-warn"><b>Bước 0 — Thoát trình duyệt trong ${esc(env.inAppName)}:</b><br>` +
          `Chạm biểu tượng <b>⋯</b> ở góc màn hình → chọn <b>Mở bằng trình duyệt / Mở trong Safari</b> rồi làm 2 bước dưới đây.</div>`;
      } else if (env.isOtherIOSBrowser) {
        body += `<div class="ig-warn"><b>Mẹo trên iPhone/iPad:</b> Mở trang này bằng <b>Safari</b> để việc thêm ra Màn hình chính và khoá bộ nhớ bền hoạt động ổn định nhất.</div>`;
      }

      body += `<div class="between" style="margin:4px 0 8px"><span class="ig-pill">iPhone & iPad · Safari PWA</span>${pBadge}</div>` +
        `<div class="ig-step"><div class="ig-num">1</div><div class="small">` +
        `<b>Chạm nút Chia sẻ trên Safari</b><br>` +
        `<span class="muted">Nhấn biểu tượng <span class="ig-ico">${ICONS.iosShare}</span> ở thanh công cụ dưới cùng (hoặc góc trên bên phải trên iPad).</span>` +
        `</div></div>` +
        `<div class="ig-step"><div class="ig-num">2</div><div class="small">` +
        `<b>Chọn “Thêm vào MH chính” (Add to Home Screen)</b><br>` +
        `<span class="muted">Cuộn danh sách xuống, chạm <span class="ig-ico">${ICONS.addHome}</span> <b>Thêm vào MH chính</b> → nhấn <b>Thêm (Add)</b> ở góc trên phải.</span>` +
        `</div></div>` +
        `<div class="ig-box"><b>Lưu ý quan trọng về dữ liệu trên iOS:</b><br>` +
        `• Biểu tượng ngoài Màn hình chính mở toàn màn hình, chạy 100% offline và được iOS ưu tiên giữ dữ liệu.<br>` +
        `• Bộ nhớ của biểu tượng MH chính <b>tách riêng</b> với tab Safari: nếu bạn đã ghi buổi tập trong Safari, hãy bấm <b>Sao lưu JSON</b> trước rồi nhập lại trong app ngoài MH chính.<br>` +
        `• Nên xuất bản sao lưu JSON mỗi tuần để an toàn tuyệt đối khi đổi máy.</div>`;
    }

    if (mode === 'android' || mode === 'both') {
      body += `<div class="between" style="margin:${mode === 'both' ? '14px' : '4px'} 0 8px"><span class="ig-pill">Android · APK & PWA</span></div>` +
        `<div class="ig-step"><div class="ig-num">A</div><div class="small grow">` +
        `<b>Bản Android APK (Khuyên dùng cho đồng hồ)</b><br>` +
        `<span class="muted">Đọc giấc ngủ, nhịp tim nghỉ, HRV, bước chân, calo từ <b>Health Connect</b> & tài khoản <b>Xiaomi Mi Fitness</b>, kèm chuông nghỉ chính xác.</span>` +
        `<div style="margin-top:8px"><a class="btn sm pri wide" href="${esc(env.apkUrl)}" style="text-decoration:none">${ICONS.apk} Tải GymLog.apk (Miễn phí)</a></div>` +
        `</div></div>` +
        `<div class="ig-step"><div class="ig-num">B</div><div class="small grow">` +
        `<b>Bản Web PWA siêu nhẹ (~0 MB)</b><br>` +
        `<span class="muted">${env.canPromptInstall
          ? 'Cài thẳng lên màn hình chính không cần tải APK.'
          : 'Mở menu trình duyệt <b>⋮</b> → chọn <b>Cài đặt ứng dụng / Thêm vào màn hình chính</b>.'}</span>` +
        `${env.canPromptInstall ? '<div style="margin-top:8px"><button class="btn sm wide" data-ig-action="pwa-prompt">Cài PWA 1 chạm</button></div>' : ''}` +
        `</div></div>`;
    }

    return `<div class="ig-sheet" role="dialog" aria-modal="true" aria-labelledby="ig-title">` +
      `<div class="ig-head"><div><div class="eyebrow">Cài đặt miễn phí · Offline 100%</div>` +
      `<h3 id="ig-title">${mode === 'ios' ? 'Cài Gym Log cho iPhone / iPad' : mode === 'android' ? 'Cài Gym Log cho Android' : 'Cài Gym Log lên thiết bị'}</h3></div>` +
      `<button class="iconbtn" style="width:44px;height:44px;border-radius:11px" data-ig-action="close-sheet" aria-label="Đóng">${ICONS.close}</button></div>` +
      body +
      `<div class="ig-actions">` +
      `<button class="btn sm" data-ig-action="persist">${ICONS.shield} <span id="ig-persist-lbl">${persistState === true ? 'Đã khoá bộ nhớ ✓' : 'Khoá bộ nhớ bền'}</span></button>` +
      `<button class="btn sm" data-ig-action="backup">Sao lưu JSON</button>` +
      `</div></div>`;
  }

  let lastSheetOpener = null;

  function setShellIsolated(isolated) {
    if (typeof document === 'undefined') return;
    if (typeof window !== 'undefined' && typeof window._syncModalIsolation === 'function') {
      window._syncModalIsolation();
      return;
    }
    for (const id of ['app', 'nav', 'side-panel', 'page-root', 'rest-root']) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (isolated) {
        el.setAttribute('aria-hidden', 'true');
        if ('inert' in el) el.inert = true; else el.setAttribute('inert', '');
      } else {
        el.removeAttribute('aria-hidden');
        if ('inert' in el) el.inert = false;
        el.removeAttribute('inert');
      }
    }
  }

  function openSheet(opts = {}) {
    if (typeof document === 'undefined') return;
    injectStyles();
    closeSheet();
    lastSheetOpener = document.activeElement;
    const wrap = document.createElement('div');
    wrap.id = 'ig-sheet-backdrop';
    wrap.className = 'ig-backdrop';
    wrap.innerHTML = sheetHTML(opts);
    wrap.addEventListener('click', e => {
      if (e.target === wrap) closeSheet();
    });
    document.body.appendChild(wrap);
    setShellIsolated(true);
    const focusEl = wrap.querySelector('[data-ig-action="close-sheet"], button, a[href]');
    if (focusEl && typeof focusEl.focus === 'function') focusEl.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (typeof document === 'undefined') return;
    const old = document.getElementById('ig-sheet-backdrop');
    if (old) {
      old.remove();
      setShellIsolated(false);
      if (lastSheetOpener && lastSheetOpener.isConnected && !lastSheetOpener.closest('[inert]') && typeof lastSheetOpener.focus === 'function') {
        try { lastSheetOpener.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
      lastSheetOpener = null;
    }
  }

  async function triggerBackupFallback() {
    if (typeof document === 'undefined') return;
    // Delegate to app.js's built-in backup handler if present in DOM or trigger synthetic button
    const tmp = document.createElement('button');
    tmp.setAttribute('data-act', 'backup');
    tmp.style.display = 'none';
    document.body.appendChild(tmp);
    tmp.click();
    tmp.remove();
  }

  // Upgrades the default Chrome-only web install notice in #app on iOS / Android without altering app.js
  function enhanceInstallNotice() {
    if (typeof document === 'undefined') return;
    const env = detect();
    if (env.isNative || env.isStandalone) return;
    const rootEl = document.getElementById('app');
    if (!rootEl) return;
    const notices = rootEl.querySelectorAll('.notice.info');
    for (const n of notices) {
      if (n.dataset.igEnhanced || n.dataset.igBanner) continue;
      if (!/Cài app ra màn hình chính/i.test(n.textContent || '')) continue;
      n.dataset.igEnhanced = '1';
      if (env.isIOS) {
        n.innerHTML = `<b>Cài Gym Log lên Màn hình chính (${env.isIPad ? 'iPad' : 'iPhone'})</b> để mở toàn màn hình, chạy offline và không bị Safari tự dọn bộ nhớ.` +
          `${env.isInAppBrowser ? `<br><span class="small" style="color:#ffd27a">Đang mở trong ${esc(env.inAppName)} — bấm ⋯ → Mở bằng Safari trước.</span>` : ''}` +
          `<div class="row wrap" style="margin-top:8px;gap:8px">` +
          `<button class="btn sm pri" data-ig-action="open-sheet">Hướng dẫn 2 bước (Safari)</button>` +
          `<button class="btn sm" data-ig-action="persist">Khoá bộ nhớ bền</button></div>`;
      } else if (env.isAndroid) {
        const row = document.createElement('div');
        row.className = 'row wrap';
        row.style.cssText = 'margin-top:8px;gap:8px';
        row.innerHTML = `<a class="btn sm pri" href="${esc(env.apkUrl)}" style="text-decoration:none">Tải APK (Health Connect)</a>` +
          `<button class="btn sm" data-ig-action="open-sheet">Hướng dẫn cài đặt</button>`;
        n.appendChild(row);
      }
    }
  }

  function mount(opts = {}) {
    if (mounted || typeof window === 'undefined' || typeof document === 'undefined') return;
    mounted = true;

    window.addEventListener('beforeinstallprompt', e => {
      deferredPrompt = e;
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      ensurePersistentStorage();
      closeSheet();
    });

    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then(p => { persistState = p; }).catch(() => {});
    }

    // Automatically request persistent storage on standalone iOS launch
    const env = detect();
    if (env.isStandalone && !env.isNative) {
      ensurePersistentStorage();
    }

    document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-ig-action], [data-act="installGuide"]');
      if (!btn) return;
      const act = btn.dataset.igAction || 'open-sheet';
      if (act === 'open-sheet') {
        e.preventDefault();
        openSheet({ platform: btn.dataset.igPlatform || undefined });
      } else if (act === 'close-sheet') {
        e.preventDefault();
        closeSheet();
      } else if (act === 'dismiss') {
        e.preventDefault();
        setDismissed(true);
        const banner = btn.closest('[data-ig-banner]');
        if (banner) banner.remove();
      } else if (act === 'persist') {
        e.preventDefault();
        const r = await ensurePersistentStorage();
        const lbl = document.getElementById('ig-persist-lbl');
        if (lbl) lbl.textContent = r.persisted ? 'Đã khoá bộ nhớ ✓' : 'Cần mở từ MH chính';
        btn.textContent = r.persisted ? 'Đã khoá bộ nhớ ✓' : 'Mở từ MH chính để khoá';
      } else if (act === 'backup') {
        e.preventDefault();
        closeSheet();
        await triggerBackupFallback();
      } else if (act === 'pwa-prompt') {
        e.preventDefault();
        if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
          deferredPrompt.prompt();
          try { await deferredPrompt.userChoice; } catch (_) { /* ignore */ }
          deferredPrompt = null;
          closeSheet();
        } else {
          openSheet({ platform: 'android' });
        }
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeSheet();
    });

    if (opts.autoEnhance !== false) {
      const runEnhance = () => {
        enhanceInstallNotice();
        const appRoot = document.getElementById('app');
        if (appRoot && typeof MutationObserver !== 'undefined') {
          const obs = new MutationObserver(() => enhanceInstallNotice());
          obs.observe(appRoot, { childList: true });
        }
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', runEnhance, { once: true });
      } else {
        runEnhance();
      }
    }
  }

  // Auto-mount safely in browser contexts; inert in Node (`node --check` / tests)
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    mount();
  }

  const api = {
    APK_URL,
    detect,
    ensurePersistentStorage,
    backupStatus,
    bannerHTML,
    sheetHTML,
    openSheet,
    closeSheet,
    enhanceInstallNotice,
    mount
  };
  root.InstallGuide = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
