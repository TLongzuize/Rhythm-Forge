// Exercise controls that can select different layouts from the reference runs.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { validateChart } from '../src/core.js';
import { measure } from './v3-geometry.mjs';

const revision = process.argv.includes('--reprise') ? 'reprise-1' : process.argv.includes('--strike') ? 'strike-2' : 'accent-1';
const root = process.argv.slice(2).find(s=>s!=='--reprise' && s!=='--strike');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const rows = [];
for (const song of ['volatile-reaction', ...(root ? ['galaxy'] : [])]) {
  const file = song === 'galaxy'
    ? join(root, readdirSync(root).find((s) => s.endsWith('Galaxy_Collapse.mp3')))
    : 'public/winter/' + song + '.mp3';
  const ref = JSON.parse(readFileSync('benchmarks/v3-accents/outputs/' + song + '.json'));
  const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 128e6 });
  assert.equal(hash(bytes), ref.pcm);
  const analysis = analyzeV3(new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4), 22050);
  for (const resourceClass of ['compact', 'standard']) {
    for (const mode of ['balanced', 'technical']) {
      for (const seed of [1337, 8211]) {
        let core;
        for (const densityScale of [0.55, 1, 1.45]) {
          const settings = { mode, resourceClass, seed, densityScale, compositionRevision:revision };
          const set = generateV3Set(analysis, song, settings);
          const traced = generateV3Set(analysis, song, { ...settings, traceEvents: true });
          assert.equal(set.length, 4);
          for (const [i, {chart, diagnostics}] of set.entries()) {
            const {difficulty} = chart.metadata;
            const {notes} = chart;
            assert.equal(chart.generator.compositionRevision, revision);
            assert.deepEqual(traced[i].chart, chart);
            assert(notes.length && validateChart(chart).valid);
            assert.equal(new Set(notes.map(n => n.id)).size, notes.length);
            assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
            const geom = measure(notes);
            const edits = traced[i].diagnostics.lineage.filter(e => e.replacedTimes).length;
            if (densityScale < 1 || i < 2) assert.equal(edits, 0);
            if (core && i >= 2) {
              const active = new Set(notes.map(n => n.timeMs * 4 + n.lane));
              assert(core[i].chart.notes.every(n => active.has(n.timeMs * 4 + n.lane)));
            }
            rows.push({ song, mode, resourceClass, seed, densityScale, difficulty, edits, ...geom, digest: hash(JSON.stringify(notes)) });
          }
          if (densityScale === 1) core = set;
        }
        console.error(song, resourceClass, mode, seed);
      }
    }
  }
  assert.equal(hash(bytes), ref.pcm);
}
const fields = Object.keys(rows[0]);
console.log([fields.join(','), ...rows.map(r => fields.map(k => r[k]).join(','))].join('\n'));
