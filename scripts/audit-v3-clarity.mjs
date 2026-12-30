// Re-score stored charts. This does not run a decoder, generator or game.
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import {
  clarityRuns,
  controls,
  reserve,
  study,
  transfer,
  engines,
  levels,
  numeric,
  root,
  references,
} from './v3-audio-set.mjs';
import {
  agreement,
  changes,
  evaluate,
  geometry,
  pct,
  pool,
  shape,
  summarize,
} from './v3-clarity-metrics.mjs';

const {
  values: { dir, out, native, reserved, verify, short, refine, subdivide },
} = parseArgs({
  options: {
    subdivide: { type: 'boolean' },
    refine: { type: 'boolean' },
    short: { type: 'boolean' },
    native: { type: 'boolean' },
    reserved: { type: 'boolean' },
    verify: { type: 'boolean' },
    dir: { type: 'string' },
    out: { type: 'string' },
  },
});
const choice = { short, refine, subdivide };
assert([short, refine, subdivide, native].filter(Boolean).length <= 1, 'Choose only one comparison');
const index = clarityRuns.findIndex(run => choice[run.key]);
const runs = clarityRuns.slice(0, index + 1);
const group = native ? (reserved ? 'transfer' : 'development') : reserved ? 'reserve' : 'controls';
const songs = { development: study, transfer, reserve, controls }[group];
const base = dir ?? join(root, runs.at(-1)?.key ?? (native ? 'native' : 'reference'));
const backends = native ? engines : ['ff'];
const versions = native
  ? ['legacy', 'oldFocus', 'nativeFocus', 'clarity']
  : ['v1', 'v2', 'reprise-1', 'focus-1', 'clarity-1'];
versions.push(...runs.map(run => run.revision));
const pcmBaselines = versions.slice(2, -1);
const [prior, candidate] = versions.slice(-2);
const checks = [],
  rows = [],
  windows = [],
  snippets = [],
  comparisons = [],
  progression = [],
  modifications = [];
const pools = new Map(versions.map((v) => [v, []]));
const check = (ok, message) => {
  if (!ok) checks.push(message);
};
const scoreChange = (before, after, label) => {
  for (const name of ['fluxF1', 'networkF1'])
    check(
      after[name] >= before[name] - 1,
      label + ' ' + name + ' ' + (after[name] - before[name]).toFixed(4) + ' pp',
    );
};
const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
function pairStats(arr) {
  return {
    headF1: pct(2 * sum(arr, 'sameHeads'), sum(arr, 'headSum')),
    keyF1: pct(2 * sum(arr, 'sameKeys'), sum(arr, 'keySum')),
  };
}
for (const song of songs) {
  const { windows: cuts, excerpt } = references(song);
  const record = backends.map((e) => numeric(native ? join(base, e) : base, song));
  const shapes = {};
  for (const [i, backend] of backends.entries()) {
    const data = record[i];
    if (native) assert.equal(data.engine, backend);
    if (runs.length) {
      const earlier = runs.map(run => numeric(join(root, run.folder), song).sets);
      data.sets = Object.assign({}, ...earlier, { [candidate]: data.sets[candidate] });
    }
    const byRevision = {};
    shapes[backend] = byRevision;
    for (const version of versions) {
      const charts = data.sets[version];
      assert.equal(charts.length, 4);
      const shift = native
        ? version === 'legacy' || version === 'oldFocus'
          ? data.base.shift
          : data.shift
        : 0;
      const set = charts.map((c) => shape(c, shift));
      byRevision[version] = set;
      const [hard, expert] = set.slice(2);
      const pair = agreement(hard, expert);
      progression.push({ song, backend, version, ...pair, ...pairStats([pair]) });
    }
    for (const [j, level] of levels.entries()) {
      const current = {},
        excerpts = {};
      const edit = changes(byRevision[prior][j], byRevision[candidate][j]);
      if (short || subdivide) assert.equal(edit.moved.length, 0, 'Preserve every existing gesture');
      if (subdivide) {
        const chart = byRevision[candidate][j];
        const times = [...edit.added];
        assert(times.every((t, i) => !i || t - times[i - 1] > 1000));
        for (const t of times) {
          const k = chart.heads.indexOf(t);
          const a = t - chart.heads[k - 1], b = chart.heads[k + 1] - t;
          assert(a >= 80 && b >= 80 && a + b < 600);
          assert(Math.min(Math.abs(a - b), Math.abs(2 * a - b), Math.abs(a - 2 * b)) <= 16);
          assert(!chart.keys.some(([, , end]) => end && Math.abs(t - end) <= 80));
        }
      }
      if (refine) {
        assert.equal(edit.added.size, 0);
        assert(edit.moved.every(([a, b]) => Math.abs(b - a) <= 24));
        const fingers = chart => chart.keys.map(([, lane, end]) => [lane, end]);
        assert.deepEqual(fingers(byRevision[prior][j]), fingers(byRevision[candidate][j]));
      }
      if (j < 2) assert.deepEqual(data.sets[prior][j], data.sets[candidate][j]);
      for (const version of versions) {
        const chart = byRevision[version][j];
        const meta = { song, backend, level, version };
        const added = version === candidate ? edit.added : undefined;
        const scores = cuts.map((cut) => {
          const result = evaluate(chart.heads, cut, added);
          if (out) windows.push({ ...meta, start: cut.start, ...summarize(result) });
          return result;
        });
        const whole = pool(scores);
        if (j >= 2) pools.get(version).push(whole);
        const row = { ...meta, ...summarize(whole), ...geometry(chart) };
        rows.push(row);
        current[version] = row;
        if (excerpt) {
          const snippet = { ...meta, ...summarize(evaluate(chart.heads, excerpt, added)) };
          snippets.push(snippet);
          excerpts[version] = snippet;
        }
      }
      if (j < 2) continue;
      const name = [song, backend, level].join('/');
      const before = current[prior],
        after = current[candidate];
      const added = edit.added.size,
        moved = edit.moved.length;
      modifications.push({
        song,
        backend,
        level,
        added,
        moved,
        addedTimes: [...edit.added],
        shifts: edit.moved,
      });
      check(after.closedPeak <= 18 && after.closedPeak <= before.closedPeak + 1, name + ' peak');
      for (const k of ['jacks', 'rests', 'holds', 'chords'])
        check(after[k] === before[k] || (k === 'jacks' && after[k] < before[k]), name + ' ' + k);
      const baselines = native ? ['legacy', 'oldFocus', 'nativeFocus'] : pcmBaselines;
      for (const b of baselines) {
        scoreChange(current[b], after, name + ' ' + b + ' -> ' + candidate);
        if (excerpt) check(excerpts[candidate].hit >= excerpts[b].hit, name + ' excerpt vs ' + b);
      }
      if (native) scoreChange(current.oldFocus, before, name + ' decoder only');
    }
  }
  if (native)
    for (const version of versions)
      for (const [j, level] of levels.entries()) {
        for (const [i, a] of backends.entries())
          for (const b of backends.slice(i + 1)) {
            const pair = agreement(shapes[a][version][j], shapes[b][version][j]);
            comparisons.push({ song, version, level, a, b, ...pair, ...pairStats([pair]) });
          }
      }
}
const totals = {};
for (const [version, parts] of pools) {
  const row = summarize(pool(parts));
  totals[version] = row;
  if (native)
    Object.assign(
      row,
      pairStats(comparisons.filter((c) => c.version === version && levels.indexOf(c.level) >= 2)),
    );
}
const before = totals[prior],
  after = totals[candidate];
