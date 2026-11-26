// Evidence-based multi-track program library, 20-second zero-account recommender,
// non-destructive switcher, and bilingual (VI/EN) views for Onboarding & Library -> Giáo án.
// Preserves Cường's existing setup 100% untouched unless the user explicitly switches tracks.
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const SEED_TEMPLATE_IDS = ['strength-a', 'strength-b', 'strength-c', 'outdoor', 'cardio'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const clone = o => JSON.parse(JSON.stringify(o));

  const DOW_LABELS = {
    vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  };

  const gGuide = (setup, how, cues, faults, safety) => ({
    'Setup': setup,
    'Cách thực hiện': how,
    'Cues chính': cues,
    'Lỗi thường gặp': faults,
    'An toàn / khi nào dừng': safety,
  });

  // Supplemental exercises added on-demand by applyTrack() only when no equivalent
  // exercise already exists in db.exercises (never overwrites user/seed exercises).
  const SUPPLEMENTAL_EXERCISES = [
    {
      id: 'px-bb-squat',
      catalogIds: ['bb-back-squat', 'bb-squat'],
      name: 'Barbell Back Squat (Gánh tạ đòn)',
      nameVi: 'Barbell Back Squat (Gánh tạ đòn)',
      nameEn: 'Barbell Back Squat',
      type: 'weight',
      muscles: ['Đùi trước', 'Mông', 'Core'],
      focus: 'Bài compound chính phát triển toàn diện đùi trước, mông và sức mạnh thân dưới.',
      dosage: '3–4 hiệp × 4–8 hoặc 6–10 reps • nghỉ 150–180 giây • RIR 1–3.',
      strictMatch: /\b(barbell|back|front)\s*squat\b|gánh\s*tạ\s*đòn/i,
      fallbackIds: ['strength-a-2', 'strength-c-1'],
      guide: gGuide(
        ['Đặt thanh đòn ngang cầu vai (high-bar) hoặc dưới gai vai (low-bar), chỉnh safety bar ngang hông.', 'Bước lùi 2–3 bước gọn, chân rộng ngang vai, mũi chân mở 15–30°.'],
        ['Hít sâu gồng chặt bụng 360° (valsalva nhẹ), hạ hông và gối đồng thời.', 'Xuống tối thiểu đùi song song sàn trong biên độ lưng trung lập, đạp mạnh qua giữa bàn chân đứng lên.'],
        ['"Hít sâu gồng bụng trước khi xuống"', '"Gối mở theo mũi chân"', '"Đạp sàn đứng dậy"'],
        ['Gối sụp vào trong (valgus) khi lên nặng.', 'Nhấc gót hoặc đổ người thành good-morning.'],
        ['Luôn cài thanh bảo hiểm (safety pins) khi tập một mình.', 'Dừng nếu đau nhói khớp gối trước hoặc thắt lưng.']
      ),
    },
    {
      id: 'px-bb-bench',
      name: 'Barbell Bench Press (Đẩy ngực tạ đòn)',
      nameVi: 'Barbell Bench Press (Đẩy ngực tạ đòn)',
      nameEn: 'Barbell Bench Press',
      type: 'weight',
      muscles: ['Ngực', 'Tay sau', 'Vai'],
      focus: 'Bài đẩy ngang tải trọng lớn cho ngực giữa, tay sau và vai trước.',
      dosage: '3–4 hiệp × 4–8 reps • nghỉ 150–180 giây • RIR 1–2.',
      strictMatch: /\bbarbell\s*bench\b|đẩy\s*ngực\s*tạ\s*đòn/i,
      fallbackIds: ['strength-a-0', 'strength-b-1'],
      guide: gGuide(
        ['Nằm mắt dưới thanh đòn, thu và hạ xương bả vai ghim chắc xuống ghế.', 'Chân đạp sàn vững, tay nắm rộng hơn vai 1.3–1.5 lần, cổ tay thẳng trên khuỷu.'],
        ['Nhấc tạ ra điểm cân bằng trên vai, hạ có kiểm soát chạm nhẹ ngực dưới.', 'Đẩy thanh đòn lên và hơi về phía giá đỡ theo đường chéo chữ J nhẹ.'],
        ['"Vai ghim ghế – ngực mở"', '"Chạm nhẹ ngực, không bật nảy"', '"Chân đạp sàn tạo leg drive"'],
        ['Khuỷu xoè ngang 90° gây chèn ép khớp vai.', 'Nhấc mông khỏi ghế hoặc nảy thanh đòn trên xương ức.'],
        ['Không kẹp khoá tạ nếu tập một mình không có safety arm / spotter.']
      ),
    },
    {
      id: 'px-bb-deadlift',
      name: 'Barbell Deadlift (Kéo tạ đòn SBD)',
      nameVi: 'Barbell Deadlift (Kéo tạ đòn SBD)',
      nameEn: 'Conventional / Sumo Barbell Deadlift',
      type: 'weight',
      muscles: ['Đùi sau', 'Mông', 'Lưng'],
      focus: 'Bài kéo toàn chuỗi cơ sau (đùi sau, mông, lưng dựng, lực nắm).',
      dosage: '3 hiệp × 3–6 reps • nghỉ 180 giây • RIR 1–3.',
      strictMatch: /\b(conventional|sumo|barbell)\s*deadlift\b|kéo\s*tạ\s*đòn/i,
      fallbackIds: ['strength-b-0'],
      guide: gGuide(
        ['Đứng ống đồng cách thanh đòn ~2–3 cm (giữa bàn chân), chân rộng ngang hông (conventional) hoặc rộng mở gối (sumo).', 'Nắm thanh đòn ngoài cẳng chân, kéo căng thanh (pull the slack) trước khi nhấc.'],
        ['Hít sâu brace bụng, ép nách (kẹp cam dưới nách), đạp sàn đẩy thân lên mượt.', 'Khi thanh qua gối, đẩy hông về trước khoá thẳng tự nhiên, không ngả lưng quá mức ở đỉnh.'],
        ['"Kéo căng thanh trước khi rời sàn"', '"Đạp sàn, thanh trượt sát chân"', '"Nách ép chặt"'],
        ['Giật đột ngột khi tay còn chùng.', 'Gù lưng dưới hoặc thanh đòn trôi xa ống đồng.'],
        ['Dừng ngay nếu mất lưng trung lập hoặc đau nhói vùng thắt lưng.']
      ),
    },
    {
      id: 'px-bb-ohp',
      name: 'Overhead Barbell Press (Đẩy vai tạ đòn)',
      nameVi: 'Overhead Barbell Press (Đẩy vai tạ đòn)',
      nameEn: 'Overhead Barbell Press (OHP)',
      type: 'weight',
      muscles: ['Vai', 'Tay sau', 'Core'],
      focus: 'Bài đẩy dọc nền tảng xây dựng sức mạnh vai trước, vai giữa, tay sau và core.',
      dosage: '3–4 hiệp × 5–8 reps • nghỉ 120–150 giây • RIR 1–2.',
      strictMatch: /\b(overhead\s*barbell|barbell\s*overhead|barbell\s*shoulder|ohp|military)\s*press\b|\bohp\b|đẩy\s*vai\s*tạ\s*đòn/i,
      fallbackIds: ['strength-c-2'],
      guide: gGuide(
        ['Đứng chân ngang vai, thanh đòn tựa trên vai trước/xương đòn, khuỷu hơi hướng nhẹ ra trước thanh.', 'Siết chặt mông, đùi và bụng để khoá khung chậu.'],
        ['Hơi thu cằm để thanh đòn đi thẳng qua mặt, khi qua trán thì đưa đầu nhẹ về dưới thanh.', 'Hạ có kiểm soát về ngang xương đòn.'],
        ['"Siết mông – khoá sườn"', '"Thanh đi thẳng trục giữa bàn chân"'],
        ['Ưỡn lưng dưới quá mức biến thành incline press đứng.', 'Cổ tay bẻ ngửa làm mất lực truyền.'],
        ['Nếu trần thấp hoặc lưng mỏi, có thể chuyển sang ngồi tựa ghế 80°.']
      ),
    },
    {
      id: 'px-bb-row',
      name: 'Barbell Row (Chèo tạ đòn)',
      nameVi: 'Barbell Row (Chèo tạ đòn)',
      nameEn: 'Barbell / Pendlay Row',
      type: 'weight',
      muscles: ['Lưng', 'Tay trước', 'Vai'],
      focus: 'Tăng độ dày lưng giữa, xô và sức bền chuỗi sau.',
      dosage: '3–4 hiệp × 6–10 reps • nghỉ 90–120 giây • RIR 1–3.',
      strictMatch: /\b(barbell|pendlay|bent[-\s]*over)\s*row\b|chèo\s*tạ\s*đòn/i,
      fallbackIds: ['x-csrow', 'strength-a-1'],
      guide: gGuide(
        ['Gập hông 45–75°, gối hơi chùng, lưng phẳng, thanh đòn treo thẳng dưới vai.'],
        ['Kéo thanh đòn về bụng dưới / rốn, ép bả vai ở đỉnh rồi hạ có kiểm soát.'],
        ['"Hông giữ yên, kéo khuỷu ra sau"', '"Lưng phẳng suốt hiệp"'],
        ['Nhấp nhổm thân trên lấy đà quá nhiều.', 'Nhún cầu vai thay vì kéo bằng lưng.'],
        ['Nếu lưng dưới đang mỏi sau Squat/Deadlift, đổi sang Chest-supported Row hoặc Seated Cable Row.']
      ),
    },
    {
      id: 'px-bb-rdl',
      name: 'Barbell Romanian Deadlift (RDL tạ đòn)',
      nameVi: 'Barbell Romanian Deadlift (RDL tạ đòn)',
      nameEn: 'Barbell Romanian Deadlift',
      type: 'weight',
      muscles: ['Đùi sau', 'Mông', 'Lưng'],
      focus: 'Kéo giãn có tải cho đùi sau và mông với tạ đòn nặng hơn tạ đơn.',
      dosage: '3 hiệp × 8–10 reps • nghỉ 120 giây • RIR 2.',
      strictMatch: /\bbarbell\s*(rdl|romanian)\b|rdl\s*tạ\s*đòn/i,
      fallbackIds: ['strength-b-0'],
      guide: gGuide(
        ['Nhấc thanh đòn từ giá ở ngang đùi, chân rộng bằng hông, gối mở khoá nhẹ cố định.'],
        ['Đẩy hông thẳng ra sau, thanh đòn trượt sát đùi và ống đồng tới ngang giữa ống chân khi đùi sau căng tối đa.', 'Đạp sàn và đẩy hông về trước để đứng thẳng.'],
        ['"Đẩy hông đóng cửa xe"', '"Thanh dán sát đùi"', '"Dừng ngay khi hông hết lùi thêm được"'],
        ['Hạ quá sâu bằng cách cong lưng dưới thay vì gập hông.', 'Chùng gối thành squat.'],
        ['Dùng dây kéo lưng (straps) nếu lực nắm mỏi trước đùi sau.']
      ),
    },
    {
      id: 'px-hip-thrust',
      name: 'Hip Thrust (Đẩy hông tạ đòn / tạ đơn)',
      nameVi: 'Hip Thrust (Đẩy hông tạ đòn / tạ đơn)',
      nameEn: 'Barbell / DB Hip Thrust',
      type: 'weight',
      muscles: ['Mông', 'Đùi sau'],
      focus: 'Bài chủ lực cô lập cơ mông lớn ở vị trí co ngắn đỉnh (peak contraction), ít làm to đùi trước.',
      dosage: '3–4 hiệp × 8–12 reps • nghỉ 90–120 giây • RIR 1–2.',
      strictMatch: /\bhip\s*thrust\b|đẩy\s*hông/i,
      fallbackIds: ['strength-b-0', 'strength-c-1'],
      guide: gGuide(
        ['Tựa lưng trên (ngay dưới xương bả vai) vào mép ghế chắc chắn, đặt đệm lót tạ ngang nếp gấp hông.', 'Bàn chân đặt sao cho ở đỉnh động tác cẳng chân vuông góc 90° với sàn.'],
        ['Thu nhẹ cằm, mắt nhìn về trước, đạp gót đẩy hông lên thẳng hàng gối–hông–vai.', 'Siết chặt mông giữ 1 giây ở đỉnh (cuộn nhẹ xương chậu), hạ có kiểm soát.'],
        ['"Cẳng chân vuông góc ở đỉnh"', '"Mắt nhìn trước, xương sườn khép"', '"Siết mông chứ không ưỡn thắt lưng"'],
        ['Đặt chân quá xa ăn vào đùi sau hoặc quá gần ăn vào đùi trước.', 'Ngửa cổ và ưỡn lưng dưới ở đỉnh.'],
        ['Luôn dùng đệm lót dày trên thanh đòn để tránh bầm xương chậu.']
      ),
    },
    {
      id: 'px-glute-bridge',
      name: 'Glute Bridge / Banded Bridge (Nâng hông trên sàn)',
      nameVi: 'Glute Bridge / Banded Bridge (Nâng hông trên sàn)',
      nameEn: 'Glute Bridge / Banded Hip Bridge',
      type: 'bodyweight',
      muscles: ['Mông', 'Đùi sau'],
      focus: 'Kích hoạt và bơm cơ mông an toàn cho lưng dưới, tập được mọi nơi (có thể thêm tạ đơn hoặc dây mini-band).',
      dosage: '3 hiệp × 12–20 reps • nghỉ 45–60 giây • RIR 1–2.',
      strictMatch: /\bglute\s*bridge\b|nâng\s*hông|bắc\s*cầu\s*mông/i,
      fallbackIds: ['strength-b-2', 'strength-a-4'],
      guide: gGuide(
        ['Nằm ngửa trên thảm, gót chân cách mông khoảng 1 bàn chân, có thể đeo mini-band trên gối.'],
        ['Ấn nhẹ lưng dưới, đạp gót nâng hông lên cao đồng thời mở nhẹ gối chống lại dây, giữ 1–2 giây ở đỉnh.'],
        ['"Cuộn xương chậu nhẹ rồi nâng"', '"Giữ 1 nhịp đỉnh siết mông"'],
        ['Ưỡn thắt lưng cao quá mức.', 'Đạp bằng mũi chân gây chuột rút bắp chân.'],
        ['Khi đã vượt 20 reps dễ dàng, đặt thêm quả tạ đơn lên hông hoặc tập 1 chân.']
      ),
    },
    {
      id: 'px-cable-kickback',
      name: 'Cable / Band Glute Kickback (Đá cáp mông sau)',
      nameVi: 'Cable / Band Glute Kickback (Đá cáp mông sau)',
      nameEn: 'Cable / Band Glute Kickback',
      type: 'weight',
      muscles: ['Mông'],
      focus: 'Cô lập mông lớn & mông nhỡ (đặc biệt phần mông trên khi đá chếch nhẹ 20–30°).',
      dosage: '3 hiệp × 12–15 mỗi chân • nghỉ 45–60 giây • RIR 1–2.',
      strictMatch: /\bkickback\b.*glute|glute.*kickback|đá\s*(cáp|dây)\s*mông/i,
      fallbackIds: ['strength-b-2', 'strength-c-1'],
      guide: gGuide(
        ['Đeo đai cổ chân vào ròng rọc thấp (hoặc móc dây kháng lực), tay vịn khung máy, thân hơi nghiêng nhẹ về trước.'],
        ['Đá chân thẳng hoặc hơi mở chếch 20° ra sau bằng cơ mông, dừng ngay trước khi lưng dưới bị võng.', 'Hạ chân về trước có kiểm soát.'],
        ['"Khung chậu cố định"', '"Đá vừa đủ biên độ của khớp hông"'],
        ['Đá quá cao làm xoay hông và võng lưng dưới.', 'Vung chân nhanh bằng quán tính.'],
        ['Giữ tạ vừa phải để cảm nhận trọn vẹn cơ mông.']
      ),
    },
    {
      id: 'px-hip-abduction',
      name: 'Seated / Band Hip Abduction (Mở đùi tập mông trên)',
      nameVi: 'Seated / Band Hip Abduction (Mở đùi tập mông trên)',
      nameEn: 'Machine / Band Hip Abduction',
      type: 'weight',
      muscles: ['Mông'],
      focus: 'Tập trung cơ mông nhỡ & mông bé giúp tạo độ đầy hai bên hông trên.',
      dosage: '3 hiệp × 15–20 reps • nghỉ 45 giây • RIR 1–2.',
      strictMatch: /\bhip\s*abduct|abductor|mở\s*(đùi|hông)/i,
      fallbackIds: ['strength-c-1', 'strength-b-2'],
      guide: gGuide(
        ['Ngồi máy Hip Abduction (hoặc ngồi ghế quấn dây kháng lực trên gối), lưng ổn định hoặc hơi đổ nhẹ về trước.'],
        ['Đẩy hai gối sang ngang có kiểm soát, giữ 1 giây ở biên độ mở rộng nhất rồi khép lại chậm 2 giây.'],
        ['"Đẩy bằng mặt ngoài gối"', '"Khép vào chậm giữ căng"'],
        ['Nảy tạ liên tục ở góc hẹp.', 'Nhấc mông khỏi yên ghế.'],
        ['Không thả tạ rơi tự do ở pha âm để tránh căng khớp háng.']
      ),
    },
    {
      id: 'px-lat-pulldown',
      name: 'Lat Pulldown (Kéo xô máy cáp)',
      nameVi: 'Lat Pulldown (Kéo xô máy cáp)',
      nameEn: 'Cable Lat Pulldown',
      type: 'weight',
      muscles: ['Lưng', 'Tay trước'],
      focus: 'Bài kéo dọc chủ lực tại phòng gym giúp mở rộng cơ xô, tạo dáng lưng chữ V / thon eo.',
      dosage: '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–3.',
      strictMatch: /\b(cable\s*)?lat\s*pulldown\b|kéo\s*xô\s*(máy|cáp)/i,
      fallbackIds: ['outdoor-0', 'x-pullup'],
      guide: gGuide(
        ['Chỉnh đệm đùi kẹp vừa khít, tay nắm thanh rộng hơn vai ~1.3 lần, ngực mở tự nhiên.'],
        ['Hạ bả vai, kéo khuỷu tay hướng xuống hông đưa thanh về gần xương đòn / ngực trên.', 'Trả thanh lên chậm tới khi xô giãn hết.'],
        ['"Hạ vai rồi kéo khuỷu xuống túi quần"', '"Giãn hết xô ở đỉnh"'],
        ['Ngả người 45° giật tạ như chèo thuyền.', 'Kéo thanh xuống tận bụng làm khuỷu bật ra sau.'],
        ['Không kéo sau gáy để bảo vệ khớp vai và đốt sống cổ.']
      ),
    },
    {
      id: 'px-cable-row',
      name: 'Seated Cable Row (Chèo cáp ngồi)',
      nameVi: 'Seated Cable Row (Chèo cáp ngồi)',
      nameEn: 'Seated Cable Row',
      type: 'weight',
      muscles: ['Lưng', 'Vai', 'Tay trước'],
      focus: 'Phát triển lưng giữa, xô dưới và kiểm soát xương bả vai với lực căng cáp liên tục.',
      dosage: '3 hiệp × 8–12 reps • nghỉ 75–90 giây • RIR 1–3.',
      strictMatch: /\b(seated\s*)?cable\s*row\b|chèo\s*cáp\s*ngồi|ngồi\s*kéo\s*cáp/i,
      fallbackIds: ['x-csrow', 'strength-a-1'],
      guide: gGuide(
        ['Ngồi đặt chân lên bàn đạp, gối hơi chùng cố định, cột sống thẳng cao.'],
        ['Kéo tay cầm về bụng dưới, khép bả vai ở cuối biên độ 1 nhịp.', 'Duỗi tay về trước có kiểm soát, cho phép bả vai mở nhẹ mà không gập lưng dưới.'],
        ['"Ngực cao – kéo về rốn"', '"Mở bả vai, giữ lưng dưới tĩnh"'],
        ['Đung đưa thân trên trước–sau quá đà.', 'Rụt vai lên tai khi kéo.'],
        ['Dừng nếu thấy nhói thắt lưng; giảm tạ và giữ thân thẳng đứng.']
      ),
    },
    {
      id: 'px-leg-press',
      name: 'Leg Press (Đạp đùi máy)',
      nameVi: 'Leg Press (Đạp đùi máy)',
      nameEn: 'Machine Leg Press',
      type: 'weight',
      muscles: ['Đùi trước', 'Mông'],
      focus: 'Tải nặng cho đùi trước và mông mà không gây áp lực nén lên cột sống.',
      dosage: '3 hiệp × 10–12 reps • nghỉ 90–120 giây • RIR 1–3.',
      strictMatch: /\bleg\s*press\b|đạp\s*đùi/i,
      fallbackIds: ['strength-a-2', 'strength-c-1'],
      guide: gGuide(
        ['Ngồi sát mông và lưng dưới vào đệm ghế; đặt chân thấp hơn ưu tiên đùi trước, đặt chân cao hơn ưu tiên mông.', 'Mở chốt an toàn, hai tay nắm chặt tay cầm bên hông ghế để ghim hông xuống yên.'],
        ['Hạ bàn đạp chậm tới sâu nhất mà mông/lưng dưới vẫn dán chặt đệm ghế.', 'Đạp mạnh lên nhưng giữ gối hơi mềm ở đỉnh (TUYỆT ĐỐI không khoá khớp gối).'],
        ['"Mông dán chặt ghế"', '"Không bao giờ khoá thẳng khớp gối"'],
        ['Hạ quá sâu làm cuộn mông khỏi đệm (butt wink dưới tải nặng).', 'Dùng tay đẩy vào gối hoặc khoá cứng gối ở đỉnh.'],
        ['Luôn đóng chốt an toàn chắc chắn hai bên trước khi thả chân.']
      ),
    },
    {
      id: 'px-leg-curl',
      name: 'Seated / Lying Leg Curl (Gập đùi sau máy)',
      nameVi: 'Seated / Lying Leg Curl (Gập đùi sau máy)',
      nameEn: 'Seated / Lying Leg Curl',
      type: 'weight',
      muscles: ['Đùi sau'],
      focus: 'Tập trực tiếp chức năng gập gối của đùi sau — mảnh ghép mà RDL không thay thế hoàn toàn được.',
      dosage: '3 hiệp × 10–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      strictMatch: /\bleg\s*curl\b|hamstring\s*curl|cuốn\s*đùi\s*sau|gập\s*đùi\s*sau/i,
      fallbackIds: ['strength-b-0'],
      guide: gGuide(
        ['Chỉnh trục xoay máy trùng khớp gối, đệm cổ chân đặt ngay trên gót chân, khoá chặt đệm đùi (với máy ngồi).'],
        ['Gập gót chân hết biên độ xuống dưới, giữ 1 nhịp rồi duỗi ra chậm 2–3 giây.'],
        ['"Mũi chân móc nhẹ lên (dorsiflexion)"', '"Hông dán yên, trả chậm"'],
        ['Nhấc mông để ăn gian khi tạ nặng.', 'Bỏ nửa biên độ duỗi dài.'],
        ['Máy ngồi (Seated Leg Curl) cho độ giãn dài đùi sau rất tốt — ưu tiên nếu phòng có.']
      ),
    },
    {
      id: 'px-leg-ext',
      name: 'Leg Extension (Đá đùi trước máy)',
      nameVi: 'Leg Extension (Đá đùi trước máy)',
      nameEn: 'Machine Leg Extension',
      type: 'weight',
      muscles: ['Đùi trước'],
      focus: 'Cô lập hoàn toàn 4 đầu cơ tứ đầu đùi (đặc biệt cơ thẳng đùi rectus femoris).',
      dosage: '2–3 hiệp × 12–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      strictMatch: /\bleg\s*extension\b|đá\s*đùi\s*trước/i,
      fallbackIds: ['strength-a-2', 'strength-c-1'],
      guide: gGuide(
        ['Chỉnh tựa lưng sao cho khoeo gối tì vừa mép ghế, đệm ống chân đặt ngay trên cổ chân.'],
        ['Nắm tay cầm ghim mông xuống, đá thẳng gối hết biên độ, giữ 1 giây ở đỉnh rồi hạ chậm xuống sâu.'],
        ['"Giữ 1 nhịp đỉnh – hạ hết ROM"', '"Mông không nhấc"'],
        ['Vung đà nảy tạ khỏi đáy.', 'Chọn tạ quá nặng làm đá được nửa đường.'],
        ['Nếu khớp bánh chè nhạy cảm, bắt đầu bằng tạ nhẹ tempo 3 giây hạ và tránh giật cục.']
      ),
    },
    {
      id: 'px-cable-fly',
      name: 'Cable / Pec Deck Chest Fly (Ép ngực máy / cáp)',
      nameVi: 'Cable / Pec Deck Chest Fly (Ép ngực máy / cáp)',
      nameEn: 'Cable / Pec Deck Chest Fly',
      type: 'weight',
      muscles: ['Ngực'],
      focus: 'Cô lập cơ ngực với lực căng đều suốt biên độ từ lúc mở rộng tới lúc khép.',
      dosage: '3 hiệp × 12–15 reps • nghỉ 60–75 giây • RIR 1–2.',
      strictMatch: /\b(cable|pec\s*deck|machine)\s*(chest\s*)?fly\b|ép\s*ngực/i,
      fallbackIds: ['strength-a-0', 'strength-c-0'],
      guide: gGuide(
        ['Chỉnh tay cầm ngang vai–ngực, hạ và ghim bả vai ra sau, khuỷu hơi cong cố định.'],
        ['Khép hai cánh tay theo vòng cung như ôm thân cây lớn, siết ngực 1 nhịp ở trước thân, mở ra chậm tới khi ngực căng vừa đủ.'],
        ['"Ôm vòng cung – nghĩ về hai khuỷu gặp nhau"', '"Không để bả vai bật về trước"'],
        ['Biến thành bài đẩy (press) do gập duỗi khuỷu quá nhiều.', 'Mở tay quá sâu ra sau thân làm căng bao khớp vai trước.'],
        ['Dừng biên độ mở ở ngang thân người để bảo vệ gân vai.']
      ),
    },
    {
      id: 'px-cable-pushdown',
      name: 'Cable Triceps Pushdown (Đẩy cáp tay sau)',
      nameVi: 'Cable Triceps Pushdown (Đẩy cáp tay sau)',
      nameEn: 'Cable Triceps Pushdown',
      type: 'weight',
      muscles: ['Tay sau'],
      focus: 'Cô lập đầu ngoài & đầu trong cơ tam đầu an toàn cho khớp vai và khuỷu.',
      dosage: '3 hiệp × 10–15 reps • nghỉ 45–60 giây • RIR 1–2.',
      strictMatch: /\bcable\s*(triceps\s*)?pushdown\b|\brope\s*pushdown\b|đẩy\s*cáp\s*tay\s*sau/i,
      fallbackIds: ['x-pushdown', 'x-ohtri'],
      guide: gGuide(
        ['Đứng trước ròng rọc cao với dây thừng hoặc thanh V, hơi nghiêng thân 10–15°, ghim hai khuỷu sát sườn.'],
        ['Duỗi thẳng cẳng tay xuống dưới (nếu dùng dây thừng thì tách nhẹ hai đầu dây ở đáy), trả lên chậm tới khi cẳng tay vượt ngang 90°.'],
        ['"Chỉ cẳng tay chuyển động"', '"Duỗi khoá gọn ở đáy"'],
        ['Nhún vai đè cả thân người lên tay cầm.', 'Khuỷu chạy ra trước–sau từng rep.'],
        ['Khởi động nhẹ nếu khuỷu tay hay mỏi.']
      ),
    },
    {
      id: 'px-cable-facepull',
      name: 'Cable Face Pull (Kéo cáp vai sau & chóp xoay)',
      nameVi: 'Cable Face Pull (Kéo cáp vai sau & chóp xoay)',
      nameEn: 'Cable Rope Face Pull',
      type: 'weight',
      muscles: ['Vai', 'Lưng'],
      focus: 'Tăng cường vai sau, cầu vai giữa/dưới và nhóm cơ chóp xoay (rotator cuff), giữ khớp vai bền khoẻ.',
      dosage: '3 hiệp × 15–20 reps • nghỉ 45 giây • RIR 1–3.',
      strictMatch: /\bcable\s*(rope\s*)?face\s*pull\b|kéo\s*cáp\s*mặt|kéo\s*cáp\s*vai\s*sau/i,
      fallbackIds: ['outdoor-1', 'strength-b-3'],
      guide: gGuide(
        ['Đặt ròng rọc ngang mặt trên hoặc trán, nắm dây thừng ngón cái hướng về phía mình.'],
        ['Kéo dây về phía trán đồng thời tách dây và xoay ngoài khớp vai (tư thế double-biceps nhẹ), trả chậm.'],
        ['"Kéo về trán – ngón cái xoay ra sau"', '"Vai hạ thấp xa tai"'],
        ['Chọn tạ quá nặng làm phải ngả lưng kéo bằng thắt lưng.', 'Cổ rướn về trước đón dây.'],
        ['Luôn ưu tiên tạ vừa–nhẹ và nhịp dừng 1 giây ở cuối biên độ.']
      ),
    },
    {
      id: 'px-plank',
      name: 'Plank / RKC Plank',
      nameVi: 'Plank / RKC Plank',
      nameEn: 'Plank / RKC Plank',
      type: 'timed',
      muscles: ['Core'],
      focus: 'Sức bền chống võng lưng cho toàn bộ thành bụng trước và cơ ngang bụng.',
      dosage: '2–3 hiệp × 35–60 giây • nghỉ 45 giây.',
      strictMatch: /\bplank\b/i,
      fallbackIds: ['strength-a-4', 'outdoor-3'],
      guide: gGuide(
        ['Chống cẳng tay dưới vai, mũi chân chống sàn rộng bằng hông, thân người trên một đường thẳng.'],
        ['Kéo nhẹ khuỷu về phía mũi chân, siết mông và bụng cùng lúc, thở đều bằng cơ hoành suốt thời gian giữ.'],
        ['"Cuộn nhẹ xương chậu – siết mông"', '"Kéo sàn lại gần nhau (RKC)"'],
        ['Võng thắt lưng khi mỏi.', 'Chổng mông cao để trốn tải hoặc nín thở.'],
        ['Dừng hiệp ngay khi thắt lưng bắt đầu võng thay vì cố cầm cự bằng khớp.']
      ),
    },
    {
      id: 'px-pike-pushup',
      name: 'Pike Push-up (Chống đẩy chữ V tập vai)',
      nameVi: 'Pike Push-up (Chống đẩy chữ V tập vai)',
      nameEn: 'Pike Push-up',
      type: 'bodyweight',
      muscles: ['Vai', 'Tay sau', 'Ngực'],
      focus: 'Biến thể calisthenics đẩy dọc không cần tạ cho vai trước, vai giữa và tay sau.',
      dosage: '3–4 hiệp × 6–12 reps • nghỉ 60–90 giây • RIR 1–2.',
      strictMatch: /\bpike\s*push[-\s]*up\b|chống\s*đẩy\s*(chữ\s*v|vai)/i,
      fallbackIds: ['strength-c-2', 'strength-c-0'],
      guide: gGuide(
        ['Vào tư thế chữ V ngược (hông nâng cao), tay rộng hơn vai một chút, gót chân có thể nhón nhẹ.'],
        ['Hạ đỉnh đầu tiến về phía trước hai bàn tay tạo thành hình tam giác (tripod), sau đó đẩy mạnh thân ngược lên về chữ V.'],
        ['"Đầu hạ ra trước tay tạo tam giác"', '"Khuỷu khép ~45°, không xoè ngang"'],
        ['Hạ đầu thẳng xuống giữa hai tay làm khuỷu xoè ngang.', 'Biến thành chống đẩy thường do hông hạ thấp.'],
        ['Đặt khăn mỏng làm mốc chạm nhẹ trán để kiểm soát biên độ và bảo vệ cổ.']
      ),
    },
    {
      id: 'px-bw-squat',
      name: 'Bodyweight / Tempo Squat (Squat không tạ nhịp chậm)',
      nameVi: 'Bodyweight / Tempo Squat (Squat không tạ nhịp chậm)',
      nameEn: 'Bodyweight / Tempo Squat',
      type: 'bodyweight',
      muscles: ['Đùi trước', 'Mông'],
      focus: 'Tập đùi trước & mông không cần dụng cụ bằng nhịp hạ chậm 3 giây + dừng đáy 1 giây.',
      dosage: '3 hiệp × 15–25 reps • nghỉ 60 giây • RIR 1–2.',
      strictMatch: /\b(bodyweight|air|tempo)\s*squat\b|squat\s*không\s*tạ/i,
      fallbackIds: ['strength-a-2', 'strength-c-1'],
      guide: gGuide(
        ['Chân rộng ngang vai, tay đưa ra trước giữ thăng bằng, ngực mở tự nhiên.'],
        ['Hạ chậm 3 giây xuống sâu hết ROM thoải mái, dừng 1 giây ở đáy không thả lỏng, đứng lên dứt khoát.'],
        ['"3 giây xuống – 1 giây dừng đáy"', '"Gối đi theo mũi chân"'],
        ['Nhún nhanh lấy đà làm giảm áp lực cơ.', 'Nhấc gót chân.'],
        ['Khi vượt 25 reps dễ dàng, chuyển sang Bulgarian Split Squat hoặc Pistol Squat hỗ trợ.']
      ),
    },
    {
      id: 'px-band-row',
      name: 'Band Row (Chèo dây kháng lực)',
      nameVi: 'Band Row (Chèo dây kháng lực)',
      nameEn: 'Seated / Standing Resistance Band Row',
      type: 'band',
      muscles: ['Lưng', 'Vai', 'Tay trước'],
      focus: 'Kéo ngang bằng dây kháng lực móc lòng bàn chân hoặc cột chắc chắn — tập lưng mọi nơi.',
      dosage: '3 hiệp × 12–18 reps • nghỉ 60 giây • RIR 1–2.',
      strictMatch: /\bband\s*row\b|chèo\s*dây/i,
      fallbackIds: ['outdoor-0', 'strength-a-1'],
      guide: gGuide(
        ['Ngồi duỗi chân vòng dây qua giữa lòng hai bàn chân (hoặc móc ngang bụng vào trụ chắc), nắm thu ngắn dây để có lực căng ngay từ đầu.'],
        ['Ngực mở, kéo khuỷu tay sát sườn về phía sau hông, giữ siết bả vai 1 giây ở đỉnh rồi thả chậm.'],
        ['"Dây căng ngay từ đầu"', '"Giữ đỉnh 1 giây – thả chậm 2 giây"'],
        ['Vòng dây lỏng lên ngón chân dễ trượt bật.', 'Rụt cổ nhún cầu vai.'],
        ['Luôn quấn dây giữa lòng bàn chân mang giày hoặc điểm neo cố định chắc chắn.']
      ),
    },
    {
      id: 'px-band-press',
      name: 'Band Chest Press / Banded Push-up',
      nameVi: 'Band Chest Press / Banded Push-up',
      nameEn: 'Band Chest Press / Banded Push-up',
      type: 'band',
      muscles: ['Ngực', 'Tay sau', 'Vai'],
      focus: 'Tăng kháng lực đẩy ngực trong phòng trọ / khách sạn chỉ với 1 sợi dây band.',
      dosage: '3 hiệp × 12–18 reps • nghỉ 60 giây • RIR 1–2.',
      strictMatch: /\bband(ed)?\s*(chest\s*press|push[-\s]*up)\b|đẩy\s*ngực\s*dây/i,
      fallbackIds: ['strength-c-0', 'strength-a-0'],
      guide: gGuide(
        ['Vòng dây kháng lực qua lưng trên (dưới xương bả vai), hai bàn tay luồn giữ hai đầu dây rồi vào tư thế chống đẩy hoặc đứng đẩy.'],
        ['Đẩy hết biên độ chống lại lực căng tăng dần ở đỉnh, hạ xuống chậm giữ căng cơ ngực.'],
        ['"Vòng dây dưới nách để không trượt lên cổ"', '"Khoá siết ngực ở đỉnh"'],
        ['Đặt dây cao trên gáy làm cọ cổ.', 'Võng thắt lưng khi mệt.'],
        ['Kiểm tra dây không bị rạn nứt trước khi kéo căng tối đa.']
      ),
    },
    {
      id: 'px-band-squat',
      name: 'Band Squat / Band Romanian Deadlift',
      nameVi: 'Band Squat / Band Romanian Deadlift',
      nameEn: 'Resistance Band Squat / Band RDL',
      type: 'band',
      muscles: ['Đùi trước', 'Mông', 'Đùi sau'],
      focus: 'Tạo kháng lực tiến tăng cho chân & mông khi đi du lịch hoặc ở phòng trọ không có tạ.',
      dosage: '3 hiệp × 12–20 reps • nghỉ 60 giây • RIR 1–2.',
      strictMatch: /\bband\s*(squat|rdl|deadlift)\b/i,
      fallbackIds: ['strength-a-2', 'strength-b-0'],
      guide: gGuide(
        ['Đứng hai chân rộng bằng vai đè chắc lên dây kháng lực, vòng đầu còn lại qua vai trước (Front Band Squat) hoặc nắm hai bên căng dây (Band RDL).'],
        ['Hạ squat sâu có kiểm soát rồi đạp mạnh thắng lực dây ở nửa trên, siết mông ở đỉnh.'],
        ['"Chân đè giữa bàn chân thật chắc"', '"Lên dứt khoát, xuống kiểm soát"'],
        ['Nhấc bàn chân làm trượt dây.', 'Cong lưng khi chịu lực kéo của dây.'],
        ['Mang giày đế phẳng hoặc đứng trên thảm bám tốt.']
      ),
    },
    {
      id: 'px-office-mobility',
      name: 'Giãn Cơ Cổ Vai Gáy & Mở Ngực (Desk Mobility)',
      nameVi: 'Giãn Cơ Cổ Vai Gáy & Mở Ngực (Desk Mobility)',
      nameEn: 'Neck, Thoracic & Hip-Flexor Desk Mobility',
      type: 'cardio',
      muscles: [],
      category: 'mobility',
      equipment: 'mobility',
      loadMode: 'bodyweight_plus',
      movementPattern: 'mobility',
      focus: 'Giải phóng bó cơ ngực bé, gập hông (iliopsoas), mở đốt sống ngực và giảm mỏi cổ vai gáy cho dân văn phòng.',
      dosage: '5–8 phút cuối buổi • thở sâu chậm • RPE 2–3/10.',
      strictMatch: /cổ\s*vai\s*gáy|desk\s*mobility|thoracic\s*mobility/i,
      fallbackIds: ['cardio-2'],
      guide: gGuide(
        ['Chuẩn bị thảm hoặc góc tường trống sau khi hoàn thành các cặp superset chính.'],
        ['1) Mở ngực góc tường (Doorway Pec Stretch): 30 giây/bên.', '2) Xoay mở đốt sống ngực (Open-book / Cat-Cow): 8 nhịp chậm/bên.', '3) Quỳ mở cơ gập hông (Couch / Half-kneeling Hip Flexor Stretch) + thu cằm nhẹ (Chin Tuck): 30 giây/bên.'],
        ['"Thở ra dài để hạ vai"', '"Mở nhẹ nhàng, không giật ép"'],
        ['Nín thở hoặc bẻ cổ kêu răng rắc.', 'Ưỡn thắt lưng thay vì mở hông/ngực.'],
        ['Dừng ngay nếu có cảm giác tê lan xuống cánh tay hoặc ngón tay.']
      ),
    },
    {
      id: 'px-zone2-cardio',
      name: 'Cardio Zone 2 (Đi bộ dốc / Đạp xe / Chạy nhẹ)',
      nameVi: 'Cardio Zone 2 (Đi bộ dốc / Đạp xe / Chạy nhẹ)',
      nameEn: 'Zone 2 Low-Impact Cardio (Incline Walk / Bike / Easy Jog)',
      type: 'cardio',
      muscles: [],
      category: 'cardio',
      equipment: 'cardio',
      loadMode: 'bodyweight_plus',
      movementPattern: 'cardio',
      focus: 'Tăng oxy hoá mỡ và sức bền ty thể ở vùng nhịp tim 60–70% HRmax mà không gây mỏi thần kinh hay mất cơ.',
      dosage: '20–40 phút • nhịp tim 60–70% HRmax (nói chuyện trọn câu thoải mái) • RPE 4–5/10.',
      strictMatch: /\bzone\s*2\b|incline\s*walk|đi\s*bộ\s*dốc/i,
      fallbackIds: ['cardio-0', 'cardio-1'],
      guide: gGuide(
        ['Chọn máy đi bộ chỉnh dốc 6–10% tốc độ 4.5–5.5 km/h, xe đạp cố định, hoặc chạy bộ thật chậm ngoài trời.'],
        ['Duy trì nhịp tim ổn định ở vùng 2 (khoảng 115–138 bpm tuỳ tuổi — vẫn nói hết câu dài mà không hụt hơi).', 'Không vịn treo người lên tay vịn máy chạy dốc để giữ đúng mức tiêu hao calo.'],
        ['"Talk test: nói trọn câu được"', '"Không bám tay vịn máy dốc"'],
        ['Đẩy lên Zone 3–4 quá gắt làm ảnh hưởng hồi phục buổi tạ hôm sau.'],
        ['Bù đủ nước và điện giải nếu ra mồ hôi nhiều.']
      ),
    },
  ];

  const CATALOG_ID_BRIDGES = {
    'px-bb-squat': ['bb-back-squat', 'bb-squat'],
    'px-bb-bench': ['bb-bench-press', 'bb-bench'],
    'px-bb-deadlift': ['bb-conventional-deadlift', 'bb-deadlift', 'bb-sumo-deadlift'],
    'px-bb-ohp': ['bb-overhead-press', 'bb-seated-military-press', 'bb-ohp'],
    'px-bb-row': ['bb-bent-over-row', 'bb-pendlay-row', 'bb-row'],
    'px-bb-rdl': ['bb-rdl', 'bb-stiff-leg-deadlift'],
    'px-hip-thrust': ['bb-hip-thrust', 'db-hip-thrust', 'mach-hip-thrust', 'bb-hipthrust'],
    'px-glute-bridge': ['bw-glute-bridge', 'bw-single-glute-bridge', 'db-hip-thrust'],
    'px-cable-kickback': ['cab-glute-kickback', 'band-glute-kickback'],
    'px-hip-abduction': ['mach-hip-abduction', 'band-hip-abduction', 'cab-hip-abduction'],
    'px-lat-pulldown': ['mach-lat-pulldown', 'cab-lat-pulldown', 'cab-latpull'],
    'px-cable-row': ['cab-seated-row', 'mach-chest-supported-row', 'cab-row'],
    'px-leg-press': ['mach-leg-press', 'mach-legpress', 'mach-hack-squat'],
    'px-leg-curl': ['mach-seated-leg-curl', 'mach-lying-leg-curl', 'mach-legcurl', 'db-leg-curl'],
    'px-leg-ext': ['mach-leg-extension', 'mach-legext'],
    'px-cable-fly': ['mach-pec-deck', 'cab-mid-fly', 'cab-fly'],
    'px-cable-pushdown': ['cab-rope-pushdown', 'cab-single-pushdown'],
    'px-cable-facepull': ['cab-face-pull'],
    'px-plank': ['bw-plank', 'bw-rkc-plank'],
    'px-pike-pushup': ['bw-pike-pushup'],
    'px-bw-squat': ['bw-squat', 'bw-tempo-squat'],
    'px-band-row': ['band-seated-row', 'band-single-row'],
    'px-band-press': ['band-chest-press', 'band-pushup'],
    'px-band-squat': ['band-squat', 'band-good-morning'],
    'px-office-mobility': ['mob-desk-neck-shoulder', 'mob-thoracic-open-book', 'mob-couch-stretch'],
    'px-zone2-cardio': ['crd-incline-walk', 'crd-zone2-run', 'crd-stationary-bike'],
  };

  const SUPPLEMENTAL_META = {
    'px-bb-squat':      { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'squat' },
    'px-bb-bench':      { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'horizontal_push' },
    'px-bb-deadlift':   { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'hinge' },
    'px-bb-ohp':        { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'vertical_push' },
    'px-bb-row':        { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'horizontal_pull' },
    'px-bb-rdl':        { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'hinge' },
    'px-hip-thrust':    { equipment: 'barbell',    loadMode: 'barbell_total',   movementPattern: 'hinge' },
    'px-glute-bridge':  { equipment: 'bodyweight', loadMode: 'bodyweight_plus', movementPattern: 'hip_isolation' },
    'px-cable-kickback':{ equipment: 'cable',      loadMode: 'stack',           movementPattern: 'hip_isolation' },
    'px-hip-abduction': { equipment: 'machine',    loadMode: 'stack',           movementPattern: 'hip_isolation' },
    'px-lat-pulldown':  { equipment: 'cable',      loadMode: 'stack',           movementPattern: 'vertical_pull' },
    'px-cable-row':     { equipment: 'cable',      loadMode: 'stack',           movementPattern: 'horizontal_pull' },
    'px-leg-press':     { equipment: 'machine',    loadMode: 'stack',           movementPattern: 'squat' },
    'px-leg-curl':      { equipment: 'machine',    loadMode: 'stack',           movementPattern: 'knee_isolation' },
    'px-leg-ext':       { equipment: 'machine',    loadMode: 'stack',           movementPattern: 'knee_isolation' },
    'px-cable-fly':     { equipment: 'cable',      loadMode: 'stack',           movementPattern: 'horizontal_push' },
    'px-cable-pushdown':{ equipment: 'cable',      loadMode: 'stack',           movementPattern: 'elbow_extension' },
    'px-cable-facepull':{ equipment: 'cable',      loadMode: 'stack',           movementPattern: 'shoulder_isolation' },
    'px-plank':         { equipment: 'bodyweight', loadMode: 'bodyweight_plus', movementPattern: 'core_anti_extension' },
    'px-pike-pushup':   { equipment: 'bodyweight', loadMode: 'bodyweight_plus', movementPattern: 'vertical_push' },
    'px-bw-squat':      { equipment: 'bodyweight', loadMode: 'bodyweight_plus', movementPattern: 'squat' },
    'px-band-row':      { equipment: 'band',       loadMode: 'bodyweight_plus', movementPattern: 'horizontal_pull' },
    'px-band-press':    { equipment: 'band',       loadMode: 'bodyweight_plus', movementPattern: 'horizontal_push' },
    'px-band-squat':    { equipment: 'band',       loadMode: 'bodyweight_plus', movementPattern: 'squat' },
    'px-office-mobility':{ equipment: 'mobility',  loadMode: 'bodyweight_plus', movementPattern: 'mobility' },
    'px-zone2-cardio':  { equipment: 'cardio',     loadMode: 'bodyweight_plus', movementPattern: 'cardio' },
  };

  function getCatalogPro() {
    if (root && root.CatalogPro) return root.CatalogPro;
    if (typeof globalThis !== 'undefined' && globalThis.CatalogPro) return globalThis.CatalogPro;
    if (typeof require === 'function') {
      try { return require('./catalog-pro.js'); } catch (_) { /* ignore */ }
    }
    return null;
  }

  function enrichSupplemental(exObj) {
    if (!exObj || typeof exObj !== 'object') return exObj;
    const meta = SUPPLEMENTAL_META[exObj.id];
    if (meta) {
      if (!exObj.equipment) exObj.equipment = meta.equipment;
      if (!exObj.loadMode) exObj.loadMode = meta.loadMode;
      if (!exObj.movementPattern) exObj.movementPattern = meta.movementPattern;
    }
    const cp = getCatalogPro();
    if (cp && typeof cp.enrichExercise === 'function') {
      return cp.enrichExercise(exObj);
    }
    return exObj;
  }

  const SUPPLEMENTAL_BY_ID = {};
  for (const ex of SUPPLEMENTAL_EXERCISES) {
    ex.catalogIds = CATALOG_ID_BRIDGES[ex.id] || ex.catalogIds || [];
    enrichSupplemental(ex);
    SUPPLEMENTAL_BY_ID[ex.id] = ex;
  }

  // Safe exercise resolver: guarantees a valid exerciseId from `exercises` (when non-empty)
  // via exact ID -> catalog bridge IDs -> matchFn -> supplemental strictMatch / fallbackIds / muscle match -> first non-info exercise.
  function resolveExerciseId(preferredId, matchFn, exercises) {
    const list = Array.isArray(exercises)
      ? exercises
      : (root.SEED && Array.isArray(root.SEED.exercises) ? root.SEED.exercises : []);
    const valid = list.filter(e => e && e.id && e.type !== 'info');
    if (!valid.length) return (list[0] && list[0].id) || preferredId || 'strength-a-0';

    if (preferredId) {
      const exact = valid.find(e => e.id === preferredId);
      if (exact) return exact.id;
      const supBridge = SUPPLEMENTAL_BY_ID[preferredId];
      if (supBridge && supBridge.catalogIds) {
        for (const cid of supBridge.catalogIds) {
          const hit = valid.find(e => e.id === cid);
          if (hit) return hit.id;
        }
      }
    }

    if (typeof matchFn === 'function') {
      const matched = valid.find(e => {
        try { return !!matchFn(e); } catch (_) { return false; }
      });
      if (matched) return matched.id;
    } else if (matchFn instanceof RegExp) {
      const matched = valid.find(e => matchFn.test((e.name || '') + ' ' + (e.nameEn || '')));
      if (matched) return matched.id;
    }

    const sup = preferredId && SUPPLEMENTAL_BY_ID[preferredId];
    if (sup) {
      if (sup.strictMatch) {
        const sm = valid.find(e => sup.strictMatch.test((e.name || '') + ' ' + (e.nameEn || '')));
        if (sm) return sm.id;
      }
      for (const fid of sup.fallbackIds || []) {
        const fb = valid.find(e => e.id === fid);
        if (fb) return fb.id;
      }
      const primary = (sup.muscles || [])[0];
      if (primary) {
        const byMuscle = valid.find(e => (e.muscles || [])[0] === primary);
        if (byMuscle) return byMuscle.id;
      }
    }

    return valid[0].id;
  }

  // Helper to declare a template item with preferredId, smart matcher, sets/reps/rest, and optional supersetGroup.
  function item(preferredId, sets, repLow, repHigh, rest, extra) {
    const sup = SUPPLEMENTAL_BY_ID[preferredId];
    const matchFn = (extra && extra.matchFn) || (sup && sup.strictMatch
      ? (e => sup.strictMatch.test((e.name || '') + ' ' + (e.nameEn || '')))
      : null);
    return Object.assign(
      { preferredId, exerciseId: preferredId, matchFn, sets, repLow, repHigh, rest },
      extra || {}
    );
  }

  // ============================================================================
  // 1. 10 EVIDENCE-BASED PROGRAMS (ProgramsPro.TRACKS)
  // ============================================================================
  const TRACKS = [
    // 1. home-db-cuong
    {
      id: 'home-db-cuong',
      name: 'Home Gym Tạ Đơn + Ghế Dốc + Xà Công Viên (Cường Program v2 — 3–4 buổi)',
      nameVi: 'Home Gym Tạ Đơn + Ghế Dốc + Xà Công Viên (Cường Program v2 — 3–4 buổi)',
      nameEn: 'Home Gym Dumbbells + Incline Bench + Park Bars (Cuong Program v2 — 3–4d)',
      subtitleVi: '3 buổi Full-Body tại nhà (T2/T4/T6) + 1 buổi xà công viên tuỳ chọn (T7)',
      subtitleEn: '3 Home Full-Body days (Mon/Wed/Fri) + 1 optional Park Bars session (Sat)',
      summaryVi: 'Tối ưu cho bộ tạ đơn tháo lắp, ghế chỉnh dốc, dây kháng lực và xà công viên. Ưu tiên ngực trên, vai ngang, lưng xô dày mà vẫn bảo vệ thắt lưng và giấc ngủ.',
      summaryEn: 'Engineered for adjustable dumbbells, incline bench, bands, and park bars. Prioritizes upper chest, medial delts, and lats while respecting sleep and lower-back recovery.',
      scienceVi: 'Tần suất mỗi nhóm cơ 2–3 lần/tuần (10–15 hiệp nặng/cơ/tuần), kết hợp superset nhóm cơ nhỏ cuối buổi và tự điều chỉnh khối lượng theo giấc ngủ.',
      scienceEn: '2–3x weekly muscle frequency (10–15 hard sets/muscle/week), isolation supersets at session end, and sleep-gated autoregulation.',
      category: 'home',
      sex: 'any',
      goals: ['muscle', 'strength', 'health'],
      experience: ['intermediate', 'beginner', 'advanced'],
      equipment: ['dumbbell', 'bench', 'band', 'park'],
      daysPerWeek: 4,
      daysRange: [3, 4],
      minutes: 50,
      scheduleDays: [1, 3, 5, 6],
      templates: [
        {
          id: 'strength-a',
          short: 'A',
          nameVi: 'Strength A',
          nameEn: 'Strength A (Upper Chest • Lats • Quads)',
          noteVi: 'Ngực trên • xô • chân • Thứ Hai',
          noteEn: 'Upper chest • lats • legs • Monday',
          days: [1],
          items: [
            item('strength-b-1', 3, 6, 10, 150, { matchFn: e => /incline.*press|ngực\s*trên/i.test(e.name) }),
            item('strength-a-1', 3, 8, 12, 90, { matchFn: e => /one[-\s]*arm.*row|db\s*row/i.test(e.name) }),
            item('outdoor-0', 3, 10, 15, 60, { matchFn: e => /band.*pulldown/i.test(e.name) }),
            item('strength-a-2', 3, 8, 12, 90, { matchFn: e => /goblet\s*squat/i.test(e.name) }),
            item('strength-a-3', 3, 12, 20, 45, { supersetGroup: 'A', matchFn: e => /lateral\s*raise/i.test(e.name) }),
            item('x-ohtri', 2, 10, 15, 60, { supersetGroup: 'A', matchFn: e => /overhead.*triceps/i.test(e.name) }),
          ],
        },
        {
          id: 'strength-b',
          short: 'B',
          nameVi: 'Strength B',
          nameEn: 'Strength B (Flat Press • Mid-Back • Hinge)',
          noteVi: 'Ngực ngang • lưng giữa • hip hinge • vai • Thứ Tư',
          noteEn: 'Flat chest • mid-back • hip hinge • delts • Wednesday',
          days: [3],
          items: [
            item('strength-a-0', 3, 6, 10, 150, { matchFn: e => /bench\s*press|floor.*press/i.test(e.name) }),
            item('x-csrow', 3, 8, 12, 90, { matchFn: e => /chest[-\s]*supported.*row/i.test(e.name) }),
            item('strength-b-0', 3, 8, 12, 120, { matchFn: e => /romanian\s*deadlift/i.test(e.name) }),
            item('strength-c-2', 3, 8, 12, 90, { matchFn: e => /db\s*shoulder\s*press/i.test(e.name) }),
            item('strength-b-3', 3, 12, 20, 45, { supersetGroup: 'A', matchFn: e => /rear\s*delt\s*fly/i.test(e.name) }),
            item('strength-b-4', 2, 10, 15, 60, { supersetGroup: 'A', matchFn: e => /biceps\s*curl/i.test(e.name) }),
          ],
        },
        {
          id: 'strength-c',
          short: 'C',
          nameVi: 'Strength C',
          nameEn: 'Strength C (Push/Pull Volume • Split Squat • Arms)',
          noteVi: 'Đẩy + kéo nhẹ • chân 1 bên • tay • Thứ Sáu',
          noteEn: 'Push + pull volume • unilateral leg • arms • Friday',
          days: [5],
          items: [
            item('strength-c-0', 3, 10, 20, 60, { matchFn: e => /^push[-\s]*up$/i.test(e.name) }),
            item('outdoor-2', 3, 12, 15, 45, { matchFn: e => /straight[-\s]*arm\s*pulldown/i.test(e.name) }),
            item('strength-a-1', 3, 10, 15, 75, { matchFn: e => /one[-\s]*arm.*row/i.test(e.name) }),
            item('strength-c-1', 3, 8, 12, 75, { matchFn: e => /bulgarian|split\s*squat/i.test(e.name) }),
            item('strength-a-3', 3, 12, 20, 45, { matchFn: e => /lateral\s*raise/i.test(e.name) }),
            item('x-hammer', 2, 10, 15, 45, { supersetGroup: 'A', matchFn: e => /hammer\s*curl/i.test(e.name) }),
            item('x-pushdown', 2, 12, 20, 45, { supersetGroup: 'A', matchFn: e => /band.*pushdown/i.test(e.name) }),
          ],
        },
        {
          id: 'outdoor',
          short: 'O',
          nameVi: 'Outdoor / PowerBand',
          nameEn: 'Outdoor / Park Bars & Band',
          noteVi: 'Xà công viên: kéo xà, dips • Thứ Bảy (tuỳ chọn)',
          noteEn: 'Park bars: pull-ups & dips • Saturday (optional)',
          days: [6],
          items: [
            item('x-pullup', 4, 5, 10, 120, { matchFn: e => /pull[-\s]*up|chin[-\s]*up/i.test(e.name) }),
            item('x-dip', 3, 6, 12, 90, { matchFn: e => /\bdips?\b/i.test(e.name) }),
            item('outdoor-4', 3, 8, 15, 60, { matchFn: e => /australian\s*pull/i.test(e.name) }),
            item('outdoor-1', 2, 12, 20, 45, { supersetGroup: 'A', matchFn: e => /band\s*face\s*pull/i.test(e.name) }),
            item('outdoor-5', 2, 8, 12, 45, { supersetGroup: 'A', matchFn: e => /hanging\s*knee\s*raise/i.test(e.name) }),
          ],
        },
        {
          id: 'cardio',
          short: 'R',
          nameVi: 'Cardio / Recovery',
          nameEn: 'Cardio / Active Recovery',
          noteVi: 'Run-walk • jump rope • sleep rules • Thứ Ba và/hoặc Chủ nhật',
          noteEn: 'Run-walk • jump rope • mobility • Tue / Sun recovery',
          days: [2, 0],
          items: [
            item('cardio-0', 1, null, null, 90, { matchFn: e => /run.*walk/i.test(e.name) }),
            item('cardio-1', 1, null, null, 90, { matchFn: e => /jump\s*rope/i.test(e.name) }),
            item('cardio-2', 1, null, null, 90, { matchFn: e => /^mobility/i.test(e.name) }),
          ],
        },
      ],
    },

    // 2. gym-ppl-6
    {
      id: 'gym-ppl-6',
      name: 'Push / Pull / Legs Tăng Cơ Phòng Gym (6 buổi)',
      nameVi: 'Push / Pull / Legs Tăng Cơ Phòng Gym (6 buổi)',
      nameEn: 'Push / Pull / Legs Commercial Gym Hypertrophy (6d)',
      subtitleVi: 'Lịch PPL kinh điển T2–T7 • Tối đa hoá volume tăng cơ 2 lần/nhóm cơ/tuần',
      subtitleEn: 'Classic 6-day Mon–Sat PPL • High hypertrophy volume hitting each muscle 2x/week',
      summaryVi: 'Dành cho người đã có nền tảng muốn dồn toàn lực tăng cơ ở phòng gym đầy đủ máy cáp, tạ đòn và tạ đơn.',
      summaryEn: 'Built for intermediate-to-advanced lifters with full commercial gym access seeking maximal hypertrophy across all muscle groups.',
      scienceVi: '14–18 hiệp nặng/nhóm cơ/tuần (Schoenfeld meta-analysis), tách biệt hoàn toàn chuỗi đẩy–kéo–chân giúp hồi phục cục bộ 72 giờ giữa hai buổi trùng cơ.',
      scienceEn: '14–18 hard sets/muscle/week with 72h local recovery between Push, Pull, and Leg sessions plus lengthened-bias cable/machine accessories.',
      category: 'gym',
      sex: 'any',
      goals: ['muscle', 'strength'],
      experience: ['intermediate', 'advanced'],
      equipment: ['full_gym', 'barbell'],
      daysPerWeek: 6,
      daysRange: [5, 6],
      minutes: 55,
      scheduleDays: [1, 2, 3, 4, 5, 6],
      templates: [
        {
          id: 'ppl-push-a',
          short: 'P1',
          nameVi: 'Push A — Ngực Ngang • Vai • Tay Sau',
          nameEn: 'Push A — Flat Bench • Delts • Triceps',
          noteVi: 'Đẩy ngang chủ lực • Thứ Hai',
          noteEn: 'Heavy horizontal push • Monday',
          days: [1],
          items: [
            item('px-bb-bench', 3, 6, 8, 150),
            item('strength-b-1', 3, 8, 12, 120),
            item('px-cable-fly', 3, 12, 15, 75),
            item('strength-a-3', 4, 12, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-pushdown', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('x-ohtri', 2, 10, 15, 60),
          ],
        },
        {
          id: 'ppl-pull-a',
          short: 'L1',
          nameVi: 'Pull A — Xô Rộng • Lưng Cáp • Tay Trước',
          nameEn: 'Pull A — Vertical Lats • Cable Row • Biceps',
          noteVi: 'Kéo dọc mở xô • Thứ Ba',
          noteEn: 'Vertical pull & back width • Tuesday',
          days: [2],
          items: [
            item('x-pullup', 3, 6, 10, 120),
            item('px-cable-row', 3, 8, 12, 90),
            item('px-lat-pulldown', 3, 10, 12, 90),
            item('px-cable-facepull', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('x-hammer', 2, 10, 15, 60),
          ],
        },
        {
          id: 'ppl-legs-a',
          short: 'G1',
          nameVi: 'Legs A — Squat • Đùi Trước • Bắp Chân',
          nameEn: 'Legs A — Squat • Quad Focus • Calves',
          noteVi: 'Chân trọng tâm đùi trước • Thứ Tư',
          noteEn: 'Quad-dominant lower body • Wednesday',
          days: [3],
          items: [
            item('px-bb-squat', 3, 6, 8, 180),
            item('px-bb-rdl', 3, 8, 10, 120),
            item('px-leg-press', 3, 10, 12, 120),
            item('px-leg-curl', 3, 10, 15, 75),
            item('strength-c-3', 4, 12, 20, 45, { supersetGroup: 'A' }),
            item('outdoor-5', 3, 10, 15, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'ppl-push-b',
          short: 'P2',
          nameVi: 'Push B — Vai Đẩy • Ngực Trên • Dips',
          nameEn: 'Push B — Overhead Press • Upper Chest • Dips',
          noteVi: 'Đẩy dọc & ngực trên • Thứ Năm',
          noteEn: 'Overhead & upper-pec focus • Thursday',
          days: [4],
          items: [
            item('px-bb-ohp', 3, 6, 10, 150),
            item('strength-b-1', 3, 8, 12, 120),
            item('x-dip', 3, 8, 12, 90),
            item('strength-a-3', 4, 12, 20, 45, { supersetGroup: 'A' }),
            item('x-ohtri', 3, 10, 15, 60, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'ppl-pull-b',
          short: 'L2',
          nameVi: 'Pull B — Lưng Dày • Xô • Vai Sau',
          nameEn: 'Pull B — Barbell Row • Lats • Rear Delts',
          noteVi: 'Lưng giữa dày & tay trước • Thứ Sáu',
          noteEn: 'Back thickness & biceps • Friday',
          days: [5],
          items: [
            item('px-bb-row', 3, 6, 10, 120),
            item('px-lat-pulldown', 3, 8, 12, 90),
            item('x-csrow', 3, 10, 12, 90),
            item('strength-b-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 3, 10, 15, 60, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'ppl-legs-b',
          short: 'G2',
          nameVi: 'Legs B — Mông • Đùi Sau • Chân 1 Bên',
          nameEn: 'Legs B — Posterior Chain • Split Squat • Core',
          noteVi: 'Chuỗi cơ sau & mông đùi • Thứ Bảy',
          noteEn: 'Glutes, hamstrings & unilateral • Saturday',
          days: [6],
          items: [
            item('px-hip-thrust', 3, 8, 12, 120),
            item('strength-c-1', 3, 8, 12, 90),
            item('px-leg-ext', 3, 12, 15, 75, { supersetGroup: 'A' }),
            item('px-leg-curl', 3, 10, 15, 75, { supersetGroup: 'A' }),
            item('strength-c-3', 3, 12, 20, 45, { supersetGroup: 'B' }),
            item('px-plank', 3, 40, 60, 45, { supersetGroup: 'B' }),
          ],
        },
      ],
    },

    // 3. gym-ul-4
    {
      id: 'gym-ul-4',
      name: 'Upper / Lower Cân Bằng Nam & Nữ (4 buổi × 50 phút)',
      nameVi: 'Upper / Lower Cân Bằng Nam & Nữ (4 buổi × 50 phút)',
      nameEn: 'Balanced Upper / Lower Split for Men & Women (4d × 50m)',
      subtitleVi: 'T2/T3 & T5/T6 • Lịch vàng cân bằng nhất giữa hiệu quả tăng cơ và thời gian nghỉ',
      subtitleEn: 'Mon/Tue & Thu/Fri • The gold-standard 4-day balance of hypertrophy and recovery',
      summaryVi: 'Chia đôi thân trên / thân dưới 4 buổi/tuần, gọn trong 50 phút nhờ ghép superset nhóm cơ phụ. Hợp cả nam lẫn nữ đi làm hoặc đi học.',
      summaryEn: '4-day Upper/Lower hitting every muscle twice weekly inside 50 minutes using smart accessory supersets. Ideal for men and women alike.',
      scienceVi: '10–14 hiệp nặng/cơ/tuần với 3 ngày nghỉ trọn vẹn mỗi tuần để hệ thần kinh trung ương và gân khớp phục hồi bền vững.',
      scienceEn: '10–14 hard sets/muscle/week with 3 full rest days weekly for optimal CNS and connective-tissue recovery.',
      category: 'gym',
      sex: 'any',
      goals: ['muscle', 'strength', 'health', 'fat_loss'],
      experience: ['beginner', 'intermediate', 'advanced'],
      equipment: ['full_gym', 'dumbbell'],
      daysPerWeek: 4,
      daysRange: [4, 4],
      minutes: 50,
      scheduleDays: [1, 2, 4, 5],
      templates: [
        {
          id: 'ul-upper-a',
          short: 'U1',
          nameVi: 'Upper A — Ngực Trên • Xô • Vai Ngang',
          nameEn: 'Upper A — Incline Press • Lats • Side Delts',
          noteVi: 'Thân trên A • Thứ Hai',
          noteEn: 'Upper Body A • Monday',
          days: [1],
          items: [
            item('strength-b-1', 3, 8, 10, 120),
            item('px-lat-pulldown', 3, 8, 12, 90),
            item('x-csrow', 3, 8, 12, 90),
            item('strength-a-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-pushdown', 3, 10, 15, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 2, 10, 15, 60),
          ],
        },
        {
          id: 'ul-lower-a',
          short: 'L1',
          nameVi: 'Lower A — Squat • Đùi Sau • Bắp Chân',
          nameEn: 'Lower A — Squat • RDL • Hamstrings & Calves',
          noteVi: 'Thân dưới A • Thứ Ba',
          noteEn: 'Lower Body A • Tuesday',
          days: [2],
          items: [
            item('px-bb-squat', 3, 6, 10, 150),
            item('strength-b-0', 3, 8, 12, 120),
            item('strength-b-2', 3, 8, 12, 75),
            item('px-leg-curl', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('strength-c-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'ul-upper-b',
          short: 'U2',
          nameVi: 'Upper B — Ngực Ngang • Lưng Cáp • Vai & Tay',
          nameEn: 'Upper B — Bench • Cable Row • Shoulders & Arms',
          noteVi: 'Thân trên B • Thứ Năm',
          noteEn: 'Upper Body B • Thursday',
          days: [4],
          items: [
            item('strength-a-0', 3, 6, 10, 120),
            item('px-cable-row', 3, 8, 12, 90),
            item('strength-c-2', 3, 8, 12, 90),
            item('px-cable-facepull', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('x-hammer', 3, 10, 15, 45, { supersetGroup: 'B' }),
            item('x-ohtri', 3, 10, 15, 60, { supersetGroup: 'B' }),
          ],
        },
        {
          id: 'ul-lower-b',
          short: 'L2',
          nameVi: 'Lower B — Hip Thrust • Leg Press • Split Squat',
          nameEn: 'Lower B — Hip Thrust • Leg Press • Split Squat',
          noteVi: 'Thân dưới B • Thứ Sáu',
          noteEn: 'Lower Body B • Friday',
          days: [5],
          items: [
            item('px-hip-thrust', 3, 8, 12, 120),
            item('px-leg-press', 3, 10, 12, 120),
            item('strength-c-1', 3, 8, 12, 90),
            item('px-leg-ext', 2, 12, 15, 60, { supersetGroup: 'A' }),
            item('strength-a-4', 3, 10, 12, 45, { supersetGroup: 'A' }),
          ],
        },
      ],
    },

    // 4. glute-sculpt-4
    {
      id: 'glute-sculpt-4',
      name: 'Nữ Độ Mông Đùi & Thon Lưng Vai (Glute & Sculpt 4 buổi)',
      nameVi: 'Nữ Độ Mông Đùi & Thon Lưng Vai (Glute & Sculpt 4 buổi)',
      nameEn: 'Women\'s Glute & Hourglass Sculpt (4d)',
      subtitleVi: '3 buổi chuyên sâu 3 dải cơ mông + lưng xô & vai tròn tạo tỉ lệ đồng hồ cát',
      subtitleEn: 'High-frequency glute triad specialization + lats & delts for an hourglass silhouette',
      summaryVi: 'Thiết kế chuyên biệt giúp nâng cao và làm đầy mông (Hip Thrust, RDL, Split Squat, Abduction, Kickback), săn gọn đùi sau và mở vai–lưng thon eo mà không làm thô cầu vai.',
      summaryEn: 'Targets all three glute subdivisions (thrust, lengthened hinge/squat, abduction) alongside posture-enhancing back and shoulder work without overbuilding upper traps.',
      scienceVi: '16–18 hiệp mông/tuần chia làm 3 góc lực (co ngắn đỉnh + giãn dài có tải + dang hông mặt phẳng trán) giúp phục hồi nhanh và kích thích tối đa sợi cơ mông lớn & mông nhỡ.',
      scienceEn: '16–18 weekly glute sets across shortened, lengthened, and frontal-plane abduction vectors for complete gluteus maximus and medius development.',
      category: 'women',
      sex: 'female',
      goals: ['glutes', 'muscle', 'fat_loss'],
      experience: ['beginner', 'intermediate', 'advanced'],
      equipment: ['full_gym', 'dumbbell'],
      daysPerWeek: 4,
      daysRange: [3, 4],
      minutes: 50,
      scheduleDays: [1, 2, 4, 6],
      templates: [
        {
          id: 'gs-glute-a',
          short: 'G1',
          nameVi: 'Glute A — Hip Thrust • Split Squat • RDL',
          nameEn: 'Glute A — Heavy Thrust • Split Squat • RDL',
          noteVi: 'Độ mông toàn diện • Thứ Hai',
          noteEn: 'Primary glute builder • Monday',
          days: [1],
          items: [
            item('px-hip-thrust', 4, 8, 12, 120),
            item('strength-c-1', 3, 8, 12, 90),
            item('strength-b-0', 3, 8, 12, 90),
            item('px-hip-abduction', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('strength-a-4', 3, 10, 12, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'gs-upper-a',
          short: 'S1',
          nameVi: 'Sculpt Upper — Thon Lưng Xô • Vai Tròn • Tay Gọn',
          nameEn: 'Sculpt Upper — Tapered Lats • Round Delts • Toned Arms',
          noteVi: 'Thon lưng & mở vai • Thứ Ba',
          noteEn: 'Hourglass back & delts • Tuesday',
          days: [2],
          items: [
            item('px-lat-pulldown', 3, 10, 12, 75),
            item('strength-b-1', 3, 10, 12, 75),
            item('px-cable-row', 3, 10, 12, 75),
            item('strength-a-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-facepull', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-pushdown', 2, 12, 15, 45),
          ],
        },
        {
          id: 'gs-glute-b',
          short: 'G2',
          nameVi: 'Glute B — Đùi Sau • Leg Press Đặt Cao • Kickback',
          nameEn: 'Glute B — Barbell RDL • High-Foot Leg Press • Kickback',
          noteVi: 'Đùi sau & mông trên • Thứ Năm',
          noteEn: 'Hamstrings & upper glutes • Thursday',
          days: [4],
          items: [
            item('px-bb-rdl', 3, 8, 10, 120),
            item('px-leg-press', 3, 10, 12, 90),
            item('strength-b-2', 3, 10, 12, 75),
            item('px-leg-curl', 3, 12, 15, 60, { supersetGroup: 'A' }),
            item('px-cable-kickback', 3, 12, 15, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'gs-sculpt-b',
          short: 'S2',
          nameVi: 'Glute Pump & Core + Thân Trên Nhẹ',
          nameEn: 'Glute Pump & Core + Light Upper Touch-up',
          noteVi: 'Bơm mông trên & siết bụng • Thứ Bảy',
          noteEn: 'Glute medius pump & core • Saturday',
          days: [6],
          items: [
            item('px-glute-bridge', 3, 15, 20, 60),
            item('px-hip-abduction', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-kickback', 3, 12, 15, 45, { supersetGroup: 'A' }),
            item('strength-a-1', 3, 10, 12, 60, { supersetGroup: 'B' }),
            item('strength-c-2', 3, 10, 12, 60, { supersetGroup: 'B' }),
            item('px-plank', 3, 35, 60, 45),
          ],
        },
      ],
    },

    // 5. beginner-fb-3
    {
      id: 'beginner-fb-3',
      name: 'Người Mới Bắt Đầu Toàn Thân (3 buổi × 40 phút)',
      nameVi: 'Người Mới Bắt Đầu Toàn Thân (3 buổi × 40 phút)',
      nameEn: 'Beginner Full-Body Foundation (3d × 40m)',
      subtitleVi: 'T2/T4/T6 • 5 bài chuẩn kỹ thuật mỗi buổi, không đau nhức quá tải',
      subtitleEn: 'Mon/Wed/Fri • 5 foundational movements per session without overwhelming soreness',
      summaryVi: 'Lộ trình nhập môn cho người mới tập hoặc quay lại sau thời gian nghỉ dài. Dễ theo kịp cả ở phòng gym cơ bản lẫn tạ đơn tại nhà.',
      summaryEn: 'Ideal starter program for newcomers or lifters returning from a layoff. Works cleanly in any basic gym or dumbbell setup.',
      scienceVi: 'Lặp lại 6 chuyển động nền tảng (Squat, Hinge, Đẩy ngang, Đẩy dọc, Kéo ngang, Kéo dọc) 3 lần/tuần ở RIR 2–3 giúp hệ thần kinh học form cực nhanh.',
      scienceEn: 'High-frequency practice across the 6 primal movement patterns at RIR 2–3 accelerates neuromuscular coordination with minimal DOMS.',
      category: 'beginner',
      sex: 'any',
      goals: ['muscle', 'health', 'fat_loss', 'strength'],
      experience: ['beginner'],
      equipment: ['full_gym', 'dumbbell', 'bench'],
      daysPerWeek: 3,
      daysRange: [3, 3],
      minutes: 40,
      scheduleDays: [1, 3, 5],
      templates: [
        {
          id: 'beg-fb-a',
          short: 'A',
          nameVi: 'Toàn Thân A — Squat • Đẩy Ngực • Kéo Lưng',
          nameEn: 'Full Body A — Squat • Press • Row',
          noteVi: 'Nền tảng A • Thứ Hai',
          noteEn: 'Foundation A • Monday',
          days: [1],
          items: [
            item('strength-a-2', 3, 8, 12, 90),
            item('strength-a-0', 3, 8, 12, 90),
            item('strength-a-1', 3, 8, 12, 75),
            item('strength-a-3', 2, 12, 15, 45, { supersetGroup: 'A' }),
            item('strength-a-4', 2, 8, 10, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'beg-fb-b',
          short: 'B',
          nameVi: 'Toàn Thân B — RDL • Đẩy Vai • Kéo Xô',
          nameEn: 'Full Body B — Hinge • Overhead Press • Pulldown',
          noteVi: 'Nền tảng B • Thứ Tư',
          noteEn: 'Foundation B • Wednesday',
          days: [3],
          items: [
            item('strength-b-0', 3, 8, 12, 90),
            item('strength-c-2', 3, 8, 12, 90),
            item('px-lat-pulldown', 3, 10, 12, 75),
            item('strength-b-2', 2, 8, 10, 60),
            item('px-plank', 2, 30, 45, 45),
          ],
        },
        {
          id: 'beg-fb-c',
          short: 'C',
          nameVi: 'Toàn Thân C — Mông • Ngực Trên • Lưng & Tay',
          nameEn: 'Full Body C — Glute Bridge • Incline Press • Back & Arms',
          noteVi: 'Nền tảng C • Thứ Sáu',
          noteEn: 'Foundation C • Friday',
          days: [5],
          items: [
            item('px-glute-bridge', 3, 10, 15, 75),
            item('strength-b-1', 3, 8, 12, 90),
            item('x-csrow', 3, 8, 12, 75),
            item('strength-b-3', 2, 12, 15, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 2, 10, 15, 45, { supersetGroup: 'A' }),
          ],
        },
      ],
    },

    // 6. busy-office-30
    {
      id: 'busy-office-30',
      name: 'Dân Văn Phòng Express (3 buổi × 30 phút Superset + Giãn cơ cổ vai lưng)',
      nameVi: 'Dân Văn Phòng Express (3 buổi × 30 phút Superset + Giãn cơ cổ vai lưng)',
      nameEn: 'Busy Office Express (3d × 30m Supersets + Neck/Shoulder/Back Mobility)',
      subtitleVi: 'T3/T5/T7 • Ghép cặp Superset đối kháng tiết kiệm 40% thời gian + chống gù mỏi cổ vai',
      subtitleEn: 'Tue/Thu/Sat • Antagonist supersets cut workout time by 40% + desk-posture relief',
      summaryVi: 'Dành cho dân văn phòng bận rộn ngồi máy tính 8+ tiếng/ngày: 25 phút tập tạ superset gọn gàng + 5 phút mở ngực, đốt sống ngực, gập hông và giãn cổ vai gáy.',
      summaryEn: 'Tailored for desk professionals sitting 8+ hours/day: 25 minutes of antagonist strength supersets + 5 minutes of thoracic, hip-flexor, and neck/shoulder decompression.',
      scienceVi: 'Agonist–antagonist paired sets (Robbins & Schoenfeld) giữ nguyên chất lượng hiệp tập trong nửa thời gian, đồng thời tỷ lệ bài Kéo : Đẩy = 1.5 : 1 giúp cân bằng lại khớp vai đổ trước.',
      scienceEn: 'Paired non-competing supersets preserve mechanical tension in half the clock time while a 1.5:1 Pull-to-Push ratio reverses rounded desk posture.',
      category: 'office',
      sex: 'any',
      goals: ['health', 'posture', 'fat_loss', 'muscle'],
      experience: ['beginner', 'intermediate'],
      equipment: ['dumbbell', 'full_gym', 'band'],
      daysPerWeek: 3,
      daysRange: [3, 3],
      minutes: 30,
      scheduleDays: [2, 4, 6],
      templates: [
        {
          id: 'off-exp-a',
          short: 'E1',
          nameVi: 'Express A — Superset Ngực–Lưng & Cổ Vai Gáy',
          nameEn: 'Express A — Chest/Back Superset + Desk Mobility',
          noteVi: '30 phút gọn • Mở ngực & lưng • Thứ Ba',
          noteEn: '30m express • Chest/Back & posture • Tuesday',
          days: [2],
          items: [
            item('strength-b-1', 3, 8, 12, 45, { supersetGroup: 'A' }),
            item('x-csrow', 3, 8, 12, 60, { supersetGroup: 'A' }),
            item('strength-a-2', 3, 10, 12, 45, { supersetGroup: 'B' }),
            item('outdoor-1', 3, 15, 20, 60, { supersetGroup: 'B' }),
            item('px-office-mobility', 1, null, null, 30),
          ],
        },
        {
          id: 'off-exp-b',
          short: 'E2',
          nameVi: 'Express B — Superset Chân–Vai & Chống Gù',
          nameEn: 'Express B — Hinge/Press Superset + Upper Back',
          noteVi: '30 phút gọn • Chuỗi sau & vai sau • Thứ Năm',
          noteEn: '30m express • Posterior chain & rear delts • Thursday',
          days: [4],
          items: [
            item('strength-b-0', 3, 8, 12, 45, { supersetGroup: 'A' }),
            item('strength-c-2', 3, 8, 12, 60, { supersetGroup: 'A' }),
            item('outdoor-0', 3, 10, 15, 45, { supersetGroup: 'B' }),
            item('strength-b-3', 3, 15, 20, 45, { supersetGroup: 'B' }),
            item('px-office-mobility', 1, null, null, 30),
          ],
        },
        {
          id: 'off-exp-c',
          short: 'E3',
          nameVi: 'Express C — Superset Toàn Thân & Mở Hông Core',
          nameEn: 'Express C — Full-Body Superset + Hip & Core',
          noteVi: '30 phút gọn • Mở hông ngồi lâu • Thứ Bảy',
          noteEn: '30m express • Hip opener & core • Saturday',
          days: [6],
          items: [
            item('strength-c-0', 3, 10, 20, 45, { supersetGroup: 'A' }),
            item('strength-a-1', 3, 10, 12, 60, { supersetGroup: 'A' }),
            item('strength-b-2', 3, 8, 10, 45, { supersetGroup: 'B' }),
            item('outdoor-3', 2, 10, 12, 45, { supersetGroup: 'B' }),
            item('px-office-mobility', 1, null, null, 30),
          ],
        },
      ],
    },

    // 7. barbell-strength-4
    {
      id: 'barbell-strength-4',
      name: 'Powerbuilding Sức Mạnh Tạ Đòn SBD (4 buổi)',
      nameVi: 'Powerbuilding Sức Mạnh Tạ Đòn SBD (4 buổi)',
      nameEn: 'SBD Powerbuilding Barbell Strength & Hypertrophy (4d)',
      subtitleVi: 'Squat • Bench • Deadlift • OHP nặng đầu buổi + bài bổ trợ tăng cơ dày',
      subtitleEn: 'Heavy Squat, Bench, Deadlift & OHP openers + hypertrophy accessories',
      summaryVi: 'Kết hợp tinh hoa Powerlifting (tăng kỷ lục tạ đòn 3–6 reps) và Bodybuilding (bài phụ 8–15 reps xây khối lượng cơ bảo vệ khớp).',
      summaryEn: 'Blends heavy barbell strength progression (3–6 reps at RIR 1–2) with targeted 8–15 rep hypertrophy work to pack on dense muscle.',
      scienceVi: 'Mỗi buổi neo vào 1 bài tạ đòn chính ở 80–87% 1RM (RIR 1–2, nghỉ 3 phút) để tối ưu tuyển dụng đơn vị vận động ngưỡng cao, sau đó bồi volume bằng máy/tạ đơn.',
      scienceEn: 'High-load neural openers (80–87% 1RM, RIR 1–2) maximize motor-unit recruitment before lower-fatigue hypertrophy accessories build cross-sectional area.',
      category: 'gym',
      sex: 'any',
      goals: ['strength', 'muscle'],
      experience: ['intermediate', 'advanced'],
      equipment: ['barbell', 'full_gym'],
      daysPerWeek: 4,
      daysRange: [4, 4],
      minutes: 60,
      scheduleDays: [1, 2, 4, 6],
      templates: [
        {
          id: 'sbd-squat',
          short: 'SQ',
          nameVi: 'SBD 1 — Squat Nặng & Đùi',
          nameEn: 'SBD 1 — Heavy Squat & Legs',
          noteVi: 'Squat chủ lực • Thứ Hai',
          noteEn: 'Primary Squat day • Monday',
          days: [1],
          items: [
            item('px-bb-squat', 4, 4, 6, 180),
            item('px-bb-rdl', 3, 8, 10, 120),
            item('strength-c-1', 3, 8, 10, 90),
            item('px-leg-curl', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('strength-c-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'sbd-bench',
          short: 'BP',
          nameVi: 'SBD 2 — Bench Press Nặng & Lưng Dày',
          nameEn: 'SBD 2 — Heavy Bench & Barbell Row',
          noteVi: 'Bench Press chủ lực • Thứ Ba',
          noteEn: 'Primary Bench day • Tuesday',
          days: [2],
          items: [
            item('px-bb-bench', 4, 4, 6, 180),
            item('px-bb-row', 4, 6, 10, 120),
            item('strength-b-1', 3, 8, 12, 90),
            item('strength-a-3', 3, 12, 20, 45, { supersetGroup: 'A' }),
            item('px-cable-pushdown', 3, 10, 15, 60, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'sbd-deadlift',
          short: 'DL',
          nameVi: 'SBD 3 — Deadlift Nặng & Chuỗi Sau',
          nameEn: 'SBD 3 — Heavy Deadlift & Posterior Chain',
          noteVi: 'Deadlift chủ lực • Thứ Năm',
          noteEn: 'Primary Deadlift day • Thursday',
          days: [4],
          items: [
            item('px-bb-deadlift', 3, 3, 5, 180),
            item('px-leg-press', 3, 8, 12, 120),
            item('x-pullup', 3, 6, 10, 120),
            item('px-hip-thrust', 3, 8, 12, 90),
            item('outdoor-5', 3, 10, 15, 45),
          ],
        },
        {
          id: 'sbd-ohp',
          short: 'OH',
          nameVi: 'SBD 4 — Overhead Press & Thân Trên Hypertrophy',
          nameEn: 'SBD 4 — Overhead Press & Upper Hypertrophy',
          noteVi: 'OHP & bổ trợ Bench • Thứ Bảy',
          noteEn: 'OHP & secondary Bench • Saturday',
          days: [6],
          items: [
            item('px-bb-ohp', 4, 5, 8, 150),
            item('strength-a-0', 3, 8, 10, 120),
            item('px-cable-row', 3, 10, 12, 90),
            item('px-cable-facepull', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 3, 10, 15, 45, { supersetGroup: 'B' }),
            item('x-ohtri', 3, 10, 15, 60, { supersetGroup: 'B' }),
          ],
        },
      ],
    },

    // 8. calisthenics-park-4
    {
      id: 'calisthenics-park-4',
      name: 'Calisthenics & Street Workout Không Tạ (4 buổi)',
      nameVi: 'Calisthenics & Street Workout Không Tạ (4 buổi)',
      nameEn: 'Calisthenics & Park Street Workout (4d Zero Weights)',
      subtitleVi: 'Chỉ cần xà đơn & xà kép công viên • Làm chủ trọng lượng cơ thể săn chắc',
      subtitleEn: 'Pull-up bar & parallel bars only • Master relative bodyweight strength',
      summaryVi: 'Giáo án hoàn toàn không dùng tạ: phát triển xô rộng, ngực dưới, vai khoẻ, core nét và chân 1 bên chỉ với khu xà công viên hoặc khung xà tại nhà.',
      summaryEn: 'Zero-weight street workout split building V-taper lats, chest, shoulders, iron core, and single-leg strength at any local calisthenics park.',
      scienceVi: 'Tăng tiến tải trọng bằng đòn bẩy cơ học (Pike Push-up, Bulgarian Split Squat), kiểm soát nhịp hạ chậm (tempo) và superset Kéo–Đẩy trên xà.',
      scienceEn: 'Uses mechanical leverage progressions, unilateral leg loading, and pull/push bar supersets to drive hypertrophy without external plates.',
      category: 'minimal',
      sex: 'any',
      goals: ['strength', 'muscle', 'health'],
      experience: ['beginner', 'intermediate', 'advanced'],
      equipment: ['park', 'bodyweight'],
      daysPerWeek: 4,
      daysRange: [3, 4],
      minutes: 45,
      scheduleDays: [1, 2, 4, 6],
      templates: [
        {
          id: 'cali-upper-a',
          short: 'C1',
          nameVi: 'Park Upper A — Kéo Xà & Xà Kép Dips',
          nameEn: 'Park Upper A — Pull-ups & Parallel Dips',
          noteVi: 'Sức mạnh xà đơn/kép • Thứ Hai',
          noteEn: 'Heavy bar pull & dip • Monday',
          days: [1],
          items: [
            item('x-pullup', 4, 5, 10, 120),
            item('x-dip', 4, 6, 12, 90),
            item('outdoor-4', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('strength-c-0', 3, 12, 20, 60, { supersetGroup: 'A' }),
            item('outdoor-5', 3, 10, 15, 45),
          ],
        },
        {
          id: 'cali-lower-a',
          short: 'C2',
          nameVi: 'Park Lower — Chân 1 Bên • Mông • Core',
          nameEn: 'Park Lower — Single-Leg Squat • Glutes • Core',
          noteVi: 'Chân không tạ & thăng bằng • Thứ Ba',
          noteEn: 'Unilateral legs & core • Tuesday',
          days: [2],
          items: [
            item('strength-c-1', 4, 8, 15, 75),
            item('strength-b-2', 3, 10, 15, 60),
            item('px-glute-bridge', 3, 12, 20, 60),
            item('strength-c-3', 3, 15, 20, 45, { supersetGroup: 'A' }),
            item('px-plank', 3, 45, 60, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'cali-upper-b',
          short: 'C3',
          nameVi: 'Park Upper B — Vai Pike • Chin-up • Push-up',
          nameEn: 'Park Upper B — Pike Push-up • Chin-up • Rows',
          noteVi: 'Vai đẩy dọc & tay trước • Thứ Năm',
          noteEn: 'Vertical shoulder push & chin-ups • Thursday',
          days: [4],
          items: [
            item('px-pike-pushup', 4, 6, 12, 90),
            item('x-pullup', 3, 5, 10, 120),
            item('strength-c-0', 3, 12, 20, 60, { supersetGroup: 'A' }),
            item('outdoor-4', 3, 10, 15, 60, { supersetGroup: 'A' }),
            item('strength-a-4', 3, 10, 12, 45),
          ],
        },
        {
          id: 'cali-park-d',
          short: 'C4',
          nameVi: 'Park Density — Superset Toàn Thân & Nhảy Dây',
          nameEn: 'Park Density — Full-Body Supersets & Conditioning',
          noteVi: 'Sức bền cơ bắp công viên • Thứ Bảy',
          noteEn: 'Street density & conditioning • Saturday',
          days: [6],
          items: [
            item('x-dip', 3, 8, 12, 75, { supersetGroup: 'A' }),
            item('outdoor-4', 3, 10, 15, 75, { supersetGroup: 'A' }),
            item('px-bw-squat', 3, 15, 25, 60),
            item('outdoor-5', 3, 10, 15, 45),
            item('cardio-1', 1, null, null, 60),
          ],
        },
      ],
    },

    // 9. hotel-band-3
    {
      id: 'hotel-band-3',
      name: 'Du Lịch / Phòng Trọ (Bodyweight & Dây Kháng Lực 3 buổi)',
      nameVi: 'Du Lịch / Phòng Trọ (Bodyweight & Dây Kháng Lực 3 buổi)',
      nameEn: 'Travel / Small Dorm (Bodyweight & Resistance Band 3d)',
      subtitleVi: 'T2/T4/T6 • Tập gọn trong 2m² không gây tiếng ồn, bỏ vừa balo công tác',
      subtitleEn: 'Mon/Wed/Fri • Silent 2m² footprint fitting inside any carry-on bag',
      summaryVi: 'Giải pháp giữ cơ & giữ form tuyệt vời cho sinh viên ở trọ nhỏ hoặc người hay đi công tác/du lịch: chỉ cần trọng lượng cơ thể và 1–2 sợi dây kháng lực.',
      summaryEn: 'Zero-clatter, ultra-compact training using bodyweight and resistance bands—perfect for dorm rooms, apartments, or frequent travel.',
      scienceVi: 'Đẩy hiệp tập tiệm cận thất bại kỹ thuật (RIR 1–2) ở dải 12–25 reps tạo hiệu ứng tuyển dụng sợi cơ tương đương tạ nặng (Schoenfeld load-spectrum research).',
      scienceEn: 'Sets pushed near technical failure (RIR 1–2) in the 12–25 rep band/bodyweight zone stimulate equal hypertrophy to heavy plates.',
      category: 'minimal',
      sex: 'any',
      goals: ['muscle', 'health', 'fat_loss'],
      experience: ['beginner', 'intermediate', 'advanced'],
      equipment: ['band', 'bodyweight'],
      daysPerWeek: 3,
      daysRange: [3, 3],
      minutes: 35,
      scheduleDays: [1, 3, 5],
      templates: [
        {
          id: 'hb-day-a',
          short: 'H1',
          nameVi: 'Phòng Trọ A — Push-up • Chèo Dây • Squat',
          nameEn: 'Dorm / Hotel A — Push-up • Band Row • Tempo Squat',
          noteVi: 'Không ồn • Đẩy ngang & kéo ngang • Thứ Hai',
          noteEn: 'Quiet full body A • Monday',
          days: [1],
          items: [
            item('strength-c-0', 3, 10, 20, 60, { supersetGroup: 'A' }),
            item('px-band-row', 3, 12, 18, 60, { supersetGroup: 'A' }),
            item('px-bw-squat', 3, 15, 25, 60),
            item('outdoor-1', 3, 15, 20, 45, { supersetGroup: 'B' }),
            item('x-pushdown', 2, 15, 20, 45, { supersetGroup: 'B' }),
          ],
        },
        {
          id: 'hb-day-b',
          short: 'H2',
          nameVi: 'Phòng Trọ B — Split Squat • Kéo Xô Dây • Vai Pike',
          nameEn: 'Dorm / Hotel B — Split Squat • Band Pulldown • Pike Push-up',
          noteVi: 'Chân 1 bên & kéo dọc • Thứ Tư',
          noteEn: 'Unilateral legs & vertical push/pull • Wednesday',
          days: [3],
          items: [
            item('strength-c-1', 3, 10, 15, 60),
            item('outdoor-0', 3, 12, 18, 60, { supersetGroup: 'A' }),
            item('px-pike-pushup', 3, 8, 12, 60, { supersetGroup: 'A' }),
            item('px-glute-bridge', 3, 15, 20, 45, { supersetGroup: 'B' }),
            item('strength-a-4', 3, 10, 12, 45, { supersetGroup: 'B' }),
          ],
        },
        {
          id: 'hb-day-c',
          short: 'H3',
          nameVi: 'Phòng Trọ C — Toàn Thân Dây Band & Core',
          nameEn: 'Dorm / Hotel C — Band Full-Body & Anti-Rotation Core',
          noteVi: 'Kháng lực dây toàn thân • Thứ Sáu',
          noteEn: 'Full-body band tension & core • Friday',
          days: [5],
          items: [
            item('px-band-press', 3, 12, 18, 60, { supersetGroup: 'A' }),
            item('outdoor-2', 3, 12, 20, 45, { supersetGroup: 'A' }),
            item('px-band-squat', 3, 12, 20, 60),
            item('strength-b-2', 2, 10, 15, 60),
            item('outdoor-3', 2, 10, 12, 45, { supersetGroup: 'B' }),
            item('px-plank', 2, 40, 60, 45, { supersetGroup: 'B' }),
          ],
        },
      ],
    },

    // 10. cut-conditioning-4
    {
      id: 'cut-conditioning-4',
      name: 'Giảm Mỡ Giữ Cơ & Cardio Zone 2 (4 buổi)',
      nameVi: 'Giảm Mỡ Giữ Cơ & Cardio Zone 2 (4 buổi)',
      nameEn: 'Fat-Loss Muscle Retention & Zone 2 Conditioning (4d)',
      subtitleVi: '3 buổi giữ sức mạnh cơ bắp + Cardio Zone 2 đốt mỡ không gây kiệt sức',
      subtitleEn: '3 mechanical-tension lifting days + low-impact Zone 2 aerobic fat oxidation',
      summaryVi: 'Thiết kế riêng cho giai đoạn siết mỡ (caloric deficit): giữ tạ đủ nặng với số hiệp vừa phải để không mất cơ, kết hợp Cardio vùng nhịp tim 2 giúp thâm hụt calo bền vững.',
      summaryEn: 'Purpose-built for cutting phases: preserves lean muscle with crisp mechanical-tension lifting while adding low-fatigue Zone 2 cardio to boost caloric expenditure.',
      scienceVi: 'Khi ăn thâm hụt calo, giảm ~25% tổng số hiệp thừa nhưng giữ nguyên mức tạ (RIR 1–2) giúp chống dị hoá cơ tốt hơn tập nhẹ nhiều reps, cộng thêm Zone 2 (60–70% HRmax) tối ưu oxy hoá lipid.',
      scienceEn: 'Moderate-volume, high-tension lifting prevents lean-mass catabolism in a deficit, while Zone 2 cardio elevates fat oxidation without spiking systemic fatigue.',
      category: 'cut',
      sex: 'any',
      goals: ['fat_loss', 'health'],
      experience: ['beginner', 'intermediate', 'advanced'],
      equipment: ['dumbbell', 'full_gym', 'bodyweight'],
      daysPerWeek: 4,
      daysRange: [4, 4],
      minutes: 45,
      scheduleDays: [1, 2, 4, 6],
      templates: [
        {
          id: 'cut-str-a',
          short: 'F1',
          nameVi: 'Giữ Cơ A — Sức Mạnh Toàn Thân',
          nameEn: 'Muscle Retention A — Full-Body Tension',
          noteVi: 'Giữ tạ nặng vừa đủ • Thứ Hai',
          noteEn: 'Crisp strength tension • Monday',
          days: [1],
          items: [
            item('strength-b-1', 3, 6, 10, 120),
            item('x-csrow', 3, 8, 12, 90),
            item('strength-a-2', 3, 8, 12, 90),
            item('strength-a-3', 3, 12, 18, 45, { supersetGroup: 'A' }),
            item('px-plank', 2, 45, 60, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'cut-z2-a',
          short: 'Z2',
          nameVi: 'Cardio Zone 2 & Core Đốt Mỡ Bền Vững',
          nameEn: 'Zone 2 Aerobic Base & Core Stability',
          noteVi: 'Nhịp tim 60–70% HRmax • Thứ Ba',
          noteEn: '60–70% HRmax aerobic session • Tuesday',
          days: [2],
          items: [
            item('px-zone2-cardio', 1, null, null, 60),
            item('strength-a-4', 3, 10, 12, 45, { supersetGroup: 'A' }),
            item('outdoor-3', 2, 10, 12, 45, { supersetGroup: 'A' }),
            item('cardio-2', 1, null, null, 30),
          ],
        },
        {
          id: 'cut-str-b',
          short: 'F2',
          nameVi: 'Giữ Cơ B — Chuỗi Sau • Ngực • Xô',
          nameEn: 'Muscle Retention B — Hinge • Press • Pulldown',
          noteVi: 'Bảo toàn khối cơ lớn • Thứ Năm',
          noteEn: 'Posterior chain & upper retention • Thursday',
          days: [4],
          items: [
            item('strength-b-0', 3, 8, 10, 120),
            item('strength-a-0', 3, 6, 10, 120),
            item('px-lat-pulldown', 3, 8, 12, 90),
            item('strength-b-2', 2, 8, 12, 75),
            item('strength-b-3', 2, 15, 20, 45, { supersetGroup: 'A' }),
            item('strength-b-4', 2, 10, 15, 45, { supersetGroup: 'A' }),
          ],
        },
        {
          id: 'cut-met-c',
          short: 'F3',
          nameVi: 'Superset Giữ Cơ + Zone 2 Finisher',
          nameEn: 'Metabolic Supersets + Zone 2 Finisher',
          noteVi: 'Tạ superset + 15′ Zone 2 • Thứ Bảy',
          noteEn: 'Strength supersets + 15m Zone 2 • Saturday',
          days: [6],
          items: [
            item('strength-c-2', 3, 8, 12, 60, { supersetGroup: 'A' }),
            item('strength-a-1', 3, 8, 12, 60, { supersetGroup: 'A' }),
            item('strength-c-1', 3, 8, 12, 75),
            item('x-hammer', 2, 10, 15, 45, { supersetGroup: 'B' }),
            item('x-ohtri', 2, 10, 15, 45, { supersetGroup: 'B' }),
            item('px-zone2-cardio', 1, null, null, 60),
          ],
        },
      ],
    },
  ];

  // Attach bilingual i18n helper structure + non-enumerable ID lookup on TRACKS array
  const TRACK_MAP = {};
  const ALL_TRACK_TEMPLATE_IDS = new Set(SEED_TEMPLATE_IDS);

  for (const tr of TRACKS) {
    tr.i18n = {
      vi: { name: tr.nameVi, subtitle: tr.subtitleVi, summary: tr.summaryVi, science: tr.scienceVi },
      en: { name: tr.nameEn, subtitle: tr.subtitleEn, summary: tr.summaryEn, science: tr.scienceEn },
    };
    TRACK_MAP[tr.id] = tr;
    Object.defineProperty(TRACKS, tr.id, { value: tr, enumerable: false, configurable: true });
    for (const tp of tr.templates) ALL_TRACK_TEMPLATE_IDS.add(tp.id);
  }

  function getTrack(trackId) {
    return (trackId && TRACK_MAP[trackId]) || null;
  }

  // ============================================================================
  // 2. 20-SECOND ZERO-ACCOUNT RECOMMENDER & NON-DESTRUCTIVE INSTALLER
  // ============================================================================
  function normSex(v) {
    const s = String(v || '').trim().toLowerCase();
    if (/^(f|female|woman|women|nu|nữ)$/.test(s)) return 'female';
    if (/^(m|male|man|men|nam)$/.test(s)) return 'male';
    return 'any';
  }

  function normGoal(v) {
    const s = String(v || '').trim().toLowerCase();
    if (/glute|sculpt|toned|hourglass|mông|độ mông|dáng/.test(s)) return 'glutes';
    if (/cut|fat|lose|weight_loss|lean|cond|giảm mỡ|siết/.test(s)) return 'fat_loss';
    if (/strength|power|sbd|heavy|sức mạnh/.test(s)) return 'strength';
    if (/office|posture|desk|neck|back|mobility|văn phòng|cổ vai/.test(s)) return 'posture';
    if (/health|maintain|wellness|general|khoẻ|duy trì/.test(s)) return 'health';
    return 'muscle';
  }

  function normExp(v) {
    const s = String(v || '').trim().toLowerCase();
    if (/^(0|beg|beginner|new|novice|starter|mới)/.test(s)) return 'beginner';
    if (/^(2|adv|advanced|pro|experienced|lâu năm)/.test(s)) return 'advanced';
    if (/^(1|int|inter|intermediate|vừa)/.test(s)) return 'intermediate';
    return 'intermediate';
  }

  function normEquipList(v) {
    if (!v) return ['full_gym'];
    const raw = Array.isArray(v) ? v : String(v).split(/[,;|/]+/);
    const out = new Set();
    for (const r of raw) {
      const s = String(r || '').trim().toLowerCase();
      if (!s) continue;
      if (/full_gym|commercial|gym|machine|cáp|phòng gym/.test(s)) out.add('full_gym');
      else if (/barbell|sbd|rack|tạ đòn/.test(s)) out.add('barbell');
      else if (/home_db|dumbbell|\bdb\b|home|bench|tạ đơn|ghế/.test(s)) out.add('dumbbell');
      else if (/park|cali|street|pullup|xà/.test(s)) out.add('park');
      else if (/band|hotel|travel|dorm|dây|du lịch|trọ/.test(s)) out.add('band');
      else if (/bodyweight|\bbw\b|none|no_equip|không tạ/.test(s)) out.add('bodyweight');
    }
    return out.size ? [...out] : ['full_gym'];
  }

  function normalizePrefs(prefs = {}) {
    return {
      sex: normSex(prefs.sex),
      goal: normGoal(prefs.goal),
      experience: normExp(prefs.experience),
      equipment: normEquipList(prefs.equipment),
      daysPerWeek: Math.max(2, Math.min(7, Number(prefs.daysPerWeek) || 4)),
      minutes: Math.max(20, Math.min(90, Number(prefs.minutes) || 45)),
    };
  }

  // Ranks all 10 tracks and returns the top 3 with localized match reasons & scores.
  function recommend(prefs = {}, lang = 'vi') {
    const p = normalizePrefs(prefs);
    const hasEq = k => p.equipment.includes(k);

    const scored = TRACKS.map(tr => {
      let score = 0;
      const reasonsVi = [];
      const reasonsEn = [];
      const addReason = (vi, en) => { reasonsVi.push(vi); reasonsEn.push(en); };

      // 1. Equipment fit (strongest practical constraint: max ~38 pts)
      if (hasEq('full_gym')) {
        if (tr.id === 'gym-ppl-6' || tr.id === 'gym-ul-4' || tr.id === 'glute-sculpt-4') {
          score += 34;
          addReason('Khai thác trọn máy cáp & tạ phòng gym', 'Full commercial gym equipment fit');
        } else if (tr.id === 'barbell-strength-4' || tr.id === 'beginner-fb-3' || tr.id === 'cut-conditioning-4' || tr.id === 'busy-office-30') {
          score += 28;
        } else {
          score += 12;
        }
      }
      if (hasEq('barbell')) {
        if (tr.id === 'barbell-strength-4') {
          score += 40;
          addReason('Đúng trọng tâm tạ đòn SBD', 'Built around SBD barbell lifts');
        } else if (tr.equipment.includes('full_gym')) {
          score += 24;
        }
      }
      if (hasEq('dumbbell')) {
        if (tr.id === 'home-db-cuong') {
          score += 36;
          addReason('Chuẩn dụng cụ Home Gym tạ đơn + ghế dốc', 'Exact match for home dumbbells & bench');
        } else if (['beginner-fb-3', 'busy-office-30', 'cut-conditioning-4'].includes(tr.id)) {
          score += 31;
          addReason('Tập tốt với tạ đơn sẵn có', 'Works great with dumbbells');
        } else if (['gym-ul-4', 'glute-sculpt-4'].includes(tr.id)) {
          score += 22;
        } else if (tr.equipment.includes('band') || tr.equipment.includes('bodyweight')) {
          score += 14;
        } else {
          score -= 10;
        }
      }
      if (hasEq('park')) {
        if (tr.id === 'calisthenics-park-4') {
          score += 42;
          addReason('Thiết kế riêng cho xà đơn & xà kép công viên', 'Purpose-built for park pull-up & dip bars');
        } else if (tr.id === 'home-db-cuong') {
          score += 24;
        } else if (tr.id === 'hotel-band-3') {
          score += 18;
        } else {
          score -= 12;
        }
      }
      if (hasEq('band')) {
        if (tr.id === 'hotel-band-3') {
          score += 42;
          addReason('Gọn nhẹ với dây kháng lực & bodyweight', 'Zero-space band & bodyweight setup');
        } else if (tr.id === 'busy-office-30' || tr.id === 'home-db-cuong') {
          score += 20;
        } else {
          score -= 12;
        }
      }
      if (hasEq('bodyweight') && !hasEq('park') && !hasEq('dumbbell') && !hasEq('full_gym') && !hasEq('barbell')) {
        if (tr.id === 'hotel-band-3') {
          score += 40;
          addReason('Tập ngay tại phòng không cần tạ', 'No weights required');
        } else if (tr.id === 'calisthenics-park-4') {
          score += 35;
          addReason('Làm chủ trọng lượng cơ thể', 'Bodyweight mastery');
        } else {
          score -= 15;
        }
      }

      // 2. Goal & Sex alignment (max ~35 pts)
      if (p.goal === 'glutes') {
        if (tr.id === 'glute-sculpt-4') {
          score += 40;
          addReason('Chuyên sâu 3 dải cơ mông & thon lưng vai', 'Specialized 3-vector glute & hourglass sculpting');
        } else if (tr.id === 'gym-ul-4') score += 18;
        else if (tr.id === 'beginner-fb-3') score += 12;
      } else if (p.goal === 'fat_loss') {
        if (tr.id === 'cut-conditioning-4') {
          score += 36;
          addReason('Giữ cơ tối đa + Cardio Zone 2 đốt mỡ bền', 'Muscle retention + Zone 2 fat loss');
        } else if (tr.id === 'busy-office-30') score += 20;
        else if (tr.id === 'gym-ul-4' || tr.id === 'hotel-band-3' || tr.id === 'glute-sculpt-4') score += 16;
      } else if (p.goal === 'strength') {
        if (tr.id === 'barbell-strength-4' && (hasEq('barbell') || hasEq('full_gym'))) {
          score += 34;
          addReason('Tối ưu sức mạnh nền tảng SBD 3–6 reps', 'Heavy 3–6 rep SBD strength progression');
        } else if (tr.id === 'calisthenics-park-4' && (hasEq('park') || hasEq('bodyweight'))) {
          score += 32;
          addReason('Tăng sức mạnh tỷ đối trên xà', 'Relative bodyweight strength focus');
        } else if (tr.id === 'home-db-cuong' || tr.id === 'gym-ul-4' || tr.id === 'gym-ppl-6') {
          score += 22;
        }
      } else if (p.goal === 'posture' || (p.goal === 'health' && p.minutes <= 35)) {
        if (tr.id === 'busy-office-30') {
          score += 38;
          addReason('Có sẵn giãn cơ cổ vai gáy & chống gù văn phòng', 'Built-in neck, thoracic & hip desk mobility');
        } else if (tr.id === 'beginner-fb-3' || tr.id === 'hotel-band-3') score += 20;
      } else if (p.goal === 'health') {
        if (['beginner-fb-3', 'busy-office-30', 'gym-ul-4', 'home-db-cuong', 'cut-conditioning-4'].includes(tr.id)) {
          score += 24;
        }
      } else {
        // muscle / hypertrophy
        if (tr.goals.includes('muscle')) score += 24;
        if (tr.id === 'gym-ppl-6' && p.daysPerWeek >= 5 && hasEq('full_gym')) {
          score += 16;
          addReason('Volume tăng cơ cao nhất (PPL 2 lần/tuần)', 'Highest weekly hypertrophy volume');
        }
        if (tr.id === 'gym-ul-4' && p.daysPerWeek === 4 && hasEq('full_gym')) {
          score += 14;
          addReason('Tần suất tăng cơ chuẩn 2 lần/cơ/tuần', 'Optimal 2x weekly hypertrophy frequency');
        }
        if (tr.id === 'home-db-cuong' && hasEq('dumbbell')) {
          score += 14;
        }
      }

      if (p.sex === 'female') {
        if (tr.id === 'glute-sculpt-4') {
          score += 18;
          if (!reasonsVi.some(r => /mông/i.test(r))) {
            addReason('Tối ưu tỷ lệ mông đùi & lưng vai cho nữ', 'Tailored glute-to-waist proportion for women');
          }
        } else if (tr.id === 'gym-ul-4' || tr.id === 'beginner-fb-3' || tr.id === 'cut-conditioning-4') {
          score += 6;
        }
      } else if (p.sex === 'male' && tr.id === 'glute-sculpt-4' && p.goal !== 'glutes') {
        score -= 16;
      }

      // 3. Experience match (max ~20 pts)
      if (p.experience === 'beginner') {
        if (tr.id === 'beginner-fb-3') {
          score += 24;
          addReason('Dễ làm quen kỹ thuật cho người mới', 'Beginner-friendly movement progression');
        } else if (tr.experience.includes('beginner')) {
          score += 10;
        } else {
          score -= 14;
        }
      } else if (p.experience === 'intermediate') {
        if (tr.experience.includes('intermediate')) score += 14;
        if (tr.id === 'beginner-fb-3' && p.daysPerWeek >= 4) score -= 6;
      } else if (p.experience === 'advanced') {
        if (tr.experience.includes('advanced')) score += 16;
        if (tr.id === 'beginner-fb-3') score -= 12;
      }

      // 4. Weekly schedule (daysPerWeek) match (max ~22 pts)
      const [dMin, dMax] = tr.daysRange || [tr.daysPerWeek, tr.daysPerWeek];
      const dayDiff = p.daysPerWeek < dMin ? dMin - p.daysPerWeek : p.daysPerWeek > dMax ? p.daysPerWeek - dMax : 0;
      if (dayDiff === 0) {
        score += 22;
        addReason(`Khớp lịch ${tr.daysPerWeek} buổi/tuần`, `Matches ${tr.daysPerWeek} days/week schedule`);
      } else if (dayDiff === 1) {
        score += 10;
      } else {
        score -= dayDiff * 8;
      }

      // 5. Session time budget (minutes) match (max ~22 pts)
      if (p.minutes <= 32) {
        if (tr.id === 'busy-office-30') {
          score += 28;
          addReason('Hoàn thành gọn trong 30 phút nhờ Superset', 'Finishes in 30 min via supersets');
        } else if (tr.minutes <= 35) {
          score += 18;
        } else if (tr.minutes <= 40) {
          score += 8;
        } else {
          score -= (tr.minutes - p.minutes) * 0.8;
        }
      } else {
        const minDiff = Math.abs(tr.minutes - p.minutes);
        if (minDiff <= 8) {
          score += 16;
          addReason(`Thời lượng ~${tr.minutes} phút/buổi vừa vặn`, `Fits ~${tr.minutes} min/session window`);
        } else if (minDiff <= 15) {
          score += 8;
        } else if (tr.minutes > p.minutes) {
          score -= (tr.minutes - p.minutes) * 0.6;
        }
      }

      return { tr, score: Math.round(score), reasonsVi: reasonsVi.slice(0, 3), reasonsEn: reasonsEn.slice(0, 3) };
    });

    scored.sort((a, b) => b.score - a.score);
    const topScore = Math.max(1, scored[0].score);

    return scored.slice(0, 3).map((entry, idx) => {
      const pct = Math.max(72, Math.min(99, Math.round(98 - idx * 4 - Math.max(0, topScore - entry.score) * 0.45)));
      const copy = Object.assign({}, entry.tr, {
        trackId: entry.tr.id,
        rank: idx + 1,
        score: entry.score,
        matchPct: pct,
        reasonsVi: entry.reasonsVi.length ? entry.reasonsVi : ['Cân bằng nhóm cơ & lịch tập khoa học'],
        reasonsEn: entry.reasonsEn.length ? entry.reasonsEn : ['Evidence-based volume & recovery balance'],
      });
      copy.reasons = lang === 'en' ? copy.reasonsEn : copy.reasonsVi;
      Object.defineProperty(copy, 'track', { value: entry.tr, enumerable: false });
      return copy;
    });
  }

  // Ensures supplemental exercises required by `track` exist in `db.exercises` without touching existing entries.
  function ensureTrackExercises(db, trackOrId) {
    if (!db) return 0;
    db.exercises = Array.isArray(db.exercises) ? db.exercises : [];
    const tracks = trackOrId === 'all'
      ? TRACKS
      : [typeof trackOrId === 'string' ? getTrack(trackOrId) : trackOrId].filter(Boolean);

    let added = 0;
    for (const tr of tracks) {
      for (const tp of tr.templates) {
        for (const it of tp.items) {
          const pid = it.preferredId || it.exerciseId;
          const sup = SUPPLEMENTAL_BY_ID[pid];
          if (!sup) continue;
          const existsById = db.exercises.some(e => e && (e.id === sup.id || (sup.catalogIds || []).includes(e.id)));
          const existsByMatch = sup.strictMatch && db.exercises.some(e => e && e.type !== 'info' && sup.strictMatch.test((e.name || '') + ' ' + (e.nameEn || '')));
          if (!existsById && !existsByMatch) {
            const addedEx = enrichSupplemental({
              id: sup.id,
              name: sup.name,
              nameVi: sup.nameVi,
              nameEn: sup.nameEn,
              type: sup.type,
              muscles: [...sup.muscles],
              equipment: sup.equipment,
              loadMode: sup.loadMode,
              movementPattern: sup.movementPattern,
              category: sup.category,
              focus: sup.focus,
              dosage: sup.dosage,
              guide: clone(sup.guide),
              image: null,
            });
            db.exercises.push(addedEx);
            added++;
          }
        }
      }
    }
    return added;
  }

  // Builds resolved template objects for a track against any `exercises` list without mutating `db`.
  function resolveTrackTemplates(trackOrId, exercises, lang = 'vi') {
    const tr = typeof trackOrId === 'string' ? getTrack(trackOrId) : trackOrId;
    if (!tr) throw new Error('Unknown program track: ' + trackOrId);
    const isEn = lang === 'en';
    return tr.templates.map(tp => ({
      id: tp.id,
      trackId: tr.id,
      name: isEn ? tp.nameEn : tp.nameVi,
      nameVi: tp.nameVi,
      nameEn: tp.nameEn,
      short: tp.short,
      note: isEn ? tp.noteEn : tp.noteVi,
      noteVi: tp.noteVi,
      noteEn: tp.noteEn,
      days: [...(tp.days || [])],
      items: tp.items.map(it => {
        const resolvedId = resolveExerciseId(it.preferredId || it.exerciseId, it.matchFn, exercises);
        const out = {
          exerciseId: resolvedId,
          sets: it.sets,
          repLow: it.repLow != null ? it.repLow : null,
          repHigh: it.repHigh != null ? it.repHigh : null,
          rest: it.rest || 90,
        };
        if (it.supersetGroup) out.supersetGroup = it.supersetGroup;
        return out;
      }),
    }));
  }

  function isUserCustomTemplate(t) {
    if (!t || !t.id) return false;
    if (t.trackId) return false;
    if (ALL_TRACK_TEMPLATE_IDS.has(t.id)) return false;
    return true;
  }

  // Non-destructively installs a program track into `db`.
  // NEVER deletes or modifies `db.workouts`, `db.body`, `db.health`, or `db.nutrition.days`.
  function applyTrack(db, trackId, opts = {}) {
    if (!db || typeof db !== 'object') throw new Error('Valid database object required.');
    const tr = getTrack(trackId);
    if (!tr) throw new Error('Không tìm thấy giáo án: ' + trackId);

    // Guarantee arrays/objects exist while strictly preserving existing references & user history.
    if (!Array.isArray(db.workouts)) db.workouts = [];
    if (!Array.isArray(db.body)) db.body = [];
    if (!db.health || typeof db.health !== 'object') db.health = { days: {}, sessions: [], lastSync: null };
    if (!Array.isArray(db.exercises)) {
      db.exercises = (root.SEED && Array.isArray(root.SEED.exercises)) ? clone(root.SEED.exercises) : [];
    }
    if (!Array.isArray(db.templates)) db.templates = [];
    db.settings = db.settings || {};

    const lang = opts.lang || db.settings.lang || 'vi';
    const exercisesAdded = ensureTrackExercises(db, tr);
    const nextTemplates = resolveTrackTemplates(tr, db.exercises, lang);
    const keepCustom = opts.keepCustom !== false;
    const customTemplates = keepCustom ? db.templates.filter(isUserCustomTemplate) : [];

    db.templates = [...nextTemplates, ...customTemplates];

    // Prevent L.mergeSeed(db, SEED) from resurrecting unused default seed templates on reload,
    // while re-enabling any seed template IDs that belong to the newly applied track (e.g. home-db-cuong).
    const activeIds = new Set(db.templates.map(t => t.id));
    const prevDeleted = new Set((db.deletedTemplates || []).filter(id => !activeIds.has(id)));
    for (const sid of SEED_TEMPLATE_IDS) {
      if (!activeIds.has(sid)) prevDeleted.add(sid);
    }
    db.deletedTemplates = [...prevDeleted];

    // Mark programV2 migration as satisfied so migrateProgramV2 won't overwrite a chosen track.
    db.migrations = db.migrations || {};
    if (!db.migrations.programV2) db.migrations.programV2 = 'track:' + tr.id;

    db.settings.programTrackId = tr.id;
    db.settings.programAppliedAt = new Date().toISOString();
    db.settings.onboardingDone = true;

    return {
      ok: true,
      trackId: tr.id,
      track: tr,
      templatesInstalled: nextTemplates.length,
      exercisesAdded,
      workoutsPreserved: db.workouts.length,
    };
  }

  function detectActiveTrackId(db) {
    if (!db) return null;
    if (db.settings && db.settings.programTrackId && TRACK_MAP[db.settings.programTrackId]) {
      return db.settings.programTrackId;
    }
    const ids = new Set((db.templates || []).map(t => t.id));
    if (ids.has('strength-a') && ids.has('strength-b')) return 'home-db-cuong';
    for (const tr of TRACKS) {
      if (tr.templates.length && tr.templates.every(tp => ids.has(tp.id))) return tr.id;
    }
    return null;
  }

  // Protects existing installs (such as Cường's phone/browser with workout, body, watch, or dumbbell data)
  // so existing users are NEVER interrupted by onboarding or silent template resets.
  function isExistingInstall(db) {
    if (!db) return false;
    if (Array.isArray(db.workouts) && db.workouts.length > 0) return true;
    if (Array.isArray(db.body) && db.body.length > 0) return true;
    if (db.health && (db.health.lastSync || db.health.miSync || Object.keys(db.health.days || {}).length > 0 || (db.health.sessions || []).length > 0)) return true;
    if (db.settings && (db.settings.onboardingDone || db.settings.programTrackId || db.settings.lastBackupAt || (db.settings.dumbbells && db.settings.dumbbells.length > 0))) return true;
    return false;
  }

  function shouldShowOnboarding(db) {
    return !isExistingInstall(db);
  }

  // ============================================================================
  // 3. BILINGUAL VIEWS: ONBOARDING (20s) & LIBRARY -> GIÁO ÁN CATALOG
  // ============================================================================
  const UI_COPY = {
    vi: {
      onbEyebrow: 'Chọn lộ trình trong 20 giây · Không cần tài khoản',
      onbTitle: 'Giáo án dành cho bạn',
      onbSkip: 'Bỏ qua',
      onbStartNow: 'Bắt đầu ›',
      onbTopMatch: 'Gợi ý #1',
      sexLabel: '1. Giới tính / Ưu tiên',
      sexOpts: [['male', 'Nam'], ['female', 'Nữ'], ['any', 'Linh hoạt']],
      goalLabel: '2. Mục tiêu chính',
      goalOpts: [
        ['muscle', '💪 Tăng cơ'],
        ['glutes', '🍑 Độ mông'],
        ['fat_loss', '🔥 Giảm mỡ'],
        ['strength', '🏋️ Sức mạnh SBD'],
        ['posture', '🧑‍💻 Văn phòng'],
      ],
      expLabel: '3. Kinh nghiệm tập',
      expOpts: [['beginner', 'Mới (<6th)'], ['intermediate', '6–24 tháng'], ['advanced', 'Lâu năm (2+n)']],
      eqLabel: '4. Dụng cụ bạn có',
      eqOpts: [
        ['full_gym', '🏢 Phòng gym'],
        ['dumbbell', '🏠 Tạ đơn nhà'],
        ['barbell', '🏋️ Tạ đòn SBD'],
        ['park', '🌳 Xà công viên'],
        ['band', '🎒 Band / Trọ'],
      ],
      daysLabel: '5. Buổi / tuần',
      minLabel: 'Phút / buổi',
      topRecs: 'Top 3 giáo án phù hợp nhất',
      bestMatch: 'Phù hợp nhất',
      matchSuffix: 'phù hợp',
      daysUnit: 'buổi/tuần',
      minUnit: 'phút/buổi',
      previewSessions: 'Xem chi tiết các buổi & bài tập',
      applyBtn: 'Bắt đầu với giáo án này',
      safeNote: '100% offline trên máy bạn. Có thể đổi giáo án hoặc sửa từng bài bất cứ lúc nào trong Thư viện.',
      catCurrentSection: 'Buổi tập đang cài của bạn',
      catNewTpl: '+ Giáo án tuỳ chỉnh mới',
      catQuickQuiz: '✦ Gợi ý 20s',
      catLibrarySection: 'Thư viện 10 giáo án khoa học',
      catPreserveBanner: 'Đổi giáo án chỉ cập nhật danh sách buổi mẫu — giữ nguyên 100% lịch sử tập, PR, cân nặng & dữ liệu đồng hồ.',
      catFilters: [
        ['all', 'Tất cả (10)'],
        ['gym', 'Phòng Gym'],
        ['home', 'Tại nhà / Tạ đơn'],
        ['women', 'Nữ / Độ mông'],
        ['office', 'Văn phòng 30′'],
        ['minimal', 'Không tạ / Du lịch'],
        ['cut', 'Giảm mỡ Zone 2'],
      ],
      activeBadge: 'Đang dùng ✓',
      reinstallBtn: 'Cài lại mặc định giáo án này',
      switchBtn: 'Áp dụng giáo án này',
      exercisesWord: 'bài',
      setsWord: 'hiệp',
      restWord: 'nghỉ',
      supersetWord: 'Superset',
      scienceHeading: 'Cơ sở khoa học:',
      cardioDur: 'theo thời lượng',
    },
    en: {
      onbEyebrow: '20-Second Setup · Zero Account Needed',
      onbTitle: 'Pick Your Training Track',
      onbSkip: 'Skip',
      onbStartNow: 'Start ›',
      onbTopMatch: '#1 Match',
      sexLabel: '1. Sex / Focus',
      sexOpts: [['male', 'Male'], ['female', 'Female'], ['any', 'Any']],
      goalLabel: '2. Primary Goal',
      goalOpts: [
        ['muscle', '💪 Build Muscle'],
        ['glutes', '🍑 Glutes'],
        ['fat_loss', '🔥 Cut Fat'],
        ['strength', '🏋️ Strength SBD'],
        ['posture', '🧑‍💻 Desk Health'],
      ],
      expLabel: '3. Experience',
      expOpts: [['beginner', 'New (<6m)'], ['intermediate', '6–24 mo'], ['advanced', '2+ yr']],
      eqLabel: '4. Equipment',
      eqOpts: [
        ['full_gym', '🏢 Full Gym'],
        ['dumbbell', '🏠 Home DB'],
        ['barbell', '🏋️ Barbell'],
        ['park', '🌳 Park Bars'],
        ['band', '🎒 Bands / Travel'],
      ],
      daysLabel: '5. Days / wk',
      minLabel: 'Min / session',
      topRecs: 'Top 3 Recommended Programs',
      bestMatch: 'Best Match',
      matchSuffix: 'match',
      daysUnit: 'days/wk',
      minUnit: 'min/session',
      previewSessions: 'Preview sessions & exercise list',
      applyBtn: 'Start With This Program',
      safeNote: '100% offline on your device. Switch programs or customize individual exercises anytime in Library.',
      catCurrentSection: 'Your Installed Sessions',
      catNewTpl: '+ New Custom Template',
      catQuickQuiz: '✦ 20s Finder',
      catLibrarySection: '10 Evidence-Based Programs',
      catPreserveBanner: 'Switching programs only updates session templates — 100% of your workout history, PRs, body weight & watch logs stay safe.',
      catFilters: [
        ['all', 'All (10)'],
        ['gym', 'Commercial Gym'],
        ['home', 'Home / Dumbbell'],
        ['women', 'Glute & Sculpt'],
        ['office', 'Office 30′'],
        ['minimal', 'Calisthenics / Travel'],
        ['cut', 'Fat Loss & Zone 2'],
      ],
      activeBadge: 'Active ✓',
      reinstallBtn: 'Reset to Default Sessions',
      switchBtn: 'Switch to This Program',
      exercisesWord: 'exercises',
      setsWord: 'sets',
      restWord: 'rest',
      supersetWord: 'Superset',
      scienceHeading: 'Evidence base:',
      cardioDur: 'timed / cardio',
    },
  };

  function defaultOnboardingState(db) {
    const p = (db && db.profile) || {};
    const n = (db && db.nutrition) || {};
    const fresh = !db || (!isExistingInstall(db) && !p.heightCm && !p.age);
    return {
      sex: fresh ? 'any' : (p.sex === 'female' ? 'female' : p.sex === 'male' ? 'male' : 'any'),
      goal: fresh ? null : (n.goal === 'cut' ? 'fat_loss' : 'muscle'),
      experience: 'beginner',
      equipment: 'full_gym',
      daysPerWeek: 4,
      minutes: 50,
    };
  }

  function exerciseDisplayName(exId, exercises, lang) {
    const isEn = lang === 'en';
    const ex = (exercises || []).find(e => e && e.id === exId);
    if (ex) return (isEn && ex.nameEn) ? ex.nameEn : ex.name;
    const sup = SUPPLEMENTAL_BY_ID[exId];
    if (sup) return isEn ? sup.nameEn : sup.nameVi;
    return exId;
  }

  function renderSessionPreviewList(tr, exercises, lang) {
    const isEn = lang === 'en';
    const C = UI_COPY[isEn ? 'en' : 'vi'];
    const dow = DOW_LABELS[isEn ? 'en' : 'vi'];
    const base = Array.isArray(exercises) ? exercises : [];
    const haveIds = new Set(base.map(e => e && e.id));
    const previewCatalog = [...base, ...SUPPLEMENTAL_EXERCISES.filter(s => !haveIds.has(s.id))];
    const resolved = resolveTrackTemplates(tr, previewCatalog, lang);

    return resolved.map(tp => {
      const dayBadges = (tp.days || []).map(d => `<span class="badge">${esc(dow[d])}</span>`).join(' ');
      const exRows = tp.items.map((it, idx) => {
        const exName = exerciseDisplayName(it.exerciseId, previewCatalog, lang);
        const dosage = it.repLow && it.repHigh
          ? `${it.sets}×${it.repLow === it.repHigh ? it.repLow : it.repLow + '–' + it.repHigh}`
          : `${it.sets} × ${C.cardioDur}`;
        const ssBadge = it.supersetGroup
          ? ` <span class="badge pr" style="font-size:10px;padding:1px 6px">${C.supersetWord} ${esc(it.supersetGroup)}</span>`
          : '';
        return `<li style="margin:4px 0"><span style="color:var(--tx);font-weight:600">${idx + 1}. ${esc(exName)}</span> <span class="muted num">(${esc(dosage)} · ${C.restWord} ${it.rest}s)</span>${ssBadge}</li>`;
      }).join('');

      return `<div style="padding:8px 0;border-top:1px solid var(--line)">
        <div class="between" style="gap:8px;margin-bottom:4px">
          <b class="small" style="color:var(--acc)">${esc(tp.short)} · ${esc(tp.name)}</b>
          <span>${dayBadges}</span>
        </div>
        <div class="tiny muted" style="margin-bottom:4px">${esc(tp.note)}</div>
        <ul style="margin:0;padding-left:16px;font-size:12.5px">${exRows}</ul>
      </div>`;
    }).join('');
  }

  // Renders crisp, self-contained HTML for PAGES.onboarding
  function renderOnboardingPage(state, lang = 'vi') {
    const isEn = lang === 'en';
    const C = UI_COPY[isEn ? 'en' : 'vi'];
    const st = Object.assign(defaultOnboardingState(state && state.db), state || {});
    const eqPrimary = Array.isArray(st.equipment) ? (st.equipment[0] || 'full_gym') : (st.equipment || 'full_gym');
    const selectedGoal = st.goal ? normGoal(st.goal) : null;
    const norm = {
      sex: normSex(st.sex),
      goal: selectedGoal || 'muscle',
      experience: normExp(st.experience),
      equipment: eqPrimary,
      daysPerWeek: Number(st.daysPerWeek) || 4,
      minutes: Number(st.minutes) || 50,
    };

    const exercises = (state && state.exercises) || (root.SEED && root.SEED.exercises) || SUPPLEMENTAL_EXERCISES;
    const recs = recommend(norm, isEn ? 'en' : 'vi');
    const topRec = recs[0];
    const topRecName = topRec ? (isEn ? topRec.nameEn : topRec.nameVi) : '';
    const showBack = !!(state && state.showBack);

    let h = `<div class="page-head">
      ${showBack ? '<button class="iconbtn" data-act="back" aria-label="Back">‹</button>' : ''}
      <div class="t"><b id="pageDialogTitle">${esc(C.onbTitle)}</b><small>${esc(C.onbEyebrow)}</small></div>
    </div>`;

    h += `<div class="card onb-quiz">
      <div class="onb-q">
        <label class="f">${esc(C.sexLabel)}</label>
        <div class="row wrap onb-chips">
          ${C.sexOpts.map(([k, lbl]) => `<button class="chip ${norm.sex === k ? 'on' : ''}" aria-pressed="${norm.sex === k ? 'true' : 'false'}" data-act="onbPick" data-field="sex" data-val="${esc(k)}">${esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div class="onb-q">
        <label class="f">${esc(C.goalLabel)}</label>
        <div class="row wrap onb-chips">
          ${C.goalOpts.map(([k, lbl]) => `<button class="chip ${selectedGoal === k ? 'on' : ''}" aria-pressed="${selectedGoal === k ? 'true' : 'false'}" data-act="onbPick" data-field="goal" data-val="${esc(k)}">${esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div class="onb-q">
        <label class="f">${esc(C.expLabel)}</label>
        <div class="row wrap onb-chips">
          ${C.expOpts.map(([k, lbl]) => `<button class="chip ${norm.experience === k ? 'on' : ''}" aria-pressed="${norm.experience === k ? 'true' : 'false'}" data-act="onbPick" data-field="experience" data-val="${esc(k)}">${esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div class="onb-q">
        <label class="f">${esc(C.eqLabel)}</label>
        <div class="row wrap onb-chips">
          ${C.eqOpts.map(([k, lbl]) => `<button class="chip ${normEquipList(norm.equipment)[0] === k ? 'on' : ''}" aria-pressed="${normEquipList(norm.equipment)[0] === k ? 'true' : 'false'}" data-act="onbPick" data-field="equipment" data-val="${esc(k)}">${esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div class="onb-q">
        <label class="f">${esc(C.daysLabel)}</label>
        <div class="row wrap onb-chips">
          ${[3, 4, 6].map(d => `<button class="chip ${norm.daysPerWeek === d ? 'on' : ''}" aria-pressed="${norm.daysPerWeek === d ? 'true' : 'false'}" data-act="onbPick" data-field="daysPerWeek" data-val="${d}">${d}b</button>`).join('')}
        </div>
      </div>

      <div class="onb-q onb-q-last">
        <label class="f">${esc(C.minLabel)}</label>
        <div class="row wrap onb-chips">
          ${[30, 40, 50, 60].map(m => `<button class="chip ${norm.minutes === m ? 'on' : ''}" aria-pressed="${norm.minutes === m ? 'true' : 'false'}" data-act="onbPick" data-field="minutes" data-val="${m}">${m}′</button>`).join('')}
        </div>
      </div>
    </div>`;

    h += `<div class="section-t"><h2>${esc(C.topRecs)}</h2></div>`;

    recs.forEach((r, idx) => {
      const trName = isEn ? r.nameEn : r.nameVi;
      const trSub = isEn ? r.subtitleEn : r.subtitleVi;
      const trSum = isEn ? r.summaryEn : r.summaryVi;
      const isTop = idx === 0;
      h += `<div class="card" style="${isTop ? 'border-color:rgba(212,255,58,.55);background:linear-gradient(160deg,#1b2210 0%,#13161b 60%)' : ''}">
        <div class="between" style="flex-wrap:wrap;margin-bottom:6px;gap:6px 8px">
          <span class="badge ${isTop ? 'acc' : ''}">#${r.rank} ${isTop ? esc(C.bestMatch) + ' · ' : ''}${r.matchPct}% ${esc(C.matchSuffix)}</span>
          <span class="tiny muted num">${r.daysPerWeek} ${esc(C.daysUnit)} · ~${r.minutes} ${esc(C.minUnit)}</span>
        </div>
        <h2 style="font-size:16.5px;line-height:1.3;margin:0 0 4px">${esc(trName)}</h2>
        <div class="small" style="color:var(--acc);margin-bottom:6px;font-weight:600">${esc(trSub)}</div>
        <p class="small muted" style="margin:0 0 8px">${esc(trSum)}</p>
        <div class="row wrap" style="gap:6px;margin-bottom:10px">
          ${(r.reasons || []).map(rs => `<span class="badge ok">✓ ${esc(rs)}</span>`).join('')}
        </div>
        <details class="acc" style="margin-bottom:10px">
          <summary class="small">${esc(C.previewSessions)} (${r.templates.length})</summary>
          <div>${renderSessionPreviewList(r, exercises, isEn ? 'en' : 'vi')}</div>
        </details>
        <button class="btn ${isTop ? 'pri' : ''} wide" data-act="applyTrack" data-track="${esc(r.id)}">${esc(C.applyBtn)}</button>
      </div>`;
    });

    h += `<p class="tiny muted" style="text-align:center;margin:8px 0 14px">${esc(C.safeNote)}</p>`;
    if (topRec) {
      h += `<div class="onb-sticky-bar">
        <div class="onb-sticky-meta">
          <span class="badge acc num">${esc(C.onbTopMatch)} · ${topRec.matchPct}%</span>
          <b class="ellipsis">${esc(topRecName)}</b>
        </div>
        <div class="onb-sticky-actions">
          <button class="btn sm ghost" data-act="onbSkip">${esc(C.onbSkip)}</button>
          <button class="btn sm pri grow" data-act="onbApplyTop" data-track="${esc(topRec.id)}">${esc(C.onbStartNow)}</button>
        </div>
      </div>`;
    }
    return h;
  }

  // Renders crisp, self-contained HTML for Library -> Giáo án
  function renderProgramCatalog(db, lang = 'vi', opts = {}) {
    const isEn = lang === 'en';
    const C = UI_COPY[isEn ? 'en' : 'vi'];
    const dow = DOW_LABELS[isEn ? 'en' : 'vi'];
    const safeDb = db || { exercises: [], templates: [], settings: {} };
    const exercises = Array.isArray(safeDb.exercises) && safeDb.exercises.length
      ? safeDb.exercises
      : ((root.SEED && root.SEED.exercises) || SUPPLEMENTAL_EXERCISES);
    const activeTrackId = detectActiveTrackId(safeDb);
    const selectedCat = opts.category || (safeDb._progCat) || 'all';
    const includeActiveTemplates = opts.includeActiveTemplates !== false;

    let h = '';

    // 1. Current user templates list (preserves native Library -> Giáo án editing & + Giáo án mới)
    if (includeActiveTemplates && Array.isArray(safeDb.templates) && safeDb.templates.length) {
      h += `<div class="section-t" style="margin-top:6px">
        <h2>${esc(C.catCurrentSection)} (${safeDb.templates.length})</h2>
        <button data-act="open" data-page="onboarding">${esc(C.catQuickQuiz)}</button>
      </div>`;
      h += `<div class="list">` + safeDb.templates.map(t => {
        const tName = (isEn && t.nameEn && t.name === t.nameVi) ? t.nameEn : t.name;
        return `<button class="li" data-act="open" data-page="template" data-id="${esc(t.id)}">
          <div class="ph" style="color:var(--acc)">${esc(t.short || (tName || '?').slice(0, 1))}</div>
          <div class="grow">
            <b>${esc(tName)}</b>
            <span class="small muted">${(t.items || []).length} ${esc(C.exercisesWord)}${t.days && t.days.length ? ' · ' + t.days.map(d => dow[d]).join(', ') : ''}</span>
          </div>
          <span class="chev">›</span>
        </button>`;
      }).join('') + `</div>`;
      h += `<button class="btn wide" style="margin-bottom:10px" data-act="newTpl">${esc(C.catNewTpl)}</button>`;
    }

    // 2. 10 Evidence-Based Tracks Switcher
    h += `<div class="section-t">
      <h2>${esc(C.catLibrarySection)}</h2>
      ${!includeActiveTemplates ? `<button data-act="open" data-page="onboarding">${esc(C.catQuickQuiz)}</button>` : ''}
    </div>`;
    h += `<div class="notice info">${esc(C.catPreserveBanner)}</div>`;

    h += `<div class="chips" style="margin-bottom:12px">
      ${C.catFilters.map(([k, lbl]) => `<button class="chip ${selectedCat === k ? 'on' : ''}" data-act="progCat" data-cat="${esc(k)}">${esc(lbl)}</button>`).join('')}
    </div>`;

    const visibleTracks = TRACKS.filter(tr => selectedCat === 'all' || tr.category === selectedCat);

    for (const tr of visibleTracks) {
      const isAct = tr.id === activeTrackId;
      const trName = isEn ? tr.nameEn : tr.nameVi;
      const trSub = isEn ? tr.subtitleEn : tr.subtitleVi;
      const trSum = isEn ? tr.summaryEn : tr.summaryVi;
      const trSci = isEn ? tr.scienceEn : tr.scienceVi;
      const schedTxt = (tr.scheduleDays || []).map(d => dow[d]).join(' · ');

      h += `<div class="card" data-track-card="${esc(tr.id)}" style="${isAct ? 'border-color:rgba(61,220,151,.5)' : ''}">
        <div class="between" style="gap:8px;margin-bottom:6px">
          <div class="row wrap" style="gap:6px">
            ${isAct ? `<span class="badge ok">${esc(C.activeBadge)}</span>` : ''}
            <span class="badge acc num">${tr.daysPerWeek} ${esc(C.daysUnit)} · ~${tr.minutes}′</span>
            ${schedTxt ? `<span class="badge">${esc(schedTxt)}</span>` : ''}
          </div>
        </div>
        <h3 style="font-size:16px;line-height:1.32;margin:0 0 4px">${esc(trName)}</h3>
        <div class="small" style="color:var(--acc);margin-bottom:6px;font-weight:600">${esc(trSub)}</div>
        <p class="small muted" style="margin:0 0 8px">${esc(trSum)}</p>
        <p class="tiny dim" style="margin:0 0 8px"><b>${esc(C.scienceHeading)}</b> ${esc(trSci)}</p>
        <details class="acc" style="margin-bottom:10px">
          <summary class="small">${esc(C.previewSessions)} (${tr.templates.length})</summary>
          <div>${renderSessionPreviewList(tr, exercises, isEn ? 'en' : 'vi')}</div>
        </details>
        <button class="btn ${isAct ? '' : 'pri'} wide" data-act="applyTrack" data-track="${esc(tr.id)}">
          ${esc(isAct ? C.reinstallBtn : C.switchBtn)}
        </button>
      </div>`;
    }

    return h;
  }

  // Optional action reducer helper so host UI (`app.js`) can wire onboarding & catalog clicks in a few lines.
  function handleAction(state, dataset, db, lang = 'vi') {
    const d = dataset || {};
    if (d.act === 'onbPick' && d.field) {
      const next = Object.assign({}, state || {});
      next[d.field] = (d.field === 'daysPerWeek' || d.field === 'minutes') ? Number(d.val) : d.val;
      return { type: 'state', state: next };
    }
    if (d.act === 'onbSkip') {
      if (db && db.settings) db.settings.onboardingDone = true;
      return { type: 'skip' };
    }
    if (d.act === 'progCat' && d.cat) {
      if (db) db._progCat = d.cat;
      const next = Object.assign({}, state || {}, { category: d.cat });
      return { type: 'filter', state: next };
    }
    if (d.act === 'applyTrack' && d.track && db) {
      const res = applyTrack(db, d.track, { lang });
      return { type: 'applied', result: res };
    }
    return null;
  }

  const api = {
    VERSION,
    TRACKS,
    TRACK_MAP,
    SUPPLEMENTAL_EXERCISES,
    SEED_TEMPLATE_IDS,
    getTrack,
    resolveExerciseId,
    resolveTrackTemplates,
    ensureTrackExercises,
    recommend,
    applyTrack,
    detectActiveTrackId,
    isExistingInstall,
    shouldShowOnboarding,
    defaultOnboardingState,
    renderOnboardingPage,
    renderProgramCatalog,
    handleAction,
  };

  root.ProgramsPro = api;
  if (typeof self !== 'undefined') self.ProgramsPro = api;
  if (typeof globalThis !== 'undefined') globalThis.ProgramsPro = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
