import test from 'node:test';
import assert from 'node:assert/strict';
import {
  agreement,
  changes,
  evaluate,
  geometry,
  pool,
  shape,
  summarize,
} from '../scripts/v3-clarity-metrics.mjs';

test('aligning the independent source delay retains lane and release disagreement', () => {
  const chart = {
    keys: [
      [500, 0, 0],
      [500, 1, 900],
      [1500, 2, 0],
    ],
  };
  const a = shape(chart);
  const b = shape(
    {
      keys: [
        [600, 0, 0],
        [600, 1, 1030],
        [1600, 3, 0],
      ],
    },
    2205,
  );
  assert.deepEqual(agreement(a, b), { headSum: 4, keySum: 6, sameHeads: 2, sameKeys: 1 });
  assert.equal(geometry(a).closedPeak, 3);
  assert.equal(geometry(a).peakKeys, 2);
  assert.throws(() =>
    geometry(
      shape({
        keys: [
          [10, 0, 100],
          [100, 0, 0],
        ],
      }),
    ),
  );
});

test('cuts assign each boundary once, distinguish unmatched notes from misses and pool raw timing errors', () => {
  const times = [998, 1000, 1300, 1610];
  const a = evaluate(times, { start: 0, end: 1000, flux: [990], network: [] });
  const b = evaluate(
    times,
    { start: 1000, end: 2000, flux: [1, 300, 845], network: [2, 310] },
    new Set([1300]),
  );
  const row = summarize(pool([a, b]));
  assert.equal(row.heads, 4);
  assert.equal(row.hit, 2);
  assert.equal(row.flux25, 3);
  assert.equal(row.fluxAddedHits, 1);
  assert.equal(row.fluxMissed, 1);
  assert.equal(row.networkMissed, 0);
  assert.equal(row.networkUnmatched, 2);
  assert.equal(row.unsupported, 1);
  assert.equal(row.fluxP95, 8);
  assert.equal(row.fluxMedian, 1);
  assert.equal(row.fluxSignedMedian, 0);
});

test('an edit must preserve all old fingers and every hold endpoint', () => {
  const before = shape({
    keys: [
      [100, 1, 0],
      [100, 0, 0],
      [350, 2, 750],
    ],
  });
  const after = shape({
    keys: [
      [120, 0, 0],
      [120, 1, 0],
      [220, 3, 0],
      [350, 2, 750],
    ],
  });
  assert.deepEqual(changes(before, after), { added: new Set([220]), moved: [[100, 120]] });
  assert.throws(() =>
    changes(
      before,
      shape({
        keys: [
          [100, 0, 0],
          [350, 2, 750],
        ],
      }),
    ),
  );
  assert.throws(() =>
    changes(
      before,
      shape({
        keys: [
          [100, 1, 0],
          [100, 0, 0],
          [350, 2, 760],
        ],
      }),
    ),
  );
});
