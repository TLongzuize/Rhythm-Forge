// Rejected alternatives remain offline. Do not move a chart in the player.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { compareAttacks } from './onset-matching.mjs';
const root = process.argv.slice(2).find((s) => s !== '--relative'),
  dir = 'benchmarks/v3-accents';
const load = (name) => JSON.parse(readFileSync(join(dir, name + '.json')));
const sr = 22050;
const origin = process.argv.includes('--relative') ? relativeOrigin : fixedOrigin;

function relativeOrigin(x) {
  const w = Math.round(sr * 0.003);
  const values = new Float64Array(Math.min(x.length, sr * 2));
  let energy = 0, peak = 0;
  for (let i = 0; i < values.length; i++) {
    energy += x[i] ** 2;
    if (i >= w) energy -= x[i - w] ** 2;
    if (i < w - 1) continue;
    values[i] = energy;
    peak = Math.max(peak, energy);
  }
  if (!peak) return 0;
  const start = values.findIndex((e) => e > peak * 0.05 ** 2) - w + 1;
  let marker = start;
  for (let i = start; i < Math.min(x.length, start + Math.round(sr * 0.01)); i++) {
    if (Math.abs(x[i]) > Math.abs(x[marker])) marker = i;
  }
  const step = Math.round(sr * 0.04);
  return marker - Math.ceil(marker / step) * step;
}

function fixedOrigin(x) {
  const w = Math.round(sr * 0.003),
    headroom = Math.round(sr * 0.01);
  let energy = 0;
  for (let i = 0; i < x.length; i++) {
    energy += x[i] ** 2;
    if (i >= w) energy -= x[i - w] ** 2;
    if (i >= w - 1 && energy > w * 0.003 ** 2) return Math.max(0, i - w + 1 - headroom);
  }
  return 0;
}
const rows = [];
for (const song of [
  'volatile-reaction',
  'deck-the-halls',
  'hall-of-the-mountain-king',
  'holiday-weasel',
  'mary-christmas',
  'the-snow-queen',
  'up-on-a-housetop',
  ...(root ? ['galaxy'] : []),
]) {
  const path =
    song === 'galaxy'
      ? join(
          root,
          readdirSync(root).find((f) => f.endsWith('Galaxy_Collapse.mp3'))
        )
      : 'public/winter/' + song + '.mp3';
  const source = load('outputs/' + song);
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', path, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 }
  );
  assert.equal(createHash('sha256').update(raw).digest('hex'), source.pcm);
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const shift = origin(pcm);
  const offsets = [];
  for (const padding of [0, 44, 88, 132, 553]) {
    for (const [name, gain, noise] of [
      ['clean', 1, 0],
      ['quiet', 0.7, 0],
      ['background', 1, 0.0008],
    ]) {
      const test = new Float32Array(padding + pcm.length);
      test.set(pcm, padding);
      let state = 77;
      for (let i = 0; i < test.length; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        test[i] = test[i] * gain + noise * (state / 2147483648 - 1);
      }
      offsets.push({ padding, name, errorSamples: origin(test) - padding - shift });
    }
  }
  const adjusted = shift >= 0 ? pcm.subarray(shift) : new Float32Array(pcm.length - shift);
  if (shift < 0) adjusted.set(pcm, -shift);
  const charts = generateV3Set(analyzeV3(adjusted, sr), song, source.settings);
  const scores = [];
  for (const { chart } of charts.slice(2)) {
    assert.equal(chart.generator.compositionRevision, 'accent-1');
    const { difficulty } = chart.metadata;
    const native = source.charts.find((r) => r.difficulty === difficulty && r.revision === 'accent-1').heads;
    const restored = [...new Set(chart.notes.map((n) => n.timeMs + (shift * 1000) / sr))];
    for (const reference of ['flux', 'network']) {
      const { cuts } = load('references/' + song + '.' + reference);
      for (const tolerance of [10, 25]) {
        const stats = [native, restored].map((times) => {
          const matched = cuts.reduce(
            (sum, cues, k) =>
              sum +
              compareAttacks(
                times.filter((t) => t >= k * 24000 && t < (k + 1) * 24000).map((t) => t - k * 24000),
                cues,
                tolerance
              ).matched,
            0
          );
          const annotated = cuts.reduce((n, c) => n + c.length, 0);
          return {
            detected: times.length,
            matched,
            annotated,
            f1: (2 * matched) / (times.length + annotated),
          };
        });
        scores.push({ difficulty, reference, tolerance, stats });
      }
    }
  }
  console.error(song, shift, Math.max(...offsets.map((r) => Math.abs(r.errorSamples))));
  rows.push({ song, shift, offsets, scores });
}
console.log(JSON.stringify(rows, null, 2));
