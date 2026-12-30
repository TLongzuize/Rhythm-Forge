import test from 'node:test';
import assert from 'node:assert/strict';
import { recoverAccents } from '../src/v3/groove.js';
import { generateV3Set, V3_ENGINE_REVISION } from '../src/v3/engine.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { measure } from '../scripts/v3-geometry.mjs';
const tap = (timeMs, lane) => ({ timeMs, lane, type: 'tap', id: timeMs + '-' + lane });
const hard = { mode: 'balanced', difficulty: 'hard', densityScale: 1, minConfidence: 0.1 };
const group = [tap(750, 1), tap(900, 2), tap(1200, 0), tap(1300, 3)];
const cues = {
  durationMs: 4000,
  transients: [{ timeMs: 1000.25, height: 2.5 }],
  pulseCues: [{ targetMs: 997, level: 4.2 }],
};
test('require two aligned acoustic measurements, preserve sparse modes and intentional rests', () => {
  const notes = structuredClone(group);
  for (const opts of [
    { mode: 'relax' },
    { mode: 'melodic' },
    { mode: 'beat' },
    { difficulty: 'easy' },
    { difficulty: 'normal' },
    { minConfidence: 0.2 },
    { densityScale: 0.8 },
  ]) {
    assert.equal(recoverAccents(cues, notes, { ...hard, ...opts }), notes);
  }
  for (const config of [
    { transients: [] },
    { pulseCues: [] },
    { pulseCues: [{ targetMs: 1040, level: 8 }] },
    { quietRanges: [{ startMs: 987, endMs: 1045 }] },
  ]) {
    assert.equal(recoverAccents({ ...cues, ...config }, notes, hard), notes);
  }
  assert.deepEqual(recoverAccents(cues, [tap(700, 1), tap(1300, 2)], hard), [tap(700, 1), tap(1300, 2)]);
  for (const evidence of [
    cues,
    { ...cues, pulseCues: [], envelopes: [{ timeMs: 1003, confidence: 0.35 }] },
  ]) {
    const result = recoverAccents(evidence, notes, hard);
    assert.deepEqual(
      result.filter((n) => n.timeMs !== 1000),
      group
    );
    assert.equal(result.length, 5);
    assert.equal(measure(result).jacks, 0);
  }
  assert.deepEqual(notes, group);
});
test('protect finger recovery, held lanes, chord membership and strong competing attacks', () => {
  const go = (notes, overrides = {}) => recoverAccents({ ...cues, ...overrides }, notes, hard);
  const blocked = [tap(825, 0), tap(900, 2), tap(1100, 1), tap(1175, 3)];
  assert.equal(go(blocked), blocked);
  const hold = { ...tap(400, 3), type: 'hold', endTimeMs: 1100 };
  const held = [hold, ...blocked.slice(0, 3)];
  assert.equal(go(held), held);
  const side = [tap(700, 0), tap(950, 1), tap(1050, 2), tap(1280, 3)];
  const short = go(side);
  assert.deepEqual(
    short.map((n) => n.timeMs),
    [700, 1000, 1280]
  );
  assert.equal(go(side, { pulseCues: [{ targetMs: 997, level: 2.2 }] }), side);
  const chord = [...side.slice(0, 2), tap(950, 2), side[3]];
  assert.equal(go(chord), chord);
  const single = [side[0], side[1], side[3]];
  assert.deepEqual(
    go(single).map((n) => n.timeMs),
    [700, 1000, 1280]
  );
  const tied = [side[0], { ...side[1], type: 'hold', endTimeMs: 1610 }, side[3]];
  assert.equal(go(tied), tied);
  assert.equal(go(single, { events: [{ timeMs: 952, waveformEdge: true, confidence: 0.91 }] }), single);
  assert.equal(go(single, { transients: [{ timeMs: 947, height: 2.3 }, ...cues.transients] }), single);
  assert.equal(go(single, { pulseCues: [...cues.pulseCues, { targetMs: 957, level: 2 }] }), single);
});
test('the strongest supported intervention wins, respecting closed and rolling load limits', () => {
  const cfg = {
    ...cues,
    transients: [...cues.transients, { timeMs: 1500, height: 3.4 }],
    pulseCues: [...cues.pulseCues, { targetMs: 1501, level: 4.5 }],
  };
  const out = recoverAccents(cfg, [...group, tap(1680, 1)], hard);
  assert.deepEqual(
    out.map((n) => n.timeMs),
    [750, 900, 1200, 1300, 1500, 1680]
  );
  const busy = Array.from({ length: 18 }, (_, i) => tap(1080 + 53 * i, i % 4));
  const input = [tap(800, 1), ...busy];
  assert.equal(recoverAccents(cues, input, { ...hard, difficulty: 'expert' }), input);
});
test('groove-1 stays explicit, accent-1 keeps earlier low levels and preserves higher-density detail', () => {
  assert.equal(V3_ENGINE_REVISION, 'clarity-3');
  const sr = 22050;
  const a = analyzeV3(
    Float32Array.from({ length: sr * 4 }, (_, i) => {
      const t = i / sr;
      return 0.24 * Math.sin(2 * Math.PI * 370 * t) * Math.exp(-45 * (t % 0.11));
    }),
    sr
  );
  for (const resourceClass of ['compact', 'standard']) {
    const opts = { resourceClass, mode: 'balanced' };
    const old = generateV3Set(a, 'Phrase', { ...opts, compositionRevision: 'groove-1' });
    const now = generateV3Set(a, 'Phrase', opts);
    const traced = generateV3Set(a, 'Phrase', { ...opts, traceEvents: true });
    const high = generateV3Set(a, 'Phrase', { ...opts, densityScale: 1.45 });
    for (const [i, { chart }] of now.entries()) {
      assert.equal(old[i].chart.generator.compositionRevision, 'groove-1');
      assert.deepEqual(chart, traced[i].chart);
      if (i < 2) assert.deepEqual(chart.notes, old[i].chart.notes);
      else
        for (const n of chart.notes)
          assert(high[i].chart.notes.some((v) => v.timeMs === n.timeMs && v.lane === n.lane));
    }
  }
});
