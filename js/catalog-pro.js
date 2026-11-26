// Clean-room Pro Exercise Catalog & 1-Tap Substitute Engine.
// Biomechanical taxonomy modeled on public-domain strength science & Unlicense exercise classifications.
// Zero external assets or proprietary code. Shared by browser/PWA and Node tests.
(function (root) {
  'use strict';

  const EQUIPMENT = {
    barbell: { id: 'barbell', label: 'Tạ đòn', labelEn: 'Barbell' },
    dumbbell: { id: 'dumbbell', label: 'Tạ đơn', labelEn: 'Dumbbell' },
    machine: { id: 'machine', label: 'Máy tập', labelEn: 'Machine' },
    cable: { id: 'cable', label: 'Dây cáp', labelEn: 'Cable' },
    bodyweight: { id: 'bodyweight', label: 'Bodyweight / Xà', labelEn: 'Bodyweight' },
    band: { id: 'band', label: 'Dây kháng lực', labelEn: 'Resistance Band' },
    kettlebell: { id: 'kettlebell', label: 'Tạ ấm', labelEn: 'Kettlebell' },
    cardio: { id: 'cardio', label: 'Cardio', labelEn: 'Cardio' },
    mobility: { id: 'mobility', label: 'Mobility / Giãn cơ', labelEn: 'Mobility' },
  };

  const LOAD_MODES = {
    per_side_db: { id: 'per_side_db', label: 'kg/quả (từng bên)', labelEn: 'Per Dumbbell / Side' },
    barbell_total: { id: 'barbell_total', label: 'Tổng tạ đòn (kg)', labelEn: 'Total Barbell Load' },
    bodyweight_plus: { id: 'bodyweight_plus', label: 'Cơ thể (+kg thêm)', labelEn: 'Bodyweight + Added Load' },
    stack: { id: 'stack', label: 'Tạ máy / Tháp cáp', labelEn: 'Machine / Cable Stack' },
    assisted_counterweight: { id: 'assisted_counterweight', label: 'Máy đối trọng trợ lực (-kg)', labelEn: 'Assisted Counterweight (-kg)' },
    assisted_band: { id: 'assisted_band', label: 'Dây band trợ lực', labelEn: 'Band-Assisted' },
  };

  const MOVEMENT_PATTERNS = {
    horizontal_push: 'Đẩy ngang (Ngực)',
    incline_push: 'Đẩy xiên trên (Ngực trên)',
    vertical_push: 'Đẩy dọc qua đầu (Vai)',
    horizontal_pull: 'Kéo ngang (Lưng giữa / Xô)',
    vertical_pull: 'Kéo dọc (Xô)',
    squat: 'Squat (Đùi trước / Mông)',
    hinge: 'Gập hông Hip Hinge (Đùi sau / Mông)',
    lunge: 'Chân đơn Lunge / Split Squat',
    shoulder_isolation: 'Cô lập vai (Giữa / Sau / Trước)',
    elbow_flexion: 'Gập khuỷu (Tay trước)',
    elbow_extension: 'Duỗi khuỷu (Tay sau)',
    knee_isolation: 'Cô lập khớp gối (Đá đùi / Gập đùi)',
    hip_isolation: 'Cô lập hông / Mông',
    calf: 'Bắp chân / Cổ chân',
    core_anti_extension: 'Core chống ưỡn / Gập thân',
    core_anti_rotation: 'Core chống xoay / Nghiêng',
    carry: 'Xách tạ di chuyển (Loaded Carry)',
    mobility: 'Mobility / Giải mỏi văn phòng',
    cardio: 'Cardio / Sức bền tim mạch',
  };

  const EQUIPMENT_PRESETS = {
    home: ['dumbbell', 'bodyweight', 'band', 'kettlebell', 'mobility', 'cardio'],
    gym: ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'bodyweight', 'cardio', 'mobility'],
    park: ['bodyweight', 'band', 'cardio', 'mobility'],
    minimal: ['bodyweight', 'mobility', 'cardio'],
  };

  const RELATED_PATTERNS = {
    horizontal_push: ['incline_push', 'elbow_extension'],
    incline_push: ['horizontal_push', 'vertical_push'],
    vertical_push: ['incline_push', 'shoulder_isolation'],
    horizontal_pull: ['vertical_pull', 'shoulder_isolation'],
    vertical_pull: ['horizontal_pull'],
    squat: ['lunge', 'knee_isolation'],
    lunge: ['squat', 'hinge'],
    hinge: ['hip_isolation', 'knee_isolation', 'lunge'],
    knee_isolation: ['squat', 'hinge'],
    hip_isolation: ['hinge', 'lunge'],
    core_anti_extension: ['core_anti_rotation'],
    core_anti_rotation: ['core_anti_extension', 'carry'],
    carry: ['core_anti_rotation'],
  };

  // Enrichment metadata for Cường's 31 existing exercises (25 in seed.js + 6 in program.js).
  // IDs and user-editable fields remain 100% untouched.
  const SEED_META = {
    'strength-a-0': {
      nameEn: 'Dumbbell Floor / Bench Press', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'horizontal_push', secondaryMuscles: ['Tay sau', 'Vai'],
      substitutes: ['bb-bench-press', 'mach-chest-press', 'db-neutral-bench', 'cab-chest-press', 'strength-c-0', 'band-chest-press'],
    },
    'strength-a-1': {
      nameEn: 'Single-Arm Dumbbell Row', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'horizontal_pull', secondaryMuscles: ['Tay trước'],
      substitutes: ['x-csrow', 'mach-chest-supported-row', 'cab-seated-row', 'bb-bent-over-row', 'kb-gorilla-row', 'band-single-row'],
    },
    'strength-a-2': {
      nameEn: 'Dumbbell Goblet Squat', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'squat', secondaryMuscles: ['Mông', 'Core'],
      substitutes: ['kb-goblet-squat', 'bb-front-squat', 'bb-back-squat', 'mach-leg-press', 'mach-hack-squat', 'band-squat'],
    },
    'strength-a-3': {
      nameEn: 'Dumbbell Lateral Raise', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'shoulder_isolation', secondaryMuscles: [],
      substitutes: ['cab-lateral-raise', 'mach-lateral-raise', 'db-leaning-lateral-raise', 'band-lateral-raise', 'db-lu-raise'],
    },
    'strength-a-4': {
      nameEn: 'Dead Bug', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'core_anti_extension', secondaryMuscles: [],
      substitutes: ['bw-hollow-hold', 'bw-plank', 'mob-mcgill-bird-dog', 'bw-ab-wheel', 'cab-crunch'],
    },
    'strength-b-0': {
      nameEn: 'Dumbbell Romanian Deadlift', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'hinge', secondaryMuscles: ['Mông', 'Lưng'],
      substitutes: ['bb-rdl', 'kb-rdl', 'db-single-leg-rdl', 'mach-back-extension', 'cab-pull-through', 'band-good-morning'],
    },
    'strength-b-1': {
      nameEn: 'Incline Dumbbell Bench Press', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'incline_push', secondaryMuscles: ['Vai', 'Tay sau'],
      substitutes: ['bb-incline-bench', 'mach-incline-press', 'mach-smith-incline', 'cab-low-to-high-fly', 'bw-decline-pushup'],
    },
    'strength-b-2': {
      nameEn: 'Dumbbell Reverse Lunge', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'lunge', secondaryMuscles: ['Mông'],
      substitutes: ['strength-c-1', 'db-walking-lunge', 'kb-front-rack-lunge', 'db-step-up', 'mach-single-leg-press'],
    },
    'strength-b-3': {
      nameEn: 'Bent-Over Dumbbell Rear Delt Fly', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'shoulder_isolation', secondaryMuscles: ['Lưng'],
      substitutes: ['mach-rear-delt-fly', 'cab-face-pull', 'cab-rear-delt-crossover', 'db-chest-supported-rear-fly', 'outdoor-1', 'band-pull-apart'],
    },
    'strength-b-4': {
      nameEn: 'Standing Dumbbell Biceps Curl', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'elbow_flexion', secondaryMuscles: [],
      substitutes: ['bb-ez-curl', 'bb-biceps-curl', 'db-incline-curl', 'cab-bayesian-curl', 'mach-preacher-curl', 'band-biceps-curl'],
    },
    'strength-c-0': {
      nameEn: 'Push-Up', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'horizontal_push', secondaryMuscles: ['Tay sau', 'Core'],
      substitutes: ['band-pushup', 'bw-ring-pushup', 'bw-incline-pushup', 'strength-a-0', 'mach-chest-press', 'band-chest-press'],
    },
    'strength-c-1': {
      nameEn: 'Bulgarian Split Squat', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'lunge', secondaryMuscles: ['Mông'],
      substitutes: ['mach-smith-split-squat', 'strength-b-2', 'db-step-up', 'mach-single-leg-press', 'bw-pistol-squat'],
    },
    'strength-c-2': {
      nameEn: 'Dumbbell Overhead Shoulder Press', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'vertical_push', secondaryMuscles: ['Tay sau'],
      substitutes: ['bb-overhead-press', 'mach-shoulder-press', 'db-arnold-press', 'kb-single-press', 'bw-pike-pushup', 'band-overhead-press'],
    },
    'strength-c-3': {
      nameEn: 'Standing Dumbbell Calf Raise', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'calf', secondaryMuscles: [],
      substitutes: ['mach-standing-calf', 'mach-seated-calf', 'db-single-calf-raise', 'bw-tibialis-raise'],
    },
    'strength-c-4': {
      nameEn: 'Full-Body Express Circuit', equipment: 'cardio', loadMode: 'bodyweight_plus',
      movementPattern: 'cardio', secondaryMuscles: [],
      substitutes: ['crd-burpee-emom', 'crd-rowing-erg', 'crd-air-bike-hiit', 'kb-two-hand-swing'],
    },
    'outdoor-0': {
      nameEn: 'Resistance Band Lat Pulldown', equipment: 'band', loadMode: 'bodyweight_plus',
      movementPattern: 'vertical_pull', secondaryMuscles: ['Tay trước'],
      substitutes: ['mach-lat-pulldown', 'cab-lat-pulldown', 'x-pullup', 'mach-assisted-pullup', 'bw-chinup'],
    },
    'outdoor-1': {
      nameEn: 'Resistance Band Face Pull', equipment: 'band', loadMode: 'bodyweight_plus',
      movementPattern: 'shoulder_isolation', secondaryMuscles: ['Lưng'],
      substitutes: ['cab-face-pull', 'band-pull-apart', 'mach-rear-delt-fly', 'strength-b-3'],
    },
    'outdoor-2': {
      nameEn: 'Band Straight-Arm Lat Pulldown', equipment: 'band', loadMode: 'bodyweight_plus',
      movementPattern: 'vertical_pull', secondaryMuscles: [],
      substitutes: ['cab-straight-arm-pulldown', 'db-pullover', 'outdoor-0', 'mach-lat-pulldown'],
    },
    'outdoor-3': {
      nameEn: 'Resistance Band Pallof Press', equipment: 'band', loadMode: 'bodyweight_plus',
      movementPattern: 'core_anti_rotation', secondaryMuscles: [],
      substitutes: ['cab-pallof-press', 'band-woodchopper', 'cab-woodchopper', 'bw-side-plank', 'kb-suitcase-carry'],
    },
    'outdoor-4': {
      nameEn: 'Inverted Row (Australian Pull-Up)', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'horizontal_pull', secondaryMuscles: ['Tay trước'],
      substitutes: ['cab-seated-row', 'x-csrow', 'mach-chest-supported-row', 'strength-a-1', 'band-seated-row'],
    },
    'outdoor-5': {
      nameEn: 'Hanging Knee Raise', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'core_anti_extension', secondaryMuscles: [],
      substitutes: ['bw-hanging-leg-raise', 'cab-crunch', 'bw-ab-wheel', 'strength-a-4', 'bw-hollow-hold'],
    },
    'cardio-0': {
      nameEn: 'Run-Walk Intervals', equipment: 'cardio', loadMode: 'bodyweight_plus',
      movementPattern: 'cardio', secondaryMuscles: [],
      substitutes: ['crd-zone2-run', 'crd-incline-walk', 'crd-brisk-walk', 'crd-stationary-bike', 'crd-elliptical'],
    },
    'cardio-1': {
      nameEn: 'Jump Rope Intervals', equipment: 'cardio', loadMode: 'bodyweight_plus',
      movementPattern: 'cardio', secondaryMuscles: [],
      substitutes: ['crd-shadow-boxing', 'crd-air-bike-hiit', 'crd-stair-climber', 'crd-battle-ropes'],
    },
    'cardio-2': {
      nameEn: 'Full-Body Recovery Mobility Flow', equipment: 'mobility', loadMode: 'bodyweight_plus',
      movementPattern: 'mobility', secondaryMuscles: [],
      substitutes: ['mob-worlds-greatest', 'mob-cat-cow', 'mob-90-90-hip', 'mob-thoracic-open-book', 'mob-couch-stretch'],
    },
    'cardio-3': {
      nameEn: 'Morning Sleep Readiness Rule', equipment: 'mobility', loadMode: 'bodyweight_plus',
      movementPattern: 'mobility', secondaryMuscles: [],
      substitutes: ['cardio-2', 'crd-brisk-walk'],
    },
    'x-csrow': {
      nameEn: 'Chest-Supported Dumbbell Row', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'horizontal_pull', secondaryMuscles: ['Vai', 'Tay trước'],
      substitutes: ['mach-chest-supported-row', 'db-helms-row', 'bb-seal-row', 'cab-seated-row', 'strength-a-1', 'band-seated-row'],
    },
    'x-ohtri': {
      nameEn: 'Overhead Dumbbell Triceps Extension', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'elbow_extension', secondaryMuscles: [],
      substitutes: ['cab-overhead-rope-ext', 'db-single-overhead-tri', 'bb-skullcrusher', 'db-skullcrusher', 'band-overhead-tri'],
    },
    'x-pushdown': {
      nameEn: 'Resistance Band Triceps Pushdown', equipment: 'band', loadMode: 'bodyweight_plus',
      movementPattern: 'elbow_extension', secondaryMuscles: [],
      substitutes: ['cab-rope-pushdown', 'cab-single-pushdown', 'mach-triceps-dip', 'bw-diamond-pushup', 'db-triceps-kickback'],
    },
    'x-hammer': {
      nameEn: 'Dumbbell Hammer Curl', equipment: 'dumbbell', loadMode: 'per_side_db',
      movementPattern: 'elbow_flexion', secondaryMuscles: [],
      substitutes: ['cab-rope-hammer-curl', 'db-cross-body-hammer', 'db-zottman-curl', 'strength-b-4', 'band-biceps-curl'],
    },
    'x-pullup': {
      nameEn: 'Pull-Up / Chin-Up', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'vertical_pull', secondaryMuscles: ['Tay trước'],
      substitutes: ['mach-assisted-pullup', 'mach-lat-pulldown', 'cab-lat-pulldown', 'bw-neutral-pullup', 'outdoor-0'],
    },
    'x-dip': {
      nameEn: 'Parallel Bar Dips', equipment: 'bodyweight', loadMode: 'bodyweight_plus',
      movementPattern: 'horizontal_push', secondaryMuscles: ['Tay sau', 'Vai'],
      substitutes: ['mach-assisted-dip', 'mach-triceps-dip', 'bb-decline-bench', 'strength-a-0', 'strength-c-0'],
    },
  };

  function makeGuide(setup, how, cues, faults, safety) {
    const g = {
      'Setup': setup,
      'Cách thực hiện': how,
      'Cues chính': cues,
      'Lỗi thường gặp': faults,
      'An toàn': safety,
    };
    Object.defineProperty(g, 'An toàn / khi nào dừng', { value: safety, enumerable: false, configurable: true });
    return g;
  }

  function ex(id, name, nameEn, type, muscles, equipment, loadMode, movementPattern, focus, dosage, substitutes, setup, how, cues, faults, safety) {
    return {
      id,
      name,
      nameEn,
      type,
      muscles,
      secondaryMuscles: muscles.slice(1),
      equipment,
      loadMode,
      movementPattern,
      focus,
      dosage,
      substitutes,
      guide: makeGuide(setup, how, cues, faults, safety),
      image: null,
    };
  }

  // 208 curated clean-room exercises across all 9 equipment profiles and all 10 muscle groups.
  const EXERCISES = [
    // ==================== 1. BARBELL (30) ====================
    ex('bb-bench-press', 'Đẩy ngực ngang tạ đòn', 'Barbell Bench Press', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'barbell', 'barbell_total', 'horizontal_push',
      'Bài đẩy ngực ngang nền tảng phát triển sức mạnh thân trên.', '3–4 hiệp × 5–10 reps • nghỉ 120–180 giây • RIR 1–3.',
      ['strength-a-0', 'mach-chest-press', 'cab-chest-press', 'db-neutral-bench', 'strength-c-0'],
      ['Nằm trên ghế phẳng, mắt dưới thanh đòn, chân đạp chắc xuống sàn.', 'Kéo hai bả vai sát lại và ghim xuống mặt ghế, nắm đòn rộng hơn vai.'],
      ['Nhấc đòn ra khỏi giá, hít sâu và hạ có kiểm soát về phần dưới ngực.', 'Đẩy đòn lên hơi xiên về phía vai cho đến khi tay duỗi vững.'],
      ['Ghim bả vai xuống ghế', 'Cẳng tay thẳng đứng ở đáy', 'Đạp chân giữ thân cứng'],
      ['Khuỷu xoè ngang 90 độ gây tải khớp vai.', 'Bật đòn nảy khỏi lồng ngực hoặc nhấc mông khỏi ghế.'],
      ['Cài thanh bảo hiểm (safety bars) hoặc nhờ người đỡ khi đẩy nặng dưới 6 reps.']),

    ex('bb-incline-bench', 'Đẩy ngực trên tạ đòn', 'Incline Barbell Bench Press', 'weight', ['Ngực', 'Vai', 'Tay sau'], 'barbell', 'barbell_total', 'incline_push',
      'Tập trung bó ngực trên (clavicular pec) và vai trước với tải tạ đòn ổn định.', '3–4 hiệp × 6–10 reps • nghỉ 120–150 giây • RIR 1–3.',
      ['strength-b-1', 'mach-incline-press', 'mach-smith-incline', 'cab-low-to-high-fly', 'bw-decline-pushup'],
      ['Chỉnh ghế dốc 25–35 độ, ghim bả vai chắc vào lưng ghế.', 'Nắm thanh đòn rộng hơn vai một chút, cổ tay thẳng hàng cẳng tay.'],
      ['Hạ đòn chậm về sát xương đòn / ngực trên.', 'Đẩy thẳng lên trần mà không để vai nhô khỏi ghế.'],
      ['Ghế dốc vừa 30 độ', 'Khuỷu khép 45–60 độ', 'Hạ chạm nhẹ ngực trên'],
      ['Đặt ghế quá dốc 45–60 độ khiến vai trước gánh hết lực.', 'Ngửa cổ tay làm đau khớp cổ tay.'],
      ['Dừng hiệp trước khi mất kiểm soát nếu không có thanh đỡ an toàn.']),

    ex('bb-decline-bench', 'Đẩy ngực dưới tạ đòn', 'Decline Barbell Bench Press', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'barbell', 'barbell_total', 'horizontal_push',
      'Nhấn mạnh bó ngực dưới, giảm áp lực lên khớp vai trước so với ghế phẳng.', '3 hiệp × 6–10 reps • nghỉ 120 giây • RIR 2.',
      ['x-dip', 'mach-chest-press', 'cab-high-to-low-fly', 'bb-bench-press', 'strength-a-0'],
      ['Móc chân chắc vào đệm ghế dốc xuống 15–20 độ, thu bả vai.', 'Nắm thanh đòn chắc tay, nhấc đòn ra ngang tầm ngực dưới.'],
      ['Hạ thanh đòn có kiểm soát về phía xương ức dưới.', 'Đẩy thẳng lên và giữ vai ép sát ghế.'],
      ['Khóa cổ chân chắc chắn', 'Hạ về ngực dưới', 'Không nảy đòn'],
      ['Hạ đòn về phía cổ rất nguy hiểm.', 'Thả lỏng bả vai ở đỉnh chuyển động.'],
      ['Luôn có người hỗ trợ nhấc/đặt đòn vì góc ghế dốc xuống khó tự rack.']),

    ex('bb-close-grip-bench', 'Đẩy ngực hẹp tay tạ đòn', 'Close-Grip Barbell Bench Press', 'weight', ['Tay sau', 'Ngực', 'Vai'], 'barbell', 'barbell_total', 'elbow_extension',
      'Bài đa khớp tải nặng hàng đầu cho tay sau và phần ngực trong.', '3 hiệp × 6–10 reps • nghỉ 90–120 giây • RIR 1–3.',
      ['x-dip', 'mach-triceps-dip', 'bb-skullcrusher', 'bw-diamond-pushup', 'db-neutral-bench'],
      ['Nằm ghế phẳng, hai tay nắm thanh đòn rộng ngang vai (không nắm quá sát).', 'Ghim bả vai và đặt bàn chân chắc trên sàn.'],
      ['Hạ thanh đòn về phần thấp của ngực với khuỷu đi sát sườn.', 'Đẩy mạnh lên đến khi khuỷu duỗi hết để siết tay sau.'],
      ['Tay rộng ngang vai', 'Khuỷu ôm gần sườn', 'Khóa khuỷu có kiểm soát'],
      ['Nắm hai tay sát nhau quá mức gây vặn cổ tay.', 'Khuỷu bè ngang biến bài thành bench thường.'],
      ['Giữ cổ tay trung lập; dừng nếu nhói cổ tay hoặc mặt trước vai.']),

    ex('bb-landmine-press', 'Đẩy ngực vai Landmine một tay', 'Single-Arm Landmine Press', 'unilateral', ['Ngực', 'Vai', 'Tay sau'], 'barbell', 'barbell_total', 'incline_push',
      'Đường đẩy chéo thân thiện khớp vai, kết hợp ngực trên, răng cưa trước và core.', '3 hiệp × 8–12 mỗi bên • nghỉ 75 giây • RIR 1–3.',
      ['strength-b-1', 'strength-c-2', 'kb-single-press', 'cab-low-to-high-fly', 'mach-incline-press'],
      ['Cố định một đầu đòn vào góc tường/đế Landmine, đứng chân trước chân sau.', 'Tay cầm đầu đòn ngang vai, gồng bụng chống xoay.'],
      ['Đẩy đầu đòn vươn chéo lên trước mặt và cho bả vai trượt tự nhiên.', 'Hạ chậm về ngang vai mà không xoay thân người.'],
      ['Đẩy vươn chéo lên cao', 'Xương sườn ghim xuống', 'Hông vuông góc phía trước'],
      ['Ưỡn thắt lưng để ăn gian góc đẩy.', 'Đứng quá xa hoặc quá sát đầu đòn làm lệch quỹ đạo.'],
      ['Phù hợp thay thế đẩy qua đầu thẳng đứng khi vai đang nhạy cảm.']),

    ex('bb-bent-over-row', 'Chèo lưng gập người tạ đòn', 'Barbell Bent-Over Row', 'weight', ['Lưng', 'Tay trước', 'Vai'], 'barbell', 'barbell_total', 'horizontal_pull',
      'Xây dựng độ dày toàn bộ lưng giữa, xô và sức bền lưng dưới.', '3–4 hiệp × 6–10 reps • nghỉ 120 giây • RIR 1–3.',
      ['x-csrow', 'strength-a-1', 'cab-seated-row', 'mach-chest-supported-row', 'bb-pendlay-row'],
      ['Đứng rộng bằng hông, gập hông đẩy mông ra sau cho thân nghiêng ~45 độ.', 'Nắm đòn rộng hơn vai chút, lưng thẳng tự nhiên, tạ treo dưới vai.'],
      ['Kéo thanh đòn về phía rốn / bụng dưới, khuỷu khép ~45 độ.', 'Siết bả vai 1 nhịp rồi hạ có kiểm soát về vị trí treo.'],
      ['Đẩy hông ra sau giữ lưng phẳng', 'Kéo đòn về rốn', 'Không giật thân người'],
      ['Đứng dựng người quá cao biến bài thành nhún vai.', 'Cong lưng dưới khi mệt.'],
      ['Nếu lưng dưới mỏi sớm, đổi sang bài chèo tựa ngực (Chest-supported Row).']),

    ex('bb-pendlay-row', 'Chèo lưng Pendlay tạ đòn', 'Pendlay Row', 'weight', ['Lưng', 'Tay trước', 'Core'], 'barbell', 'barbell_total', 'horizontal_pull',
      'Kéo bùng nổ từ sàn mỗi rep, giảm áp lực giữ tĩnh liên tục lên lưng dưới.', '3–4 hiệp × 5–8 reps • nghỉ 120 giây • RIR 2.',
      ['bb-bent-over-row', 'bb-seal-row', 'x-csrow', 'mach-chest-supported-row', 'kb-gorilla-row'],
      ['Thanh đòn nằm yên trên sàn, gập hông đến khi lưng gần song song mặt đất.', 'Hít sâu gồng core, nắm đòn rộng hơn vai.'],
      ['Kéo mạnh thanh đòn chạm bụng trên / ức dưới mà thân không nhổm lên.', 'Hạ đòn đặt hẳn xuống sàn, reset brace rồi kéo rep tiếp theo.'],
      ['Thân song song sàn', 'Phát lực gọn từ sàn', 'Reset mỗi rep'],
      ['Giật hông nâng ngực lên đón đòn.', 'Dùng bánh tạ nhỏ làm ROM quá sâu gây gù lưng.'],
      ['Nếu dùng tạ nhỏ đường kính dưới 45cm, kê tạ lên bục/plate để giữ lưng phẳng.']),

    ex('bb-underhand-row', 'Chèo lưng ngửa tay Yates tạ đòn', 'Underhand Yates Barbell Row', 'weight', ['Lưng', 'Tay trước'], 'barbell', 'barbell_total', 'horizontal_pull',
      'Góc cầm ngửa giúp khuỷu đi sát sườn, ăn sâu vào xô dưới và tay trước.', '3 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 2.',
      ['bb-bent-over-row', 'cab-seated-row', 'mach-neutral-pulldown', 'strength-a-1', 'band-seated-row'],
      ['Nắm ngửa tay rộng ngang vai, gập hông thân nghiêng khoảng 60 độ.', 'Gồng bụng, giữ gối hơi chùng ổn định.'],
      ['Kéo đòn trượt dọc đùi về phía bụng dưới.', 'Siết cơ xô 1 nhịp rồi thả chậm hết tầm tay.'],
      ['Khuỷu đi sát sườn', 'Đòn trượt gần đùi', 'Siết xô dưới ở đỉnh'],
      ['Nắm quá rộng khi ngửa tay gây căng gân nhị đầu.', 'Nhún cầu vai lên tai.'],
      ['Không giật cục với mức tạ quá nặng để bảo vệ gân bắp tay trước.']),

    ex('bb-tbar-row', 'Chèo lưng T-Bar', 'Landmine T-Bar Row', 'weight', ['Lưng', 'Tay trước', 'Vai'], 'barbell', 'barbell_total', 'horizontal_pull',
      'Tay cầm trung lập kéo nặng cực tốt cho độ dày lưng giữa và xô.', '3–4 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–3.',
      ['mach-chest-supported-row', 'cab-seated-row', 'bb-bent-over-row', 'x-csrow', 'strength-a-1'],
      ['Cố định một đầu đòn, móc tay cầm chữ V dưới cổ đầu đòn còn lại.', 'Đứng dạng chân, gập hông 45 độ, ngực mở lưng thẳng.'],
      ['Kéo tay cầm về phía bụng trên, ép hai bả vai vào nhau.', 'Hạ chậm cho bả vai mở rộng hết biên độ mà lưng dưới không cong.'],
      ['Ngực mở, lưng phẳng', 'Cho bả vai giãn ở đáy', 'Ép chặt bả vai ở đỉnh'],
      ['Dùng bánh tạ 20kg đường kính lớn chạm ngực sớm làm mất biên độ.', 'Nhổm thẳng lưng ăn gian.'],
      ['Ưu tiên lắp bánh tạ 10kg hoặc 15kg để tăng biên độ kéo chạm thân.']),

    ex('bb-seal-row', 'Chèo lưng nằm sấp ghế cao tạ đòn', 'Barbell Seal Row', 'weight', ['Lưng', 'Vai', 'Tay trước'], 'barbell', 'barbell_total', 'horizontal_pull',
      'Cô lập hoàn toàn lực kéo lưng trên và xô với tải lưng dưới bằng không.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['x-csrow', 'db-helms-row', 'mach-chest-supported-row', 'cab-wide-row', 'outdoor-4'],
      ['Kê ghế phẳng lên cao sao cho khi nằm sấp tay duỗi thẳng không chạm đất.', 'Nắm thanh đòn rộng hơn vai dưới ghế.'],
      ['Kéo mạnh thanh đòn chạm gầm ghế ngang ngực dưới.', 'Hạ chậm có kiểm soát về vị trí duỗi thẳng tay.'],
      ['Ngực dán chặt mặt ghế', 'Kéo đòn chạm gầm ghế', 'Hạ chậm 2 giây'],
      ['Cố ngẩng đầu quá cao gây mỏi gáy.', 'Nhấc thân bật khỏi mặt ghế.'],
      ['Đảm bảo hai bục kê chân ghế thật vững và cân bằng trước khi lên tạ.']),

    ex('bb-rack-pull', 'Kéo tạ đòn từ giá đỡ (Rack Pull)', 'Barbell Rack Pull', 'weight', ['Lưng', 'Mông', 'Đùi sau'], 'barbell', 'barbell_total', 'hinge',
      'Tập trung sức mạnh chuỗi sau phần trên, cơ dựng sống lưng và cầu vai.', '3 hiệp × 5–8 reps • nghỉ 150 giây • RIR 2.',
      ['bb-conventional-deadlift', 'bb-rdl', 'bb-shrug', 'mach-back-extension', 'strength-b-0'],
      ['Đặt thanh đòn trên thanh chắn ngang dưới gối một chút.', 'Đứng sát đòn, gập hông, gồng cứng bụng và ép nách.'],
      ['Đạp sàn và đẩy hông về trước để kéo đòn đứng thẳng hoàn toàn.', 'Hạ có kiểm soát theo đường thẳng đặt lại lên thanh chắn.'],
      ['Ép chặt xô trước khi kéo', 'Đòn đi sát đùi', 'Siết mông đứng thẳng không ngả lưng'],
      ['Ưỡn quá mức thắt lưng ở đỉnh khóa khớp.', 'Đập thanh đòn mạnh xuống giá đỡ lấy đà.'],
      ['Dùng dây kéo lưng (straps) nếu lực nắm mỏi trước lưng; dừng nếu nhói thắt lưng.']),

    ex('bb-overhead-press', 'Đẩy vai đứng tạ đòn (OHP)', 'Standing Barbell Overhead Press', 'weight', ['Vai', 'Tay sau', 'Core'], 'barbell', 'barbell_total', 'vertical_push',
      'Bài đẩy dọc toàn diện nhất cho cơ vai trước, vai giữa, tay sau và độ vững thân người.', '3–4 hiệp × 5–8 reps • nghỉ 120–150 giây • RIR 1–3.',
      ['strength-c-2', 'bb-seated-military-press', 'mach-shoulder-press', 'kb-single-press', 'bw-pike-pushup'],
      ['Đặt đòn ngang xương đòn trước vai, nắm rộng hơn vai một chút.', 'Siết chặt mông, đùi và gồng bụng giữ khung sườn hạ thấp.'],
      ['Hơi thu cằm để đòn đi thẳng lên qua mặt, rồi đưa đầu nhẹ về trước khi đòn qua trán.', 'Khóa khớp vững trên đỉnh đầu rồi hạ có kiểm soát về xương đòn.'],
      ['Siết mông và bụng cứng', 'Đòn đi thẳng sát mặt', 'Đưa đầu qua cửa sổ ở đỉnh'],
      ['Ngả lưng ra sau biến thành incline press gây đau thắt lưng.', 'Khuỷu tay tụt ra sau thanh đòn.'],
      ['Tránh ưỡn lưng bù biên độ; nếu thiếu linh hoạt vai hãy tập ghế hơi tựa.']),

    ex('bb-seated-military-press', 'Đẩy vai ngồi tạ đòn', 'Seated Barbell Overhead Press', 'weight', ['Vai', 'Tay sau'], 'barbell', 'barbell_total', 'vertical_push',
      'Tựa lưng ổn định giúp dồn tải tối đa vào cơ vai và tay sau.', '3 hiệp × 6–10 reps • nghỉ 120 giây • RIR 1–3.',
      ['strength-c-2', 'mach-shoulder-press', 'bb-overhead-press', 'db-arnold-press', 'band-overhead-press'],
      ['Dựng lưng ghế ~75–85 độ, đặt chân chắc trên sàn, lưng tựa sát đệm.', 'Nhấc đòn ra ngang cằm/ngực trên, cẳng tay thẳng đứng.'],
      ['Đẩy thanh đòn thẳng lên trên đầu đến khi gần duỗi hết khuỷu.', 'Hạ chậm về ngang cằm hoặc xương đòn tùy độ mở khớp vai.'],
      ['Lưng dán chắc vào đệm', 'Cổ tay thẳng không ngửa', 'Hạ chậm kiểm soát'],
      ['Trượt mông ra trước biến ghế thành ghế dốc ngang.', 'Hạ quá nhanh đập vào xương đòn.'],
      ['Đặt chốt an toàn ngang vai nếu tập một mình trong khung rack.']),

    ex('bb-upright-row', 'Kéo tạ đòn dọc thân rộng tay', 'Wide-Grip Barbell Upright Row', 'weight', ['Vai', 'Lưng'], 'barbell', 'barbell_total', 'shoulder_isolation',
      'Biến thể nắm rộng kéo tới ngực dưới kích thích mạnh vai giữa và cầu vai mà êm khớp.', '3 hiệp × 10–15 reps • nghỉ 60–90 giây • RIR 1–3.',
      ['strength-a-3', 'cab-lateral-raise', 'mach-lateral-raise', 'cab-face-pull', 'db-lu-raise'],
      ['Đứng thẳng, nắm thanh đòn rộng gấp 1.5 lần vai (snatch-like grip).', 'Để đòn treo sát đùi, vai hạ thấp.'],
      ['Dẫn hướng bằng hai khuỷu tay kéo đòn dọc sát thân lên ngang xương ức dưới.', 'Dừng nửa nhịp ở đỉnh rồi hạ chậm 2–3 giây.'],
      ['Nắm rộng tay thoải mái', 'Khuỷu dẫn lên ngang vai, không cao hơn', 'Đòn đi sát áo'],
      ['Nắm quá hẹp và kéo lên tận cằm gây chèn ép khớp vai.', 'Quăng hông lấy đà.'],
      ['Chỉ kéo tới khi cánh tay song song sàn; đổi sang Lateral Raise nếu vai nhói.']),

    ex('bb-shrug', 'Nhún cầu vai tạ đòn', 'Barbell Shrug', 'weight', ['Lưng', 'Vai'], 'barbell', 'barbell_total', 'shoulder_isolation',
      'Tập trung phát triển bó trên cơ thang (upper traps) và sức nắm.', '3 hiệp × 10–15 reps • nghỉ 60–90 giây • RIR 1–2.',
      ['db-shrug', 'bb-rack-pull', 'db-farmers-walk', 'cab-face-pull'],
      ['Đứng thẳng hơi nghiêng thân về trước 5–10 độ, nắm đòn rộng hơn đùi.', 'Tay duỗi thẳng hoàn toàn như hai sợi dây cáp.'],
      ['Nhún hai vai thẳng lên hướng về phía tai và hơi ra sau, giữ đỉnh 1–2 giây.', 'Hạ chậm cho vai giãn hết xuống dưới.'],
      ['Tay thẳng, không gập khuỷu', 'Giữ đỉnh 1–2 giây', 'Hơi nghiêng nhẹ thân 5 độ'],
      ['Xoay tròn khớp vai không mang lại thêm lợi ích mà dễ mỏi khớp.', 'Rướn cổ ra trước kiểu cổ rùa.'],
      ['Giữ cổ trung lập nhìn thẳng; dùng straps khi tạ nặng vượt lực nắm.']),

    ex('bb-biceps-curl', 'Cuốn tạ đòn đứng', 'Standing Barbell Biceps Curl', 'weight', ['Tay trước'], 'barbell', 'barbell_total', 'elbow_flexion',
      'Bài cơ bản tải nặng đồng thời hai tay giúp tăng khối lượng tổng thể bắp tay trước.', '3 hiệp × 8–12 reps • nghỉ 75 giây • RIR 1–2.',
      ['bb-ez-curl', 'strength-b-4', 'cab-bar-curl', 'db-incline-curl', 'band-biceps-curl'],
      ['Đứng thẳng, nắm ngửa thanh đòn rộng bằng vai, khuỷu tay áp nhẹ hai bên sườn.', 'Gồng nhẹ bụng và mông để cố định thân người.'],
      ['Cuốn thanh đòn theo vòng cung lên ngang vai trước.', 'Siết chặt bắp tay rồi hạ chậm hết biên độ duỗi khuỷu.'],
      ['Khuỷu ghim sát sườn', 'Không đung đưa lưng', 'Duỗi hết tầm ở đáy'],
      ['Quăng hông ngả lưng ra sau để nhấc tạ quá nặng.', 'Chỉ hạ nửa biên độ.'],
      ['Nếu cổ tay căng đau với đòn thẳng, chuyển ngay sang thanh đòn gấp khúc EZ-Bar.']),

    ex('bb-ez-curl', 'Cuốn thanh đòn EZ', 'EZ-Bar Biceps Curl', 'weight', ['Tay trước'], 'barbell', 'barbell_total', 'elbow_flexion',
      'Góc cầm hơi nghiêng tự nhiên giảm tải cổ tay, ăn đều hai đầu cơ nhị đầu và cánh tay.', '3 hiệp × 8–12 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['bb-biceps-curl', 'strength-b-4', 'x-hammer', 'cab-bar-curl', 'mach-preacher-curl'],
      ['Đứng thẳng cầm phần cong của thanh EZ, khuỷu khép cạnh sườn.', 'Ngực mở, bả vai giữ ổn định.'],
      ['Cuốn thanh EZ lên gần vai mà không đẩy khuỷu nhô cao ra trước.', 'Hạ từ từ 2–3 giây về vị trí tay gần duỗi hết.'],
      ['Cổ tay thẳng vững', 'Lên gọn, hạ 2–3 giây', 'Thân người đứng tĩnh'],
      ['Nhún vai lên mỗi khi cuốn tới đỉnh.', 'Thả rơi tạ tự do ở pha âm.'],
      ['Tựa lưng nhẹ vào tường/cột nếu muốn triệt tiêu hoàn toàn đà đung đưa.']),

    ex('bb-ez-preacher-curl', 'Cuốn tạ thanh EZ trên ghế Preacher', 'EZ-Bar Preacher Curl', 'weight', ['Tay trước'], 'barbell', 'barbell_total', 'elbow_flexion',
      'Đệm tì bắp tay khóa chặt vai giúp cô lập cực mạnh phần dưới bắp tay trước.', '3 hiệp × 10–14 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['mach-preacher-curl', 'db-spider-curl', 'db-concentration-curl', 'strength-b-4', 'cab-bayesian-curl'],
      ['Ngồi chỉnh yên ghế sao cho nách tì khít mép trên đệm Preacher, toàn bộ cánh tay sau áp đệm.', 'Nhấc thanh EZ ở mức tạ kiểm soát tốt.'],
      ['Hạ thanh EZ chậm xuống đến khi khuỷu duỗi khoảng 90–95% vẫn giữ căng cơ.', 'Cuốn ngược lên mà không nhấc bắp tay khỏi đệm.'],
      ['Nách khít đệm tì', 'Không thả lỏng khớp ở đáy', 'Kiểm soát tuyệt đối pha hạ'],
      ['Thả rơi tạ đột ngột ở đáy khi khuỷu duỗi thẳng hết.', 'Nhổm mông khỏi yên để đè người kéo tạ.'],
      ['Khởi động kỹ và tránh tạ quá nặng rep thấp vì gân nhị đầu chịu lực lớn ở đáy.']),

    ex('bb-skullcrusher', 'Duỗi tay sau nằm ghế thanh EZ (Skullcrusher)', 'EZ-Bar Skullcrusher', 'weight', ['Tay sau'], 'barbell', 'barbell_total', 'elbow_extension',
      'Kích thích toàn diện ba đầu cơ tam đầu, đặc biệt đầu dài khi hạ đòn qua đỉnh đầu.', '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['db-skullcrusher', 'x-ohtri', 'cab-overhead-rope-ext', 'cab-rope-pushdown', 'bb-close-grip-bench'],
      ['Nằm ngửa trên ghế phẳng hoặc hơi dốc nhẹ, cầm hẹp phần cong trong của thanh EZ.', 'Đưa tay thẳng lên và hơi nghiêng về phía sau đầu ~15 độ để giữ lực căng liên tục.'],
      ['Giữ cánh tay cố định, gập khuỷu hạ thanh đòn về phía trán hoặc vượt nhẹ qua đỉnh đầu.', 'Duỗi khuỷu đẩy thanh đòn quay lại góc nghiêng ban đầu.'],
      ['Cánh tay hơi nghiêng về sau đầu', 'Khuỷu khép hướng lên trần', 'Chỉ chuyển động cẳng tay'],
      ['Bè rộng hai khuỷu tay sang ngang.', 'Biến bài thành pullover dùng xô kéo lên.'],
      ['Hạ đòn ra sau đỉnh đầu thay vì thẳng xuống trán thường êm khớp khuỷu hơn nhiều.']),

    ex('bb-back-squat', 'Gánh tạ đòn sau vai (Back Squat)', 'Barbell Back Squat', 'weight', ['Đùi trước', 'Mông', 'Core'], 'barbell', 'barbell_total', 'squat',
      'Bài sức mạnh thân dưới kinh điển phát triển đùi trước, mông và core tổng lực.', '3–4 hiệp × 5–10 reps • nghỉ 150–180 giây • RIR 1–3.',
      ['bb-front-squat', 'mach-hack-squat', 'mach-leg-press', 'strength-a-2', 'mach-smith-squat'],
      ['Đặt thanh đòn chắc trên cầu vai (high-bar) hoặc sau vai (low-bar), tay nắm chặt kéo đòn vào lưng.', 'Bước lùi 2 bước gọn, chân rộng hơn vai nhẹ, hít sâu gồng bụng 360 độ.'],
      ['Ngồi xuống có kiểm soát, gối mở theo hướng mũi chân đến khi đùi ít nhất song song sàn.', 'Đạp mạnh toàn bàn chân xuống đất đẩy ngực và hông lên cùng tốc độ.'],
      ['Hít sâu gồng cứng bụng', 'Gối đi theo hướng mũi chân', 'Ngực và hông lên cùng lúc'],
      ['Gối sụp vào trong (valgus) khi đứng lên.', 'Hông bắn lên trước làm lưng đổ gập kiểu Good Morning.'],
      ['Luôn đặt thanh bảo hiểm của khung Squat Rack thấp hơn đáy squat 3–5cm.']),

    ex('bb-front-squat', 'Gánh tạ đòn trước ngực (Front Squat)', 'Barbell Front Squat', 'weight', ['Đùi trước', 'Core', 'Mông'], 'barbell', 'barbell_total', 'squat',
      'Đặt tải phía trước buộc lưng dựng thẳng, ăn sâu vào đùi trước và cơ dựng lưng trên.', '3–4 hiệp × 5–8 reps • nghỉ 150 giây • RIR 2.',
      ['strength-a-2', 'kb-front-rack-squat', 'mach-hack-squat', 'mach-pendulum-squat', 'bb-back-squat'],
      ['Đặt thanh đòn lên rãnh cơ vai trước sát cổ, dùng kiểu cầm clean grip hoặc khoanh tay giữ đòn.', 'Nâng cao hai khuỷu tay hướng ra trước, hít sâu brace core.'],
      ['Ngồi thẳng xuống giữa hai gót chân trong khi giữ khuỷu tay cao suốt đường đi.', 'Đạp thẳng qua giữa bàn chân để đứng lên.'],
      ['Khuỷu tay luôn chĩa cao', 'Thân người dựng thẳng', 'Ngồi sâu giữa hai hông'],
      ['Hạ khuỷu tay làm thanh đòn lăn trượt về trước.', 'Nhấc gót do cổ chân thiếu độ gập.'],
      ['Nếu cổ tay cứng không cầm clean grip được, dùng dây straps quấn đòn để giữ khuỷu cao.']),

    ex('bb-pause-squat', 'Gánh tạ đòn dừng đáy (Pause Squat)', 'Paused Barbell Squat', 'weight', ['Đùi trước', 'Mông', 'Core'], 'barbell', 'barbell_total', 'squat',
      'Dừng 2 giây ở đáy triệt tiêu phản xạ bật nảy, tăng sức mạnh thoát đáy và kiểm soát kỹ thuật.', '3 hiệp × 4–6 reps • nghỉ 150–180 giây • RIR 2.',
      ['bb-back-squat', 'bb-box-squat', 'mach-hack-squat', 'strength-a-2'],
      ['Setup giống Back Squat với mức tạ bằng khoảng 75–85% mức squat thường.', 'Hít sâu nén áp lực ổ bụng trước khi hạ.'],
      ['Hạ xuống vị trí sâu chuẩn, giữ tĩnh và vẫn gồng căng cơ suốt 2 giây ở đáy.', 'Phát lực dứt khoát đứng thẳng lên mà không nhún thêm lần nữa.'],
      ['Giữ căng ở đáy, không thả nhão hông', 'Đếm đủ 2 giây tĩnh', 'Đạp bùng nổ lên'],
      ['Thả lỏng lưng dưới để ngồi nghỉ lên khớp ở đáy.', 'Xì hết hơi trong lúc dừng đáy.'],
      ['Chỉ xả hơi khi đã vượt qua điểm chết giữa đường đi lên.']),

    ex('bb-box-squat', 'Gánh tạ đòn chạm hộp (Box Squat)', 'Barbell Box Squat', 'weight', ['Đùi trước', 'Mông', 'Đùi sau'], 'barbell', 'barbell_total', 'squat',
      'Chuẩn hóa độ sâu mỗi rep, dạy kỹ thuật đẩy hông và thân thiện khớp gối.', '3 hiệp × 6–10 reps • nghỉ 120–150 giây • RIR 2.',
      ['bb-back-squat', 'mach-leg-press', 'strength-a-2', 'bb-hip-thrust'],
      ['Đặt bục/ghế chắc chắn phía sau có chiều cao ngang gối hoặc thấp hơn chút.', 'Đứng cách bục ~10cm, gánh đòn chắc trên vai, brace bụng.'],
      ['Đẩy hông ra sau và mở gối hạ chậm đến khi mông chạm nhẹ mặt bục (không thả rơi người).', 'Giữ lưng cứng nguyên góc, đạp mạnh sàn để đứng lên.'],
      ['Chạm nhẹ bục, không ngồi sập xuống', 'Ống quyển gần thẳng đứng', 'Giữ bụng căng suốt lúc chạm'],
      ['Ngả người ra sau lấy đà quăng thân để đứng dậy.', 'Thả rơi mông đập mạnh xuống ghế gây nén cột sống.'],
      ['Kiểm tra bục gỗ/ghế chịu lực tốt và không bị trượt trên sàn trước khi tập.']),

    ex('bb-conventional-deadlift', 'Kéo lưng truyền thống tạ đòn (Deadlift)', 'Conventional Barbell Deadlift', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'barbell', 'barbell_total', 'hinge',
      'Bài kéo toàn thân phát triển chuỗi cơ sau từ gân kheo, mông tới toàn bộ lưng.', '3 hiệp × 3–6 reps • nghỉ 180 giây • RIR 2.',
      ['bb-sumo-deadlift', 'bb-rdl', 'bb-rack-pull', 'strength-b-0', 'kb-two-hand-swing'],
      ['Đứng chân rộng bằng hông sao cho thanh đòn cắt ngang giữa bàn chân.', 'Cúi nắm đòn ngoài cẳng chân, kéo ống quyển chạm đòn, mở ngực ép xô và kéo căng đòn (pull the slack).'],
      ['Đạp sàn đẩy chân trong khi giữ đòn trượt sát cẳng chân và đùi.', 'Khi đòn qua gối, đẩy hông về trước khóa thẳng người đồng thời với vai.'],
      ['Đòn cắt giữa bàn chân', 'Rút độ rơ thanh đòn trước khi kéo', 'Đạp sàn thay vì giật lưng'],
      ['Để thanh đòn trôi xa ống quyển gây tải lớn lên thắt lưng.', 'Cong tròn lưng dưới ngay khi rời sàn.'],
      ['Không quay cổ nhìn gương ngang khi đang kéo nặng; dừng ngay nếu mất lưng trung lập.']),

    ex('bb-sumo-deadlift', 'Kéo Sumo Deadlift tạ đòn', 'Sumo Barbell Deadlift', 'weight', ['Mông', 'Đùi trước', 'Đùi sau'], 'barbell', 'barbell_total', 'hinge',
      'Thế đứng rộng giúp thân dựng thẳng hơn, giảm mô-men xoắn lưng dưới và ăn mạnh mông - đùi.', '3 hiệp × 4–8 reps • nghỉ 150–180 giây • RIR 2.',
      ['bb-conventional-deadlift', 'db-sumo-squat', 'bb-hip-thrust', 'mach-leg-press'],
      ['Đứng rộng chân, mũi chân xoay ra ngoài ~45 độ sao cho cẳng chân thẳng đứng khi nhìn từ trước.', 'Hai tay nắm thẳng xuống phía trong hai chân, mở háng đẩy gối sang hai bên.'],
      ['Nén hơi bụng, mở gối tách sàn để nhấc thanh đòn đi thẳng sát thân.', 'Siết mông khóa hông gọn ở đỉnh rồi hạ có kiểm soát.'],
      ['Mở hông tách sàn sang hai bên', 'Thân dựng cao, ép chặt xô', 'Kiên nhẫn lúc đòn rời sàn'],
      ['Squat hông quá thấp làm hông bắn lên trước như Conventional lỗi.', 'Đặt chân quá rộng làm gối sụp vào trong.'],
      ['Chú ý không thả đòn rơi trúng mũi bàn chân do thế đứng rộng.']),

    ex('bb-rdl', 'Romanian Deadlift tạ đòn', 'Barbell Romanian Deadlift', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'barbell', 'barbell_total', 'hinge',
      'Bài kéo giãn dưới tải tối ưu nhất cho độ dày gân kheo (hamstrings) và cơ mông.', '3–4 hiệp × 6–10 reps • nghỉ 120–150 giây • RIR 1–3.',
      ['strength-b-0', 'bb-stiff-leg-deadlift', 'kb-rdl', 'mach-seated-leg-curl', 'mach-back-extension'],
      ['Nhấc thanh đòn từ giá đỡ ngang hông, đứng chân rộng bằng hông, gối hơi mở khóa nhẹ.', 'Ép hai xô giữ thanh đòn dán sát mặt trước đùi, hít sâu gồng bụng.'],
      ['Đẩy mông thẳng ra sau như đóng cửa bằng mông, để đòn trượt sát đùi xuống qua gối đến giữa ống quyển.', 'Dừng ngay khi hông hết lùi thêm được, đạp sàn siết mông đứng thẳng lại.'],
      ['Đẩy mông xa ra sau', 'Thanh đòn cạo sát chân', 'Dừng ngay khi hông ngừng lùi'],
      ['Cố hạ chạm sàn bằng cách gập cong thắt lưng.', 'Gập gối quá nhiều biến thành squat.'],
      ['Dùng dây kéo lưng (straps) ở hiệp nặng để tập trung hoàn toàn vào đùi sau thay vì cẳng tay.']),

    ex('bb-stiff-leg-deadlift', 'Deadlift chân thẳng tạ đòn', 'Stiff-Leg Barbell Deadlift', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'barbell', 'barbell_total', 'hinge',
      'Giữ gối gần như thẳng cố định nhằm tối đa hóa lực kéo giãn lên gân kheo.', '3 hiệp × 6–10 reps • nghỉ 120 giây • RIR 2.',
      ['bb-rdl', 'strength-b-0', 'mach-seated-leg-curl', 'bb-good-morning'],
      ['Đặt đòn trên sàn hoặc bục thấp, đứng rộng bằng hông với gối chỉ hơi mềm ~5–10 độ.', 'Gập hông lưng phẳng nắm đòn thẳng dưới vai.'],
      ['Giữ góc gối cố định, kéo thanh đòn lên bằng lực đùi sau và mông.', 'Hạ chậm hết biên độ căng gân kheo mà lưng vẫn phẳng.'],
      ['Góc gối gần thẳng và cố định', 'Cảm nhận căng dọc đùi sau', 'Lưng giữ trung lập'],
      ['Khóa cứng ưỡn ngược khớp gối (hyperextension).', 'Chọn tạ nặng ngang Deadlift thường làm gù lưng.'],
      ['Dùng mức tạ nhẹ hơn RDL 15–20% vì tay đòn lên chuỗi sau dài hơn.']),

    ex('bb-good-morning', 'Gập hông Good Morning tạ đòn', 'Barbell Good Morning', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'barbell', 'barbell_total', 'hinge',
      'Rèn luyện sức mạnh đồng bộ giữa gân kheo, mông và chuỗi cơ dựng cột sống.', '3 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 2–3.',
      ['bb-rdl', 'mach-back-extension', 'band-good-morning', 'strength-b-0'],
      ['Đặt thanh đòn thấp chắc trên lưng sau giống tư thế Low-Bar Squat, tay kéo chặt đòn vào vai.', 'Chân rộng bằng vai, gối chùng nhẹ, gồng cứng bụng.'],
      ['Đẩy hông ra sau cho thân gập về trước tới góc ~15–30 độ trên phương ngang (căng rõ đùi sau).', 'Đẩy hông về trước đứng thẳng lại mạnh mẽ.'],
      ['Kéo chặt đòn dính vào lưng trên', 'Hông lùi xa ra sau', 'Brace bụng không lơi lỏng'],
      ['Đặt đòn cao trên đốt sống cổ làm đòn lăn khi cúi.', 'Cúi quá sâu vượt khả năng giữ lưng phẳng.'],
      ['Luôn tập trong khung rack có thanh bảo hiểm ngang bụng phòng khi mất thăng bằng.']),

    ex('bb-hip-thrust', 'Đẩy hông tạ đòn (Hip Thrust)', 'Barbell Hip Thrust', 'weight', ['Mông', 'Đùi sau'], 'barbell', 'barbell_total', 'hinge',
      'Tạo lực căng đỉnh cao nhất khi duỗi hông để phát triển kích thước và sức mạnh cơ mông.', '3–4 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['mach-hip-thrust', 'db-hip-thrust', 'cab-pull-through', 'bw-single-glute-bridge', 'bb-rdl'],
      ['Tựa phần dưới bả vai lên ghế chắc cao ~35–40cm, lăn thanh đòn có bọc đệm êm ngang nếp gấp hông.', 'Đặt bàn chân sao cho khi đẩy lên đỉnh ống quyển thẳng đứng 90 độ, mắt nhìn về trước thu cằm.'],
      ['Đạp gót chân, cuộn nhẹ xương chậu và đẩy hông lên đến khi thân song song mặt sàn.', 'Siết chặt mông 1–2 giây ở đỉnh rồi hạ có kiểm soát không thả rơi.'],
      ['Thu cằm mắt nhìn ngang trước', 'Ống quyển vuông góc sàn ở đỉnh', 'Cuộn nhẹ xương chậu siết mông'],
      ['Ngửa đầu ra sau và ưỡn thắt lưng thay vì duỗi khớp hông.', 'Đặt chân quá xa làm chuột rút đùi sau, quá gần làm mỏi đùi trước.'],
      ['Bắt buộc dùng đệm lót dày trên thanh đòn để tránh bầm tím xương chậu.']),

    ex('bb-zercher-squat', 'Gánh tạ đòn khuỷu tay (Zercher Squat)', 'Barbell Zercher Squat', 'weight', ['Đùi trước', 'Core', 'Lưng'], 'barbell', 'barbell_total', 'squat',
      'Biến thể squat ôm đòn ở nếp gấp khuỷu tay giúp rèn core, lưng trên và đùi trước cực khỏe.', '3 hiệp × 6–10 reps • nghỉ 120–150 giây • RIR 2.',
      ['bb-front-squat', 'strength-a-2', 'kb-front-rack-squat', 'bb-back-squat'],
      ['Đặt thanh đòn trên giá ngang bụng, luồn hai nếp khuỷu tay ôm sát dưới đòn, hai bàn tay nắm chặt vào nhau.', 'Kéo đòn sát thân, chân rộng hơn vai chút, brace bụng.'],
      ['Ngồi thẳng xuống giữa hai đùi trong khi hai khuỷu đi vào giữa hai gối.', 'Giữ ngực mở và đạp mạnh sàn để đứng thẳng.'],
      ['Đan chặt hai bàn tay nâng cao ngực', 'Ôm đòn sát thân', 'Đạp thẳng qua giữa bàn chân'],
      ['Để hai khuỷu tách xa làm thanh đòn kéo gù lưng trên.', 'Xuống quá vội làm đòn đập vào đùi.'],
      ['Quấn khăn hoặc đệm mút mỏng quanh thanh đòn để tránh đau rát cẳng tay.']),

    // ==================== 2. DUMBBELL (30) ====================
    ex('db-flat-fly', 'Ép ngực ngang tạ đơn', 'Flat Dumbbell Chest Fly', 'weight', ['Ngực', 'Vai'], 'dumbbell', 'per_side_db', 'horizontal_push',
      'Kéo giãn sợi cơ ngực dưới tải ở góc mở rộng, bổ trợ cho các bài đẩy nặng.', '2–3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–3.',
      ['cab-mid-fly', 'mach-pec-deck', 'db-incline-fly', 'band-chest-fly', 'strength-a-0'],
      ['Nằm ghế phẳng, cầm hai quả tạ đơn phía trên ngực với khuỷu hơi cong ~15–20 độ cố định.', 'Thu bả vai ép chặt vào mặt ghế.'],
      ['Mở rộng hai tay theo vòng cung xuống ngang thân cho tới khi căng rõ ngực.', 'Dùng cơ ngực khép vòng tay ôm lên nhưng dừng khi tạ còn cách nhau ~15cm để giữ áp lực.'],
      ['Ôm gốc cây lớn, khuỷu cong nhẹ cố định', 'Căng ngực ở đáy nhưng không nhói vai', 'Dừng trước khi tạ chạm nhau ở đỉnh'],
      ['Hạ quá sâu với khuỷu thẳng đơ gây quá tải bao khớp vai trước.', 'Gập duỗi khuỷu biến thành bài đẩy tạ.'],
      ['Không hạ khuỷu sâu quá mặt sau lưng nhiều; dùng tạ vừa phải ưu tiên kiểm soát.']),

    ex('db-incline-fly', 'Ép ngực trên ghế dốc tạ đơn', 'Incline Dumbbell Fly', 'weight', ['Ngực', 'Vai'], 'dumbbell', 'per_side_db', 'incline_push',
      'Cô lập và tạo độ giãn tốt cho bó cơ ngực trên ở góc ghế nghiêng nhẹ.', '2–3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–3.',
      ['cab-low-to-high-fly', 'mach-pec-deck', 'strength-b-1', 'db-flat-fly'],
      ['Chỉnh ghế nghiêng 20–30 độ, ghim bả vai xuống đệm, hai tay cầm tạ đơn hướng lên.', 'Giữ khuỷu tay mở khóa nhẹ cố định suốt hiệp.'],
      ['Hạ hai tạ sang ngang theo cung tròn chậm 2–3 giây tới ngang vai.', 'Ép cơ ngực trên khép hai cánh tay lại phía trên xương đòn.'],
      ['Ghế dốc nhẹ 25–30 độ', 'Hạ chậm cảm nhận giãn ngực trên', 'Không cụng hai quả tạ'],
      ['Nhún vai lên khi khép tay ở đỉnh.', 'Chọn tạ quá nặng phải co ngắn khuỷu tay.'],
      ['Khi kết thúc hiệp, gập khuỷu thu tạ về ngực rồi mới ngồi dậy thay vì thả tay đang dang rộng.']),

    ex('db-neutral-bench', 'Đẩy ngực cầm trung lập tạ đơn', 'Neutral-Grip Dumbbell Press', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'dumbbell', 'per_side_db', 'horizontal_push',
      'Lòng bàn tay hướng vào nhau giúp khớp vai xoay ngoài tự nhiên, cực êm cho người hay mỏi vai.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–3.',
      ['strength-a-0', 'db-squeeze-press', 'mach-chest-press', 'bb-close-grip-bench', 'strength-c-0'],
      ['Nằm ghế phẳng, cầm hai tạ đơn với lòng bàn tay đối diện nhau ngang sườn ngực.', 'Ghim chặt bả vai xuống ghế, chân đạp sàn.'],
      ['Hạ hai quả tạ dọc sát sườn ngực dưới kiểm soát tốt.', 'Đẩy thẳng lên trần và siết ngực - tay sau ở đỉnh.'],
      ['Lòng bàn tay đối diện nhau', 'Khuỷu đi ~30–45 độ gần thân', 'Vai ghim chặt không nhô'],
      ['Đẩy lệch tốc độ hai tay.', 'Để cổ tay gập vẹo sang bên.'],
      ['Lựa chọn số 1 khi muốn tập ngực nặng tại nhà mà khớp vai trước đang nhạy cảm.']),

    ex('db-pullover', 'Vớt tạ đơn qua đầu (Pullover)', 'Dumbbell Pullover', 'weight', ['Lưng', 'Ngực'], 'dumbbell', 'per_side_db', 'vertical_pull',
      'Kéo giãn lồng ngực, cơ xô và cơ răng cưa trước trên ghế phẳng ngay tại nhà.', '2–3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 2.',
      ['outdoor-2', 'cab-straight-arm-pulldown', 'outdoor-0', 'mach-lat-pulldown'],
      ['Nằm dọc trên ghế phẳng (hoặc tựa vai ngang ghế), hai bàn tay đan hình kim cương đỡ một đầu quả tạ đơn.', 'Hạ xương sườn xuống, khuỷu hơi cong cố định ~15 độ.'],
      ['Hạ tạ theo vòng cung qua đầu tới khi bắp tay ngang mang tai và cơ xô căng rõ.', 'Kéo tạ vòng ngược lên về ngang ngực bằng lực ép nách/xô.'],
      ['Xương sườn ghim xuống không ưỡn lưng', 'Kéo bằng khuỷu và xô, không duỗi tay sau', 'Dừng ở ngang mặt/ngực trên'],
      ['Ưỡn cong vòm thắt lưng để ăn gian biên độ qua đầu.', 'Kéo tạ quá sâu về tận bụng làm mất hết lực căng cơ.'],
      ['Kiểm tra khóa chốt đĩa tạ đơn thật chặt trước khi đưa tạ qua mặt!']),

    ex('db-squeeze-press', 'Đẩy ép sát hai tạ đơn (Hex Press)', 'Dumbbell Squeeze Press', 'weight', ['Ngực', 'Tay sau'], 'dumbbell', 'per_side_db', 'horizontal_push',
      'Ép hai quả tạ đơn sát nhau liên tục tạo lực co đẳng trường mạnh vào ngực và tay sau.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['db-neutral-bench', 'strength-a-0', 'bb-close-grip-bench', 'cab-mid-fly', 'bw-diamond-pushup'],
      ['Nằm ghế phẳng hoặc dốc nhẹ, áp hai cạnh phẳng của hai quả tạ đơn chạm chặt vào nhau trên giữa ngực.', 'Thu bả vai ghim chắc xuống đệm.'],
      ['Vừa ép mạnh hai quả tạ vào nhau vừa đẩy thẳng lên trần.', 'Hạ chậm chạm xương ức trong khi không ngừng lực ép vào nhau.'],
      ['Ép chặt hai tạ vào nhau suốt cả hiệp', 'Hạ chậm về giữa ngực', 'Siết cứng ngực ở đỉnh'],
      ['Ngừng ép hai tạ ở pha hạ làm mất đặc trưng của bài.', 'Nhấc vai khỏi ghế khi đẩy hết tay.'],
      ['Phù hợp khi tạ đơn ở nhà nhẹ nhưng vẫn muốn tạo cảm nhận mỏi cơ ngực cao.']),

    ex('db-two-arm-row', 'Chèo lưng gập người hai tạ đơn', 'Bent-Over Two-Arm Dumbbell Row', 'weight', ['Lưng', 'Tay trước', 'Vai'], 'dumbbell', 'per_side_db', 'horizontal_pull',
      'Kéo đồng thời hai quả tạ đơn giúp tiết kiệm thời gian buổi tập và rèn vững chuỗi sau.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 2.',
      ['bb-bent-over-row', 'x-csrow', 'strength-a-1', 'cab-seated-row', 'band-seated-row'],
      ['Đứng chân rộng bằng hông, đẩy mông ra sau gập thân ~45 độ, lưng phẳng.', 'Hai tay cầm tạ đơn để tự nhiên dưới vai.'],
      ['Kéo đồng thời hai khuỷu về phía hông sau, ép chặt bả vai 1 giây.', 'Hạ chậm về vị trí duỗi vai mà giữ nguyên góc thân người.'],
      ['Hông đẩy ra sau cố định', 'Kéo hai khuỷu về túi quần', 'Cổ thẳng hàng cột sống'],
      ['Đứng nhổm dần lên theo từng rep.', 'Cong lưng dưới khi mệt cuối hiệp.'],
      ['Nếu vừa tập RDL nặng trước đó, ưu tiên đổi sang Chest-supported DB Row để giảm tải lưng dưới.']),

    ex('db-renegade-row', 'Chống đẩy chèo tạ đơn (Renegade Row)', 'Dumbbell Renegade Row', 'unilateral', ['Lưng', 'Core', 'Ngực'], 'dumbbell', 'per_side_db', 'horizontal_pull',
      'Kết hợp chèo lưng một tay với tư thế plank chống xoay hông cường độ cao.', '2–3 hiệp × 6–10 mỗi bên • nghỉ 75 giây • RIR 2.',
      ['strength-a-1', 'kb-gorilla-row', 'outdoor-3', 'band-single-row'],
      ['Chống hai tay lên cặp tạ đơn lục giác vững ở tư thế high plank, hai chân dang rộng hơn vai để chống lật.', 'Siết cứng bụng và mông giữ hông song song mặt sàn.'],
      ['Dồn trụ sang một tay đẩy mạnh sàn, tay kia kéo quả tạ đơn về sát hông mà hông không xoay lệch.', 'Đặt tạ nhẹ nhàng xuống sàn rồi đổi bên hoặc làm hết một bên.'],
      ['Chân dang rộng tạo chân đế vững', 'Hông phẳng như mặt bàn không xoay', 'Tay trụ đẩy mạnh xuống sàn'],
      ['Dùng tạ đơn tròn dễ lăn trượt gây chấn thương cổ tay!', 'Xoay vặn cả hông lên trần để giật tạ.'],
      ['CHỈ thực hiện với tạ đơn cạnh phẳng không lăn hoặc đặt một tay chống sàn, một tay kéo tạ.']),

    ex('db-shrug', 'Nhún cầu vai tạ đơn', 'Dumbbell Shrug', 'weight', ['Lưng', 'Vai'], 'dumbbell', 'per_side_db', 'shoulder_isolation',
      'Cầm tạ hai bên hông cho đường nhún tự nhiên không vướng đùi như tạ đòn.', '3 hiệp × 12–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['bb-shrug', 'db-farmers-walk', 'cab-face-pull', 'bb-upright-row'],
      ['Đứng thẳng hoặc hơi nghiêng thân nhẹ ~10 độ về trước, hai tay cầm tạ đơn dọc hai bên đùi.', 'Thả vai giãn thấp tự nhiên.'],
      ['Nhún mạnh hai đầu vai lên trên và hơi ra sau, giữ siết 1–2 giây ở đỉnh.', 'Hạ từ từ hết tầm xuống dưới.'],
      ['Tay thẳng như dây treo', 'Nhún lên và hơi ra sau', 'Dừng 1–2 giây mỗi rep'],
      ['Gập khuỷu cuộn tay trước.', 'Đưa cằm nhô ra trước mỗi nhịp nhún.'],
      ['Giữ cổ thẳng trung lập; không lắc giật cổ.']),

    ex('db-helms-row', 'Chèo lưng tựa ngực ghế dốc kiểu Helms tạ đơn', 'Helms Chest-Supported Dumbbell Row', 'weight', ['Lưng', 'Vai', 'Tay trước'], 'dumbbell', 'per_side_db', 'horizontal_pull',
      'Tựa trán/ngực trên đầu ghế dốc với thân gần song song sàn giúp ăn tối đa vào lưng trên và vai sau.', '3 hiệp × 10–15 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['x-csrow', 'mach-chest-supported-row', 'bb-seal-row', 'cab-wide-row', 'strength-b-3'],
      ['Dựng ghế dốc cao, đứng dạng chân sau ghế và tì phần ngực trên vào đỉnh lưng ghế sao cho thân nghiêng ~15–20 độ trên phương ngang.', 'Hai tay cầm tạ đơn thả thẳng dưới vai.'],
      ['Kéo khuỷu mở ~45–60 độ lên cao để ép chặt bả vai và lưng trên.', 'Hạ chậm cho hai bả vai tách rộng hết biên độ.'],
      ['Ngực tựa nhẹ đỉnh ghế, lưng phẳng', 'Khuỷu mở vừa ăn lưng trên', 'Giãn hết bả vai ở đáy'],
      ['Kéo sát hông quá mức làm trùng vai với x-csrow ăn xô.', 'Nhổm ngực bật khỏi đệm ghế.'],
      ['Chọn mức tạ vừa phải hơn row xô để giữ đúng quỹ đạo mở khuỷu không nhún gáy.']),

    ex('db-arnold-press', 'Đẩy vai Arnold tạ đơn', 'Seated Arnold Dumbbell Press', 'weight', ['Vai', 'Tay sau'], 'dumbbell', 'per_side_db', 'vertical_push',
      'Quỹ đạo xoay từ trước ngực ra ngang vừa tăng thời gian chịu tải vừa thân thiện khớp vai ở đáy.', '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–3.',
      ['strength-c-2', 'mach-shoulder-press', 'bb-seated-military-press', 'kb-single-press'],
      ['Ngồi ghế tựa thẳng lưng, cầm hai tạ đơn trước cằm với lòng bàn tay hướng vào mặt.', 'Gồng bụng ép lưng sát đệm ghế.'],
      ['Mở khuỷu sang ngang đồng thời xoay lòng bàn tay hướng ra trước khi đẩy tạ thẳng lên qua đầu.', 'Hạ tạ xuống theo chiều ngược lại, xoay tay về trước cằm có kiểm soát.'],
      ['Xoay mượt cùng nhịp đẩy, không tách rời', 'Xương sườn ghim sát ghế', 'Không cụng tạ ở đỉnh'],
      ['Dừng nghỉ lâu ở đáy trước ngực làm mất căng vai.', 'Ưỡn lưng rời khỏi ghế khi tạ nặng.'],
      ['Nếu khớp vai kêu lục cục khi vừa xoay vừa đẩy, chuyển về DB Shoulder Press góc cầm 45 độ cố định.']),

    ex('db-leaning-lateral-raise', 'Bay vai ngang nghiêng người tạ đơn', 'Leaning Single-Arm Dumbbell Lateral Raise', 'unilateral', ['Vai'], 'dumbbell', 'per_side_db', 'shoulder_isolation',
      'Nghiêng thân bám cột giúp cơ vai giữa chịu tải ngay từ đầu biên độ giống dây cáp.', '3 hiệp × 12–18 mỗi bên • nghỉ 45–60 giây • RIR 1–2.',
      ['cab-lateral-raise', 'strength-a-3', 'mach-lateral-raise', 'band-lateral-raise'],
      ['Một tay nắm cột/khung ghế chắc chắn, hai chân đặt sát chân cột để người nghiêng ra ngoài ~20–30 độ.', 'Tay ngoài cầm tạ đơn hơi chếch về mặt phẳng xương bả vai.'],
      ['Nâng cánh tay lên tới khi song song mặt đất, dừng nửa giây.', 'Hạ chậm 2–3 giây dừng ngay trước khi tạ chạm đùi.'],
      ['Thân nghiêng giữ tĩnh, không đu người', 'Nâng hơi chếch ra trước 20 độ', 'Hạ chậm giữ vai căng liên tục'],
      ['Co duỗi tay trụ để kéo người vào cột lấy đà quăng tạ.', 'Nhún cầu vai lên sát tai.'],
      ['Dùng tạ nhẹ hơn bài đứng hai tay một nấc để chuẩn biên độ không đau chóp xoay.']),

    ex('db-chest-supported-rear-fly', 'Bay vai sau nằm sấp ghế dốc tạ đơn', 'Chest-Supported Dumbbell Rear Delt Fly', 'weight', ['Vai', 'Lưng'], 'dumbbell', 'per_side_db', 'shoulder_isolation',
      'Nằm sấp trên ghế dốc triệt tiêu hoàn toàn đà lưng dưới, cô lập chuẩn xác cơ vai sau.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['strength-b-3', 'mach-rear-delt-fly', 'cab-rear-delt-crossover', 'cab-face-pull', 'band-pull-apart'],
      ['Chỉnh ghế dốc 30–40 độ, nằm sấp ngực tựa đệm, hai tay cầm tạ đơn nhẹ treo thẳng dưới vai.', 'Hơi xoay lòng bàn tay hướng về sau hoặc đối diện nhau, khuỷu cong nhẹ.'],
      ['Vươn rộng hai tay sang ngang chếch về sau như sải cánh chim thay vì ép gập bả vai.', 'Giữ nửa nhịp ở đỉnh rồi hạ chậm về dưới vai.'],
      ['Vươn xa hai nắm đấm sang hai bên tường', 'Không nhún cầu vai', 'Ngực dính yên trên đệm'],
      ['Dùng tạ quá nặng biến thành chèo lưng gập khuỷu.', 'Ngẩng cổ quá cao nhìn trước.'],
      ['Giữ tạ nhẹ (thường 3–8kg/quả) để vai sau làm việc chính thay vì cầu vai lớn chiếm quyền.']),

    ex('db-front-raise', 'Nâng vai trước tạ đơn', 'Dumbbell Front Raise', 'weight', ['Vai'], 'dumbbell', 'per_side_db', 'shoulder_isolation',
      'Cô lập trực tiếp bó vai trước (anterior deltoid) với biên độ kiểm soát sạch.', '2–3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 2.',
      ['strength-c-2', 'db-lu-raise', 'cab-lateral-raise', 'band-overhead-press'],
      ['Đứng thẳng cầm hai tạ đơn kiểu búa (ngón cái hướng lên) đặt trước đùi.', 'Gồng bụng giữ thân đứng yên, gối hơi mềm.'],
      ['Nâng hai tay (hoặc luân phiên) lên ngang tầm mắt, khuỷu hơi cong nhẹ.', 'Hạ chậm 2–3 giây về sát đùi không lấy đà.'],
      ['Ngón cái hướng lên êm khớp vai', 'Dừng ngang tầm mắt', 'Không đung đưa hông'],
      ['Quăng người ngả ra sau để nhấc tạ.', 'Nâng vọt quá cao khi đang cầm úp cổ tay.'],
      ['Do các bài đẩy ngực/vai đã ăn nhiều vai trước, chỉ cần khối lượng vừa phải 2–3 hiệp.']),

    ex('db-lu-raise', 'Nâng vai biên độ rộng Lu Raise tạ đơn', 'Dumbbell Lu Raise', 'weight', ['Vai', 'Lưng'], 'dumbbell', 'per_side_db', 'shoulder_isolation',
      'Nâng tay qua ngang vai lên trên đầu giúp rèn sức khỏe khớp bả vai, vai giữa và cầu vai dưới.', '2–3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 2.',
      ['strength-a-3', 'mob-prone-ytw', 'cab-lateral-raise', 'band-lateral-raise'],
      ['Đứng thẳng cầm cặp tạ đơn nhẹ, tay đặt trong mặt phẳng xương bả vai (~25 độ ra trước).', 'Gồng nhẹ bụng giữ lồng ngực ổn định.'],
      ['Nâng hai tay sang ngang, khi qua tầm vai từ từ xoay ngón cái hướng lên và đưa hai tạ gặp nhau phía trên đầu.', 'Hạ chậm hết cả vòng cung dài về hai bên đùi.'],
      ['Đi trong mặt phẳng xương bả vai', 'Xoay ngón cái lên khi qua ngang vai', 'Tạ nhẹ, nhịp mượt đều'],
      ['Dùng tạ nặng như Lateral Raise thường gây kẹt khớp vai.', 'Ưỡn lưng dưới khi tạ lên đỉnh đầu.'],
      ['Chỉ dùng tạ nhẹ (2–5kg/quả); nếu có tiền sử kẹt vai (impingement) thì dừng ở ngang vai.']),

    ex('db-incline-curl', 'Cuốn tạ đơn trên ghế dốc (Incline Curl)', 'Incline Dumbbell Curl', 'weight', ['Tay trước'], 'dumbbell', 'per_side_db', 'elbow_flexion',
      'Đưa cánh tay ra sau thân người trên ghế nghiêng giúp kéo giãn cực đại đầu dài bắp tay trước.', '3 hiệp × 8–12 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['cab-bayesian-curl', 'strength-b-4', 'bb-ez-curl', 'db-spider-curl'],
      ['Chỉnh ghế nghiêng 45–60 độ, ngồi tựa sát lưng và đầu vào đệm, hai tay cầm tạ đơn thả thẳng vuông góc sàn.', 'Xoay lòng bàn tay hướng ra trước hoặc xoay ngửa dần khi cuốn.'],
      ['Giữ khuỷu tay ghim cố định phía sau thân, cuốn tạ lên hết mức.', 'Hạ chậm 2–3 giây về vị trí giãn căng ở đáy.'],
      ['Khuỷu ghim lùi sau sườn, không đưa ra trước', 'Đầu và vai tựa yên trên đệm', 'Duỗi hết tầm ở đáy'],
      ['Đưa khuỷu tay nhô lên trước mặt làm mất tác dụng ghế dốc.', 'Chọn ghế quá thấp (<35 độ) gây căng gân vai trước quá mức.'],
      ['Nếu vai trước căng khó chịu, nâng góc ghế lên 55–60 độ và khởi động nhẹ trước.']),

    ex('db-concentration-curl', 'Cuốn tạ đơn tập trung từng tay', 'Concentration Dumbbell Curl', 'unilateral', ['Tay trước'], 'dumbbell', 'per_side_db', 'elbow_flexion',
      'Tì mặt sau cánh tay vào đùi trong giúp cô lập đỉnh bắp tay trước mà không thể ăn gian đà.', '2–3 hiệp × 10–15 mỗi tay • nghỉ 45–60 giây • RIR 1–2.',
      ['db-spider-curl', 'mach-preacher-curl', 'bb-ez-preacher-curl', 'strength-b-4'],
      ['Ngồi trên mép ghế, mở rộng hai gối, tì mặt sau bắp tay sát vào mặt trong đùi cùng bên.', 'Tay còn lại chống lên đùi đối diện giữ vững thân.'],
      ['Cuốn quả tạ đơn lên về phía vai đối diện đồng thời xoay ngửa hết cổ tay.', 'Siết chặt đỉnh bắp tay 1 giây rồi hạ chậm hết biên độ.'],
      ['Mặt sau bắp tay dán chặt đùi trong', 'Xoay ngửa út lên cao ở đỉnh', 'Hạ hết tầm kiểm soát'],
      ['Tì nhầm đầu nhọn khuỷu tay lên mặt trên đùi.', 'Nhổm vai lên giật tạ khi mỏi.'],
      ['Tránh khóa sập khớp khuỷu đột ngột ở đáy chuyển động.']),

    ex('db-spider-curl', 'Cuốn tạ đơn nằm sấp ghế dốc (Spider Curl)', 'Dumbbell Spider Curl', 'weight', ['Tay trước'], 'dumbbell', 'per_side_db', 'elbow_flexion',
      'Tạo lực căng lớn nhất ở đỉnh co rút cơ nhị đầu (shortened position) khi cánh tay treo trước thân.', '2–3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['mach-preacher-curl', 'bb-ez-preacher-curl', 'db-concentration-curl', 'cab-bar-curl'],
      ['Nằm sấp ngực tựa lên ghế dốc ~45 độ, để hai tay cầm tạ đơn buông thẳng vuông góc sàn.', 'Giữ hai cánh tay trên song song nhau.'],
      ['Cuộn tạ lên cao hết mức mà khuỷu tay không kéo giật ra sau.', 'Giữ siết đỉnh 1 giây rồi hạ từ từ về phương thẳng đứng.'],
      ['Cánh tay vuông góc sàn cố định', 'Siết đỉnh 1 giây rõ rệt', 'Không đung đưa tạ lấy đà'],
      ['Kéo khuỷu ra sau biến thành bài row nhẹ.', 'Nhấc ngực khỏi đệm ghế.'],
      ['Hoàn hảo để ghép chung góc ghế 45 độ ngay sau bài Chest-supported DB Row tại nhà!']),

    ex('db-zottman-curl', 'Cuốn tạ đơn xoay úp cổ tay Zottman', 'Dumbbell Zottman Curl', 'weight', ['Tay trước'], 'dumbbell', 'per_side_db', 'elbow_flexion',
      'Lên ngửa tay ăn bắp tay trước, xuống úp tay tải âm ăn sâu cơ cánh tay quay và cẳng tay.', '2–3 hiệp × 10–12 reps • nghỉ 60 giây • RIR 1–2.',
      ['x-hammer', 'strength-b-4', 'cab-rope-hammer-curl', 'db-cross-body-hammer'],
      ['Đứng thẳng cầm hai tạ đơn hai bên đùi, khuỷu khép sát sườn.', 'Lòng bàn tay ngửa về phía trước khi bắt đầu.'],
      ['Cuốn tạ lên như Biceps Curl thường, tới đỉnh xoay úp lòng bàn tay hướng xuống đất.', 'Hạ chậm 3 giây ở tư thế úp tay về đáy, rồi xoay ngửa lại để sang rep kế.'],
      ['Lên ngửa tay, xuống úp tay', 'Pha hạ chậm đủ 3 giây', 'Khuỷu ghim cố định cạnh sườn'],
      ['Hạ vội vàng làm mất pha kích thích cẳng tay.', 'Bè khuỷu sang ngang khi xoay úp tay.'],
      ['Dùng mức tạ nhẹ hơn Biceps Curl thường 1–2kg do pha úp tay chịu lực cẳng tay khó hơn.']),

    ex('db-cross-body-hammer', 'Cuốn búa chéo ngực tạ đơn', 'Cross-Body Hammer Dumbbell Curl', 'unilateral', ['Tay trước'], 'dumbbell', 'per_side_db', 'elbow_flexion',
      'Quỹ đạo cuốn ngang trước ngực nhấn mạnh cơ cánh tay (brachialis) và cơ cánh tay quay.', '2–3 hiệp × 10–15 mỗi tay • nghỉ 45–60 giây • RIR 1–2.',
      ['x-hammer', 'cab-rope-hammer-curl', 'db-zottman-curl', 'strength-b-4'],
      ['Đứng thẳng cầm tạ đơn hai bên hông, lòng bàn tay hướng vào đùi.', 'Gồng nhẹ bụng giữ vai cân bằng.'],
      ['Cuốn một tay chéo ngang qua trước bụng/ngực hướng về phía vai đối diện, giữ cổ tay trung lập.', 'Hạ chậm về bên hông rồi thực hiện rep tiếp theo.'],
      ['Tạ đi sát ngang trước ngực', 'Cổ tay cứng thẳng không gập', 'Vai không nhô theo'],
      ['Xoay vặn cả thân trên để quăng tạ.', 'Đưa khuỷu tay bay ra xa khỏi sườn.'],
      ['Bài rất êm khớp cổ tay cho những ngày cổ tay mỏi sau khi đẩy nặng.']),

    ex('db-skullcrusher', 'Duỗi tay sau nằm ghế hai tạ đơn', 'Lying Dumbbell Triceps Extension', 'weight', ['Tay sau'], 'dumbbell', 'per_side_db', 'elbow_extension',
      'Cầm trung lập hai tạ đơn độc lập giúp khớp cổ tay - khuỷu tay êm hơn thanh đòn và cân bằng hai bên.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['bb-skullcrusher', 'x-ohtri', 'cab-overhead-rope-ext', 'db-single-overhead-tri'],
      ['Nằm ngửa trên ghế phẳng, cầm hai tạ đơn lòng bàn tay đối diện nhau đưa lên và nghiêng nhẹ về sau đầu.', 'Cố định cánh tay trên song song nhau.'],
      ['Gập khuỷu hạ hai đầu tạ xuống hai bên thái dương / ngang tai có kiểm soát.', 'Duỗi khuỷu đẩy tạ lên lại mà không đưa cánh tay về vuông góc ngực.'],
      ['Tạ hạ hai bên tai an toàn', 'Cánh tay hơi nghiêng về phía đỉnh đầu', 'Khuỷu không xoè ngang'],
      ['Hạ tạ thẳng trên mặt gây nguy hiểm khi mỏi.', 'Dùng vai kéo tạ ra trước ngực.'],
      ['Luôn hạ hai quả tạ đi sượt hai bên ngoài đầu thay vì ngay phía trên trán.']),

    ex('db-single-overhead-tri', 'Duỗi tay sau qua đầu một tạ đơn từng tay', 'Single-Arm Overhead Dumbbell Extension', 'unilateral', ['Tay sau'], 'dumbbell', 'per_side_db', 'elbow_extension',
      'Sửa lệch lực hai tay sau và cho phép kéo giãn sâu đầu dài cơ tam đầu từng bên.', '2–3 hiệp × 10–15 mỗi tay • nghỉ 45–60 giây • RIR 1–2.',
      ['x-ohtri', 'cab-overhead-rope-ext', 'band-overhead-tri', 'db-skullcrusher'],
      ['Ngồi hoặc đứng vững, đưa một tay cầm tạ đơn thẳng qua đầu, tay không tập có thể đỡ nhẹ bên ngoài khuỷu.', 'Hạ xương sườn xuống, gồng core.'],
      ['Gập khuỷu hạ quả tạ ra sau gáy hết biên độ giãn căng tay sau.', 'Duỗi thẳng cẳng tay lên trần mà giữ bắp tay gần sát đầu.'],
      ['Khuỷu hướng lên trần hơi chếch 15–20 độ', 'Hạ sâu căng đầu dài tay sau', 'Không ưỡn thắt lưng'],
      ['Để khuỷu tay rớt ngang xuống vai rồi biến thành đẩy vai.', 'Nghiêng vẹo cột sống sang bên đối diện.'],
      ['Tay rảnh sẵn sàng đỡ nhẹ quả tạ ở rep cuối tránh va vào gáy.']),

    ex('db-triceps-kickback', 'Đá tay sau tựa ngực tạ đơn', 'Chest-Supported Dumbbell Triceps Kickback', 'weight', ['Tay sau'], 'dumbbell', 'per_side_db', 'elbow_extension',
      'Tạo đỉnh co rút mạnh nhất cho tay sau khi cánh tay duỗi ra phía sau thân người.', '2–3 hiệp × 12–15 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['x-pushdown', 'cab-rope-pushdown', 'cab-single-pushdown', 'bw-bench-dip'],
      ['Nằm sấp trên ghế dốc ~30 độ (hoặc gập hông sâu), nâng và cố định hai cánh tay trên song song mặt sàn.', 'Gập khuỷu 90 độ cầm cặp tạ đơn nhẹ.'],
      ['Duỗi thẳng cẳng tay ra sau hết mức và giữ siết cứng tay sau 1 giây ở đỉnh.', 'Hạ cẳng tay chậm về góc 90 độ mà khuỷu không tụt xuống.'],
      ['Khuỷu treo cao song song thân suốt hiệp', 'Giữ đỉnh duỗi thẳng 1 giây', 'Tạ nhẹ sạch form'],
      ['Vung cả cánh tay như con lắc lấy đà.', 'Hạ khuỷu tay tụt thấp làm mất lực ở đỉnh.'],
      ['Chỉ cần mức tạ nhẹ (3–7kg/quả); tập trung cảm giác co cứng mặt sau cánh tay.']),

    ex('db-walking-lunge', 'Bước chùng chân đi tới tạ đơn', 'Dumbbell Walking Lunge', 'unilateral', ['Đùi trước', 'Mông'], 'dumbbell', 'per_side_db', 'lunge',
      'Bài chân đơn động rèn đồng thời đùi trước, mông, độ ổn định hông và tim mạch.', '3 hiệp × 8–12 bước mỗi chân • nghỉ 90 giây • RIR 2.',
      ['strength-b-2', 'strength-c-1', 'kb-front-rack-lunge', 'db-step-up', 'mach-single-leg-press'],
      ['Đứng thẳng cầm hai tạ đơn hai bên hông, mở ngực thu vai.', 'Đảm bảo hành lang phía trước trống phẳng đủ dài.'],
      ['Bước một chân tới trước vừa đủ, hạ gối sau gần chạm sàn với kiểm soát êm.', 'Đạp mạnh qua bàn chân trước kéo chân sau bước thẳng sang nhịp tiếp theo.'],
      ['Bước trên hai đường ray song song, không bắt chéo', 'Gối sau chạm nhẹ hoặc cách sàn 2cm', 'Đạp qua cả bàn chân trước'],
      ['Đập mạnh xương bánh chè gối sau xuống nền gạch cứng.', 'Bước hẹp như đi trên dây làm chao đảo gối.'],
      ['Nếu đầu gối trước nhạy cảm khi phanh bước tới, đổi sang Reverse Lunge bước lùi.']),

    ex('db-step-up', 'Bước lên bục cao tạ đơn', 'Dumbbell Step-Up', 'unilateral', ['Mông', 'Đùi trước'], 'dumbbell', 'per_side_db', 'lunge',
      'Phát triển lực đẩy đồng tâm của một chân lên mông và đùi trước rất êm khớp gối.', '3 hiệp × 8–12 mỗi chân • nghỉ 75 giây • RIR 2.',
      ['strength-c-1', 'strength-b-2', 'mach-single-leg-press', 'db-walking-lunge'],
      ['Đứng trước ghế/bục cực kỳ vững cao ngang gối, đặt trọn bàn chân làm việc lên mặt bục.', 'Cầm hai tạ đơn hai bên, hơi nghiêng thân nhẹ về trước dồn trọng tâm lên chân trên bục.'],
      ['Đạp gót và giữa bàn chân trên bục để đứng thẳng lên mà hạn chế bật nhún từ chân dưới sàn.', 'Hạ người chậm 2–3 giây đặt nhẹ mũi chân dưới chạm đất rồi lặp lại hết một bên.'],
      ['Không bật nhún bằng chân dưới đất', 'Hơi nghiêng thân dồn tải vào mông-đùi trên', 'Hạ chậm 3 giây kiểm soát gối'],
      ['Nhún lò xo chân sau để phóng người lên bục.', 'Để gối chân trên bục đổ sụp vào trong.'],
      ['Tuyệt đối chỉ bước lên ghế tập tạ hoặc bục gỗ nặng không thể lật nghiêng!']),

    ex('db-single-leg-rdl', 'Romanian Deadlift một chân tạ đơn', 'Single-Leg Dumbbell RDL', 'unilateral', ['Đùi sau', 'Mông', 'Core'], 'dumbbell', 'per_side_db', 'hinge',
      'Rèn chuỗi cơ sau từng chân đồng thời tăng cường cơ mông nhỡ giữ thăng bằng chậu.', '3 hiệp × 8–12 mỗi chân • nghỉ 60–75 giây • RIR 2.',
      ['strength-b-0', 'kb-rdl', 'bb-rdl', 'bw-single-glute-bridge', 'mach-seated-leg-curl'],
      ['Đứng trụ một chân gối hơi chùng nhẹ, tay đối diện (hoặc cả hai tay) cầm tạ đơn; tay rảnh có thể vịn nhẹ ghế giữ thăng bằng.', 'Giữ hai gai chậu hướng thẳng xuống sàn.'],
      ['Gập hông đẩy mông chân trụ ra sau đồng thời đưa chân sau thẳng hàng thân người như chiếc bập bênh.', 'Khi căng rõ đùi sau chân trụ, đạp sàn siết mông đứng thẳng lại.'],
      ['Vịn nhẹ 2 ngón tay vào ghế để tập nặng hơn mà không lắc', 'Úp hông song song sàn, không mở lật hông', 'Đẩy mông chân trụ ra sau'],
      ['Xoay mở toạc hông chân sau lên ngang làm mất ăn mông-đùi chân trụ.', 'Cúi gập lưng tròn thay vì bản lề khớp hông.'],
      ['Dùng điểm tựa nhẹ cho tay rảnh là cách thông minh nhất để biến bài thăng bằng thành bài tăng cơ thực thụ.']),

    ex('db-sumo-squat', 'Squat rộng chân Sumo tạ đơn', 'Dumbbell Sumo Squat', 'weight', ['Mông', 'Đùi trước'], 'dumbbell', 'per_side_db', 'squat',
      'Thế chân rộng cầm tạ giữa hai đùi kích thích mạnh cơ mông và nhóm cơ khép đùi trong.', '3 hiệp × 10–15 reps • nghỉ 75–90 giây • RIR 1–3.',
      ['strength-a-2', 'kb-goblet-squat', 'bb-sumo-deadlift', 'mach-hip-adduction', 'mach-leg-press'],
      ['Đứng rộng hơn vai ~1.5 lần, mũi chân mở 35–45 độ, hai tay cầm dọc một quả tạ đơn nặng thả giữa háng.', 'Mở ngực, gồng bụng giữ lưng thẳng.'],
      ['Mở hai gối theo hướng mũi chân và ngồi xuống sâu hết mức lưng vẫn trung lập.', 'Đạp gót siết mông đứng lên, dừng ngay trước khi khóa cứng gối để giữ căng cơ.'],
      ['Gối đẩy mở theo mũi chân', 'Ngực dựng cao, tạ đi thẳng xuống', 'Đứng trên 2 bục thấp nếu tạ chạm sàn sớm'],
      ['Mũi chân mở rộng nhưng gối lại đổ cụp vào trong.', 'Gập thân chúi đầu về trước quá nhiều.'],
      ['Nếu quả tạ dài chạm sàn trước khi đùi song song đất, đứng trên hai tấm đĩa tạ phẳng vững để mở thêm ROM.']),

    ex('db-hip-thrust', 'Đẩy hông tựa ghế tạ đơn', 'Dumbbell Hip Thrust', 'weight', ['Mông', 'Đùi sau'], 'dumbbell', 'per_side_db', 'hinge',
      'Phiên bản Hip Thrust gọn nhẹ tại nhà với quả tạ đơn đặt ngang hông, setup trong 10 giây.', '3 hiệp × 10–15 reps • nghỉ 75 giây • RIR 1–2.',
      ['bb-hip-thrust', 'mach-hip-thrust', 'bw-single-glute-bridge', 'cab-pull-through'],
      ['Tựa lưng trên vào mép ghế tập, đặt một quả tạ đơn nặng nằm ngang nếp gấp hông (có thể lót khăn gấp).', 'Hai tay giữ ổn định hai đầu tạ, bàn chân đặt rộng bằng hông.'],
      ['Đạp gót đẩy hông lên ngang bằng đầu gối, cuộn nhẹ xương chậu siết mông 1–2 giây.', 'Hạ hông chậm xuống gần sàn rồi đẩy tiếp.'],
      ['Mắt nhìn thẳng trước mặt, thu cằm', 'Ống quyển thẳng đứng ở đỉnh', 'Giữ đỉnh 2 giây nếu tạ ở nhà chưa đủ nặng'],
      ['Ưỡn thắt lưng và ngửa cổ nhìn trần nhà.', 'Đặt ghế không tựa tường bị trượt lùi ra sau.'],
      ['Chặn chân ghế sát tường hoặc vật cố định để ghế không trượt khi đẩy hông lên!']),

    ex('db-leg-curl', 'Kẹp tạ đơn gập đùi sau nằm sấp', 'Lying Dumbbell Leg Curl', 'weight', ['Đùi sau'], 'dumbbell', 'per_side_db', 'knee_isolation',
      'Giải pháp cô lập gập gối cho đùi sau cực hiệu quả ngay tại nhà khi không có máy Leg Curl.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['mach-lying-leg-curl', 'mach-seated-leg-curl', 'band-leg-curl', 'bw-sliding-leg-curl', 'bw-nordic-curl'],
      ['Nằm sấp trên ghế phẳng hoặc ghế hơi dốc lên nhẹ (dốc 15 độ càng căng tốt), hai lòng bàn chân ép chặt kẹp thân quả tạ đơn.', 'Hai tay bám chắc mép trước ghế, ép xương mu sát đệm ghế.'],
      ['Gập gối cuộn quả tạ lên về phía mông có kiểm soát.', 'Hạ chậm 3 giây đến gần duỗi thẳng gối mà vẫn kẹp chắc bàn chân.'],
      ['Ép hông dán xuống đệm ghế', 'Hai lòng bàn chân ép chặt má đĩa tạ', 'Hạ chậm 3 giây'],
      ['Chổng mông nhấc hông lên mỗi khi gập tạ.', 'Thả lỏng bàn chân làm tuột quả tạ ở cuối hiệp.'],
      ['Lót thảm cao su dưới đuôi ghế và dừng hiệp ngay khi còn dư 1–2 reps để không làm rơi tạ khỏi chân.']),

    ex('db-single-calf-raise', 'Nhón bắp chân một bên tạ đơn', 'Single-Leg Dumbbell Calf Raise', 'unilateral', ['Bắp chân'], 'dumbbell', 'per_side_db', 'calf',
      'Tập từng chân trên bậc kê giúp nhân đôi tải trọng thực tế mà chỉ cần một quả tạ đơn vừa.', '3 hiệp × 10–18 mỗi chân • nghỉ 45 giây • RIR 1–2.',
      ['strength-c-3', 'mach-standing-calf', 'mach-seated-calf', 'bw-tibialis-raise'],
      ['Đứng nửa bàn chân trước của một chân trên bục/đĩa tạ dày, tay cùng bên cầm tạ đơn, tay kia vịn tường giữ thăng bằng.', 'Móc cổ chân còn lại nhẹ nhàng phía sau.'],
      ['Hạ gót sâu hết mức xuống dưới mặt bục và dừng 1 giây để triệt tiêu phản xạ đàn hồi gân Achilles.', 'Nhón cao hết biên độ lên mũi chân cái, dừng 1 giây ở đỉnh.'],
      ['Dừng 1 giây ở vị trí giãn sâu đáy', 'Đẩy qua ức ngón chân cái', 'Không bật nhún lò xo'],
      ['Nhún nảy liên tục tốc độ cao làm gân Achilles gánh hết thay vì cơ bắp chân.', 'Gập gối ăn gian lực đẩy.'],
      ['Đảm bảo tấm kê không bị bập bênh khi đặt mép bàn chân lên.']),

    ex('db-farmers-walk', 'Đi bộ xách tạ đơn nặng (Farmer\'s Walk)', 'Dumbbell Farmer\'s Walk', 'timed', ['Core', 'Lưng', 'Vai'], 'dumbbell', 'per_side_db', 'carry',
      'Rèn toàn diện lực nắm cẳng tay, cầu vai, độ ổn định bả vai và core trong chuyển động thực tế.', '3 hiệp × 30–45 giây • nghỉ 75–90 giây • RIR 1–2.',
      ['kb-suitcase-carry', 'db-shrug', 'bb-shrug', 'outdoor-3', 'bw-plank'],
      ['Đặt cặp tạ đơn nặng hai bên chân, squat thẳng lưng nắm chặt tâm tay cầm và đứng lên.', 'Mở ngực tự nhiên, thu nhẹ vai xa tai, mắt nhìn thẳng.'],
      ['Bước đi nhanh gọn, ngắn và đều đặn trong thời gian mục tiêu mà không để tạ đập vào đùi.', 'Hết giờ, gập gối thẳng lưng đặt tạ xuống sàn an toàn.'],
      ['Đứng cao vươn đỉnh đầu lên trần', 'Bước ngắn nhanh đều để không lắc hông', 'Bóp chặt tay cầm'],
      ['Rũ thõng vai gù lưng trên và chúi cổ ra trước.', 'Bước sải quá dài làm người chao đảo hai bên.'],
      ['Dọn sạch chướng ngại vật trên lối đi và mang giày đế bằng bám sàn trước khi xách nặng.']),

    // ==================== 3. MACHINE (30) ====================
    ex('mach-chest-press', 'Đẩy ngực ngang máy', 'Seated Machine Chest Press', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'machine', 'stack', 'horizontal_push',
      'Quỹ đạo cố định cực kỳ ổn định giúp đẩy sát thất bại cơ ngực an toàn tuyệt đối mà không cần người đỡ.', '3 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 0–2.',
      ['bb-bench-press', 'strength-a-0', 'cab-chest-press', 'db-neutral-bench', 'strength-c-0'],
      ['Chỉnh chiều cao yên sao cho tay cầm ngang phần giữa/dưới ngực, đạp cần hỗ trợ (nếu có) đưa tay cầm ra trước.', 'Thu ép hai bả vai dán chặt lưng ghế.'],
      ['Hạ tay cầm chậm về ngang ngực tới khi giãn căng cơ ngực.', 'Đẩy mạnh ra trước hết tầm tay mà vẫn giữ vai ghim sát đệm.'],
      ['Tay cầm ngang ngực dưới, không ngang vai', 'Vai dán chặt lưng ghế khi đẩy', 'Hạ chậm kiểm soát tạ không chạm tháp'],
      ['Để yên ghế quá thấp làm tay cầm cao ngang cổ gây đau vai.', 'Rướn vai rời khỏi ghế ở cuối pha đẩy.'],
      ['Dùng bàn đạp chân trợ lực lúc lấy tạ và trả tạ để bảo vệ khớp vai ở vị trí giãn sâu.']),

    ex('mach-incline-press', 'Đẩy ngực trên máy', 'Incline Machine Chest Press', 'weight', ['Ngực', 'Vai', 'Tay sau'], 'machine', 'stack', 'incline_push',
      'Hội tụ đường đẩy xiên lý tưởng để vắt kiệt cơ ngực trên ở cường độ cao.', '3 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['strength-b-1', 'bb-incline-bench', 'mach-smith-incline', 'cab-low-to-high-fly'],
      ['Chỉnh yên ghế sao cho tay cầm nằm ngang vùng ngực trên / xương đòn khi ngồi tựa sát.', 'Ghim hai bả vai xuống đệm, bàn chân tì chắc sàn.'],
      ['Đẩy tay cầm vươn chéo lên trước tới gần khóa khuỷu.', 'Hạ chậm 2–3 giây về vị trí giãn ngực trên mà không thả bánh tạ va nhau.'],
      ['Khuỷu đi dưới đường cổ tay ~45 độ', 'Ngực nâng cao đón hướng đẩy', 'Kiểm soát 2–3 giây pha âm'],
      ['Chỉnh ghế quá thấp biến thành đẩy vai trước.', 'Ngửa đầu bật khỏi tựa lưng.'],
      ['Không hạ tay cầm vượt quá biên độ linh hoạt chủ động của khớp vai.']),

    ex('mach-pec-deck', 'Ép ngực máy Pec Deck', 'Pec Deck Machine Fly', 'weight', ['Ngực', 'Vai'], 'machine', 'stack', 'horizontal_push',
      'Duy trì lực căng không đổi từ vị trí mở rộng tới đỉnh khép sát hai tay mà tạ đơn không có được.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['cab-mid-fly', 'db-flat-fly', 'db-incline-fly', 'band-chest-fly'],
      ['Chỉnh yên sao cho tay cầm ngang ngực giữa; cài chốt biên độ mở vừa sức khớp vai.', 'Ngồi tựa lưng, thu bả vai, khuỷu hơi cong nhẹ.'],
      ['Dùng cơ ngực ép hai tay cầm chạm gần nhau trước ngực, giữ siết 1 giây.', 'Mở rộng tay chậm rãi về vị trí giãn ngực có kiểm soát.'],
      ['Cổ tay thấp hơn vai một chút', 'Tưởng tượng khép hai khuỷu vào nhau', 'Dừng siết 1 giây ở đỉnh'],
      ['Cài tay máy mở ra sau lưng quá sâu gây rách/căng bao khớp vai trước.', 'Nhô tròn vai ra trước khi khép.'],
      ['Khi kết thúc hiệp, trả từng bên tay máy về chốt thay vì bung hai tay đột ngột.']),

    ex('mach-smith-incline', 'Đẩy ngực trên máy Smith', 'Smith Machine Incline Bench Press', 'weight', ['Ngực', 'Vai', 'Tay sau'], 'machine', 'stack', 'incline_push',
      'Thanh trượt cố định cho phép tập trung 100% lực đẩy vào bó ngực trên với chốt móc an toàn từng nấc.', '3 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['strength-b-1', 'bb-incline-bench', 'mach-incline-press', 'cab-low-to-high-fly'],
      ['Đặt ghế dốc 30 độ cân chính giữa khung Smith sao cho khi hạ thanh đòn rơi đúng phần ngực trên sát xương đòn.', 'Cài chốt chặn an toàn hai bên ở ngay dưới tầm ngực.'],
      ['Xoay cổ tay mở móc, hạ thanh đòn chậm về sát ngực trên với khuỷu khép ~45–60 độ.', 'Đẩy mạnh lên và xoay móc chốt gọn khi xong hiệp.'],
      ['Canh vị trí ghế kỹ với hiệp đòn không trước', 'Ghim chặt bả vai suốt hiệp', 'Chốt chặn an toàn luôn bật'],
      ['Đặt ghế lệch quá xa hoặc quá gần làm khuỷu bị ép góc trái tự nhiên.', 'Nảy thanh đòn lên xương đòn.'],
      ['Luôn thử 1–2 rep thanh không để căn chuẩn điểm chạm ngực trước khi lắp tạ vì đường trượt máy cố định.']),

    ex('mach-lat-pulldown', 'Kéo xô rộng tay máy', 'Wide-Grip Lat Pulldown Machine', 'weight', ['Lưng', 'Tay trước'], 'machine', 'stack', 'vertical_pull',
      'Bài kéo dọc tiêu chuẩn tại phòng gym giúp mở rộng độ bè cơ xô với tải điều chỉnh chính xác.', '3–4 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['x-pullup', 'cab-lat-pulldown', 'mach-neutral-pulldown', 'outdoor-0', 'mach-assisted-pullup'],
      ['Chỉnh đệm đùi kẹp khít trên đùi để người không bị nhấc bổng, nắm thanh kéo rộng khoảng 1.5 lần vai.', 'Ngồi mở ngực, hơi ngả lưng nhẹ 10–15 độ cố định.'],
      ['Hạ bả vai và kéo khuỷu tay thẳng xuống hướng về hông cho tới khi thanh chạm cằm/ngực trên.', 'Thả thanh đi lên chậm tới khi vai vươn giãn hết ở đỉnh.'],
      ['Đệm đùi khóa chặt chân', 'Kéo hai khuỷu thẳng xuống sườn', 'Giãn hết xô ở đỉnh'],
      ['Kéo thanh ra sau gáy gây chèn ép đốt sống cổ và chóp xoay vai.', 'Đung đưa ngả lưng 45 độ biến thành bài row.'],
      ['Luôn kéo về phía trước ngực trên, tuyệt đối không kéo sau cổ.']),

    ex('mach-neutral-pulldown', 'Kéo xô tay cầm V hẹp', 'Neutral Close-Grip Pulldown', 'weight', ['Lưng', 'Tay trước'], 'machine', 'stack', 'vertical_pull',
      'Tay cầm trung lập cho phép khuỷu đi dọc trước thân, kéo giãn và co rút sâu các thớ xô dưới.', '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['bw-neutral-pullup', 'mach-lat-pulldown', 'cab-single-lat-row', 'outdoor-0', 'bw-chinup'],
      ['Gắn tay cầm chữ V hoặc thanh song song hẹp ngang vai, kẹp chặt đùi dưới đệm.', 'Ngồi dựng ngực cao, mắt nhìn chéo lên ròng rọc.'],
      ['Kéo tay cầm về sát xương ức dưới trong khi ép hai khuỷu sát sườn ra sau.', 'Trả tạ chậm cho hai tay vươn thẳng lên cao giãn xô.'],
      ['Nâng cao lồng ngực đón tay cầm', 'Khuỷu đi sát sườn về phía hông', 'Không gập gù vai ở đáy'],
      ['Cúi gập ngực ôm lấy tay cầm bằng tay trước.', 'Giật lưng ngả tít ra sau lấy đà.'],
      ['Rất thân thiện khớp vai và khuỷu tay hơn kiểu nắm ngửa rộng.']),

    ex('mach-chest-supported-row', 'Chèo lưng tựa ngực máy', 'Machine Chest-Supported Row', 'weight', ['Lưng', 'Vai', 'Tay trước'], 'machine', 'stack', 'horizontal_pull',
      'Đệm ngực cố định toàn thân giúp kéo kiệt sức lưng giữa và xô mà thắt lưng hoàn toàn thư giãn.', '3–4 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['x-csrow', 'cab-seated-row', 'bb-seal-row', 'strength-a-1', 'outdoor-4'],
      ['Chỉnh yên và đệm ngực sao cho ngực tựa vững và hai tay vươn tới vừa khít tay cầm.', 'Chọn tay cầm dọc (ăn xô) hoặc tay cầm ngang cao (ăn lưng trên/vai sau).'],
      ['Kéo mạnh hai khuỷu ra sau lưng, siết bả vai 1 giây ở cuối đường kéo.', 'Thả chậm 2–3 giây cho bả vai mở rộng về trước mà ngực vẫn áp đệm.'],
      ['Ngực luôn dán sát đệm tựa', 'Cho bả vai trượt giãn ở đầu rep', 'Kéo bằng khuỷu tay'],
      ['Đẩy ưỡn bụng bật ngực rời khỏi đệm để giật tạ nặng.', 'Nhún cầu vai lên mang tai.'],
      ['Bài thay thế số 1 tại phòng gym cho One-arm DB Row hoặc Barbell Row khi lưng dưới đang mỏi.']),

    ex('mach-iso-high-row', 'Kéo xô chéo từng tay máy Plate-Loaded', 'Iso-Lateral Machine High Row', 'unilateral', ['Lưng', 'Tay trước'], 'machine', 'stack', 'vertical_pull',
      'Quỹ đạo vòng cung chéo từ cao xuống thấp khớp hoàn hảo với hướng chạy tự nhiên của thớ cơ xô.', '3 hiệp × 8–12 mỗi bên • nghỉ 75–90 giây • RIR 1–2.',
      ['cab-single-lat-row', 'mach-lat-pulldown', 'strength-a-1', 'outdoor-0'],
      ['Chỉnh yên ghế cao vừa đủ để tay vươn hết lên tay cầm, tay không tập bám chắc tay vịn phụ hoặc đệm ngực.', 'Ngồi hơi xoay nhẹ lồng ngực mở đón bên đang kéo.'],
      ['Kéo khuỷu tay theo cung tròn xuống sát mào chậu / hông dưới.', 'Siết cứng cơ xô 1 giây rồi trả chậm hết tầm giãn trên cao.'],
      ['Tay nghỉ bám chặt giữ thân vững', 'Kéo khuỷu đóng sát vào hông', 'Cảm nhận xô căng từ nách xuống eo'],
      ['Lắp quá nhiều bánh tạ làm biên độ kéo bị cụt nửa chừng.', 'Nghiêng gập lườn quá đà.'],
      ['Tập từng tay một giúp đường đi khuỷu ôm sát thân tự nhiên hơn kéo hai tay cùng lúc.']),

    ex('mach-assisted-pullup', 'Kéo xà có máy trợ lực', 'Assisted Pull-Up Machine', 'weight', ['Lưng', 'Tay trước'], 'machine', 'assisted_counterweight', 'vertical_pull',
      'Đệm quỳ đối trọng giúp tập chuẩn kỹ thuật kéo xà đủ biên độ ngay cả khi chưa kéo nổi bodyweight.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['x-pullup', 'mach-lat-pulldown', 'outdoor-0', 'bw-chinup'],
      ['Chọn mức tạ trợ lực (lưu ý: tạ trên máy càng nặng thì bài càng nhẹ!), bước lên bục nắm tay xà rộng hơn vai rồi đặt hai gối lên đệm.', 'Treo thẳng người có kiểm soát, mở ngực.'],
      ['Hạ bả vai và kéo ngực lên ngang tay cầm xà.', 'Hạ chậm 2–3 giây xuống vị trí duỗi tay hoàn toàn.'],
      ['Lưu ý số kg là đối trọng hỗ trợ', 'Ngực vươn về phía xà', 'Hạ chậm không để tạ chạm cạch'],
      ['Bước cả hai chân rời khỏi đệm đột ngột khi đệm đang ở dưới thấp khiến đệm bật mạnh lên!', 'Rướn cằm gù vai ở đỉnh.'],
      ['Khi xuống máy: giữ xà đưa một chân lên bục cố định, từ từ cho đệm nâng gối còn lại lên hết hành trình rồi mới buông.']),

    ex('mach-back-extension', 'Gập duỗi lưng dưới ghế 45°', '45-Degree Back Extension', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'machine', 'stack', 'hinge',
      'Rèn khỏe chuỗi sau (mông, đùi sau, cơ dựng lưng) với áp lực nén dọc cột sống rất thấp.', '3 hiệp × 10–15 reps • nghỉ 60–90 giây • RIR 1–3.',
      ['bb-rdl', 'strength-b-0', 'bb-good-morning', 'cab-pull-through', 'band-good-morning'],
      ['Chỉnh đệm tì nằm ngay dưới nếp gấp xương chậu để khớp hông gập tự do hoàn toàn.', 'Móc gót chân chắc chắn, ôm đĩa tạ trước ngực hoặc khoanh tay, thu nhẹ cằm.'],
      ['Giữ lưng trung lập, gập tại khớp hông hạ thân xuống tới khi căng rõ đùi sau.', 'Siết chặt mông và đùi sau kéo thân lên thành một đường thẳng từ đầu tới gót.'],
      ['Đệm nằm dưới gai chậu, không tì bụng', 'Dừng khi thân thẳng hàng với chân', 'Phát lực bằng siết mông'],
      ['Ưỡn cong vút lưng lên cao quá đường thẳng ở đỉnh gây chèn ép đốt sống thắt lưng.', 'Để đệm quá cao biến thành gập cột sống bụng.'],
      ['Biến thể hơi cuộn nhẹ lưng trên và thu cằm sẽ dồn lực gần như toàn bộ vào mông và đùi sau.']),

    ex('mach-shoulder-press', 'Đẩy vai ngồi máy', 'Seated Machine Shoulder Press', 'weight', ['Vai', 'Tay sau'], 'machine', 'stack', 'vertical_push',
      'Đẩy vai an toàn tối đa để khai thác sát ngưỡng mỏi cơ mà không lo mất thăng bằng tạ qua đầu.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['strength-c-2', 'bb-seated-military-press', 'bb-overhead-press', 'db-arnold-press', 'band-overhead-press'],
      ['Chỉnh yên sao cho tay cầm ngang cằm / tai dưới; chọn tay cầm trung lập phía trước nếu muốn êm vai hơn.', 'Tựa sát lưng và đầu vào đệm, chân tì sàn.'],
      ['Đẩy tay cầm thẳng lên cao đến gần duỗi hết khuỷu.', 'Hạ có kiểm soát 2 giây về ngang tai mà bánh tạ chưa chạm nghỉ.'],
      ['Cẳng tay thẳng đứng dưới tay cầm', 'Lưng áp chặt đệm ghế', 'Dừng ngay trước khóa cứng khuỷu'],
      ['Trượt mông ra khỏi lưng ghế để ngả người thành đẩy ngực.', 'Hạ quá sâu làm bật mỏm vai ra trước.'],
      ['Ưu tiên tay cầm song song hướng vào nhau (neutral grip) nếu có tiền sử mỏi vai.']),

    ex('mach-lateral-raise', 'Bay vai ngang máy', 'Machine Lateral Raise', 'weight', ['Vai'], 'machine', 'stack', 'shoulder_isolation',
      'Đệm đặt trực tiếp lên cánh tay loại bỏ sự mỏi cổ tay/cẳng tay, cô lập thuần túy cơ vai giữa.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 0–2.',
      ['strength-a-3', 'cab-lateral-raise', 'db-leaning-lateral-raise', 'band-lateral-raise'],
      ['Chỉnh chiều cao yên để trục xoay của máy trùng đúng mỏm khớp vai của bạn.', 'Đặt mặt ngoài khuỷu/cánh tay dưới vào đệm, thả lỏng lực nắm bàn tay.'],
      ['Dẫn lực từ hai khuỷu nâng đệm lên ngang vai, giữ nửa nhịp.', 'Hạ chậm 2–3 giây dừng trước khi tạ chạm đáy tháp.'],
      ['Trục máy thẳng hàng khớp vai', 'Đẩy bằng khuỷu tay, bàn tay thả lỏng', 'Vai giữ thấp xa tai'],
      ['Nắm chặt tay cầm dùng cẳng tay gồng kéo.', 'Nhún cả cầu vai lên mỗi nhịp nâng.'],
      ['Không nâng vượt quá ngang vai nếu cảm thấy cấn mặt trên khớp vai.']),

    ex('mach-rear-delt-fly', 'Bay vai sau máy Pec Deck ngược', 'Reverse Pec Deck Rear Delt Fly', 'weight', ['Vai', 'Lưng'], 'machine', 'stack', 'shoulder_isolation',
      'Bài cô lập cơ vai sau dễ cảm nhận và ổn định bậc nhất trong phòng gym.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['strength-b-3', 'db-chest-supported-rear-fly', 'cab-rear-delt-crossover', 'cab-face-pull', 'outdoor-1'],
      ['Xoay hai tay máy về vị trí sát phía trước, ngồi quay mặt úp ngực vào đệm ghế.', 'Chỉnh yên sao cho tay cầm ngang đúng chiều cao mỏm vai, khuỷu hơi cong nhẹ.'],
      ['Vươn mở hai cánh tay sang ngang ra sau mà không ép nhíu hai bả vai sớm.', 'Dừng ngắn khi cánh tay ngang thân người rồi trả chậm về trước.'],
      ['Ngực tì yên vào đệm', 'Mở rộng cánh tay sang hai bức tường bên', 'Không ép nhíu bả vai quá mức'],
      ['Kéo tay quá sâu ra sau lưng khiến cơ thang giữa làm thay vai sau.', 'Chỉnh yên quá cao làm vai nhún lên cổ.'],
      ['Cầm hờ bằng các đầu ngón tay hoặc đẩy bằng mu bàn tay giúp ngắt lực tay sau và cầu vai rất tốt.']),

    ex('mach-preacher-curl', 'Cuốn tay trước máy Preacher', 'Machine Preacher Curl', 'weight', ['Tay trước'], 'machine', 'stack', 'elbow_flexion',
      'Cam ròng rọc duy trì lực căng đều từ đáy lên tận đỉnh co rút của bắp tay trước.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['bb-ez-preacher-curl', 'db-spider-curl', 'db-concentration-curl', 'cab-bayesian-curl', 'strength-b-4'],
      ['Chỉnh yên ghế để nách áp khít lên đỉnh đệm nghiêng, toàn bộ bắp tay sau nằm phẳng trên đệm.', 'Nắm tay cầm rộng bằng vai, cổ tay thẳng vững.'],
      ['Cuốn tay cầm lên hết tầm và siết bắp tay trước 1 giây.', 'Hạ từ từ 2–3 giây về vị trí gần duỗi thẳng khuỷu mà không thả rơi.'],
      ['Nách tì sát mép đệm không chừa khe hở', 'Mông ngồi yên trên ghế', 'Kiểm soát chặt 1/3 cuối pha hạ'],
      ['Đứng nhổm mông chồm người qua đệm để ấn gập tay cầm.', 'Duỗi sập khớp khuỷu hết cỡ dưới tải nặng.'],
      ['Luôn giữ một độ căng cơ chủ động nhỏ ở đáy thay vì treo lên dây chằng khuỷu.']),

    ex('mach-triceps-dip', 'Nhún tay sau máy ép ngồi', 'Seated Machine Dip', 'weight', ['Tay sau', 'Ngực', 'Vai'], 'machine', 'stack', 'elbow_extension',
      'Mô phỏng động tác xà kép nhưng ngồi cố định có đai giữ đùi giúp dồn tải an toàn vào tay sau.', '3 hiệp × 8–15 reps • nghỉ 60–90 giây • RIR 1–2.',
      ['x-dip', 'mach-assisted-dip', 'cab-rope-pushdown', 'bb-close-grip-bench', 'bw-bench-dip'],
      ['Ngồi tựa sát lưng vào ghế, gài đệm giữ đùi (nếu mức tạ nặng hơn cân nặng cơ thể), nắm tay cầm.', 'Thu hạ vai xuống xa tai, khép khuỷu gần sườn.'],
      ['Đẩy mạnh tay cầm thẳng xuống dưới đến khi khuỷu duỗi hoàn toàn.', 'Cho tay cầm đi lên có kiểm soát tới khi cẳng tay song song sàn (khoảng 90 độ).'],
      ['Hạ vai thấp suốt cả hiệp', 'Khuỷu khép dọc thân', 'Không để vai bị đẩy trồi lên tai'],
      ['Cho tay cầm đi lên quá cao làm mỏm vai trồi sát cổ gây đau chóp xoay.', 'Xoè rộng khuỷu sang hai bên.'],
      ['Dừng pha âm ngay khi khuỷu đạt ~90 độ để giữ an toàn tuyệt đối cho mặt trước khớp vai.']),

    ex('mach-assisted-dip', 'Xà kép có máy trợ lực', 'Assisted Dip Machine', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'machine', 'assisted_counterweight', 'horizontal_push',
      'Giúp luyện xà kép đúng biên độ cho ngực dưới và tay sau với mức hỗ trợ giảm dần theo tuần.', '3 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['x-dip', 'mach-triceps-dip', 'bb-decline-bench', 'mach-chest-press'],
      ['Chọn mức đối trọng phù hợp, nắm chắc hai thanh xà kép và đặt hai đầu gối lên đệm trợ lực.', 'Đẩy thẳng tay giữ vai hạ thấp, hơi nghiêng thân về trước 15–20 độ để ăn ngực.'],
      ['Hạ người chậm xuống cho tới khi bắp tay gần song song mặt đất.', 'Đẩy mạnh thân thẳng lên về vị trí đầu.'],
      ['Hơi đổ thân nhẹ về trước ăn ngực dưới', 'Giữ thẳng thân hơn nếu ưu tiên tay sau', 'Vai luôn ép xa tai'],
      ['Hạ sâu quá tầm linh hoạt khớp vai.', 'Nhấc cả hai gối rời đệm khi đệm đang bị nén dưới thấp.'],
      ['Trả đệm trợ lực lên hết hành trình bằng một chân trước khi bước hoàn toàn khỏi máy.']),

    ex('mach-leg-press', 'Đạp đùi máy 45° (Leg Press)', '45-Degree Leg Press', 'weight', ['Đùi trước', 'Mông'], 'machine', 'stack', 'squat',
      'Tải nặng khổng lồ cho đùi trước và mông mà không gây mỏi lưng trên hay thắt lưng.', '3–4 hiệp × 8–15 reps • nghỉ 120–150 giây • RIR 1–2.',
      ['mach-hack-squat', 'bb-back-squat', 'strength-a-2', 'mach-pendulum-squat', 'mach-single-leg-press'],
      ['Ngồi dán chặt mông và thắt lưng vào góc ghế, đặt hai bàn chân rộng bằng vai lên bàn đạp (đặt thấp hơn ăn đùi trước, cao hơn ăn mông).', 'Đạp nhấc bàn đạp, gạt mở hai chốt khóa an toàn và nắm chắc hai tay vịn bên hông ghế.'],
      ['Hạ bàn đạp chậm xuống sâu hết mức mà mông và xương cùng VẪN dán chặt trên đệm ghế.', 'Đạp mạnh qua toàn bàn chân lên gần thẳng chân (TUYỆT ĐỐI không khóa ưỡn ngược khớp gối!).'],
      ['Kéo chặt tay vịn ghim mông dính ghế', 'Gối mở thẳng theo mũi chân', 'Không bao giờ khóa cứng sập gối ở đỉnh!'],
      ['Hạ quá sâu làm mông cuộn nhấc khỏi ghế gây thoát vị đĩa đệm dưới tải lớn.', 'Dùng hai tay đẩy lên đầu gối ăn gian và khóa ngược gối ở đỉnh.'],
      ['Luôn cài chốt chặn đáy của máy và gạt khóa hai bên hoàn tất rồi mới thả lỏng chân!']),

    ex('mach-single-leg-press', 'Đạp đùi từng chân máy Leg Press', 'Single-Leg Machine Press', 'unilateral', ['Đùi trước', 'Mông'], 'machine', 'stack', 'squat',
      'Sửa lệch cơ hai chân với độ ổn định cao hơn nhiều so với Split Squat tự do.', '3 hiệp × 10–12 mỗi chân • nghỉ 75–90 giây • RIR 1–2.',
      ['strength-c-1', 'strength-b-2', 'mach-leg-press', 'db-step-up'],
      ['Ngồi sâu sát hông vào góc ghế Leg Press, đặt một bàn chân hơi chếch ra ngoài tâm thẳng hàng với khớp hông cùng bên.', 'Chân không tập đặt vững dưới sàn để cố định xương chậu không nghiêng.'],
      ['Hạ bàn đạp xuống sâu kiểm soát sao cho gối đi thẳng về phía vai cùng bên.', 'Đạp mạnh qua giữa bàn chân đẩy lên gần duỗi hết gối.'],
      ['Chân nghỉ chống sàn giữ chậu cân bằng', 'Gối đi thẳng hàng mũi chân', 'Bắt đầu từ chân yếu hơn trước'],
      ['Để gối lắc sụp vào trong khi đẩy nặng.', 'Làm chân khỏe nhiều reps hơn chân yếu gây thêm lệch.'],
      ['Số reps chân yếu làm được bao nhiêu thì chân khỏe làm đúng bấy nhiêu để cân bằng hai bên.']),

    ex('mach-hack-squat', 'Gánh đùi máy Hack Squat', 'Machine Hack Squat', 'weight', ['Đùi trước', 'Mông'], 'machine', 'stack', 'squat',
      'Tựa lưng trên xe trượt nghiêng cho phép gối vươn xa qua mũi chân để phát triển tối đa cơ đùi trước.', '3–4 hiệp × 8–12 reps • nghỉ 120–150 giây • RIR 1–2.',
      ['mach-pendulum-squat', 'mach-leg-press', 'bb-front-squat', 'bb-back-squat', 'strength-a-2'],
      ['Luồn vai vào dưới đệm, dán sát toàn bộ lưng và mông vào mặt tựa của máy.', 'Đặt hai bàn chân ở nửa dưới bàn đạp rộng bằng vai, mở chốt khóa hai bên.'],
      ['Hạ xe trượt chậm xuống sâu hết biên độ tới khi bắp chân gần chạm đùi sau mà gót vẫn dính bàn đạp.', 'Đạp mạnh cả bàn chân đẩy thẳng lên không khóa cứng gối.'],
      ['Lưng và mông dán chặt mặt tựa suốt hiệp', 'Đặt chân thấp vừa đủ để gót không nhấc', 'Xuống sâu hết biên độ kiểm soát'],
      ['Nhấc gót chân ở đáy gây tải lớn lên gân bánh chè.', 'Nhấc mông tách khỏi đệm tựa để bật người ở đáy.'],
      ['Luôn kiểm tra thanh chặn đáy của máy Hack Squat trước khi vào hiệp nặng.']),

    ex('mach-pendulum-squat', 'Gánh đùi máy Pendulum Squat', 'Pendulum Squat Machine', 'weight', ['Đùi trước', 'Mông'], 'machine', 'stack', 'squat',
      'Quỹ đạo cung tròn con lắc tự động giảm tải điểm kẹt và kéo giãn sâu đùi trước cực êm lưng.', '3 hiệp × 8–12 reps • nghỉ 120 giây • RIR 1–2.',
      ['mach-hack-squat', 'mach-leg-press', 'bb-front-squat', 'strength-a-2'],
      ['Đặt vai dưới đệm, ép sát hông vào góc tựa, đặt hai chân ở vị trí giữa/thấp trên bàn đạp.', 'Nắm chặt tay cầm giữ thân cố định và nhả chốt an toàn.'],
      ['Hạ người chậm 3 giây xuống sâu tận đáy hành trình.', 'Đạp dứt khoát đẩy cánh tay đòn lên gần hết biên độ.'],
      ['Ghim chặt hông vào đệm', 'Tận dụng trọn biên độ sâu ở đáy', 'Không cần tạ nhiều đĩa vẫn cực nặng'],
      ['Lắp tạ quá nặng ngay buổi đầu do chưa quen đòn bẩy máy Pendulum.', 'Bật nảy mạnh ở đáy.'],
      ['Khởi động bằng máy không lắp tạ trước để làm quen quỹ đạo cung tròn đặc thù.']),

    ex('mach-smith-squat', 'Gánh đùi máy Smith', 'Smith Machine Squat', 'weight', ['Đùi trước', 'Mông'], 'machine', 'stack', 'squat',
      'Đặt chân hơi nhích ra trước thanh trượt giúp giữ lưng thẳng đứng tối ưu cho đùi trước và mông.', '3 hiệp × 8–12 reps • nghỉ 120 giây • RIR 1–2.',
      ['mach-hack-squat', 'bb-back-squat', 'mach-leg-press', 'strength-a-2'],
      ['Đặt thanh trượt lên cầu vai, bước hai bàn chân nhích ra trước thanh đòn khoảng 10–20cm.', 'Cài hai móc chặn an toàn ngay dưới độ sâu đáy squat của bạn.'],
      ['Xoay mở móc, hạ hông thẳng xuống theo đường trượt tới khi đùi dưới song song sàn.', 'Đạp sàn đẩy thẳng lên và xoay khóa móc chắc chắn khi xong hiệp.'],
      ['Chân nhích nhẹ ra trước thanh đòn', 'Tựa nhẹ lưng vào đường trượt ổn định', 'Hít sâu gồng bụng mỗi rep'],
      ['Đặt chân thẳng ngay dưới đòn như squat tự do dễ làm kẹt hông trên đường trượt thẳng.', 'Cuộn gập xương cụt quá mức ở đáy.'],
      ['Nếu trượt chân, xoay cổ tay móc ngay thanh đòn vào nấc gần nhất trên trụ đứng.']),

    ex('mach-smith-split-squat', 'Tấn tách chân một bên máy Smith', 'Smith Machine Bulgarian Split Squat', 'unilateral', ['Đùi trước', 'Mông'], 'machine', 'stack', 'lunge',
      'Loại bỏ yếu tố chao đảo thăng bằng của Bulgarian Split Squat để tập trung 100% vào tăng cơ chân đơn.', '3 hiệp × 8–12 mỗi chân • nghỉ 75–90 giây • RIR 1–2.',
      ['strength-c-1', 'mach-single-leg-press', 'strength-b-2', 'db-step-up'],
      ['Đặt ghế nhỏ phía sau khung Smith, gánh đòn trên cầu vai và móc mu bàn chân sau lên mặt ghế.', 'Đặt bàn chân trước sao cho khi hạ xuống gối ở ngay trên hoặc hơi vượt mũi chân.'],
      ['Hạ thẳng người xuống tới khi gối sau gần chạm sàn.', 'Đạp mạnh chân trước đẩy thanh đòn đi thẳng lên.'],
      ['Đánh dấu vị trí bàn chân trước để hai bên đều nhau', '90% trọng lượng đặt trên chân trước', 'Chân sau chỉ móc hờ không gồng đạp'],
      ['Đặt ghế quá cao làm căng cứng cơ gập hông chân sau.', 'Đứng chân trước quá xa biến thành bài căng háng.'],
      ['Cài chốt an toàn của máy Smith ngang hông thấp để có thể hạ đòn xuống bất cứ lúc nào.']),

    ex('mach-leg-extension', 'Đá đùi trước máy (Leg Extension)', 'Seated Leg Extension Machine', 'weight', ['Đùi trước'], 'machine', 'stack', 'knee_isolation',
      'Bài duy nhất tải trực tiếp cơ thẳng đùi (rectus femoris) ở vị trí co rút tối đa khi hông đang gập.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 0–2.',
      ['bw-sissy-squat', 'mach-hack-squat', 'strength-a-2', 'bw-wall-sit'],
      ['Chỉnh lưng ghế sao cho khoeo gối tì vừa khít mép ghế và trùng với trục xoay máy; đặt đệm lăn trên cổ chân trước.', 'Nắm chặt hai tay vịn bên hông kéo ghim mông dán xuống yên.'],
      ['Duỗi gối đá đệm lăn lên hết biên độ và giữ siết cứng đùi trước 1 giây ở đỉnh.', 'Hạ chậm 2–3 giây xuống vị trí giãn sâu dưới ghế.'],
      ['Kéo tay vịn ghim chặt mông xuống ghế', 'Giữ đỉnh duỗi thẳng 1 giây', 'Móc nhẹ mũi chân lên (dorsiflexion)'],
      ['Quăng giật đệm lăn bằng đà làm tạ bay hẫng ở đỉnh.', 'Nhổm mông khỏi yên ghế.'],
      ['Nếu khớp bánh chè nhạy cảm, để bài này ở cuối buổi chân khi khớp đã nóng kỹ và dùng rep cao 12–20.']),

    ex('mach-seated-leg-curl', 'Gập đùi sau ngồi máy', 'Seated Leg Curl Machine', 'weight', ['Đùi sau'], 'machine', 'stack', 'knee_isolation',
      'Tư thế ngồi gập hông kéo giãn đầu trên gân kheo giúp kích thích phì đại cơ đùi sau vượt trội hơn dạng nằm.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 0–2.',
      ['mach-lying-leg-curl', 'db-leg-curl', 'band-leg-curl', 'bb-rdl', 'bw-nordic-curl'],
      ['Chỉnh lưng ghế để trục xoay ngang khớp gối, đặt đệm gót ngay phía trên gót chân sau.', 'Ép chặt thanh khóa đùi trên xuống sát đùi để người không thể nhổm lên!'],
      ['Gập gối kéo mạnh đệm gót xuống sâu hết mức dưới ghế, dừng nửa giây.', 'Cho chân duỗi lên chậm 2–3 giây tới vị trí căng gân kheo.'],
      ['Khóa chặt đệm đùi không chừa độ rơ', 'Hơi nghiêng thân về trước để tăng giãn đùi sau', 'Móc mũi chân lên ống quyển'],
      ['Để thanh chặn đùi lỏng lẻo khiến đầu gối nhấc bật lên khi gập.', 'Thả chân bật mạnh về vị trí đầu.'],
      ['Không cài vị trí khởi điểm duỗi quá mức nếu khoeo gối sau bị căng rát.']),

    ex('mach-lying-leg-curl', 'Gập đùi sau nằm sấp máy', 'Lying Leg Curl Machine', 'weight', ['Đùi sau'], 'machine', 'stack', 'knee_isolation',
      'Cô lập chức năng gập gối của cơ đùi sau ở tư thế duỗi hông cổ điển, tạo cảm giác bơm cơ cực rõ.', '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['mach-seated-leg-curl', 'db-leg-curl', 'band-leg-curl', 'bw-sliding-leg-curl'],
      ['Nằm sấp trên đệm góc gập sao cho đầu gối vừa nhô nhẹ khỏi mép đệm, đệm lăn đặt sau cổ chân dưới bắp chân.', 'Nắm tay vịn, ép xương mu và hông dán xuống đệm.'],
      ['Gập gối cuộn đệm lăn lên gần chạm mông mà hông không nhấc khỏi đệm.', 'Hạ chậm 2–3 giây về vị trí gần duỗi thẳng chân.'],
      ['Ép chặt hông xuống ghế suốt hiệp', 'Cuộn gót hết biên độ kiểm soát', 'Hạ chậm 3 giây'],
      ['Chổng mông nhấc hông lên để ăn gian lực kéo ở nửa trên.', 'Chọn tạ quá nặng chỉ nhích được nửa đường.'],
      ['Duỗi thẳng mũi chân nhẹ (plantarflex) nếu hay bị chuột rút bắp chân khi gập nặng.']),

    ex('mach-hip-thrust', 'Đẩy hông máy chuyên dụng', 'Machine Hip Thrust', 'weight', ['Mông', 'Đùi sau'], 'machine', 'stack', 'hinge',
      'Đai hông bọc êm và chốt mở nhanh giúp tập Hip Thrust nặng cực tiện mà không mất công lăn thanh đòn.', '3–4 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['bb-hip-thrust', 'db-hip-thrust', 'cab-pull-through', 'bw-single-glute-bridge'],
      ['Ngồi tựa bả vai lên đệm lưng, cài đai mềm hoặc đệm ngang khít qua vùng xương chậu.', 'Đặt hai bàn chân vững trên bàn đạp rộng bằng vai, mở chốt an toàn.'],
      ['Đạp mạnh gót chân đẩy hông lên cao tối đa, cuộn nhẹ xương chậu siết mông 1–2 giây.', 'Hạ hông chậm xuống sâu dưới kiểm soát.'],
      ['Thu cằm nhìn về phía đầu gối', 'Siết mông tối đa ở đỉnh 1–2 giây', 'Hạ sâu mở giãn cơ mông'],
      ['Ưỡn cong thắt lưng ở đỉnh thay vì khóa khớp hông.', 'Đẩy bằng mũi chân làm mỏi đùi trước.'],
      ['Đảm bảo chốt khóa hai bên đã gài chắc trước khi tháo đai hông bước ra.']),

    ex('mach-hip-abduction', 'Mở hông mông ngang máy (Abduction)', 'Seated Hip Abduction Machine', 'weight', ['Mông'], 'machine', 'stack', 'hip_isolation',
      'Cô lập trực tiếp cơ mông nhỡ và mông bé (upper/side glutes) giúp giữ ổn định khung chậu khi squat và chạy.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['band-lateral-walk', 'cab-glute-kickback', 'db-single-leg-rdl', 'mob-90-90-hip'],
      ['Ngồi vào máy đặt mặt ngoài hai đùi sát gối tì vào đệm, chỉnh chốt khép gần nhau vừa phải.', 'Ngồi thẳng tựa lưng hoặc hơi nghiêng nhẹ thân về trước nắm khung máy.'],
      ['Đẩy mở hai đầu gối sang hai bên rộng hết mức, giữ 1 giây ở đỉnh.', 'Khép chậm 2–3 giây về vị trí đầu không để tạ va chạm.'],
      ['Đẩy từ đầu gối sang ngang', 'Giữ siết mông trên 1 giây ở đỉnh', 'Hông ngồi cố định trên yên'],
      ['Đung đưa quăng thân người lấy đà bung chân.', 'Nhấc bàn chân rời khỏi chỗ gác chân của máy.'],
      ['Bài rất tốt làm ở đầu hoặc cuối buổi chân để giảm nguy cơ đau dải chậu chày và gối.']),

    ex('mach-hip-adduction', 'Khép đùi trong máy (Adduction)', 'Seated Hip Adduction Machine', 'weight', ['Đùi trước', 'Mông'], 'machine', 'stack', 'hip_isolation',
      'Tăng sức mạnh nhóm cơ khép đùi trong (adductors) — động cơ phụ cực lớn hỗ trợ thoát đáy Squat.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['db-sumo-squat', 'bw-copenhagen-plank', 'bb-sumo-deadlift', 'mob-cossack-squat'],
      ['Ngồi tựa sát lưng, đặt mặt trong hai đùi vào đệm và mở chốt sang biên độ giãn vừa phải không căng rát háng.', 'Nắm chắc tay vịn hai bên yên ghế.'],
      ['Ép khép hai đùi chạm sát nhau có kiểm soát, giữ 1 giây.', 'Cho hai chân mở chậm 3 giây về biên độ giãn đã cài.'],
      ['Mở biên độ tăng dần từ hiệp khởi động', 'Hạ mở chân thật chậm 3 giây', 'Lưng tựa yên không nhổm'],
      ['Cài biên độ mở tối đa ngay hiệp đầu khi háng còn nguội dễ gây căng rách cơ khép!', 'Thả bung hai chân nhanh ở pha âm.'],
      ['Luôn làm 1 hiệp nhẹ biên độ vừa trước khi nới thêm 1 nấc mở háng.']),

    ex('mach-standing-calf', 'Nhón bắp chân đứng máy', 'Standing Machine Calf Raise', 'weight', ['Bắp chân'], 'machine', 'stack', 'calf',
      'Tư thế gối duỗi thẳng kéo giãn tối đa hai đầu cơ bụng chân (gastrocnemius) cho độ lớn bắp chân.', '3–4 hiệp × 10–15 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['strength-c-3', 'db-single-calf-raise', 'mach-seated-calf', 'bw-tibialis-raise'],
      ['Đặt hai vai dưới đệm máy, đặt 1/3 trước bàn chân lên bậc kê và đứng thẳng người mở khóa gối rất nhẹ.', 'Giữ hông thẳng hàng vai và cổ chân.'],
      ['Hạ sâu hai gót xuống dưới bậc kê và dừng tĩnh 1–2 giây ở vị trí căng đáy.', 'Nhón thẳng lên cao hết mức qua ức ngón chân cái, dừng 1 giây ở đỉnh.'],
      ['Gối giữ thẳng (không khóa ưỡn cứng)', 'Dừng 1–2 giây ở đáy giãn sâu', 'Lên cao hết biên độ cổ chân'],
      ['Nhún gập đầu gối để đẩy vai thay cho cổ chân.', 'Bật nảy nhanh ở đáy không dừng nhịp.'],
      ['Vị trí giãn căng ở nửa dưới biên độ chính là phần kích thích tăng cơ bắp chân mạnh nhất — đừng cắt bớt!']),

    ex('mach-seated-calf', 'Nhón bắp chân ngồi máy', 'Seated Machine Calf Raise', 'weight', ['Bắp chân'], 'machine', 'stack', 'calf',
      'Gối gập 90 độ làm chùng cơ bụng chân để dồn tải trực tiếp vào cơ dép (soleus) nằm sâu bên dưới.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['mach-standing-calf', 'strength-c-3', 'db-single-calf-raise', 'bw-tibialis-raise'],
      ['Ngồi đặt nửa trước bàn chân lên thanh kê, điều chỉnh đệm đùi ép khít ngay phía trên đầu gối.', 'Nhón nhẹ nhấc tạ rồi gạt mở thanh chống an toàn.'],
      ['Hạ gót chân sâu hết mức xuống dưới và dừng 1 giây.', 'Nhón cao tối đa và siết 1 giây ở đỉnh trước khi hạ chậm.'],
      ['Đệm đặt sát trên gối, không đặt giữa đùi', 'Dừng rõ 1 giây ở đáy', 'Nhịp chậm kiểm soát'],
      ['Nảy tạ liên hồi 30 cái ngắn ngủn.', 'Lật nghiêng bàn chân dồn lực ra ngón út.'],
      ['Gạt thanh đỡ vào khớp hoàn toàn trước khi thả gót chân nghỉ cuối hiệp.']),

    // ==================== 4. CABLE (24) ====================
    ex('cab-mid-fly', 'Ép ngực ngang cáp đôi', 'Mid-Pulley Cable Crossover', 'weight', ['Ngực', 'Vai'], 'cable', 'stack', 'horizontal_push',
      'Dây cáp giữ lực kéo ngang liên tục ngay cả khi hai bàn tay đã khép chạm nhau trước ngực.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['mach-pec-deck', 'db-flat-fly', 'cab-high-to-low-fly', 'band-chest-fly'],
      ['Chỉnh hai ròng rọc ngang tầm ngực/vai, nắm tay cầm bước nhẹ một chân lên trước tạo thế đứng vững.', 'Mở ngực, thu bả vai và giữ khuỷu hơi cong cố định.'],
      ['Khép vòng hai cánh tay ra trước ngực cho hai cổ tay gặp nhau ngang xương ức, giữ siết 1 giây.', 'Mở rộng tay chậm rãi về vị trí căng ngực ngang thân.'],
      ['Bước chân trước chân sau giữ thân tĩnh', 'Tưởng tượng ép hai mặt trong khuỷu lại', 'Dừng 1 giây ở điểm khép'],
      ['Bước quá xa ra trước khiến cáp kéo giật tay quá sâu ra sau vai.', 'Đẩy gập khuỷu biến thành Cable Press.'],
      ['Khi lấy và trả cáp, bước lùi về giữa khung ròng rọc rồi thả từng bên một an toàn.']),

    ex('cab-low-to-high-fly', 'Ép ngực trên kéo cáp từ thấp lên cao', 'Low-to-High Cable Fly', 'weight', ['Ngực', 'Vai'], 'cable', 'stack', 'incline_push',
      'Đường kéo vát từ dưới lên khớp chính xác hướng chạy xiên lên của bó sợi cơ ngực trên.', '3 hiệp × 12–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['db-incline-fly', 'strength-b-1', 'mach-incline-press', 'bb-incline-bench'],
      ['Hạ hai ròng rọc xuống thấp ngang bắp chân/gối, nắm hai tay cầm bước ra trước một bước nhỏ.', 'Xoay lòng bàn tay hướng chéo lên trước, ngực ưỡn cao.'],
      ['Vòng hai cánh tay khép từ dưới lên gặp nhau ở tầm ngang cằm / ngực trên.', 'Hạ chậm theo đúng đường cung xuống dưới mà giữ vai ép thấp.'],
      ['Bả vai ép xuống, ngực mở cao', 'Hai bàn tay gặp nhau ngang xương đòn', 'Không cuốn gập bắp tay trước'],
      ['Cuộn khuỷu thành bài Biceps Curl hai bên.', 'Nhún vai và ngả lưng ra sau giật cáp.'],
      ['Chọn tạ vừa phải để cảm nhận rõ rãnh ngực trên co thắt mà vai trước không mỏi rát.']),

    ex('cab-high-to-low-fly', 'Ép ngực dưới kéo cáp từ cao xuống thấp', 'High-to-Low Cable Fly', 'weight', ['Ngực', 'Tay sau'], 'cable', 'stack', 'horizontal_push',
      'Góc kéo từ ròng rọc cao xuống trước bụng dưới nhấn sâu vào bó ngực dưới và rìa ngoài ngực.', '3 hiệp × 12–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['x-dip', 'mach-pec-deck', 'cab-mid-fly', 'bb-decline-bench', 'band-chest-fly'],
      ['Đặt hai ròng rọc ở nấc cao trên đầu, nắm tay cầm bước lên nửa bước và hơi nghiêng thân nhẹ 15–20 độ.', 'Thu bả vai, khuỷu mở nhẹ hướng lên chếch ngang.'],
      ['Ép hai tay theo vòng cung xuống gặp nhau trước hông/bụng dưới, siết cứng ngực 1 giây.', 'Mở tay lên chậm tới khi ngực giãn căng dễ chịu.'],
      ['Hơi nghiêng thân nhẹ cố định', 'Ép xuống trước bụng dưới', 'Giữ bả vai ổn định không đổ chồm'],
      ['Gập cả bụng chúi người xuống đè tạ.', 'Để tay bị giật bổng quá cao ở pha trả tạ.'],
      ['Rất phù hợp thay thế Dips khi khớp vai không thoải mái với xà kép nặng.']),

    ex('cab-chest-press', 'Đẩy ngực ngồi hoặc đứng với cáp', 'Seated Cable Chest Press', 'weight', ['Ngực', 'Tay sau', 'Vai'], 'cable', 'stack', 'horizontal_push',
      'Kết hợp biên độ tự do của tạ đơn với lực căng ngang hội tụ liên tục của dây cáp.', '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['mach-chest-press', 'strength-a-0', 'bb-bench-press', 'band-chest-press'],
      ['Dựng ghế tựa ~75–80 độ giữa khung cáp đôi, chỉnh ròng rọc ngang ngực giữa.', 'Cầm hai tay nắm đưa ra trước ngực, ép chặt bả vai vào lưng ghế.'],
      ['Hạ khuỷu mở ~45 độ về ngang sườn ngực dưới kiểm soát.', 'Đẩy hai tay hội tụ vào nhau phía trước ngực và siết 1 nhịp.'],
      ['Dùng ghế tựa lưng để đẩy nặng gấp đôi đứng không tựa', 'Cẳng tay trùng đúng hướng dây cáp', 'Hội tụ nhẹ ở đỉnh'],
      ['Chỉnh ròng rọc quá cao hoặc quá thấp làm dây cáp cọ xát vào cánh tay.', 'Không có ghế tựa làm phải gồng chân chống ngã thay vì đẩy ngực.'],
      ['Đặt ghế tựa chắc chắn giữa trạm cáp giúp bài này trở thành một trong những bài ngực tốt nhất phòng gym.']),

    ex('cab-seated-row', 'Ngồi kéo cáp lưng giữa (Seated Cable Row)', 'Seated Neutral-Grip Cable Row', 'weight', ['Lưng', 'Tay trước'], 'cable', 'stack', 'horizontal_pull',
      'Bài kéo ngang kinh điển tại phòng gym cho cả xô và toàn bộ cơ lưng giữa.', '3–4 hiệp × 8–12 reps • nghỉ 90 giây • RIR 1–2.',
      ['mach-chest-supported-row', 'x-csrow', 'strength-a-1', 'outdoor-4', 'band-seated-row'],
      ['Ngồi đặt hai bàn chân lên bàn đạp với gối hơi cong ~20 độ, nắm tay cầm chữ V kéo người ngồi thẳng lưng.', 'Mở ngực, hạ vai xa tai, brace nhẹ vùng bụng.'],
      ['Kéo tay cầm về sát bụng dưới, ép hai khuỷu ra sau và siết bả vai 1 giây.', 'Duỗi tay trả tạ chậm và cho phép bả vai vươn nhẹ về trước (mà thắt lưng vẫn giữ trung lập).'],
      ['Gối chùng nhẹ cố định', 'Kéo về rốn, ngực vươn cao', 'Vươn bả vai ở đầu nhưng không gập còng thắt lưng'],
      ['Quăng ngả người ra sau 45 độ như chèo thuyền đua làm thắt lưng chịu trận.', 'Nhún vai kéo tay cầm lên cao tận ngực.'],
      ['Khi đặt tạ xuống kết thúc hiệp, gập gối bước lại gần ròng rọc thay vì vươn cong lưng dưới tải nặng.']),

    ex('cab-wide-row', 'Ngồi kéo cáp tay rộng ăn lưng trên', 'Wide-Grip Seated Cable Row', 'weight', ['Lưng', 'Vai', 'Tay trước'], 'cable', 'stack', 'horizontal_pull',
      'Dùng thanh kéo rộng đưa khuỷu mở ngang ~60 độ đánh trực diện vào cơ trám, thang giữa và vai sau.', '3 hiệp × 10–15 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['db-helms-row', 'mach-chest-supported-row', 'cab-face-pull', 'x-csrow'],
      ['Gắn thanh kéo dài (hoặc thanh Mag-grip rộng), ngồi đặt chân vững, nắm rộng khoảng 1.5 lần vai.', 'Ngồi dựng thẳng thân, mắt nhìn ngang.'],
      ['Kéo thanh ngang về phía xương ức dưới với hai khuỷu mở sang ngang ~60 độ.', 'Ép nhíu chặt hai bả vai 1 giây rồi trả chậm cho bả vai mở rộng hết biên độ.'],
      ['Kéo về ức dưới chứ không phải rốn', 'Khuỷu mở 60 độ thẳng hàng cáp', 'Ép nhíu hai bả vai vào cột sống'],
      ['Khép chặt khuỷu vào sườn làm biến về bài xô.', 'Rướn cổ đón thanh kéo.'],
      ['Chọn tạ nhẹ hơn tay cầm chữ V hẹp khoảng 15–20% để giữ trọn biên độ khép bả vai.']),

    ex('cab-single-lat-row', 'Quỳ kéo cáp một tay ăn xô (Single-Arm Lat Row)', 'Half-Kneeling Single-Arm Cable Row', 'unilateral', ['Lưng', 'Tay trước'], 'cable', 'stack', 'vertical_pull',
      'Chỉnh ròng rọc cao trước mặt và quỳ một gối tạo đường kéo chéo tối ưu tuyệt đối cho từng bên xô.', '3 hiệp × 8–12 mỗi bên • nghỉ 60–75 giây • RIR 1–2.',
      ['mach-iso-high-row', 'strength-a-1', 'outdoor-0', 'mach-neutral-pulldown'],
      ['Đặt ròng rọc ở mức cao ngang đầu/vai, quỳ một gối xuống thảm (chân đối diện tay kéo bước lên trước).', 'Vươn thẳng tay cầm tay nắm D sao cho cánh tay thẳng một đường với sợi cáp.'],
      ['Kéo khuỷu tay chéo xuống và đóng sát vào mạn sườn/hông cùng bên.', 'Dừng 1 giây cảm nhận thớ xô dưới co cứng rồi thả vươn chậm theo hướng cáp.'],
      ['Cánh tay và dây cáp tạo thành 1 đường thẳng', 'Đóng khuỷu sát xuống mào chậu', 'Không kéo vượt quá sâu ra sau lưng'],
      ['Kéo giật khuỷu tuột ra sau thân quá xa làm đầu xương cánh tay trượt ra trước.', 'Xoay vặn cả thắt lưng.'],
      ['Dừng ngay khi khuỷu chạm ngang đường thân người là điểm cơ xô co cực đại và êm vai nhất.']),

    ex('cab-straight-arm-pulldown', 'Kéo xô thẳng tay với cáp', 'Cable Straight-Arm Lat Pulldown', 'weight', ['Lưng'], 'cable', 'stack', 'vertical_pull',
      'Cô lập thuần túy cơ xô mà tay trước hoàn toàn không tham gia — bài khởi động cảm nhận xô hoặc kết liễu cuối buổi cực đỉnh.', '3 hiệp × 12–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['outdoor-2', 'db-pullover', 'mach-lat-pulldown', 'outdoor-0'],
      ['Gắn dây thừng hoặc thanh ngang lên ròng rọc cao, bước lùi 2 bước và gập hông nghiêng thân ~30–45 độ.', 'Tay gần thẳng (khuỷu mở khóa nhẹ 15 độ cố định), vai ép xuống.'],
      ['Quét hai cánh tay theo cung tròn rộng xuống chạm đùi (hoặc tách dây thừng qua hai bên hông).', 'Siết xô 1 giây rồi cho cáp nâng tay lên cao tới ngang tai mà thân vẫn giữ nguyên.'],
      ['Tay dài như hai mái chèo không gập khuỷu', 'Ép nách đè cáp về phía đùi', 'Cảm nhận xô căng giãn ở đỉnh'],
      ['Gập duỗi khuỷu biến bài thành đẩy tay sau (Triceps Pushdown).', 'Đứng quá thẳng làm mất lực căng nửa trên biên độ.'],
      ['Dùng dây thừng dài giúp cổ tay xoay tự nhiên và kéo qua hông được thêm 5–10cm biên độ.']),

    ex('cab-lat-pulldown', 'Kéo xô rộng tay ròng rọc cáp', 'Cable Wide-Grip Lat Pulldown', 'weight', ['Lưng', 'Tay trước'], 'cable', 'stack', 'vertical_pull',
      'Biến thể kéo xô trên trạm ròng rọc cáp tự do hoặc quỳ sàn khi máy Lat Pulldown đang bận.', '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['mach-lat-pulldown', 'x-pullup', 'outdoor-0', 'mach-neutral-pulldown'],
      ['Gắn thanh dài vào ròng rọc cao nhất, quỳ hai gối trên đệm mút hoặc ngồi ghế thấp cố định.', 'Nắm rộng ~1.5 lần vai, mở ngực nhìn chéo lên.'],
      ['Hạ xương bả vai và kéo thanh xuống ngang cằm / xương đòn.', 'Trả thanh lên từ từ hết tầm vươn của vai.'],
      ['Mở ngực cao đón thanh kéo', 'Khuỷu hướng thẳng xuống sàn', 'Kiểm soát 2 giây pha lên'],
      ['Nếu tạ nặng hơn cân nặng cơ thể mà không có đệm đùi sẽ bị cáp nhấc bổng người.', 'Cúi đầu kéo thanh sau gáy.'],
      ['Nếu tập mức tạ lớn trên trạm cáp tự do, có thể đặt quả tạ đơn nặng đè hờ qua đùi hoặc chuyển sang kéo 1 tay.']),

    ex('cab-lateral-raise', 'Bay vai ngang một tay với cáp', 'Single-Arm Cable Lateral Raise', 'unilateral', ['Vai'], 'cable', 'stack', 'shoulder_isolation',
      'Ròng rọc đặt ngang cổ tay tạo lực căng tối đa ngay ở vị trí giãn đầu biên độ — bài số 1 cho vai giữa.', '3–4 hiệp × 12–18 mỗi bên • nghỉ 45–60 giây • RIR 0–2.',
      ['strength-a-3', 'db-leaning-lateral-raise', 'mach-lateral-raise', 'band-lateral-raise'],
      ['Đặt ròng rọc ở độ cao ngang cổ tay hoặc đầu gối (tốt hơn đặt sát sàn!), đứng quay hông vào máy và để cáp đi qua trước đùi hoặc sau mông.', 'Tay rảnh vịn khung máy, khuỷu tay tập hơi cong nhẹ cố định.'],
      ['Quét cánh tay chếch nhẹ ra trước ~20 độ lên tới ngang vai.', 'Hạ chậm 3 giây về qua đường giữa thân để cơ vai giữa giãn căng dưới tải.'],
      ['Ròng rọc đặt cao ngang cổ tay cho đỉnh lực căng ngay ở đáy!', 'Dùng đai quấn cổ tay (cuff) càng đỡ mỏi nắm', 'Hạ chậm 3 giây không buông'],
      ['Đặt ròng rọc sát đất và giật mạnh từ đầu.', 'Nhún cầu vai kéo tay lên quá cao.'],
      ['Tạ nhẹ trên tháp cáp nhưng đi sạch từng cm sẽ làm vai giữa cháy hơn gấp đôi quăng tạ nặng.']),

    ex('cab-face-pull', 'Kéo dây thừng cáp về mặt (Face Pull)', 'Rope Cable Face Pull', 'weight', ['Vai', 'Lưng'], 'cable', 'stack', 'shoulder_isolation',
      'Bài vàng cho sức khỏe khớp vai, nhóm cơ chóp xoay ngoài, vai sau và cầu vai dưới.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['outdoor-1', 'mach-rear-delt-fly', 'strength-b-3', 'band-pull-apart', 'cab-external-rotation'],
      ['Gắn dây thừng lên ròng rọc ngang trán hoặc cao hơn đầu một chút, nắm dây sao cho ngón cái hướng về phía mình.', 'Bước lùi tạo độ căng, đứng chân trước chân sau giữ vững trọng tâm.'],
      ['Kéo tách hai đầu dây thừng về phía hai bên thái dương đồng thời xoay ngoài cánh tay thành tư thế gồng hai chuột (double biceps).', 'Giữ đỉnh 1 giây ép bả vai sau rồi trả chậm về trước.'],
      ['Ngón cái chĩa ra sau ở cuối nhịp kéo', 'Cổ tay cao hơn hoặc ngang khuỷu tay (xoay ngoài!)', 'Ngực mở, cổ không rướn'],
      ['Kéo khuỷu cao nhưng bàn tay rủ thấp (xoay trong vai) làm cấn khớp vai.', 'Chọn tạ quá nặng phải ngả lưng 45 độ giật.'],
      ['Nếu một dây thừng ngắn bị vướng mặt, hãy móc ghép HAI sợi dây thừng vào cùng một móc cáp để mở rộng cực thoải mái!']),

    ex('cab-rear-delt-crossover', 'Kéo cáp chéo vai sau (Reverse Cable Crossover)', 'Reverse Cable Rear Delt Fly', 'weight', ['Vai', 'Lưng'], 'cable', 'stack', 'shoulder_isolation',
      'Kéo hai dây cáp bắt chéo ngang vai tạo đường kháng lực phẳng liên tục suốt biên độ cơ vai sau.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['mach-rear-delt-fly', 'strength-b-3', 'db-chest-supported-rear-fly', 'cab-face-pull', 'band-pull-apart'],
      ['Chỉnh hai ròng rọc cao hơn vai một chút, tay trái nắm đầu cáp bên phải và tay phải nắm đầu cáp bên trái (không cần gắn tay cầm).', 'Bước lùi về chính giữa trạm cáp, mở ngực hạ vai.'],
      ['Quét mở hai cánh tay chếch xuống nhẹ ~15–20 độ ra hai bên tới ngang thân người.', 'Dừng nửa giây ở đỉnh rồi khép hai tay bắt chéo lại trước mặt chậm rãi.'],
      ['Cầm thẳng vào cục bi cao su đầu cáp rất êm cổ tay', 'Quét chếch nhẹ từ cao xuống ngang vai', 'Hạ vai xa tai'],
      ['Ép nhíu mạnh hai bả vai từ đầu khiến cầu vai giữa làm thay.', 'Ưỡn bụng đẩy hông ra trước.'],
      ['Giữ khuỷu tay hơi mở khóa cố định tránh biến thành đẩy tay sau hai bên.']),

    ex('cab-external-rotation', 'Xoay ngoài khớp vai với cáp', 'Cable Shoulder External Rotation', 'unilateral', ['Vai'], 'cable', 'stack', 'shoulder_isolation',
      'Tăng cường trực tiếp cơ dưới gai và cơ tròn bé (rotator cuff) phòng ngừa đau vai khi đẩy ngực nặng.', '2–3 hiệp × 12–18 mỗi bên • nghỉ 45 giây • RIR 2–3.',
      ['band-external-rotation', 'cab-face-pull', 'outdoor-1', 'mob-prone-ytw'],
      ['Chỉnh ròng rọc ngang khuỷu tay, đứng vuông góc máy; kẹp một cuộn khăn nhỏ giữa khuỷu tay ngoài và mạn sườn.', 'Gập khuỷu đúng 90 độ, cẳng tay đặt ngang trước bụng nắm tay cầm.'],
      ['Giữ khuỷu kẹp chặt cuộn khăn làm bản lề, xoay cẳng tay mở ra ngoài hết biên độ tự nhiên.', 'Trả cẳng tay chậm 3 giây về trước bụng.'],
      ['Kẹp khăn giữ khuỷu cố định 100%', 'Xoay mượt như bản lề cửa', 'Tạ cực nhẹ (1–2 nấc đầu tiên)'],
      ['Tách khuỷu tay bay ra ngang biến thành Lateral Raise.', 'Xoay cả thân người theo cáp.'],
      ['Đây là bài cơ chóp xoay nhỏ — tuyệt đối dùng nấc tạ nhẹ nhất và không đẩy tới thất bại giật cục.']),

    ex('cab-bayesian-curl', 'Cuốn tay trước kéo cáp sau lưng', 'Behind-the-Back Bayesian Cable Curl', 'unilateral', ['Tay trước'], 'cable', 'stack', 'elbow_flexion',
      'Đứng quay lưng cho cáp kéo cánh tay ra sau thân giúp đầu dài bắp tay trước chịu tải tối đa ở điểm giãn.', '3 hiệp × 10–15 mỗi tay • nghỉ 45–60 giây • RIR 1–2.',
      ['db-incline-curl', 'strength-b-4', 'cab-bar-curl', 'mach-preacher-curl'],
      ['Đặt ròng rọc ở nấc thấp ngang bắp chân/cổ tay, nắm tay cầm D rồi xoay lưng lại bước lên 1–2 bước nhỏ.', 'Để cánh tay tập duỗi ra phía sau thân người ~20–30 độ dưới lực căng cáp.'],
      ['Giữ khuỷu ghim ở phía sau sườn, cuốn cẳng tay lên trước rồi mới cho phép khuỷu nhích nhẹ ở cuối biên độ.', 'Hạ chậm 3 giây trả cánh tay về vị trí giãn căng phía sau lưng.'],
      ['Cảm nhận căng rõ bắp tay trước ngay trước khi cuốn', 'Khuỷu ở sau sườn suốt 2/3 đầu đường lên', 'Bước chân trước chân sau đứng vững'],
      ['Bước quá xa làm vai trước bị giật đau.', 'Đẩy khuỷu ra trước ngay từ đầu giống cuốn cáp thường.'],
      ['Nếu mặt trước khớp vai căng tức, bước lùi lại gần ròng rọc nửa bước.']),

    ex('cab-rope-hammer-curl', 'Cuốn búa dây thừng với cáp', 'Rope Cable Hammer Curl', 'weight', ['Tay trước'], 'cable', 'stack', 'elbow_flexion',
      'Lực căng dây cáp đều suốt hành trình giúp bơm căng cơ cánh tay và cánh tay quay cực tốt.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['x-hammer', 'db-cross-body-hammer', 'db-zottman-curl', 'cab-bar-curl', 'band-biceps-curl'],
      ['Gắn dây thừng vào ròng rọc thấp, đứng sát máy nắm dây với hai lòng bàn tay đối diện nhau.', 'Khép khuỷu sát sườn, ngực mở.'],
      ['Cuốn dây thừng lên về phía vai trên, tách nhẹ hai đầu dây sang hai bên ở đỉnh.', 'Hạ chậm hết tầm duỗi khuỷu có kiểm soát.'],
      ['Ngón cái hướng lên trần', 'Khuỷu ghim cố định cạnh sườn', 'Tách nhẹ hai đầu dây ở đỉnh'],
      ['Cúi gập người đè lên dây khi mỏi.', 'Chỉ nhấp nửa biên độ trên.'],
      ['Rất thân thiện cho người bị mỏi cổ tay khi cầm thanh thẳng.']),

    ex('cab-bar-curl', 'Cuốn thanh thẳng với cáp', 'Straight-Bar Cable Curl', 'weight', ['Tay trước'], 'cable', 'stack', 'elbow_flexion',
      'Không có điểm chết mất tải ở đỉnh như tạ tự do, rất hợp để kết thúc phần tay trước.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['bb-biceps-curl', 'bb-ez-curl', 'strength-b-4', 'cab-bayesian-curl', 'band-biceps-curl'],
      ['Gắn thanh ngắn thẳng hoặc thanh EZ xoay vào ròng rọc thấp, đứng cách máy nửa bước.', 'Nắm ngửa rộng bằng vai, ép khuỷu sát thân.'],
      ['Cuốn thanh cáp theo cung tròn lên ngang ngực trên / vai, siết cứng 1 giây.', 'Hạ chậm 2–3 giây về đáy giữ cáp luôn căng.'],
      ['Đứng cách ròng rọc nửa bước để đỉnh vẫn căng', 'Cổ tay thẳng vững', 'Hạ chậm không để bánh tạ đập cạch'],
      ['Ngả lưng giật cả tháp tạ.', 'Gập cuộn cổ tay vào trong quá mức.'],
      ['Đổi sang thanh cáp cong EZ nếu cổ tay khó chịu với thanh thẳng hoàn toàn.']),

    ex('cab-rope-pushdown', 'Đẩy tay sau dây thừng với cáp', 'Rope Cable Triceps Pushdown', 'weight', ['Tay sau'], 'cable', 'stack', 'elbow_extension',
      'Bài cô lập đầu ngoài và đầu trong tay sau phổ biến nhất phòng gym, cực êm khuỷu tay.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 0–2.',
      ['x-pushdown', 'cab-single-pushdown', 'mach-triceps-dip', 'db-triceps-kickback'],
      ['Gắn dây thừng vào ròng rọc cao, bước lùi 1 bước nhỏ và hơi gập hông nhẹ ~15 độ.', 'Ghim chặt hai khuỷu cạnh sườn, hạ bả vai.'],
      ['Đẩy dây thừng thẳng xuống và tách mở hai đầu dây sang hai bên đùi ở cuối biên độ để khóa chặt tay sau.', 'Cho cẳng tay đi lên chậm tới khi cẳng tay chạm bắp tay mà khuỷu vẫn đứng yên.'],
      ['Khuỷu như đóng đinh cạnh sườn', 'Tách hai đầu dây ở đáy giữ 1 giây', 'Vai giữ thấp không nhô'],
      ['Đứng quá sát dưới ròng rọc làm ở đáy lực kéo gần bằng không.', 'Chồm vai đè cả thân người lên dây.'],
      ['Đứng lùi 1 bước nhỏ để khi duỗi thẳng tay dây cáp tạo góc ~30 độ với cẳng tay giúp căng đỉnh tốt hơn.']),

    ex('cab-overhead-rope-ext', 'Duỗi tay sau qua đầu dây thừng cáp', 'Overhead Rope Cable Triceps Extension', 'weight', ['Tay sau'], 'cable', 'stack', 'elbow_extension',
      'Đặt đầu dài cơ tam đầu vào trạng thái kéo giãn dưới tải cáp liên tục mà không áp lực lên lưng dưới.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['x-ohtri', 'db-single-overhead-tri', 'bb-skullcrusher', 'band-overhead-tri'],
      ['Đặt ròng rọc ở tầm ngang hông/lưng giữa (dễ vào thế hơn đặt sát đất!), nắm dây thừng xoay lưng bước lên thành thế tấn trước-sau.', 'Nghiêng thân ~30–45 độ, đưa hai khuỷu hướng chéo lên trước mặt.'],
      ['Duỗi thẳng hai cẳng tay vươn chéo lên trước và tách nhẹ đầu dây.', 'Gập khuỷu cho dây kéo cẳng tay ra sau đầu hết tầm giãn căng tay sau.'],
      ['Ròng rọc đặt ngang hông vào thế cực êm vai', 'Chân trước chân sau khóa vững thân', 'Hạ sâu sau gáy căng đầu dài'],
      ['Ưỡn gãy thắt lưng do không bước chân tấn trước-sau.', 'Bè hai khuỷu quá rộng.'],
      ['Khi xong hiệp, gập khuỷu xoay người lại đối diện ròng rọc rồi mới thả dây an toàn.']),

    ex('cab-single-pushdown', 'Đẩy tay sau từng tay với cáp', 'Single-Arm Cable Triceps Pushdown', 'unilateral', ['Tay sau'], 'cable', 'stack', 'elbow_extension',
      'Cho phép cánh tay đi lệch nhẹ ra ngoài hông tự nhiên giúp thẳng hàng tuyệt đối từ vai qua khuỷu tới cáp.', '2–3 hiệp × 12–15 mỗi tay • nghỉ 45 giây • RIR 1–2.',
      ['cab-rope-pushdown', 'x-pushdown', 'db-triceps-kickback', 'db-single-overhead-tri'],
      ['Đặt ròng rọc cao, nắm trực tiếp cục bi đầu cáp (hoặc tay cầm D), hơi xoay thân nhẹ để vai bên tập thẳng hàng ròng rọc.', 'Tay rảnh bám khung máy cố định người.'],
      ['Đẩy thẳng cẳng tay xuống chếch nhẹ bên ngoài hông đến khi khóa hết khuỷu, giữ 1 giây.', 'Hạ cẳng tay đi lên chậm hết biên độ gập khuỷu.'],
      ['Cầm cục bi đầu cáp không cần phụ kiện cực kỳ tự nhiên', 'Vai - khuỷu - cáp trên cùng 1 mặt phẳng', 'Giữ đỉnh duỗi 1 giây'],
      ['Vặn vai đè người xuống theo cáp.', 'Để khuỷu bay ra trước ngực.'],
      ['Rất hữu ích để cân bằng kích thước và sức mạnh giữa tay thuận và tay không thuận.']),

    ex('cab-pull-through', 'Kéo cáp qua háng gập hông (Pull-Through)', 'Cable Pull-Through', 'weight', ['Mông', 'Đùi sau'], 'cable', 'stack', 'hinge',
      'Lực kéo từ phía sau giúp người tập cảm nhận bản lề gập hông (hip hinge) và siết mông cực chuẩn mà không mỏi tay.', '3 hiệp × 12–15 reps • nghỉ 60–75 giây • RIR 2.',
      ['kb-two-hand-swing', 'bb-hip-thrust', 'db-hip-thrust', 'strength-b-0', 'mach-back-extension'],
      ['Gắn dây thừng vào ròng rọc thấp nhất, đứng quay lưng dạng chân luồn dây qua háng và bước xa lên 2–3 bước.', 'Hai bàn tay áp sát trước nếp gấp hông/bụng dưới, mở ngực lưng phẳng.'],
      ['Để cáp kéo mông lùi sâu ra sau trong khi ống quyển giữ gần thẳng đứng.', 'Đạp sàn đẩy hông mạnh về trước và siết chặt mông đứng thẳng lại.'],
      ['Để cáp tự dẫn mông lùi xa ra sau', 'Hai tay dính sát háng, KHÔNG dùng tay kéo dây lên trước mặt', 'Siết mông đứng thẳng không ưỡn lưng'],
      ['Squat gập gối xuống thay vì lùi mông ra sau.', 'Dùng vai và tay nâng dây thừng lên ngang ngực.'],
      ['Không chọn tạ quá nặng hơn khả năng trụ của cơ thể kẻo bị cáp kéo lùi mất thăng bằng.']),

    ex('cab-glute-kickback', 'Đá mông sau với cáp cổ chân', 'Cable Ankle-Strap Glute Kickback', 'unilateral', ['Mông'], 'cable', 'stack', 'hip_isolation',
      'Cô lập trực tiếp cơ mông lớn và mông nhỡ từng bên mà không làm to đùi trước.', '3 hiệp × 12–18 mỗi chân • nghỉ 45–60 giây • RIR 1–2.',
      ['mach-hip-abduction', 'bw-single-glute-bridge', 'db-hip-thrust', 'band-lateral-walk'],
      ['Quấn đai cổ chân móc vào ròng rọc thấp, bám hai tay vào khung máy và gập thân nghiêng ~30–45 độ.', 'Chân trụ hơi chùng gối vững, gồng bụng giữ thắt lưng cố định.'],
      ['Đưa chân đeo đai thẳng ra sau và chếch nhẹ ra ngoài ~15–30 độ (theo đúng hướng thớ cơ mông) tới khi mông co hết biên độ.', 'Hạ chân chậm về ngang qua trước chân trụ một chút.'],
      ['Đá ra sau và hơi chếch nhẹ 20 độ ra ngoài', 'Dừng ngay khi hông hết duỗi — không võng lưng dưới!', 'Chân trụ bám chắc sàn'],
      ['Đá vung chân lên quá cao bằng cách ưỡn gãy thắt lưng.', 'Xoay lật cả khung chậu sang bên.'],
      ['Biên độ duỗi thật của khớp hông chỉ khoảng 20–30 độ sau thân — ngắn nhưng sạch sẽ ăn trọn vào mông.']),

    ex('cab-crunch', 'Quỳ gập bụng với cáp (Cable Crunch)', 'Kneeling Rope Cable Crunch', 'weight', ['Core'], 'cable', 'stack', 'core_anti_extension',
      'Cho phép tăng tải lũy tiến từng kg cho cơ bụng 6 múi giống hệt các nhóm cơ khác thay vì gập trăm cái tay không.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['bw-ab-wheel', 'bw-hanging-leg-raise', 'outdoor-5', 'strength-a-4'],
      ['Gắn dây thừng vào ròng rọc cao, quỳ hai gối lên thảm cách máy ~60cm (quay mặt vào hoặc quay lưng lại máy đều được).', 'Kéo hai đầu dây giữ cố định hai bên tai/trán, giữ hông hơi cao khỏi gót chân và CỐ ĐỊNH góc hông.'],
      ['Thở ra đồng thời cuộn tròn từng đốt sống ngực đưa xương ức gập hướng về phía xương mu.', 'Hít vào mở giãn bụng từ từ lên tới vị trí lưng hơi duỗi nhẹ có kiểm soát.'],
      ['Khóa cứng khớp hông, chỉ cuộn cột sống!', 'Tưởng tượng kéo xương sườn lại gần cạp quần', 'Tay dính cố định cạnh thái dương'],
      ['Ngồi lùi mông đập xuống gót chân (biến thành bài gập hông chứ bụng không hề co!).', 'Giữ lưng thẳng đơ như tấm ván cúi lên cúi xuống.'],
      ['Trải đệm lót êm dưới hai đầu gối trước khi tập.']),

    ex('cab-pallof-press', 'Đẩy chống xoay thân với cáp (Pallof Press)', 'Cable Pallof Press', 'unilateral', ['Core'], 'cable', 'stack', 'core_anti_rotation',
      'Rèn cơ liên sườn và lõi bụng sâu chống lực vặn xoắn với mức tạ cáp chỉnh chính xác từng nấc.', '3 hiệp × 10–12 mỗi bên • nghỉ 45 giây • RIR 1–2.',
      ['outdoor-3', 'cab-woodchopper', 'band-woodchopper', 'bw-side-plank', 'kb-suitcase-carry'],
      ['Chỉnh ròng rọc ngang xương ức, gắn tay cầm D và đứng vuông góc với máy cách 2 bước.', 'Ôm tay cầm bằng hai tay sát giữa ngực, chân rộng bằng vai gối hơi mềm.'],
      ['Đẩy thẳng hai tay ra trước chính giữa ngực và giữ tĩnh 2 giây chống lại lực cáp kéo xoay.', 'Thu tay chậm về ngực mà vai và hông không nhúc nhích một milimet.'],
      ['Mũi bàn chân, rốn và nắm tay thẳng hàng phía trước', 'Giữ 2 giây ở điểm vươn xa nhất', 'Thở đều trong khi vẫn gồng bụng'],
      ['Đứng dạng chân quá rộng ăn gian hoặc nghiêng vai chống lại cáp.', 'Đẩy lệch tay về phía máy.'],
      ['Muốn khó hơn mà không cần tăng nhiều tạ: khép hai bàn chân đứng gần nhau hơn.']),

    ex('cab-woodchopper', 'Xoay chéo thân với cáp (Woodchopper)', 'High-to-Low Cable Woodchopper', 'unilateral', ['Core'], 'cable', 'stack', 'core_anti_rotation',
      'Phát triển sức mạnh xoay thân động của chuỗi cơ chéo bụng trong - ngoài và hông.', '3 hiệp × 10–14 mỗi bên • nghỉ 45–60 giây • RIR 2.',
      ['band-woodchopper', 'cab-pallof-press', 'outdoor-3', 'kb-windmill'],
      ['Đặt ròng rọc ở nấc cao (hoặc thấp), đứng ngang máy chân rộng hơn vai, hai tay nắm chung tay cầm D.', 'Giữ hai tay gần thẳng như cầm cán rìu, mắt nhìn ngang.'],
      ['Xoay bàn chân sau và hông đồng bộ cùng lồng ngực để kéo cáp chéo qua thân xuống bên ngoài gối đối diện.', 'Kiểm soát lực trả cáp chậm rãi về vị trí trên cao ban đầu.'],
      ['Xoay đồng bộ cả hông và lồng ngực, không vặn riêng thắt lưng!', 'Hai tay vươn dài, phát lực từ lõi bụng', 'Pha trả về kiểm soát chậm'],
      ['Khóa cứng bàn chân và hông rồi vặn xoắn mạnh cột sống thắt lưng.', 'Co khuỷu tay kéo cáp như đẩy tay sau.'],
      ['Luôn cho gót chân phía gần máy nhấc xoay nhẹ theo hông để bảo vệ khớp gối và đĩa đệm thắt lưng.']),

    // ==================== 5. BODYWEIGHT / CALISTHENICS (26) ====================
    ex('bw-incline-pushup', 'Hít đất kê tay cao (Incline Push-Up)', 'Incline Push-Up', 'bodyweight', ['Ngực', 'Tay sau', 'Vai'], 'bodyweight', 'bodyweight_plus', 'horizontal_push',
      'Biến thể hít đất nhẹ hơn mặt sàn giúp gom đủ số reps chất lượng cho ngực dưới hoặc làm hiệp drop-set.', '2–3 hiệp × 10–20 reps • nghỉ 60 giây • RIR 1–3.',
      ['strength-c-0', 'strength-a-0', 'mach-chest-press', 'band-chest-press'],
      ['Đặt hai tay rộng hơn vai lên mép ghế tập vững hoặc thanh xà thấp, thân người thẳng tắp từ đầu tới gót.', 'Siết mông và bụng chống võng lưng.'],
      ['Hạ xương ức dưới chạm nhẹ mép ghế với khuỷu khép ~45 độ.', 'Đẩy mạnh thân thẳng lên hoàn toàn.'],
      ['Cơ thể cứng thành 1 khối thẳng', 'Hạ chạm ngực dưới vào mép ghế', 'Vai xa tai'],
      ['Hạ bụng/đùi chạm ghế trong khi ngực vẫn ở xa.', 'Kê tay lên vật nhẹ có bánh xe dễ trượt ngã!'],
      ['Đảm bảo ghế kê tì vào tường hoặc thảm cao su không thể trượt về trước.']),

    ex('bw-decline-pushup', 'Hít đất kê chân cao (Decline Push-Up)', 'Decline Push-Up', 'bodyweight', ['Ngực', 'Vai', 'Tay sau'], 'bodyweight', 'bodyweight_plus', 'incline_push',
      'Nâng cao chân dồn thêm trọng lượng cơ thể về phía trước và tạo góc đẩy ăn trực tiếp vào ngực trên - vai trước.', '3 hiệp × 8–18 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['strength-b-1', 'strength-c-0', 'band-pushup', 'bw-pike-pushup'],
      ['Đặt mũi hai bàn chân lên mặt ghế phẳng cao ~35–45cm, hai tay chống sàn rộng hơn vai chút.', 'Gồng chặt bụng và mông để thắt lưng tuyệt đối không võng xuống!'],
      ['Hạ ngực trên/cằm hướng xuống sàn ngay phía trước đường nối hai bàn tay.', 'Đẩy sàn ra xa tới khi duỗi thẳng khuỷu và mở nhẹ bả vai ở đỉnh.'],
      ['Siết bụng cực chặt chống võng lưng', 'Khuỷu đi chéo 45 độ về sau', 'Mắt nhìn sàn phía trước 20cm'],
      ['Võng thắt lưng như võng xếp khi mệt cuối hiệp.', 'Xoè ngang hai khuỷu 90 độ sát cổ.'],
      ['Nếu thắt lưng mỏi hoặc võng xuống, dừng hiệp ngay hoặc hạ thấp độ cao bục kê chân.']),

    ex('bw-diamond-pushup', 'Hít đất hẹp tay kim cương', 'Diamond Push-Up', 'bodyweight', ['Tay sau', 'Ngực'], 'bodyweight', 'bodyweight_plus', 'elbow_extension',
      'Bài bodyweight kinh điển kích hoạt cơ tam đầu tay sau và rãnh ngực trong cực mạnh mà không cần dụng cụ.', '3 hiệp × 8–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['bb-close-grip-bench', 'x-pushdown', 'bw-bench-dip', 'x-dip', 'strength-c-0'],
      ['Chống tay dưới ngực hơi hẹp hơn vai (hai bàn tay cách nhau ~10–15cm êm cổ tay hơn chụm khít ngón cái-trỏ!).', 'Duỗi thẳng người ở tư thế high plank vững.'],
      ['Hạ xương ức xuống giữa hai bàn tay trong khi giữ hai khuỷu lướt sát mạn sườn.', 'Đẩy mạnh sàn khóa thẳng khuỷu để siết cứng tay sau.'],
      ['Hai bàn tay cách nhau 10cm êm cổ tay hơn chụm khít', 'Khuỷu ôm sát sườn', 'Đẩy duỗi hết khuỷu ở đỉnh'],
      ['Chụm cứng ngón trỏ xoay cổ tay quá gắt gây đau cổ tay và khuỷu.', 'Xoè khuỷu sang hai bên.'],
      ['Có thể nắm trên cặp tay cầm hít đất (parallettes) hoặc cặp tạ đơn lục giác để cổ tay thẳng 100%.']),

    ex('bw-archer-pushup', 'Hít đất sang ngang Archer', 'Archer Push-Up', 'unilateral', ['Ngực', 'Tay sau', 'Vai'], 'bodyweight', 'bodyweight_plus', 'horizontal_push',
      'Bước tiến calisthenics dồn 75–80% trọng lượng cơ thể lên một bên ngực và tay sau khi hít đất thường đã quá nhẹ.', '3 hiệp × 5–10 mỗi bên • nghỉ 75–90 giây • RIR 1–2.',
      ['strength-a-0', 'band-pushup', 'bw-ring-pushup', 'strength-c-0'],
      ['Đặt hai bàn tay rộng gấp ~1.6–1.8 lần vai với các ngón tay xoay hướng nhẹ ra ngoài.', 'Mở rộng hai bàn chân hơn vai để giữ hông ổn định.'],
      ['Dồn người hạ ngực xuống sát một bàn tay (khuỷu bên đó gập ~45 độ), trong khi tay kia duỗi thẳng tắp sang ngang làm chân chống phụ.', 'Đẩy mạnh bằng tay gập để đưa người về giữa rồi đổi bên hoặc làm hết một bên.'],
      ['Tay phụ giữ thẳng như cây gậy chỉ đỡ nhẹ', 'Ngực hạ ngay trên bàn tay trụ chính', 'Hông không vặn lệch'],
      ['Gập cả hai khuỷu biến thành hít đất tay siêu rộng.', 'Đặt tay chính quá cao ngang mặt gây đau vai.'],
      ['Khởi động kỹ cổ tay và khớp vai trước khi vào biến thể lệch tải nặng này.']),

    ex('bw-pike-pushup', 'Hít đất chữ V ăn vai (Pike Push-Up)', 'Pike Push-Up', 'bodyweight', ['Vai', 'Tay sau'], 'bodyweight', 'bodyweight_plus', 'vertical_push',
      'Bài đẩy dọc bodyweight nền tảng thay thế Overhead Press và xây sức mạnh tiến tới trồng chuối (HSPU).', '3 hiệp × 6–12 reps • nghỉ 75–90 giây • RIR 1–2.',
      ['strength-c-2', 'bb-overhead-press', 'bw-wall-hspu', 'band-overhead-press'],
      ['Từ tư thế hít đất, bước chân lại gần tay đẩy mông nhô cao thành hình chữ V ngược, gót có thể hơi nhón.', 'Mắt nhìn về phía khoảng sàn giữa hai bàn chân.'],
      ['Chồm người về trước hạ đỉnh đầu chạm nhẹ điểm sàn nằm TRƯỚC hai bàn tay (tạo hình tam giác đều giữa đầu và 2 tay!).', 'Đẩy chéo ngược lên đưa đầu lọt về giữa hai cánh tay ở đỉnh.'],
      ['Đỉnh đầu hạ ra TRƯỚC hai bàn tay tạo hình tam giác!', 'Khuỷu khép hướng về sau, không xoè ngang', 'Đẩy vai mở hết ở đỉnh'],
      ['Hạ đầu thẳng xuống nằm giữa hai bàn tay làm xoè khuỷu và cấn vai.', 'Đập mạnh đỉnh đầu xuống sàn cứng.'],
      ['Đặt một chiếc gối mỏng hoặc thảm gấp ở điểm chạm đầu để vừa êm vừa chuẩn độ sâu mỗi rep.']),

    ex('bw-wall-hspu', 'Chống đẩy trồng chuối dựa tường (Wall HSPU)', 'Wall Handstand Push-Up', 'bodyweight', ['Vai', 'Tay sau', 'Core'], 'bodyweight', 'bodyweight_plus', 'vertical_push',
      'Đỉnh cao sức mạnh đẩy dọc bodyweight với 100% trọng lượng cơ thể trên cơ vai và tay sau.', '3 hiệp × 3–8 reps • nghỉ 120 giây • RIR 2.',
      ['bw-pike-pushup', 'bb-overhead-press', 'strength-c-2', 'mach-shoulder-press'],
      ['Đặt hai tay cách chân tường ~20–25cm rộng hơn vai chút, đá chân hoặc leo chân ngực hướng vào tường lên tư thế trồng chuối.', 'Siết chặt mông và bụng tránh võng lưng quả chuối.'],
      ['Hạ thân chậm rãi đưa đỉnh đầu chạm nhẹ thảm êm phía trước đường nối hai tay một chút.', 'Đẩy thẳng người lên và mở cao bả vai (elevate scapula) ở đỉnh.'],
      ['Tạo tam giác giữa điểm chạm đầu và 2 bàn tay', 'Gồng mông-bụng thẳng người', 'Còn dư 2 reps — không tập tới kiệt sức'],
      ['Võng thắt lưng sâu đè lên cột sống.', 'Cố rep thất bại khi đang lộn ngược đầu.'],
      ['LUÔN lót thảm dày dưới đầu và hạ chân xuống ngay khi tốc độ đẩy bắt đầu chậm lại!']),

    ex('bw-bench-dip', 'Nhún tay sau trên ghế (Bench Dip)', 'Bench Triceps Dip', 'bodyweight', ['Tay sau', 'Vai'], 'bodyweight', 'bodyweight_plus', 'elbow_extension',
      'Bài tay sau nhanh gọn tại nhà/công viên chỉ với một mép ghế; có thể đặt đĩa tạ lên đùi để tăng tải.', '3 hiệp × 10–18 reps • nghỉ 60 giây • RIR 1–2.',
      ['x-dip', 'mach-triceps-dip', 'bw-diamond-pushup', 'x-pushdown'],
      ['Ngồi mép ghế chắc chắn, đặt hai bàn tay bám mép ghế sát hông (các ngón tay hướng ra trước hoặc hơi xoay nhẹ ra ngoài cho mở vai).', 'Đưa hai chân ra trước (gập gối nhẹ hơn, duỗi thẳng chân lên ghế đối diện nặng hơn), giữ lưng đi sát mép ghế.'],
      ['Hạ hông thẳng xuống ngay sát mép ghế tới khi bắp tay song song sàn (~90 độ).', 'Đẩy mạnh lòng bàn tay duỗi thẳng khuỷu nâng người lên.'],
      ['Lưng trượt sát cách mép ghế vài cm, không trôi xa ra trước!', 'Mở ngực hạ vai xa tai', 'Chỉ hạ tới góc 90 độ'],
      ['Để mông trôi xa khỏi ghế làm vai xoay trong chịu lực cắt lớn.', 'Hạ mông quá sâu chạm đất khi vai thiếu độ mở.'],
      ['Nếu khớp vai trước khó chịu với tư thế tay sau lưng này, đổi ngay sang Diamond Push-up hoặc Overhead DB Extension.']),

    ex('bw-ring-pushup', 'Hít đất trên vòng treo (Ring Push-Up)', 'Gymnastic Ring Push-Up', 'bodyweight', ['Ngực', 'Tay sau', 'Core'], 'bodyweight', 'bodyweight_plus', 'horizontal_push',
      'Vòng treo tự do buộc cơ ngực phải vừa đẩy vừa ép khép giữ ổn định (hội tụ ngang giống Pec Deck!).', '3 hiệp × 8–15 reps • nghỉ 75 giây • RIR 1–2.',
      ['strength-c-0', 'strength-a-0', 'cab-mid-fly', 'band-pushup'],
      ['Treo cặp vòng gỗ/nhựa cách mặt đất 15–30cm, nắm vòng vào tư thế high plank thẳng người.', 'Siết mông, đùi và bụng giữ dây đai không rung lắc mạnh.'],
      ['Hạ sâu ngực lọt nhẹ xuống giữa hai vòng có kiểm soát.', 'Đẩy thẳng tay lên đồng thời ép khép nhẹ hai vòng gần nhau và hơi xoay ngửa nhẹ ở đỉnh (RTO nhẹ).'],
      ['Hạ sâu mở ngực có kiểm soát', 'Khép nhẹ hai vòng vào nhau ở đỉnh siết ngực!', 'Thân thẳng cứng như ván'],
      ['Để hai vòng bung toạc sang ngang mất kiểm soát.', 'Dây đai vòng cọ xát mạnh vào bắp tay (hãy xoay nhẹ vòng tránh dây).'],
      ['Bắt đầu với vòng treo cao ngang đầu gối trước khi hạ sát đất nếu lần đầu tập vòng.']),

    ex('bw-chinup', 'Kéo xà ngửa tay (Chin-Up)', 'Supinated Chin-Up', 'bodyweight', ['Lưng', 'Tay trước'], 'bodyweight', 'bodyweight_plus', 'vertical_pull',
      'Tay nắm ngửa rộng bằng vai huy động đồng thời toàn bộ cơ xô và bắp tay trước cực mạnh.', '3–4 hiệp × 5–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['x-pullup', 'bw-neutral-pullup', 'mach-neutral-pulldown', 'outdoor-0', 'mach-assisted-pullup'],
      ['Nắm thanh xà với lòng bàn tay hướng về mặt rộng ngang vai (hoặc hơi hẹp hơn chút).', 'Treo thẳng tay, mở lồng ngực hướng lên xà.'],
      ['Hạ bả vai và kéo khuỷu tay dọc trước sườn xuống cho tới khi cằm vượt thanh xà / ngực trên chạm gần xà.', 'Hạ người chậm 2–3 giây xuống duỗi tay có kiểm soát.'],
      ['Ngực mở hướng lên thanh xà', 'Kéo khuỷu xuống sát sườn', 'Hạ chậm trọn biên độ'],
      ['Co gập vai tròn lưng ở đỉnh làm đau gân cổ tay/khuỷu.', 'Quẫy đạp chân lấy đà (kipping).'],
      ['Nếu mặt trong khuỷu tay căng tức khi nắm ngửa thẳng, chuyển sang xà tay cầm song song (Neutral Pull-up).']),

    ex('bw-neutral-pullup', 'Kéo xà tay cầm song song', 'Neutral-Grip Pull-Up', 'bodyweight', ['Lưng', 'Tay trước'], 'bodyweight', 'bodyweight_plus', 'vertical_pull',
      'Biến thể kéo xà thân thiện nhất cho khớp vai, khuỷu và cổ tay, cho phép đeo thêm tạ nặng rất an toàn.', '3–4 hiệp × 5–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      ['x-pullup', 'bw-chinup', 'mach-neutral-pulldown', 'mach-lat-pulldown', 'outdoor-0'],
      ['Nắm hai thanh dọc song song tại xà công viên / khung rack, lòng bàn tay đối diện nhau.', 'Treo người ổn định, hơi gồng bụng giữ chân thẳng phía trước (hollow nhẹ).'],
      ['Kéo mạnh hai khuỷu xuống sát hông đưa xương ức hướng chạm tay cầm.', 'Hạ chậm 2–3 giây về vị trí treo thẳng tay mà vẫn giữ vai có kiểm soát.'],
      ['Vươn xương ức lên đón xà', 'Khuỷu ép dọc sườn về túi quần', 'Chân giữ tĩnh không đung đưa'],
      ['Thả rơi tự do giật khớp vai ở đáy.', 'Nhấp nửa phần trên biên độ.'],
      ['Lựa chọn số 1 ở công viên hoặc khung rack khi tập kéo xà tần suất dày nhiều buổi/tuần.']),

    ex('bw-commando-pullup', 'Kéo xà lệch vai công viên', 'Commando Pull-Up', 'bodyweight', ['Lưng', 'Tay trước', 'Core'], 'bodyweight', 'bodyweight_plus', 'vertical_pull',
      'Đứng dọc dưới thanh xà đơn công viên nắm chéo hai bên giúp đạt góc cầm trung lập dù không có tay cầm phụ.', '3 hiệp × 6–10 reps (đổi bên mỗi hiệp) • nghỉ 90 giây • RIR 1–2.',
      ['bw-neutral-pullup', 'x-pullup', 'bw-chinup', 'outdoor-0'],
      ['Đứng dọc ngay dưới thanh xà đơn, hai bàn tay nắm sát nhau ngược hướng (lòng bàn tay úp vào nhau quanh ống xà).', 'Gồng bụng giữ thân thẳng không xoay lắc.'],
      ['Kéo người lên đưa đầu luân phiên qua bên trái rồi rep sau qua bên phải thanh xà để vai chạm gần xà.', 'Hạ chậm xuống duỗi tay rồi lặp lại nhịp tiếp theo.'],
      ['Đổi tay trước - tay sau sau mỗi hiệp để cân đối 100%!', 'Vươn ngực chạm gần ống xà', 'Kiểm soát tránh đập đầu vào thanh sắt'],
      ['Chỉ để thuận một tay ở trước mãi mọi hiệp gây lệch vai.', 'Rướn cổ đập thái dương vào ống xà.'],
      ['Luôn nghiêng đầu rõ ràng sang một bên thanh xà và đi tốc độ kiểm soát để tránh va đầu vào xà!']),

    ex('bw-muscle-up', 'Lên xà kép trên xà đơn (Bar Muscle-Up)', 'Bar Muscle-Up', 'bodyweight', ['Lưng', 'Ngực', 'Tay sau'], 'bodyweight', 'bodyweight_plus', 'vertical_pull',
      'Kỹ năng sức mạnh bùng nổ calisthenics kết hợp kéo xà cao qua bụng và đẩy dip trên thanh đơn.', '3–4 hiệp × 2–5 reps • nghỉ 120–150 giây • RIR 2.',
      ['x-pullup', 'x-dip', 'cab-straight-arm-pulldown', 'bw-chinup'],
      ['Chỉ tập khi đã kéo được ít nhất 10–12 cái Pull-up sạch và 12 cái Dip sâu.', 'Nắm xà hơi sâu lòng bàn tay (semi-false grip), lấy nhịp hollow nhẹ phía trước xà một chút.'],
      ['Kéo bùng nổ theo vòng chữ C vòng quanh thanh xà hướng xà về bụng dưới, đồng thời chồm nhanh vai và ngực qua trên xà.', 'Đẩy thẳng hai tay khóa đỉnh trên xà rồi hạ xuống có kiểm soát.'],
      ['Kéo vòng chữ C đưa xà về thắt lưng, không kéo thẳng cằm đâm vào xà!', 'Xoay cổ tay chồm ngực nhanh ở điểm chuyển tiếp', 'Hai tay lên cùng lúc, không lên từng khuỷu (chicken-wing)'],
      ['Quăng giật lên từng tay một gây viêm nặng mỏm lồi cầu khuỷu tay!', 'Nhảy vồ từ đất không kiểm soát pha hạ.'],
      ['Dùng dây PowerBand hỗ trợ chân để luyện mượt kỹ thuật lên đồng thời hai tay trước khi bỏ dây.']),

    ex('bw-scapular-pullup', 'Nhún bả vai khi treo xà (Scapular Pull-Up)', 'Scapular Pull-Up', 'bodyweight', ['Lưng', 'Vai'], 'bodyweight', 'bodyweight_plus', 'vertical_pull',
      'Dạy kích hoạt cơ thang dưới và cơ xô khởi phát nhịp kéo xà, đồng thời mở khỏe khớp vai.', '2–3 hiệp × 8–15 reps • nghỉ 45–60 giây • RIR 2.',
      ['mob-dead-hang', 'mob-prone-ytw', 'x-pullup', 'outdoor-2'],
      ['Treo người trên xà đơn với hai tay rộng hơn vai nhẹ, khuỷu tay duỗi thẳng hoàn toàn 100%.', 'Thả cho vai vươn giãn lên gần tai một cách có kiểm soát.'],
      ['Giữ khuỷu thẳng đơ, ấn mạnh hai bả vai trượt xuống dưới và hơi mở ngực hướng lên xà, giữ 1–2 giây.', 'Từ từ thả bả vai nâng về vị trí treo giãn.'],
      ['Khuỷu tay thẳng 100% không co một chút nào', 'Tưởng tượng nhét hai bả vai xuống túi quần sau', 'Giữ đỉnh 1–2 giây'],
      ['Co khuỷu tay để nhấc người lên.', 'Ngửa gập cổ ra sau quá mức.'],
      ['Bài khởi động hoàn hảo 2 hiệp trước mọi buổi kéo xà hoặc đẩy ngực nặng.']),

    ex('bw-pistol-squat', 'Squat một chân (Pistol Squat)', 'Assisted or Full Pistol Squat', 'unilateral', ['Đùi trước', 'Mông', 'Core'], 'bodyweight', 'bodyweight_plus', 'squat',
      'Đòi hỏi sức mạnh tối đa của một chân kết hợp độ linh hoạt cổ chân - hông và kiểm soát thăng bằng.', '3 hiệp × 4–8 mỗi chân • nghỉ 90 giây • RIR 1–2.',
      ['strength-c-1', 'mach-single-leg-press', 'db-step-up', 'strength-b-2'],
      ['Đứng trụ một chân (có thể nắm nhẹ cột/vòng treo hoặc hạ chạm ghế để tập tiến trình rất tốt!), chân kia duỗi ra trước.', 'Vươn hai tay ra trước mặt làm đối trọng.'],
      ['Hạ chậm 3 giây xuống sâu hết mức với gót chân trụ bám sàn và gối đi thẳng theo mũi chân.', 'Đạp mạnh toàn bàn chân trụ đứng thẳng lên.'],
      ['Vịn nhẹ cột hoặc squat chạm hộp trước khi bỏ điểm tựa', 'Gót chân trụ dán chặt sàn', 'Gối không sụp vào trong'],
      ['Thả rơi tự do đập mông xuống gót ở nửa dưới biên độ làm quá tải sụn chêm gối.', 'Nhón gót chao đảo mất kiểm soát.'],
      ['Kê nhẹ lát đĩa mỏng 1–2cm dưới gót chân giúp giữ lưng thẳng và giảm tải khớp gối rõ rệt.']),

    ex('bw-sissy-squat', 'Ngả gối ăn đùi trước (Sissy Squat)', 'Bodyweight Sissy Squat', 'bodyweight', ['Đùi trước'], 'bodyweight', 'bodyweight_plus', 'knee_isolation',
      'Bài cô lập kéo giãn cơ thẳng đùi tương đương máy Leg Extension mà chỉ cần bám một tay vào cột/khung cửa.', '2–3 hiệp × 8–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['mach-leg-extension', 'mach-hack-squat', 'bw-wall-sit', 'strength-a-2'],
      ['Đứng cạnh cột chắc/ghế cao một tay vịn giữ thăng bằng, nhón hai gót chân lên cao.', 'Siết chặt mông và bụng khóa khớp hông thẳng một đường từ vai qua hông tới gối!'],
      ['Đẩy hai đầu gối vươn về trước đồng thời ngả cả thân thẳng tắp ra sau trong tầm kiểm soát êm gối.', 'Dùng cơ đùi trước duỗi gối kéo cả khối thân thẳng đứng trở lại.'],
      ['Vai - Hông - Gối luôn là MỘT ĐƯỜNG THẲNG (không gập hông!)', 'Vịn tay vào cột để chỉnh sâu vừa sức', 'Đi chậm có kiểm soát'],
      ['Gập hông chổng mông ra sau ở nhịp đứng lên làm mất sạch lực ăn đùi trước.', 'Ngả quá sâu ngay buổi đầu khi gân bánh chè chưa quen.'],
      ['Tăng độ sâu từ từ qua nhiều tuần; dừng ngay nếu đau nhói mặt trước xương bánh chè.']),

    ex('bw-nordic-curl', 'Hạ người gập đùi sau (Nordic Hamstring Curl)', 'Nordic Hamstring Curl', 'bodyweight', ['Đùi sau'], 'bodyweight', 'bodyweight_plus', 'knee_isolation',
      'Bài tải âm nổi tiếng nhất giúp làm khỏe và phòng chống rách cơ gân kheo vượt trội.', '2–3 hiệp × 4–8 reps • nghỉ 90–120 giây • RIR 2.',
      ['mach-seated-leg-curl', 'mach-lying-leg-curl', 'bw-sliding-leg-curl', 'db-leg-curl'],
      ['Quỳ trên đệm dày êm dưới gối, móc chặt cổ chân dưới vật cực nặng cố định (hoặc dây band hỗ trợ ngực từ sau).', 'Siết mông và bụng giữ thẳng từ gối qua hông tới vai.'],
      ['Kìm hãm cơ đùi sau hạ thân người đổ về trước CHẬM NHẤT CÓ THỂ (3–5 giây) giữ thẳng hông.', 'Đưa hai tay sẵn trước ngực đón đỡ chạm sàn êm rồi đẩy nhẹ tay hỗ trợ đùi sau kéo người lên.'],
      ['Hai bàn tay luôn giơ sẵn trước ngực để đón sàn!', 'Kìm chậm 4 giây là phần ăn tiền nhất', 'Giữ hông duỗi thẳng không chổng mông'],
      ['Gập hông lùi mông ra sau ăn gian.', 'Không giơ tay kịp đập ngực xuống sàn.'],
      ['Cơ gân kheo rất dễ căng chuột rút buổi đầu — chỉ làm 2 hiệp × 4–5 pha âm chậm tuần đầu tiên!']),

    ex('bw-single-glute-bridge', 'Nâng hông một chân nằm sàn', 'Single-Leg Glute Bridge', 'unilateral', ['Mông', 'Đùi sau'], 'bodyweight', 'bodyweight_plus', 'hinge',
      'Kích hoạt và làm khỏe từng bên cơ mông ngay trên sàn phòng không cần ghế tựa.', '3 hiệp × 10–15 mỗi bên • nghỉ 45–60 giây • RIR 1–2.',
      ['db-hip-thrust', 'bb-hip-thrust', 'mach-hip-thrust', 'cab-glute-kickback'],
      ['Nằm ngửa trên thảm, co một gối đặt gót chân cách mông ~20–25cm; chân còn lại co gối ôm hướng về ngực (giúp khóa thắt lưng không bị ưỡn!).', 'Ấn nhẹ hai cánh tay xuống sàn giữ vững vai.'],
      ['Đạp gót chân trụ đẩy hông thẳng lên cao và siết chặt mông 1–2 giây ở đỉnh.', 'Hạ hông chậm gần chạm thảm rồi đẩy tiếp.'],
      ['Co gối chân rảnh về ngực giúp tắt hẳn ưỡn lưng dưới!', 'Đạp qua gót chân trụ', 'Siết giữ 2 giây ở đỉnh'],
      ['Duỗi thẳng chân rảnh vung lấy đà và ưỡn thắt lưng.', 'Đặt gót chân quá xa mông làm chuột rút đùi sau.'],
      ['Có thể đặt một quả tạ đơn ngang hông bên chân trụ khi đã làm nhẹ nhàng trên 15 reps.']),

    ex('bw-sliding-leg-curl', 'Trượt gót gập đùi sau trên sàn', 'Sliding Floor Hamstring Curl', 'bodyweight', ['Đùi sau', 'Mông'], 'bodyweight', 'bodyweight_plus', 'knee_isolation',
      'Biến sàn gạch trơn tại nhà + chiếc khăn/tất thành máy gập đùi sau kết hợp duỗi hông cực rát.', '3 hiệp × 8–12 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['db-leg-curl', 'band-leg-curl', 'mach-lying-leg-curl', 'bw-nordic-curl'],
      ['Nằm ngửa trên sàn trơn (gạch men/gỗ), đặt hai gót chân lên chiếc khăn gấp hoặc đĩa trượt (sliders).', 'Nâng hông lên tư thế Glute Bridge trước khi trượt.'],
      ['Giữ mông không chạm sàn, trượt chậm hai gót chân duỗi dài ra xa trong 3 giây.', 'Kéo mạnh hai gót trượt ngược về sát mông đồng thời nâng cao hông trở lại (hoặc hạ mông ở đáy kéo về nếu mới tập).'],
      ['Pha trượt ra 3 giây giữ mông lơ lửng khỏi sàn', 'Ấn mạnh gót xuống khăn để kéo về', 'Móc mũi chân lên'],
      ['Để mông rớt bệt xuống sàn ngay từ đầu.', 'Ưỡn lưng dưới thay vì gồng bụng.'],
      ['Nếu chưa đủ khỏe để kéo ngược lên khi nâng hông: trượt ra giữ hông cao 4 giây, hạ mông thu chân về rồi nâng hông lặp lại!']),

    ex('bw-wall-sit', 'Dựa tường tấn tĩnh (Wall Sit)', 'Isometric Wall Sit', 'timed', ['Đùi trước', 'Mông'], 'bodyweight', 'bodyweight_plus', 'squat',
      'Giữ co đẳng trường giúp bơm máu nuôi gân bánh chè (giảm đau gân gối hiệu quả) và rèn sức bền đùi trước.', '3 hiệp × 30–60 giây • nghỉ 60 giây • RIR 1–2.',
      ['mach-leg-extension', 'bw-sissy-squat', 'strength-a-2', 'band-squat'],
      ['Dựa toàn bộ lưng phẳng vào bức tường nhẵn, bước hai bàn chân ra trước rộng bằng vai.', 'Trượt lưng xuống tới khi đùi tạo góc 90 độ (hoặc 110 độ nếu mới phục hồi gân gối), ống quyển thẳng đứng.'],
      ['Đặt hai tay dọc tường hoặc ôm tạ đơn trước ngực, đạp đều cả bàn chân giữ tĩnh suốt thời gian mục tiêu.', 'Thở sâu đều đặn cho tới hết giờ rồi tựa tay đứng lên.'],
      ['Không đặt hai tay tì đè lên đầu gối ăn gian!', 'Thắt lưng dán sát mặt tường', 'Thở đều không nín thở'],
      ['Chống hai khuỷu tay lên đùi gánh hộ chân.', 'Chân đặt quá gần tường làm gót nhấc bổng.'],
      ['Theo nghiên cứu vật lý trị liệu gân bánh chè, giữ tĩnh 45 giây × 3–4 hiệp rất tốt trước buổi tập chân khi gối hơi ê.']),

    ex('bw-tibialis-raise', 'Nhấc mũi chân dựa tường (Tibialis Raise)', 'Wall Tibialis Raise', 'bodyweight', ['Bắp chân'], 'bodyweight', 'bodyweight_plus', 'calf',
      'Làm khỏe cơ chày trước (tibialis anterior) mặt trước ống quyển — lá chắn chống đau ống đồng khi chạy bộ và nhảy dây.', '2–3 hiệp × 15–25 reps • nghỉ 45 giây • RIR 1–2.',
      ['strength-c-3', 'db-single-calf-raise', 'mob-ankle-knee-wall', 'cardio-0'],
      ['Dựa mông và lưng trên vào tường, bước hai gót chân ra xa tường khoảng 30–45cm (bước càng xa càng nặng!).', 'Khóa thẳng hai đầu gối giữ mông áp tường.'],
      ['Nhấc mạnh toàn bộ hai bàn chân và các ngón chân ngược lên về phía ống quyển cao hết mức, giữ 1 giây.', 'Hạ chậm hai bàn chân xuống sát sàn không đập bệt rồi nhấc tiếp.'],
      ['Gối giữ thẳng tắp', 'Móc mũi chân lên cao tối đa giữ 1 giây', 'Muốn nhẹ hơn: lùi gót lại gần tường'],
      ['Gập chùng đầu gối và đẩy mông rời tường.', 'Làm liến thoắng 1/3 biên độ.'],
      ['Cực kỳ đáng làm 2 hiệp trước hoặc sau buổi Run-Walk / Jump Rope để hết hẳn mỏi rát ống quyển!']),

    ex('bw-plank', 'Plank cẳng tay chuẩn (RKC Plank)', 'Forearm RKC Plank', 'timed', ['Core'], 'bodyweight', 'bodyweight_plus', 'core_anti_extension',
      'Gồng chủ động toàn thân kiểu RKC giúp đạt hiệu quả kích hoạt lõi bụng trong 30 giây gấp nhiều lần nằm chờ 3 phút.', '3 hiệp × 25–45 giây • nghỉ 45–60 giây • RIR 1–2.',
      ['bw-hollow-hold', 'strength-a-4', 'bw-ab-wheel', 'bw-side-plank'],
      ['Chống hai cẳng tay song song trên thảm với khuỷu ngay dưới vai, hai mũi chân chống sàn rộng bằng hông.', 'Cuộn nhẹ xương chậu ra sau (posterior pelvic tilt) làm phẳng lưng dưới.'],
      ['Chủ động kéo hai khuỷu tay hướng về phía mũi chân (không trượt thật) đồng thời siết cứng mông và đùi 100%.', 'Thở nông có kiểm soát sau lớp cơ bụng đang gồng cứng suốt 25–45 giây.'],
      ['Kéo ngầm khuỷu tay lại gần mũi chân tạo độ rung cơ bụng!', 'Siết cứng mông như kẹp đồng xu', 'Không võng thắt lưng dù chỉ 1cm'],
      ['Thả võng thắt lưng treo người lên dây chằng cột sống để câu giờ lâu.', 'Nín thở đỏ mặt suốt hiệp.'],
      ['Khi mông bắt đầu rớt hoặc lưng dưới mỏi thay vì bụng cháy, kết thúc hiệp ngay lập tức.']),

    ex('bw-side-plank', 'Plank nghiêng một bên (Side Plank)', 'Side Forearm Plank', 'timed', ['Core'], 'bodyweight', 'bodyweight_plus', 'core_anti_rotation',
      'Bài cột sống McGill Big-3 kinh điển làm khỏe cơ vuông thắt lưng, liên sườn và mông nhỡ bảo vệ đĩa đệm.', '2–3 hiệp × 25–45 giây mỗi bên • nghỉ 45 giây • RIR 1–2.',
      ['outdoor-3', 'cab-pallof-press', 'bw-copenhagen-plank', 'kb-suitcase-carry'],
      ['Nằm nghiêng chống một cẳng tay vuông góc ngay dưới vai, hai bàn chân chồng lên nhau hoặc đặt chân trên bước ra trước gót chân dưới.', 'Tay trên chống hông hoặc đặt lên vai đối diện.'],
      ['Đẩy hông rời sàn tạo đường thẳng tắp từ đỉnh đầu qua xương ức, hông tới mắt cá chân.', 'Giữ hông đẩy cao và đẩy sàn xa khỏi vai trụ suốt hiệp rồi đổi bên.'],
      ['Khuỷu trụ đặt thẳng ngay dưới mỏm vai', 'Đẩy hông cao không để xệ xuống thảm', 'Mắt nhìn ngang, đầu không chúi'],
      ['Xoay úp ngực hướng xuống sàn.', 'Đặt khuỷu trụ quá xa làm trượt mỏi khớp vai.'],
      ['Nếu đau đầu gối hoặc cổ chân khi chồng chân, gập gối chân dưới 90 độ làm điểm tì ngắn hơn rất êm.']),

    ex('bw-copenhagen-plank', 'Plank nghiêng kẹp ghế (Copenhagen Plank)', 'Copenhagen Adductor Plank', 'timed', ['Core', 'Đùi trước'], 'bodyweight', 'bodyweight_plus', 'core_anti_rotation',
      'Đồng thời rèn lõi nghiêng và làm khỏe gân cơ khép háng phòng ngừa chấn thương háng cực hiệu quả.', '2–3 hiệp × 15–30 giây mỗi bên • nghỉ 45–60 giây • RIR 2.',
      ['bw-side-plank', 'mach-hip-adduction', 'db-sumo-squat', 'mob-cossack-squat'],
      ['Nằm nghiêng vuông góc trước ghế tập, đặt mặt trong ĐẦU GỐI chân trên (bản vừa) hoặc CỔ CHÂN trên (bản khó) lên mặt ghế.', 'Chống cẳng tay dưới ngay dưới vai.'],
      ['Ấn chân trên xuống mặt ghế để nhấc bổng hông và chân dưới rời khỏi sàn tạo đường thẳng.', 'Giữ hông cao và không xoay vặn người suốt 15–30 giây.'],
      ['Bắt đầu bằng bản đặt ĐẦU GỐI lên ghế trước (cánh tay đòn ngắn an toàn cho khớp gối!)', 'Nhấc luôn chân dưới lơ lửng sát gầm ghế', 'Hông thẳng hàng vai'],
      ['Tập ngay bản đặt mắt cá chân xa tắp khi cơ khép còn yếu gây đau mặt trong đầu gối.', 'Để hông gập chữ V ra sau.'],
      ['Luôn ưu tiên đặt phần đùi sát gối lên đệm ghế êm trong 4 tuần đầu tiên!']),

    ex('bw-hollow-hold', 'Giữ thân hình thuyền (Hollow Body Hold)', 'Hollow Body Hold', 'timed', ['Core'], 'bodyweight', 'bodyweight_plus', 'core_anti_extension',
      'Nền tảng kiểm soát khung chậu - xương sườn của thể dục dụng cụ giúp chống ưỡn lưng trong mọi bài đẩy và kéo xà.', '3 hiệp × 20–40 giây • nghỉ 45 giây • RIR 1–2.',
      ['strength-a-4', 'bw-plank', 'bw-ab-wheel', 'outdoor-5'],
      ['Nằm ngửa trên thảm, ấn chặt toàn bộ vùng thắt lưng dán khít xuống mặt sàn không chừa một khe hở nào.', 'Nhấc hai vai rời sàn, thu nhẹ cằm.'],
      ['Duỗi hai chân ra trước ở góc cao vừa đủ (45–60 độ, khỏe hơn thì hạ thấp 20–30 độ) và đưa tay dọc thân hoặc qua đầu.', 'Giữ thắt lưng dán chết xuống sàn 100% thời gian; nếu lưng nảy lên một chút phải co nhẹ gối lại ngay!'],
      ['Thắt lưng dán kín sàn là điều kiện SỐ 1!', 'Hạ chân vừa sức giữ lưng dính thảm', 'Thở ngắn đều'],
      ['Hạ chân sát đất khoe độ khó nhưng thắt lưng cong vồng lên khỏi sàn (sai hoàn toàn và hại lưng!).', 'Gồng cứng cổ kéo đầu bằng tay.'],
      ['Thà co một gối hoặc để tay xuôi thân mà thắt lưng dán sàn còn tốt hơn gấp 10 lần duỗi thẳng mà hở lưng.']),

    ex('bw-hanging-leg-raise', 'Treo xà nâng thẳng chân', 'Hanging Straight-Leg Raise', 'bodyweight', ['Core'], 'bodyweight', 'bodyweight_plus', 'core_anti_extension',
      'Phiên bản nâng cao của Hanging Knee Raise tác động cực mạnh vào cơ bụng thẳng dưới và cơ gập hông.', '3 hiệp × 6–12 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['outdoor-5', 'cab-crunch', 'bw-ab-wheel', 'bw-hollow-hold'],
      ['Treo người chắc trên xà đơn, hơi ấn bả vai kích hoạt nhẹ để giữ thân không lắc.', 'Duỗi hai chân khép sát nhau phía trước nhẹ.'],
      ['Nâng hai chân gần thẳng lên vượt quá góc 90 độ đồng thời CUỘN XƯƠNG CHẬU hướng lên ngực (để ăn bụng chứ không chỉ gập hông!).', 'Hạ chậm 3 giây về vị trí treo thẳng mà không lấy đà vung ra sau.'],
      ['Cuộn mông hướng lên trước ở nửa trên đường đi!', 'Hạ chậm 3 giây triệt tiêu đung đưa', 'Có thể dùng straps nếu mỏi cẳng tay'],
      ['Chỉ đá chân tới đúng 90 độ với lưng phẳng lì (chỉ ăn gập hông).', 'Đánh đu cả người như quả lắc đồng hồ.'],
      ['Nếu gân kheo căng không thẳng gối được, hơi chùng gối 15 độ miễn là cuộn được xương chậu ở đỉnh.']),

    ex('bw-ab-wheel', 'Lăn con lăn bụng (Ab Wheel Rollout)', 'Ab Wheel Rollout', 'bodyweight', ['Core', 'Lưng'], 'bodyweight', 'bodyweight_plus', 'core_anti_extension',
      'Một trong những bài chống duỗi cột sống kích hoạt điện cơ bụng (EMG) cao nhất từng được đo.', '3 hiệp × 6–12 reps • nghỉ 60–75 giây • RIR 1–2.',
      ['bw-plank', 'bw-hollow-hold', 'cab-crunch', 'strength-a-4'],
      ['Quỳ hai gối trên đệm êm, hai tay nắm con lăn đặt dưới vai.', 'QUAN TRỌNG: Cuộn nhẹ mông vào trong và hơi gù nhẹ bụng trên (tư thế con mèo nhẹ) TRƯỚC khi bắt đầu lăn!'],
      ['Từ từ đẩy con lăn và cả hông tiến ra trước cùng nhau tới biên độ tối đa mà bụng vẫn giữ cuộn không sập võng thắt lưng.', 'Ép cơ bụng và xô kéo con lăn lăn ngược về dưới vai.'],
      ['Cuộn xương chậu xuyên suốt từ đầu tới cuối!', 'Dùng bức tường phía trước làm điểm chặn chuẩn biên độ rất thông minh', 'Hông đi ra trước cùng bánh xe'],
      ['Võng ưỡn thắt lưng ở điểm xa nhất gây đau nhói cột sống ngay lập tức.', 'Lùi mông ngồi về gót chân ăn gian khi kéo về.'],
      ['Quỳ cách tường ~80–100cm để bánh xe chạm tường dừng lại an toàn, sau khỏe mới lùi xa tường dần!']),

    // ==================== 6. RESISTANCE BAND (16) ====================
    ex('band-chest-press', 'Đẩy ngực ngang dây band', 'Resistance Band Chest Press', 'band', ['Ngực', 'Tay sau', 'Vai'], 'band', 'bodyweight_plus', 'horizontal_push',
      'Giải pháp đẩy ngực ngang nhanh gọn khi đi công tác/du lịch hoặc làm bài bơm máu cuối buổi ở nhà.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['strength-a-0', 'strength-c-0', 'cab-chest-press', 'band-pushup', 'mach-chest-press'],
      ['Neo dây PowerBand ngang ngực vào cột chắc phía sau (hoặc quàng qua lưng trên dưới hai nách).', 'Bước chân trước chân sau giữ vững, hai tay nắm dây ngang sườn ngực.'],
      ['Đẩy mạnh hai tay hội tụ ra trước ngực và ép chặt cơ ngực 1 giây ở đỉnh căng nhất của dây.', 'Trả khuỷu chậm rãi về ngang thân có kiểm soát.'],
      ['Đỉnh duỗi tay là lúc dây căng nhất — giữ 1 giây!', 'Hạ bả vai, mở ngực', 'Chân trước chân sau chống bật ngửa'],
      ['Để dây quàng trượt lên cọ vào cổ gáy.', 'Thả bật tay lùi về quá nhanh.'],
      ['Mặc áo thun có tay khi quàng dây qua lưng để tránh ma sát rát da nách.']),

    ex('band-pushup', 'Hít đất quàng dây band tăng tải', 'Band-Resisted Push-Up', 'band', ['Ngực', 'Tay sau', 'Core'], 'band', 'bodyweight_plus', 'horizontal_push',
      'Tăng kháng lực lũy tiến cho bài Push-up đặc biệt ở nửa trên biên độ giống hệt đeo áo tạ.', '3 hiệp × 8–15 reps • nghỉ 60–90 giây • RIR 1–2.',
      ['strength-c-0', 'strength-a-0', 'bb-bench-press', 'bw-ring-pushup'],
      ['Móc hai đầu dây PowerBand vào lòng hai bàn tay (qua khe ngón cái) rồi quàng vòng dây phẳng ngang qua phần bả vai trên lưng.', 'Vào tư thế hít đất chuẩn thẳng thân.'],
      ['Hạ ngực chạm gần sàn có kiểm soát.', 'Đẩy bùng nổ thắng lực căng tăng dần của dây tới khi thẳng hết tay ở đỉnh.'],
      ['Đặt dây phẳng ngang hai xương bả vai để dây không trượt lên cổ', 'Thân thẳng cứng 1 khối', 'Đẩy dứt khoát tới khóa đỉnh'],
      ['Quàng dây quá cao gần vai làm dây bật trượt lên gáy khi hạ xuống.', 'Võng thắt lưng.'],
      ['Luôn đè chắc lòng bàn tay lên hai đầu dây trên sàn trước khi nhấc gối vào plank.']),

    ex('band-chest-fly', 'Ép ngực đứng với dây band', 'Standing Resistance Band Chest Fly', 'band', ['Ngực', 'Vai'], 'band', 'bodyweight_plus', 'horizontal_push',
      'Tạo lực kháng ngang ở điểm khép hai bàn tay hệt máy cáp đôi ngay tại nhà hoặc công viên.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['cab-mid-fly', 'mach-pec-deck', 'db-flat-fly', 'band-chest-press'],
      ['Quấn cố định giữa sợi dây band quanh cột chắc ngang ngực (hoặc ép một bên tại điểm neo làm từng tay một càng căng!).', 'Bước lên cho dây căng nhẹ sẵn, khuỷu hơi cong mở ngang.'],
      ['Khép vòng hai tay chạm nhau phía trước giữa ngực và giữ siết cứng ngực 1–2 giây.', 'Mở tay chậm rãi về ngang thân không để dây giật ngược.'],
      ['Giữ 1–2 giây ở điểm hai tay chạm nhau!', 'Khuỷu hơi cong cố định', 'Tập từng tay một nếu dây hơi ngắn'],
      ['Đứng quá xa điểm neo khiến dây kéo bẻ vai ra sau quá sâu.', 'Biến thành bài đẩy gập khuỷu.'],
      ['Kiểm tra cột neo nhẵn không có cạnh sắt sắc cứa đứt dây cao su khi đang kéo căng!']),

    ex('band-seated-row', 'Ngồi kéo lưng dây band', 'Seated Resistance Band Row', 'band', ['Lưng', 'Tay trước'], 'band', 'bodyweight_plus', 'horizontal_pull',
      'Mô phỏng hoàn chỉnh máy Seated Cable Row ngay trên thảm phòng ngủ mà không cần bất kỳ trụ neo nào.', '3 hiệp × 12–20 reps • nghỉ 60 giây • RIR 1–2.',
      ['cab-seated-row', 'outdoor-4', 'x-csrow', 'strength-a-1', 'band-single-row'],
      ['Ngồi trên sàn hai chân duỗi trước mặt (gối hơi cong nhẹ), vòng sợi dây band chắc chắn qua giữa hai lòng bàn chân mang giày!', 'Nắm hai bên dây (nắm sâu xuống gần chân hơn nếu muốn nặng hơn), ngồi thẳng lưng mở ngực.'],
      ['Kéo hai khuỷu về sát sườn ra sau lưng và ép chặt hai bả vai giữ 1 giây.', 'Duỗi tay trả dây về chậm rãi mà giữ nguyên lưng thẳng.'],
      ['Móc dây vào GIỮA lòng bàn chân (dưới vòm chân) để không bao giờ tuột!', 'Giữ siết bả vai 1 giây ở đỉnh căng nhất', 'Ngồi cao thẳng lưng'],
      ['Móc hờ dây ở đầu ngón chân và duỗi mũi chân làm dây bắn vọt vào mặt!', 'Gù cong thắt lưng ngồi ngả ra sau.'],
      ['BẮT BUỘC mang giày hoặc quấn dây 1 vòng quanh bàn chân với cổ chân luôn móc ngược về phía người để chống bật tuột dây!']),

    ex('band-single-row', 'Kéo dây band một tay tư thế tấn', 'Split-Stance Single-Arm Band Row', 'band', ['Lưng', 'Tay trước', 'Core'], 'band', 'bodyweight_plus', 'horizontal_pull',
      'Giẫm dây dưới bàn chân trước để tập kéo xô một tay nặng ở bất cứ đâu chỉ trong 5 giây setup.', '3 hiệp × 12–18 mỗi bên • nghỉ 45–60 giây • RIR 1–2.',
      ['strength-a-1', 'cab-single-lat-row', 'band-seated-row', 'kb-gorilla-row'],
      ['Bước chân trái lên trước giẫm đè thật chắc lên vòng dây band, chân phải lùi sau tạo thế tấn gập hông 45 độ.', 'Tay trái chống lên đùi trái đỡ lưng, tay phải nắm dây căng sẵn.'],
      ['Kéo khuỷu tay phải lướt sát sườn về phía túi quần sau, giữ siết xô 1 giây.', 'Thả tay duỗi chậm xuống dưới vai rồi kéo tiếp.'],
      ['Bàn chân trước đè trọn trọng lượng lên dây', 'Tay rảnh tì đùi giải phóng lưng dưới', 'Giữ đỉnh co xô 1 giây'],
      ['Nhấc hờ lòng bàn chân trước làm dây trượt ra.', 'Xoay vặn vai giật dây.'],
      ['Kiểm tra đế giày khô sạch đè chính giữa lòng bàn chân lên dây trước khi kéo mạnh.']),

    ex('band-pull-apart', 'Kéo giãn dây band ngang ngực (Band Pull-Apart)', 'Band Pull-Apart', 'band', ['Vai', 'Lưng'], 'band', 'bodyweight_plus', 'shoulder_isolation',
      'Bài chống gù vai dân văn phòng và khởi động bả vai 60 giây tốt bậc nhất với một sợi dây nhẹ.', '3 hiệp × 15–25 reps • nghỉ 45 giây • RIR 1–2.',
      ['outdoor-1', 'cab-face-pull', 'strength-b-3', 'mach-rear-delt-fly', 'mob-prone-ytw'],
      ['Đứng thẳng cầm một dải dây band nhẹ ngang tầm vai trước mặt, hai tay rộng bằng vai (cầm ngửa lòng bàn tay càng tốt cho xoay ngoài vai!).', 'Hạ xương sườn và ghim vai thấp xa tai.'],
      ['Giữ hai cánh tay thẳng, kéo mở rộng hai tay sang ngang ra sau cho tới khi sợi dây chạm nhẹ ngang ngực giữa.', 'Giữ 1 giây ép vai sau - lưng giữa rồi khép tay chậm về trước mà dây vẫn hơi căng.'],
      ['Thử cầm NGỬA lòng bàn tay để mở ngực cực sướng!', 'Khuỷu duỗi thẳng không gập', 'Xương sườn không ưỡn nhô ra trước'],
      ['Ưỡn bụng đẩy ngực ra chạm dây thay vì mở vai.', 'Nhún cứng cầu vai lên cổ vì chọn dây quá dày.'],
      ['Dùng sợi dây band mỏng nhất (light band), hoặc chỉ cầm 1 sợi đơn thay vì chập đôi vòng dây!']),

    ex('band-overhead-press', 'Đẩy vai đứng giẫm dây band', 'Standing Band Overhead Press', 'band', ['Vai', 'Tay sau'], 'band', 'bodyweight_plus', 'vertical_push',
      'Đẩy vai dọc an toàn khớp với đường kháng lực tăng nhẹ mượt về phía đỉnh khóa tay.', '3 hiệp × 10–15 reps • nghỉ 60 giây • RIR 1–2.',
      ['strength-c-2', 'bb-overhead-press', 'mach-shoulder-press', 'bw-pike-pushup'],
      ['Giẫm một hoặc hai bàn chân lên vòng dây PowerBand (giẫm 1 chân bước tấn trước-sau nếu dây quá căng), đưa dây lên ngang vai trước mặt.', 'Để dây nằm phía ngoài cẳng tay (không cấn cổ tay), gồng chặt mông và bụng.'],
      ['Đẩy thẳng hai tay qua đỉnh đầu đến duỗi hết khuỷu.', 'Hạ chậm 2 giây về ngang xương đòn có kiểm soát.'],
      ['Giẫm 1 chân để giảm lực căng nếu dây nặng', 'Dây đi mặt sau-ngoài cẳng tay rất êm', 'Siết mông chống ưỡn lưng'],
      ['Ưỡn cong thắt lưng ở nửa trên khi dây căng mạnh.', 'Ngửa gập cổ tay quá mức.'],
      ['Chỉ dùng dây lực vừa phải để giữ chuẩn trục thẳng đứng qua đầu.']),

    ex('band-lateral-raise', 'Bay vai ngang với dây band', 'Resistance Band Lateral Raise', 'band', ['Vai'], 'band', 'bodyweight_plus', 'shoulder_isolation',
      'Bơm máu căng tròn cơ vai giữa cực nhanh trong phòng trọ, khách sạn hoặc công viên.', '3 hiệp × 15–20 reps • nghỉ 45 giây • RIR 1–2.',
      ['strength-a-3', 'cab-lateral-raise', 'mach-lateral-raise', 'db-leaning-lateral-raise'],
      ['Đứng một chân giẫm lên vòng dây band mỏng, tay đối diện (hoặc cùng bên) nắm đầu dây bên hông.', 'Hơi mở khóa khuỷu nhẹ cố định, vai thả thấp.'],
      ['Quét cánh tay chếch 20 độ trước mặt lên tới ngang vai và giữ nửa giây.', 'Hạ chậm 2–3 giây không để dây bật tụt nhanh.'],
      ['Tập từng tay một với dây mỏng giúp lực mượt hơn kéo cả hai tay', 'Khuỷu dẫn hướng lên ngang vai', 'Hạ chậm 3 giây'],
      ['Dùng dây quá cứng chỉ nhấc lên được 45 độ rồi nhún vai.', 'Nghiêng người sang bên đối diện kéo dây.'],
      ['Nếu dây vòng kín quá nặng, chỉ nắm MỘT nhánh của vòng dây thay vì nắm chập đôi cả hai nhánh!']),

    ex('band-external-rotation', 'Xoay ngoài khớp vai với dây band', 'Band Shoulder External Rotation', 'band', ['Vai'], 'band', 'bodyweight_plus', 'shoulder_isolation',
      'Bài bảo dưỡng chóp xoay vai 2 phút trước mọi buổi Bench Press / Dip tại nhà.', '2 hiệp × 15–20 reps • nghỉ 30–45 giây • RIR 2–3.',
      ['cab-external-rotation', 'outdoor-1', 'band-pull-apart', 'mob-prone-ytw'],
      ['Đứng thẳng khép hai khuỷu gập 90 độ sát hai bên sườn, hai tay cầm ngửa một nhánh dây band mỏng ngang trước bụng.', 'Mở ngực, thu cằm tự nhiên.'],
      ['Giữ hai khuỷu dán chặt vào mạn sườn làm trục xoay, mở tách hai bàn tay sang hai bên hết biên độ và giữ 1 giây.', 'Trả hai bàn tay chậm về gần nhau trước bụng.'],
      ['Khuỷu dính chặt mạn sườn không rời', 'Mở hai ngón cái chĩa ra hai bên', 'Cảm giác nóng sâu mặt sau khớp vai'],
      ['Tách khuỷu tay ra xa sườn ăn gian.', 'Cầm dây quá ngắn/nặng gây gồng cổ.'],
      ['Làm nhẹ nhàng kiểm soát như bài kích hoạt làm ấm, không giật mạnh.']),

    ex('band-biceps-curl', 'Cuốn tay trước giẫm dây band', 'Standing Band Biceps Curl', 'band', ['Tay trước'], 'band', 'bodyweight_plus', 'elbow_flexion',
      'Lực căng dây tăng mạnh nhất ở nửa trên biên độ giúp vắt kiệt đỉnh co rút bắp tay trước cực sướng.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 0–2.',
      ['strength-b-4', 'cab-bar-curl', 'bb-ez-curl', 'x-hammer'],
      ['Đứng hai bàn chân rộng bằng vai giẫm chắc lên dây band, hai tay nắm ngửa hai bên đùi sao cho ở đáy dây đã hơi căng nhẹ.', 'Ghim hai khuỷu cạnh sườn.'],
      ['Cuốn hai bàn tay lên sát vai và siết cứng bắp tay trước 1 giây ở đỉnh.', 'Hạ chậm 2–3 giây chống lại lực đàn hồi kéo xuống.'],
      ['Đứng rộng chân hơn để tăng tải, hẹp chân lại để giảm tải ngay trong hiệp (mechanical drop-set!)', 'Giữ 1 giây ở đỉnh căng nhất', 'Cổ tay thẳng không gập'],
      ['Để đáy dây chùng thõng mất nửa biên độ.', 'Đung đưa lưng giật dây.'],
      ['Mẹo hay: khi mỏi ở rep 12, bước hai chân khép sát nhau là giảm tải tức thì để cuốn thêm 5 reps cháy cơ!']),

    ex('band-overhead-tri', 'Duỗi tay sau qua đầu với dây band', 'Overhead Band Triceps Extension', 'band', ['Tay sau'], 'band', 'bodyweight_plus', 'elbow_extension',
      'Kéo giãn đầu dài tay sau với dây kháng lực mà không sợ va đập tạ cứng sau đầu.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['x-ohtri', 'cab-overhead-rope-ext', 'x-pushdown', 'db-single-overhead-tri'],
      ['Giẫm gót chân sau lên một đầu vòng dây PowerBand (hoặc neo dây thấp), vòng dây ra sau lưng đưa hai tay nắm đầu trên sau gáy.', 'Bước chân còn lại lên trước giữ thăng bằng, khuỷu hướng chéo lên trần.'],
      ['Duỗi thẳng hai cẳng tay lên trên đỉnh đầu và siết tay sau 1 giây.', 'Hạ cẳng tay chậm về sau gáy cho đầu dài tay sau giãn căng.'],
      ['Hạ xương sườn xuống gồng bụng', 'Khuỷu khép hướng lên không bè ngang', 'Duỗi hết khuỷu ở đỉnh'],
      ['Ưỡn cong thắt lưng ra trước.', 'Đứng thẳng chụm chân dễ ngửa người ra sau.'],
      ['Đảm bảo gót chân sau đè trọn vòng dây dưới sàn trước khi đưa tay lên đầu.']),

    ex('band-squat', 'Squat giẫm dây band', 'Resistance Band Front Squat', 'band', ['Đùi trước', 'Mông'], 'band', 'bodyweight_plus', 'squat',
      'Thêm tải đàn hồi ở nửa trên đường đứng lên — biến thể Squat nhanh gọn khi mang dây đi xa.', '3 hiệp × 12–20 reps • nghỉ 60–75 giây • RIR 1–3.',
      ['strength-a-2', 'kb-goblet-squat', 'bb-back-squat', 'bw-wall-sit'],
      ['Đứng hai bàn chân rộng hơn vai giẫm chắc lên dây PowerBand dày, nâng vòng đầu kia gác lên hai vai trước (kiểu Front Squat) hoặc quàng sau vai.', 'Mở ngực, hít sâu gồng bụng.'],
      ['Ngồi xuống sâu hết biên độ giữa hai hông.', 'Đạp mạnh sàn tăng tốc đứng thẳng thắng lực căng dây lớn dần về đỉnh.'],
      ['Ôm hai tay đỡ vòng dây ngang xương đòn rất êm', 'Xuống sâu có kiểm soát', 'Đạp dứt khoát tới đứng thẳng'],
      ['Quàng dây trực tiếp lên đốt sống cổ gây cấn đau gáy.', 'Gối chụm vào trong khi lên.'],
      ['Đặt dây lên phần thịt cơ vai trước giống Front Squat luôn dễ chịu hơn quàng sau gáy trần.']),

    ex('band-good-morning', 'Gập hông Good Morning với dây band', 'Resistance Band Good Morning', 'band', ['Đùi sau', 'Mông', 'Lưng'], 'band', 'bodyweight_plus', 'hinge',
      'Bài gập hông chuỗi sau an toàn tuyệt vời tại nhà giúp bơm máu lưng dưới, mông và đùi sau mà không nén nặng cột sống.', '3 hiệp × 12–20 reps • nghỉ 60 giây • RIR 1–2.',
      ['bb-good-morning', 'mach-back-extension', 'cab-pull-through', 'strength-b-0'],
      ['Bước hai chân rộng bằng hông giẫm đè lên dây PowerBand, cúi xuống quàng đầu kia qua vai trên/sau gáy (lót khăn mỏng hoặc cổ áo cao cho êm).', 'Hai tay nắm hờ hai bên dây trước ngực để giảm tì cổ, đứng thẳng lên.'],
      ['Giữ gối hơi chùng, đẩy mông xa ra sau cho thân gập gần song song sàn tới khi căng đùi sau.', 'Đạp sàn siết chặt mông kéo người đứng thẳng thắng lực dây căng dần.'],
      ['Hai tay nắm kéo nhẹ dây trước vai cho êm cổ', 'Lưng phẳng tắp từ đầu tới mông', 'Siết mông khóa hông ở đỉnh'],
      ['Cong tròn lưng dưới khi hạ.', 'Ngửa cổ nhìn thẳng gương trước mặt khi đang cúi sâu.'],
      ['Cực kỳ thân thiện cho những ngày muốn tập chuỗi sau nhẹ nhàng hồi phục thắt lưng!']),

    ex('band-leg-curl', 'Nằm sấp gập đùi sau với dây band', 'Prone Band Hamstring Curl', 'band', ['Đùi sau'], 'band', 'bodyweight_plus', 'knee_isolation',
      'Biến cột giường/chân ghế nặng và dây band thành máy Lying Leg Curl chuẩn xác tại nhà.', '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      ['db-leg-curl', 'mach-lying-leg-curl', 'mach-seated-leg-curl', 'bw-sliding-leg-curl'],
      ['Buộc một đầu dây band thấp sát sàn vào cột/chân ghế sắt nặng, móc đầu kia qua gót/cổ chân rồi nằm sấp trườn ra xa cho dây căng sẵn.', 'Kê hai cẳng tay dưới trán, ép xương mu dán xuống thảm.'],
      ['Gập gối kéo gót chân về sát mông chống lại lực dây căng mạnh ở đỉnh, giữ 1 giây.', 'Hạ chân chậm 3 giây về vị trí duỗi thẳng.'],
      ['Nằm đủ xa để lúc thẳng chân dây đã hơi căng', 'Ép chặt hông xuống sàn không chổng mông', 'Giữ đỉnh co 1 giây'],
      ['Neo dây vào ghế nhựa nhẹ bị kéo trượt đập vào chân!', 'Nhấc hông bổng khỏi thảm.'],
      ['Chỉ buộc dây vào trụ cố định hoặc chân giường/ghế cực nặng không thể dịch chuyển.']),

    ex('band-lateral-walk', 'Bước ngang dây band kích hoạt mông (Monster Walk)', 'Mini-Band Lateral Walk', 'band', ['Mông'], 'band', 'bodyweight_plus', 'hip_isolation',
      'Đánh thức cơ mông nhỡ giữ ổn định khớp gối trước khi Squat/Run hoặc làm bài đốt cháy mông ngang.', '2–3 hiệp × 12–16 bước mỗi hướng • nghỉ 45 giây • RIR 1–2.',
      ['mach-hip-abduction', 'cab-glute-kickback', 'bw-single-glute-bridge', 'mob-90-90-hip'],
      ['Đeo vòng dây band quanh hai bàn chân (tác động mạnh nhất và không xoắn gối!) hoặc ngay trên cổ chân.', 'Hơi đẩy mông ra sau hạ thấp tấn nhẹ ~30 độ (athletic stance), hai mũi chân song song hướng thẳng trước.'],
      ['Bước ngang từng bước nhỏ có kiểm soát sang trái 12–15 bước mà luôn giữ hai chân cách nhau tối thiểu bằng hông để dây không chùng.', 'Đi ngược lại sang phải đủ số bước trong khi thân trên không lắc lư.'],
      ['Đeo dây qua BÀN CHÂN kích hoạt mông hơn đeo trên gối rất nhiều!', 'Mũi chân luôn hướng thẳng trước, không xoay chữ V ra ngoài', 'Không kéo lê chụm sát hai chân'],
      ['Xoay mũi chân chĩa ngang biến cơ căng mạc đùi (TFL) làm thay cơ mông.', 'Nghiêng vẹo vai lắc như chim cánh cụt mỗi bước.'],
      ['Giữ gối đẩy mở thẳng hàng ngón chân thứ hai suốt mọi bước đi.']),

    ex('band-woodchopper', 'Xoay thân chéo với dây band', 'Resistance Band Woodchopper', 'band', ['Core'], 'band', 'bodyweight_plus', 'core_anti_rotation',
      'Rèn cơ chéo bụng xoay thân bùng nổ và kiểm soát phanh lệch tâm tại nhà hay công viên.', '2–3 hiệp × 10–15 mỗi bên • nghỉ 45 giây • RIR 1–2.',
      ['cab-woodchopper', 'outdoor-3', 'cab-pallof-press', 'kb-windmill'],
      ['Neo dây band vào cột ở tầm cao (hoặc giẫm một đầu dưới chân sau để bổ từ thấp lên cao), hai tay nắm đầu dây.', 'Đứng ngang điểm neo rộng hơn vai, giữ tay dài trước ngực.'],
      ['Xoay đồng thời bàn chân trong, hông và lồng ngực kéo dây chéo qua người sang bên kia, giữ 1 giây.', 'Kiểm soát chậm pha trả dây về mà không để dây giật vặn lưng.'],
      ['Xoay từ hông và bàn chân dẫn lực qua bụng', 'Giữ hai tay vươn dài trước xương ức', 'Kiểm soát chặt lúc trả dây'],
      ['Chôn cứng gót chân dưới đất rồi vặn xoắn riêng đốt sống thắt lưng.', 'Dùng bắp tay co kéo dây sát người.'],
      ['Luôn xoay nhấc nhẹ gót chân bên phía dây để khớp hông xoay tự do bảo vệ lưng dưới.']),

    // ==================== 7. KETTLEBELL (14) ====================
    ex('kb-two-hand-swing', 'Vung tạ ấm hai tay (Russian KB Swing)', 'Two-Hand Kettlebell Swing', 'weight', ['Mông', 'Đùi sau', 'Core'], 'kettlebell', 'per_side_db', 'hinge',
      'Bài phát lực bùng nổ bản lề hông (ballistic hip hinge) vừa rèn chuỗi cơ sau vừa tăng thể lực tim mạch cực đỉnh.', '3–4 hiệp × 12–20 reps • nghỉ 60–75 giây • RIR 2.',
      ['cab-pull-through', 'kb-single-swing', 'bb-rdl', 'strength-b-0', 'crd-rowing-erg'],
      ['Đặt tạ ấm trước mặt ~30cm, đứng rộng hơn hông nhẹ, gập hông nắm quai tạ nghiêng về phía mình (hike pass position).', 'Ép chặt nách giữ lưng phẳng cứng.'],
      ['Giật tạ qua háng ra sau (cẳng tay chạm sát bẹn trên, KHÔNG để tạ rớt sâu dưới đầu gối!), rồi búng duỗi hông dứt khoát phóng tạ bay lên ngang ngực.', 'Ở đỉnh tạ lơ lửng không trọng lượng trong khi người đứng thẳng cứng như Plank, rồi chờ tạ rơi chạm sát háng mới gập hông đón nhịp kế!'],
      ['Đây là bài BÚNG HÔNG, hai cánh tay chỉ là hai sợi dây thừng thả lỏng!', 'Đợi cẳng tay gần chạm bụng dưới mới gập hông (chơi trò gan lì với tạ)', 'Đứng thẳng đét như Plank ở đỉnh'],
      ['Squat nhún đầu gối đưa tạ đi quỹ đạo vòng cầu lên xuống.', 'Dùng cơ vai trước gồng nhấc tạ lên cao và ngả ưỡn lưng ra sau ở đỉnh.'],
      ['Đảm bảo tay khô ráo (lau mồ hôi) và khoảng không gian phía trước trống hoàn toàn 3 mét!']),

    ex('kb-single-swing', 'Vung tạ ấm một tay', 'Single-Arm Kettlebell Swing', 'unilateral', ['Mông', 'Đùi sau', 'Core'], 'kettlebell', 'per_side_db', 'hinge',
      'Thêm lực chống xoay chéo vai - hông lên toàn bộ lõi bụng và lưng trên so với vung hai tay.', '3 hiệp × 10–15 mỗi tay • nghỉ 60–75 giây • RIR 2.',
      ['kb-two-hand-swing', 'db-single-leg-rdl', 'cab-pull-through', 'kb-clean-and-press'],
      ['Đặt tạ ấm trước mặt, đứng rộng hơn vai nhẹ, một tay nắm quai tạ, tay rảnh mở tự nhiên để đánh nhịp đối xứng.', 'Mở ngực, ép xô bên tay cầm tạ xuống xa tai.'],
      ['Kéo tạ qua háng rồi búng hông phóng tạ lên ngang ngực trong khi giữ hai vai phẳng ngang không xoay lệch.', 'Đón tạ sát háng bằng gập hông, làm đủ reps một bên hoặc đổi tay ngay điểm lơ lửng ngang ngực.'],
      ['Ép chặt xô giữ vai tay cầm không bị tạ kéo trồi ra trước', 'Tay rảnh đánh cùng nhịp vào sát thân ở đỉnh', 'Hông và vai vuông góc phía trước'],
      ['Để tạ kéo vặn lệch vai chúi xuống ở đáy.', 'Đổi tay ở dưới thấp sát háng dễ trượt tuột.'],
      ['Chỉ đổi tay ở đúng khoảnh khắc đỉnh ngang ngực khi quả tạ đang lơ lửng không trọng lượng.']),

    ex('kb-goblet-squat', 'Goblet Squat với tạ ấm', 'Kettlebell Goblet Squat', 'weight', ['Đùi trước', 'Mông', 'Core'], 'kettlebell', 'per_side_db', 'squat',
      'Hai sừng quai tạ ấm thiết kế sinh ra để ôm Goblet Squat thoải mái và giữ lưng thẳng tự nhiên nhất.', '3 hiệp × 8–15 reps • nghỉ 75–90 giây • RIR 1–3.',
      ['strength-a-2', 'kb-front-rack-squat', 'bb-front-squat', 'mach-leg-press', 'band-squat'],
      ['Nắm hai bên sừng quai tạ ấm (hoặc úp ngược đáy chuông lên trên), ôm sát ngay trước xương ức.', 'Chân rộng hơn vai chút, mũi chân mở 15–30 độ, khuỷu khép hướng thẳng xuống.'],
      ['Hít sâu brace bụng, ngồi thẳng xuống sâu giữa hai hông sao cho hai khuỷu lọt nhẹ vào mặt trong hai gối.', 'Đạp toàn bàn chân xuống sàn đẩy thẳng người lên.'],
      ['Giữ quả tạ cách ngực 2cm (không tựa bệt làm lười lưng trên)', 'Ngồi vào giữa hai gót chân', 'Khuỷu tay chỉ thẳng xuống sàn'],
      ['Để tạ rơi xa ngực kéo cong lưng trên.', 'Dùng hai khuỷu tì đẩy banh đầu gối ở đáy khi đang tải nặng.'],
      ['Bài khởi động mở hông (với tạ nhẹ) kiêm bài chân chính tại nhà cực kỳ an toàn cho thắt lưng.']),

    ex('kb-front-rack-squat', 'Squat hai tạ ấm trước ngực', 'Double Kettlebell Front Rack Squat', 'weight', ['Đùi trước', 'Core', 'Mông'], 'kettlebell', 'per_side_db', 'squat',
      'Khi một quả Goblet Squat đã nhẹ, gác cặp tạ ấm ở vị trí Front Rack nhân đôi tải trọng lên chân và lõi bụng.', '3–4 hiệp × 6–10 reps • nghỉ 90–120 giây • RIR 2.',
      ['bb-front-squat', 'strength-a-2', 'kb-goblet-squat', 'mach-hack-squat'],
      ['Clean gọn hai quả tạ ấm lên vị trí Front Rack: bầu tạ nằm gọn trong tam giác giữa cẳng tay và bắp tay trước ngực, cổ tay thẳng tắp!', 'Hít sâu nén chặt ổ bụng 360 độ.'],
      ['Ngồi xuống sâu kiểm soát trong khi chống lại lực hai quả tạ muốn kéo gập ngực về trước.', 'Thở ngắn sức nén ở điểm vượt đáy và đạp mạnh đứng thẳng.'],
      ['Hai cẳng tay dựng đứng, cổ tay thẳng không ngửa!', 'Hai ngón cái chạm gần xương ức', 'Gồng cứng lưng trên và bụng'],
      ['Để hai khuỷu bè rộng sang ngang làm quả tạ đè sập vai và cổ tay.', 'Cong lưng trên ở đáy squat.'],
      ['Đeo băng thấm mồ hôi cổ tay (sweatbands) giúp bầu tạ gang tì lên cẳng tay êm ái không cấn xương.']),

    ex('kb-clean-and-press', 'Giật và đẩy vai một tay tạ ấm (Clean & Press)', 'Single-Arm Kettlebell Clean and Press', 'unilateral', ['Vai', 'Mông', 'Core'], 'kettlebell', 'per_side_db', 'vertical_push',
      'Chuỗi toàn thân kinh điển nối liền lực phát hông dưới thân với sức mạnh đẩy dọc vai trên thân.', '3–4 hiệp × 5–8 mỗi bên • nghỉ 90–120 giây • RIR 2.',
      ['kb-single-press', 'strength-c-2', 'bb-overhead-press', 'bb-landmine-press'],
      ['Đặt tạ ấm trước chân, gập hông nắm quai tạ một tay.', 'Kéo tạ qua háng rồi búng hông kéo sát tạ dọc thân như kéo khóa áo (zip the coat) luồn bàn tay êm vào quai về tư thế Rack trước ngực.'],
      ['Từ tư thế Rack: siết chặt mông, đùi và bụng rồi đẩy thẳng quả tạ lên khóa vững trên đỉnh đầu.', 'Hạ tạ có kiểm soát về lại Rack trước ngực rồi mới thả nhịp nhàng qua háng sang pha Clean kế tiếp!'],
      ['Kéo tạ sát áo khi Clean để bầu tạ lăn êm lên cẳng tay, KHÔNG quăng xa rồi đập rầm vào cổ tay!', 'Luôn luồn xiên bàn tay sâu qua góc quai tạ', 'Siết cứng mông trước khi Press'],
      ['Quăng tạ vòng cung rộng ra trước khiến bầu tạ lật đập bầm tím cẳng tay.', 'Ưỡn nghiêng lườn khi đẩy nặng.'],
      ['Tập thuần thục nhịp Clean êm ru không tiếng động với tạ nhẹ trước khi nâng tạ nặng.']),

    ex('kb-turkish-getup', 'Đứng dậy Thổ Nhĩ Kỳ với tạ ấm (Turkish Get-Up)', 'Kettlebell Turkish Get-Up', 'unilateral', ['Core', 'Vai', 'Mông'], 'kettlebell', 'per_side_db', 'core_anti_rotation',
      'Bài tập toàn thân 7 bước xây dựng độ ổn định khớp vai 360 độ, sức mạnh lõi chéo và linh hoạt khớp hông.', '2–3 hiệp × 2–3 mỗi bên • nghỉ 60–90 giây • RIR 2.',
      ['kb-windmill', 'kb-suitcase-carry', 'outdoor-3', 'cab-pallof-press'],
      ['Nằm nghiêng ôm bầu tạ ấm lăn ngửa người lên rồi đẩy thẳng tay cầm tạ (VD: tay phải) vuông góc trần; co gối chân phải đặt bàn chân sàn, tay trái và chân trái mở chéo 45 độ.', 'Khóa thẳng khuỷu tay phải và cổ tay thẳng tắp.'],
      ['Đạp gót phải cuộn người lên cẳng tay trái → chống bàn tay trái → nhấc hông luồn gối trái ra sau dưới hông → dựng thẳng người thành quỳ tấn → đứng thẳng dậy.', 'Đi lùi ngược lại từng bước có kiểm soát hoàn toàn về tư thế nằm ngửa trong khi cánh tay cầm tạ LUÔN chỉ thẳng lên trần!'],
      ['Mắt nhìn lên quả tạ suốt nửa đầu cho tới khi dựng thẳng thân quỳ', 'Cánh tay cầm tạ luôn thẳng đứng vuông góc mặt đất', 'Đi từng nấc chậm rãi dứt khoát, không vội'],
      ['Ngồi bật thẳng bụng dậy như Sit-up thay vì lăn chéo lên cẳng tay.', 'Gập chùng khuỷu tay đang đỡ tạ trên đầu!'],
      ['Tập không tạ (đặt chiếc giày úp lên nắm tay!) cho thuộc làu các bước trước; dừng hạ tạ ngay nếu khuỷu tay trên đầu bắt đầu rung.']),

    ex('kb-gorilla-row', 'Chèo lưng luân phiên tạ ấm (Gorilla Row)', 'Kettlebell Gorilla Row', 'unilateral', ['Lưng', 'Tay trước', 'Core'], 'kettlebell', 'per_side_db', 'horizontal_pull',
      'Đứng tấn rộng đè một tay lên quả tạ dưới sàn trong khi tay kia chèo mạnh tạo lực đối kháng cực chắc cho xô và core.', '3 hiệp × 8–12 mỗi bên • nghỉ 75 giây • RIR 1–2.',
      ['strength-a-1', 'db-renegade-row', 'bb-pendlay-row', 'band-single-row'],
      ['Đặt hai quả tạ ấm cạnh nhau giữa hai bàn chân đứng rộng kiểu Sumo, gập hông hạ thấp mông sao cho lưng phẳng gần song song sàn.', 'Hai tay nắm hai quai tạ ấm vững chãi.'],
      ['Ấn mạnh tay trái đè quả tạ trái xuống sàn làm trụ cứng, đồng thời kéo mạnh quả tạ phải lên sát mạn sườn.', 'Đặt quả tạ phải chạm sàn rồi lập tức ấn nó xuống để kéo bên trái luân phiên.'],
      ['Ấn mạnh tay trụ xuống tạ kia giúp khóa cứng core cực phê!', 'Hông giữ thấp tĩnh, lưng phẳng lì', 'Kéo khuỷu sát sườn'],
      ['Dùng tạ đơn tròn không vững thay cho tạ ấm đế phẳng.', 'Nhổm hông giật lưng mỗi nhịp kéo.'],
      ['Chỉ thực hiện với cặp tạ ấm đế rộng phẳng vững trên nền sàn không trơn!']),

    ex('kb-rdl', 'Romanian Deadlift với tạ ấm', 'Kettlebell Romanian Deadlift', 'weight', ['Đùi sau', 'Mông', 'Lưng'], 'kettlebell', 'per_side_db', 'hinge',
      'Quai tạ ấm gọn giữa hoặc hai bên chân cho phép tâm trọng lực nằm ngay sát trục cơ thể rất êm thắt lưng.', '3 hiệp × 8–15 reps • nghỉ 75–90 giây • RIR 2.',
      ['strength-b-0', 'bb-rdl', 'db-single-leg-rdl', 'cab-pull-through'],
      ['Đứng rộng bằng hông cầm một quả tạ ấm lớn bằng hai tay giữa đùi hoặc cầm cặp tạ ấm hai bên.', 'Ép hai nách (như kẹp tờ báo dưới nách!) và mở khóa nhẹ đầu gối.'],
      ['Đẩy mông thẳng ra sau để tạ đi thẳng xuống giữa hai cổ chân tới khi gân kheo căng rõ.', 'Đạp cả bàn chân siết mông đứng thẳng lại.'],
      ['Tưởng tượng kẹp chặt hai quả cam dưới nách suốt hiệp', 'Tạ đi thẳng đứng giữa hai mắt cá chân', 'Mắt nhìn sàn phía trước 1.5m'],
      ['Để tạ trôi vươn ra phía trước mũi chân.', 'Gù lưng trên thả thõng vai.'],
      ['Rất phù hợp để học chuẩn form Hip Hinge trước khi lên Barbell RDL nặng.']),

    ex('kb-single-press', 'Đẩy vai đứng một tay tạ ấm', 'Single-Arm Kettlebell Strict Press', 'unilateral', ['Vai', 'Tay sau', 'Core'], 'kettlebell', 'per_side_db', 'vertical_push',
      'Tâm khối lượng bầu tạ nằm lệch sau cổ tay giúp đường đẩy mở bả vai cực kỳ tự nhiên và êm khớp vai.', '3 hiệp × 6–12 mỗi bên • nghỉ 75–90 giây • RIR 1–2.',
      ['strength-c-2', 'bb-landmine-press', 'bb-overhead-press', 'kb-clean-and-press'],
      ['Clean một quả tạ ấm lên tư thế Rack gọn trước ngực, cẳng tay thẳng đứng, cổ tay thẳng.', 'Đứng rộng bằng vai, siết cứng mông, đùi và nắm chặt nắm đấm tay rảnh để tăng lực phát toàn thân (irradiation)!'],
      ['Đẩy quả tạ theo đường hơi mở nhẹ tự nhiên lên thẳng đỉnh đầu tới khi bắp tay gần tai.', 'Kéo tạ có kiểm soát bằng cơ xô hạ chậm về lại vị trí Rack trước ngực.'],
      ['Siết nắm đấm tay rảnh và mông giúp đẩy khỏe thêm rõ rệt!', 'Tưởng tượng kéo tạ xuống bằng xô ở pha âm', 'Không nghiêng vẹo sườn'],
      ['Gập cổ chân nhún gối ăn gian thành Push Press.', 'Ngửa gập cổ tay làm quai tạ cấn đau lòng bàn tay.'],
      ['Luôn giữ quai tạ nằm chéo qua gốc lòng bàn tay thẳng xuống xương quay cẳng tay.']),

    ex('kb-floor-press', 'Đẩy ngực nằm sàn tạ ấm', 'Kettlebell Floor Press', 'unilateral', ['Ngực', 'Tay sau', 'Vai'], 'kettlebell', 'per_side_db', 'horizontal_push',
      'Mặt sàn giới hạn tự nhiên độ sâu khuỷu tay giúp đẩy nặng một bên cho ngực và tay sau cực kỳ an toàn cho vai.', '3 hiệp × 8–12 mỗi bên • nghỉ 60–75 giây • RIR 1–2.',
      ['strength-a-0', 'db-neutral-bench', 'bb-close-grip-bench', 'strength-c-0'],
      ['Nằm nghiêng ôm sát quai tạ ấm bằng hai tay, lăn ngửa ra sàn an toàn rồi đặt bàn chân co gối chống sàn.', 'Ghim bả vai xuống sàn, cổ tay thẳng đỡ bầu tạ nằm ngoài cẳng tay.'],
      ['Đẩy thẳng quả tạ lên phía trên ngực.', 'Hạ chậm 2 giây cho tới khi mặt sau bắp tay chạm êm xuống sàn, dừng nửa giây rồi đẩy lên.'],
      ['Lăn nghiêng người để lấy và đặt tạ — không kéo tạ xa ngang vai!', 'Chạm nhẹ bắp tay xuống sàn, không đập nảy', 'Gồng bụng chống xoay sườn'],
      ['Đập mạnh khuỷu tay xuống nền sàn cứng.', 'Ngửa cổ tay để bầu tạ bẻ ngược bàn tay.'],
      ['Khi xong hiệp, hạ khuỷu chạm sàn đưa tay kia ôm phụ rồi lăn nghiêng người đặt tạ xuống thảm.']),

    ex('kb-windmill', 'Nghiêng lườn cối xay gió tạ ấm (Windmill)', 'Kettlebell Windmill', 'unilateral', ['Core', 'Vai', 'Đùi sau'], 'kettlebell', 'per_side_db', 'core_anti_rotation',
      'Vừa giữ ổn định vai dưới tải vừa mở giãn gân kheo, hông và làm khỏe lõi nghiêng sâu.', '2–3 hiệp × 5–8 mỗi bên • nghỉ 60 giây • RIR 2.',
      ['kb-turkish-getup', 'cab-woodchopper', 'bw-side-plank', 'mob-thoracic-open-book'],
      ['Đẩy một quả tạ ấm vừa sức khóa thẳng trên đầu (VD: tay phải), xoay mũi cả hai bàn chân chếch ~45 độ sang phía bên trái.', 'Dồn 70% trọng lượng lên chân phải phía sau (chân phải giữ gần thẳng, chân trái trước hơi chùng nhẹ).'],
      ['Đẩy hông phải lùi chéo ra sau đồng thời trượt mặt trong tay trái dọc xuống mặt trong chân trái, mắt nhìn lên quả tạ.', 'Dừng ở độ sâu lưng vẫn thẳng hoàn toàn rồi dùng mông và cơ lườn phải kéo người đứng thẳng dậy.'],
      ['Đây là bài ĐẨY HÔNG CHÉO (hip hinge), không phải uốn cong cột sống sang bên!', 'Mắt khóa chặt nhìn vào quả tạ trên cao', 'Khuỷu tay đỡ tạ thẳng 100%'],
      ['Cúi gập tròn thắt lưng để cố chạm tay xuống đất.', 'Dồn hết trọng lượng sang chân trước.'],
      ['Tập với tạ rất nhẹ để mở khớp hông - ngực chuẩn trước khi nâng tải.']),

    ex('kb-halo', 'Xoay tạ ấm quanh đầu (KB Halo)', 'Kettlebell Halo', 'weight', ['Vai', 'Core'], 'kettlebell', 'per_side_db', 'shoulder_isolation',
      'Mở trơn toàn bộ tầm vận động khớp vai - lưng trên đồng thời bắt khung sườn gồng tĩnh chống đảo.', '2–3 hiệp × 6–8 vòng mỗi chiều • nghỉ 45 giây • RIR 2.',
      ['mob-shoulder-cars', 'db-lu-raise', 'outdoor-1', 'cab-face-pull'],
      ['Đứng thẳng (hoặc quỳ cao hai gối), hai tay nắm hai bên sừng quai tạ ấm lật ngửa đáy chuông lên ngang cằm.', 'Siết mông và ghim chặt khung sườn xuống không cho thân lắc.'],
      ['Quay quả tạ đi vòng sát quanh tai ra sau gáy (lúc ở sau gáy đáy chuông chúc xuống sâu giữa hai bả vai!) rồi vòng qua tai bên kia về trước mặt.', 'Đổi chiều quay ngược lại sau mỗi vòng hoặc sau nửa số reps.'],
      ['Quả tạ đi vòng tròn sát quanh đầu, ĐẦU ĐỨNG YÊN (không né lắc đầu!)', 'Cho tạ chìm sâu sau gáy mở giãn tay sau và vai', 'Khung sườn khóa tĩnh'],
      ['Giơ quả tạ cao lơ lửng trên đỉnh đầu xoay vòng nhỏ xíu mất tác dụng mở vai.', 'Uốn éo cả hông và lưng theo tạ.'],
      ['Cầm chắc hai sừng tạ khô ráo và đi tốc độ chậm kiểm soát quanh gáy.']),

    ex('kb-suitcase-carry', 'Đi bộ xách một bên tạ ấm (Suitcase Carry)', 'Kettlebell Suitcase Carry', 'timed', ['Core', 'Lưng', 'Vai'], 'kettlebell', 'per_side_db', 'carry',
      'Xách nặng lệch một tay buộc cơ vuông thắt lưng và liên sườn bên đối diện làm việc cực mạnh để giữ cột sống thẳng đứng.', '3 hiệp × 30–40 giây mỗi bên • nghỉ 60 giây • RIR 1–2.',
      ['db-farmers-walk', 'bw-side-plank', 'outdoor-3', 'cab-pallof-press'],
      ['Nhấc một quả tạ ấm (hoặc tạ đơn nặng) bằng một tay như xách vali, giữ tạ cách đùi 2–3cm không tì vào chân.', 'Cân chỉnh hai mỏm vai ngang bằng nhau 100%, tay rảnh nắm chặt nắm đấm mở nhẹ sang bên.'],
      ['Bước đi chậm, thẳng hàng và đều đặn trong khi chống lại cả lực kéo xệ vai lẫn lực nghiêng sườn.', 'Hết 30–40 giây, đặt tạ xuống đổi tay đi chiều về.'],
      ['Không nghiêng vẹo người sang bên kia để cân lại, mà đứng THẲNG TẮP như đang không cầm gì!', 'Giữ tạ không đập cọ vào đùi', 'Bước êm chậm như đi trên băng'],
      ['Thả rũ vai cầm tạ trễ xuống thấp hơn vai kia.', 'Nghiêng hẳn người 15 độ sang phía không tạ.'],
      ['Bài cực kỳ giá trị để bảo vệ thắt lưng và tăng độ vững cho Squat / Deadlift!']),

    ex('kb-front-rack-lunge', 'Bước lùi giữ tạ ấm trước ngực', 'Kettlebell Front-Rack Reverse Lunge', 'unilateral', ['Đùi trước', 'Mông', 'Core'], 'kettlebell', 'per_side_db', 'lunge',
      'Giữ một quả tạ ấm ở vị trí Rack lệch một bên ngực vừa tải chân đơn vừa bắt core và mông nhỡ chống đổ ngang.', '3 hiệp × 8–10 mỗi chân • nghỉ 75 giây • RIR 2.',
      ['strength-b-2', 'strength-c-1', 'db-walking-lunge', 'db-step-up'],
      ['Clean một quả tạ ấm lên vị trí Rack trước ngực (giữ bên cùng chân bước lùi để ưu tiên mông nhỡ chân trụ!).', 'Đứng thẳng mở ngực, gồng cứng bụng.'],
      ['Bước lùi dài chân cùng bên tay cầm tạ ra sau, hạ gối sau gần chạm sàn trong khi thân giữ thẳng.', 'Đạp mạnh gót chân trước đứng thẳng dậy về vị trí đầu.'],
      ['Cầm Rack lệch 1 bên bắt lõi bụng làm việc gấp đôi', 'Khuỷu tay Rack tì gọn trước sườn', 'Đạp dứt khoát qua chân trước'],
      ['Để bầu tạ kéo đổ gập vai về trước ở đáy lunge.', 'Bước lùi hẹp chéo sau gót chân trụ gây mất thăng bằng.'],
      ['Có thể cầm hai quả tạ ấm hai bên Rack khi muốn tăng tối đa tải cho cơ đùi và mông.']),

    // ==================== 8. CARDIO (16) ====================
    ex('crd-zone2-run', 'Chạy bộ bền Zone 2 ngoài trời', 'Outdoor Zone 2 Easy Run', 'cardio', ['Đùi trước', 'Bắp chân', 'Mông'], 'cardio', 'bodyweight_plus', 'cardio',
      'Xây dựng nền tảng hiếu khí (mitochondria & thể tích nhát bóp tim), hỗ trợ hồi phục giữa các buổi tạ mà không gây mỏi thần kinh.', '25–45 phút liên tục • vùng nhịp tim 65–75% HRmax • RPE 3–4/10.',
      ['cardio-0', 'crd-incline-walk', 'crd-stationary-bike', 'crd-elliptical'],
      ['Mang giày chạy êm chân, khởi động cổ chân - hông và đi bộ nhanh 3–5 phút.', 'Theo dõi nhịp tim trên đồng hồ hoặc dùng bài kiểm tra nói chuyện trọn câu (Talk Test).'],
      ['Chạy guồng chân ngắn nhẹ nhàng (~165–175 bước/phút) tiếp đất ngay dưới trọng tâm cơ thể.', 'Giữ tốc độ vừa đủ để vẫn hít thở êm và nói được câu dài không hụt hơi suốt 30 phút.'],
      ['Nói được trọn câu thoải mái là chuẩn Zone 2!', 'Guồng bước ngắn êm, không sải chân dài đập gót', 'Chậm lại thành đi bộ nhanh trên dốc nếu nhịp tim vọt cao'],
      ['Chạy quá nhanh rơi vào vùng xám Zone 3–4 gây mỏi chân ảnh hưởng buổi Squat hôm sau.', 'Gồng co hai vai lên cao.'],
      ['Trong thời tiết nóng ẩm TP.HCM nhịp tim dễ trôi cao (cardiac drift) — hãy chỉnh theo nhịp tim và cảm giác thở chứ đừng cố giữ pace!']),

    ex('crd-incline-walk', 'Đi bộ dốc cao máy chạy (12-3-30)', 'Incline Treadmill Power Walk', 'cardio', ['Mông', 'Bắp chân', 'Đùi sau'], 'cardio', 'bodyweight_plus', 'cardio',
      'Đốt năng lượng cao ở vùng nhịp tim Zone 2–3 với lực va đập khớp gối và cổ chân gần bằng không.', '20–35 phút • độ dốc 8–12%, tốc độ 4.2–5.2 km/h • RPE 4–6/10.',
      ['crd-brisk-walk', 'crd-stair-climber', 'cardio-0', 'crd-stationary-bike'],
      ['Chỉnh máy chạy độ dốc từ 8% đến 12% và tốc độ đi bộ vừa sức ~4.5–5.0 km/h.', 'TUYỆT ĐỐI buông tay khỏi thanh vịn trước mặt để đánh tay tự nhiên!'],
      ['Hơi nghiêng nhẹ cả trục người từ cổ chân hướng theo dốc, đạp gót và lăn qua mũi chân đẩy lên.', 'Giữ nhịp bước đều đặn suốt 20–30 phút rồi hạ dốc về 0% đi chậm 2 phút hạ nhiệt.'],
      ['KHÔNG bám tay vịn ngả lưng ra sau (bám tay làm mất 40% lượng calo tiêu hao và triệt tiêu độ dốc!)', 'Thà hạ dốc xuống 8% mà buông tay còn tốt hơn để 15% rồi đu tay', 'Đánh tay nhịp nhàng'],
      ['Nắm chặt đầu máy chạy ngả người vuông góc với băng tải.', 'Bước sải quá dài làm mỏi rát ống quyển.'],
      ['Nếu bắp chân căng cứng ở phút đầu, bắt đầu ở dốc 4% trong 3 phút khởi động rồi mới nâng dần lên 10–12%.']),

    ex('crd-tempo-run', 'Chạy biến tốc Tempo / Interval', 'Interval Tempo Run', 'cardio', ['Đùi trước', 'Đùi sau', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Cải thiện ngưỡng lactate và VO2max trong thời gian ngắn cho tim phổi khỏe vượt bậc.', '20–30 phút tổng (VD: 4×4 phút nhanh xen 3 phút đi bộ/chạy chậm) • RPE 7–8/10.',
      ['crd-air-bike-hiit', 'crd-rowing-erg', 'cardio-0', 'crd-shuttle-run'],
      ['Chỉ tập vào ngày ngủ đủ giấc và cách xa buổi tập chân nặng ít nhất 24–48 giờ.', 'Khởi động kỹ 6–8 phút chạy nhẹ kèm nâng cao đùi, gót chạm mông.'],
      ['Chạy 3–4 phút ở tốc độ nhanh có kiểm soát (khoảng 85–90% HRmax, chỉ nói được 2–3 từ ngắn).', 'Chuyển sang đi bộ hoặc chạy thật chậm 3 phút cho nhịp tim hạ xuống rồi lặp lại 4 tổ, hạ nhiệt 5 phút cuối.'],
      ['Tốc độ tổ thứ 4 phải giữ đều bằng tổ thứ 1 (không bung hết sức ở tổ đầu!)', 'Thân trên thư giãn, đánh khuỷu tay gọn ra sau', 'Hạ nhiệt đi bộ đủ 5 phút cuối'],
      ['Chạy nước rút 100% ở tổ đầu rồi kiệt sức bỏ cuộc.', 'Dừng đứng im đột ngột ngay khi tim đang đập 180 bpm.'],
      ['Dừng ngay nếu thấy choáng váng, tức ngực hoặc đau nhói gân kheo / bắp chân.']),

    ex('crd-stationary-bike', 'Đạp xe tại chỗ Zone 2', 'Stationary Bike Cycling', 'cardio', ['Đùi trước', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Cardio đồng tâm không tải lệch tâm (zero eccentric damage) nên không bao giờ gây đau mỏi cơ hay cản trở tăng cơ đùi.', '25–45 phút • vòng tua 75–90 RPM • RPE 4–5/10.',
      ['crd-elliptical', 'crd-incline-walk', 'crd-zone2-run', 'crd-air-bike-hiit'],
      ['Chỉnh chiều cao yên xe ngang xương hông khi đứng cạnh sao cho ở điểm bàn đạp thấp nhất gối vẫn hơi cong nhẹ ~25–30 độ.', 'Chỉnh kháng lực vừa đủ để bàn đạp có độ đằm không bị quay trơn hẫng chân.'],
      ['Đạp tròn vòng đều đặn ở nhịp ~80–90 vòng/phút giữ nhịp tim ổn định vùng đốt mỡ / hiếu khí.', 'Thả lỏng vai và khuỷu tay đặt nhẹ trên ghi đông.'],
      ['Yên đúng độ cao giúp êm khớp gối 100%', 'Giữ vòng tua 80+ RPM mượt mà', 'Không đè cứng cổ tay lên tay lái'],
      ['Để yên quá thấp làm đau trước gối, hoặc quá cao làm hông phải lắc qua lại mỗi vòng đạp.', 'Chọn kháng lực bằng 0 quay chân rỗng không lên nhịp tim.'],
      ['Lựa chọn cardio số 1 khi đang chấn thương cổ chân hoặc muốn bảo toàn 100% sức phục hồi cho Squat.']),

    ex('crd-air-bike-hiit', 'Đạp xe quạt gió nước rút (Assault Bike HIIT)', 'Air Bike Sprint Intervals', 'cardio', ['Đùi trước', 'Vai', 'Lưng'], 'cardio', 'bodyweight_plus', 'cardio',
      'Cánh quạt gió tăng kháng lực theo hàm mũ càng đạp mạnh càng nặng — đốt calo và rèn VO2max toàn thân không va đập khớp.', '12–18 phút (VD: 8–10 hiệp × 20 giây nhanh / 100 giây đạp chậm) • RPE 8–9/10.',
      ['crd-rowing-erg', 'crd-battle-ropes', 'crd-ski-erg', 'cardio-1'],
      ['Chỉnh yên cao ngang mào chậu và khoảng cách trước-sau để khi tay cầm xa nhất khuỷu vẫn hơi cong nhẹ.', 'Đạp nhẹ nhàng làm nóng toàn thân 3–4 phút.'],
      ['Bùng nổ đồng thời cả đẩy-kéo hai tay và đạp chân mạnh trong 15–20 giây.', 'Giảm ngay về đạp cực nhẹ 90–100 giây hít sâu hồi nhịp tim rồi vào hiệp tiếp.'],
      ['Nghỉ dài gấp 4–5 lần thời gian bứt tốc để giữ công suất thật cao mỗi hiệp!', 'Kéo đẩy tay mạnh ngang ngửa lực đạp chân', 'Ngồi chắc hông trên yên'],
      ['Làm kiểu 30 giây gắt / 15 giây nghỉ khiến sang hiệp 3 chỉ còn lết chậm chạp.', 'Nhảy khỏi xe nằm vật ra sàn ngay sau cú sprint.'],
      ['Luôn đạp thả lỏng rất nhẹ 3 phút cuối buổi để máu từ đùi bơm ngược về tim tránh choáng huyết áp tư thế.']),

    ex('crd-rowing-erg', 'Chèo thuyền máy Concept2 (Rowing Erg)', 'Rowing Machine Ergometer', 'cardio', ['Lưng', 'Đùi trước', 'Mông'], 'cardio', 'bodyweight_plus', 'cardio',
      'Vận động 85% khối lượng cơ toàn thân theo chuỗi Chân - Hông - Tay chuẩn mực, cực tốt cho cả lưng và tim mạch.', '15–30 phút • mức gió (damper) 4–6, nhịp 20–26 nhịp/phút • RPE 5–7/10.',
      ['crd-ski-erg', 'crd-air-bike-hiit', 'kb-two-hand-swing', 'crd-elliptical'],
      ['Chỉnh cần gạt gió bên hông quạt ở mức 4–5 (KHÔNG gạt lên 10!), buộc chặt quai bàn chân ngang ức ngón chân.', 'Nắm nhẹ tay cầm rộng hai đầu, ngồi vươn thẳng lưng ống quyển thẳng đứng ở vị trí đầu (Catch).'],
      ['Thứ tự kéo bắt buộc: ĐẠP CHÂN mạnh (60% lực) → mở NGẢ HÔNG nhẹ (20%) → KÉO TAY về dưới xương sườn (20%).', 'Thứ tự trả về ngược lại hoàn toàn: DUỖI TAY ra trước qua khỏi đầu gối → GẬP HÔNG → rồi mới GẬP GỐI trượt yên về!'],
      ['Đạp chân - Mở lưng - Kéo tay; Trả tay - Gập lưng - Co gối!', 'Chỉnh Damper mức 4–5 chuẩn nước thật, mức 10 chỉ làm hại lưng dưới!', 'Nhịp kéo nhanh 1 giây, trượt về thong thả 2 giây'],
      ['Co gối trượt lên sớm trước khi đưa tay qua khỏi gối làm dây xích lượn sóng va vào gối.', 'Dùng lưng giật ngay từ đầu khi chân chưa đạp.'],
      ['Giữ lưng phẳng dài không gù thắt lưng ở vị trí vươn sát quạt gió.']),

    ex('crd-stair-climber', 'Leo cầu thang máy (StairMaster)', 'Stair Climber Machine', 'cardio', ['Mông', 'Đùi trước', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Leo bậc liên tục đẩy nhịp tim lên nhanh và tác động mạnh vào mông - đùi với tốc độ bước êm.', '15–30 phút • cấp độ 5–8 • RPE 5–7/10.',
      ['crd-incline-walk', 'crd-stationary-bike', 'crd-elliptical', 'db-step-up'],
      ['Bước lên máy nắm nhẹ thanh vịn lúc khởi động máy ở cấp thấp 3–4, sau đó thả tay hoặc chỉ chạm hờ đầu ngón tay giữ thăng bằng.', 'Đặt trọn cả bàn chân lên bậc thang thay vì chỉ nhón hờ mũi chân.'],
      ['Đứng thẳng mở ngực (hơi nghiêng nhẹ thân tự nhiên từ hông) bước từng bậc sâu đều đặn.', 'Giữ tốc độ mà bạn không cần gục người đè khuỷu tay lên mặt máy!'],
      ['Đặt cả gót chân lên bậc để ăn mông và đỡ mỏi bắp chân', 'Không tì đè hai cẳng tay gánh thân người trên bảng điều khiển!', 'Bước lướt êm không dậm mạnh'],
      ['Chỉnh level quá nhanh rồi gập người chống cứng hai tay lên thành máy.', 'Nhìn chằm chằm xuống bậc thang làm mỏi gáy.'],
      ['Lau khô mồ hôi tay và bấm nút giảm cấp về 1 dừng hẳn bậc thang trước khi bước xuống đất!']),

    ex('crd-elliptical', 'Máy chạy trượt tuyết êm khớp (Elliptical)', 'Elliptical Cross-Trainer', 'cardio', ['Đùi trước', 'Mông'], 'cardio', 'bodyweight_plus', 'cardio',
      'Bàn chân luôn tiếp xúc bàn đạp không có pha rơi tiếp đất — lựa chọn êm ái tuyệt đối khi khớp gối hoặc ống đồng đang nhạy cảm.', '20–40 phút • RPE 4–6/10.',
      ['crd-stationary-bike', 'crd-incline-walk', 'crd-rowing-erg', 'cardio-0'],
      ['Bước lên bàn đạp đang đứng yên ở điểm thấp nhất trước, nắm hai cần chuyển động toàn thân.', 'Chỉnh kháng lực từ mức trung bình khá để cơ chân và lưng cùng làm việc.'],
      ['Đạp lướt hình elip mượt mà kết hợp đẩy-kéo tay đối xứng với giữ cả gót chân chạm bàn đạp.', 'Có thể đạp lùi ngược chiều 3–5 phút xen kẽ để đổi nhóm sợi cơ đùi làm việc.'],
      ['Ấn cả gót chân xuống bàn đạp tránh tê mũi bàn chân!', 'Đứng cao thẳng thân, không tựa ưỡn bụng vào khung cố định', 'Cài kháng lực đủ đằm'],
      ['Nhón gót suốt 30 phút làm tê rần các ngón chân.', 'Để kháng lực quá nhẹ làm chân quay văng theo quán tính máy.'],
      ['Chờ bàn đạp dừng hẳn hoàn toàn mới bước xuống sàn.']),

    ex('crd-ski-erg', 'Kéo cáp trượt tuyết máy (SkiErg)', 'SkiErg Conditioning', 'cardio', ['Lưng', 'Core', 'Tay sau'], 'cardio', 'bodyweight_plus', 'cardio',
      'Cardio thân trên hiếm có dùng cơ xô, bụng và tay sau kéo phát lực mà cho đôi chân được nghỉ ngơi hoàn toàn!', '12–20 phút (đều nhịp hoặc hiệp 30s/30s) • RPE 6–8/10.',
      ['crd-rowing-erg', 'cab-straight-arm-pulldown', 'crd-battle-ropes', 'outdoor-2'],
      ['Đứng cách máy khoảng một cánh tay, chân rộng bằng vai, luồn tay qua quai nắm ở trên cao.', 'Chỉnh quạt gió mức 4–6.'],
      ['Vươn cao người hít vào, sau đó gập mạnh cơ bụng + gập nhẹ hông gối đồng thời dùng cơ xô quất hai tay kéo dây xuống qua đùi.', 'Đứng thẳng vươn hai tay trả dây lên cao mượt mà đón nhịp tiếp theo.'],
      ['Phát lực bằng GẬP BỤNG và ÉP XÔ cả khối thân, không phải kéo lẻ tẻ bằng cánh tay!', 'Thở hắt mạnh ra ở mỗi cú quất xuống', 'Gối chỉ nhún nhẹ hỗ trợ'],
      ['Squat sâu tận đáy mỗi cái làm mỏi nhừ đùi thay vì tập thân trên.', 'Đứng quá sát máy làm tay đập vào khung.'],
      ['Tuyệt vời cho ngày hôm sau buổi chân nặng khi đùi đang đau mỏi nhưng vẫn muốn tập cardio chất lượng.']),

    ex('crd-swimming', 'Bơi lội toàn thân', 'Lap Swimming', 'cardio', ['Lưng', 'Vai', 'Core'], 'cardio', 'bodyweight_plus', 'cardio',
      'Môi trường nước nâng đỡ giải áp 100% cột sống và khớp xương, đồng thời mở lồng ngực và làm khỏe xô - vai cực đẹp.', '25–45 phút (bơi sải / bơi ếch xen nghỉ thành hồ) • RPE 4–6/10.',
      ['crd-ski-erg', 'crd-rowing-erg', 'crd-elliptical', 'cardio-2'],
      ['Khởi động xoay kỹ khớp vai, cổ chân và làm quen nước 2–3 phút trước khi bơi.', 'Đeo kính bơi kín mắt giúp giữ cổ thẳng tự nhiên dưới mặt nước.'],
      ['Bơi từng cự ly 50–100m ở tốc độ lướt dài êm ái, thở ra đều dưới nước và nghiêng lấy hơi gọn.', 'Nghỉ 15–30 giây ở thành bể giữa các lượt để giữ kỹ thuật sải tay dài không bị đuối.'],
      ['Thở ra liên tục bằng mũi dưới nước để khi ngoi lên chỉ việc hít vào!', 'Vươn dài người nổi ngang mặt nước giảm lực cản', 'Kéo nước bằng cẳng tay và xô'],
      ['Nín chặt hơi dưới nước làm tim đập gấp và nhanh hụt hơi.', 'Ngẩng cao đầu liên tục trên mặt nước gây mỏi cứng gáy và chìm chân.'],
      ['Tránh bơi bướm hoặc quạt sải cực gắt ngay sau ngày tập vai nặng nếu khớp vai đang mỏi.']),

    ex('crd-brisk-walk', 'Đi bộ nhanh ngoài trời (Rucking / Brisk Walk)', 'Outdoor Brisk Walk', 'cardio', ['Bắp chân', 'Mông'], 'cardio', 'bodyweight_plus', 'cardio',
      'Hình thức tăng tiêu hao năng lượng hằng ngày (NEAT) và giảm stress thần kinh bền vững nhất cho ngày ngủ thiếu (<6h).', '25–50 phút • nhịp 110–125 bước/phút • RPE 3–4/10.',
      ['cardio-0', 'crd-incline-walk', 'cardio-2', 'crd-stationary-bike'],
      ['Mang giày đi bộ êm; có thể đeo balo gọn ôm sát lưng nặng 5–8kg (Rucking) nếu muốn nâng nhịp tim lên Zone 2.', 'Mở vai tự nhiên, mắt nhìn xa phía trước.'],
      ['Đi sải bước linh hoạt đánh nhẹ hai cánh tay tự nhiên từ vai, tiếp gót lăn mượt qua mũi chân đẩy tới.', 'Giữ tốc độ nhanh như đang hơi vội đến cuộc hẹn nhưng vẫn hít thở hoàn toàn bằng mũi được.'],
      ['Ánh nắng sáng sớm + đi bộ nhanh 25 phút giúp chỉnh nhịp sinh học ngủ sâu hơn vào tối đó!', 'Không vừa cúi gằm nhìn điện thoại vừa đi', 'Nếu đeo balo tạ: kéo cao quai ôm sát lưng trên'],
      ['Kéo lê bàn chân hoặc gù cổ lướt điện thoại suốt quãng đường.', 'Đeo balo quá nặng >15% cân nặng ngay buổi đầu.'],
      ['Phương án số 1 thay thế buổi tạ nặng vào những sáng đồng hồ báo thiếu ngủ hoặc HRV tụt sâu!']),

    ex('crd-shadow-boxing', 'Đấm gió di chuyển nhịp độ (Shadow Boxing)', 'Conditioning Shadow Boxing', 'cardio', ['Vai', 'Core', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Cardio linh hoạt ngay trong phòng 2m² không gây tiếng ồn dưới sàn căn hộ, đốt mỡ và giải tỏa căng thẳng cực đã.', '12–20 phút (4–6 hiệp × 3 phút đấm / 1 phút nghỉ) • RPE 6–7/10.',
      ['cardio-1', 'crd-burpee-emom', 'crd-battle-ropes', 'strength-c-4'],
      ['Đứng thủ chân trước chân sau trên ức bàn chân linh hoạt, hai tay che cằm khuỷu ôm sườn.', 'Bấm đồng hồ hiệp 2–3 phút xen 60 giây nghỉ hệt hiệp đấu thật.'],
      ['Kết hợp tung chuỗi đòn thẳng-móc (1-2, 1-2-3), xoay hông - trục chân và lách đầu (slip/roll), bước di chuyển liên tục.', 'Thu tay nhanh gọn về cằm ngay sau mỗi cú đấm thay vì quăng hết khóa sập khớp khuỷu!'],
      ['Dừng lực đấm bằng cơ lưng ở 95% độ duỗi — TUYỆT ĐỐI không búng sập rắc khớp khuỷu vào không khí!', 'Xoay gót chân và hông dẫn lực qua bụng', 'Thở xì nhẹ mỗi nhịp ra đòn'],
      ['Quăng thẳng sập khớp khuỷu khi không có bao cát đỡ gây viêm khớp khuỷu tay!', 'Đứng chôn chân một chỗ chỉ quơ hai tay.'],
      ['Không cầm tạ đơn nặng đấm nhanh vào không khí vì lực ly tâm sẽ làm hại khớp vai và khuỷu.']),

    ex('crd-battle-ropes', 'Quật dây thừng chiến đấu (Battle Ropes)', 'Battle Rope Waves', 'cardio', ['Vai', 'Core', 'Lưng'], 'cardio', 'bodyweight_plus', 'cardio',
      'Tạo nhịp tim đỉnh cao và sức bền kỵ khí cho vai, tay và core chỉ trong các tổ 20–30 giây mà khớp gối hoàn toàn êm.', '10–15 phút (8–10 hiệp × 25 giây quật / 65 giây nghỉ) • RPE 8/10.',
      ['crd-air-bike-hiit', 'crd-ski-erg', 'crd-shadow-boxing', 'kb-two-hand-swing'],
      ['Đứng rộng hơn vai ở tư thế hạ tấn nhẹ (quarter squat), bước lên 1 bước nhỏ để dây có độ chùng lượn sóng.', 'Nắm hai đầu dây kiểu bắt tay, mở ngực gồng cứng bụng.'],
      ['Đánh luân phiên hai cánh tay lên xuống nhanh gọn tạo sóng chạy đều tắp tới tận điểm neo cuối dây.', 'Xen kẽ quật sóng đơn luân phiên và quật đôi đồng thời (double waves) trong 20–30 giây rồi nghỉ thở sâu.'],
      ['Đứng đủ chùng dây để sóng chạy tới tận cột neo!', 'Phát nhịp nhanh từ vai-hông, thân không chồm gập', 'Thở đều liên tục'],
      ['Kéo căng thẳng tưng sợi dây làm không thể tạo sóng.', 'Gù tròn lưng dưới khi mỏi ở giây 20.'],
      ['Dừng hiệp khi sóng dây không còn truyền nổi quá nửa chiều dài dây.']),

    ex('crd-sled-push', 'Đẩy xe trượt tạ (Sled Push / Prowler)', 'Weighted Sled Push', 'cardio', ['Đùi trước', 'Mông', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Bài thể lực đẩy nặng chỉ có pha co cơ đồng tâm nên làm khỏe chân - mông - tim phổi cực mạnh mà hôm sau gần như không đau nhức cơ (DOMS)!', '12–20 phút (6–8 lượt × 20–30m, nghỉ 90 giây) • RPE 7–9/10.',
      ['crd-stair-climber', 'crd-air-bike-hiit', 'mach-leg-press', 'db-farmers-walk'],
      ['Lắp bánh tạ vừa sức lên xe trượt trên làn cỏ nhân tạo, nắm hai cọc đứng ở tầm ngực.', 'Duỗi thẳng hoặc khóa chắc hai cánh tay nghiêng cả thân người góc ~45 độ hướng tới trước.'],
      ['Đạp mạnh từng bước chân chéo sâu xuống thảm cỏ đẩy xe trượt lướt liên tục không ngắt nhịp tới vạch đích.', 'Đi bộ thở sâu quanh xe 60–90 giây rồi đẩy chiều ngược lại.'],
      ['Giữ cứng cánh tay và lõi bụng để lực đạp chân truyền 100% vào xe!', 'Mắt nhìn thảm cỏ trước đầu xe 1m', 'Bước đều liên tục không để xe dừng chết ma sát tĩnh'],
      ['Võng ưỡn lưng dưới hoặc chổng cao mông lên trời.', 'Dùng giày đế mòn trơn trượt trên thảm cỏ.'],
      ['Cực kỳ tốt cho người muốn rèn sức mạnh chân thực chiến và đốt mỡ mà không lo đau gân gối.']),

    ex('crd-burpee-emom', 'Chuỗi Burpee kiểm soát nhịp (EMOM)', 'Paced Burpee Conditioning', 'cardio', ['Đùi trước', 'Ngực', 'Core'], 'cardio', 'bodyweight_plus', 'cardio',
      'Định dạng mỗi phút trên một phút (EMOM) giữ form sạch từng cái thay vì làm loạn xạ kiệt sức.', '10–15 phút EMOM (6–10 cái đầu mỗi phút, nghỉ phần giây còn lại) • RPE 7–8/10.',
      ['strength-c-4', 'crd-shadow-boxing', 'cardio-1', 'kb-two-hand-swing'],
      ['Đặt đồng hồ đếm tròn mỗi 60 giây, chọn con số vừa sức hoàn thành trong ~25–30 giây (VD: 7 hoặc 8 cái/phút).', 'Đứng trên thảm tập êm.'],
      ['Đầu mỗi phút: chống tay xuống sàn → bật hai chân ra high plank cứng bụng (hoặc bước từng chân nếu cần êm lưng) → hạ ngực chạm sàn → đẩy lên thu hai bàn chân đáp rộng phẳng ngoài hai tay → đứng dậy vỗ nhẹ trên đầu.', 'Nghỉ hít thở sâu suốt 30–35 giây còn lại của phút đó chờ tiếng bíp phút tiếp theo!'],
      ['Thu hai bàn chân đáp RỘNG và PHẲNG cả gót ngoài hai tay (không đáp nhón chụm gối!)', 'Giữ bụng căng khi bật ra plank không sập lưng', 'Số reps mỗi phút cố định đều tắp'],
      ['Bật ra plank thả sập võng thắt lưng xuống đất rất hại cột sống!', 'Thu chân đáp nhón mũi chân chụm sát nhau gây đau gối.'],
      ['Biến thể No-Jump Step-back Burpee (bước chân ra-vào không nhảy) vẫn đẩy nhịp tim cao mà êm khớp 100% và không ồn căn hộ!']),

    ex('crd-shuttle-run', 'Chạy con thoi tăng tốc ngắn', 'Shuttle Run Conditioning', 'cardio', ['Đùi trước', 'Đùi sau', 'Bắp chân'], 'cardio', 'bodyweight_plus', 'cardio',
      'Rèn phản xạ tăng tốc - giảm tốc đổi hướng linh hoạt như thể thao sân bãi ngoài công viên.', '12–16 phút (6–8 lượt × chạy qua lại mốc 15–20m × 4 lần, nghỉ 90 giây) • RPE 7–8/10.',
      ['crd-tempo-run', 'cardio-1', 'crd-sled-push', 'cardio-0'],
      ['Đặt hai mốc cách nhau 15–20m trên mặt sân phẳng khô ráo không trơn trượt.', 'Khởi động thật kỹ cổ chân, gân kheo, háng và chạy bước nhỏ tăng tốc dần 5–8 phút!'],
      ['Chạy ở ~80–85% sức bền (không bung 100% lạnh cơ!), hạ thấp trọng tâm giảm tốc bằng nhiều bước ngắn trước vạch để đổi hướng gọn.', 'Hoàn thành 4 lần chạm mốc (~60–80m) rồi đi bộ nghỉ 90 giây.'],
      ['Hạ thấp hông bước dồn ngắn để phanh trước vạch thay vì cắm cứng 1 chân trượt dài!', 'Quay mặt vào trong đổi chân trụ luân phiên trái-phải mỗi đầu mốc', 'Chỉ chạy 85% tốc độ an toàn'],
      ['Chạy nước rút 100% khi chưa khởi động kỹ dễ gây căng rách gân kheo!', 'Chạy trên sân gạch ướt hoặc cát bụi trơn trượt.'],
      ['Bỏ qua bài này nếu sân ẩm ướt hoặc cổ chân/gối chưa thật vững.']),

    // ==================== 9. MOBILITY / OFFICE RELIEF & WARMUPS (22) ====================
    ex('mob-chin-tuck', 'Thu cằm chỉnh cổ rùa văn phòng (Chin Tuck)', 'Cervical Chin Tuck', 'bodyweight', ['Vai', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Làm khỏe nhóm cơ gập cổ sâu và giải phóng áp lực chèn ép gáy do ngồi nhìn màn hình laptop nhiều giờ.', '2–3 hiệp × 10–12 nhịp (giữ 3–5 giây mỗi nhịp) • nghỉ 30 giây.',
      ['mob-wall-angels', 'mob-upper-trap-stretch', 'mob-levator-scap-stretch', 'band-pull-apart'],
      ['Ngồi thẳng hoặc đứng dựa lưng và mông vào tường, mắt nhìn thẳng ngang tầm mắt (không cúi xuống).', 'Đặt nhẹ hai ngón trỏ lên cằm làm mốc cảm nhận.'],
      ['Trượt ngang đầu lùi thẳng ra sau như tạo nọng cằm sao cho chẩm đầu chạm nhẹ vào tường, giữ 3–5 giây.', 'Thả lỏng nhẹ về vị trí trung lập rồi lặp lại êm ái.'],
      ['Trượt đầu NGANG ra sau như ngăn kéo, không phải gập cằm cúi nhìn xuống ngực!', 'Cảm giác kéo giãn êm ngay dưới đáy hộp sọ sau gáy', 'Vươn đỉnh đầu cao lên trần'],
      ['Cúi gục cằm xuống xương ức.', 'Gồng nghiến chặt hàm và cổ trước quá mạnh.'],
      ['Làm ngay tại ghế làm việc mỗi 2 tiếng ngồi máy tính giúp giảm hẳn mỏi đầu vai gáy cuối ngày!']),

    ex('mob-upper-trap-stretch', 'Giãn cơ cầu vai trên giảm mỏi gáy', 'Upper Trapezius Neck Stretch', 'timed', ['Vai', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Giải tỏa độ căng cứng của bó trên cơ thang thường bị gồng co vô thức khi gõ bàn phím hoặc stress.', '2 hiệp × 30–40 giây mỗi bên • thở chậm sâu.',
      ['mob-levator-scap-stretch', 'mob-chin-tuck', 'mob-wall-angels', 'cardio-2'],
      ['Ngồi trên ghế, lấy tay phải nắm nhẹ mép dưới mặt ghế bên phải để cố định mỏm vai phải hạ thấp xuống.', 'Ngồi vươn thẳng cột sống, mắt nhìn thẳng.'],
      ['Từ từ nghiêng tai trái về phía vai trái cho tới khi thấy căng êm dọc cạnh cổ bên phải (mức căng 4–5/10, không đau!).', 'Có thể đặt hờ bàn tay trái lên thái dương chỉ bằng sức nặng bàn tay (KHÔNG kéo ấn cổ!) và thở sâu 30–40 giây rồi đổi bên.'],
      ['Bám tay dưới mép ghế ghim vai xuống là bí quyết giúp căng trúng cơ mà không cần bẻ cổ!', 'Thở ra thật dài cho vai chìm xuống thêm', 'Chỉ nghiêng êm mức 5/10'],
      ['Dùng tay giật bẻ mạnh đầu sang ngang gây căng dây chằng đốt sống cổ.', 'Nhấc vai bên giãn trồi theo đầu.'],
      ['Dừng ngay nếu có cảm giác tê lan xuống cánh tay hoặc nhói bên phía cổ đang nghiêng vào.']),

    ex('mob-levator-scap-stretch', 'Giãn cơ nâng vai giảm cứng cổ (Levator Scapulae)', 'Levator Scapulae Stretch', 'timed', ['Vai', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Đánh trúng thủ phạm số 1 gây đau cứng góc trong trên xương bả vai và vẹo cổ sáng ngủ dậy của dân văn phòng.', '2 hiệp × 30–40 giây mỗi bên • thở chậm.',
      ['mob-upper-trap-stretch', 'mob-chin-tuck', 'mob-doorway-pec-stretch', 'mob-wall-angels'],
      ['Ngồi thẳng, đưa bàn tay phải vòng lên đặt chạm vào chính xương bả vai phải từ phía trên (khuỷu phải hướng lên trên giúp xoay xương bả vai hạ góc trong xuống!).', 'Hoặc nắm mép ghế phía sau mông phải.'],
      ['Xoay đầu 45 độ sang bên trái rồi từ từ cúi mũi hướng về phía nách trái ("ngửi nách").', 'Giữ ở điểm căng êm nối từ sau gáy xuống góc trên bả vai phải trong 30–40 giây kèm thở sâu, sau đó đổi bên.'],
      ['Góc xoay 45 độ cúi nhìn về phía nách đối diện là chìa khóa tách riêng cơ nâng vai!', 'Thở chậm đều', 'Trả đầu lên thẳng thật từ từ'],
      ['Cúi thẳng chính giữa hoặc giật mạnh gáy.', 'Nín thở gồng cứng vai.'],
      ['Chỉ giữ lực giãn vừa phải dễ chịu; không ép qua ngưỡng đau nhói.']),

    ex('mob-wall-angels', 'Trượt tay trên tường mở ngực vai (Wall Slide)', 'Thoracic Wall Angels', 'bodyweight', ['Vai', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở ngực trước đồng thời kích hoạt cơ thang dưới giữ bả vai áp sát lồng ngực — khắc tinh của lưng tôm cổ rùa.', '2–3 hiệp × 8–12 nhịp chậm • nghỉ 30–45 giây.',
      ['mob-doorway-pec-stretch', 'mob-prone-ytw', 'band-pull-apart', 'mob-chin-tuck'],
      ['Đứng cách chân tường ~15–20cm (hơi chùng gối), áp mông, lưng giữa và chẩm đầu chạm tường; thu xương sườn để thắt lưng không võng hở to.', 'Đưa hai tay gập hình chữ W áp cẳng tay và mu bàn tay gần tường nhất có thể.'],
      ['Trượt chậm hai cánh tay dọc tường vươn lên cao thành chữ Y trong tầm mà lưng dưới và cổ tay chưa bị bật rời tường.', 'Kéo hai khuỷu trượt chậm xuống lại chữ W ép bả vai dưới trong 3 giây.'],
      ['Bước chân xa tường 20cm dễ giữ thắt lưng phẳng hơn đứng sát tường!', 'Chỉ trượt cao tới điểm lưng dưới vẫn dính tường', 'Hạ chậm cảm nhận giữa hai bả vai ấm lên'],
      ['Ưỡn cong vồng thắt lưng cách tường cả gang tay để cố chạm mu bàn tay vào tường.', 'Nhún vai lên sát tai khi đẩy tay lên.'],
      ['Nếu cổ tay chưa chạm nổi tường mà không ưỡn lưng, cứ để mu bàn tay cách tường vài cm và tập giãn cơ ngực trước!']),

    ex('mob-doorway-pec-stretch', 'Giãn cơ ngực trên khung cửa', 'Doorway Pectoral Stretch', 'timed', ['Ngực', 'Vai'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở giãn cơ ngực lớn và cơ ngực bé bị co rút ngắn làm kéo tròn hai vai ra trước.', '2 hiệp × 30–45 giây (hoặc từng bên) • nghỉ 20 giây.',
      ['mob-wall-angels', 'mob-thoracic-open-book', 'band-pull-apart', 'cardio-2'],
      ['Đứng giữa khung cửa ra vào, đặt hai cẳng tay áp dọc hai bên thành cửa với khuỷu cao ngang vai (90 độ) hoặc hơi cao hơn vai chút (110 độ ăn cơ ngực bé!).', 'Bước một chân nhẹ qua ngưỡng cửa, gồng nhẹ bụng giữ xương sườn hạ thấp.'],
      ['Từ từ dồn trọng tâm thân người nhích nhẹ về trước cho tới khi căng dễ chịu khắp vùng ngực trước.', 'Giữ 30–45 giây hít thở sâu vào lồng ngực mà không để đầu chúi gục ra trước.'],
      ['Lưng thẳng, đầu thu nhẹ — dùng ngực vươn nhẹ chứ không lao sập cả người qua cửa!', 'Góc khuỷu 110 độ mở cơ ngực bé cực kỳ thoáng vai', 'Căng ở BỤNG CƠ NGỰC, không phải nhói ở khớp vai!'],
      ['Bước chồm quá sâu làm đầu xương cánh tay trượt thúc mạnh vào bao khớp vai trước gây nhói vai!', 'Ưỡn gãy thắt lưng.'],
      ['Nếu thấy căng nhói ngay mỏm khớp vai thay vì vùng ngực, hãy lùi lại nửa bước và xoay nhẹ thân làm từng tay một!']),

    ex('mob-prone-ytw', 'Nằm sấp nâng tay chữ Y-T-W kích hoạt bả vai', 'Prone Scapular Y-T-W', 'bodyweight', ['Vai', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Đánh thức nhóm cơ ổn định xương bả vai (thang dưới, thang giữa, chóp xoay) hoàn hảo trước buổi đẩy hoặc kéo.', '2 hiệp × 6–8 chuỗi Y-T-W • nghỉ 45 giây.',
      ['band-pull-apart', 'mob-wall-angels', 'outdoor-1', 'cab-face-pull'],
      ['Nằm sấp trên thảm (lót khăn gấp dưới trán để cổ thẳng thoải mái thở được) hoặc nằm sấp trên ghế dốc 30 độ.', 'Cuộn nhẹ mông ấn xương mu xuống sàn để giữ yên thắt lưng.'],
      ['Nâng hai cánh tay khỏi sàn ngón cái hướng lên trần: vươn chéo trước 45° (chữ Y, giữ 2s) → mở ngang 90° (chữ T, giữ 2s) → kéo gập khuỷu về sườn xoay ngón cái lên cao (chữ W, giữ 2s).', 'Hạ nhẹ chạm sàn 1 nhịp rồi lặp lại chuỗi mượt mà.'],
      ['Ngón cái luôn chĩa lên trần (xoay ngoài khớp vai!)', 'Ở chữ Y hãy kéo bả vai XUỐNG xa khỏi tai', 'Không cần nâng cao vút, chỉ cần đúng cơ'],
      ['Ngẩng cao đầu ngửa gáy suốt hiệp.', 'Gồng cứng cầu vai trên sát tai.'],
      ['Tay không hoàn toàn (0kg) hoặc cầm đĩa 0.5–1kg đã đủ mỏi sâu đúng nhóm cơ nhỏ ổn định vai!']),

    ex('mob-shoulder-cars', 'Xoay khớp vai có kiểm soát (Shoulder CARs)', 'Controlled Articular Shoulder Rotations', 'bodyweight', ['Vai'], 'mobility', 'bodyweight_plus', 'mobility',
      'Chủ động bôi trơn dịch khớp ổ chảo cánh tay qua trọn biên độ xoay trong - xoay ngoài tối đa.', '2 hiệp × 4–5 vòng chậm mỗi bên • nghỉ 30 giây.',
      ['kb-halo', 'mob-wall-angels', 'mob-thoracic-open-book', 'band-external-rotation'],
      ['Đứng thẳng (có thể đứng cạnh tường cách 10cm để kiểm soát không vặn thân), tay không tập đặt lên xương ức nhắc thân đứng yên.', 'Gồng nhẹ bụng 20–30% giữ khung người tĩnh hoàn toàn.'],
      ['Đưa cánh tay thẳng qua trước mặt lên sát mang tai → tới điểm kẹt trên cao, xoay sấp lòng bàn tay hướng ra ngoài rồi tiếp tục vẽ vòng tròn lớn nhất ra sau lưng tới bên hông.', 'Từ bên hông: duỗi ngược ra sau → xoay ngửa lòng bàn tay vẽ vòng ngược lại về trước đùi (mỗi vòng chậm 8–10 giây!).'],
      ['Chậm như quay dưới mật ong đặc (8–10 giây/vòng)!', 'Chỉ khớp vai chuyển động, ngực và hông bất động 100%', 'Đi vòng sát biên ngoài nhưng tránh vùng đau nhói'],
      ['Quay vù vù hai cánh tay lấy quán tính 1 giây/vòng.', 'Xoay mở cả lồng ngực để ăn gian khi tay ra sau.'],
      ['Nếu có góc nào khớp kêu nhói đau (pinching), thu nhỏ bán kính vòng cung đi vòng tránh qua điểm nhói đó.']),

    ex('mob-thoracic-open-book', 'Nằm nghiêng mở sách xoay lưng trên (Open Book)', 'Side-Lying Thoracic Open Book', 'bodyweight', ['Lưng', 'Vai'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở khóa độ xoay cột sống ngực (T-spine) bị cứng đơ do ngồi bàn làm việc mà giữ thắt lưng an toàn tuyệt đối.', '2 hiệp × 6–8 nhịp chậm mỗi bên • thở ra sâu ở cuối mỗi nhịp.',
      ['mob-thread-needle', 'mob-cat-cow', 'mob-doorway-pec-stretch', 'mob-worlds-greatest'],
      ['Nằm nghiêng trên thảm (kê gối/khăn dưới đầu), gập gối chân trên 90 độ đè lên một chiếc gối cao/con lăn mút trước bụng và dùng tay dưới giữ cố định gối đó chạm đệm!', 'Hai cánh tay duỗi chồng lên nhau trước ngực như gáy quyển sách.'],
      ['Hít vào, rồi vừa thở ra dài vừa mở cánh tay trên vẽ vòng cung rộng qua người sang sàn phía bên kia, mắt và lồng ngực xoay nhìn theo bàn tay.', 'Dừng hít thở 1 hơi sâu ở điểm mở rộng rồi khép tay về lặp lại.'],
      ['Đè giữ chặt ĐẦU GỐI TRÊN không cho nhấc lên là bí quyết khóa thắt lưng để xoay đúng lưng trên!', 'Thở ra hết hơi giúp vai trên rơi gần sàn hơn thêm vài cm mỗi nhịp', 'Mắt nhìn theo bàn tay trên'],
      ['Thả bung đầu gối trên nhấc theo làm vặn xoắn thắt lưng thay vì mở lưng ngực.', 'Nín thở gồng cứng vai.'],
      ['Rất sướng khi làm trước buổi Squat (giúp gác đòn sau vai thoải mái hơn hẳn) hoặc tối trước khi ngủ!']),

    ex('mob-cat-cow', 'Võng gù lưng nhịp thở (Cat-Cow)', 'Quadruped Cat-Cow Spinal Flow', 'bodyweight', ['Lưng', 'Core'], 'mobility', 'bodyweight_plus', 'mobility',
      'Vận động từng đốt sống kết hợp nhịp thở giúp giảm cứng lưng buổi sáng mới ngủ dậy hoặc sau ca ngồi lâu.', '2 hiệp × 8–10 chu kỳ thở chậm • nghỉ 20 giây.',
      ['mob-thread-needle', 'mob-lumbar-windshield', 'mob-childs-pose-lat', 'cardio-2'],
      ['Chống bàn tay ngay dưới vai (xòe rộng ngón tay) và hai gối ngay dưới hông trên thảm êm.', 'Bắt đầu từ cột sống phẳng trung lập.'],
      ['Hít vào chậm: từ từ lật xương cụt, thả mềm bụng hướng xuống và mở rộng xương ức nhìn nhẹ về trước (Cow — không ngửa gập gắt gáy!).', 'Thở ra hết hơi: cuộn xương cụt vào trong, đẩy mạnh sàn làm vồng cao lưng giữa lên trần và thả lỏng đầu nhìn về rốn (Cat).'],
      ['Chuyển động lan truyền từng đốt sống như làn sóng bắt đầu từ xương chậu!', 'Đẩy sàn tách rộng hai bả vai ở pha Cat', 'Đi theo đúng độ dài hơi thở'],
      ['Chỉ gật ngửa cái cổ liên tục trong khi lưng giữa đứng yên cứng đơ.', 'Ép võng thắt lưng quá gắt nếu đang đau thần kinh tọa nhạy cảm duỗi.'],
      ['Đi trong biên độ êm ái không đau (pain-free ROM); chỉ sau 8 nhịp cột sống sẽ ấm mềm rõ rệt.']),

    ex('mob-thread-needle', 'Luồn kim xoay cột sống ngực (Thread the Needle)', 'Quadruped Thread the Needle', 'bodyweight', ['Lưng', 'Vai'], 'mobility', 'bodyweight_plus', 'mobility',
      'Vừa giãn mặt sau vai - cơ trám vừa xoay mở đốt sống ngực rất dễ chịu.', '2 hiệp × 6–8 nhịp mỗi bên (giữ 2–3 giây ở đáy).',
      ['mob-thoracic-open-book', 'mob-cat-cow', 'mob-childs-pose-lat', 'mob-worlds-greatest'],
      ['Vào tư thế chống 4 điểm tay dưới vai, gối dưới hông rộng vững.', 'Giữ hai hông cân bằng trên hai đầu gối.'],
      ['Luồn cánh tay phải trượt dài dưới gầm ngực sang bên trái cho tới khi vai phải và thái dương phải chạm nhẹ xuống thảm, thở ra giữ 2–3 giây.', 'Ấn tay trái đẩy người lên rồi vươn mở cánh tay phải xoay hướng lên trần hít vào trước khi luồn nhịp kế!'],
      ['Tay chống sàn có thể ấn nhẹ đẩy lồng ngực xoay thêm một chút rất êm', 'Giữ hông ở trên hai gối không ngồi sập về gót', 'Kết hợp vươn lên trần + luồn xuống sàn'],
      ['Đè quá nhiều sức nặng cơ thể lên cổ thay vì lên mỏm vai ngoài.', 'Nín thở khi xoay.'],
      ['Đặt khăn mỏng nơi thái dương chạm sàn và luôn tựa trọng lượng chính lên mặt sau vai chứ không đè lên cổ!']),

    ex('mob-mcgill-bird-dog', 'Duỗi chéo tay chân ổn định lưng dưới (Bird-Dog)', 'McGill Bird-Dog', 'bodyweight', ['Core', 'Lưng', 'Mông'], 'mobility', 'bodyweight_plus', 'mobility',
      'Bài phục hồi thắt lưng kinh điển của GS. Stuart McGill làm khỏe cơ nhiều chân (multifidus) và mông mà tải nén đĩa đệm gần bằng không.', '2–3 hiệp × 6–8 mỗi bên (giữ 5–8 giây mỗi nhịp) • nghỉ 30–45 giây.',
      ['strength-a-4', 'bw-side-plank', 'bw-plank', 'mob-cat-cow'],
      ['Chống bàn tay dưới vai, gối dưới hông trên thảm; tìm vị trí thắt lưng phẳng trung lập và gồng nhẹ bụng 360 độ.', 'Thu nhẹ cằm nhìn xuống khoảng thảm giữa hai tay.'],
      ['Đồng thời duỗi thẳng tay phải ra trước và ĐẠP GÓT chân trái thẳng ra sau NGANG BẰNG HÔNG (không đá vổng lên cao!), siết nắm đấm và mông giữ cứng 5–8 giây.', 'Quét nhẹ đầu gối và bàn tay chạm nhau dưới bụng (mà lưng không gù!) rồi duỗi tiếp cho đủ reps một bên trước khi đổi bên.'],
      ['Đạp gót chân ra XA bức tường sau chứ KHÔNG đá chân cao lên trần làm võng lưng!', 'Tưởng tượng đặt ly nước đầy trên thắt lưng không đổ một giọt', 'Nắm chặt nắm đấm tay vươn để kích hoạt lưng trên'],
      ['Đá chân vổng cao như tập mông làm ưỡn gãy thắt lưng.', 'Xoay lật nghiêng hông sang bên trụ.'],
      ['Bài số 1 nên làm mỗi khi lưng dưới hơi mỏi căng sau ngồi xe/bàn giấy lâu hoặc trước buổi Squat/RDL!']),

    ex('mob-dead-hang', 'Treo xà thả lỏng giải áp cột sống (Dead Hang)', 'Passive Bar Dead Hang', 'timed', ['Lưng', 'Vai'], 'mobility', 'bodyweight_plus', 'mobility',
      'Trọng lực tự nhiên kéo giãn giải áp các đĩa đệm thắt lưng bị nén cả ngày, đồng thời mở vòm vai và tăng lực nắm.', '2–3 hiệp × 30–60 giây • nghỉ 45–60 giây.',
      ['bw-scapular-pullup', 'mob-childs-pose-lat', 'mob-doorway-pec-stretch', 'x-pullup'],
      ['Nắm thanh xà đơn rộng bằng hoặc hơn vai một chút với lòng bàn tay hướng ra trước (có thể đặt mũi chân chạm nhẹ đất đỡ bớt 20% cân nặng nếu mới tập!).', 'Khép nhẹ xương sườn không ưỡn bụng.'],
      ['Từ từ thả mềm hông và thắt lưng cho trọng lượng đôi chân kéo giãn êm cột sống xuống dưới.', 'Hít sâu vào khung sườn sau và thở ra thật dài trong 30–60 giây, sau đó đặt chân xuống đất trước khi buông tay!'],
      ['ĐẶT CHÂN XUỐNG ĐẤT/BỤC RỒI MỚI BUÔNG TAY — không nhảy phịch từ xà xuống làm nén sập lại đĩa đệm vừa giải áp!', 'Hít sâu nở lồng ngực sau, thở dài thả mềm bụng dưới', 'Hơi giữ 10% lực nách nếu khớp vai quá lỏng'],
      ['Nhảy rơi tự do mạnh từ trên xà xuống nền bê tông.', 'Treo toàn lực một tay đột ngột khi vai chưa nóng.'],
      ['Nếu có tiền sử trật khớp vai hoặc hội chứng kẹt vai đau khi giơ thẳng tay 180°, giữ vai hơi kéo nhẹ xuống (active hang) hoặc để chân chạm đất giảm tải!']),

    ex('mob-childs-pose-lat', 'Tư thế em bé vươn tay giãn xô lưng dưới', 'Side-Reach Child\'s Pose Lat Stretch', 'timed', ['Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở giãn êm toàn bộ dải cơ xô, cơ vuông thắt lưng và cân ngực-thắt lưng không cần xà treo.', '2 hiệp × 30–45 giây mỗi bên • thở sâu vào lưng sau.',
      ['mob-dead-hang', 'mob-cat-cow', 'mob-lumbar-windshield', 'cardio-2'],
      ['Quỳ trên thảm mở hai đầu gối rộng hơn hông một chút, hai ngón chân cái chạm nhau, lùi mông ngồi nhẹ về phía gót chân.', 'Vươn dài hai cánh tay chạm sàn phía trước mặt.'],
      ['Đi bộ cả hai bàn tay sang phía bên trái góc ~30–45 độ (đặt bàn tay phải chồng nhẹ lên mu bàn tay trái) đồng thời nhấn mông phải lùi nặng về gót phải.', 'Hít sâu phồng mạn sườn phải và thở chậm suốt 30–45 giây rồi đi tay sang bên phải đổi bên!'],
      ['Tay vươn sang TRÁI + mông phải ghim về GÓT PHẢI = kéo giãn nguyên dải xô-eo phải cực đã!', 'Xoay nhẹ ngón cái hướng lên trần êm vai hơn', 'Hít sâu nở sườn bên đang giãn'],
      ['Nhấc mông chổng cao trôi theo tay làm mất độ căng xô dưới.', 'Ép gập đầu gối quá đau nếu gối đang sưng (hãy kê gối cuộn giữa bắp chân và đùi!).'],
      ['Kê thêm chiếc gối ôm dưới bụng/ngực nếu muốn nằm thư giãn hoàn toàn sau buổi tập muộn.']),

    ex('mob-lumbar-windshield', 'Nằm ngửa đổ gối hai bên giải mỏi thắt lưng', 'Supine Lumbar Windshield Wipers', 'bodyweight', ['Lưng', 'Core'], 'mobility', 'bodyweight_plus', 'mobility',
      'Thả lỏng nhẹ nhàng vùng thắt lưng - khớp cùng chậu ngay trên sàn hoặc trên giường khi lưng căng cứng.', '2 hiệp × 10–14 lần đổ qua lại êm • thở đều.',
      ['mob-cat-cow', 'mob-pigeon-glute', 'mob-90-90-hip', 'cardio-2'],
      ['Nằm ngửa thoải mái trên thảm, mở hai cánh tay dang ngang chữ T áp sàn giữ cố định hai bả vai.', 'Co hai đầu gối đặt hai bàn chân trên sàn rộng hơn hông một chút.'],
      ['Từ từ thả hai đầu gối đổ êm sang bên trái theo trọng lực trong khi vai phải vẫn dán yên dưới sàn, dừng thở ra 2 giây.', 'Đưa gối về giữa rồi đổ êm sang bên phải giống cần gạt nước kính xe.'],
      ['Hai bả vai dán yên trên thảm suốt chuyển động', 'Đặt hai bàn chân rộng hơn hông để hai gối rơi tự do không cấn nhau', 'Chuyển động mềm mại không giật'],
      ['Quăng bật hai gối qua lại tốc độ nhanh.', 'Cố ấn ép gối chạm đất khi đang có cơn đau thần kinh tọa cấp.'],
      ['Chỉ đi tới góc dễ chịu không đau; sau vài nhịp biên độ sẽ tự mở thêm tự nhiên.']),

    ex('mob-prone-cobra', 'Nằm sấp chống nhẹ mở ngực lưng (McKenzie Press-Up)', 'Prone Lumbar Extension Press-Up', 'bodyweight', ['Lưng', 'Core'], 'mobility', 'bodyweight_plus', 'mobility',
      'Đưa cột sống trở lại đường cong sinh lý sau nhiều giờ ngồi gù gập ghế văn phòng hoặc lái xe đường dài.', '2 hiệp × 8–10 nhịp êm (hoặc giữ cẳng tay 20–30 giây).',
      ['mob-cat-cow', 'mob-couch-stretch', 'mob-chin-tuck', 'cardio-2'],
      ['Nằm sấp duỗi thẳng hai chân thoải mái trên thảm, bắt đầu bằng chống hai cẳng tay dưới vai (Sphinx pose) hoặc đặt hai bàn tay ngang ngực.', 'Thả mềm hoàn toàn cơ mông và thắt lưng!'],
      ['Dùng lực hai tay nâng nhẹ lồng ngực lên trong khi xương chậu và bụng dưới vẫn nằm sát trên thảm, thở ra ở đỉnh 2 giây.', 'Hạ ngực êm xuống thảm rồi lặp lại nhịp nhàng (chỉ chống cẳng tay nếu duỗi tay quá gắt!).'],
      ['CHỐNG CẲNG TAY (Sphinx) đã đủ tuyệt vời và êm cho 90% mọi người!', 'Thả lỏng mềm cơ mông, không gồng siết mông', 'Mở ngực xa vai'],
      ['Đẩy thẳng tắp hai tay nhấc cả rốn và xương chậu bổng khỏi sàn ép cứng đốt sống.', 'Làm bài này nếu bạn thuộc nhóm hẹp ống sống đau khi ưỡn lưng.'],
      ['Chỉ phù hợp để giải mỏi sau khi NGỒI GÙ LÂU; dừng ngay nếu ưỡn lên thấy chói thắt lưng hoặc tê xuống chân!']),

    ex('mob-couch-stretch', 'Giãn cơ gập hông dân ngồi bàn giấy (Couch Stretch)', 'Kneeling Hip Flexor Couch Stretch', 'timed', ['Đùi trước', 'Mông'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở khóa cơ thắt lưng chậu (iliopsoas) và cơ thẳng đùi bị co rút ngắn vì ngồi ghế 8 tiếng — giúp hết ưỡn võng lưng khi đứng!', '2 hiệp × 40–60 giây mỗi bên • thở chậm.',
      ['mob-worlds-greatest', 'mob-90-90-hip', 'mob-pigeon-glute', 'cardio-2'],
      ['Đặt đệm dày êm ngay trước mép ghế sofa/tường; quỳ một gối sát mép ghế đưa ống quyển dựng dọc lên lưng ghế/tường, chân kia bước lên trước vuông góc 90 độ.', 'QUAN TRỌNG: Bắt đầu với tay chống ghế/đùi, CUỘN XƯƠNG CHẬU RA SAU và SIẾT CỨNG MÔNG bên chân quỳ trước khi dựng lưng!'],
      ['Giữ mông chân sau siết chặt, từ từ nâng thân lên chỉ tới mức thấy căng sâu mặt trước háng và đùi trước (không cần áp lưng chạm tường nếu phải ưỡn lưng!).', 'Hít thở sâu 45 giây rồi hạ tay đổi chân.'],
      ['Cuộn mông và siết mông bên quỳ tạo độ giãn gấp 3 lần mà không đau thắt lưng!', 'Nếu quá căng: dịch đầu gối quỳ ra XA tường 15–20cm trước!', 'Lót đệm thật êm dưới xương bánh chè'],
      ['Cố dựng ưỡn cong vút thắt lưng chạm vai vào tường làm chèn ép lưng dưới mà cơ gập hông vẫn chẳng giãn.', 'Quỳ gối trần lên sàn gạch cứng.'],
      ['Bản nhẹ nửa quỳ trên thảm (Half-kneeling hip flexor stretch không gác tường) là điểm khởi đầu hoàn hảo nếu Couch Stretch còn quá căng!']),

    ex('mob-90-90-hip', 'Chuyển hông 90/90 xoay trong ngoài', '90/90 Hip Internal-External Switch', 'bodyweight', ['Mông'], 'mobility', 'bodyweight_plus', 'mobility',
      'Cải thiện đồng thời cả xoay ngoài lẫn xoay trong khớp háng — yếu tố quyết định để Squat sâu mượt không cụp lưng đáy (butt-wink).', '2 hiệp × 8–10 lần chuyển hông chậm • nghỉ 30 giây.',
      ['mob-deep-squat-pry', 'mob-pigeon-glute', 'mob-cossack-squat', 'mob-worlds-greatest'],
      ['Ngồi trên thảm đặt chân trước gập gối 90 độ xoay ngoài, chân sau gập gối 90 độ xoay trong; chống nhẹ hai tay ra sau lưng đỡ thân thẳng (không cần bỏ tay nếu hông còn cứng!).', 'Vươn dài cột sống mở ngực.'],
      ['Hơi nghiêng ngực thẳng lưng về phía ống quyển trước 2 giây (căng mông trước), rồi giữ hai gót chân làm trục từ từ mở lật hai đầu gối chuyển sang tư thế 90/90 phía bên kia.', 'Đi thật chậm mở tối đa khoảng cách giữa hai đầu gối trong lúc chuyển!'],
      ['Chống hai tay ra sau sàn giữ lưng thẳng tốt hơn nhiều so với bỏ tay mà gù còng lưng!', 'Mở gối sau lên trước hết tầm rồi mới kéo gối kia đi theo', 'Gập từ nếp hông khi vươn ngực về ống quyển'],
      ['Ngồi vẹo gù lưng cố nhấc tay khỏi sàn.', 'Ép vặn mặt trong đầu gối chân sau nếu thấy cấn khớp gối.'],
      ['Nếu gối chân sau bị cấn, kéo bàn chân sau lại gần mông hơn (góc 70 độ thay vì 90 độ) sẽ êm ngay!']),

    ex('mob-worlds-greatest', 'Giãn toàn thân khởi động (World\'s Greatest Stretch)', 'World\'s Greatest Lunge Stretch', 'bodyweight', ['Mông', 'Đùi sau', 'Lưng'], 'mobility', 'bodyweight_plus', 'mobility',
      'Một động tác liên hoàn mở đủ 4 vùng: gập hông chân sau, háng chân trước, xoay cột sống ngực và gân kheo chỉ trong 3 phút trước buổi tập!', '2 hiệp × 5 chuỗi chậm mỗi bên • không cần nghỉ.',
      ['cardio-2', 'mob-thoracic-open-book', 'mob-deep-squat-pry', 'mob-couch-stretch'],
      ['Từ tư thế đứng hoặc high plank, bước dài bàn chân phải lên đặt bên ngoài bàn tay phải, duỗi dài chân trái phía sau (gối trái nhấc khỏi sàn, siết mông trái).', 'Chống chắc bàn tay trái dưới sàn ngang bàn chân phải.'],
      ['Hạ sâu khuỷu tay phải hướng xuống sát mắt cá chân phải mở háng (2s) → xoay lồng ngực vươn thẳng cánh tay phải lên trần nhìn theo tay (2s) → đặt tay phải xuống sàn đẩy thẳng hông lên cao giãn gân kheo phải (2s).', 'Hạ về lunge bước đổi chân trái lên hoặc làm hết 5 chuỗi một bên.'],
      ['Chân sau giữ duỗi dài siết nhẹ mông để mở luôn háng sau', 'Xoay mở cả lồng ngực theo tay lên trần', 'Thở ra ở mỗi điểm dừng 2 giây'],
      ['Lướt vội vàng qua các điểm không dừng cảm nhận.', 'Thả sập võng hông sau không kiểm soát.'],
      ['Làm 5 cái mỗi bên trước mọi buổi Strength A/B/C giúp toàn thân nóng trơn sẵn sàng vào hiệp khởi động tạ!']),

    ex('mob-deep-squat-pry', 'Ngồi xổm sâu mở hông cổ chân (Goblet/BW Squat Pry)', 'Deep Squat Hip Pry', 'timed', ['Mông', 'Đùi trước', 'Bắp chân'], 'mobility', 'bodyweight_plus', 'mobility',
      'Mở khớp háng, cổ chân và cột sống ngực đúng chính xác ở tư thế đáy của bài Squat.', '2 hiệp × 30–45 giây • nghỉ 30 giây.',
      ['mob-ankle-knee-wall', 'mob-90-90-hip', 'mob-cossack-squat', 'strength-a-2'],
      ['Đứng rộng bằng hoặc hơn vai chút (có thể nắm nhẹ chân cột/khung cửa trước mặt hoặc ôm 1 quả tạ nhẹ 5–8kg làm đối trọng để khỏi ngã ngửa!).', 'Ngồi xuống đáy squat sâu thoải mái.'],
      ['Đặt hai cẳng tay bên trong hai gối, mở cao lồng ngực vươn đỉnh đầu lên trần.', 'Từ từ nghiêng dồn nhẹ trọng lượng sang cổ chân trái đẩy gối trái vươn qua mũi chân 2 giây, rồi lướt êm sang cổ chân phải 2 giây luân phiên.'],
      ['Bám cột hoặc ôm quả tạ nhẹ 6kg làm đối trọng giúp lưng thẳng tưng cực sướng!', 'Ngực mở cao, không gù tròn như ngồi xổm nghỉ', 'Đẩy gối đi đúng hướng ngón chân thứ hai'],
      ['Cố ngồi tay không khi cổ chân cứng làm gót nhấc chới với và lưng gù tròn.', 'Nín thở gồng cứng háng.'],
      ['Chỉ cần 1 hiệp 40 giây trước khi vào Goblet Squat / Back Squat sẽ thấy đáy squat sâu và thoáng hơn tức thì!']),

    ex('mob-cossack-squat', 'Squat sang ngang mở khớp háng (Cossack Squat)', 'Bodyweight Cossack Squat', 'bodyweight', ['Đùi trước', 'Mông', 'Đùi sau'], 'mobility', 'bodyweight_plus', 'mobility',
      'Rèn linh hoạt mặt phẳng ngang (frontal plane) mở rộng nhóm cơ khép đùi trong, gân kheo và cổ chân.', '2–3 hiệp × 6–8 mỗi bên • nghỉ 45 giây.',
      ['mob-90-90-hip', 'mob-deep-squat-pry', 'mach-hip-adduction', 'db-sumo-squat'],
      ['Đứng hai chân thật rộng (~1.8–2 lần vai), vươn hai tay hoặc cầm tạ nhẹ 4–6kg trước ngực làm đối trọng (hoặc vịn nhẹ ghế trước mặt!).', 'Mở ngực giữ lưng phẳng.'],
      ['Đẩy hông lùi ra sau đồng thời ngồi sâu sang chân phải (gót phải bám chặt sàn, gối phải mở theo mũi chân), trong khi chân trái duỗi thẳng xoay mũi chân trái dựng hướng lên trần!', 'Đạp gót phải đẩy hông sang ngang hoặc đứng lên chuyển êm sang bên trái.'],
      ['Xoay MŨI CHÂN DUỖI hướng lên trần nhà giúp khớp gối chân duỗi an toàn và giãn sâu đùi trong!', 'Gót chân bên trụ luôn dán chặt sàn', 'Dùng ghế vịn trước mặt ở những buổi đầu'],
      ['Giữ bàn chân bên duỗi dán bệt xuống sàn làm bẻ ngang khớp gối và chỉ xuống được nửa vời.', 'Nhấc gót chân trụ chúi gối ra trước.'],
      ['Chỉ hạ tới độ sâu mà gót chân trụ không nhấc và háng căng êm kiểm soát được.']),

    ex('mob-pigeon-glute', 'Giãn mông sâu hình chim bồ câu (Figure-4 / Pigeon)', 'Supine Figure-4 Piriformis Stretch', 'timed', ['Mông'], 'mobility', 'bodyweight_plus', 'mobility',
      'Giải phóng cơ hình lê (piriformis) và mông sâu bị căng cứng đè lên dây thần kinh tọa khi ngồi ghế cứng lâu.', '2 hiệp × 40–60 giây mỗi bên • thở sâu êm.',
      ['mob-90-90-hip', 'mob-lumbar-windshield', 'mob-couch-stretch', 'cardio-2'],
      ['Nằm ngửa trên thảm (bản Figure-4 nằm ngửa an toàn cho khớp gối hơn gấp bội so với ép bồ câu trên sàn!), gác mắt cá chân ngoài phải lên đùi trái sát đầu gối.', 'Móc nhẹ mũi bàn chân phải lên về phía ống quyển để khóa bảo vệ khớp gối phải!'],
      ['Luồn hai tay ôm lấy mặt sau đùi trái kéo nhẹ chân trái về phía ngực trong khi xương cụt và đầu vẫn nằm thư giãn dưới thảm.', 'Giữ ở điểm căng sâu trong mông phải suốt 45 giây hít thở chậm rồi đổi chân.'],
      ['Bản NẰM NGỬA Figure-4 bảo vệ sụn chêm gối 100% mà giãn trúng mông sâu cực chuẩn!', 'Móc nhẹ cổ chân bên gác lên 90 độ', 'Giữ đầu và vai nằm êm trên thảm (kê gối nếu tay ngắn)'],
      ['Nhấc gồng cả đầu và cổ vươn ôm chân làm căng gáy.', 'Cố đè bẻ đầu gối trong tư thế Pigeon sấp khi hông cứng gây đau sụn chêm trong gối!'],
      ['Luôn kê một chiếc gối dưới đầu nếu khi luồn tay ôm đùi cằm của bạn bị ngửa cao lên trần.']),

    ex('mob-ankle-knee-wall', 'Đẩy gối chạm tường mở cổ chân (Ankle Dorsiflexion)', 'Knee-to-Wall Ankle Mobility', 'bodyweight', ['Bắp chân'], 'mobility', 'bodyweight_plus', 'mobility',
      'Tăng độ gập lưng cổ chân (dorsiflexion) để đầu gối vươn qua mũi chân mượt mà giúp Squat sâu thẳng lưng không nhấc gót.', '2 hiệp × 10–12 nhịp mỗi chân (giữ 2–3 giây ở điểm chạm) • nghỉ 20 giây.',
      ['mob-deep-squat-pry', 'bw-tibialis-raise', 'strength-c-3', 'mach-seated-calf'],
      ['Quỳ một gối trước tường, đặt mũi chân trước cách chân tường khoảng 8–12cm (khoảng 1 nắm đấm ngang).', 'Đặt hai tay lên tường hoặc đùi trước giữ vững vòm bàn chân không sụp bẹt vào trong.'],
      ['Giữ GÓT CHÂN TRƯỚC DÁN CHẾT xuống sàn 100%, đẩy đầu gối vươn thẳng hướng qua ngón chân thứ 2–3 chạm nhẹ vào tường, giữ 2–3 giây.', 'Nếu chạm dễ dàng thì lùi mũi chân xa tường thêm 1cm; nếu gót nhấc thì nhích lại gần tường 1cm!'],
      ['Gót chân dán keo xuống sàn không hở dù 1mm!', 'Đẩy gối hướng qua ngón chân giữa/út (không đổ sụp gối vào ngón cái)', 'Đo khoảng cách mũi chân - tường để thấy tiến bộ rõ!'],
      ['Nhấc gót chân lên để ăn gian chạm gối vào tường.', 'Để sụp vòm bàn chân trong làm xoắn cổ chân.'],
      ['Nếu thấy cấn cứng ở mặt TRƯỚC nếp cổ chân thay vì căng ở bắp chân sau, đừng cố ép mạnh mà hãy xoay khởi động cổ chân nhẹ nhàng.'])
  ];

  const VALID_MUSCLES = new Set(['Ngực', 'Lưng', 'Vai', 'Tay trước', 'Tay sau', 'Đùi trước', 'Đùi sau', 'Mông', 'Bắp chân', 'Core']);

  // Official 17 free-exercise-db anatomical muscle keys.
  const FEDB_MUSCLES = [
    'abdominals', 'abductors', 'adductors', 'biceps', 'calves', 'chest', 'forearms',
    'glutes', 'hamstrings', 'lats', 'lower back', 'middle back', 'neck',
    'quadriceps', 'shoulders', 'traps', 'triceps',
  ];

  const VI_TO_FEDB = {
    'Ngực': 'chest',
    'Lưng': 'lats',
    'Vai': 'shoulders',
    'Tay trước': 'biceps',
    'Tay sau': 'triceps',
    'Đùi trước': 'quadriceps',
    'Đùi sau': 'hamstrings',
    'Mông': 'glutes',
    'Bắp chân': 'calves',
    'Core': 'abdominals',
  };

  // Curated verified free-exercise-db IDs & Strong/Hevy English aliases (verified against free-exercise-db/exercises.json).
  const FEDB_IDS = {
    'strength-a-0': 'Dumbbell_Bench_Press',
    'strength-a-1': 'One-Arm_Dumbbell_Row',
    'strength-a-2': 'Goblet_Squat',
    'strength-a-3': 'Side_Lateral_Raise',
    'strength-a-4': 'Dead_Bug',
    'strength-b-0': 'Romanian_Deadlift',
    'strength-b-1': 'Incline_Dumbbell_Press',
    'strength-b-2': 'Dumbbell_Lunges',
    'strength-b-3': 'Seated_Bent-Over_Rear_Delt_Raise',
    'strength-b-4': 'Dumbbell_Bicep_Curl',
    'strength-c-0': 'Pushups',
    'strength-c-1': 'Split_Squat_with_Dumbbells',
    'strength-c-2': 'Dumbbell_Shoulder_Press',
    'strength-c-3': 'Standing_Dumbbell_Calf_Raise',
    'outdoor-1': 'Face_Pull',
    'outdoor-2': 'Straight-Arm_Pulldown',
    'outdoor-3': 'Pallof_Press',
    'outdoor-4': 'Inverted_Row',
    'outdoor-5': 'Hanging_Leg_Raise',
    'x-hammer': 'Hammer_Curls',
    'x-pushdown': 'Triceps_Pushdown',
    'x-pullup': 'Pullups',
    'x-dip': 'Dips_-_Chest_Version',
    'bb-bench-press': 'Barbell_Bench_Press_-_Medium_Grip',
    'bb-incline-bench': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
    'bb-decline-bench': 'Decline_Barbell_Bench_Press',
    'bb-close-grip-bench': 'Close-Grip_Barbell_Bench_Press',
    'bb-bent-over-row': 'Bent_Over_Barbell_Row',
    'bb-overhead-press': 'Standing_Military_Press',
    'bb-seated-military-press': 'Seated_Barbell_Military_Press',
    'bb-shrug': 'Barbell_Shrug',
    'bb-biceps-curl': 'Barbell_Curl',
    'bb-ez-curl': 'EZ-Bar_Curl',
    'bb-ez-preacher-curl': 'Preacher_Curl',
    'bb-skullcrusher': 'EZ-Bar_Skullcrusher',
    'bb-back-squat': 'Barbell_Squat',
    'bb-front-squat': 'Front_Barbell_Squat',
    'bb-conventional-deadlift': 'Barbell_Deadlift',
    'bb-sumo-deadlift': 'Sumo_Deadlift',
    'bb-rdl': 'Romanian_Deadlift',
    'bb-good-morning': 'Good_Morning',
    'bb-hip-thrust': 'Barbell_Hip_Thrust',
    'db-neutral-bench': 'Dumbbell_Bench_Press_with_Neutral_Grip',
    'db-two-arm-row': 'Bent_Over_Two-Dumbbell_Row',
    'db-shrug': 'Dumbbell_Shrug',
    'db-arnold-press': 'Arnold_Dumbbell_Press',
    'db-front-raise': 'Front_Dumbbell_Raise',
    'db-incline-curl': 'Incline_Dumbbell_Curl',
    'db-concentration-curl': 'Concentration_Curls',
    'db-zottman-curl': 'Zottman_Curl',
    'db-cross-body-hammer': 'Cross_Body_Hammer_Curl',
    'mach-chest-press': 'Machine_Bench_Press',
    'mach-pec-deck': 'Butterfly',
    'mach-smith-incline': 'Smith_Machine_Incline_Bench_Press',
    'mach-triceps-dip': 'Dip_Machine',
    'mach-assisted-dip': 'Dip_Machine',
    'mach-leg-press': 'Leg_Press',
    'mach-hack-squat': 'Hack_Squat',
    'mach-smith-squat': 'Smith_Machine_Squat',
    'mach-leg-extension': 'Leg_Extensions',
    'mach-seated-leg-curl': 'Seated_Leg_Curl',
    'mach-lying-leg-curl': 'Lying_Leg_Curls',
    'mach-standing-calf': 'Standing_Calf_Raises',
    'mach-seated-calf': 'Seated_Calf_Raise',
    'cab-chest-press': 'Cable_Chest_Press',
    'cab-mid-fly': 'Cable_Crossover',
    'cab-lat-pulldown': 'Wide-Grip_Lat_Pulldown',
    'cab-seated-row': 'Seated_Cable_Rows',
    'cab-face-pull': 'Face_Pull',
    'cab-rear-delt-crossover': 'Cable_Rear_Delt_Fly',
    'cab-rope-pushdown': 'Triceps_Pushdown_-_Rope_Attachment',
    'cab-overhead-rope-ext': 'Cable_Rope_Overhead_Triceps_Extension',
    'cab-pull-through': 'Pull_Through',
    'cab-pallof-press': 'Pallof_Press',
    'bw-incline-pushup': 'Incline_Push-Up',
    'bw-decline-pushup': 'Decline_Push-Up',
    'bw-chinup': 'Chin-Up',
    'bw-muscle-up': 'Muscle_Up',
    'bw-scapular-pullup': 'Scapular_Pull-Up',
    'bw-single-glute-bridge': 'Single_Leg_Glute_Bridge',
    'bw-hanging-leg-raise': 'Hanging_Leg_Raise',
    'bw-plank': 'Plank',
    'band-pull-apart': 'Band_Pull_Apart',
    'band-good-morning': 'Band_Good_Morning',
    'kb-goblet-squat': 'Goblet_Squat',
    'kb-windmill': 'Kettlebell_Windmill',
    'kb-halo': 'Kettlebell_Halo',
    'crd-elliptical': 'Elliptical_Trainer',
    'crd-sled-push': 'Sled_Push',
    'mob-worlds-greatest': 'Worlds_Greatest_Stretch',
  };

  const ALIAS_MAP = {
    'bb-bench-press': ['Bench Press (Barbell)', 'Barbell Bench Press', 'Flat Barbell Bench Press'],
    'bb-incline-bench': ['Incline Bench Press (Barbell)', 'Incline Barbell Bench Press'],
    'bb-decline-bench': ['Decline Bench Press (Barbell)'],
    'bb-close-grip-bench': ['Close Grip Bench Press (Barbell)', 'Bench Press - Close Grip (Barbell)'],
    'bb-bent-over-row': ['Bent Over Row (Barbell)', 'Barbell Row'],
    'bb-overhead-press': ['Overhead Press (Barbell)', 'Shoulder Press (Barbell)', 'Military Press (Barbell)'],
    'bb-biceps-curl': ['Bicep Curl (Barbell)', 'Barbell Curl', 'Standing Barbell Biceps Curl'],
    'bb-ez-curl': ['EZ Bar Biceps Curl', 'Bicep Curl (EZ Bar)', 'EZ-Bar Curl'],
    'bb-skullcrusher': ['Skullcrusher (Barbell)', 'Skullcrusher (EZ Bar)', 'Lying Triceps Extension (EZ Bar)'],
    'bb-back-squat': ['Squat (Barbell)', 'Back Squat (Barbell)', 'Barbell Back Squat'],
    'bb-front-squat': ['Front Squat (Barbell)'],
    'bb-conventional-deadlift': ['Deadlift (Barbell)', 'Conventional Deadlift'],
    'bb-sumo-deadlift': ['Sumo Deadlift (Barbell)'],
    'bb-rdl': ['Romanian Deadlift (Barbell)', 'Barbell Romanian Deadlift'],
    'bb-hip-thrust': ['Hip Thrust (Barbell)'],
    'strength-a-0': ['Bench Press (Dumbbell)', 'Dumbbell Bench Press', 'Dumbbell Floor Press', 'Floor Press (Dumbbell)'],
    'strength-a-1': ['Bent Over One Arm Row (Dumbbell)', 'Dumbbell Row', 'One-Arm Dumbbell Row'],
    'strength-b-1': ['Incline Bench Press (Dumbbell)', 'Incline Dumbbell Press'],
    'strength-b-0': ['Romanian Deadlift (Dumbbell)', 'Dumbbell Romanian Deadlift'],
    'strength-b-4': ['Bicep Curl (Dumbbell)', 'Dumbbell Bicep Curl', 'Dumbbell Curl'],
    'strength-c-2': ['Shoulder Press (Dumbbell)', 'Overhead Press (Dumbbell)', 'Seated Shoulder Press (Dumbbell)'],
    'db-incline-curl': ['Incline Curl (Dumbbell)', 'Incline Dumbbell Curl', 'Incline Bicep Curl (Dumbbell)'],
    'mach-assisted-pullup': ['Pull Up (Assisted)', 'Chin Up (Assisted)', 'Assisted Pull-Up', 'Pull-Up (Assisted)'],
    'mach-assisted-dip': ['Dip (Assisted)', 'Triceps Dip (Assisted)', 'Chest Dip (Assisted)', 'Assisted Dip'],
    'mach-leg-press': ['Leg Press', 'Leg Press (Machine)'],
    'mach-leg-extension': ['Leg Extension (Machine)', 'Leg Extension'],
    'mach-seated-leg-curl': ['Seated Leg Curl (Machine)', 'Seated Leg Curl'],
    'mach-lying-leg-curl': ['Lying Leg Curl (Machine)', 'Lying Leg Curl'],
    'mach-pec-deck': ['Pec Deck (Machine)', 'Butterfly (Pec Deck)', 'Chest Fly (Machine)'],
    'mach-lateral-raise': ['Lateral Raise (Machine)', 'Machine Lateral Raise'],
    'mach-seated-calf': ['Seated Calf Raise', 'Seated Calf Raise (Machine)', 'Calf Raise (Seated)', 'Machine Seated Calf Raise'],
    'mach-lat-pulldown': ['Lat Pulldown (Machine)', 'Machine Lat Pulldown', 'Wide-Grip Lat Pulldown (Machine)'],
    'cab-lat-pulldown': ['Lat Pulldown (Cable)', 'Wide-Grip Lat Pulldown'],
    'cab-seated-row': ['Seated Row (Cable)', 'Seated Cable Row'],
    'cab-lateral-raise': ['Lateral Raise (Cable)', 'Cable Lateral Raise', 'Single Arm Cable Lateral Raise', 'One Arm Cable Lateral Raise'],
    'cab-mid-fly': ['Cable Fly', 'Cable Crossover', 'Chest Fly (Cable)', 'Cable Chest Fly', 'Standing Cable Fly'],
    'cab-rope-pushdown': ['Triceps Pushdown (Cable - Rope)', 'Cable Tricep Pushdown', 'Triceps Pushdown'],
    'cab-face-pull': ['Face Pull (Cable)', 'Face Pull'],
    'x-pullup': ['Pull Up', 'Pull-Up', 'Pull Up (Bodyweight)', 'Pull-Up (Weighted)', 'Pull Up (Weighted)'],
    'x-dip': ['Chest Dip', 'Chest Dip (Weighted)', 'Triceps Dip', 'Triceps Dip (Weighted)', 'Dip (Weighted)', 'Weighted Dip', 'Parallel Bar Dip', 'Dip (Bodyweight)'],
  };

  // Exact free-exercise-db biomechanical overrides for linked exercises where pattern heuristics diverge.
  const FEDB_OVERRIDES = {
    'strength-a-3': { mechanic: 'isolation', force: 'push' },
    'strength-a-4': { mechanic: 'compound', force: 'pull' },
    'outdoor-1': { mechanic: 'compound', force: 'pull' },
    'outdoor-2': { mechanic: 'isolation', force: 'pull' },
    'outdoor-3': { mechanic: 'isolation', force: 'pull' },
    'bb-conventional-deadlift': { primary: ['lower back'] },
    'bb-sumo-deadlift': { primary: ['hamstrings'] },
    'bb-good-morning': { force: 'push' },
    'bb-hip-thrust': { force: 'push' },
    'db-front-raise': { force: 'push' },
    'mach-pec-deck': { mechanic: 'isolation', force: 'pull' },
    'mach-assisted-dip': { primary: ['triceps'], secondary: ['chest', 'shoulders'] },
    'cab-face-pull': { mechanic: 'compound', force: 'pull' },
    'cab-pallof-press': { mechanic: 'isolation', force: 'pull' },
    'cab-mid-fly': { mechanic: 'isolation', force: 'push' },
    'bw-scapular-pullup': { mechanic: 'isolation', primary: ['traps'] },
    'bw-single-glute-bridge': { mechanic: 'isolation', force: 'push' },
    'band-good-morning': { force: 'pull' },
    'kb-windmill': { mechanic: 'compound', force: 'pull' },
    'kb-halo': { mechanic: 'compound', force: null },
    'crd-sled-push': { mechanic: 'compound', force: 'push' },
    'mob-worlds-greatest': { mechanic: null, force: 'static', primary: ['hamstrings'] },
  };

  function deriveBiomechanicalMeta(exObj) {
    if (!exObj || typeof exObj !== 'object') return exObj;
    const id = String(exObj.id || '');
    const nameStr = String((exObj.nameEn || '') + ' ' + (exObj.name || '')).toLowerCase();
    const pat = exObj.movementPattern || '';
    const eq = exObj.equipment || '';

    // 1. Strip non-anatomical labels from muscles[] (move modality into category)
    if (Array.isArray(exObj.muscles)) {
      const cleaned = exObj.muscles.filter(m => VALID_MUSCLES.has(m));
      if (cleaned.length !== exObj.muscles.length) exObj.muscles = cleaned;
    }
    if (Array.isArray(exObj.secondaryMuscles)) {
      exObj.secondaryMuscles = exObj.secondaryMuscles.filter(m => VALID_MUSCLES.has(m));
    }

    // 2. Category (decoupled from physical equipment)
    if (!exObj.category) {
      if (eq === 'cardio' || exObj.type === 'cardio' || pat === 'cardio') exObj.category = 'cardio';
      else if (eq === 'mobility' || pat === 'mobility') exObj.category = /stretch|giãn/i.test(nameStr) ? 'stretching' : 'mobility';
      else if (/jump|plyo|box jump|burpee|clap push/i.test(nameStr)) exObj.category = 'plyometrics';
      else exObj.category = 'strength';
    }

    // 3. Assisted counterweight upgrade (for existing DB entries with stale loadMode:'stack')
    if (id === 'mach-assisted-pullup' || id === 'mach-assisted-dip') {
      exObj.loadMode = 'assisted_counterweight';
    }

    const ov = FEDB_OVERRIDES[id] || null;

    // 4. Mechanic ('compound' | 'isolation' | null)
    if (ov && Object.prototype.hasOwnProperty.call(ov, 'mechanic')) {
      exObj.mechanic = ov.mechanic;
    } else if (exObj.mechanic === undefined || !exObj.custom) {
      if (exObj.category === 'cardio' || exObj.category === 'mobility' || exObj.category === 'stretching' || exObj.type === 'info') {
        exObj.mechanic = null;
      } else if (
        (/\bfly\b|pec deck|butterfly|crossover|pullover|straight[- ]arm|scapular pull|glute bridge/i.test(nameStr) && !/face pull/i.test(nameStr))
        || (['shoulder_isolation', 'elbow_flexion', 'elbow_extension', 'knee_isolation', 'hip_isolation', 'calf', 'core_anti_extension', 'core_anti_rotation'].includes(pat) && !/close-grip|dip|diamond|dead bug|face pull|windmill|halo/i.test(nameStr))
      ) {
        exObj.mechanic = 'isolation';
      } else {
        exObj.mechanic = 'compound';
      }
    }

    // 5. Force ('push' | 'pull' | 'static' | null)
    if (ov && Object.prototype.hasOwnProperty.call(ov, 'force')) {
      exObj.force = ov.force;
    } else if (exObj.force === undefined || !exObj.custom) {
      if (exObj.category === 'cardio' || exObj.category === 'mobility' || exObj.category === 'stretching' || exObj.type === 'info') {
        exObj.force = null;
      } else if (exObj.type === 'timed' || pat === 'carry' || /plank|hollow|hold|wall sit|isometric/i.test(nameStr)) {
        exObj.force = 'static';
      } else if (/lateral raise|front raise|hip thrust|glute bridge|good morning|sled push/i.test(nameStr)) {
        exObj.force = 'push';
      } else if (/pec deck|butterfly|leg curl|nordic|shrug|face pull|rear delt|pull-apart|pullover|pull-through|dead bug|pallof/i.test(nameStr) || ['horizontal_pull', 'vertical_pull', 'hinge', 'elbow_flexion'].includes(pat)) {
        exObj.force = 'pull';
      } else if (['horizontal_push', 'incline_push', 'vertical_push', 'squat', 'lunge', 'elbow_extension', 'calf', 'knee_isolation', 'hip_isolation'].includes(pat)) {
        exObj.force = 'push';
      } else {
        exObj.force = 'pull';
      }
    }

    // 6. Physical equipmentTags[] (wger M2M style; decouples cardio/mobility modality from actual gear)
    if (!Array.isArray(exObj.equipmentTags) || !exObj.equipmentTags.length) {
      const tags = [];
      if (/ez[- ]?bar|skullcrusher|bb-ez-/.test(id + ' ' + nameStr) && eq === 'barbell') tags.push('ez_bar');
      else if (/smith/.test(id + ' ' + nameStr)) tags.push('smith_machine');
      else if (exObj.loadMode === 'assisted_counterweight') tags.push('assisted_machine');
      else if (eq === 'barbell') tags.push('barbell');
      else if (eq === 'dumbbell') tags.push('dumbbell');
      else if (eq === 'kettlebell') tags.push('kettlebell');
      else if (eq === 'cable') tags.push('cable');
      else if (eq === 'machine') tags.push('machine');
      else if (eq === 'band') tags.push('band');
      else if (eq === 'bodyweight') {
        if (/pull[- ]?up|chin[- ]?up|hanging|muscle[- ]?up|inverted row|australian/i.test(nameStr)) tags.push('pullup_bar');
        else if (/\bdip/i.test(nameStr) && !/bench/i.test(nameStr)) tags.push('dip_bars');
        else tags.push('body_only');
      } else if (eq === 'cardio') {
        if (/row/i.test(nameStr)) tags.push('rowing_machine');
        else if (/bike|cycling/i.test(nameStr)) tags.push('stationary_bike');
        else if (/elliptical/i.test(nameStr)) tags.push('elliptical');
        else if (/stair/i.test(nameStr)) tags.push('stair_climber');
        else if (/sled/i.test(nameStr)) tags.push('sled');
        else if (/rope/i.test(nameStr)) tags.push('jump_rope');
        else if (/treadmill|incline walk/i.test(nameStr)) tags.push('treadmill');
        else tags.push('body_only');
      } else if (eq === 'mobility') {
        if (/foam|roller/i.test(nameStr)) tags.push('foam_roller');
        else if (/band/i.test(nameStr)) tags.push('band');
        else tags.push('body_only');
      } else {
        tags.push('body_only');
      }
      if (/incline/i.test(nameStr) && (eq === 'dumbbell' || eq === 'barbell')) tags.push('incline_bench');
      else if (/\bbench\b|seal row|chest[- ]supported|bulgarian|hip thrust|step[- ]up/i.test(nameStr) && eq !== 'machine' && eq !== 'cardio') tags.push('bench');
      exObj.equipmentTags = [...new Set(tags)];
    }

    // 7. barType (for Plate Calculator auto-selection: olympic / ez / smith / spinlock)
    if (exObj.barType === undefined) {
      if (id === 'bb-ez-curl' || id === 'bb-ez-preacher-curl' || id === 'bb-skullcrusher' || /\bez[- ]?bar\b/i.test(nameStr)) exObj.barType = 'ez';
      else if (/smith/i.test(id + ' ' + nameStr)) exObj.barType = 'smith';
      else if (eq === 'dumbbell' || exObj.loadMode === 'per_side_db') exObj.barType = 'spinlock';
      else if (eq === 'barbell' || exObj.loadMode === 'barbell_total') exObj.barType = 'olympic';
      else exObj.barType = null;
    }

    // 8. subMuscles mapped strictly to the 17 free-exercise-db keys
    if (!exObj.subMuscles) {
      const mList = Array.isArray(exObj.muscles) ? exObj.muscles : [];
      const toFedb = (vi, isPrimary) => {
        if (vi === 'Lưng') {
          if (/shrug|upper trap/i.test(nameStr)) return 'traps';
          if (/back extension|good morning|deadlift|rdl|superman|erector|lumbar/i.test(nameStr)) return 'lower back';
          if (pat === 'horizontal_pull' || /row|face pull|pull-apart|rear delt/i.test(nameStr)) return isPrimary ? 'middle back' : 'lats';
          return 'lats';
        }
        if (vi === 'Đùi trước' && /adduction|adductor|copenhagen/i.test(nameStr)) return 'adductors';
        if (vi === 'Mông' && /abduction|abductor|lateral walk|clamshell/i.test(nameStr)) return 'abductors';
        if (vi === 'Tay trước' && /wrist|forearm|farmer|carry|reverse curl|zottman|hammer/i.test(nameStr)) return isPrimary && /wrist|forearm|farmer|carry/i.test(nameStr) ? 'forearms' : 'biceps';
        if (/neck|chin tuck/i.test(nameStr) && isPrimary) return 'neck';
        return VI_TO_FEDB[vi] || null;
      };
      const pri = [];
      const sec = [];
      if (mList.length) {
        const pKey = toFedb(mList[0], true);
        if (pKey && FEDB_MUSCLES.includes(pKey)) pri.push(pKey);
        for (let k = 1; k < mList.length; k++) {
          const sKey = toFedb(mList[k], false);
          if (sKey && FEDB_MUSCLES.includes(sKey) && !pri.includes(sKey) && !sec.includes(sKey)) sec.push(sKey);
        }
        if (mList[0] === 'Lưng' && pri[0] === 'middle back' && !sec.includes('lats')) sec.push('lats');
        if (/farmer|carry|deadlift|row|pull[- ]?up|chin[- ]?up|hammer|zottman/i.test(nameStr) && !pri.includes('forearms') && !sec.includes('forearms')) sec.push('forearms');
      }
      exObj.subMuscles = { primary: pri, secondary: sec };
    }
    if (ov && (ov.primary || ov.secondary)) {
      const curPri = Array.isArray(exObj.subMuscles && exObj.subMuscles.primary) ? exObj.subMuscles.primary : [];
      const curSec = Array.isArray(exObj.subMuscles && exObj.subMuscles.secondary) ? exObj.subMuscles.secondary : [];
      const nextPri = ov.primary ? ov.primary.filter(m => FEDB_MUSCLES.includes(m)) : curPri;
      const nextSec = ov.secondary
        ? ov.secondary.filter(m => FEDB_MUSCLES.includes(m) && !nextPri.includes(m))
        : [...new Set([...curSec, ...curPri.filter(m => !nextPri.includes(m))])].filter(m => FEDB_MUSCLES.includes(m));
      exObj.subMuscles = { primary: nextPri, secondary: nextSec };
    }

    // 9. Aliases & externalIds: { fedb }
    if (!Array.isArray(exObj.aliases) || (!exObj.custom && ALIAS_MAP[id])) {
      exObj.aliases = ALIAS_MAP[id] ? ALIAS_MAP[id].slice() : (Array.isArray(exObj.aliases) ? exObj.aliases : []);
    }
    if (!exObj.externalIds || !exObj.custom) {
      exObj.externalIds = { fedb: FEDB_IDS[id] || null };
    }

    return exObj;
  }

  function cloneExercise(e) {
    const copy = {
      id: e.id,
      name: e.name,
      nameEn: e.nameEn,
      type: e.type,
      muscles: e.muscles.slice(),
      secondaryMuscles: (e.secondaryMuscles || e.muscles.slice(1)).slice(),
      equipment: e.equipment,
      loadMode: e.loadMode,
      movementPattern: e.movementPattern,
      focus: e.focus || '',
      dosage: e.dosage || '',
      substitutes: (e.substitutes || []).slice(),
      guide: makeGuide(
        (e.guide['Setup'] || []).slice(),
        (e.guide['Cách thực hiện'] || []).slice(),
        (e.guide['Cues chính'] || []).slice(),
        (e.guide['Lỗi thường gặp'] || []).slice(),
        (e.guide['An toàn'] || e.guide['An toàn / khi nào dừng'] || []).slice()
      ),
      image: e.image !== undefined ? e.image : null,
    };
    return deriveBiomechanicalMeta(copy);
  }

  // Enrich an existing SEED / DB exercise in place without touching IDs or user customizations.
  function enrichExercise(target) {
    if (!target || typeof target !== 'object') return target;
    const meta = SEED_META[target.id];
    if (meta && !target.custom) {
      if (!target.nameEn) target.nameEn = meta.nameEn;
      if (!target.equipment) target.equipment = meta.equipment;
      if (!target.loadMode) target.loadMode = meta.loadMode;
      if (!target.movementPattern) target.movementPattern = meta.movementPattern;
      if (!Array.isArray(target.secondaryMuscles)) {
        target.secondaryMuscles = meta.secondaryMuscles ? meta.secondaryMuscles.slice() : (target.muscles || []).slice(1).filter(m => VALID_MUSCLES.has(m));
      }
      if (!Array.isArray(target.substitutes) || !target.substitutes.length) {
        target.substitutes = meta.substitutes.slice();
      }
      if (target.guide && typeof target.guide === 'object' && target.guide['An toàn / khi nào dừng'] && !Object.prototype.hasOwnProperty.call(target.guide, 'An toàn')) {
        Object.defineProperty(target.guide, 'An toàn', { value: target.guide['An toàn / khi nào dừng'], enumerable: false, configurable: true });
      }
    }
    return deriveBiomechanicalMeta(target);
  }

  // Install Pro metadata onto existing SEED.exercises and append all 208 curated exercises idempotently.
  function install(seed) {
    const target = seed || root.SEED;
    if (!target) throw new Error('CatalogPro.install requires a seed or db object with exercises[].');
    const list = Array.isArray(target) ? target : target.exercises;
    if (!Array.isArray(list)) throw new Error('CatalogPro.install: target.exercises must be an Array.');

    const have = new Set();
    for (const item of list) {
      if (!item || !item.id) continue;
      have.add(item.id);
      enrichExercise(item);
    }

    for (const proEx of EXERCISES) {
      if (!have.has(proEx.id)) {
        list.push(cloneExercise(proEx));
        have.add(proEx.id);
      }
    }
    return target;
  }

  function normalizeEquipmentFilter(equipmentFilter) {
    if (!equipmentFilter || equipmentFilter === 'all' || equipmentFilter === '*') return null;
    if (typeof equipmentFilter === 'string') {
      const key = equipmentFilter.trim().toLowerCase();
      if (!key || key === 'all') return null;
      if (EQUIPMENT_PRESETS[key]) return new Set(EQUIPMENT_PRESETS[key]);
      if (key.includes(',')) return new Set(key.split(',').map(s => s.trim()).filter(Boolean));
      return new Set([key]);
    }
    if (Array.isArray(equipmentFilter) || equipmentFilter instanceof Set) {
      const arr = [...equipmentFilter].map(s => String(s).trim().toLowerCase()).filter(Boolean);
      return arr.length ? new Set(arr) : null;
    }
    return null;
  }

  function inferMeta(exObj) {
    if (!exObj) return null;
    const seedMeta = SEED_META[exObj.id];
    const equipment = exObj.equipment || (seedMeta && seedMeta.equipment) || (exObj.type === 'band' ? 'band' : exObj.type === 'bodyweight' ? 'bodyweight' : exObj.type === 'cardio' ? 'cardio' : 'dumbbell');
    const movementPattern = exObj.movementPattern || (seedMeta && seedMeta.movementPattern) || null;
    const substitutes = exObj.substitutes || (seedMeta && seedMeta.substitutes) || [];
    const muscles = Array.isArray(exObj.muscles) ? exObj.muscles : [];
    const secondaryMuscles = Array.isArray(exObj.secondaryMuscles) ? exObj.secondaryMuscles : muscles.slice(1);
    return { id: exObj.id, type: exObj.type, equipment, movementPattern, substitutes, muscles, secondaryMuscles };
  }

  // 1-tap substitute finder for gym machine <-> home dumbbell/band/bodyweight swaps.
  function findSubstitutes(exInput, allExercises, equipmentFilter) {
    const pool = Array.isArray(allExercises) && allExercises.length
      ? allExercises
      : (root.SEED && Array.isArray(root.SEED.exercises) ? root.SEED.exercises : EXERCISES);

    const byId = {};
    for (const item of pool) if (item && item.id) byId[item.id] = item;

    let src = typeof exInput === 'string' ? (byId[exInput] || EXERCISES.find(x => x.id === exInput)) : exInput;
    if (!src) return [];
    const srcMeta = inferMeta(src);
    const allowedEq = normalizeEquipmentFilter(equipmentFilter);
    const explicitOrder = new Map();
    (srcMeta.substitutes || []).forEach((id, idx) => explicitOrder.set(id, idx));

    const srcPri = srcMeta.muscles[0] || null;
    const srcMuscleSet = new Set(srcMeta.muscles.filter(m => VALID_MUSCLES.has(m)));
    const relatedPats = new Set(RELATED_PATTERNS[srcMeta.movementPattern] || []);

    const scored = [];
    for (const cand of pool) {
      if (!cand || !cand.id || cand.id === srcMeta.id || cand.type === 'info') continue;
      const cm = inferMeta(cand);
      if (allowedEq && !allowedEq.has(cm.equipment)) continue;

      let score = 0;
      const isExplicit = explicitOrder.has(cand.id);
      const isReverseExplicit = Array.isArray(cm.substitutes) && cm.substitutes.includes(srcMeta.id);

      if (isExplicit) score += 120 - Math.min(30, explicitOrder.get(cand.id) * 4);
      if (isReverseExplicit) score += 75;

      if (srcMeta.movementPattern && cm.movementPattern === srcMeta.movementPattern) score += 55;
      else if (cm.movementPattern && relatedPats.has(cm.movementPattern)) score += 20;

      const candPri = cm.muscles[0] || null;
      if (srcPri && candPri === srcPri) score += 38;
      else if (srcPri && cm.muscles.includes(srcPri)) score += 16;

      for (const m of cm.muscles) {
        if (m !== srcPri && srcMuscleSet.has(m)) score += 8;
      }

      if (cand.type === srcMeta.type) score += 5;

      const meaningful = isExplicit || isReverseExplicit
        || (srcMeta.movementPattern && cm.movementPattern === srcMeta.movementPattern && ( !srcPri || cm.muscles.includes(srcPri) || srcMeta.movementPattern === 'cardio' || srcMeta.movementPattern === 'mobility'))
        || (srcPri && candPri === srcPri && score >= 55);

      if (meaningful && score > 0) scored.push({ cand, score });
    }

    scored.sort((a, b) => b.score - a.score || String(a.cand.name || '').localeCompare(String(b.cand.name || ''), 'vi'));
    return scored.slice(0, 12).map(x => x.cand);
  }

  function foldVi(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase();
  }

  function search(query, allExercises, opts) {
    const options = opts || {};
    const pool = Array.isArray(allExercises) ? allExercises : EXERCISES;
    const allowedEq = normalizeEquipmentFilter(options.equipment);
    const muscle = options.muscle || null;
    const pattern = options.movementPattern || null;
    const q = foldVi(query).trim();
    const tokens = q ? q.split(/\s+/) : [];

    return pool.filter(e => {
      if (!e || e.type === 'info') return false;
      const m = inferMeta(e);
      if (allowedEq && !allowedEq.has(m.equipment)) return false;
      if (muscle && !(e.muscles || []).includes(muscle)) return false;
      if (pattern && m.movementPattern !== pattern) return false;
      if (!tokens.length) return true;
      const hay = foldVi([e.name, e.nameEn, (e.aliases || []).join(' '), (e.muscles || []).join(' '), m.equipment, (e.equipmentTags || []).join(' '), m.movementPattern, e.category, e.focus].join(' '));
      return tokens.every(t => hay.includes(t));
    });
  }

  const api = {
    VERSION: '1.1.0',
    EQUIPMENT,
    EQUIPMENT_PRESETS,
    LOAD_MODES,
    MOVEMENT_PATTERNS,
    FEDB_MUSCLES,
    SEED_META,
    EXERCISES,
    install,
    enrichExercise,
    findSubstitutes,
    search,
  };

  root.CatalogPro = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);

