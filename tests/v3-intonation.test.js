import test from 'node:test';
import assert from 'node:assert/strict';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { guideLines } from '../src/v3/intonation.js';
import { matchAttacks } from '../scripts/onset-matching.mjs';

function bentTone(rate, accents) {
  const pcm = new Float32Array(6 * rate);
  let phase = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * 450 * (1 + 0.05 * Math.sin(11 * Math.PI * t))) / rate;
    for (let h = 1; h <= 7; h++) pcm[i] += Math.sin(h * phase) / h;
    pcm[i] *= 0.05 * (1 + 0.16 * Math.sin(8 * Math.PI * t));
  }
  for (const ms of accents) {
    const first = Math.round((rate * ms) / 1000);
    for (let i = 0; i < rate * 0.16; i++) {
      const t = i / rate;
      pcm[first + i] += 0.085 * Math.sin(2 * Math.PI * 751 * t) * Math.exp(-31 * t);
    }
  }
  return pcm;
}

test('a moving harmonic series with tremolo stays one sound at every density', () => {
  for (const rate of [16000, 22050, 44100]) {
    const analysis = analyzeV3(bentTone(rate, []), rate);
    for (const densityScale of [0.55, 1, 1.45]) {
      const set = generateV3Set(analysis, 'Bend', { densityScale });
      for (const { chart } of set) {
        assert.equal(chart.generator.compositionRevision, 'intonation-1');
        assert(
          !chart.notes.some((n) => n.timeMs > 100 && n.timeMs < 5900),
          rate + ' ' + chart.metadata.difficulty
        );
      }
    }
  }
});

test('separate attacks interrupt the bend mask and survive on the real chart', () => {
  const targets = [1450, 2823, 4320];
  const analysis = analyzeV3(bentTone(22050, targets), 22050);
  const snapshot = structuredClone(analysis);
  const sets = [false, true].map((traceEvents) => generateV3Set(analysis, 'Bend', { traceEvents }));
  for (const [i, { chart, diagnostics }] of sets[0].entries()) {
    assert.deepEqual(chart, sets[1][i].chart);
    if (i >= 2)
      assert.equal(matchAttacks([...new Set(chart.notes.map((n) => n.timeMs))], targets, 25).length, 3);
    assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
  }
  assert.deepEqual(analysis, snapshot);
  delete snapshot.lines;
  const run = (a) => generateV3Set(a, 'Old', { compositionRevision: 'pulse-1' }).map((x) => x.chart);
  assert.deepEqual(run(analysis), run(snapshot));
});

test('one cue confirms one onset, respects silence and keeps an accurate hold start', () => {
  const held = { timeMs: 110, phraseId: 0, trackedSustain: { state: 'release', endTimeMs: 444 } };
  const rows = [[{ e: held }, { e: { timeMs: 118, phraseId: 0 } }, { e: { timeMs: 650, phraseId: 0 } }]];
  const cues = [103, 320, 532].map((timeMs) => ({
    timeMs,
    level: 3,
    register: 440,
    phraseId: 0,
    strength: 0.5
  }));
  const data = { ranges: [{ startMs: 0, endMs: 600 }], cues };
  guideLines(rows, data, [{ startMs: 270, endMs: 410 }]);
  assert.deepEqual(
    rows[0].map((x) => x.e.timeMs),
    [110, 532, 650]
  );
  assert.equal(rows[0][0].e.register, 440);
  assert.equal(rows[0][0].e.trackedSustain.endTimeMs, 444);
  assert.equal(held.register, undefined);
});
