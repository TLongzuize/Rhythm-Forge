// Compare the exact original review with a fresh generation. Raw cue times
// are audio-relative, in ms from the beginning of each scored window.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { validateChart } from '../src/core.js';
import { matchAttacks, compareAttacks } from './onset-matching.mjs';

const [root, file, targets] = process.argv.slice(2);
assert(targets, 'Pass the private audio folder, control review HTML and diagnostic JSON.');
const read = path => JSON.parse(readFileSync(path));
const html = readFileSync(file, 'utf8');
const line = html.split('\n').find(s => s.startsWith('const data='));
const {pairs, wav} = JSON.parse(line.slice('const data='.length,-1));
const refs = read(targets);
for (const lags of [refs.galaxyLagSamples, refs.volatileLagSamples]) assert.deepEqual(lags, [0,0,0]);
const { filename, excerpt } = read('benchmarks/v3-player-acceptance/exports/results.json').rows.find(
  r => r.track === 'galaxy'
);
const network = read('benchmarks/v3-event-validation/networks.json').rows.find(
  x => x.start === 200 && x.agreement.length === 149
);
const digest = data => createHash('sha256').update(data).digest('hex');
const input = join(root, filename);
assert.equal(digest(readFileSync(input)), network.sourceSha256);
const strike = process.argv.includes('--strike');
const accent = strike || process.argv.includes('--accent');
const groove = accent || process.argv.includes('--groove');
const revisions = strike ? ['accent-1','strike-1'] : accent ? ['groove-1','accent-1'] : groove ? ['intonation-1','groove-1'] :
  process.argv.includes('--intonation') ? ['pulse-1','intonation-1'] : ['recovery-1','pulse-1'];
const results = [];
for (const id of ['volatile','galaxy','volatileReserve','galaxyReserve']) {
  if (!refs[id]) continue;
  const galaxy = id.startsWith('galaxy');
  const reserve = id.endsWith('Reserve');
  const start = galaxy ? (reserve ? 300000 : 200000) : 0;
  const end = start + (galaxy ? 20000 : 24000);
  const ffmpeg = args => execFileSync('ffmpeg', ['-v','error',...args], {maxBuffer:128*1024*1024});
  const pcm = galaxy ? ffmpeg(['-i',input,'-ac','1','-ar','22050','-f','f32le','-']) :
    reserve ? ffmpeg(['-i','public/winter/volatile-reaction.mp3','-ac','1','-ar','22050','-f','f32le','-'])
      .subarray(80*22050*4,104*22050*4) :
    execFileSync('ffmpeg', ['-v','error','-i','-','-f','f32le','-'], {
      input:Buffer.from(wav, 'base64'), maxBuffer:4*1024*1024
    });
  const analysis = analyzeV3(new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4),22050);
  for (const revision of revisions) {
    const run = traceEvents => generateV3Set(analysis, id, {
      compositionRevision:revision, traceEvents, seed:1337, mode:'balanced', densityScale:1,
      ...(!galaxy ? { offsetOverrideMs:0 } : {})
    });
    const set = run(false);
    assert.deepEqual(run(true).map(r => r.chart), set.map(r => r.chart));
    for (const [i,{ chart, diagnostics }] of set.entries()) {
      if (i < 2 || !groove && id === 'volatile' && i === 3) continue;
      assert(validateChart(chart).valid && !diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
      const notes = chart.notes.filter(n => n.timeMs >= start && n.timeMs < end);
      if (!reserve && revision === revisions[0] && (galaxy || i === 2)) {
        const pair = pairs[galaxy ? i-1 : 0];
        const original = pair.charts[Number(pair.first !== revision)].notes;
        const geometry = (n, offset) => [n.timeMs-offset,n.lane,n.type,n.endTimeMs ? n.endTimeMs-offset : null];
        assert.deepEqual(notes.map(n => geometry(n,galaxy ? excerpt.fromMs : 0)), original.map(n => geometry(n,0)));
      }
      const heads = [...new Set(notes.map(n => n.timeMs-start))];
      const sources = { flux:refs[id] };
      if (id === 'galaxy') sources.network = network.agreement.map(t => t-start);
      for (const [kind, cues] of Object.entries(sources)) {
        const pairs = matchAttacks(heads,cues,25);
        const used = new Set(pairs.map(([,j]) => j));
        const errors = pairs.map(([i,j]) => heads[i]-cues[j]);
        results.push({id,revision,difficulty:chart.metadata.difficulty,kind,keys:notes.length,
          holds:notes.filter(n=>n.type==='hold').length,
          ...compareAttacks(heads,cues,25),strictMatches:matchAttacks(heads,cues,10).length,
          earlyOver10:errors.filter(x=>x < -10).length, lateOver10:errors.filter(x=>x > 10).length,
          misses:cues.filter((_,j)=>!used.has(j)), heads});
      }
    }
  }
}
console.log(JSON.stringify(results,null,2));
