// Use existing madmom and flux references or regenerate with reference-v3-accents.py.
// Only timings, geometry and hashes are written. V2 cache is optional.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { measure } from './v3-geometry.mjs';

const [out, audio, cache] = process.argv.slice(2);
assert(out, 'Supply output directory, optional private audio folder and optional V2 replay cache');
const read = (p) => JSON.parse(readFileSync(p));
const hash = (data) => createHash('sha256').update(data).digest('hex');
const src = 'benchmarks/v3-accents/references';
const settings = { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1 };
const pub = 'public/winter';
const files = [pub, ...(audio ? [audio] : [])].flatMap((root) =>
  readdirSync(root)
    .filter((f) => f.endsWith('.mp3'))
    .map((f) => join(root, f))
);
const paths = new Map(files.map((f) => [hash(readFileSync(f)), f]));
const songs = readdirSync(src)
  .filter((s) => s.endsWith('.flux.json'))
  .map((s) => s.split('.')[0])
  .sort();
mkdirSync(out, { recursive: true });
for (const song of songs) {
  const ref = read(join(src, song + '.flux.json'));
  if (!paths.has(ref.source) && !audio) continue;
  const file = paths.get(ref.source);
  assert(file, song + ' mismatch');
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 }
  );
  assert.equal(hash(buf), ref.pcm);
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const analysis = analyzeV3(pcm, 22050);
  const result = { song, settings, source: ref.source, pcm: ref.pcm, charts: [] };
  const generate = (compositionRevision, opts = {}) =>
    generateV3Set(analysis, song, { ...settings, compositionRevision, ...opts });
  const prior = generate('groove-1');
  const now = generate('accent-1');
  const traced = generate('accent-1', { traceEvents: true });
  assert.deepEqual(
    traced.map((x) => x.chart),
    now.map((x) => x.chart)
  );
  const v2path = cache && join(cache, ref.source + '.json');
  let baseline;
  if (v2path && existsSync(v2path)) {
    const cached = read(v2path);
    assert.equal(cached.pcmHash, ref.pcm);
    assert.equal(cached.hash, ref.source);
    const { charts, digest } = cached.engines.v2;
    assert.equal(hash(JSON.stringify(charts.map((c) => c.notes))), digest);
    baseline = charts.map((chart) => ({ chart }));
  } else baseline = generateAllRfV2(analyzeSamples(pcm, 22050), song, settings.seed, settings);
  for (const [revision, set] of [
    ['v2', baseline],
    ['groove-1', prior],
    ['accent-1', now],
  ]) {
    assert.equal(set.length, 4);
    for (const [i, { chart, diagnostics }] of set.entries()) {
      const { difficulty } = chart.metadata;
      assert.equal(difficulty, ['easy', 'normal', 'hard', 'expert'][i]);
      const notes = chart.notes;
      assert(validateChart(chart).valid && notes.length, song + ' ' + revision + ' ' + difficulty);
      if (revision !== 'v2') {
        assert.equal(chart.generator.compositionRevision, revision);
        assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
      }
      if (revision === 'accent-1') {
        const base = prior[i].chart.notes;
        if (i < 2) assert.deepEqual(notes, base);
        const holds = (ns) => ns.filter((n) => n.type === 'hold');
        assert.deepEqual(holds(notes), holds(base));
        const entries = new Set(base.map((n) => n.timeMs));
        const extra = notes.filter((n) => !entries.has(n.timeMs)).map((n) => n.timeMs);
        const trace = traced[i].diagnostics.lineage.filter((e) => e.replacedTimes).map((e) => e.finalMs);
        assert.deepEqual(trace, extra);
      }
      result.charts.push({
        revision,
        difficulty,
        geometry: measure(notes),
        notesHash: hash(JSON.stringify(notes)),
        heads: [...new Set(notes.map((n) => n.timeMs))].sort((a, b) => a - b),
      });
    }
  }
  assert.equal(hash(buf), ref.pcm);
  writeFileSync(join(out, song + '.json'), JSON.stringify(result) + '\n');
  console.log(song, 'OK');
}
