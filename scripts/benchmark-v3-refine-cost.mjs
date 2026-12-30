// Isolate warm composition from audio decoding, worker startup, storage and rendering.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { hash, numeric, read, recordings, references, root, settings } from './v3-audio-set.mjs';

const [folder, source = 'fixture'] = process.argv.slice(2);
assert(['fixture', 'volatile-reaction'].includes(source));
const fixture = source === 'fixture';
assert(folder, 'Pass the output folder of benchmark-v3-acceptance.mjs');
const path = fixture ? join(folder, 'Signal-Shift.wav') : recordings()(source);
const bytes = execFileSync('ffmpeg', [
  '-v', 'error', '-i', path, '-ar', '22050', '-ac', '1', '-f', 'f32le', '-',
], { maxBuffer: 32e6 });
const pcm = hash(bytes);
assert.equal(pcm, fixture ? read(join(folder, 'scores.json')).rows[0].hash : references(source).pcm);
const input = analyzeV3(new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4), 22050);
const versions = ['clarity-2', 'clarity-3'];
const rows = [];
const fingerprints = {};
// Alternate AB / BA after warming both paths. Include all four difficulties.
for (let i = -4; i < 20; i++) {
  for (const compositionRevision of i % 2 ? versions.toReversed() : versions) {
    const start = performance.now();
    const charts = generateV3Set(input, fixture ? 'Signal Shift' : source, { ...settings, compositionRevision });
    const ms = performance.now() - start;
    if (!fixture && i === -4) {
      const file = compositionRevision === 'clarity-2' ? 'short' : 'refine';
      const expected = numeric(join(root, file), source).sets[compositionRevision];
      assert.deepEqual(charts.map(c => hash(JSON.stringify(c.chart.notes))), expected.map(c => c.notesHash));
    }
    const digest = hash(JSON.stringify(charts.map(c => c.chart.notes)));
    fingerprints[compositionRevision] ??= digest;
    assert.equal(digest, fingerprints[compositionRevision]);
    if (i >= 0) rows.push({ i, compositionRevision, ms: +ms.toFixed(3) });
  }
}
console.log(JSON.stringify({ node: process.version, source, pcm, settings, fingerprints, rows }, null, 2));
