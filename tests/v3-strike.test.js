import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockStrikes, refineStrikes, recoverSubdivisions } from '../src/v3/strike.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeV3 } from '../src/v3/timeline.js';

const options = { mode: 'balanced', difficulty: 'hard' };
const tap = (timeMs, lane) => ({ type: 'tap', id: timeMs + '-' + lane, timeMs, lane });
const hold = (start, endTimeMs, lane) => ({ ...tap(start, lane), type: 'hold', endTimeMs });
const peaks = (...times) => ({ transients: times.map((timeMs) => ({ timeMs, height: 2 })) });
const pair = [tap(600, 0), tap(810, 2), tap(810, 3), tap(960, 0)];

test('lock a tap chord as one gesture and attribute the exact old keys', () => {
  const original = structuredClone(pair);
  for (const target of [781.2, 841.6]) {
    const edits = [];
    const now = lockStrikes(peaks(target), pair, options, edits);
    assert.deepEqual(
      now.map((n) => n.timeMs),
      [600, Math.round(target), Math.round(target), 960],
    );
    assert.deepEqual(
      now.map((n) => n.lane),
      [0, 2, 3, 0],
    );
    assert.deepEqual(edits, [{ note: now[1], drop: pair.slice(1, 3), strike: true }]);
    assert.equal(now[0], pair[0]);
    assert.deepEqual(pair, original);
  }
});

test('do not move across rests, trusted attacks, finger conflicts, bends or LN releases', () => {
  for (const extra of [
    { quietRanges: [{ startMs: 610, endMs: 750 }] },
    { lines: { sustained: [{ startMs: 800, endMs: 945 }] } },
    { events: [{ timeMs: 812, waveformEdge: true, confidence: 0.8 }] },
    { pulseCues: [{ targetMs: 807 }] },
    peaks(803),
    peaks(850 + 3),
  ]) {
    assert.equal(lockStrikes({ ...peaks(840), ...extra }, pair, options), pair);
  }
  for (const notes of [
    [tap(600, 0), hold(810, 890, 2), tap(810, 3), tap(960, 0)],
    [tap(600, 0), tap(810, 2), tap(1020, 2)],
    [tap(600, 0), tap(810, 2), tap(900, 1)],
    [tap(100, 0), tap(810, 2), tap(960, 0)],
    [hold(50, 750, 2), tap(600, 0), tap(810, 2), tap(960, 1)],
  ]) {
    const target = notes[0].type === 'hold' ? 790 : 840;
    assert.equal(lockStrikes(peaks(target), notes, options), notes);
  }
});

test('protect lower levels, lighter modes and custom confidence', () => {
  for (const control of [
    { difficulty: 'easy' },
    { difficulty: 'normal' },
    { densityScale: 0.8 },
    { mode: 'melodic' },
    { mode: 'relax' },
    { mode: 'beat' },
    { minConfidence: 0.2 },
  ])
    assert.equal(lockStrikes(peaks(790), pair, { ...options, ...control }), pair);
});

test('prior default stays available, diagnostics and recovery order are reproducible', () => {
  const sr = 22050;
  const pcm = Float32Array.from(
    { length: sr * 5 },
    (_, i) => 0.23 * Math.sin(i * 0.3) * Math.exp(-((i / sr) % 0.125) * 30),
  );
  const a = analyzeV3(pcm, sr);
  const old = () => generateV3Set(a, 'Tap', { compositionRevision: 'accent-1' }).map((r) => r.chart);
  const before = old();
  const now = generateV3Set(a, 'Tap', {compositionRevision: 'strike-2'}).map((r) => r.chart);
  assert.deepEqual(old(), before);
  assert.deepEqual(
    generateV3Set(a, 'Tap', { compositionRevision: 'strike-2', traceEvents: true }).map((r) => r.chart),
    now,
  );
  for (const [i, c] of now.entries()) {
    assert.equal(c.generator.compositionRevision, 'strike-2');
    assert.equal(before[i].generator.compositionRevision, 'accent-1');
    if (i < 2) assert.deepEqual(c.notes, before[i].notes);
    assert.deepEqual(
      c.notes.map((n) => [n.id, n.lane, n.type]),
      before[i].notes.map((n) => [n.id, n.lane, n.type]),
    );
  }
});

