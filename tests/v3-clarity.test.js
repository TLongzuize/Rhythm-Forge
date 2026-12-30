import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastPeaks, transientPeaks } from '../src/v3/groove.js';
import { clarifyStrikes, recoverSubdivisions } from '../src/v3/strike.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set, V3_ENGINE_REVISION, V3_FOCUS_REVISION } from '../src/v3/engine.js';

const tap = (timeMs, lane) => ({ timeMs, lane, type: 'tap' });
const peak = (timeMs, strong = true, height = 2) => ({ timeMs, strong, height });
const options = { difficulty: 'hard', favorAttacks: true };
const adjust = (notes, contrasts, other = {}, edits) =>
  clarifyStrikes({ contrasts, ...other }, notes, options, edits);
const times = (notes) => notes.map((n) => n.timeMs);

test('contrast measures a local rise between two frames, rejecting silence and ringing shoulders', () => {
  const curve = new Float32Array(200).fill(10);
  curve[51] = 34;
  curve[101] = 21;
  curve[148] = 27;
  curve[151] = 32;
  const found = contrastPeaks(curve, 8);
  assert.deepEqual(
    found.map((p) => [p.timeMs, p.strong]),
    [
      [400, true],
      [800, false],
    ],
  );
  curve.fill(0);
  curve[51] = 34;
  assert.deepEqual(contrastPeaks(curve, 8), []);
});

test('an even gap is silent unless supported by measured contrast and a second rise', () => {
  const notes = [tap(602, 3), tap(700, 0), tap(903, 0), tap(1000, 3)];
  const weak = [peak(802, false)];
  const backed = { transients: [peak(795)] };
  assert.equal(adjust(notes, [], backed), notes);
  assert.equal(adjust(notes, weak), notes);
  assert.equal(adjust(notes, [peak(782, false)], { transients: [peak(784)] }), notes);
  assert.equal(adjust(notes, weak, { transients: [peak(785)] }), notes);
  const next = adjust(notes, weak, backed);
  assert.deepEqual(times(next), [602, 700, 802, 903, 1000]);
  assert.notEqual(next[2].lane, 0);
  assert.deepEqual(
    next.filter((n) => n.timeMs !== 802),
    notes,
  );
  assert.equal(
    clarifyStrikes({ contrasts: weak, ...backed }, notes, { ...options, favorAttacks: false }),
    notes,
  );
});

test('strong offbeats keep measured time, preserve releases and never bridge a structural rest', () => {
  const notes = [tap(450, 0), tap(700, 1), tap(1070, 2)];
  const strong = [peak(813.8)];
  assert.deepEqual(times(adjust(notes, strong)), [450, 700, 814, 1070]);
  const spans = [{ startMs: 834, endMs: 920 }];
  assert.equal(adjust(notes, strong, { quietRanges: spans }), notes);
  assert.equal(adjust(notes, strong, { lines: { sustained: spans } }), notes);
  const long = [tap(500, 1), tap(1100, 2)];
  assert.equal(adjust(long, strong), long);
  const hold = [{ timeMs: 150, lane: 3, type: 'hold', endTimeMs: 861 }, ...notes];
  assert.equal(adjust(hold, strong), hold);
});

test('the winning attack moves an entire tap chord or leaves every finger in place', () => {
  const notes = [tap(500, 3), tap(700, 1), tap(700, 2), tap(885, 0)];
  const choice = [peak(733)];
  const edits = [];
  const next = adjust(notes, choice, {}, edits);
  assert.deepEqual(times(next), [500, 733, 733, 885]);
  assert.deepEqual(
    next.map((n) => n.lane),
    [3, 1, 2, 0],
  );
  assert.deepEqual(edits[0].drop, notes.slice(1, 3));
  assert.equal(edits[0].contrast, true);
  assert.equal(adjust(notes, [peak(716)]), notes);
  assert.equal(adjust(notes, [peak(757)]), notes);
  for (const other of [
    { events: [{ timeMs: 699, waveformEdge: true }] },
    { pulseCues: [{ targetMs: 700 }] },
    { transients: [peak(690)] },
  ]) {
    assert.equal(adjust(notes, choice, other), notes);
  }
  const same = [...notes.slice(0, 3), tap(915, 2)];
  assert.equal(adjust(same, choice), same);
  const held = [notes[0], { ...notes[1], type: 'hold', endTimeMs: 1250 }, ...notes.slice(2)];
  assert.equal(adjust(held, choice), held);
});

test('one intervention per closed second, with deterministic priority and a hard 18-key ceiling', () => {
  const notes = [500, 900, 1500, 1900].map((t, i) => tap(t, i));
  const choices = [peak(700), peak(1700, true, 3)];
  assert.deepEqual(times(adjust(notes, choices)), [500, 900, 1500, 1700, 1900]);
  assert.deepEqual(times(adjust(notes, [peak(700), peak(1701)])), [500, 700, 900, 1500, 1701, 1900]);
  const full = Array.from({ length: 9 }, (_, i) => [tap(100 + i * 90, 0), tap(100 + i * 90, 1)]).flat();
  full.pop();
  full.push(tap(1100, 2));
  assert.equal(adjust(full.slice(1), [peak(945)]).length, 18);
  assert.equal(adjust(full, [peak(945)]), full);
});

