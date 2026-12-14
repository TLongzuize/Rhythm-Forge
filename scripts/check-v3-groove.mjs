// This checks regression evidence. A pass cannot establish player preference.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const strike = process.argv[2] === '--strike';
const accent = strike || process.argv[2] === '--accent';
const dir = accent
  ? process.argv[3] || (strike ? 'benchmarks/v3-bound' : 'benchmarks/v3-accents')
  : process.argv[2] || 'benchmarks/v3-groove';
const baselineDir = strike
  ? 'benchmarks/v3-accents'
  : accent
    ? 'benchmarks/v3-groove'
    : 'benchmarks/v3-intonation';
const json = (p) => JSON.parse(readFileSync(p));
const read = (name) => json(join(dir, name + '.json'));
const [old, current] = strike
  ? ['accent-1', 'strike-2']
  : accent
    ? ['groove-1', 'accent-1']
    : ['intonation-1', 'groove-1'];
const pulse = 'benchmarks/v3-pulse/';
const reference = json(pulse + 'targets.json');
const network = json('benchmarks/v3-event-validation/networks.json')
  .rows.find((x) => x.start === 200 && x.agreement.length === 149)
  .agreement.map((t) => t - 200000);
const levels = ['easy', 'normal', 'hard', 'expert'];
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
const unique = (rows, match) => {
  const found = rows.filter(match);
  assert.equal(found.length, 1);
  return found[0];
};
function rescore(r, targets) {
  assert.deepEqual(
    r.heads,
    [...new Set(r.heads)].sort((a, b) => a - b),
  );
  for (const [k, v] of Object.entries(compareAttacks(r.heads, targets, 25))) assert.equal(r[k], v, k);
  const pairs = matchAttacks(r.heads, targets, 25);
  const delta = pairs.map(([i, j]) => r.heads[i] - targets[j]);
  const used = new Set(pairs.map(([, j]) => j));
  assert.equal(r.strictMatches, matchAttacks(r.heads, targets, 10).length);
  assert.equal(r.earlyOver10, delta.filter((t) => t < -10).length);
  assert.equal(r.lateOver10, delta.filter((t) => t > 10).length);
  assert.deepEqual(
    r.misses,
    targets.filter((_, j) => !used.has(j)),
  );
}

const timing = read('timing');
const previous = json(join(baselineDir, 'timing.json'));
assert.equal(timing.length, 20);
for (const id of ['volatile', 'galaxy', 'volatileReserve', 'galaxyReserve']) {
  for (const difficulty of ['hard', 'expert']) {
    for (const kind of id === 'galaxy' ? ['flux', 'network'] : ['flux']) {
      const same = (r) => r.id === id && r.kind === kind && r.difficulty === difficulty;
      const [a, b] = [old, current].map((v) => unique(timing, (r) => same(r) && r.revision === v));
      for (const r of [a, b]) rescore(r, kind === 'network' ? network : reference[id]);
      if (accent || id !== 'volatile' || difficulty !== 'expert')
        assert.deepEqual(
          a,
          unique(previous, (r) => same(r) && r.revision === old),
        );
      if (id.endsWith('Reserve')) continue;
      const extra = !accent && id === 'volatile' && difficulty === 'hard' ? 5 : 0;
      assert(
        b.strictMatches >= a.strictMatches + extra &&
          b.matched >= a.matched + (!strike && accent && id === 'galaxy' && difficulty === 'hard' ? 2 : 0) &&
          b.unmatchedHeads <= a.unmatchedHeads,
        id,
      );
    }
  }
}
console.log('PASS player references at 10 and 25 ms');
const changes = new Map();
function paired(a, b, key) {
  const diff = +b.f1 - +a.f1;
  assert(diff >= -0.050001, key + ' ' + diff);
  assert.equal(a.annotated, b.annotated);
  if (!changes.has(key)) changes.set(key, []);
  changes.get(key).push(diff);
}
function table(path) {
  const [first, ...lines] = readFileSync(path, 'utf8').trim().split(/\r?\n/);
  const fields = first.split(',');
  return lines.map((line) => {
    const cells = line.split(',');
    assert.equal(cells.length, fields.length);
    return Object.fromEntries(fields.map((f, i) => [f, cells[i]]));
  });
}
const csv = table(join(dir, 'recording-scores.csv'));
const baseline = table(join(baselineDir, 'recording-scores.csv'));
assert.equal(csv.length, 184);
for (const [i, b] of csv.entries()) {
  const a = baseline[i];
  for (const k of ['id', 'kind', 'start', 'end', 'engine', 'difficulty']) assert.equal(a[k], b[k]);
  if (b.engine === 'v2' || levels.indexOf(b.difficulty) < 2) assert.deepEqual(b, a);
  else paired(a, b, b.kind + '/' + b.difficulty);
}
const expert = csv.filter(
  (x) => x.kind === 'human-holdout' && x.engine === 'v3' && x.difficulty === 'expert',
);
const total = (k) => expert.reduce((n, r) => n + Number(r[k]), 0);
assert.equal(total('annotated'), 166);
assert(total('matched') >= 0.9 * total('detected') && total('matched') >= 0.9 * 166);
console.log('PASS 23 recordings and frozen known-clip Expert gate', total('matched'), total('detected'), 166);
const effects = read('sensitivity');
assert.equal(effects.rows.length, 432);
assert.deepEqual(effects.flags, []);
for (const b of effects.rows.filter((r) => r.revision === current)) {
  const a = unique(
    effects.rows,
    (r) =>
      r.revision === old && r.track === b.track && r.variant === b.variant && r.difficulty === b.difficulty,
  );
  assert.equal(a.pcmHash, b.pcmHash);
  paired(a, b, [b.variant, b.split, b.difficulty].join('/'));
}
const bends = read('bends');
assert.equal(bends.filter((r) => r.compositionRevision === current && r.extraHeads === 0).length, 144);
for (const split of ['development', 'reserve']) {
  const motion = read('motion-' + split).rows;
  assert.equal(motion.length, 12);
  for (const { kind, results, targets } of motion)
    for (const difficulty of levels) {
      const [a, b] = [old, current].map((v) =>
        unique(results, (r) => r.compositionRevision === v && r.difficulty === difficulty),
      );
      for (const [k, v] of Object.entries(compareAttacks(b.heads, targets, 25))) assert.equal(b[k], v);
      if (kind === 'vibrato') assert(b.detected <= 1);
      else paired(a, b, 'motion/' + split + '/' + difficulty);
      if (kind === 'bowed') assert.deepEqual(b.motion, a.motion);
    }
  const tests = read('synth-' + (split === 'reserve' ? 'holdout' : split)).rows;
  assert.equal(tests.length, 48);
  for (const b of tests.filter((r) => r.compositionRevision === current)) {
    const a = unique(
      tests,
      (r) => r.compositionRevision === old && r.kind === b.kind && r.difficulty === b.difficulty,
    );
    if (b.annotated) paired(a, b, 'synth/' + split + '/' + b.difficulty);
    else assert(b.detected <= a.detected);
  }
}
console.log('PASS effects, bends, motion and recovery controls');
const locked = [
  'mega-hyper-ultrastorm',
  'krampus-workshop',
  'march-of-the-spoons',
  'mountain-emperor',
  'reawakening',
  'jingle-bells',
];
for (const [file, names, starts] of [
  ['transfer', locked, [32, 64]],
  ['volatile', ['volatile-reaction'], [20, 80]],
]) {
  const { rate, settings, rows } = read(file);
  assert.equal(rate, 22050);
  assert.deepEqual(settings, { seed: 1337, mode: 'balanced', densityScale: 1, minConfidence: 0.1 });
  assert.equal(rows.length, names.length * 2);
  for (const song of names)
    for (const start of starts) {
      const { results, targets } = unique(rows, (r) => r.song === song && r.start === start);
      if (file === 'volatile')
        assert.deepEqual(targets, start === 20 ? reference.volatile : reference.volatileReserve);
      assert.equal(results.length, 12);
      for (const difficulty of levels) {
        const [v2, a, b] = ['v2', old, current].map((v) =>
          unique(results, (r) => r.revision === v && r.difficulty === difficulty),
        );
        for (const r of [v2, a, b]) {
          rescore(r, targets);
          assert.equal(r.patterns.heads, r.detected);
        }
        if (levels.indexOf(difficulty) < 2) assert.deepEqual(a.heads, b.heads);
        if (file === 'transfer') paired(a, b, file + '/' + difficulty);
      }
    }
}
for (const [key, values] of changes) {
  assert(mean(values) >= -0.020001, key + ' ' + mean(values));
  if (key.startsWith('transfer/'))
    console.log(key, 'mean/min F1 change', mean(values).toFixed(4), Math.min(...values).toFixed(4));
}
console.log('PASS paired recording and transfer limits, full Volatile diagnostics recomputed');

