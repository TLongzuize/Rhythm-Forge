// Blind control definitions in benchmarks/v3-contour/PROTOCOL.md.
import {analyzeV3} from '../src/v3/timeline.js';
import {generateV3Set} from '../src/v3/engine.js';
import {compareAttacks} from './onset-matching.mjs';

const sr = 22050;
function test(low, high, noise, decay, level) {
  const pcm = new Float32Array(sr*24);
  let seed = 318;
  for (let i = 0; i < pcm.length; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    pcm[i] = (seed / 2**31 - 1)*noise*level;
  }
  const heads = [], chords = [];
  for (let time = 411; time < 23500; time += 531) {
    const index = heads.length;
    const paired = index % 4 === 0;
    heads.push(time);
    if (paired) chords.push(time);
    const start = Math.round(time*sr/1000);
    const volume = (index%2 === 0 ? 1 : .35)*level;
    for (let j = start; j < Math.min(pcm.length,start+sr); j++) {
      const t = (j-start)/sr;
      const primary = Math.sin(2*Math.PI*low*t);
      const second = paired ? .87*Math.sin(2*Math.PI*high*t) : 0;
      pcm[j] += volume*Math.exp(-t*decay)*(primary+second);
    }
  }
  const analysis = analyzeV3(pcm,sr);
  const charts = generateV3Set(analysis,'Voice control');
  const scores = charts.slice(2).map(({chart})=>{
    const groups = Map.groupBy(chart.notes,n=>n.timeMs);
    const attacks = [...groups.keys()];
    return {difficulty:chart.metadata.difficulty, attacks:compareAttacks(attacks,heads,25),
      chords:compareAttacks(attacks.filter(t=>groups.get(t).length>1),chords,25)};
  });
  return {low,high,noise,decay,level,scores};
}
const results = [];
for (const level of [.018,.35]) for (const args of [[330,698,.04,12],[440,147,0,12],[587,880,0,4]])
  results.push(test(...args,level));
console.log(JSON.stringify(results,null,2));
