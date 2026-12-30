// Score the actual saved UI charts in their playback clock. Do not apply the
// separate raw decoder lag to the saved timestamps or to the fixed excerpts.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { engines, levels, owners, read, references, root } from './v3-audio-set.mjs';
import { evaluate, summarize } from './v3-clarity-metrics.mjs';

const evidence = join(root, 'verification/clarity');
const [previous = join(evidence, '314b4d0'), current = join(evidence, '0fb43aa')] = process.argv.slice(2);
console.log(
  'song,browser,resources,level,elapsedMs,mediaType,hit,joint,heads,flux25,flux10,fluxMedian,fluxP95,network25,network10,networkMedian,networkP95',
);
for (const engine of engines)
  for (const song of owners) {
    const mode = song === 'galaxy' ? 'compact' : 'volatile';
    const file = engine + '-' + mode + '.json';
    const [prior, data] = [previous, current].map((dir) => read(join(dir, file)));
    for (const record of [prior, data]) {
      assert.equal(record.engine, engine);
      assert.equal(record.mode, mode);
      assert.deepEqual(
        record.saved.map((s) => s.difficulty),
        levels,
      );
      assert(record.saved.every((s, i) => s.seed === 1337 + 7919 * i && s.clock === 'mpeg-gapless-1'));
    }
    assert.deepEqual(data.saved, prior.saved, file + ' saved note digests or settings changed');
    assert.deepEqual(data.results, prior.results, file + ' changed excerpt');
    const { excerpt } = references(song);
    for (const level of levels.slice(2)) {
      const item = data.results.find((q) => q.source === 'flux' && q.difficulty === level);
      const r = summarize(evaluate(item.heads, excerpt));
      assert.equal(r.flux25, item.matched);
      assert.equal(r.flux10, item.strict);
      const fields = [
        r.hit,
        r.joint,
        r.heads,
        r.flux25,
        r.flux10,
        r.fluxMedian,
        r.fluxP95,
        r.network25,
        r.network10,
        r.networkMedian,
        r.networkP95,
      ];
      console.log(
        [
          song,
          engine,
          item.resourceClass,
          level,
          data.elapsedMs,
          data.playback.mediaType,
          ...fields.map((n) => Number(n.toFixed(4))),
        ].join(','),
      );
    }
  }
