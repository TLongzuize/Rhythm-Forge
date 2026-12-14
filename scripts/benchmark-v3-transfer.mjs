// Locked repository-audio checks. Compare the two V3 revisions and V2
// on full songs. Score only the intervals in v3-groove/PROTOCOL.md.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { measure } from './v3-geometry.mjs';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const songs = [
  'mega-hyper-ultrastorm',
  'krampus-workshop',
  'march-of-the-spoons',
  'mountain-emperor',
  'reawakening',
  'jingle-bells'
];
const settings = { seed: 1337, mode: 'balanced', densityScale: 1, minConfidence: 0.1 };
const rate = 22050,
  rows = [];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const first = process.argv.includes('--volatile');
const revisions = process.argv.includes('--strike') ? ['v2','accent-1','strike-2'] : process.argv.includes('--accent') ? ['v2','groove-1','accent-1'] : ['v2','intonation-1','groove-1'];
// Optional fast rerun. Reuse only the V2 reference after checking the exact
// decoded PCM, labels, windows, rate and settings. Regenerate both V3 variants.
const cache = process.argv.includes('--reuse-v2') &&
  JSON.parse(readFileSync('benchmarks/v3-accents/' + (first ? 'volatile' : 'transfer') + '.json'));
if (cache) {
  assert.deepEqual(cache.settings, settings);
  assert.equal(cache.rate, rate);
}
for (const song of first ? ['volatile-reaction'] : songs) {
  const raw = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      'public/winter/' + song + '.mp3',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-f',
      'f32le',
      '-'
    ],
    { maxBuffer: 128e6 }
  );
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const pcmHash = hash(raw);
  const labels = JSON.parse(readFileSync('benchmarks/v3-pulse/targets.json'));
  const stored = cache && cache.rows.filter(r => r.song === song);
  if (stored) assert(stored.length === 2 && stored.every(r => r.pcmHash === pcmHash));
  const cuts = first
    ? [
        { start: 20, samples: 24 * rate, targets: labels.volatile },
        { start: 80, samples: 24 * rate, targets: labels.volatileReserve }
      ]
    : JSON.parse(execFileSync('python3', ['scripts/reference-v3-pulse.py', '--transfer'], { input: raw }));
  const analysis = analyzeV3(pcm, rate);
  const sets = revisions.slice(cache ? 1 : 0).map((revision) => {
    const charts =
      revision === 'v2'
        ? generateAllRfV2(analyzeSamples(pcm, rate), song, settings.seed, settings)
        : generateV3Set(analysis, song, { ...settings, compositionRevision: revision });
    assert.equal(hash(raw), pcmHash);
    assert.equal(charts.length, 4);
    for (const { chart, diagnostics } of charts) {
      assert(validateChart(chart).valid && chart.notes.length);
      if (revision !== 'v2') {
        assert.equal(chart.generator.compositionRevision, revision);
        assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
      }
    }
    return { revision, charts };
  });
  for (const { start, samples, targets } of cuts) {
    const results = [];
    if (stored) {
      const window = stored.find(r => r.start === start && r.samples === samples);
      assert.deepEqual(window.targets, targets);
      results.push(...window.results.filter(r => r.revision === 'v2'));
      assert.deepEqual(results.map(r => r.difficulty), ['easy','normal','hard','expert']);
    }
    for (const { revision, charts } of sets) {
      for (const { chart } of charts) {
        const notes = chart.notes.filter(
          (n) => n.timeMs >= start * 1000 && n.timeMs < (start + samples / rate) * 1000
        );
        const heads = [...new Set(notes.map((n) => n.timeMs - start * 1000))];
        const pairs = matchAttacks(heads, targets, 25);
        const errors = pairs.map(([i, j]) => heads[i] - targets[j]);
        const used = new Set(pairs.map(([, j]) => j));
        results.push({
          revision,
          difficulty: chart.metadata.difficulty,
          ...compareAttacks(heads, targets, 25),
          strictMatches: matchAttacks(heads, targets, 10).length,
          earlyOver10: errors.filter((e) => e < -10).length,
          lateOver10: errors.filter((e) => e > 10).length,
          misses: targets.filter((_, i) => !used.has(i)),
          patterns: measure(notes),
          heads
        });
      }
    }
    rows.push({ song, pcmHash, start, samples, targets, results });
  }
  console.error(song, pcm.length / rate, cuts.length);
}
console.log(JSON.stringify({ settings, rate, rows }, null, 2));
