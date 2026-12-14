// Original, redistributable stress signals. The two splits differ in pitch,
// pulse interval and noise. Count a simultaneous gesture only once.
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks } from './onset-matching.mjs';

const split = process.argv[2];
assert(['development', 'holdout'].includes(split));
const [prior, candidate] = process.argv.includes('--strike') ? ['accent-1','strike-1'] : process.argv.includes('--accent') ? ['groove-1', 'accent-1'] : process.argv.includes('--groove')
  ? ['intonation-1', 'groove-1'] : process.argv.includes('--intonation')
  ? ['pulse-1', 'intonation-1'] : process.argv.includes('--pulse')
  ? ['recovery-1', 'pulse-1'] : ['contour-1', 'recovery-1'];
const sr = 22050,
  seconds = 12,
  tau = 2 * Math.PI;
const [low, high, step, seed] = split === 'development' ? [220, 330, 200, 369] : [293, 440, 170, 2017];
function synth(kind) {
  const samples = new Float32Array(sr * seconds),
    target = [];
  let state = seed,
    phase = 0;
  const noise = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 2 ** 31 - 1;
  for (let i = 0; i < samples.length; i++) {
    const t = i / sr;
    if (kind === 'hiss') samples[i] = 0.009 * noise();
    if (kind === 'glide' || kind === 'modulated' || kind === 'legato') {
      const f = kind === 'glide' ? low * 2 ** (t / seconds) : low;
      phase += (tau * f) / sr;
      samples[i] =
        0.023 *
        (Math.sin(phase) + 0.32 * Math.sin(2 * phase)) *
        (kind === 'modulated' ? 1 + 0.25 * Math.sin(tau * 4 * t) : 1);
    }
  }
  if (kind === 'legato' || kind === 'masked') {
    const legato = kind === 'legato',
      interval = legato ? step * 2 : step;
    for (let j = 0, time = 480; time < 11500; j++, time += interval) {
      if (!legato && j % 12 === 7) continue;
      target.push(time);
      const hz = j % 2 ? high : low * 1.25;
      const start = Math.round((time * sr) / 1000);
      for (let i = start; i < Math.min(samples.length, start + (sr * interval) / 1000); i++) {
        const t = (i - start) / sr;
        const shape = Math.min(1, t / 0.023, (interval / 1000 - t) / 0.018);
        samples[i] += legato
          ? 0.017 * shape * (Math.sin(tau * hz * t) + 0.4 * Math.sin(2 * tau * hz * t))
          : 0.22 * Math.sin(tau * low * t) * Math.exp(-12 * t) * (j % 2 ? 0 : 1) +
            (j % 2 ? 0.022 : 0.14) * noise() * Math.exp(-65 * t);
      }
    }
  }
  return { samples, target };
}
const rows = [];
for (const kind of ['legato', 'masked', 'modulated', 'glide', 'hiss', 'silence']) {
  const { samples, target } = synth(kind);
  const analysis = analyzeV3(samples, sr);
  for (const compositionRevision of [prior, candidate]) {
    const results = generateV3Set(analysis, kind, {
      compositionRevision,
      mode: 'balanced',
      densityScale: 1,
      seed: 1337
    });
    for (const { chart, diagnostics } of results) {
      const heads = [...new Set(chart.notes.map((n) => n.timeMs))].sort((a, b) => a - b);
      assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
      rows.push({
        kind,
        compositionRevision,
        difficulty: chart.metadata.difficulty,
        ...compareAttacks(heads, target, 25)
      });
    }
  }
}
console.log(JSON.stringify({ split, rows }, null, 2));
