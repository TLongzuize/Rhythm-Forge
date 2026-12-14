// Supplement the fixed gates with paired interval errors and gross changes.
// Reads timestamps only. Include all matched neighbours, even when unchanged.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { matchAttacks } from './onset-matching.mjs';

const dir = 'benchmarks/v3-bound';
const json = (...path) => JSON.parse(readFileSync(join(...path)));
const versions = ['accent-1', 'strike-2'];
const summary = [];
const quantile = (xs, q) => (xs.length ? +xs[Math.ceil(xs.length * q) - 1].toFixed(3) : null);
for (const name of readdirSync(join(dir, 'outputs'))
  .filter((n) => n.endsWith('.json'))
  .sort()) {
  const { song, charts, source } = json(dir, 'outputs', name);
  const challenge = readdirSync(join(dir, 'references')).includes(song + '.flux.json');
  const reserve = readdirSync('benchmarks/v3-lock/references').includes(song + '.flux.json');
  const group = challenge
    ? 'challenge'
    : reserve
      ? 'reserve'
      : ['galaxy', 'volatile-reaction'].includes(song)
        ? 'development'
        : 'transfer';
  for (const kind of ['flux', 'network']) {
    const labels = json(
      challenge ? dir : reserve ? 'benchmarks/v3-lock' : 'benchmarks/v3-accents',
      'references',
      song + '.' + kind + '.json',
    );
    assert.equal(source, labels.source);
    for (const difficulty of ['hard', 'expert']) {
      const heads = versions.map(
        (v) => charts.find((c) => c.revision === v && c.difficulty === difficulty).heads,
      );
      assert.equal(heads[0].length, heads[1].length);
      const row = {
        group,
        song,
        difficulty,
        kind,
        lost: 0,
        gained: 0,
        lostStrict: 0,
        gainedStrict: 0,
        intervals: 0,
        closer: 0,
        farther: 0,
        betterBy10: 0,
        worseBy10: 0,
      };
      const deviations = [[], []];
      const signed = [[], []];
      for (const [i, ref] of labels.cuts.entries()) {
        const offset = i * 24000;
        const local = heads.map((a) =>
          a.filter((t) => t >= offset && t < offset + 24000).map((t) => t - offset),
        );
        const start = heads.map((a) => a.findIndex((t) => t >= offset));
        for (const tolerance of [10, 25]) {
          const maps = local.map((h, k) => {
            const pairs = matchAttacks(h, ref, tolerance);
            if (tolerance === 25) for (const [n, r] of pairs) signed[k].push(h[n] - ref[r]);
            return new Map(pairs.map(([n, r]) => [r, n + start[k]]));
          });
          const suffix = tolerance === 10 ? 'Strict' : '';
          for (const j of maps[0].keys()) if (!maps[1].has(j)) row['lost' + suffix]++;
          for (const j of maps[1].keys()) if (!maps[0].has(j)) row['gained' + suffix]++;
          if (tolerance !== 25) continue;
          for (let j = 1; j < ref.length; j++) {
            const length = ref[j] - ref[j - 1];
            // Same consecutive pair of reference events assigned to the same
            // two consecutive gestures on both charts. Exclude long rests.
            const n = maps[0].get(j);
            if (
              length >= 600 ||
              n === undefined ||
              maps[1].get(j) !== n ||
              !maps.every((m) => m.get(j - 1) === n - 1)
            )
              continue;
            const errors = heads.map((a) => Math.abs(a[n] - a[n - 1] - length));
            const change = errors[1] - errors[0];
            row.intervals++;
            if (change < -1e-6) row.closer++;
            if (change > 1e-6) row.farther++;
            if (change <= -10) row.betterBy10++;
            if (change >= 10) row.worseBy10++;
            for (const k of [0, 1]) deviations[k].push(errors[k]);
          }
        }
      }
      for (const [k, label] of ['before', 'after'].entries()) {
        const delta = signed[k].sort((a, b) => a - b);
        const absolute = delta.map(Math.abs).sort((a, b) => a - b);
        const intervals = deviations[k].sort((a, b) => a - b);
        row[label + 'Early'] = delta.filter((x) => x < -10).length;
        row[label + 'Late'] = delta.filter((x) => x > 10).length;
        row[label + 'SignedMs'] = quantile(delta, 0.5);
        row[label + 'MedianMs'] = quantile(absolute, 0.5);
        row[label + 'P95Ms'] = quantile(absolute, 0.95);
        row[label + 'IntervalP95Ms'] = quantile(intervals, 0.95);
      }
      summary.push(row);
    }
  }
}
assert.equal(summary.length, 100);
const columns = Object.keys(summary[0]);
const csv =
  [columns, ...summary.map((r) => columns.map((c) => r[c]))].map((r) => r.join(',')).join('\n') + '\n';
if (process.argv.includes('--verify')) assert.equal(csv, readFileSync(join(dir, 'intervals.csv'), 'utf8'));
else process.stdout.write(csv);
