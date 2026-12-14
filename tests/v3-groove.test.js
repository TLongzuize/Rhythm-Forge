import test from 'node:test';
import assert from 'node:assert/strict';
import { guideTransients, transientPeaks, transientRise } from '../src/v3/groove.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

test('short-window detector ignores DC, falling energy, silence and plateaus', () => {
  assert.equal(transientRise([9, 1, 0], [1, 1, 2]), 0);
  assert(transientRise([0, 1, 1], [0, 0, 0]) > 0);
  const rise = new Float32Array(120);
  rise[60] = 80;
  assert.deepEqual(transientPeaks(rise, 8), []);
  rise.fill(20);
  assert.deepEqual(transientPeaks(rise, 8), []);
  rise[60] = rise[61] = 80;
  const peaks = transientPeaks(rise, 8);
  assert.equal(peaks.length, 1);
  assert.equal(peaks[0].timeMs, 480);
});

test('retime a single mixed attack once, protecting rests, local pulse and holds', () => {
  const e = Object.freeze({ timeMs: 980 });
  const tryMove = (fields, targets = [1000], quiet = []) => {
    const source = fields ? { ...e, ...fields } : e;
    const row = { e: source, rank: 0.3 };
    const groups = [[row]];
    const trace = new Map([[source, {}]]);
    guideTransients(
      groups,
      [
        { timeMs: 1000, height: 2 },
        { timeMs: 1050, height: 4 }
      ],
      targets.map((targetMs) => ({ targetMs })),
      quiet,
      trace
    );
    assert.equal(groups[0].length, 1);
    assert.equal(trace.get(row.e), trace.get(source));
    return row.e.timeMs;
  };
  assert.equal(tryMove(), 1000);
  assert.equal(tryMove({ waveformEdge: true, confidence: 0.97 }), 980);
  assert.equal(tryMove({ waveformEdge: true, confidence: 0.3 }), 1000);
  assert.equal(tryMove(null, []), 980);
  assert.equal(tryMove(null, [980]), 980);
  assert.equal(tryMove(null, [1000], [{ startMs: 995, endMs: 1020 }]), 980);
  for (const key of ['holdEvidence', 'trackedSustain', 'tonalHoldEvidence'])
    assert.equal(tryMove({ [key]: true }), 980);
  assert.equal(tryMove({ timeMs: 990 }, [510]), 990);
  assert.equal(tryMove({ timeMs: 920 }), 920);
});

test('previous composition remains replayable and no new time is invented from an empty subdivision', () => {
  const sr = 22050;
  const pcm = Float32Array.from({ length: sr * 6 }, (_, i) => {
    const t = i / sr;
    return t < 1 || t > 5 ? 0 : 0.16 * Math.sin(2 * Math.PI * 330 * t) * Math.exp(-36 * (t % 0.25));
  });
  const a = analyzeV3(pcm, sr);
  const opts = { compositionRevision: 'intonation-1', seed: 1337, mode: 'balanced', densityScale: 1 };
  const past = generateV3Set(a, 'control', opts);
  const copy = structuredClone(a);
  delete copy.transients;
  assert.deepEqual(
    generateV3Set(copy, 'control', opts).map((r) => r.chart),
    past.map((r) => r.chart)
  );
  const current = generateV3Set(a, 'control', { ...opts, compositionRevision: 'groove-1' });
  for (const [i, { chart }] of current.entries()) {
    if (i < 2) assert.deepEqual(chart.notes, past[i].chart.notes);
    assert(chart.notes.length > 0);
    assert(chart.notes.every((n) => n.timeMs >= 970 && n.timeMs < 5050));
  }
});
