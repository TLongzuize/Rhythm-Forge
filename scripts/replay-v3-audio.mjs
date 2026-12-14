// Use local research files only. Never write recordings into the output.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

const [root, out, ...only] = process.argv.slice(2);
assert(root && out, 'Supply the audio_file_to_test directory and a scratch output directory.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cuts = JSON.parse(readFileSync('benchmarks/v3-event-validation/reference.json')).cuts;
const opts = { mode:'balanced', densityScale:1, seed:1337, minConfidence:0.1 };
const inputs = [];
for (const [folder, suffix] of [['','.mp3'], ['onset-leveau','.wav'], ['maestro-v3','.wav']]) {
  for (const file of readdirSync(join(root,folder)).sort()) {
    if (!file.endsWith(suffix) || file.startsWith('.')) continue;
    const path = join(root,folder,file);
    const hash = sha(readFileSync(path));
    const id = cuts.find(c => c.sourceSha256 === hash)?.track ??
      (folder ? file.slice(0,-suffix.length) : hash.slice(0,12));
    if (!only.length || only.includes(id)) inputs.push({path, id, folder, hash});
  }
}
assert(inputs.length && new Set(inputs.map(x => x.id)).size === inputs.length);
mkdirSync(out, {recursive:true});
for (const {path,id,folder,hash} of inputs.sort((a,b) => Number(b.id==='galaxy')-Number(a.id==='galaxy'))) {
  const buf = execFileSync('ffmpeg', ['-v','error','-i',path,'-ac','1','-ar','22050','-f','f32le','-'],
    {maxBuffer:128*1024*1024});
  const pcm = new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
  const pcmHash = sha(buf);
  for (const c of cuts.filter(c=>c.track===id)) assert.equal(pcmHash,c.pcmSha256);
  const row = {id,folder,hash,pcmHash,durationMs:pcm.length/22.05, engines:{}};
  for (const engine of ['v2','v3']) {
    // Optional offline reuse for repeated V3-only experiments on identical PCM.
    // Keep the original timing separate from this run.
    if (engine === 'v2' && process.env.RF_V2_REPLAY_CACHE) {
      const frozen = JSON.parse(readFileSync(join(process.env.RF_V2_REPLAY_CACHE, hash+'.json')));
      assert.equal(frozen.hash, hash);
      assert.equal(frozen.pcmHash, pcmHash);
      assert.equal(frozen.id, id);
      const cached = frozen.engines.v2;
      assert.equal(sha(JSON.stringify(cached.charts.map(c=>c.notes))), cached.digest);
      assert.equal(cached.charts.length, 4);
      assert(cached.charts.every(c=>c.notes.length && validateChart(c).valid));
      row.engines.v2 = { ...cached, cached:true };
      continue;
    }
    const start = performance.now();
    const run = traceEvents => engine === 'v2'
      ? generateAllRfV2(analyzeSamples(pcm,22050),id,opts.seed,opts)
      : generateV3Set(analyzeV3(pcm,22050),id,{...opts,traceEvents});
    const first = run(false);
    const elapsedMs = Math.round(performance.now()-start);
    const charts = first.map(x=>x.chart);
    const digest = sha(JSON.stringify(charts.map(c=>c.notes)));
    assert.equal(sha(buf),pcmHash);
    if (id==='galaxy') {
      const repeat = run(true);
      assert.equal(sha(JSON.stringify(repeat.map(r=>r.chart.notes))),digest);
      if (engine==='v3') {
        const trace = repeat.map(r=>r.diagnostics.lineage.filter(e=>e.sourceMs>=199950 && e.sourceMs<220050));
        writeFileSync(join(out,'galaxy-trace.json'),JSON.stringify(trace));
      }
    }
    for (const chart of charts) {
      const check = validateChart(chart);
      if (!chart.notes.length || !check.valid) {
        console.error('FAIL',id,engine,chart.metadata.difficulty,chart.notes.length,'notes',check.errors);
        process.exitCode = 1;
      }
      const occupied = new Map();
      for (const n of chart.notes.toSorted((a,b)=>a.timeMs-b.timeMs)) {
        if (n.timeMs <= (occupied.get(n.lane) ?? -1)) {
          console.error('FAIL',id,engine,chart.metadata.difficulty,'lane overlap at',n.timeMs);
          process.exitCode = 1;
        }
        occupied.set(n.lane,n.endTimeMs ?? n.timeMs);
      }
    }
    row.engines[engine] = {elapsedMs,digest,charts};
  }
  writeFileSync(join(out,hash+'.json'),JSON.stringify(row));
  console.log(id, row.engines.v2.elapsedMs, row.engines.v3.elapsedMs, 'ms');
}
