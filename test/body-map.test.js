// node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const BodyMap = require('../js/body-map.js');

test('heatTier: zero/negative/non-numeric sets return tier 0', () => {
  assert.equal(BodyMap.heatTier(0, 10), 0);
  assert.equal(BodyMap.heatTier(-5, 10), 0);
  assert.equal(BodyMap.heatTier('abc', 10), 0);
  assert.equal(BodyMap.heatTier(null, 10), 0);
  assert.equal(BodyMap.heatTier(undefined, 10), 0);
});

test('heatTier: ratio boundaries at/just below/just above 0.4, 0.75, 1.15', () => {
  // ratio = sets/target, target=10
  assert.equal(BodyMap.heatTier(3.9, 10), 1); // 0.39 < 0.4 -> tier 1
  assert.equal(BodyMap.heatTier(4, 10), 2);   // 0.4 is NOT < 0.4 -> falls to tier 2
  assert.equal(BodyMap.heatTier(7.4, 10), 2); // 0.74 < 0.75 -> tier 2
  assert.equal(BodyMap.heatTier(7.5, 10), 3); // 0.75 is NOT < 0.75 but <= 1.15 -> tier 3
  assert.equal(BodyMap.heatTier(11.5, 10), 3); // 1.15 <= 1.15 -> tier 3
  assert.equal(BodyMap.heatTier(11.6, 10), 4); // 1.16 > 1.15 -> tier 4
});

test('heatTier: falsy/non-numeric target coerces to default 10 via Number(target)||10', () => {
  // Number(0)||10 evaluates to 10 because 0 is falsy, same for NaN results.
  assert.equal(BodyMap.heatTier(5, 0), 2);
  assert.equal(BodyMap.heatTier(5, 'abc'), 2);
  assert.equal(BodyMap.heatTier(5, null), 2);
  assert.equal(BodyMap.heatTier(5, undefined), 2);
});

test('inferThumbSpec: equipment branch - band', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Band Pull Apart', type: 'band', muscles: ['Vai'] });
  assert.equal(spec.eq, 'band');
  assert.equal(spec.eqCode, 'BD');
});

test('inferThumbSpec: equipment branch - cardio (via type)', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Treadmill Run', type: 'cardio' });
  assert.deepEqual(spec, { pattern: 'cardio', eq: 'cardio', eqCode: 'HR' });
});

test('inferThumbSpec: equipment branch - mobility', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Cat-Cow Stretch' });
  assert.deepEqual(spec, { pattern: 'mobility', eq: 'mobility', eqCode: 'MB' });
});

test('inferThumbSpec: equipment branch - kettlebell', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Kettlebell Swing', muscles: ['Mông'] });
  assert.equal(spec.eq, 'kettlebell');
  assert.equal(spec.eqCode, 'KB');
  assert.equal(spec.pattern, 'hinge'); // "swing" matches the hinge regex
});

test('inferThumbSpec: equipment branch - machine', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Leg Press Machine', muscles: ['Đùi trước'] });
  assert.equal(spec.eq, 'machine');
  assert.equal(spec.eqCode, 'MC');
  // no pattern regex matches "leg press"; falls back to muscles[0] === 'Đùi trước' -> squat
  assert.equal(spec.pattern, 'squat');
});

test('inferThumbSpec: equipment branch - cable, default pattern fallback (horizontal_push)', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Cable Crossover', muscles: ['Ngực'] });
  assert.deepEqual(spec, { pattern: 'horizontal_push', eq: 'cable', eqCode: 'CB' });
});

test('inferThumbSpec: equipment branch - bodyweight, movement pattern vertical_pull', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Pull-Up', muscles: ['Lưng'] });
  assert.deepEqual(spec, { pattern: 'vertical_pull', eq: 'bodyweight', eqCode: 'BW' });
});

test('inferThumbSpec: equipment branch - barbell', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Barbell Deadlift', muscles: ['Đùi sau'] });
  assert.equal(spec.eq, 'barbell');
  assert.equal(spec.eqCode, 'BB');
  assert.equal(spec.pattern, 'hinge');
});

test('inferThumbSpec: equipment default - dumbbell when nothing else matches', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Rear Delt Row', muscles: ['Vai'] });
  assert.equal(spec.eq, 'dumbbell');
  assert.equal(spec.eqCode, 'DB');
  // Overlapping regexes: "row" (horizontal_pull) is checked before "rear delt" (shoulder_isolation),
  // so branch order makes horizontal_pull win even though the name also matches shoulder_isolation.
  assert.equal(spec.pattern, 'horizontal_pull');
});

