// Leading-silence challenge. Keep the original clocks and the exact known
// sample shift. No learned alignment and no re-selection of the excerpt.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';
const reprise = process.argv.includes('--reprise');
const strike = process.argv.includes('--strike');
const root = process.argv.slice(2).find(s=>s!=='--reprise' && s!=='--strike');
const read = (key) => JSON.parse(readFileSync('benchmarks/' + key + '.json'));
const targets = read('v3-pulse/targets');
const rows = [];
for (const [song, begin, duration] of [
  ['volatile-reaction', 20, 24],
  ['galaxy', 200, 20],
]) {
  const galaxy = song === 'galaxy';
  if (galaxy && !root) continue;
  const file = galaxy
    ? join(
        root,
        readdirSync(root).find((s) => s.includes('Galaxy_Collapse.mp3'))
      )
    : 'public/winter/' + song + '.mp3';
  const bytes = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 }
  );
  const base = read((reprise ? 'v3-reprise/outputs/' : strike ? 'v3-bound/outputs/' : 'v3-accents/outputs/') + song);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), base.pcm);
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const joint = read(galaxy ? 'v3-event-validation/networks' : 'v3-groove/networks').rows.find(
    (r) => r.track === song && r.start === begin
  );
  const refs = {
    flux: targets[galaxy ? 'galaxy' : 'volatile'],
    network: joint.agreement.map((t) => t - begin * 1000),
  };
  const cut = (heads, lead) =>
    heads.map((t) => t - begin * 1000 - lead).filter((t) => t >= 0 && t < duration * 1000);
  for (const padding of [0, 44, 88, 132, 553]) {
    const x = new Float32Array(pcm.length + padding);
    x.set(pcm, padding);
    const analysis = analyzeV3(x, 22050);
    for (const revision of reprise ? ['strike-2','reprise-1'] : strike ? ['accent-1','strike-2'] : ['groove-1', 'accent-1']) {
      for (const { chart } of generateV3Set(analysis, song, {
        ...base.settings,
        compositionRevision: revision,
      }).slice(2)) {
        const { difficulty } = chart.metadata;
        const original = base.charts.find(
          (c) => c.difficulty === difficulty && c.revision === revision
        ).heads;
        const heads = cut([...new Set(chart.notes.map((n) => n.timeMs))], (padding * 1000) / 22050);
        const unshifted = cut(original, 0);
        if (!padding) assert.deepEqual(heads, unshifted);
        for (const [kind, ref] of Object.entries({ ...refs, unshifted })) {
          const result = compareAttacks(heads, ref, 25);
          rows.push({
            song,
            padding,
            difficulty,
            kind,
            revision,
            ...result,
            strict: matchAttacks(heads, ref, 10).length,
          });
        }
      }
    }
    console.error(song, padding);
  }
}
const fields = Object.keys(rows[0]);
console.log([fields.join(','), ...rows.map((r) => fields.map((k) => r[k]).join(','))].join('\n'));
