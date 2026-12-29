// Counterfactual gates on the same real layouts. Only the measured peak
// list changes. No marker or per-song label enters the selection.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { analyzeV3, interpretTimeline } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { recoverStrikes } from '../src/v3/strike.js';

const hash = (data) => createHash('sha256').update(data).digest('hex');
const root = 'benchmarks/v3-reprise/outputs';
const original = 'benchmarks/v3-bound/outputs';
const paths = new Map();
const owner = process.argv[2];
for (const dir of owner ? ['public/winter', owner] : ['public/winter']) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.mp3'))) {
    const path = join(dir, file);
    paths.set(hash(readFileSync(path)), path);
  }
}
console.log('song,difficulty,arm,count,flux,network,timesMs');
for (const file of readdirSync(original)
  .sort()
  .filter((f) => f.endsWith('.json'))) {
  const { song, source, settings, pcm, charts } = JSON.parse(readFileSync(join(root, file)));
  if (!paths.has(source) && !owner) continue;
  assert(paths.has(source), song);
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', paths.get(source), '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 },
  );
  assert.equal(hash(buf), pcm);
  const analysis = analyzeV3(new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), 22050);
  const baseline = generateV3Set(analysis, song, { ...settings, compositionRevision: 'strike-2' }).map(
    (r) => r.chart,
  );
  const tl = interpretTimeline(analysis, settings);
  const pathsFor = ['v3-bound', 'v3-lock', 'v3-accents'].map((d) => 'benchmarks/' + d + '/references/');
  const dir = pathsFor.find((d) => readdirSync(d).includes(song + '.flux.json'));
  const refs = ['flux', 'network'].map((k) => JSON.parse(readFileSync(dir + song + '.' + k + '.json')).cuts);
  for (const {
    notes,
    metadata: { difficulty },
  } of baseline.slice(2)) {
    const expected = (rev) => charts.find((c) => c.revision === rev && c.difficulty === difficulty).notesHash;
    assert.equal(hash(JSON.stringify(notes)), expected('strike-2'));
    const attacks = tl.transients.filter((p) => p.height >= 1.65);
    for (const [arm, overrides] of Object.entries({
      backed: { isolated: [] },
      regularOnly: { isolated: tl.isolated.map(({ timeMs }) => ({ timeMs })), transients: [] },
      isolated: { transients: [] },
      broad: { isolated: attacks.map(({ timeMs }) => ({ timeMs, cleanTail: true })) },
      combined: {},
    })) {
      const edits = [];
      const out = recoverStrikes({ ...tl, ...overrides }, notes, { ...settings, difficulty }, edits);
      if (arm === 'combined') assert.equal(hash(JSON.stringify(out)), expected('reprise-1'));
      const extra = edits.map((e) => e.note.timeMs);
      // Even two tolerance windows cannot overlap across a new head.
      // This allows an exact count of independent additional matches.
      for (const t of extra) assert(out.every((n) => n.timeMs === t || Math.abs(n.timeMs - t) > 50));
      const gains = refs.map(
        (cuts) =>
          extra.filter((t) => cuts[Math.floor(t / 24000)].some((r) => Math.abs((t % 24000) - r) <= 25))
            .length,
      );
      console.log([song, difficulty, arm, extra.length, ...gains, extra.join(' ')].join(','));
    }
  }
}
