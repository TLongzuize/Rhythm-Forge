// Run only the experimental checkout's composer. See v3-groove/experiment/PLAN.md.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { validateChart } from '../src/core.js';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';
import { measure } from './v3-geometry.mjs';

const [dir, privateRoot] = process.argv.slice(2);
const test = await import(pathToFileURL(resolve(dir, 'src/v3/engine.js')));
const names = ['carol-of-the-bells', 'frozen-star', 'the-ice-giants', 'the-machine-thinks', 'village-consort',
  'volatile-reaction', ...(privateRoot ? ['galaxy'] : [])];
const galaxy = JSON.parse(readFileSync('benchmarks/v3-player-acceptance/exports/results.json'))
  .rows.find(r => r.track === 'galaxy');
const settings = { difficulty:'hard', mode:'balanced', seed:1337, densityScale:1, minConfidence:0.1 };
const clocks = `
import sys, numpy as np, json, runpy
transients=runpy.run_path("scripts/reference-v3-pulse.py")["transients"]
x=np.frombuffer(sys.stdin.buffer.read(),dtype="<f4")
rate=22050
cuts=[]
for start in range(0,len(x),24*rate):
    a=max(0,start-rate)
    seg=x[a:start+25*rate]
    refs=[t-(start-a)/rate*1000 for t in transients(seg)]
    cuts.append([t for t in refs if t>=0 and t<24000])
print(json.dumps(cuts))`;
const rows = [];
for (const song of names) {
  const path = song === 'galaxy' ? join(privateRoot,galaxy.filename) : 'public/winter/'+song+'.mp3';
  const data = execFileSync('ffmpeg',['-v','error','-i',path,'-ac','1','-ar','22050','-f','f32le','-'],
    { maxBuffer:128e6 });
  const pcmHash = createHash('sha256').update(data).digest('hex');
  if (song === 'galaxy') {
    const ref = JSON.parse(readFileSync('benchmarks/v3-event-validation/reference.json')).cuts.find(r => r.track === song);
    assert.equal(pcmHash, ref.pcmSha256);
  }
  const a = analyzeV3(new Float32Array(data.buffer,data.byteOffset,data.length/4),22050);
  const cuts = JSON.parse(execFileSync('python3',['-c',clocks],{input:data}));
  const charts = [generateV3Set, test.generateV3Set].map(generate => {
    const [{chart,diagnostics}] = generate(a,song,settings);
    assert.equal(chart.metadata.difficulty,'hard');
    assert(validateChart(chart).valid && !diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
    return chart.notes;
  });
  const patterns = charts.map(measure);
  const result = cuts.map((targets,k) => {
    const heads = charts.map(notes => [...new Set(notes.map(n=>n.timeMs-k*24000).filter(t=>t>=0&&t<24000))]);
    const scores = heads.map(h=>compareAttacks(h,targets,25));
    const added = heads[1].filter(t=>!heads[0].includes(t));
    const removed = heads[0].filter(t=>!heads[1].includes(t));
    const fit = matchAttacks(heads[1],targets,25);
    const supported = fit.filter(([i])=>added.includes(heads[1][i])).length;
    return {start:k*24,scores,added,removed,supported};
  });
  const sum = fn => result.reduce((n,r)=>n+fn(r),0);
  const totals = {
    song, added:sum(r=>r.added.length), supported:sum(r=>r.supported), removed:sum(r=>r.removed.length),
    delta:sum(r=>r.scores[1].matched-r.scores[0].matched),
    peakChange:patterns[1].peakKeys-patterns[0].peakKeys, jackChange:patterns[1].jacks-patterns[0].jacks
  };
  console.error(JSON.stringify(totals));
  rows.push({song,pcmHash,patterns,totals,result});
}
console.log(JSON.stringify({settings,rows},null,2));
