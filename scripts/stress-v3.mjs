// Run from the checkout after building Signal-Shift.wav via benchmark-v3-acceptance.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { validateChart } from '../src/core.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { V3_PROFILES } from '../src/v3/composer.js';

const sr = 22050;

function audit({chart, diagnostics}) {
  const {notes,metadata} = chart;
  const profile = V3_PROFILES[metadata.difficulty];
  assert.ok(notes.length && validateChart(chart).valid);
  assert.equal(new Set(notes.map(n=>n.id)).size,notes.length);
  const free = [0,0,0,0], tails = [0,0,0,0];
  let peak = 0, start = 0;
  for (const [i,n] of notes.entries()) {
    const end = n.endTimeMs ?? n.timeMs;
    assert.ok(n.timeMs >= free[n.lane] && end <= metadata.audioDurationMs, JSON.stringify(n));
    free[n.lane] = n.timeMs + profile.laneGap;
    if (n.type === 'hold') {
      assert.ok(end > n.timeMs);
      tails[n.lane] = end;
      free[n.lane] = Math.max(free[n.lane],end+45);
    }
    assert.ok(tails.filter(t => t > n.timeMs).length <= profile.holds);
    while (notes[start].timeMs <= n.timeMs-1000) start++;
    peak = Math.max(peak,i-start+1);
  }
  assert.equal(diagnostics.report.counts.collisions,0);
  assert.equal(diagnostics.report.counts.releaseConflicts,0);
  return {keys:notes.length,peak,holds:notes.filter(n=>n.type==='hold').length,rating:metadata.difficultyRating};
}

for (const [name,path,length] of [['shift',process.argv[2],24],['sugar','public/winter/sugar-plum.mp3',48],
  ['rush','content/lunar-forge-2027/audio/spring-rush.mp3',48],['long',process.argv[2],600]]) {
  const bytes = execFileSync('ffmpeg',['-v','error','-stream_loop','-1','-i',path,'-t',String(length),
    '-ar',String(sr),'-ac','1','-f','f32le','-'],{maxBuffer:64*1024*1024});
  const pcm = new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
  const then = performance.now();
  const analysis = analyzeV3(pcm,sr);
  const analysisMs = Math.round(performance.now()-then);
  const modes = length > 60 ? ['balanced'] : ['balanced','technical','beat','relax','melodic'];
  for (const mode of modes) for (const resourceClass of ['standard','compact']) {
    for (const densityScale of [.55,1,1.45]) {
      const options = {mode,resourceClass,densityScale,seed:8211};
      const generate = () => generateV3Set(analysis,name,options);
      const start = performance.now();
      const results = generate();
      const composeMs = Math.round(performance.now()-start);
      const charts = results.map(audit);
      assert.deepEqual(generate().map(r=>r.chart),results.map(r=>r.chart));
      console.log(JSON.stringify({name,length,...options,analysisMs,composeMs,maxRSSKiB:process.resourceUsage().maxRSS,charts}));
    }
  }
}