test('explicit focus charts, simpler levels and protected settings survive the new default', () => {
  assert.equal(V3_FOCUS_REVISION, 'focus-1');
  assert.equal(V3_ENGINE_REVISION, 'clarity-4');
  const input = analyzeV3(new Float32Array(48000), 16000);
  input.quietRanges = [];
  input.events = [400, 800, 1200, 1600, 2000, 2400].map((timeMs, i) => ({
    timeMs,
    confidence: 0.78,
    strength: 0.78,
    band: i % 3,
    bandSpread: 0.1,
    coattack: 0,
    sustainEndMs: timeMs + 30,
  }));
  input.contrasts = [peak(995.6)];
  const original = structuredClone(input);
  for (const opts of [
    {},
    { mode: 'technical' },
    { mode: 'beat' },
    { mode: 'melodic' },
    { mode: 'relax' },
    { minConfidence: 0.15 },
    { densityScale: 0.99 },
    { densityScale: 0.55 },
    { densityScale: 1.45 },
  ]) {
    const old = generateV3Set(input, 'Crossing', { ...opts, compositionRevision: V3_FOCUS_REVISION });
    const now = generateV3Set(input, 'Crossing', opts);
    const traced = generateV3Set(input, 'Crossing', { ...opts, traceEvents: true });
    for (const [i, r] of now.entries()) {
      assert.deepEqual(r.chart, traced[i].chart);
      const protectedSetting =
        i < 2 || (opts.mode && opts.mode !== 'technical') || opts.minConfidence || opts.densityScale < 1;
      if (protectedSetting) assert.deepEqual(r.chart.notes, old[i].chart.notes);
      else {
        assert(!times(old[i].chart.notes).includes(996));
        assert(times(r.chart.notes).includes(996));
        assert(traced[i].diagnostics.lineage.some((e) => e.id === 'clarity-996' && e.finalMs === 996));
      }
    }
  }
  assert.deepEqual(input, original);
});

test('short attacks need matching peaks and a clean decay on both analysis clocks', () => {
  const rise = new Float32Array(96).fill(15);
  const contrast = new Float32Array(96).fill(10);
  rise[48] = 30;
  contrast[49] = 25;
  const detected = () => transientPeaks(rise, 8, [], contrast).some(p => p.short);
  assert.equal(detected(), true);
  contrast[53] = 15;
  assert.equal(detected(), false, 'ringing contrast');
  contrast[53] = 10;
  rise[51] = 22;
  assert.equal(detected(), false, 'ringing transient');
  rise[51] = 15;
  contrast[49] = 10;
  contrast[50] = 25;
  assert.equal(detected(), false, 'different attacks');
});

test('a short tap is lower priority than clarity-1 and cannot retime a key or fill a rest', () => {
  const notes = [500, 900, 1500, 1900].map((t, i) => tap(t, i));
  const fill = (t, more = {}) => clarifyStrikes({
    transients: [{ timeMs: t, short: true, height: 5 }], ...more,
  }, notes, { ...options, shortAttacks: true });
  assert.deepEqual(times(fill(660)), [500, 660, 900, 1500, 1900]);
  assert.equal(fill(860), notes);
  assert.equal(fill(1200), notes);
  assert.equal(fill(660, { quietRanges: [{ startMs: 650, endMs: 700 }] }), notes);
  assert.deepEqual(times(fill(760, { contrasts: [peak(1650)] })), [500, 900, 1500, 1650, 1900]);
  assert.equal(adjust(notes, [], { transients: [{ timeMs: 660, short: true, height: 5 }] }), notes);
});

test('clarity-3 refines after voicing, while explicit clarity-2 preserves the same taps and trace', () => {
  const input = analyzeV3(new Float32Array(48000), 16000);
  input.quietRanges = [];
  input.events = [400, 800, 1200, 1600, 2000, 2400].map((timeMs, i) => ({
    timeMs, confidence: 0.78, strength: 0.78, band: i % 3, bandSpread: 0.1,
    coattack: 0, sustainEndMs: timeMs + 30,
  }));
  input.transients = [peak(806)];
  input.contrasts = [peak(808)];
  const generate = (opts) => generateV3Set(input, 'Two clocks', { compositionRevision: 'clarity-3', ...opts });
  const old = generate({ compositionRevision: 'clarity-2' });
  const current = generate({});
  const traced = generate({ traceEvents: true });
  for (const [i, { chart }] of current.entries()) {
    assert.deepEqual(chart, traced[i].chart);
    const before = old[i].chart.notes;
    if (i < 2) assert.deepEqual(chart.notes, before);
    else {
      assert(times(before).includes(800));
      assert.deepEqual(chart.notes, before.map(n => n.timeMs === 800 ? { ...n, timeMs: 807 } : n));
      assert(traced[i].diagnostics.lineage.some(e =>
        e.id === 'strike-807' && e.sourceMs === 800 && e.finalMs === 807));
    }
  }
  assert.deepEqual(generate({ compositionRevision: 'clarity-2' }).map(x => x.chart), old.map(x => x.chart));
});

