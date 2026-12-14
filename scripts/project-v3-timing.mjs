// Reproduce the offline comparison made after strike-1 failed. Each row
// gives deltas vs accent-1 for flux 10/25 ms, then networks 10/25 ms.
// This projects old edits only. It cannot predict the new spacing checks.
import { matchAttacks } from './onset-matching.mjs';
import { readFileSync } from 'node:fs';
const json = (p) => JSON.parse(readFileSync('benchmarks/' + p + '.json'));
const transforms = {
  raw: (d) => d,
  mid: (d) => Math.round(d / 2),
  hops: (d) => (Math.abs(d) <= 16 ? d : 0),
  bound: (d) => Math.max(-12, Math.min(12, d)),
};
for (const song of ['galaxy', 'volatile-reaction', 'up-on-a-housetop', 'the-ice-giants']) {
  const data = json('v3-lock/outputs/' + song);
  for (const diff of ['hard', 'expert']) {
    const [, a, b] = data.charts.filter((r) => r.difficulty === diff).map((r) => r.heads);
    const opts = Object.entries(transforms);
    const sets = [a, ...opts.map(([, fn]) => a.map((t, i) => t + fn(b[i] - t)))];
    const result = opts.map(([k]) => [song, diff, k]);
    for (const kind of ['flux', 'network']) {
      const refs = json(
        (song === 'the-ice-giants' ? 'v3-lock' : 'v3-accents') + '/references/' + song + '.' + kind,
      ).cuts;
      const score = (heads, r) =>
        refs.reduce(
          (n, ref, i) =>
            n +
            matchAttacks(
              heads.filter((t) => t >= i * 24000 && t < (i + 1) * 24000).map((t) => t - i * 24000),
              ref,
              r,
            ).length,
          0,
        );
      for (const r of [10, 25]) {
        const [base, ...scores] = sets.map((h) => score(h, r));
        for (let i = 0; i < scores.length; i++) result[i].push(scores[i] - base);
      }
    }
    for (const row of result) console.log(...row);
  }
}
