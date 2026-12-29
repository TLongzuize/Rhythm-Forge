// Original test signals only. Labels come from the score, before synthesis.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { measureV3Workload } from '../src/v3/quality.js';
import { V3_PROFILES } from '../src/v3/composer.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { validateChart } from '../src/core.js';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const revisions = process.argv.includes('--reprise') ? ['strike-2','reprise-1'] : process.argv.includes('--strike') ? ['accent-1','strike-2'] : process.argv.includes('--accent') ? ['groove-1', 'accent-1'] : process.argv.includes('--groove') ? ['intonation-1', 'groove-1'] : ['pulse-1', 'intonation-1'];
const split = process.argv[2];
assert(['development', 'reserve'].includes(split));
const seeds = split === 'development' ? [701, 703, 709] : [941, 947, 953];
const rate = 22050,
  duration = 16,
  tau = 2 * Math.PI;
function render(seed, kind) {
  const pcm = new Float32Array(duration * rate);
  let state = seed;
  const random = () => (state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32;
  const root = 170 + random() * 90;
  const targets = [],
    melody = [];
  // A continuous resonating voice. Neither tremolo nor vibrato is a note.
  const modulation = 4.5 + random() * 2;
  const drone = kind === 'vibrato' || kind === 'pedal';
  let phase = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate;
    phase += ((tau * root) / rate) * (1 + 0.019 * Math.sin(tau * modulation * t));
    const bow = Math.min(1, t * 30, (duration - t) * 30) * (0.065 + 0.012 * Math.cos(tau * 5.2 * t));
    pcm[i] =
      0.00035 * (random() - 0.5) +
      (drone
        ? bow *
          (Math.sin(phase) +
            0.55 * Math.sin(2 * phase) +
            0.28 * Math.sin(4 * phase) +
            0.08 * Math.sin(9 * phase))
        : 0);
  }
  const room = kind === 'room';
  const line = kind === 'bowed';
  const pitches = [0, 4, 7, 9, 7, 4, 4, 2, 0, 2, 4, 7];
  const gaps = line ? [114, 118, 125, 144, 127, 224] : [370, 173, 259, 112, 336, 293, 502];
  let next = 457;
  for (let j = 0; kind !== 'vibrato' && next < 15100; j++) {
    const start = Math.round((next * rate) / 1000);
    targets.push(next);
    const gap = gaps[j % gaps.length] + Math.round(19 * (random() - 0.5));
    next += gap;
    if (line) melody.push(pitches[j % pitches.length]);
    const hz = root * (line ? 1.75 : 1.19) * 2 ** (pitches[j % pitches.length] / 12);
    const volume = (0.6 + 0.4 * random()) * (kind === 'pedal' ? 0.018 : 0.074);
    const length = line ? gap / 1000 + 0.024 : 0.83;
    const attack = line ? 0.026 : j % 3 ? 0.004 : 0.019;
    const voices = !line && j % 4 === 0 ? [1, 1.5] : [1];
    for (const ratio of voices) {
      let angle = random() * tau;
      for (let i = start; i < Math.min(pcm.length, start + length * rate); i++) {
        const t = (i - start) / rate;
        angle += ((tau * hz * ratio) / rate) * (1 + 0.013 * Math.sin(tau * modulation * t));
        const env = Math.min(1, t / attack, (length - t) / 0.024) * Math.exp(-(line ? 1.5 : 7) * t);
        pcm[i] +=
          volume *
          env *
          (Math.sin(angle) +
            0.4 * Math.sin(angle * 2) +
            0.26 * Math.sin(angle * 3) +
            0.13 * Math.sin(angle * 6) +
            0.12 * (random() - 0.5) * Math.exp(-130 * t));
      }
    }
  }
  if (room)
    for (let i = pcm.length - 1; i >= 0; i--) {
      pcm[i] += 0.31 * (pcm[i - 937] ?? 0) + 0.19 * (pcm[i - 1901] ?? 0) + 0.12 * (pcm[i - 2722] ?? 0);
    }
  return { pcm, targets, melody };
}

function directions(pairs, notes, heads, melody) {
  if (!melody.length) return undefined;
  const groups = Map.groupBy(notes, (n) => n.timeMs);
  let eligible = 0,
    right = 0;
  for (let i = 1; i < pairs.length; i++) {
    const [a, u] = pairs[i - 1],
      [b, v] = pairs[i];
    const x = groups.get(heads[a]),
      y = groups.get(heads[b]);
    if (
      b - a !== 1 ||
      v - u !== 1 ||
      x.length !== 1 ||
      y.length !== 1 ||
      heads[b] - heads[a] > 300 ||
      melody[v] === melody[u]
    )
      continue;
    eligible++;
    if ((melody[v] - melody[u]) * (y[0].lane - x[0].lane) > 0) right++;
  }
  return { eligible, right };
}

const rows = [];
for (const seed of seeds)
  for (const kind of ['bowed', 'pedal', 'room', 'vibrato']) {
    const { pcm, targets, melody } = render(seed, kind);
    const digest = createHash('sha256').update(pcm).digest('hex');
    const analysis = analyzeV3(pcm, rate);
    const results = [];
    for (const compositionRevision of revisions) {
      const opts = { seed: 1337, mode: 'balanced', densityScale: 1, compositionRevision };
      const generate = (traceEvents) => generateV3Set(analysis, kind, { ...opts, traceEvents });
      const set = generate(false);
      assert.deepEqual(
        set.map((r) => r.chart),
        generate(true).map((r) => r.chart)
      );
      for (const { chart, diagnostics } of set) {
        const {
          notes,
          metadata: { difficulty }
        } = chart;
        if (kind !== 'vibrato' || notes.length) assert(validateChart(chart).valid);
        assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
        const heads = [...new Set(notes.map((n) => n.timeMs))];
        const pairs = matchAttacks(heads, targets, 25);
        const errors = pairs.map(([i, j]) => heads[i] - targets[j]);
        results.push({
          compositionRevision,
          difficulty,
          ...compareAttacks(heads, targets, 25),
          early: errors.filter((e) => e < -10).length,
          late: errors.filter((e) => e > 10).length,
          chords: notes.length - heads.length,
          holds: notes.filter((n) => n.type === 'hold').length,
          motion: directions(pairs, notes, heads, melody),
          fastFinger: measureV3Workload(notes, V3_PROFILES[difficulty]).fastFinger,
          heads
        });
      }
    }
    rows.push({ seed, kind, digest, targets, results });
  }
console.log(JSON.stringify({ split, rows }, null, 2));
