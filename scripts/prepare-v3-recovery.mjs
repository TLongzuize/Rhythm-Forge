// Local, self-contained listening test. Embed the unmodified Lite player and
// the licensed Volatile excerpt. Galaxy audio stays on the player's device.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { validateChart } from '../src/core.js';

const [audio, lite, destination, option] = process.argv.slice(2);
assert(!option || option === '--pulse');
const versions = option ? ['recovery-1','pulse-1'] : ['contour-1','recovery-1'];
// With the AB / BA / AB instructions each Galaxy side should get one
// first exposure. Keep the assignment hidden until after the player votes.
const galaxyFirst = randomInt(2);
assert(destination, 'Supply audio_file_to_test, Lite HTML and a new HTML output path.');
const read = (path) => JSON.parse(readFileSync(path));
const hash = (b) => createHash('sha256').update(b).digest('hex');
const { filename, excerpt } = read('benchmarks/v3-player-acceptance/exports/results.json').rows.find(
  (r) => r.track === 'galaxy'
);
const full = join(audio, filename);
const ref = read('benchmarks/v3-event-validation/reference.json').cuts.find(
  (c) => c.track === 'galaxy' && c.start === 200
);
assert.equal(hash(readFileSync(full)), ref.sourceSha256);
const run = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 64e6 });
const wav = run([
  '-i',
  'public/winter/volatile-reaction.mp3',
  '-ss',
  '20',
  '-t',
  '24',
  '-ac',
  '1',
  '-ar',
  '22050',
  '-f',
  'wav',
  '-',
]);
const pairs = [];
for (const galaxy of [false, true]) {
  const bytes = run(
    ['-i', galaxy ? full : '-', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    galaxy ? undefined : wav
  );
  if (galaxy) assert.equal(hash(bytes), ref.pcmSha256);
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const a = analyzeV3(pcm, 22050);
  const title = galaxy ? 'Galaxy Collapse' : 'Volatile Reaction';
  const sets = versions.map((compositionRevision) =>
    generateV3Set(a, title, {
      compositionRevision,
      mode: 'balanced',
      densityScale: 1,
      seed: 1337,
      minConfidence: 0.1,
      ...(!galaxy ? { offsetOverrideMs: 0 } : {}),
    })
  );
  for (const index of galaxy ? [2, 3] : [2]) {
    const first = galaxy ? galaxyFirst : randomInt(2);
    const charts = [first, 1 - first].map((v, i) => {
      const source = sets[v][index].chart;
      const notes = source.notes
        .filter((n) => !galaxy || (n.timeMs >= excerpt.start * 1000 && n.timeMs < excerpt.end * 1000))
        .map(({ timeMs, endTimeMs, type, lane }, id) => ({
          id: 'note-' + id,
          lane,
          type,
          timeMs: timeMs - (galaxy ? excerpt.fromMs : 0),
          ...(type === 'hold' ? { endTimeMs: endTimeMs - (galaxy ? excerpt.fromMs : 0) } : {}),
        }));
      const chart = {
        schemaVersion: 1,
        chartId: (option ? 'pulse-review-' : 'review-') + pairs.length + '-' + i,
        metadata: {
          difficulty: source.metadata.difficulty,
          title: title + ' · ' + 'AB'[i],
          offsetMs: 0,
          bpm: source.metadata.bpm,
          audioDurationMs: galaxy ? excerpt.durationMs : 24000,
        },
        notes,
      };
      assert(notes.length && validateChart(chart).valid);
      assert(notes.every((n) => (n.endTimeMs ?? n.timeMs) <= chart.metadata.audioDurationMs));
      return chart;
    });
    assert.notDeepEqual(charts[0].notes, charts[1].notes);
    pairs.push({ title, charts, first: versions[first] });
  }
}
const data = {
  candidate: versions[1],
  galaxyStart: excerpt.fromMs / 1000,
  pairs,
  hash: excerpt.audioSha,
  wav: wav.toString('base64'),
  player: readFileSync(lite).toString('base64'),
};
const template = readFileSync('benchmarks/v3-recovery/player.html', 'utf8');
writeFileSync(
  destination,
  template.replace('/*LOCAL_DATA*/', () => JSON.stringify(data)),
  { flag: 'wx' }
);
console.log('Local review', hash(readFileSync(destination)));
