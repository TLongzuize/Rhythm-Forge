// Recompute every score from chart heads and two fixed reference clocks.
// No songs, FFmpeg or network model files are required for this audit.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';
const strike = process.argv.includes('--strike');
const args = process.argv.slice(2).filter((s) => s !== '--strike');
const priorRoot = 'benchmarks/v3-accents';
const root = strike ? 'benchmarks/v3-bound' : priorRoot;
const folder = args[0] || join(root, 'outputs');
const load = (p) => JSON.parse(readFileSync(p));
const groups = {
  development: ['galaxy', 'volatile-reaction'],
  winter: [
    'deck-the-halls',
    'hall-of-the-mountain-king',
    'holiday-weasel',
    'mary-christmas',
    'the-snow-queen',
    'up-on-a-housetop',
  ],
  owner: ['unity', 'mutilator', 'sigma', 'phut', 'homage', 'malvado'],
};
if (strike)
  groups.reserve = [
    'carol-of-the-bells',
    'frozen-star',
    'krampus-workshop',
    'march-of-the-spoons',
    'the-ice-giants',
    'village-consort',
  ];
if (strike)
  groups.challenge = ['jingle-calm', 'little-town', 'silent-night', 'the-machine-thinks', 'we-wish-you'];
const versions = strike ? ['v2', 'accent-1', 'strike-2'] : ['v2', 'groove-1', 'accent-1'];
const rows = [],
  overview = [],
  changes = [],
  errors = [];
function requireGate(ok, name) {
  if (!ok) errors.push(name);
}
function measurement(times, ref) {
  const pairs = matchAttacks(times, ref, 25);
  const early = pairs.filter(([i, j]) => times[i] < ref[j] - 10).length;
  const late = pairs.filter(([i, j]) => times[i] > ref[j] + 10).length;
  return { ...compareAttacks(times, ref, 25), strict: matchAttacks(times, ref, 10).length, early, late };
}
for (const [group, songs] of Object.entries(groups))
  for (const song of songs) {
    const raw = load(join(folder, song + '.json'));
    assert.equal(raw.song, song);
    assert.deepEqual(raw.settings, { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1 });
    assert.equal(raw.charts.length, 12);
    const references = ['flux', 'network'].map((kind) =>
      load(
        join(
          group === 'challenge' ? root : group === 'reserve' ? 'benchmarks/v3-lock' : priorRoot,
          'references',
          song + '.' + kind + '.json',
        ),
      ),
    );
    assert.equal(references[0].pcm, raw.pcm);
    assert.equal(references[0].cuts.length, references[1].cuts.length);
    for (const ref of references) assert.equal(ref.source, raw.source);
    if (strike && group !== 'challenge') {
      const base = load(join('benchmarks/v3-lock', 'outputs', song + '.json'));
      assert.deepEqual(raw.charts.slice(0, 8), base.charts.slice(0, 8));
    }
    let delta = 0;
    for (const difficulty of ['easy', 'normal', 'hard', 'expert']) {
      const charts = raw.charts.filter((c) => c.difficulty === difficulty);
      assert.deepEqual(
        charts.map((r) => r.revision),
        versions,
      );
      const [, prior, now] = charts;
      for (const c of charts) {
        assert.equal(c.geometry.heads, c.heads.length);
        assert.deepEqual(
          c.heads,
          [...new Set(c.heads)].sort((a, b) => a - b),
        );
      }
      const x = prior.geometry,
        y = now.geometry;
      if (['easy', 'normal'].includes(difficulty)) assert.equal(prior.notesHash, now.notesHash);
      const id = song + '/' + difficulty;
      requireGate(
        x.holds === y.holds && y.jacks <= x.jacks && y.peakKeys <= x.peakKeys + 1 && y.peakKeys <= 18,
        id + ' hand load',
      );
      const priorHeads = new Set(prior.heads),
        nowHeads = new Set(now.heads);
      const added = now.heads.filter((t) => !priorHeads.has(t)),
        removed = prior.heads.filter((t) => !nowHeads.has(t));
      if (strike) {
        for (const k of ['heads', 'keys', 'holds', 'chords']) assert.equal(x[k], y[k], id + ' ' + k);
        assert(
          now.heads.every((t, i) => Math.abs(t - prior.heads[i]) <= 12),
          id,
        );
      }
      const summary = {
        group,
        song,
        difficulty,
        added: added.length,
        removed: removed.length,
        peakBefore: x.peakKeys,
        peak: y.peakKeys,
        jacksBefore: x.jacks,
        jacks: y.jacks,
      };
      for (const [index, { cuts }] of references.entries()) {
        const kind = index ? 'network' : 'flux';
        const key = (field) => kind + field;
        let matched = 0,
          strict = 0,
          supported = 0;
        for (const [k, ref] of cuts.entries()) {
          const offset = k * 24000;
          const heads = charts.map((c) =>
            c.heads.filter((t) => t >= offset && t < offset + 24000).map((t) => t - offset),
          );
          const measurements = heads.map((h) => measurement(h, ref));
          for (const [i, score] of measurements.entries())
            rows.push({ group, song, difficulty, start: k * 24, kind, revision: versions[i], ...score });
          matched += measurements[2].matched - measurements[1].matched;
          strict += measurements[2].strict - measurements[1].strict;
          // Count displaced reference events, even if a net gain hides them.
          const assignments = heads
            .slice(1)
            .map((times) => new Map(matchAttacks(times, ref, 25).map(([i, j]) => [times[i], j])));
          for (const [i, direction] of ['removed', 'added'].entries()) {
            const other = i ? priorHeads : nowHeads;
            const retained = new Set(assignments[1 - i].values());
            for (const t of heads[i + 1]) {
              if (other.has(t + offset)) continue;
              const j = assignments[i].get(t);
              if (i && j !== undefined) supported++;
              changes.push({
                group,
                song,
                difficulty,
                kind,
                direction,
                timeMs: t + offset,
                targetMs: j === undefined ? '' : Math.round((ref[j] + offset) * 100) / 100,
                alsoMatchedByOtherVersion: j === undefined ? '' : Number(retained.has(j)),
              });
            }
          }
        }
        if (strike) {
          const total = cuts.reduce((n, cut) => n + cut.length, 0);
          const change = (2 * matched) / (total + y.heads);
          requireGate(change >= -0.01, id + ' ' + kind + ' F1 decline');
          summary[key('F1Delta')] = +change.toFixed(6);
        }
        Object.assign(summary, {
          [key('Support')]: supported,
          [key('Gain')]: matched,
          [key('StrictGain')]: strict,
        });
      }
      overview.push(summary);
      delta += summary.fluxGain;
      if (added.length || removed.length)
        console.error(
          id,
          '+' + added.length,
          '-' + removed.length,
          summary.fluxSupport,
          summary.fluxGain,
          summary.networkGain,
        );
    }
    if (!strike) requireGate(delta >= 0, song + ' net loss');
  }
