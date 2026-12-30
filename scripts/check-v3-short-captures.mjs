// Reuse verified browser captures. This exercises generation, not the decoder or UI.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeMp3Signal } from '../src/v3/resample.js';
import { engines, hash, levels, numeric, owners, references, root, settings, snapshot } from './v3-audio-set.mjs';
import { changes, evaluate, geometry, shape, summarize } from './v3-clarity-metrics.mjs';

const [directory, ...songs] = process.argv.slice(2);
assert(directory && songs.length, 'Pass the capture directory and volatile-reaction or galaxy');
for (const song of songs) {
  assert(owners.includes(song));
  const { excerpt } = references(song);
  for (const engine of engines) {
    const base = numeric(join(root, 'native', engine), song);
    const bytes = readFileSync(join(directory, [song, engine, 44100].join('-') + '.f32'));
    assert.equal(hash(bytes), base.nativeDigest);
    const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    const { start, length } = base.region;
    const input = analyzeMp3Signal(pcm.subarray(start, start + length), 44100);
    assert.equal(input.length, base.frames);
    const charts = generateV3Set(analyzeV3(input, 22050), song, settings);
    const next = snapshot(charts, 'clarity-2', song);
    assert.deepEqual(next.slice(0, 2), base.sets.clarity.slice(0, 2));
    for (const i of [2, 3]) {
      const before = shape(base.sets.clarity[i], base.shift);
      const after = shape(next[i], base.shift);
      const { added, moved } = changes(before, after);
      assert(!moved.length && geometry(after).closedPeak <= 18);
      const score = chart => summarize(evaluate(chart.heads, excerpt, added));
      const old = score(before), current = score(after);
      console.log(JSON.stringify({ song, engine, level: levels[i], old, current, added: [...added] }));
      assert(current.hit >= old.hit);
    }
  }
}