const added = sum(modifications, 'added'),
  moved = sum(modifications, 'moved');
assert.equal(after.heads - before.heads, added);
for (const k of ['flux', 'network']) {
  const f = k + 'F1';
  if (native) {
    for (const b of ['legacy', 'oldFocus'])
      for (const v of [prior, candidate])
        check(totals[v][f] >= totals[b][f] - 0.25, b + ' -> ' + v + ' ' + f);
  } else {
    for (const b of pcmBaselines)
      check(
        reserved ? after[f] >= totals[b][f] - 0.25 : after[f] > totals[b][f],
        b + ' -> ' + candidate + ' ' + f,
      );
    if (!reserved) check(after[k + '25'] >= 0.9975 * before[k + '25'], k + ' raw');
    if (refine) {
      check(after[k + '10'] > before[k + '10'], k + ' strict timing');
      check(after[k + '25'] > before[k + '25'], k + ' timing');
    } else {
      if (subdivide) check(after[k + '10'] >= before[k + '10'], k + ' strict timing');
      // Flag weak support even on the extra six, independently of pooled F1.
      check(added > 0 && 2 * after[k + 'AddedHits'] > added, k + ' additions');
      check(2 * (after[k + '25'] - before[k + '25']) > added, k + ' net gain');
    }
  }
}
if (refine) {
  check(after.hit >= before.hit, 'joint timing');
  check(after.unsupported <= before.unsupported, 'unsupported');
}
if (subdivide) check(after.hit > before.hit, 'joint subdivisions');
if (!native && !reserved) check(after.hit >= before.hit && after.hit >= totals['reprise-1'].hit, 'joint');
if (native) {
  for (const b of ['legacy', 'oldFocus']) check(after.headF1 > totals[b].headF1, 'backend agreement vs ' + b);
  if (!reserved) {
    const worst = (v) =>
      Math.min(
        ...comparisons
          .filter((x) => x.version === v && x.song === 'volatile-reaction' && levels.indexOf(x.level) >= 2)
          .map((x) => x.headF1),
      );
    check(worst(candidate) > worst('legacy'), 'worst Volatile agreement');
  }
}
function rounded(k, x) {
  return typeof x === 'number' ? Number(x.toFixed(5)) : x;
}
const summary = { group, added, moved, totals, checks };
if (out) {
  mkdirSync(out, { recursive: true });
  const file = join(out, group);
  writeFileSync(file + '.json', JSON.stringify(summary, rounded, 2) + '\n');
  const detail = { rows, snippets, progression, modifications, comparisons, windows };
  writeFileSync(file + '.json.gz', gzipSync(JSON.stringify(detail, rounded), { level: 9 }));
}
console.log(group, added, 'added', moved, 'moved', checks.length, 'flags');
for (const [version, t] of Object.entries(totals))
  console.log(
    version,
    t.hit + '/' + t.joint,
    t.fluxF1.toFixed(4),
    t.networkF1.toFixed(4),
    t.headF1?.toFixed(4) ?? '',
    t.keyF1?.toFixed(4) ?? '',
  );
for (const line of checks) console.log(line);
if (verify && checks.length) process.exitCode = 1;