test('the bounded pass keeps both sides of a chord within twelve ms and checks the new gap', () => {
  for (const [peak, final] of [[780,798], [840,822], [800,800]]) {
    const out = lockStrikes(peaks(peak), pair, options, [], 12);
    assert.deepEqual(out.map(n => n.timeMs), [600, final, final, 960]);
    assert.deepEqual(out.map(n => n.lane), [0, 2, 3, 0]);
  }
  const tight = [tap(746, 0), tap(810, 2), tap(975, 1)];
  assert.equal(lockStrikes(peaks(842), tight, options, [], 12), tight);
  assert.equal(lockStrikes(peaks(842), tight, options, [], 42)[1].timeMs, 842);
});

const finalOptions = { ...options, favorAttacks: true };
const paired = (a, b) => ({ ...peaks(a), contrasts: [{ timeMs: b }] });

test('clarity-3 centres whole chords on agreeing clocks, bounded to three hops in either direction', () => {
  const original = structuredClone(pair);
  for (const [a, b, expected] of [[804, 802, 803], [824, 820, 822], [762, 764, 786], [858, 856, 834]]) {
    const edits = [];
    const result = refineStrikes(paired(a, b), pair, finalOptions, edits);
    assert.deepEqual(result.map(n => n.timeMs), [600, expected, expected, 960]);
    assert.deepEqual(result.map(n => n.lane), [0, 2, 3, 0]);
    assert.deepEqual(edits, [{ note: result[1], drop: pair.slice(1, 3), strike: true }]);
    assert.deepEqual(pair, original);
  }
});

test('refinement leaves ambiguous clocks, measured edges, pulses, rests and sustain evidence intact', () => {
  const hit = paired(830, 830);
  for (const timeline of [
    peaks(830), { contrasts: hit.contrasts }, paired(814, 814), paired(859, 859), paired(830, 835),
    { ...hit, contrasts: [{ timeMs: 809 }, { timeMs: 830 }] },
    { ...hit, pulseCues: [{ targetMs: 810 }] },
    { ...paired(804, 802), events: [{ timeMs: 810, envelope: { acousticRise: true, timeMs: 808 } }] },
    { ...hit, quietRanges: [{ startMs: 920, endMs: 930 }] },
    { ...hit, lines: { sustained: [{ startMs: 700, endMs: 820 }] } },
    ...['waveformEdge', 'trackedSustain', 'tonalHoldEvidence'].map(key => ({
      ...hit, events: [{ timeMs: 802, [key]: true }, { timeMs: 810 }]
    }))
  ]) assert.equal(refineStrikes(timeline, pair, finalOptions), pair);
  for (const extra of [{ favorAttacks: false }, { mode: 'relax' }, { difficulty: 'normal' },
    { minConfidence: 0.2 }, { densityScale: 0.9 }])
    assert.equal(refineStrikes(hit, pair, { ...finalOptions, ...extra }), pair);
});

test('refinement checks all chord fingers and releases on other lanes, including a distant hold head', () => {
  const hit = paired(830, 830);
  for (const notes of [
    [hold(100, 900, 1), ...pair],
    [tap(600, 0), hold(810, 1080, 2), tap(810, 3), tap(960, 0)],
    [...pair.slice(0, 3), tap(1020, 3)],
    [...pair.slice(0, 3), tap(900, 0)]
  ]) assert.equal(refineStrikes(hit, notes, finalOptions), notes);
});

test('subdivision recovery enforces the 80 ms tap and LN release margins', () => {
  const subdivisionOptions = { ...options, favorAttacks: true };
  const evidence = {
    events: [{ timeMs: 1000, confidence: 0.2 }],
    transients: [{ timeMs: 1000, height: 2 }],
    contrasts: [{ timeMs: 1000, strong: false, height: 2 }],
  };

  const tight = [tap(920, 0), tap(1070, 2)];
  const rejectedEdits = [];
  assert.equal(recoverSubdivisions(evidence, tight, subdivisionOptions, rejectedEdits), tight);
  assert.deepEqual(rejectedEdits, []);

  const clear = [tap(720, 0), tap(1280, 2)];
  const acceptedEdits = [];
  const recovered = recoverSubdivisions(evidence, clear, subdivisionOptions, acceptedEdits);
  assert.deepEqual(recovered.map(note => note.timeMs), [720, 1000, 1280]);
  assert.equal(acceptedEdits.length, 1);
  assert.equal(acceptedEdits[0].subdivision, true);

  for (let lane = 0; lane < 4; lane++) {
    for (const endTimeMs of [1070, 1080]) {
      const notes = [
        hold(500, endTimeMs, lane),
        tap(720, (lane + 1) % 4),
        tap(1280, (lane + 2) % 4),
      ];
      const edits = [];
      assert.equal(recoverSubdivisions(evidence, notes, subdivisionOptions, edits), notes);
      assert.deepEqual(edits, []);
    }
  }
});
