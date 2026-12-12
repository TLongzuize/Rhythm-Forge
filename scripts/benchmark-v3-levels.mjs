// Level sensitivity controls. See benchmarks/v3-contour/PROTOCOL.md.
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks } from './onset-matching.mjs';

const sr = 22050;
const split = process.argv[2];
assert.ok(['development','holdout'].includes(split));
const held = split === 'holdout';
const steps = held ? [188,125,375,125,250] : [210,150,300];
const pitches = held ? [293,659] : [329,523];

function signal(level, hiss, type = 'plucks') {
  const pcm = new Float32Array(12*sr);
  let seed = held ? 20261 : 777;
  for (let i = 0; i < pcm.length; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    pcm[i] = level * (type === 'dc' ? 1 : type === 'tone' ?
      Math.sin(i*2*Math.PI*pitches[0]/sr) : hiss*(seed/2**31-1));
  }
  const times = [];
  if (type === 'plucks') {
    let index = 0;
    for (let ms = 534; ms < 11300; ms += steps[index++ % steps.length]) {
      if (ms > 4200 && ms < 5600) continue;
      times.push(ms);
      const from = Math.round(ms*sr/1000);
      const peak = index % steps.length ? level * .35 : level;
      for (let i = 0; i < sr*.18; i++) {
        const t = i/sr, phase = 2*Math.PI*pitches[index%2]*t;
        pcm[from+i] += peak*Math.exp(-40*t)*(Math.sin(phase)+.2*Math.sin(2*phase));
      }
    }
  }
  return {pcm, times, level, hiss, type};
}

function compare({pcm,times,level,hiss,type}) {
  const peak = pcm.reduce((max,x) => Math.max(max,Math.abs(x)),0);
  const results = {};
  for (const policy of ['original','ungained','normalize','bounded']) {
    const samples = policy === 'normalize' ? pcm.map(x => .8*x/peak) : pcm;
    const analysis = analyzeV3(samples,sr,undefined,undefined,{quietGain:policy === 'bounded'});
    // The comparator frozen in v3-contour predates the recovery pass.
    // Keep the unamplified current composer as an independent fourth arm.
    const compositionRevision = policy === 'original' ? 'contour-1' : undefined;
    const [{chart}] = generateV3Set(analysis,'Level test',{difficulty:'expert',compositionRevision});
    const heads = [...new Set(chart.notes.map(n => n.timeMs))];
    results[policy] = {gain:analysis.analysisGain ?? 1, ...compareAttacks(heads,times,25)};
  }
  if (type !== 'plucks' || level === .4) assert.deepEqual(results.bounded,results.ungained);
  else assert(results.bounded.f1 >= results.ungained.f1 - .050001);
  console.error(type,level,hiss,...Object.values(results).map(r=>[r.matched,r.unmatchedHeads,r.f1].join('/')));
  return {level,hiss,type,results};
}
const rows = [];
for (const level of [.004,.012,.04,.4])
  for (const hiss of [0,.02,.08]) rows.push(compare(signal(level,hiss)));
for (const type of ['dc','tone','hiss']) rows.push(compare(signal(.005,1,type)));
console.log(JSON.stringify({split,rows},null,2));
