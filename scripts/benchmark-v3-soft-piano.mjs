// Paired 24s MAESTRO excerpts. Supply the baseline checkout to compare.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks } from './onset-matching.mjs';

const [directory, baseline] = process.argv.slice(2);
assert.ok(directory && baseline);
const previous = await import(pathToFileURL(resolve(baseline,'src/v3/timeline.js')));
const oldEngine = await import(pathToFileURL(resolve(baseline,'src/v3/engine.js')));
const rows = [];
for (const name of ['soft-validation','soft-test']) {
  const {notes, source} = JSON.parse(readFileSync(resolve(directory,name+'.json')));
  const groups = [];
  for (const note of notes) {
    if (note.startMs >= 24000) break;
    if (!groups.length || note.startMs-groups.at(-1).time > 25) groups.push({time:note.startMs,keys:0});
    groups.at(-1).keys++;
  }
  const bytes = execFileSync('ffmpeg',['-v','error','-i',resolve(directory,name+'.wav'),
    '-t','24','-ac','1','-ar','22050','-f','f32le','-'],{maxBuffer:4000000});
  const pcm = new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
  const scale = .03 / pcm.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  for (let i=0; i<pcm.length; i++) pcm[i]*=scale;
  function evaluate(analyze,generate) {
    const analysis = analyze(pcm,22050);
    assert.ok(analysis.analysisGain>1);
    return generate(analysis,name,{seed:1337,mode:'balanced',densityScale:1,minConfidence:.1}).map(({chart})=>{
      const map = Map.groupBy(chart.notes,n=>n.timeMs);
      const times = [...map.keys()];
      return {difficulty:chart.metadata.difficulty,
        attacks:compareAttacks(times,groups.map(g=>g.time),25),
        chords:compareAttacks(times.filter(t=>map.get(t).length>1),groups.filter(g=>g.keys>1).map(g=>g.time),25)};
    });
  }
  rows.push({name,source,scale,pcm:createHash('sha256').update(bytes).digest('hex'),
    prior:evaluate(previous.analyzeV3,oldEngine.generateV3Set), current:evaluate(analyzeV3,generateV3Set)});
}
console.log(JSON.stringify(rows,null,2));
for (let i=0; i<4; i++) for (const key of ['attacks','chords']) {
  const values = rows.map(r=>r.current[i][key].f1-r.prior[i][key].f1);
  assert.ok(Math.min(...values)>=-.050001 && (values[0]+values[1])/2>=-.020001);
}