// Reuse the very same reference for the paired cross-check.
const args = ['scripts/report-v3-groove.mjs', dir];
if (accent) args.push('benchmarks/v3-groove/networks.json');
assert(
  execFileSync(process.execPath, args).equals(readFileSync(join(dir, 'comparison.csv'))),
  'Recompute comparison.csv',
);
const events = table(join(dir, 'comparison.csv'));
assert.equal(events.length, 14 * 12 * 3 + 12 * 12 + 4 * (3 * 3 + 1));
if (accent) {
  execFileSync(
    process.execPath,
    ['scripts/report-v3-accents.mjs', join(dir, 'outputs'), '--verify', dir, ...(strike ? ['--strike'] : [])],
    { stdio: 'inherit' },
  );
  const density = table(join(dir, 'density.csv'));
  assert.equal(density.length, 192);
  for (const song of ['galaxy', 'volatile-reaction']) {
    for (const seed of ['1337', '8211']) {
      for (const resource of ['compact', 'standard']) {
        for (const mode of ['balanced', 'technical']) {
          for (const difficulty of levels) {
            const family = density.filter(
              (r) =>
                r.song === song &&
                r.seed === seed &&
                r.resourceClass === resource &&
                r.mode === mode &&
                r.difficulty === difficulty,
            );
            assert.deepEqual(
              family.map((r) => +r.densityScale),
              [0.55, 1, 1.45],
            );
            assert.equal(+family[0].edits, 0);
            assert(family.every((r) => +r.keys >= +r.heads && +r.heads > 0));
            if (levels.indexOf(difficulty) >= 2) {
              assert(+family[2].heads >= +family[1].heads);
              assert.equal(family[2].edits, family[1].edits);
            } else assert(family.every((r) => +r.edits === 0));
          }
        }
      }
    }
  }
  console.log('PASS paired clocks and 192 density rows');
} else {
  const patterns = table(join(dir, 'patterns.csv'));
  assert.equal(patterns.length, 720);
  for (const b of patterns.filter((r) => r.revision === current)) {
    const a = unique(
      patterns,
      (r) => r.id === b.id && r.section === b.section && r.difficulty === b.difficulty && r.revision === old,
    );
    if (levels.indexOf(b.difficulty) < 2) assert.deepEqual({ ...a, revision: current }, b);
    assert(+b.keys >= +b.heads && +b.keys >= +b.holds);
  }
  console.log('PASS independent scoring, phase sensitivity and 720 pattern rows');
}
