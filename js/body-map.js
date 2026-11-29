// Clean-room SVG Anatomical Front + Back Muscle Body Map & 48x48 Exercise Icon Generator.
// Pure string functions, zero DOM / zero external assets. Shared by browser/PWA and Node tests.
(function (root) {
  'use strict';

  const MUSCLES = ['Ngực', 'Lưng', 'Vai', 'Tay trước', 'Tay sau', 'Đùi trước', 'Đùi sau', 'Mông', 'Bắp chân', 'Core'];

  const LABELS_EN = {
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

  const ALIAS_TO_VI = {
    chest: 'Ngực', pecs: 'Ngực', 'ngực': 'Ngực', nguc: 'Ngực',
    back: 'Lưng', lats: 'Lưng', traps: 'Lưng', 'lưng': 'Lưng', lung: 'Lưng',
    shoulders: 'Vai', shoulder: 'Vai', delts: 'Vai', 'vai': 'Vai',
    biceps: 'Tay trước', forearms: 'Tay trước', 'tay trước': 'Tay trước', 'tay truoc': 'Tay trước',
    triceps: 'Tay sau', 'tay sau': 'Tay sau',
    quads: 'Đùi trước', quadriceps: 'Đùi trước', 'đùi trước': 'Đùi trước', 'dui truoc': 'Đùi trước',
    hamstrings: 'Đùi sau', hams: 'Đùi sau', 'đùi sau': 'Đùi sau', 'dui sau': 'Đùi sau',
    glutes: 'Mông', glute: 'Mông', 'mông': 'Mông', mong: 'Mông',
    calves: 'Bắp chân', calf: 'Bắp chân', 'bắp chân': 'Bắp chân', 'bap chan': 'Bắp chân',
    core: 'Core', abs: 'Core', obliques: 'Core', 'bụng': 'Core',
  };

  const COLORS = {
    bg: '#0f1319',
    panel: '#13161b',
    silhouette: '#1d2330',
    outline: '#3d485e',
    seam: '#0b0e13',
    inactive: '#2a3345',
    inactiveStroke: '#46536b',
    primary: '#d4ff3a',
    primaryStroke: '#eefb9f',
    secondary: '#ffb627',
    secondaryStroke: '#ffd985',
    tiers: ['#2a3345', '#4d6a16', '#8ec31f', '#d4ff3a', '#ffb627'],
    tierStrokes: ['#46536b', '#688f1e', '#b2e33b', '#eefb9f', '#ffd985'],
    text: '#eef1f5',
    muted: '#a7b0bf',
    dim: '#919aa9',
  };

  const DEFAULT_TARGETS = {
    'Ngực': 10,
    'Lưng': 12,
    'Vai': 10,
    'Tay trước': 8,
    'Tay sau': 8,
    'Đùi trước': 10,
    'Đùi sau': 8,
    'Mông': 10,
    'Bắp chân': 8,
    'Core': 6,
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const fx = n => (Math.round(n * 10) / 10).toString();

  function normMuscle(m) {
    if (!m) return null;
    if (MUSCLES.includes(m)) return m;
    const k = String(m).trim().toLowerCase();
    return ALIAS_TO_VI[k] || null;
  }

  function normMuscleList(input) {
    if (!input) return [];
    const raw = Array.isArray(input) ? input : [input];
    const out = [];
    for (const item of raw) {
      const m = normMuscle(item);
      if (m && !out.includes(m)) out.push(m);
    }
    return out;
  }

  // Maps weekly hard sets against hypertrophy target into 4 active intensity tiers (0 = unworked, 1..4 = volume tiers).
  function heatTier(sets, target) {
    const v = Number(sets) || 0;
    if (v <= 0) return 0;
    const t = Math.max(1, Number(target) || 10);
    const ratio = v / t;
    if (ratio < 0.4) return 1;
    if (ratio < 0.75) return 2;
    if (ratio <= 1.15) return 3;
    return 4;
  }

  // Build bilateral symmetrical closed polygon/smooth path around centerline cx using left-offset points [[dx, y], ...].
  // Left side uses cx - dx; right side uses cx + dx. Returns two smooth closed paths (left + right).
  function pairPoly(cx, pts) {
    const build = sign => pts.map(([dx, y], i) => `${i === 0 ? 'M' : 'L'}${fx(cx + sign * dx)},${fx(y)}`).join(' ') + ' Z';
    return build(-1) + ' ' + build(1);
  }

  // Center symmetric closed polygon around cx from half-profile [[dx, y], ...] (top-center to bottom-center).
  function centerPoly(cx, halfPts) {
    const left = halfPts.map(([dx, y], i) => `${i === 0 ? 'M' : 'L'}${fx(cx - dx)},${fx(y)}`).join(' ');
    const right = halfPts.slice().reverse().map(([dx, y]) => `L${fx(cx + dx)},${fx(y)}`).join(' ');
    return left + ' ' + right + ' Z';
  }

  // Base non-muscle anatomical silhouette (head, neck, hands, knees/shins, ankles/feet, torso frame) around cx.
  function figureSilhouette(cx, isBack) {
    const head = centerPoly(cx, [
      [0, 24], [8.5, 25.5], [13.5, 31], [14, 40], [12.5, 49], [9.5, 55.5], [6.5, 59], [6.5, 67], [0, 68],
    ]);
    const torsoCoreFrame = centerPoly(cx, [
      [0, 66], [13, 69], [31, 75], [35, 92], [27, 118], [23, 148], [24.5, 174], [25, 198], [6, 206], [0, 202],
    ]);
    const armsFrame = pairPoly(cx, [
      [31, 76], [42, 83], [46, 98], [48, 124], [52, 152], [56, 178], [59, 191], [54, 198], [48, 194], [46, 180], [41, 154], [36, 126], [31, 104],
    ]);
    const legsFrame = pairPoly(cx, [
      [5, 198], [25.5, 194], [28, 224], [25, 258], [20.5, 276], [22.5, 298], [19, 324], [14.5, 344], [19, 355], [7, 357], [5.5, 344], [7.5, 320], [7, 295], [8.5, 275], [6.5, 244],
    ]);
    const earHint = pairPoly(cx, [[13.8, 39], [15.6, 40.5], [15.2, 45.5], [13.2, 46.5]]);
    const neckLine = isBack
      ? `<line x1="${cx}" y1="66" x2="${cx}" y2="176" stroke="${COLORS.outline}" stroke-width="0.9" opacity="0.55"/>`
      : `<path d="M${cx - 9},73 Q${cx},77 ${cx + 9},73" fill="none" stroke="${COLORS.outline}" stroke-width="1" opacity="0.7"/>`;
    const kneeCaps = isBack
      ? pairPoly(cx, [[8.5, 270], [19.5, 270], [19, 278], [8.5, 278]])
      : pairPoly(cx, [[9.5, 267], [18.5, 267], [19.5, 276], [14, 280], [9, 276]]);

    return `<g class="bm-silhouette">` +
      `<path d="${torsoCoreFrame} ${armsFrame} ${legsFrame}" fill="${COLORS.silhouette}" stroke="${COLORS.outline}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="${earHint}" fill="${COLORS.silhouette}" stroke="${COLORS.outline}" stroke-width="1"/>` +
      `<path d="${head}" fill="#222938" stroke="${COLORS.outline}" stroke-width="1.25" stroke-linejoin="round"/>` +
      `<path d="${kneeCaps}" fill="#212736" stroke="${COLORS.outline}" stroke-width="0.9" stroke-linejoin="round"/>` +
      neckLine +
      `</g>`;
  }

  // Front anatomical muscle groups centered at cx = 92
  function frontMuscleShapes(cx) {
    return [
      {
        muscle: 'Lưng',
        // Upper trapezius collar slope + subtle lat flare visible from front
        d: pairPoly(cx, [[7, 64], [21, 71], [13, 74], [6.5, 68]]) + ' ' +
           pairPoly(cx, [[27.5, 108], [32.5, 114], [28.5, 138], [24.5, 132]]),
      },
      {
        muscle: 'Ngực',
        // Clavicular + sternal pectoralis major bellies with clean sternum separation
        d: pairPoly(cx, [
          [2, 76], [14, 73.5], [27, 77], [31, 88], [29, 103], [22, 111], [9, 112], [2, 106],
        ]),
      },
      {
        muscle: 'Vai',
        // Anterior & lateral deltoid caps
        d: pairPoly(cx, [
          [24, 73.5], [35.5, 76], [43.5, 84], [45, 97], [39.5, 106], [32.5, 102], [28.5, 88],
        ]),
      },
      {
        muscle: 'Tay trước',
        // Biceps brachii + brachioradialis forearm flexor bellies
        d: pairPoly(cx, [
          [32.5, 104], [40.5, 107], [44.5, 123], [42.5, 141], [35.5, 142], [33, 124],
        ]) + ' ' + pairPoly(cx, [
          [36, 144], [44.5, 144], [50.5, 166], [47, 175], [41, 168], [36.5, 152],
        ]),
      },
      {
        muscle: 'Core',
        // 6-pack rectus abdominis (3 pairs) + external obliques
        d: pairPoly(cx, [[2, 114], [11.5, 114], [12, 129], [2, 129]]) + ' ' +
           pairPoly(cx, [[2, 132], [12, 132], [11.5, 148], [2, 148]]) + ' ' +
           pairPoly(cx, [[2, 151], [11, 151], [9.5, 172], [2, 174]]) + ' ' +
           pairPoly(cx, [[13.5, 115], [23.5, 112], [22.5, 142], [23, 170], [11.5, 172], [13.5, 148]]),
      },
      {
        muscle: 'Đùi trước',
        // Vastus lateralis outer sweep + rectus femoris + VMO teardrop
        d: pairPoly(cx, [
          [6, 180], [23.5, 176], [28, 206], [27, 238], [22, 263], [16, 265], [15.5, 224], [6.5, 198],
        ]) + ' ' + pairPoly(cx, [
          [6.5, 202], [14, 222], [14.5, 264], [8.5, 265], [6, 240],
        ]),
      },
      {
        muscle: 'Bắp chân',
        // Medial gastrocnemius + tibialis anterior shin muscle
        d: pairPoly(cx, [
          [8, 282], [13, 282], [12.5, 326], [8.5, 334], [6.5, 308],
        ]) + ' ' + pairPoly(cx, [
          [14.5, 282], [21, 286], [22.5, 304], [18.5, 332], [14, 332],
        ]),
      },
    ];
  }

  // Back anatomical muscle groups centered at cx = 268
  function backMuscleShapes(cx) {
    return [
      {
        muscle: 'Lưng',
        // Trapezius diamond (upper/mid/lower) + wide V-taper Latissimus Dorsi + Lumbar Erectors
        d: centerPoly(cx, [
          [0, 62], [8, 64], [22, 72], [17, 92], [12, 116], [5, 138], [0, 142],
        ]) + ' ' + pairPoly(cx, [
          [13.5, 95], [28.5, 92], [33.5, 108], [29.5, 136], [23, 162], [12.5, 154], [6.5, 138],
        ]) + ' ' + pairPoly(cx, [
          [2, 142], [11, 155], [11.5, 175], [2, 176],
        ]),
      },
      {
        muscle: 'Vai',
        // Posterior & lateral deltoid caps
        d: pairPoly(cx, [
          [22.5, 72.5], [35.5, 75.5], [43.5, 84], [44.5, 97], [38.5, 105], [29, 98], [23, 86],
        ]),
      },
      {
        muscle: 'Tay sau',
        // Triceps brachii lateral & long head horseshoe
        d: pairPoly(cx, [
          [31.5, 101], [41, 106], [45.5, 124], [43.5, 145], [35.5, 144], [32.5, 122],
        ]),
      },
      {
        muscle: 'Mông',
        // Gluteus medius upper shelf + Gluteus maximus full bellies
        d: pairPoly(cx, [
          [3, 176], [23.5, 172], [26, 186], [14, 187], [3, 184],
        ]) + ' ' + pairPoly(cx, [
          [2, 185], [25.5, 187], [27.5, 203], [22.5, 217], [8.5, 218], [2, 209],
        ]),
      },
      {
        muscle: 'Đùi sau',
        // Biceps femoris (lateral) + Semitendinosus/Semimembranosus (medial)
        d: pairPoly(cx, [
          [6.5, 220], [15.5, 220], [15, 268], [8, 268], [6, 244],
        ]) + ' ' + pairPoly(cx, [
          [17, 219], [25.5, 218], [24.5, 250], [20.5, 268], [16.5, 268],
        ]),
      },
      {
        muscle: 'Bắp chân',
        // Gastrocnemius medial + lateral diamond heads + lower Soleus
        d: pairPoly(cx, [
          [7.5, 280], [14, 279], [14.5, 314], [9.5, 322], [6.5, 302],
        ]) + ' ' + pairPoly(cx, [
          [15.5, 280], [21.5, 285], [23, 304], [19.5, 321], [15.5, 314],
        ]) + ' ' + pairPoly(cx, [
          [8.5, 323], [18.5, 322], [14.5, 341], [9, 341],
        ]),
      },
    ];
  }

  function resolveMuscleStyle(muscle, state) {
    if (state.mode === 'heatmap') {
      const vol = Number((state.heatVolumes && state.heatVolumes[muscle]) ?? (state.heatVolumes && state.heatVolumes[LABELS_EN[muscle]]) ?? 0) || 0;
      const tgt = typeof state.targets === 'number'
        ? state.targets
        : Number((state.targets && (state.targets[muscle] ?? state.targets[LABELS_EN[muscle]])) ?? DEFAULT_TARGETS[muscle] ?? 10);
      const tier = heatTier(vol, tgt);
      return {
        tier,
        vol,
        fill: COLORS.tiers[tier],
        stroke: COLORS.tierStrokes[tier],
        opacity: tier === 0 ? '1' : tier === 1 ? '0.88' : tier === 2 ? '0.92' : '0.96',
        glow: tier >= 3,
        role: 'tier-' + tier,
      };
    }
    if (state.primarySet.has(muscle)) {
      return {
        tier: 3, vol: null,
        fill: COLORS.primary,
        stroke: COLORS.primaryStroke,
        opacity: '0.96',
        glow: true,
        role: 'primary',
      };
    }
    if (state.secondarySet.has(muscle)) {
      return {
        tier: 2, vol: null,
        fill: COLORS.secondary,
        stroke: COLORS.secondaryStroke,
        opacity: '0.88',
        glow: false,
        role: 'secondary',
      };
    }
    return {
      tier: 0, vol: null,
      fill: COLORS.inactive,
      stroke: COLORS.inactiveStroke,
      opacity: '1',
      glow: false,
      role: 'inactive',
    };
  }

  function renderMuscleGroup(shapes, state) {
    let glowLayer = '';
    let mainLayer = '';
    for (const item of shapes) {
      const st = resolveMuscleStyle(item.muscle, state);
      const label = state.lang === 'en' ? LABELS_EN[item.muscle] : item.muscle;
      const titleTxt = state.mode === 'heatmap'
        ? `${label}: ${Math.round(st.vol * 10) / 10} sets (T${st.tier})`
        : label;
      if (st.glow) {
        glowLayer += `<path d="${item.d}" fill="${st.fill}" opacity="0.22" filter="url(#bmGlow)"/>`;
      }
      mainLayer += `<path class="bm-muscle" data-muscle="${esc(item.muscle)}" data-role="${st.role}" data-tier="${st.tier}" d="${item.d}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${st.tier > 0 ? '0.85' : '0.7'}" stroke-linejoin="round" opacity="${st.opacity}"><title>${esc(titleTxt)}</title></path>`;
    }
    return glowLayer + mainLayer;
  }

  // Render Front + Back SVG anatomical muscle map.
  // Options: { primary, secondary, heatVolumes, targets, mode: 'exercise' | 'heatmap', size, lang, exercise }
  function renderSVG(opts) {
    const o = opts || {};
    const mode = o.mode === 'heatmap' || (!o.mode && o.heatVolumes) ? 'heatmap' : 'exercise';
    const lang = o.lang === 'en' ? 'en' : 'vi';

    let priList = normMuscleList(o.primary);
    let secList = normMuscleList(o.secondary);
    if (!priList.length && !secList.length && o.exercise && Array.isArray(o.exercise.muscles)) {
      priList = normMuscleList(o.exercise.muscles[0]);
      secList = normMuscleList(o.exercise.secondaryMuscles || o.exercise.muscles.slice(1));
    }
    secList = secList.filter(m => !priList.includes(m));

    const state = {
      mode,
      lang,
      primarySet: new Set(priList),
      secondarySet: new Set(secList),
      heatVolumes: o.heatVolumes || {},
      targets: o.targets || DEFAULT_TARGETS,
    };

    const W = 380, H = 412;
    let sizeAttr = 'style="width:100%;height:auto;display:block"';
    if (typeof o.size === 'number' && o.size > 0) {
      sizeAttr = `width="${Math.round(o.size)}" height="${Math.round(o.size * H / W)}"`;
    } else if (o.size === 'sm') {
      sizeAttr = `width="220" height="${Math.round(220 * H / W)}"`;
    } else if (o.size === 'md') {
      sizeAttr = `width="320" height="${Math.round(320 * H / W)}"`;
    } else if (o.size === 'lg') {
      sizeAttr = `width="420" height="${Math.round(420 * H / W)}"`;
    }

    const frontCx = 96, backCx = 284;
    const frontTitle = lang === 'en' ? 'FRONT' : 'MẶT TRƯỚC';
    const backTitle = lang === 'en' ? 'BACK' : 'MẶT SAU';
    const ariaLabel = lang === 'en' ? 'Anatomical muscle map' : 'Bản đồ giải phẫu nhóm cơ';

    let legend = '';
    if (mode === 'heatmap') {
      const tierLabels = lang === 'en'
        ? ['0 Rest', 'T1 Low', 'T2 Build', 'T3 Opt', 'T4 Peak']
        : ['0 Nghỉ', 'T1 Thấp', 'T2 Đủ', 'T3 Tối ưu', 'T4 Cao'];
      const slot = 356 / 5;
      legend = tierLabels.map((lbl, idx) => {
        const x = 14 + idx * slot;
        return `<rect x="${fx(x)}" y="384" width="10" height="10" rx="3" fill="${COLORS.tiers[idx]}" stroke="${COLORS.tierStrokes[idx]}" stroke-width="0.9"/>` +
          `<text x="${fx(x + 13)}" y="393" fill="${idx >= 3 ? COLORS.text : COLORS.muted}" font-size="11" font-weight="600" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(lbl)}</text>`;
      }).join('');
    } else {
      const pText = lang === 'en' ? 'Primary' : 'Cơ chính';
      const sText = lang === 'en' ? 'Secondary' : 'Cơ phụ';
      const activeSummary = priList.concat(secList).map(m => lang === 'en' ? LABELS_EN[m] : m).slice(0, 4).join(' · ');
      legend =
        `<rect x="16" y="384" width="10" height="10" rx="3" fill="${COLORS.primary}"/>` +
        `<text x="30" y="393" fill="${COLORS.text}" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(pText)}</text>` +
        `<rect x="102" y="384" width="10" height="10" rx="3" fill="${COLORS.secondary}"/>` +
        `<text x="116" y="393" fill="${COLORS.muted}" font-size="11.5" font-weight="600" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(sText)}</text>` +
        (activeSummary ? `<text x="364" y="393" text-anchor="end" fill="${COLORS.muted}" font-size="11" font-weight="600" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(activeSummary)}</text>` : '');
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" class="body-map" viewBox="0 0 ${W} ${H}" ${sizeAttr} role="img" aria-label="${esc(ariaLabel)}">` +
      `<defs>` +
      `<filter id="bmGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>` +
      `<linearGradient id="bmCardBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#151922"/><stop offset="100%" stop-color="#0e1117"/></linearGradient>` +
      `</defs>` +
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="url(#bmCardBg)" stroke="#272c35"/>` +
      `<line x1="190" y1="16" x2="190" y2="368" stroke="#2c3445" stroke-dasharray="3 4"/>` +
      `<text x="${frontCx}" y="18" text-anchor="middle" fill="${COLORS.muted}" font-size="11" font-weight="700" letter-spacing="1.2" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(frontTitle)}</text>` +
      `<text x="${backCx}" y="18" text-anchor="middle" fill="${COLORS.muted}" font-size="11" font-weight="700" letter-spacing="1.2" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(backTitle)}</text>` +
      `<g class="bm-front">${figureSilhouette(frontCx, false)}${renderMuscleGroup(frontMuscleShapes(frontCx), state)}</g>` +
      `<g class="bm-back">${figureSilhouette(backCx, true)}${renderMuscleGroup(backMuscleShapes(backCx), state)}</g>` +
      `<line x1="14" y1="374" x2="366" y2="374" stroke="#2a3140"/>` +
      `<g class="bm-legend">${legend}</g>` +
      `</svg>`;
  }

  // Infer movementPattern & equipment when an older/custom exercise object has only name + type + muscles.
  function inferThumbSpec(ex) {
    if (!ex || typeof ex !== 'object') return { pattern: 'horizontal_push', eq: 'DB' };
    const n = String((ex.name || '') + ' ' + (ex.nameEn || '')).toLowerCase();
    let eq = ex.equipment || '';
    if (!eq) {
      if (ex.type === 'band' || /\bband\b|dây/.test(n)) eq = 'band';
      else if (ex.type === 'cardio' || /run|walk|bike|swim|rope|erg|cardio|chạy|đạp|bơi/.test(n)) eq = 'cardio';
      else if (/mobility|stretch|giãn|cat-cow|chin tuck|open book/.test(n)) eq = 'mobility';
      else if (/kettlebell|\bkb\b|tạ ấm/.test(n)) eq = 'kettlebell';
      else if (/machine|pec deck|leg press|hack squat|smith|máy/.test(n)) eq = 'machine';
      else if (/cable|cáp|pulldown|pushdown|crossover/.test(n)) eq = 'cable';
      else if (ex.type === 'bodyweight' || /push-up|pull-up|chin-up|dip|plank|dead bug|hanging|nordic|pistol/.test(n)) eq = 'bodyweight';
      else if (/barbell|tạ đòn|\bez\b|pendlay|sumo deadlift|rack pull/.test(n)) eq = 'barbell';
      else eq = 'dumbbell';
    }

    let pat = ex.movementPattern || '';
    if (!pat) {
      const m0 = (ex.muscles && ex.muscles[0]) || '';
      if (eq === 'cardio' || ex.type === 'cardio') pat = 'cardio';
      else if (eq === 'mobility') pat = 'mobility';
      else if (/incline|low-to-high|decline push/.test(n)) pat = 'incline_push';
      else if (/shoulder press|overhead press|\bohp\b|arnold|pike|hspu/.test(n)) pat = 'vertical_push';
      else if (/pull-up|chin-up|pulldown|pullover|muscle-up/.test(n)) pat = 'vertical_pull';
      else if (/row|australian|chèo/.test(n)) pat = 'horizontal_pull';
      else if (/lunge|split squat|step-up/.test(n)) pat = 'lunge';
      else if (/deadlift|\brdl\b|hip thrust|glute bridge|swing|good morning|back extension|pull-through/.test(n)) pat = 'hinge';
      else if (/leg extension|leg curl|nordic|sissy/.test(n)) pat = 'knee_isolation';
      else if (/abduction|adduction|kickback.*glute|lateral walk/.test(n)) pat = 'hip_isolation';
      else if (/calf|tibialis|bắp chân/.test(n)) pat = 'calf';
      else if (/carry|farmer|suitcase/.test(n)) pat = 'carry';
      else if (/pallof|woodchopper|side plank|copenhagen|windmill|get-up/.test(n)) pat = 'core_anti_rotation';
      else if (m0 === 'Core' || /plank|dead bug|crunch|ab wheel|hollow|knee raise|leg raise/.test(n)) pat = 'core_anti_extension';
      else if (m0 === 'Tay trước' || /curl|cuốn/.test(n)) pat = 'elbow_flexion';
      else if (m0 === 'Tay sau' || /triceps|pushdown|skullcrusher|kickback/.test(n)) pat = 'elbow_extension';
      else if (m0 === 'Vai' || /lateral|rear delt|face pull|shrug|upright/.test(n)) pat = 'shoulder_isolation';
      else if (m0 === 'Đùi trước' || /squat/.test(n)) pat = 'squat';
      else pat = 'horizontal_push';
    }

    const eqCode = {
      barbell: 'BB', dumbbell: 'DB', machine: 'MC', cable: 'CB',
      bodyweight: 'BW', band: 'BD', kettlebell: 'KB', cardio: 'HR', mobility: 'MB',
    }[eq] || 'GY';

    return { pattern: pat, eq, eqCode };
  }

  // Bespoke 48x48 clean-room biomechanical vector glyphs in dark-carbon + neon-lime (#d4ff3a) & amber (#ffb627).
  function glyphForPattern(pattern) {
    switch (pattern) {
      case 'horizontal_push':
        return `<line x1="9" y1="33" x2="31" y2="33" stroke="#5d6573" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="13" cy="28.5" r="3" fill="#eef1f5"/>` +
          `<line x1="16" y1="29.5" x2="29" y2="29.5" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M21,29.5 L21,16" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<line x1="13" y1="15" x2="29" y2="15" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<rect x="11" y="11.5" width="3" height="7" rx="1.2" fill="#d4ff3a"/>` +
          `<rect x="28" y="11.5" width="3" height="7" rx="1.2" fill="#d4ff3a"/>` +
          `<path d="M35,25 L35,15 M32.5,17.5 L35,15 L37.5,17.5" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'incline_push':
        return `<line x1="10" y1="35" x2="28" y2="24" stroke="#5d6573" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="14" cy="26" r="2.8" fill="#eef1f5"/>` +
          `<line x1="16.5" y1="28" x2="27" y2="22" stroke="#eef1f5" stroke-width="2.5" stroke-linecap="round"/>` +
          `<line x1="21" y1="25" x2="24" y2="13" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<circle cx="24" cy="12" r="3.2" fill="#d4ff3a"/>` +
          `<path d="M31,24 L35,13 M31.8,14.8 L35,13 L36.2,16.4" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'vertical_push':
        return `<circle cx="24" cy="24" r="3" fill="#eef1f5"/>` +
          `<line x1="24" y1="27.5" x2="24" y2="38" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M16,24 L19,15 M32,24 L29,15" fill="none" stroke="#d4ff3a" stroke-width="2.4" stroke-linecap="round"/>` +
          `<line x1="10" y1="14" x2="38" y2="14" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<rect x="10" y="10.5" width="3" height="7" rx="1.2" fill="#d4ff3a"/>` +
          `<rect x="35" y="10.5" width="3" height="7" rx="1.2" fill="#d4ff3a"/>` +
          `<circle cx="19" cy="25" r="1.8" fill="#ffb627"/><circle cx="29" cy="25" r="1.8" fill="#ffb627"/>`;

      case 'horizontal_pull':
        return `<circle cx="15" cy="17" r="2.8" fill="#eef1f5"/>` +
          `<path d="M17,20 L27,26 L23,36" fill="none" stroke="#eef1f5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M21,22.5 L16,32" fill="none" stroke="#d4ff3a" stroke-width="2.5" stroke-linecap="round"/>` +
          `<rect x="12" y="31" width="8" height="4" rx="1.5" fill="#d4ff3a"/>` +
          `<path d="M31,29 L36,21 M32.5,21.5 L36,21 L36.5,24.5" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'vertical_pull':
        return `<line x1="10" y1="12" x2="38" y2="12" stroke="#8d95a3" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="24" cy="22" r="2.8" fill="#eef1f5"/>` +
          `<path d="M14,12 L18,22 L24,25 L30,22 L34,12" fill="none" stroke="#d4ff3a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M20,25 L24,36 L28,25 Z" fill="#d4ff3a" opacity="0.85"/>` +
          `<path d="M36,18 L36,28 M33.5,25.5 L36,28 L38.5,25.5" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'squat':
        return `<circle cx="23" cy="14" r="2.8" fill="#eef1f5"/>` +
          `<line x1="12" y1="18" x2="34" y2="18" stroke="#ffb627" stroke-width="2.2" stroke-linecap="round"/>` +
          `<path d="M23,18 L18,27 L27,29 L24,38" fill="none" stroke="#d4ff3a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<line x1="21" y1="38" x2="28" y2="38" stroke="#eef1f5" stroke-width="2.2" stroke-linecap="round"/>` +
          `<path d="M35,34 L35,22 M32.5,24.5 L35,22 L37.5,24.5" fill="none" stroke="#d4ff3a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'hinge':
        return `<circle cx="30" cy="16" r="2.8" fill="#eef1f5"/>` +
          `<path d="M28,18.5 L16,25 L20,37" fill="none" stroke="#d4ff3a" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<line x1="25" y1="20" x2="25" y2="33" stroke="#eef1f5" stroke-width="2.2" stroke-linecap="round"/>` +
          `<circle cx="25" cy="34.5" r="3.4" fill="#ffb627"/>` +
          `<circle cx="16" cy="25" r="2.2" fill="#d4ff3a"/>`;

      case 'lunge':
        return `<circle cx="23" cy="14" r="2.8" fill="#eef1f5"/>` +
          `<line x1="23" y1="17.5" x2="23" y2="26.5" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M23,26.5 L31,26.5 L31,37" fill="none" stroke="#d4ff3a" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M23,26.5 L15,34 L10,34" fill="none" stroke="#ffb627" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'shoulder_isolation':
        return `<circle cx="24" cy="17" r="2.8" fill="#eef1f5"/>` +
          `<line x1="24" y1="21" x2="24" y2="36" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M24,22 L11,20 M24,22 L37,20" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<circle cx="19.5" cy="22" r="2.4" fill="#d4ff3a"/><circle cx="28.5" cy="22" r="2.4" fill="#d4ff3a"/>` +
          `<path d="M12,29 A13,13 0 0 1 11,22 M36,29 A13,13 0 0 0 37,22" fill="none" stroke="#ffb627" stroke-width="1.6" stroke-dasharray="2 2" stroke-linecap="round"/>`;

      case 'elbow_flexion':
        return `<path d="M15,15 L15,30 L29,20" fill="none" stroke="#eef1f5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<ellipse cx="20" cy="22" rx="4.2" ry="2.8" transform="rotate(-22 20 22)" fill="#d4ff3a"/>` +
          `<circle cx="30.5" cy="19" r="3.2" fill="#d4ff3a"/>` +
          `<path d="M31,32 A12,12 0 0 0 33,21" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round"/>`;

      case 'elbow_extension':
        return `<line x1="19" y1="12" x2="19" y2="24" stroke="#eef1f5" stroke-width="3" stroke-linecap="round"/>` +
          `<line x1="19" y1="24" x2="28" y2="35" stroke="#d4ff3a" stroke-width="3" stroke-linecap="round"/>` +
          `<circle cx="19" cy="24" r="2.3" fill="#ffb627"/>` +
          `<path d="M31,22 L34,33 M30.8,31.2 L34,33 L35.4,29.8" fill="none" stroke="#d4ff3a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'knee_isolation':
        return `<path d="M12,24 L25,24 L34,16" fill="none" stroke="#d4ff3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<line x1="12" y1="24" x2="12" y2="35" stroke="#5d6573" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="25" cy="24" r="2.6" fill="#ffb627"/>` +
          `<path d="M29,33 A11,11 0 0 0 35,20" fill="none" stroke="#eef1f5" stroke-width="1.8" stroke-dasharray="2.5 2.5" stroke-linecap="round"/>`;

      case 'hip_isolation':
        return `<circle cx="20" cy="14" r="2.6" fill="#eef1f5"/>` +
          `<line x1="20" y1="17.5" x2="20" y2="37" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<line x1="20" y1="25" x2="35" y2="31" stroke="#d4ff3a" stroke-width="2.8" stroke-linecap="round"/>` +
          `<circle cx="20" cy="25" r="3" fill="#ffb627"/>`;

      case 'calf':
        return `<path d="M20,13 C25,18 25,25 21,31 L29,35 L15,36 L18,30 C16,24 16,18 20,13 Z" fill="#1e2430" stroke="#eef1f5" stroke-width="1.8" stroke-linejoin="round"/>` +
          `<ellipse cx="22" cy="21" rx="3.4" ry="5.5" fill="#d4ff3a"/>` +
          `<line x1="12" y1="38" x2="34" y2="38" stroke="#5d6573" stroke-width="2" stroke-linecap="round"/>` +
          `<path d="M33,33 L33,22 M30.5,24.5 L33,22 L35.5,24.5" fill="none" stroke="#ffb627" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

      case 'core_anti_extension':
        return `<line x1="8" y1="35" x2="40" y2="35" stroke="#5d6573" stroke-width="2" stroke-linecap="round"/>` +
          `<circle cx="34" cy="23" r="2.7" fill="#eef1f5"/>` +
          `<line x1="11" y1="29" x2="31" y2="25" stroke="#d4ff3a" stroke-width="3" stroke-linecap="round"/>` +
          `<line x1="30" y1="25.5" x2="30" y2="34.5" stroke="#eef1f5" stroke-width="2.4" stroke-linecap="round"/>` +
          `<rect x="19" y="24" width="7" height="3.6" rx="1.5" transform="rotate(-11 22.5 25.8)" fill="#ffb627"/>`;

      case 'core_anti_rotation':
        return `<circle cx="24" cy="15" r="2.7" fill="#eef1f5"/>` +
          `<line x1="24" y1="18.5" x2="24" y2="36" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<ellipse cx="24" cy="25" rx="11" ry="4.2" fill="none" stroke="#d4ff3a" stroke-width="2.2"/>` +
          `<circle cx="35" cy="25" r="2.3" fill="#ffb627"/>`;

      case 'carry':
        return `<circle cx="24" cy="14" r="2.7" fill="#eef1f5"/>` +
          `<line x1="24" y1="17.5" x2="24" y2="29" stroke="#eef1f5" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M24,29 L20,38 M24,29 L28,38" stroke="#eef1f5" stroke-width="2.3" stroke-linecap="round"/>` +
          `<line x1="16" y1="19" x2="32" y2="19" stroke="#d4ff3a" stroke-width="2.4" stroke-linecap="round"/>` +
          `<rect x="12.5" y="24" width="5" height="6.5" rx="1.6" fill="#d4ff3a"/>` +
          `<rect x="30.5" y="24" width="5" height="6.5" rx="1.6" fill="#ffb627"/>`;

      case 'mobility':
        return `<path d="M14,32 C14,20 34,28 34,16" fill="none" stroke="#d4ff3a" stroke-width="2.6" stroke-linecap="round"/>` +
          `<circle cx="14" cy="32" r="2.8" fill="#ffb627"/>` +
          `<circle cx="24" cy="24" r="2.8" fill="#eef1f5"/>` +
          `<circle cx="34" cy="16" r="2.8" fill="#d4ff3a"/>` +
          `<path d="M18,16 A10,10 0 0 1 28,13" fill="none" stroke="#8d95a3" stroke-width="1.6" stroke-linecap="round"/>`;

      case 'cardio':
      default:
        return `<path d="M8,26 L15,26 L18.5,17 L23,33 L27,22 L30,26 L39,26" fill="none" stroke="#d4ff3a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<circle cx="37" cy="15" r="2.3" fill="#ffb627"/>`;
    }
  }

  // Returns a sharp 48x48 dark-carbon + neon-lime SVG string (or SVG data URI when opts.format === 'dataURI').
  function exerciseThumbSVG(ex, opts) {
    const o = opts || {};
    const spec = inferThumbSpec(ex);
    const label = (ex && (ex.name || ex.nameEn)) || 'Exercise';
    const cls = o.className ? ` class="${esc(o.className)}"` : '';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg"${cls} width="48" height="48" viewBox="0 0 48 48" role="img" aria-label="${esc(label)}">` +
      `<rect width="48" height="48" rx="12" fill="#13161b"/>` +
      `<rect x="0.5" y="0.5" width="47" height="47" rx="11.5" fill="none" stroke="#272c35"/>` +
      `<circle cx="12" cy="12" r="14" fill="#d4ff3a" opacity="0.06"/>` +
      glyphForPattern(spec.pattern) +
      `<text x="42" y="42.5" text-anchor="end" fill="#8d95a3" font-size="7.2" font-weight="800" letter-spacing="0.3" font-family="system-ui,-apple-system,Segoe UI,sans-serif">${esc(spec.eqCode)}</text>` +
      `</svg>`;

    if (o.dataURI || o.format === 'dataURI') {
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }
    return svg;
  }

  function exerciseThumbDataURI(ex) {
    return exerciseThumbSVG(ex, { format: 'dataURI' });
  }

  const api = {
    VERSION: '1.0.0',
    MUSCLES,
    LABELS_EN,
    COLORS,
    DEFAULT_TARGETS,
    heatTier,
    renderSVG,
    exerciseThumbSVG,
    exerciseThumbDataURI,
    inferThumbSpec,
    normMuscle,
    normMuscleList,
  };

  root.BodyMap = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
