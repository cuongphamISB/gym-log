// node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const MiSync = require('../js/misync.js');

// Mock Mi Fitness cloud client matching js/micloud.js's Client method shapes:
// daily(key,start,end) -> array, raw(key,start,end) -> array, sports(watermark) -> {records, watermark}.
function makeClient(opts = {}) {
  const calls = { daily: [], raw: [], sports: [] };
  const client = {
    async daily(key, start, end) {
      calls.daily.push({ key, start, end });
      if (opts.throwDaily === key) throw new Error(`daily:${key} boom`);
      return [{ key, start, end, kind: 'daily' }];
    },
    async raw(key, start, end) {
      calls.raw.push({ key, start, end });
      if (opts.throwRaw === key) throw new Error(`raw:${key} boom`);
      return [{ key, start, end, kind: 'raw' }];
    },
    async sports(watermark) {
      calls.sports.push(watermark);
      if (opts.throwSports) throw new Error('sports boom');
      return { records: [{ id: 'r1' }], watermark: watermark + 999 };
    },
  };
  return { client, calls };
}

test('fetchWindow: days<=90 makes exactly one daily call per key covering the full window, no gap', async () => {
  const { client, calls } = makeClient();
  const days = 30, hrDays = 10;
  const result = await MiSync.fetchWindow(client, { days, hrDays, watermark: 5 });

  for (const key of ['sleep', 'heart_rate', 'steps', 'spo2']) {
    const keyCalls = calls.daily.filter(c => c.key === key);
    assert.equal(keyCalls.length, 1, `${key} daily should be called exactly once for days<=90`);
  }
  // dailyAll's first (and here only) slice always ends at now+86400
  const now = calls.daily[0].end - 86400;
  const from = now - days * 86400;
  for (const key of ['sleep', 'heart_rate', 'steps', 'spo2']) {
    const c = calls.daily.find(cc => cc.key === key);
    assert.equal(c.end, now + 86400, `${key} end boundary`);
    assert.equal(c.start, from, `${key} start boundary must equal 'from' exactly (no gap at window edge)`);
  }
  assert.equal(result.errors.sleep, undefined);
});

test('fetchWindow: multi-slice windows (>90 days) are contiguous, non-overlapping, and reach exactly "from"', async () => {
  for (const days of [200, 365]) {
    const { client, calls } = makeClient();
    await MiSync.fetchWindow(client, { days, hrDays: 10 });
    const sleepCalls = calls.daily.filter(c => c.key === 'sleep');
    const expectedCount = Math.ceil(days / 90);
    assert.equal(sleepCalls.length, expectedCount, `days=${days} should make ${expectedCount} daily calls (loop terminates)`);

    const now = sleepCalls[0].end - 86400;
    const from = now - days * 86400;
    assert.equal(sleepCalls[0].end, now + 86400, 'first (most recent) slice ends at now+86400');
    for (let i = 0; i < sleepCalls.length - 1; i++) {
      assert.equal(sleepCalls[i].start, sleepCalls[i + 1].end, `seam ${i}: next-older slice end must equal this slice's start (no gap/overlap)`);
    }
    assert.equal(sleepCalls[sleepCalls.length - 1].start, from, 'oldest slice must start exactly at "from" (union covers full window)');
  }
});

test('fetchWindow: a thrown error in one daily key resolves (not throws), isolates to that key', async () => {
  const { client } = makeClient({ throwDaily: 'sleep' });
  const result = await MiSync.fetchWindow(client, { days: 30, hrDays: 10 });

  assert.deepEqual(result.data.sleepDaily, []);
  assert.equal(result.errors.sleep, 'daily:sleep boom');

  // other daily keys unaffected
  assert.equal(result.data.hrDaily.length, 1);
  assert.equal(result.data.stepsDaily.length, 1);
  assert.equal(result.data.spo2Daily.length, 1);
  assert.equal(result.errors.heart_rate, undefined);
  assert.equal(result.errors.steps, undefined);
  assert.equal(result.errors.spo2, undefined);
  // raw + sports data unaffected too
  assert.ok(result.data.sleepRaw.length > 0);
  assert.ok(result.data.sports.length > 0);
});

test('fetchWindow: watermark comes from client.sports on success, falls back to input on failure', async () => {
  const { client: okClient } = makeClient();
  const okResult = await MiSync.fetchWindow(okClient, { days: 30, watermark: 42 });
  assert.equal(okResult.watermark, 42 + 999, 'watermark must be whatever client.sports returned, not the input');
  assert.equal(okResult.errors.sports, undefined);

  const { client: failClient } = makeClient({ throwSports: true });
  const failResult = await MiSync.fetchWindow(failClient, { days: 30, watermark: 42 });
  assert.equal(failResult.watermark, 42, 'watermark must fall back to the original input on sports failure');
  assert.equal(failResult.errors.sports, 'sports boom');
  assert.deepEqual(failResult.data.sports, []);
});

test('fetchWindow: raw heart_rate/spo2 use hrDays boundary, distinct from the days-based boundary', async () => {
  const { client, calls } = makeClient();
  const days = 60, hrDays = 7;
  await MiSync.fetchWindow(client, { days, hrDays });

  const restCall = calls.raw.find(c => c.key === 'resting_heart_rate'); // client.raw('resting_heart_rate', from, now)
  const hrRawCall = calls.raw.find(c => c.key === 'heart_rate'); // client.raw('heart_rate', hrFrom, now)
  const spo2RawCall = calls.raw.find(c => c.key === 'spo2'); // client.raw('spo2', hrFrom, now)
  const sleepRawCall = calls.raw.find(c => c.key === 'sleep'); // client.raw('sleep', from-86400, now)

  const now = restCall.end;
  assert.equal(hrRawCall.end, now);
  assert.equal(spo2RawCall.end, now);

  const from = restCall.start;
  const hrFrom = hrRawCall.start;
  assert.equal(spo2RawCall.start, hrFrom, 'heart_rate and spo2 raw calls share the same hrFrom boundary');
  assert.equal(sleepRawCall.start, from - 86400);
  assert.equal(now - from, days * 86400, 'days-based boundary matches days');
  assert.equal(now - hrFrom, hrDays * 86400, 'hrDays-based boundary matches hrDays');
  assert.notEqual(from, hrFrom, 'the two boundaries differ since days !== hrDays');
});