const fillBeat = (notes, at, more = {}, edits) => recoverSubdivisions({
  events: [{ timeMs: at, confidence: 0.2 }], transients: [peak(at)], contrasts: [peak(at + 3, false)], ...more
}, notes, options, edits);

test('measured half and third subdivisions preserve the voicing and never snap to a grid', () => {
  const notes = [500, 860, 1080].map((t, i) => tap(t, i));
  for (const t of [620.6, 681.8, 739.1]) {
    const edits = [];
    const next = fillBeat(notes, t, {}, edits);
    assert.deepEqual(times(next), [500, Math.round(t), 860, 1080]);
    assert.deepEqual(next.filter(n => n !== edits[0].note), notes);
    assert(edits[0].subdivision && edits[0].inserted);
    assert.notEqual(next[1].lane, notes[0].lane);
  }
  assert.deepEqual(times(notes), [500, 860, 1080]);
  const spectral = { timeMs: 681, confidence: 0.24, spectralOnly: true };
  const isolated = [peak(680)];
  assert.deepEqual(times(fillBeat(notes, 680, { events: [spectral], isolated })), [500, 680, 860, 1080]);
  for (const extra of [
    { events: [] }, { transients: [] }, { contrasts: [] }, { events: [{ timeMs: 697, confidence: 0.2 }] },
    { events: [{ timeMs: 681, confidence: 0.02 }] },
    { events: [{ timeMs: 681, confidence: 0.24, spectralOnly: true }] },
    { contrasts: [peak(671)] }, { quietRanges: [{ startMs: 505, endMs: 560 }] },
    { lines: { sustained: [{ startMs: 730, endMs: 750 }] } }
  ]) assert.equal(fillBeat(notes, 680, extra), notes);
  for (const t of [380, 580, 650, 930, 1270]) assert.equal(fillBeat(notes, t), notes);
  assert.equal(recoverSubdivisions({
    events: [peak(680)], transients: [peak(680)], contrasts: [peak(680)]
  }, notes, { ...options, favorAttacks: false }), notes);
});

test('subdivisions keep the full rest, finger and release margins, including closed seconds', () => {
  const short = [500, 658].map((t, i) => tap(t, i));
  const rest = [500, 1100].map((t, i) => tap(t, i));
  const hold = { ...tap(100, 3), type: 'hold', endTimeMs: 760 };
  const held = [hold, tap(500, 0), tap(860, 1)];
  assert.equal(fillBeat(short, 579), short);
  assert.equal(fillBeat(rest, 800), rest);
  assert.equal(fillBeat(held, 680), held);
  const notes = [500, 860, 1500, 1860].map((t, i) => tap(t, i));
  const pulses = [680, 1680].map(timeMs => ({ ...peak(timeMs), confidence: 0.2 }));
  assert.deepEqual(times(recoverSubdivisions({
    events: pulses, transients: pulses, contrasts: pulses
  }, notes, options)), [500, 680, 860, 1500, 1860]);
});

test('clarity-4 fills a skipped third after clarity-3 and keeps old charts and trace reproducible', () => {
  const input = analyzeV3(new Float32Array(48000), 16000);
  input.quietRanges = [];
  input.events = [400, 800, 935, 1200, 1600, 2000, 2400].map((timeMs, i) => ({
    timeMs, confidence: timeMs === 935 ? 0.12 : 0.78, strength: timeMs === 935 ? 0.08 : 0.78,
    band: i % 3, bandSpread: 0.1, coattack: 0, sustainEndMs: timeMs + 30,
  }));
  input.transients = [peak(934)];
  input.contrasts = [peak(936, false)];
  for (const opts of [{}, { mode: 'technical' }, { densityScale: 1.45 }, { densityScale: 0.99 },
    { mode: 'beat' }, { minConfidence: 0.2 }]) {
    const make = more => generateV3Set(input, 'Third', { ...opts, ...more });
    const before = make({ compositionRevision: 'clarity-3' });
    const next = make({});
    const traced = make({ traceEvents: true });
    for (const [i, { chart }] of next.entries()) {
      assert.deepEqual(chart, traced[i].chart);
      const previous = before[i].chart.notes;
      if (i < 2 || opts.mode === 'beat' || opts.densityScale < 1 || opts.minConfidence) {
        assert.deepEqual(chart.notes, previous);
      } else {
        assert(!times(previous).includes(934));
        assert(times(chart.notes).includes(934));
        if (!opts.densityScale) assert.deepEqual(chart.notes.filter(n => n.timeMs !== 934), previous);
        assert(traced[i].diagnostics.lineage.some(e => e.id === 'subdivision-934' && e.finalMs === 934));
      }
    }
  }
});
