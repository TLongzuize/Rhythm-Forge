// Regenerate one or more recordings. Only numeric chart snapshots leave the process.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set, V3_ENGINE_REVISION } from '../src/v3/engine.js';
import { hash, settings, numeric, owners, recordings, root, saveNumeric, snapshot } from './v3-audio-set.mjs';

const refine = process.argv[2] === '--refine';
const [folder, ...songs] = process.argv.slice(refine ? 3 : 2);
const previous = refine ? 'clarity-2' : 'clarity-1';
const revision = refine ? 'clarity-3' : 'clarity-2';
const options = revision === V3_ENGINE_REVISION ? settings : { ...settings, compositionRevision: revision };
const output = process.env.RF_NUMERIC_OUTPUT;
assert(output && songs.length, 'Set RF_NUMERIC_OUTPUT to a new directory and pass a folder or - and explicit tracks');
const getPath = recordings(folder === '-' ? undefined : folder);
for (const song of songs) {
  assert(!existsSync(join(output, song + '.json.gz')), 'Choose a new output for ' + song);
  const { source, pcm, sets } = numeric(join(root, refine ? 'short' : 'reference'), song);
  const bytes = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', getPath(song), '-ac', '1', '-ar', '22050', '-f', 'f32le', '-',
  ], { maxBuffer: 128e6 });
  assert.equal(hash(bytes), pcm);
  const analysis = analyzeV3(new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4), 22050);
  const charts = generateV3Set(analysis, song, options);
  const next = snapshot(charts, revision, song);
  assert.deepEqual(next.slice(0, 2), sets[previous].slice(0, 2));
  if (owners.includes(song)) {
    const prior = generateV3Set(analysis, song, { ...settings, compositionRevision: previous });
    assert.deepEqual(snapshot(prior, previous, song), sets[previous]);
    const traced = generateV3Set(analysis, song, { ...options, traceEvents: true });
    assert.deepEqual(traced.map(c => c.chart), charts.map(c => c.chart));
  }
  saveNumeric(output, { song, source, pcm, settings, sets: { [revision]: next } });
  console.log(song);
}
