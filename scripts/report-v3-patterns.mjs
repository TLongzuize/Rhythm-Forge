// Compare chart geometry independently of the composer's internal scoring.
// Supply contour and recovery replay folders, optionally followed by pulse and intonation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [prior, current, pulse, intonation] = process.argv.slice(2);
function measure(notes) {
  const grouped = Map.groupBy(notes, (n) => n.timeMs);
  const times = [...grouped.keys()].sort((a, b) => a - b);
  const result = {
    heads: times.length,
    keys: notes.length,
    holds: notes.filter((n) => n.type === 'hold').length,
    chords: 0,
    jacks: 0,
    switches: 0,
    streams: 0,
    handstreams: 0,
    rests: 0,
    peakKeys: 0,
  };
  let first = 0,
    keys = 0,
    run = 1;
  for (const [i, t] of times.entries()) {
    const now = grouped.get(t);
    if (now.length > 1) result.chords++;
    keys += now.length;
    while (t - times[first] >= 1000) keys -= grouped.get(times[first++]).length;
    result.peakKeys = Math.max(keys, result.peakKeys);
    if (!i) continue;
    const previous = grouped.get(times[i - 1]),
      gap = t - times[i - 1];
    if (gap >= 600) result.rests++;
    if (gap <= 200 && now.some((n) => previous.some((p) => p.lane === n.lane))) result.jacks++;
    if (previous.length === 1 && now.length === 1 && previous[0].lane < 2 !== now[0].lane < 2)
      result.switches++;
    run = gap <= 180 ? run + 1 : 1;
    if (run >= 4) {
      const widths = times.slice(i - 3, i + 1).map((t) => grouped.get(t).length);
      if (widths.every((w) => w === 1)) result.streams++;
      if (widths.some((w) => w >= 3)) result.handstreams++;
    }
  }
  return result;
}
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
  const ranges = [['whole', 0, b.durationMs]];
  if (id === 'galaxy') ranges.push(['stress', 200000, 220000]);
  for (const [revision, engine] of [
    ['v2', b.engines.v2],
    ['contour-1', a.engines.v3],
    ['recovery-1', b.engines.v3],
    ...(latest ? [['pulse-1',latest.engines.v3]] : []),
    ...(next ? [['intonation-1',next.engines.v3]] : []),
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
