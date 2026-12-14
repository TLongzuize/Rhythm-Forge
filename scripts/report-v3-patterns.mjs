// Compare chart geometry independently of the composer's internal scoring.
// Supply contour and recovery replay folders, optionally followed by pulse, intonation and groove.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { measure } from './v3-geometry.mjs';

const [prior, current, pulse, intonation, groove] = process.argv.slice(2);
const lines = readFileSync('benchmarks/v3-recovery/digests.csv', 'utf8').trim().split(/\r?\n/).slice(1);
let header;
for (const line of lines) {
  const [id, hash, pcm, v2, contour, recovery] = line.split(',');
  const read = (folder) => JSON.parse(readFileSync(join(folder, hash + '.json')));
  const a = read(prior),
    b = read(current);
  assert.equal(a.pcmHash, pcm);
  assert.equal(b.pcmHash, pcm);
  assert.equal(a.engines.v2.digest, v2);
  assert.equal(b.engines.v2.digest, v2);
  assert.equal(a.engines.v3.digest, contour);
  assert.equal(b.engines.v3.digest, recovery);
  const latest = pulse && read(pulse);
  if (latest) {
    assert.equal(latest.pcmHash, pcm);
    assert.equal(latest.engines.v2.digest, v2);
    for (const chart of latest.engines.v3.charts) assert.equal(chart.generator.compositionRevision, 'pulse-1');
  }
  const next = intonation && read(intonation);
  if (next) {
    assert.equal(next.pcmHash, pcm);
    assert.equal(next.engines.v2.digest, v2);
    for (const chart of next.engines.v3.charts) assert.equal(chart.generator.compositionRevision, 'intonation-1');
  }
  const final = groove && read(groove);
  if (final) {
    assert.equal(final.pcmHash, pcm);
    assert.equal(final.engines.v2.digest, v2);
    for (const chart of final.engines.v3.charts) assert.equal(chart.generator.compositionRevision, 'groove-1');
  }
  const ranges = [['whole', 0, b.durationMs]];
  if (id === 'galaxy') ranges.push(['stress', 200000, 220000]);
  for (const [revision, engine] of [
    ['v2', b.engines.v2],
    ['contour-1', a.engines.v3],
    ['recovery-1', b.engines.v3],
    ...(latest ? [['pulse-1',latest.engines.v3]] : []),
    ...(next ? [['intonation-1',next.engines.v3]] : []),
    ...(final ? [['groove-1',final.engines.v3]] : []),
  ]) {
    for (const chart of engine.charts)
      for (const [section, start, end] of ranges) {
        const row = {
          id,
          section,
          revision,
          difficulty: chart.metadata.difficulty,
          ...measure(chart.notes.filter((n) => n.timeMs >= start && n.timeMs < end)),
        };
        if (!header) console.log((header = Object.keys(row).join(',')));
        console.log(Object.values(row).join(','));
      }
  }
}
