// Purely synthetic. One continuous sound per case, with no scored reattacks.
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
const revisions = process.argv.includes('--reprise') ? ['strike-2','reprise-1'] : process.argv.includes('--strike') ? ['accent-1','strike-2'] : process.argv.includes('--accent') ? ['groove-1', 'accent-1'] : process.argv.includes('--groove') ? ['intonation-1', 'groove-1'] : ['pulse-1', 'intonation-1'];
const sr = 22050,
  tau = Math.PI * 2;
let state = 703;
const random = () => (state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32;
const rows = [];
for (const depth of [0, 0.008, 0.025, 0.05])
  for (const root of [175, 450, 689])
    for (const partials of [2, 7, 11]) {
      let phase = 0;
      const pcm = Float32Array.from({ length: sr * 8 }, (_, i) => {
        const t = i / sr;
        phase += (tau * root * (1 + depth * Math.sin(tau * 5.5 * t))) / sr;
        let sum = 0;
        for (let j = 1; j <= partials; j++) sum += Math.sin(j * phase) / j;
        return sum * 0.05 * (1 + 0.16 * Math.sin(4 * tau * t)) + 0.0002 * (random() - 0.5);
      });
      const a = analyzeV3(pcm, sr);
      for (const compositionRevision of revisions) {
        const set = generateV3Set(a, 'Bend', { compositionRevision });
        for (const { chart, diagnostics } of set) {
          const extra = chart.notes.filter((n) => n.timeMs > 250);
          assert(!diagnostics.report.counts.releaseConflicts && !diagnostics.report.counts.collisions);
          rows.push({
            depth,
            root,
            partials,
            compositionRevision,
            difficulty: chart.metadata.difficulty,
            extraKeys: extra.length,
            extraHeads: new Set(extra.map((n) => n.timeMs)).size
          });
        }
      }
    }
console.log(JSON.stringify(rows, null, 2));
if (rows.some((r) => r.compositionRevision === revisions[1] && r.extraHeads > 1)) process.exitCode = 1;
