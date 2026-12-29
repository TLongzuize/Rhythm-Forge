// Original sample-level scores. Mix shared stems once, then add or mute
// a drum layer. Never infer the "required" events from either detector.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const sr = 22050;
const options = { seed: 1337, densityScale: 1, minConfidence: 0.1, mode: 'balanced' };
const signatures = {
  straight: { bars: [4, 4, 4, 4, 4, 4], bpm: 125, division: 0.5 },
  shuffle: { bars: [4, 4, 4, 4, 4, 4], bpm: 97, division: 2 / 3 },
  changing: { bars: [3, 4, 5, 3, 4, 5], bpm: 104, division: 0.5, ramp: 64 },
  dense: { bars: [4, 4, 4, 4, 4, 4, 4, 4], bpm: 188, division: 0.5, dense: true },
};

function arrangement({ bars, bpm, division, dense, ramp = 0 }) {
  const main = [],
    added = [],
    optional = [],
    gaps = [],
    parts = [];
  const count = bars.reduce((n, b) => n + b, 0);
  let elapsed = 0.383,
    index = 0;
  function event(time, kind, level, label, muted = false) {
    const start = Math.round(time * sr);
    label.push((start * 1000) / sr);
    parts.push({ start, kind, level, muted });
  }
  for (const [bar, beats] of bars.entries()) {
    for (let beat = 0; beat < beats; beat++, index++) {
      const length = 60 / (bpm + (ramp * index) / (count - 1));
      if (bar === Math.ceil(bars.length / 2) && beat === 1) {
        gaps.push((Math.round(elapsed * sr) * 1000) / sr);
        elapsed += length;
        continue;
      }
      const omit = bar % 2 === 1 && beat === beats - 1;
      const kind = beat % 2 ? 'snare' : 'kick';
      event(elapsed, kind, beat === 0 ? 0.68 : 0.45, omit ? added : main, omit);
      event(elapsed + length * division, beat % 3 === 0 ? 'hat' : 'key', 0.21, optional);
      if (dense) {
        event(elapsed + length * 0.25, 'hat', 0.11, optional);
        event(elapsed + length * 0.75, 'key', 0.18, optional);
      }
      elapsed += length;
    }
  }
  const layer = new Float32Array(Math.ceil((elapsed + 0.37) * sr));
  const backing = new Float32Array(layer.length);
  let seed = 517;
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  for (const { start, kind, level, muted } of parts) {
    const dest = muted ? layer : backing;
    let last = 0;
    for (let i = 0; i < sr * 0.235; i++) {
      const t = i / sr;
      const sine = (hz) => Math.sin(2 * Math.PI * hz * t);
      const n = noise();
      const value =
        kind === 'snare'
          ? (0.7 * n + 0.3 * sine(183)) * Math.exp(-28 * t)
          : kind === 'kick'
            ? sine(64 + 104 * Math.exp(-38 * t)) * Math.exp(-19 * t)
            : kind === 'hat'
              ? (n - last) * 0.6 * Math.exp(-70 * t)
              : (sine(358) + 0.45 * sine(716)) * Math.exp(-17 * t) * Math.min(1, t / 0.009);
      last = n;
      dest[start + i] += value * level;
    }
  }
  const mix = backing.map((v, i) => v + layer[i]);
  for (const [i, v] of mix.entries()) {
    assert(Math.abs(v) < 1 && Math.abs(backing[i]) < 1);
    if (!layer[i]) assert.equal(v, backing[i]);
  }
  // Dense ornaments are rendered by instrument, but the matching DP
  // must consume chronological times. Do not reorder the actual stems.
  optional.sort((a, b) => a - b);
  return { main, added, optional, gaps, backing, mix };
}

function evaluate(song, pcm) {
  const analysis = analyzeV3(pcm, sr);
  const versions = process.argv.includes('--reprise') ? ['strike-2', 'reprise-1'] : ['accent-1', 'strike-2'];
  const candidates = versions.map((compositionRevision) =>
    generateV3Set(analysis, song, { ...options, compositionRevision }),
  );
  const v2 = generateAllRfV2(analyzeSamples(pcm, sr), song, options.seed, options);
  return [v2, ...candidates].flatMap((set, i) =>
    set.map(({ chart }) => {
      assert(validateChart(chart).valid && chart.notes.length);
      const heads = [...new Set(chart.notes.map((n) => n.timeMs))];
      return { revision: ['v2', ...versions][i], difficulty: chart.metadata.difficulty, heads };
    }),
  );
}

function measure(heads, required, optional) {
  const used = new Set(matchAttacks(heads, required, 25).map(([i]) => i));
  const secondary = matchAttacks(
    heads.filter((t, i) => !used.has(i)),
    optional,
    25,
  ).length;
  const { matched, medianErrorMs, p95ErrorMs } = compareAttacks(heads, required, 25);
  return {
    matched,
    required: required.length,
    strict: matchAttacks(heads, required, 10).length,
    medianErrorMs,
    p95ErrorMs,
    secondary,
    other: heads.length - used.size - secondary,
  };
}

const digest = (pcm) => createHash('sha256').update(new Uint8Array(pcm.buffer)).digest('hex');
const results = [];
for (const [song, info] of Object.entries(signatures)) {
  const { main, added, optional, gaps, backing, mix } = arrangement(info);
  const required = [...main, ...added].sort((a, b) => a - b);
  const off = evaluate(song, backing);
  const on = evaluate(song, mix);
  const hits = (heads, times) => new Set(matchAttacks(heads, times, 25).map(([, j]) => j));
  const rows = on.map(({ revision, difficulty, heads }, i) => {
    assert.equal(revision, off[i].revision);
    assert.equal(difficulty, off[i].difficulty);
    const muted = off[i].heads,
      originally = hits(muted, main),
      retained = hits(heads, main);
    return {
      revision,
      difficulty,
      heads,
      muted,
      full: measure(heads, required, optional),
      ablated: measure(muted, main, optional),
      silentOn: hits(heads, gaps).size,
      silentOff: hits(muted, gaps).size,
      absentHits: hits(muted, added).size,
      presentHits: hits(heads, added).size,
      lostCommon: [...originally].filter((j) => !retained.has(j)).length,
      gainedCommon: [...retained].filter((j) => !originally.has(j)).length,
    };
  });
  results.push({
    song,
    main,
    added,
    optional,
    gaps,
    mixHash: digest(mix),
    backingHash: digest(backing),
    rows,
  });
  console.error(song, 'OK');
}
console.log(JSON.stringify({ sr, options, results }, null, 2));
