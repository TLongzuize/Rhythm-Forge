// Local, self-contained listening test. Embed the unmodified Lite player and
// the licensed Volatile excerpt. Galaxy audio stays on the player's device.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeSamples, validateChart } from '../src/core.js';

const [audio, lite, destination, option] = process.argv.slice(2);
const reprise = option === '--reprise';
const strike = reprise || option === '--strike';
const accent = strike || option === '--accent';
const groove = accent || option === '--groove';
const compareDefault = groove || option === '--intonation';
assert(!option || option === '--pulse' || compareDefault);
const versions = compareDefault ? ['v2',reprise ? 'reprise-1' : strike ? 'strike-2' : accent ? 'accent-1' : groove ? 'groove-1' : 'intonation-1'] : option ? ['recovery-1','pulse-1'] : ['contour-1','recovery-1'];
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
const snippet = name => run([
  '-i',
  'public/winter/'+name+'.mp3',
  '-ss',
  reprise && name === 'volatile-reaction' ? '18.8' : '20',
  '-t',
  reprise && name === 'volatile-reaction' ? '26.4' : '24',
  '-ac',
  '1',
  '-ar',
  '22050',
  '-f',
  'wav',
  '-',
]);
const wav = snippet('volatile-reaction');
const fairy = compareDefault ? snippet('sugar-plum') : null;
// Compare coarse energy, never embed private audio in the review file.
// Decoders can disagree by an MP3 encoder delay even on identical bytes.
let original;
function sourceInfo(pcm) {
  const block = 88;
  const probes = [200, 210, 219].map((sec) => {
    const at = sec * 22050;
    const energy = Array.from({ length: 128 }, (_, i) => {
      let sum = 0;
      for (let j = 0; j < block; j++) sum += pcm[at + i * block + j] ** 2;
      return Math.round(255 * Math.sqrt(sum / block));
    });
    return { at, energy };
  });
  return {
    sha256: ref.sourceSha256, bytes: statSync(full).size, block, probes,
    start: Math.round(excerpt.fromMs * 22.05), frames: Math.round(excerpt.durationMs * 22.05),
  };
}
// The immutable V2 control can be reused across review builds. Require
// the audited source, PCM and exact notes for all four difficulties.
function galaxyControl(folder) {
  const baseline = read('benchmarks/v3-accents/outputs/galaxy.json');
  const entry = read(join(folder, ref.sourceSha256 + '.json'));
  assert.equal(entry.hash, ref.sourceSha256);
  assert.equal(entry.pcmHash, ref.pcmSha256);
  const { charts } = entry.engines.v2;
  assert.equal(charts.length,4);
  return charts.map((chart,i)=>{
    const frozen = baseline.charts[i];
    assert.equal(frozen.revision,'v2');
    assert.equal(chart.metadata.difficulty,frozen.difficulty);
    assert.equal(hash(JSON.stringify(chart.notes)),frozen.notesHash);
    assert(validateChart(chart).valid);
    return {chart};
  });
}
const pairs = [];
for (const track of compareDefault ? ['volatile','galaxy','fairy'] : ['volatile','galaxy']) {
  const galaxy = track === 'galaxy';
  const whole = reprise && track === 'volatile';
  const cut = galaxy ? excerpt : whole ? { start:20, end:44, fromMs:18800, durationMs:26400 } : null;
  const expected = reprise && cut ? read('benchmarks/v3-reprise/outputs/' +
    (galaxy ? 'galaxy' : 'volatile-reaction') + '.json') : null;
  const bytes = run(
    ['-i', galaxy ? full : whole ? 'public/winter/volatile-reaction.mp3' : '-', '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    galaxy || whole ? undefined : track === 'fairy' ? fairy : wav
  );
  if (expected) assert.equal(hash(bytes), expected.pcm);
  if (galaxy) assert.equal(hash(bytes), ref.pcmSha256);
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  if (galaxy && groove) original = sourceInfo(pcm);
  const a = analyzeV3(pcm, 22050);
  const title = galaxy ? 'Galaxy Collapse' : track === 'fairy' ? 'Dance of the Sugar Plum Fairy' : 'Volatile Reaction';
  const cache = galaxy && strike && process.env.RF_REVIEW_V2_CACHE;
  const sets = versions.map((compositionRevision) =>
    compositionRevision === 'v2' && cache ? galaxyControl(cache) :
    compositionRevision === 'v2' ? generateAllRfV2(analyzeSamples(pcm,22050),title,1337,
      { seed:1337, mode:'balanced',densityScale:1,minConfidence:.1, ...(!cut ? {offsetOverrideMs:0} : {}) }) :
    generateV3Set(a, title, {
      compositionRevision,
      mode: 'balanced',
      densityScale: 1,
      seed: 1337,
      minConfidence: 0.1,
      ...(!cut ? { offsetOverrideMs: 0 } : {}),
    })
  );
  for (const index of galaxy ? [2, 3] : track === 'fairy' ? [3] : [2]) {
    const first = galaxy ? galaxyFirst : randomInt(2);
    const charts = [first, 1 - first].map((v, i) => {
      const source = sets[v][index].chart;
      if (expected) {
        const known = expected.charts.find(c=>c.revision === versions[v] && c.difficulty === source.metadata.difficulty);
        assert.equal(hash(JSON.stringify(source.notes)), known.notesHash);
      }
      const notes = source.notes
        .filter((n) => !cut || (n.timeMs >= cut.start * 1000 && n.timeMs < cut.end * 1000))
        .map(({ timeMs, endTimeMs, type, lane }, id) => ({
          id: 'note-' + id,
          lane,
          type,
          timeMs: timeMs - (cut?.fromMs ?? 0),
          ...(type === 'hold' ? { endTimeMs: endTimeMs - (cut?.fromMs ?? 0) } : {}),
        }));
      const chart = {
        schemaVersion: 1,
        chartId: (reprise ? 'reprise-review-' : strike ? 'strike-review-' : accent ? 'accent-review-' : groove ? 'groove-review-' : compareDefault ? 'intonation-review-' : option ? 'pulse-review-' : 'review-') + pairs.length + '-' + i,
        metadata: {
          difficulty: source.metadata.difficulty,
          title: title + ' · ' + 'AB'[i],
          offsetMs: 0,
          bpm: source.metadata.bpm,
          audioDurationMs: cut?.durationMs ?? 24000,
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
  original,
  ...(fairy ? { fairy:fairy.toString('base64') } : {}),
  galaxyStart: excerpt.fromMs / 1000,
  pairs,
  hash: excerpt.audioSha,
  wav: wav.toString('base64'),
  player: readFileSync(lite).toString('base64'),
};
const template = readFileSync('benchmarks/v3-recovery/player.html', 'utf8')
  .replace('/*AUDIO_ALIGNMENT*/', () => readFileSync('benchmarks/v3-recovery/audio-alignment.js', 'utf8').trimEnd());
writeFileSync(
  destination,
  template.replace('/*LOCAL_DATA*/', () => JSON.stringify(data)),
  { flag: 'wx' }
);
console.log('Local review', hash(readFileSync(destination)));
