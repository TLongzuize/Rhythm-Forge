import test from 'node:test';
import assert from 'node:assert/strict';
import { transientPeaks } from '../src/v3/groove.js';
import { recoverStrikes } from '../src/v3/strike.js';
import { V3_ENGINE_REVISION, V3_STRIKE_REVISION } from '../src/v3/engine.js';

const tap = (timeMs, lane) => ({ timeMs, lane, type: 'tap' });
const hold = (timeMs, lane, endTimeMs) => ({ timeMs, lane, endTimeMs, type: 'hold' });
const options = { difficulty: 'hard', mode: 'balanced' };
const trial = (t, notes, fields = {}, opts = {}) =>
  recoverStrikes({ isolated: [{ timeMs: t, cleanTail: true }], ...fields }, notes, { ...options, ...opts });

test('reprise uses separated leading shoulders in quiet mixes without changing the strike clock', () => {
  assert.equal(V3_ENGINE_REVISION, 'reprise-1');
  assert.equal(V3_STRIKE_REVISION, 'strike-2');
  const rise = new Float32Array(160).fill(6);
  rise[50] = 18;
  rise[53] = 13;
  rise[90] = 16;
  rise[94] = 20;
  rise[120] = 24;
  const isolated = [];
  assert.deepEqual(transientPeaks(rise, 8, isolated), []);
  assert.deepEqual(isolated, [
    { timeMs: 396, cleanTail: false },
    { timeMs: 956, cleanTail: true },
  ]);
  const silent = [];
  rise.fill(0);
  rise[64] = 40;
  transientPeaks(rise, 8, silent);
  assert.deepEqual(silent, []);
});

test('a measured strike can complete a roll with both opposite fingers unavailable', () => {
  const notes = [tap(604, 2), tap(708, 0), tap(996, 3)];
  const edits = [];
  const result = recoverStrikes(
    {
      isolated: [],
      transients: [{ timeMs: 800.1, height: 2.1 }],
      envelopes: [{ timeMs: 796, confidence: 0.26 }],
    },
    notes,
    options,
    edits,
  );
  assert.deepEqual(
    result.map((n) => [n.timeMs, n.lane]),
    [
      [604, 2],
      [708, 0],
      [800, 1],
      [996, 3],
    ],
  );
  assert.equal(edits[0].note, result[2]);
  assert.deepEqual(edits[0].drop, []);
  assert.deepEqual(
    result.filter((n) => n !== result[2]),
    notes,
  );
  assert.equal(trial(800, [hold(0, 1, 740), ...notes]).length, 4);
  assert.equal(trial(800, [...notes, tap(1000, 1)]).length, 4);
  assert.equal(
    trial(
      800,
      [...notes, tap(902, 0)].sort((a, b) => a.timeMs - b.timeMs),
    ).length,
    4,
  );
});

test('do not infer silent beats or interrupt bends, rests and player density choices', () => {
  const notes = [tap(600, 2), tap(1000, 1)];
  const span = [{ startMs: 690, endMs: 720 }];
  for (const fields of [{ isolated: [] }, { lines: { sustained: span } }, { quietRanges: span }])
    assert.equal(trial(800, notes, fields), notes);
  for (const control of [
    { densityScale: 0.99 },
    { difficulty: 'normal' },
    { difficulty: 'easy' },
    { minConfidence: 0.15 },
    { mode: 'melodic' },
    { mode: 'beat' },
    { mode: 'relax' },
  ])
    assert.equal(trial(800, notes, {}, control), notes);
  assert.equal(trial(800, [tap(500, 2), tap(1100, 1)]).length, 2);
  assert.equal(trial(740, notes, { isolated: [{ timeMs: 740 }] }), notes);
  assert.equal(trial(800, notes, { isolated: [{ timeMs: 800 }] }).length, 3);
  assert.equal(trial(675, notes).length, 2);
  assert.equal(
    trial(
      675,
      notes,
      {
        pulseCues: [{ targetMs: 675, level: 2.2 }],
        isolated: [],
        transients: [{ timeMs: 675, height: 1.55 }],
      },
      { difficulty: 'expert' },
    ).length,
    3,
  );
});

test('respects a closed second and leaves recovery decisions independent', () => {
  const dense = Array.from({ length: 16 }, (_, i) => tap(Math.floor(i / 2) * 100, i % 2));
  dense.push(tap(800, 0), tap(1000, 1));
  assert.equal(trial(900, dense), dense);
  assert.equal(trial(900, dense.slice(2)).length, dense.length - 1);
  const notes = [tap(500, 0), tap(700, 3), tap(1500, 0), tap(1700, 3)];
  const fields = { isolated: [{ timeMs: 600 }, { timeMs: 1600 }] };
  assert.equal(trial(600, notes, fields).length, 5);
});
