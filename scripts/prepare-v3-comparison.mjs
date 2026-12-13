// Local player evaluation only. Keep the key closed until ratings are recorded.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

const [out, signal, lite] = process.argv.slice(2);
assert.ok(lite, 'Supply a fresh directory, Signal-Shift.wav and the local Lite HTML');
mkdirSync(out);
copyFileSync('benchmarks/v3-contour/PLAYTEST.md',join(out,'README.md'));
copyFileSync('LICENSE',join(out,'LICENSE'));
copyFileSync(lite, join(out, 'Play.html'));
const key = {};
for (const [folder,source,title,index,offset,control] of [
  ['01',signal,'Signal Shift',3,637,'V2'],
  ['02','public/winter/volatile-reaction.mp3','Volatile Reaction',2,0,'V2'],
  ['03','public/audio/forge-demo.wav','Neon Circuit',2,0,'spectral-1']
]) {
  const path = join(out,folder);
  mkdirSync(path);
  const audio = join(path,'audio.wav');
  const excerpt = folder === '02' ? ['-ss','20','-t','24'] : [];
  execFileSync('ffmpeg',['-v','error','-i',source,...excerpt,'-ac','1','-ar','22050',audio]);
  const data = execFileSync('ffmpeg',['-v','error','-i',audio,'-f','f32le','-'], {maxBuffer:4000000});
  const pcm = new Float32Array(data.buffer,data.byteOffset,data.length/4);
  const opts = {mode:'balanced',offsetOverrideMs:offset,seed:1337,densityScale:1,minConfidence:.1};
  const analysis = analyzeV3(pcm,22050);
  const baseline = control === 'V2' ? generateAllRfV2(analyzeSamples(pcm,22050),title,opts.seed,opts)
    : generateV3Set(analysis,title,{...opts,compositionRevision:control});
  const current = generateV3Set(analysis,title,opts);
  const pair = [[control,baseline[index].chart],[current[index].chart.generator.compositionRevision,current[index].chart]];
  if (randomInt(2)) pair.reverse();
  assert.notDeepEqual(pair[0][1].notes,pair[1][1].notes);
  key[folder] = {};
  for (const [i,[name,chart]] of pair.entries()) {
    assert.ok(validateChart(chart).valid);
    assert.equal(chart.generator.seed,1337 + index*7919);
    assert.equal(chart.metadata.offsetMs,offset);
    assert.equal(chart.metadata.difficulty,index === 2 ? 'hard' : 'expert');
    const side = 'AB'[i];
    key[folder][side] = {name,id:chart.chartId,keys:chart.notes.length,holds:chart.notes.filter(n=>n.type==='hold').length};
    writeFileSync(join(path,side+'.json'),JSON.stringify(chart));
  }
}
writeFileSync(join(out,'REVEAL.json'),JSON.stringify(key,null,2));
