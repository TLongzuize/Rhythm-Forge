// Rebuild all scores without MP3s, models or a browser. --write replaces
// only the derived CSVs, and never bypasses the frozen acceptance gates.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { matchAttacks, compareAttacks } from './onset-matching.mjs';
import { sharedAttacks } from './shared-attacks.mjs';

const root = 'benchmarks/v3-reprise';
const read = (p) => JSON.parse(readFileSync(p + '.json'));
const clocks = ['flux', 'network'];
const revisions = ['v2', 'strike-2', 'reprise-1'];
const windows = [],
  overview = [],
  gaps = [],
  failures = [];
const pools = new Map();
const requireGate = (condition, message) => {
  if (!condition) failures.push(message);
};
const names = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
const controls = names('benchmarks/v3-bound/outputs');
assert.equal(controls.length, 25);
const reserve = ['drums-wake-the-city', 'hollow-lan', 'lionheart-parade', 'mirror-current', 'the-first-dawn'];

function excerpt(song) {
  const galaxy = song === 'galaxy';
  const start = galaxy ? 200000 : 20000;
  const flux = read('benchmarks/v3-pulse/targets')[galaxy ? 'galaxy' : 'volatile'];
  const row = read('benchmarks/' + (galaxy ? 'v3-event-validation' : 'v3-groove') + '/networks').rows.find(
    (r) => r.track === song && r.start * 1000 === start,
  );
  return { start, end: galaxy ? 220000 : 44000, flux, network: row.agreement.map((t) => t - start) };
}

function score(heads, targets, errors) {
  const pairs = matchAttacks(heads, targets, 25);
  for (const [i, j] of pairs) errors.push(Math.abs(heads[i] - targets[j]));
  return { ...compareAttacks(heads, targets, 25), strict: matchAttacks(heads, targets, 10).length };
}
function quantile(sorted, q) {
  return sorted.length ? +sorted[Math.ceil(sorted.length * q) - 1].toFixed(4) : null;
}

