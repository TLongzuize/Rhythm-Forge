// node scripts/benchmark-v3-consistency.mjs [owner-directory|-] [song ...]
// Process each entire song once. Never cut or pad before chart generation.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { analyzeSamples, generateAllDifficulties } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set, V3_ENGINE_REVISION } from '../src/v3/engine.js';
import {
  root,
  settings,
  references,
  recordings,
  controls,
  reserve,
  historical,
  hash,
  snapshot,
  saveNumeric,
  levels,
} from './v3-audio-set.mjs';

const [folder, ...selected] = process.argv.slice(2);
const getPath = recordings(folder === '-' ? undefined : folder);
const prior = 'reprise-1';
const versions = [...new Set([prior, 'focus-1', 'clarity-1', 'clarity-2', 'clarity-3', V3_ENGINE_REVISION])];
const out = process.env.RF_NUMERIC_OUTPUT || root + '/reference';
for (const song of selected.length ? selected : [...controls, ...reserve]) {
  const { source, pcm } = references(song);
  const start = performance.now();
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', getPath(song), '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 },
  );
  assert.equal(hash(buf), pcm, song);
  const samples = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  const legacy = analyzeSamples(samples, 22050);
  const sets = {};
  for (const [revision, gen] of [
    ['v1', generateAllDifficulties],
    ['v2', generateAllRfV2],
  ]) {
    sets[revision] = snapshot(gen(legacy, song, settings.seed, settings), revision, song);
  }
  const t = performance.now();
  const analysis = analyzeV3(samples, 22050);
  const elapsed = performance.now() - t;
  for (const compositionRevision of versions) {
    const opts = { ...settings, compositionRevision };
    const charts = generateV3Set(analysis, song, opts);
    if (compositionRevision === V3_ENGINE_REVISION) {
      const traced = generateV3Set(analysis, song, { ...settings, traceEvents: true });
      assert.deepEqual(
        traced.map((c) => c.chart),
        charts.map((c) => c.chart),
        'trace changed ' + song,
      );
    }
    sets[compositionRevision] = snapshot(charts, compositionRevision, song);
  }
  const old = historical(song);
  if (old) {
    assert.equal(old.source, source);
    assert.equal(old.pcm, pcm);
    assert.deepEqual(old.settings, settings);
    for (const revision of ['v2', prior]) {
      for (const [i, d] of levels.entries()) {
        const saved = old.charts.find((c) => c.revision === revision && c.difficulty === d);
        assert.equal(sets[revision][i].notesHash, saved.notesHash, [song, revision, d].join(' '));
      }
    }
  }
  assert.equal(hash(buf), pcm);
  saveNumeric(out, { song, source, pcm, settings, frames: samples.length, sets });
  console.log(
    JSON.stringify({
      song,
      analysisMs: Math.round(elapsed),
      totalMs: Math.round(performance.now() - start),
      highWaterKiB: process.resourceUsage().maxRSS,
    }),
  );
}