test('inferThumbSpec: movement pattern - incline_push', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Incline Dumbbell Press', muscles: ['Ngực'] });
  assert.equal(spec.pattern, 'incline_push');
});

test('inferThumbSpec: movement pattern - vertical_push', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Arnold Press', muscles: ['Vai'] });
  assert.equal(spec.pattern, 'vertical_push');
});

test('inferThumbSpec: movement pattern - lunge', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Split Squat', muscles: ['Đùi trước'] });
  assert.equal(spec.pattern, 'lunge');
});

test('inferThumbSpec: movement pattern - knee_isolation', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Leg Extension Machine', muscles: ['Đùi trước'] });
  assert.equal(spec.pattern, 'knee_isolation');
});

test('inferThumbSpec: movement pattern - hip_isolation', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Leg Abduction Machine', muscles: ['Mông'] });
  assert.equal(spec.pattern, 'hip_isolation');
});

test('inferThumbSpec: movement pattern - calf', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Standing Calf Raise', muscles: ['Bắp chân'] });
  assert.equal(spec.pattern, 'calf');
});

test('inferThumbSpec: movement pattern - carry', () => {
  const spec = BodyMap.inferThumbSpec({ name: "Farmer's Carry", muscles: ['Core'] });
  assert.equal(spec.pattern, 'carry');
});

test('inferThumbSpec: movement pattern - core_anti_rotation', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Pallof Press', muscles: ['Core'] });
  assert.equal(spec.pattern, 'core_anti_rotation');
});

test('inferThumbSpec: movement pattern - elbow_flexion', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Dumbbell Curl', muscles: ['Tay trước'] });
  assert.equal(spec.pattern, 'elbow_flexion');
});

test('inferThumbSpec: movement pattern - elbow_extension', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Triceps Pushdown', muscles: ['Tay sau'] });
  assert.equal(spec.pattern, 'elbow_extension');
});

test('inferThumbSpec: muscles[0] fallback branch - core_anti_extension via m0 === "Core" with no keyword match', () => {
  // "Stability Ball Hold" matches none of the explicit core_anti_extension regex words
  // (plank/dead bug/crunch/ab wheel/hollow/knee raise/leg raise); only muscles[0] === 'Core' routes it there.
  const spec = BodyMap.inferThumbSpec({ name: 'Stability Ball Hold', muscles: ['Core'] });
  assert.deepEqual(spec, { pattern: 'core_anti_extension', eq: 'dumbbell', eqCode: 'DB' });
});

test('inferThumbSpec: explicit equipment/movementPattern passthrough skips the heuristic entirely', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Random Exercise', equipment: 'barbell', movementPattern: 'squat' });
  assert.deepEqual(spec, { pattern: 'squat', eq: 'barbell', eqCode: 'BB' });
});

test('inferThumbSpec: unrecognized explicit equipment falls back to eqCode "GY"', () => {
  const spec = BodyMap.inferThumbSpec({ name: 'Unknown Equipment Thing', equipment: 'unknown_equipment', movementPattern: 'custom_pat' });
  assert.deepEqual(spec, { pattern: 'custom_pat', eq: 'unknown_equipment', eqCode: 'GY' });
});

test('inferThumbSpec: null/non-object input returns the hard-coded default shape (no eqCode key)', () => {
  assert.deepEqual(BodyMap.inferThumbSpec(null), { pattern: 'horizontal_push', eq: 'DB' });
  assert.deepEqual(BodyMap.inferThumbSpec('not an object'), { pattern: 'horizontal_push', eq: 'DB' });
});

test('inferThumbSpec: finding - "walk" substring short-circuits via the cardio equipment branch, pre-empting lunge', () => {
  // "Walking Lunge" contains "walk", which matches the cardio equipment regex before the
  // movementPattern heuristic even starts. Since eq ends up 'cardio', the very first pattern
  // check (`eq === 'cardio' -> pat = 'cardio'`) wins, so this never reaches the lunge branch
  // despite "lunge" being a direct keyword match there. Documented as existing behavior, not changed.
  const spec = BodyMap.inferThumbSpec({ name: 'Walking Lunge', muscles: ['Đùi trước'] });
  assert.deepEqual(spec, { pattern: 'cardio', eq: 'cardio', eqCode: 'HR' });
});