function audit(record, scope, slices) {
  const { song, charts } = record;
  const byLevel = [];
  const matches = [];
  for (const difficulty of ['easy', 'normal', 'hard', 'expert']) {
    const versions = charts.filter((c) => c.difficulty === difficulty);
    assert.deepEqual(
      versions.map((c) => c.revision),
      revisions,
    );
    const [, base, candidate] = versions;
    for (const c of versions) {
      assert.equal(c.heads.length, c.geometry.heads);
      assert.deepEqual(
        c.heads,
        [...new Set(c.heads)].sort((a, b) => a - b),
      );
    }
    const upper = ['hard', 'expert'].includes(difficulty);
    if (!upper) assert.equal(base.notesHash, candidate.notesHash);
    const kept = new Set(candidate.heads);
    assert(base.heads.every((t) => kept.has(t)));
    const x = base.geometry,
      y = candidate.geometry;
    for (const k of ['chords', 'holds', 'rests']) assert.equal(x[k], y[k]);
    assert.equal(y.keys - x.keys, y.heads - x.heads);
    assert(y.jacks <= x.jacks && y.peakKeys <= 18 && y.peakKeys <= x.peakKeys + 1);
    const joint = [],
      priorByKind = new Map();
    for (const c of versions) {
      const { revision } = c;
      const label = { scope, song, difficulty, revision };
      const tally = { hit: 0, disputed: 0, early: 0, late: 0, gap: 0 };
      const pulses = new Set(),
        hits = new Set(),
        missing = new Set();
      const totals = clocks.map(() => ({ detected: 0, annotated: 0, matched: 0, strict: 0, errors: [] }));
      for (const slice of slices) {
        const { start, end, flux, network } = slice;
        const local = c.heads.filter((t) => t >= start && t < end).map((t) => t - start);
        for (const [i, kind] of clocks.entries()) {
          const total = totals[i],
            row = score(local, slice[kind], total.errors);
          for (const k of ['detected', 'annotated', 'matched', 'strict']) total[k] += row[k];
          windows.push({ ...label, startMs: start, kind, ...row });
        }
        const shared = sharedAttacks(local, flux, network);
        for (const e of shared.events) {
          tally[e.kind]++;
          if (e.kind === 'hit') hits.add(start + e.t);
          if (e.kind === 'gap') missing.add(start + e.t);
        }
        for (const e of shared.pulses) pulses.add(start + e.t);
      }
      joint.push({ hits, missing, pulses });
      gaps.push({
        ...label,
        ...tally,
        pulses: pulses.size,
        pulseMs: [...pulses].join(' '),
        gapMs: [...missing].join(' '),
      });
      for (const [i, kind] of clocks.entries()) {
        const { detected, annotated, matched, strict, errors } = totals[i];
        errors.sort((a, b) => a - b);
        const f1 = (2 * matched) / (detected + annotated || 1);
        const row = {
          ...label,
          kind,
          detected,
          annotated,
          matched,
          strict,
          missed: annotated - matched,
          outside: detected - matched,
          medianMs: quantile(errors, 0.5),
          p95Ms: quantile(errors, 0.95),
          f1: +f1.toFixed(6),
        };
        overview.push(row);
        if (upper) {
          const key = [scope, revision, kind].join('/');
          if (!pools.has(key))
            pools.set(key, { detected: 0, annotated: 0, matched: 0, strict: 0, errors: [] });
          const pool = pools.get(key);
          for (const k of ['detected', 'annotated', 'matched', 'strict']) pool[k] += row[k];
          pool.errors.push(...errors);
        }
        if (revision === 'strike-2') priorByKind.set(kind, row);
        if (revision === 'reprise-1') {
          const prior = priorByKind.get(kind);
          assert.equal(prior.revision, 'strike-2');
          assert.equal(prior.kind, kind);
          requireGate(
            f1 >= (2 * prior.matched) / (prior.detected + prior.annotated || 1) - 0.01,
            song + ' ' + kind + ' ' + difficulty + ' F1',
          );
          assert(matched >= prior.matched && strict >= prior.strict);
        }
      }
    }
    if (upper) {
      const [, before, after] = joint;
      assert(before.hits.isSubsetOf(after.hits));
      byLevel.push(before.pulses.intersection(after.hits));
      matches.push(...before.missing.intersection(after.hits));
    }
  }
  if (scope === 'review') requireGate(matches.length > 0, song + ' owner omission');
  const closed = byLevel[0].intersection(byLevel[1]);
  return {
    scope,
    song,
    recoveredBoth: closed.size,
    atMs: [...closed].join(' '),
    jointGapsRecovered: matches.length,
  };
}