const transfer = overview.filter((r) => ['winter', 'owner'].includes(r.group));
for (const group of [...Object.keys(groups), 'transfer']) {
  const sample = group === 'transfer' ? transfer : overview.filter((r) => r.group === group);
  const sum = (k) => sample.reduce((n, r) => n + r[k], 0);
  const totals = Object.fromEntries(
    [
      'added',
      'removed',
      'fluxSupport',
      'fluxGain',
      'fluxStrictGain',
      'networkSupport',
      'networkGain',
      'networkStrictGain',
    ].map((k) => [k, sum(k)]),
  );
  console.error(group, JSON.stringify(totals));
  if (strike && ['development', 'transfer', 'reserve', 'challenge'].includes(group)) {
    requireGate(
      sum('fluxStrictGain') >= (['reserve', 'challenge'].includes(group) ? 10 : 1),
      group + ' strict gain',
    );
    requireGate(sum('fluxGain') >= 0 && sum('networkGain') >= 0, group + ' standard matches');
    if (['reserve', 'challenge'].includes(group))
      requireGate(
        new Set(sample.filter((r) => r.fluxStrictGain > 0).map((r) => r.song)).size >= 2,
        group + ' breadth',
      );
  }
  if (!strike && (group === 'development' || group === 'transfer')) {
    requireGate(sum('fluxSupport') >= 0.7 * sum('added') && sum('added') > 0, group + ' addition support');
    requireGate(sum('networkGain') >= 0, group + ' independent clock');
  }
}
if (!strike) {
  requireGate(transfer.reduce((s, r) => s + r.fluxSupport, 0) >= 10, 'ten supported new times on transfer');
  requireGate(
    new Set(transfer.filter((r) => r.fluxGain > 0).map((r) => r.song)).size >= 2,
    'multiple positive songs',
  );
}
function csv(data) {
  const header = Object.keys(data[0]);
  return [header.join(','), ...data.map((r) => header.map((k) => r[k]).join(','))].join('\n') + '\n';
}
for (const [file, data] of [
  ['windows', rows],
  ['overview', overview],
  ['changes', changes],
]) {
  const verify = args[1] === '--verify';
  const path = join((verify ? args[2] : args[1]) || root, file + '.csv');
  if (args[1] && !verify) writeFileSync(path, csv(data));
  else assert.equal(readFileSync(path, 'utf8'), csv(data));
}
console.error(rows.length, 'rows from', overview.length / 4, 'whole recordings');
if (errors.length) {
  console.error('FAIL', errors);
  process.exitCode = 1;
} else console.error('PASS whole-song checks');