test('normMuscle: canonical Vietnamese names pass through unchanged', () => {
  BodyMap.MUSCLES.forEach(m => assert.equal(BodyMap.normMuscle(m), m));
});

test('normMuscle: Ngực aliases', () => {
  assert.equal(BodyMap.normMuscle('chest'), 'Ngực');
  assert.equal(BodyMap.normMuscle('pecs'), 'Ngực');
  assert.equal(BodyMap.normMuscle('nguc'), 'Ngực');
  assert.equal(BodyMap.normMuscle('NGỰC'), 'Ngực');
  assert.equal(BodyMap.normMuscle(' Chest '), 'Ngực');
});

test('normMuscle: Lưng aliases', () => {
  assert.equal(BodyMap.normMuscle('back'), 'Lưng');
  assert.equal(BodyMap.normMuscle('lats'), 'Lưng');
  assert.equal(BodyMap.normMuscle('traps'), 'Lưng');
  assert.equal(BodyMap.normMuscle('lung'), 'Lưng');
});

test('normMuscle: Vai aliases', () => {
  assert.equal(BodyMap.normMuscle('shoulders'), 'Vai');
  assert.equal(BodyMap.normMuscle('shoulder'), 'Vai');
  assert.equal(BodyMap.normMuscle('delts'), 'Vai');
});

test('normMuscle: Tay trước aliases', () => {
  assert.equal(BodyMap.normMuscle('biceps'), 'Tay trước');
  assert.equal(BodyMap.normMuscle('forearms'), 'Tay trước');
  assert.equal(BodyMap.normMuscle('tay truoc'), 'Tay trước');
});

test('normMuscle: Tay sau aliases (only 2 aliases defined in ALIAS_TO_VI)', () => {
  assert.equal(BodyMap.normMuscle('triceps'), 'Tay sau');
  assert.equal(BodyMap.normMuscle('tay sau'), 'Tay sau');
});

test('normMuscle: Đùi trước aliases', () => {
  assert.equal(BodyMap.normMuscle('quads'), 'Đùi trước');
  assert.equal(BodyMap.normMuscle('quadriceps'), 'Đùi trước');
  assert.equal(BodyMap.normMuscle('dui truoc'), 'Đùi trước');
});

test('normMuscle: Đùi sau aliases', () => {
  assert.equal(BodyMap.normMuscle('hamstrings'), 'Đùi sau');
  assert.equal(BodyMap.normMuscle('hams'), 'Đùi sau');
  assert.equal(BodyMap.normMuscle('dui sau'), 'Đùi sau');
});

test('normMuscle: Mông aliases', () => {
  assert.equal(BodyMap.normMuscle('glutes'), 'Mông');
  assert.equal(BodyMap.normMuscle('glute'), 'Mông');
  assert.equal(BodyMap.normMuscle('mong'), 'Mông');
});

test('normMuscle: Bắp chân aliases', () => {
  assert.equal(BodyMap.normMuscle('calves'), 'Bắp chân');
  assert.equal(BodyMap.normMuscle('calf'), 'Bắp chân');
  assert.equal(BodyMap.normMuscle('bap chan'), 'Bắp chân');
});

test('normMuscle: Core aliases', () => {
  assert.equal(BodyMap.normMuscle('core'), 'Core');
  assert.equal(BodyMap.normMuscle('abs'), 'Core');
  assert.equal(BodyMap.normMuscle('obliques'), 'Core');
});

test('normMuscle: unrecognized alias and empty/missing input return null', () => {
  assert.equal(BodyMap.normMuscle('notamuscle'), null);
  assert.equal(BodyMap.normMuscle(''), null);
  assert.equal(BodyMap.normMuscle(null), null);
  assert.equal(BodyMap.normMuscle(undefined), null);
  assert.equal(BodyMap.normMuscle(123), null);
});

test('normMuscleList: resolves, dedupes, and filters out unrecognized aliases', () => {
  assert.deepEqual(BodyMap.normMuscleList(['chest', 'notamuscle', 'Vai', 'chest']), ['Ngực', 'Vai']);
});

test('normMuscleList: wraps a single non-array value', () => {
  assert.deepEqual(BodyMap.normMuscleList('pecs'), ['Ngực']);
});

test('normMuscleList: empty/falsy input returns []', () => {
  assert.deepEqual(BodyMap.normMuscleList(null), []);
  assert.deepEqual(BodyMap.normMuscleList(undefined), []);
  assert.deepEqual(BodyMap.normMuscleList([]), []);
});
