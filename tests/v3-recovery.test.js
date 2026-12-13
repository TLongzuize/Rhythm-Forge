import test from 'node:test';
import assert from 'node:assert/strict';
import { maskedAttacks, pulseDetails, simultaneousPitches, mergeRecoveries } from '../src/v3/recovery.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks } from '../scripts/onset-matching.mjs';

test('recovery needs a measured attack and adjacent beats on a locally supported subdivision', () => {
  const anchors = [0, 1, 2, 3, 5, 6, 7, 8].map((i) => ({ timeMs: i * 110, relative: 2, recurrence: true }));
  const weak = { timeMs: 447, relative: 1 };
  const spectral = [{ timeMs: 448, band: 2, confidence: 0.25 }];
  const all = [...anchors, weak].sort((a, b) => a.timeMs - b.timeMs);
  assert.deepEqual(
    maskedAttacks(all, spectral).map((e) => e.timeMs),
    [448]
  );
  assert.deepEqual(maskedAttacks(all, []), []);
  assert.deepEqual(maskedAttacks(anchors, spectral), []);
  assert.deepEqual(maskedAttacks(all.slice(0, 5), spectral), []);
  assert.deepEqual(maskedAttacks(all, [{ ...spectral[0], timeMs: 489 }]), []);
});

test('sparse pulse recovery uses measured time and requires both pulse parities', () => {
  const peaks = Array.from({ length: 13 }, (_, i) => ({
    timeMs: 200 * i,
    acousticRise: true,
    relative: i === 6 ? 1.15 : 3
  }));
  const events = [{ timeMs: 1204, confidence: 0.25, strength: 0.3, band: 1 }];
  assert.deepEqual(
    pulseDetails(peaks, events).map((e) => e.timeMs),
    [1204]
  );
  assert.deepEqual(
    pulseDetails(
      peaks.filter((_, i) => i % 2 === 0),
      events
    ),
    []
  );
  assert.deepEqual(pulseDetails(peaks.slice(6), events), []);
});

test('a new dyad must persist and must not be a single harmonic series', () => {
  const spectrum = (...indices) => {
    const frame = new Float32Array(120);
    for (const k of indices) frame[k] = 0.001;
    return frame;
  };
  const pair = (before, after, last = after) =>
    simultaneousPitches(
      {
        binHz: 10,
        at: (t) => (t < 100 ? spectrum(...before) : t > 160 ? spectrum(...last) : spectrum(...after))
      },
      100
    );
  assert(pair([], [22, 37]));
  assert(!pair([], [22, 44]));
  assert(!pair([22], [22, 37]));
  assert(!pair([], [22, 37], [22]));
  assert(!pair([], [11, 22, 33]));
});

test('a sustained or quiet event cannot be displaced by a pitch recovery', () => {
  const e = { timeMs: 420, phraseId: 0, confidence: 0.19, envelope: { timeMs: 404 } };
  const pitch = { timeMs: 400, recovery: 'tonal', phraseId: 0, strength: 0.53 };
  const times = (original, quiet = []) => {
    const groups = [[{ e: original }]];
    mergeRecoveries(groups, [pitch], quiet, true, 105);
    return groups[0].map((x) => x.e.timeMs);
  };
  assert.deepEqual(times(e), [400]);
  assert.deepEqual(times({ ...e, holdEvidence: { endTimeMs: 900 } }), [420]);
  assert.deepEqual(times(e, [{ startMs: 360, endMs: 410 }]), [420]);
  assert.deepEqual(times({ ...e, envelope: undefined }), [420]);
});

test('quiet alternating pitches on sustained accompaniment survive cloning and preserve contour playback', () => {
  const sr = 22050,
    pcm = new Float32Array(sr * 6);
  const times = [];
  for (let i = 0; i < pcm.length; i++) pcm[i] = 0.023 * Math.sin((2 * Math.PI * 220 * i) / sr);
  for (let j = 0; j < 13; j++) {
    const t = 480 + 400 * j;
    times.push(t);
    for (let i = 0; i < sr * 0.4; i++) {
      const phase = (2 * Math.PI * (j % 2 ? 330 : 275) * i) / sr;
      pcm[Math.round((t * sr) / 1000) + i] +=
        0.017 *
        Math.min(1, i / sr / 0.023, (0.4 - i / sr) / 0.018) *
        (Math.sin(phase) + 0.4 * Math.sin(2 * phase));
    }
  }
  const a = analyzeV3(pcm, sr);
  const scores = generateV3Set(a, 'Legato');
  const copy = generateV3Set(structuredClone(a), 'Legato', { traceEvents: true });
  const legacy = generateV3Set(a, 'Legato', { compositionRevision: 'contour-1' });
  const plain = structuredClone(a);
  delete plain.recoveries;
  const prior = generateV3Set(plain, 'Legato', { compositionRevision: 'contour-1' });
  for (const [i, { chart, diagnostics }] of scores.entries()) {
    assert.equal(chart.generator.compositionRevision, 'intonation-1');
    assert.equal(chart.generator.engine, 'rf-v3');
    assert.deepEqual(chart.notes, copy[i].chart.notes);
    assert.deepEqual(legacy[i].chart, prior[i].chart);
    const heads = [...new Set(chart.notes.map((n) => n.timeMs))];
    assert(compareAttacks(heads, times, 25).matched >= 11, chart.metadata.difficulty);
    assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
  }
});
