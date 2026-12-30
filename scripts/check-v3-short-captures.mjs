// Reuse verified browser captures. This exercises generation, not the decoder or UI.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeMp3Signal } from '../src/v3/resample.js';
import { clarityRun, engines, hash, levels, numeric, owners, references, root, settings, snapshot } from './v3-audio-set.mjs';
import { changes, evaluate, geometry, pool, shape, summarize } from './v3-clarity-metrics.mjs';

const { key, directory, songs, prior, revision } = clarityRun(process.argv.slice(2));
const refine = key === 'refine';
assert(directory && songs.length, 'Pass the capture directory and volatile-reaction or galaxy');
for (const song of songs) {
  assert(owners.includes(song));
  const { excerpt, windows } = references(song);
  for (const engine of engines) {
    const base = numeric(join(root, 'native', engine), song);
    const bytes = readFileSync(join(directory, [song, engine, 44100].join('-') + '.f32'));
    assert.equal(hash(bytes), base.nativeDigest);
    const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    const { start, length } = base.region;
    const input = analyzeMp3Signal(pcm.subarray(start, start + length), 44100);
    assert.equal(input.length, base.frames);
    const analysis = analyzeV3(input, 22050);
    const generate = compositionRevision =>
      snapshot(generateV3Set(analysis, song, { ...settings, compositionRevision }), compositionRevision, song);
    const previous = key === 'short' ? base.sets.clarity : generate(prior);
    const next = generate(revision);
    assert.deepEqual(next.slice(0, 2), previous.slice(0, 2));
    for (const i of [2, 3]) {
      const before = shape(previous[i], base.shift);
      const after = shape(next[i], base.shift);
      const { added, moved } = changes(before, after);
      if (refine) {
        assert.equal(added.size, 0);
        assert(moved.every(([a, b]) => Math.abs(b - a) <= 24 + 1e-8));
      } else assert(!moved.length);
      assert(geometry(after).closedPeak <= 18);
      const score = chart => summarize(evaluate(chart.heads, excerpt, added));
      const old = score(before), current = score(after);
      const whole = chart => summarize(pool(windows.map(w => evaluate(chart.heads, w, added))));
      const detail = key === 'subdivide' ? { before: whole(before), after: whole(after) } : {};
      console.log(JSON.stringify({
        song, engine, level: levels[i], old, current,
        ...(refine ? { moved: moved.length } : {}), added: [...added], ...detail,
      }));
      assert(current.hit >= old.hit);
    }
  }
}
