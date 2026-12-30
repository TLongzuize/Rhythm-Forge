import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set, V3_ENGINE_REVISION, V3_REPRISE_REVISION } from '../src/v3/engine.js';
import { lockStrikes, strikeReward } from '../src/v3/strike.js';

// Two layers enter 50 ms apart. Only one fits the Hard path.
function phrase() {
  const a = analyzeV3(new Float32Array(48000), 16000);
  a.quietRanges = [];
  a.events = [400, 800, 1200, 1250, 1600, 2000, 2400].map((timeMs, i) => ({
    timeMs,
    confidence: i === 3 ? 0.62 : 0.68,
    strength: i === 3 ? 0.6 : 0.68,
    band: i % 3,
    bandSpread: 0.1,
    coattack: 0,
    sustainEndMs: timeMs + 30,
  }));
  a.transients = [{ timeMs: 1250, height: 2.8 }];
  a.isolated = [{ timeMs: 1250, cleanTail: true }];
  return a;
}
const run = (a, opts = {}) => generateV3Set(a, 'Two layers', opts);
const heads = (c) => [...new Set(c.chart.notes.map((n) => n.timeMs))];

test('focus favors the clearer attack before lane planning and explains the winning path', () => {
  const input = phrase(),
    original = structuredClone(input);
  assert.equal(V3_REPRISE_REVISION, 'reprise-1');
  assert.equal(V3_ENGINE_REVISION, 'clarity-4');
  const old = run(input, { compositionRevision: V3_REPRISE_REVISION });
  const now = run(input);
  const traced = run(input, { traceEvents: true });
  for (const i of [2, 3]) {
    assert.deepEqual(heads(old[i]), [400, 800, 1200, 1600, 2000, 2400]);
    assert.deepEqual(heads(now[i]), [400, 800, 1250, 1600, 2000, 2400]);
    assert.equal(now[i].chart.generator.engine, 'rf-v3');
    assert.equal(now[i].chart.generator.compositionRevision, V3_ENGINE_REVISION);
    assert.deepEqual(traced[i].chart, now[i].chart);
    const cue = traced[i].diagnostics.lineage.find((e) => e.sourceMs === 1250);
    assert.ok(cue.strikeReward > 0);
    assert.equal(cue.finalMs, 1250);
  }
  assert.deepEqual(input, original);
  assert.deepEqual(
    run(input).map((r) => r.chart),
    now.map((r) => r.chart),
  );
  for (const opts of [
    {},
    { densityScale: 0.55 },
    { densityScale: 0.99 },
    { minConfidence: 0.2 },
    { mode: 'relax' },
    { mode: 'melodic' },
    { mode: 'beat' },
  ]) {
    const prior = run(input, { ...opts, compositionRevision: V3_REPRISE_REVISION });
    const next = run(input, opts);
    for (const [i, r] of next.entries())
      if (i < 2 || Object.keys(opts).length) assert.deepEqual(r.chart.notes, prior[i].chart.notes);
  }
});

test('a shoulder belongs to one transient and cannot displace a pitched entrance', () => {
  const a = phrase();
  const high = strikeReward(a, 1250);
  assert.equal(strikeReward(a, 1200), 0);
  assert.equal(strikeReward(a, 1280), 0);
  const other = { ...a, isolated: [{ timeMs: 1255 }] };
  assert.ok(strikeReward(other, 1250) < high);
  assert.equal(strikeReward({ ...a, transients: [] }, 1250), 0);
  a.events[2].tonalHoldEvidence = { endTimeMs: 1520 };
  assert.equal(strikeReward(a, 1250), 0);
  assert.ok(heads(run(a)[2]).includes(1200));
  const rejected = phrase();
  rejected.events[3].confidence = 0;
  assert.ok(!heads(run(rejected)[2]).includes(1250), 'confidence is checked before the extra reward');
});

const options = { mode: 'balanced', difficulty: 'hard', favorAttacks: true };
const tap = (timeMs, lane) => ({ timeMs, lane, type: 'tap' });
const latch = (notes, t, extra = {}) =>
  lockStrikes(
    {
      transients: [{ timeMs: t, height: 2.8 }],
      isolated: [{ timeMs: t }],
      events: [],
      ...extra,
    },
    notes,
    options,
    [],
    12,
  );

test('a clear attack may move a chord together but preserves holds, waveform edges, rests and repeated fingers', () => {
  const chord = [tap(600, 2), tap(950, 0), tap(950, 1), tap(1200, 3)];
  const shifted = latch(chord, 1000);
  assert.deepEqual(
    shifted.map((n) => n.timeMs),
    [600, 974, 974, 1200],
  );
  assert.deepEqual(
    shifted.map((n) => n.lane),
    [2, 0, 1, 3],
  );
  assert.equal(latch(chord, 1000, { isolated: [] }), chord);
  for (const extra of [
    { quietRanges: [{ startMs: 980, endMs: 1100 }] },
    { lines: { sustained: [{ startMs: 925, endMs: 1001 }] } },
    { events: [{ timeMs: 950, waveformEdge: true, confidence: 0.9 }] },
    { pulseCues: [{ targetMs: 951 }] },
  ])
    assert.equal(latch(chord, 1000, extra), chord);
  const hold = chord.map((n, i) => (i === 2 ? { ...n, type: 'hold', endTimeMs: 1130 } : n));
  assert.equal(latch(hold, 1000), hold);
  const repeat = [tap(600, 2), tap(950, 1), tap(1160, 1)];
  assert.equal(latch(repeat, 1000), repeat);
  assert.deepEqual(
    chord.map((n) => n.timeMs),
    [600, 950, 950, 1200],
  );
});

test('a three-hop correction cannot bring a nineteenth key into a closed second', () => {
  const roll = [tap(0, 2)];
  for (let i = 0; i < 10; i++) {
    const t = 200 + 113 * i,
      k = (i % 2) * 2;
    roll.push(tap(t, k), tap(t, k + 1));
  }
  assert.equal(latch(roll, 240), roll);
  assert.equal(latch(roll.slice(0, -2), 240)[1].timeMs, 224);
});