const changes = [];
for (const song of [...controls, ...reserve]) {
  const current = read(root + '/outputs/' + song);
  const scope = reserve.includes(song) ? 'reserve' : 'controls';
  assert.equal(current.song, song);
  assert.equal(current.charts.length, 12);
  assert.deepEqual(current.settings, { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1 });
  if (scope === 'controls') {
    const prior = read('benchmarks/v3-bound/outputs/' + song);
    assert.deepEqual(
      current.charts.slice(0, 8),
      prior.charts.filter((c) => c.revision !== 'accent-1'),
    );
    assert.equal(current.pcm, prior.pcm);
  }
  const dir = [root, 'benchmarks/v3-bound', 'benchmarks/v3-lock', 'benchmarks/v3-accents'].find((d) =>
    existsSync(d + '/references/' + song + '.flux.json'),
  );
  const [f, n] = clocks.map((k) => read(dir + '/references/' + song + '.' + k));
  assert.equal(f.source, current.source);
  assert.equal(n.source, current.source);
  assert.equal(f.pcm, current.pcm);
  assert.equal(f.cuts.length, n.cuts.length);
  changes.push(
    audit(
      current,
      scope,
      f.cuts.map((flux, i) => ({ start: i * 24000, end: (i + 1) * 24000, flux, network: n.cuts[i] })),
    ),
  );
  if (['galaxy', 'volatile-reaction'].includes(song)) changes.push(audit(current, 'review', [excerpt(song)]));
}
const closed = changes.filter((r) => r.scope === 'controls').reduce((a, r) => a + r.recoveredBoth, 0);
console.log('Recovered persistent pulses:', closed);
requireGate(closed >= 8, 'persistent pulse coverage');
const summary = [];
for (const [key, { detected, annotated, matched, strict, errors }] of pools) {
  errors.sort((a, b) => a - b);
  const row = {
    key,
    detected,
    annotated,
    matched,
    strict,
    missed: annotated - matched,
    outside: detected - matched,
    medianMs: quantile(errors, 0.5),
    p95Ms: quantile(errors, 0.95),
    f1: +((2 * matched) / (detected + annotated)).toFixed(6),
  };
  summary.push(row);
  if (key.includes('reprise-1') && !key.startsWith('review/')) {
    const base = pools.get(key.replace('reprise-1', 'strike-2'));
    const added = detected - base.detected,
      gain = matched - base.matched;
    console.log(key, { added, gain, strict: strict - base.strict });
    requireGate(added > 0 && gain > added / 2, key + ' net support');
    requireGate(
      matched / (detected + annotated) >= base.matched / (base.detected + base.annotated),
      key + ' pooled F1',
    );
  }
}
// Keep chart-level controls in the same command as the timing gates.
const labels = read(root + '/controls');
const targetCount = 4 * labels.sections.reduce((sum, s) => sum + s.accents.length, 0);
assert.equal(targetCount, 388);
for (const [engine, required] of [
  ['V2', 239],
  ['V3', 388],
]) {
  const data = labels.rows.filter((row) => row.engine === engine);
  assert.equal(data.length, labels.sections.length * 4);
  assert.equal(targetCount - data.reduce((s, r) => s + r.missed.length, 0), required);
}
for (const split of ['development', 'reserve']) {
  const { rows } = read(root + '/' + split);
  assert.equal(rows.length, 12);
  for (const { results } of rows) {
    assert.equal(results.length, 8);
    for (const current of results.filter((r) => r.compositionRevision === 'reprise-1')) {
      const prior = results.find(
        (r) => r.compositionRevision === 'strike-2' && r.difficulty === current.difficulty,
      );
      assert(current.matched >= prior.matched && current.unmatchedHeads <= prior.unmatchedHeads);
      assert.equal(current.holds, prior.holds);
    }
  }
}
const bends = read(root + '/bends');
assert.equal(bends.length, 288);
assert(bends.every((r) => r.extraHeads === 0));
const mixtures = read(root + '/roles').results;
assert.equal(mixtures.length, 4);
for (const { rows } of mixtures) {
  const upper = rows.filter((r) => r.revision === 'reprise-1');
  assert.equal(upper.length, 4);
  for (const r of upper) {
    const prior = rows.find((row) => row.revision === 'strike-2' && row.difficulty === r.difficulty);
    assert.equal(r.silentOn + r.silentOff + r.absentHits + r.lostCommon, 0);
    assert(r.presentHits >= prior.presentHits);
  }
}
for (const [name, rows] of Object.entries({ summary, changes, overview, windows, gaps })) {
  const fields = Object.keys(rows[0]);
  const csv = [fields.join(','), ...rows.map((r) => fields.map((k) => r[k]).join(','))].join('\n') + '\n';
  const path = root + '/' + name + '.csv';
  if (process.argv.includes('--write')) writeFileSync(path, csv);
  else assert.equal(readFileSync(path, 'utf8'), csv);
}
assert.deepEqual(failures, []);
console.log('PASS 25 controls, five reserve songs and both whole-import excerpts');
