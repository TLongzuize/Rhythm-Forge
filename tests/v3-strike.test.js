import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockStrikes } from '../src/v3/strike.js';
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
