// node scripts/benchmark-v3-contour.mjs development|holdout /path/to/maestro > report.json
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set, V3_ENGINE_REVISION } from '../src/v3/engine.js';
import { measureV3Workload, rateV3Difficulty } from '../src/v3/quality.js';
import { V3_PROFILES } from '../src/v3/composer.js';
import { compareAttacks } from './onset-matching.mjs';

const [split, directory] = process.argv.slice(2);
assert.ok(directory && ['development','holdout'].includes(split));
const sr = 22050;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const settings = { mode:'balanced', seed:1337, densityScale:1, minConfidence:0.1 };
const held = split === 'holdout';
const pieces = held ? ['test','unseen-test','unseen-validation','reserve-test','reserve-validation'] : ['train','validation'];
const recordings = held ? ['march-of-the-spoons','krampus-workshop','silent-night','spring-rush']
  : ['sugar-plum','volatile-reaction','eight-beats-to-midnight'];

function decode(path, excerpt = false) {
  const args = excerpt ? ['-ss','20','-t','24'] : [];
  const bytes = execFileSync('ffmpeg', ['-v','error','-i',path,...args,'-ar',String(sr),'-ac','1','-f','f32le','-'],
    {maxBuffer:32 * 1024 * 1024});
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

function piano(name) {
  const {notes,source} = JSON.parse(readFileSync(join(directory, name+'.json')));
  const groups = [];
  for (const note of notes) {
    if (!groups.length || note.startMs - groups.at(-1).time > 25)
      groups.push({time:note.startMs, keys:[]});
    groups.at(-1).keys.push(note);
  }
  return {title:source.canonical_title, attacks:groups.map(g=>g.time),
    accents:groups.filter(g=>g.keys.some(n=>n.velocity >= 90)).map(g=>g.time),
    chords:groups.filter(g=>g.keys.length > 1).map(g=>g.time)};
}

function synth(name, steps, gain, noise, drive) {
  const samples = new Float32Array(sr*24);
  let random = 421;
  for (let i=0; i<samples.length; i++) {
    random = (Math.imul(1664525, random)+1013904223) >>> 0;
    samples[i] = noise * (random / 2**31 - 1);
  }
  const attacks = [], accents = [], chords = [];
  for (let i=0, time=437; time<23700; time+=steps[i++ % steps.length]) {
    const strong = i % steps.length === 0;
    attacks.push(time);
    if (strong) accents.push(time);
    if (strong && i % (steps.length*2) === 0) chords.push(time);
    const start = Math.round(time * sr / 1000);
    for (let j=0; j<sr*0.24; j++) {
      const t = j/sr, phase = 2*Math.PI*t;
      const pluck = Math.sin(phase * (strong ? 247 : i%2 ? 988 : 740)) * Math.exp(-t*(strong?12:48));
      const bass = chords.at(-1)===time ? Math.sin(phase*82)*Math.exp(-17*t) : 0;
      samples[start+j] += gain * ((strong ? 1 : .31)*pluck + bass);
    }
  }
  if (drive) for (let i=0; i<samples.length; i++) samples[i]=Math.tanh(samples[i]*drive);
  return {name, samples, reference:{attacks, accents, chords}};
}

function metrics(chart, reference) {
  const {notes, metadata} = chart;
  const profile = V3_PROFILES[metadata.difficulty];
  const groups = Map.groupBy(notes, note=>note.timeMs);
  const heads = [...groups.keys()];
  const chords = heads.filter(t=>groups.get(t).length>1);
  const work = measureV3Workload(notes, profile);
  const busy = [0,0,0,0], tails = [0,0,0,0];
  let collisions = 0, close = 0, peak = 0, left = 0, invalidHolds = 0;
  for (const [i,n] of notes.entries()) {
    if (n.timeMs < busy[n.lane]) collisions++;
    if (n.timeMs < tails[n.lane]+45 && tails[n.lane]) close++;
    busy[n.lane] = n.endTimeMs ?? n.timeMs+1;
    if (n.endTimeMs) tails[n.lane] = n.endTimeMs;
    if (busy[n.lane] > metadata.audioDurationMs || tails.filter(t=>t>n.timeMs).length > profile.holds) invalidHolds++;
    while (notes[left].timeMs < n.timeMs-1000) left++;
    peak = Math.max(peak, i-left+1);
  }
  const result = {difficulty:metadata.difficulty, hash:digest(JSON.stringify(notes)), heads:heads.length,
    keys:notes.length, chords:chords.length, holds:notes.filter(n=>n.type==='hold').length,
    fastFinger:work.fastFinger, sameHand:work.sharedHandEdges, peak, rating:rateV3Difficulty(notes, metadata.audioDurationMs),
    collisions, close, invalidHolds, valid:validateChart(chart).valid};
  if (reference) {
    result.attacks = compareAttacks(heads, reference.attacks, 25);
    result.accents = compareAttacks(heads, reference.accents, 25);
    result.polyphony = compareAttacks(chords, reference.chords, 25);
  }
  return result;
}

function evaluate(name, samples, reference) {
  console.error(name);
  const analysis = analyzeV3(samples, sr);
  const original = analysis.analysisGain ? analyzeV3(samples,sr,undefined,undefined,{quietGain:false}) : analysis;
  const v3 = compositionRevision => generateV3Set(compositionRevision === 'spectral-1' ? original : analysis,
    name,{...settings,compositionRevision});
  const legacy = generateAllRfV2(analyzeSamples(samples,sr),name,settings.seed,settings);
  const results = {v2:legacy, spectral:v3('spectral-1'), candidate:v3(V3_ENGINE_REVISION)};
  assert.deepEqual(v3(V3_ENGINE_REVISION).map(r=>r.chart), results.candidate.map(r=>r.chart));
  const scores = {};
  for (const [engine, charts] of Object.entries(results))
    scores[engine] = charts.map(({chart})=>metrics(chart,reference));
  return {name, title:reference?.title, analysisGain:analysis.analysisGain, samples:samples.length, pcm:digest(Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength)), scores};
}

const cases = held ? [synth('asymmetric',[283,141,283,141,212],.36,0,0),synth('quiet-noise',[170,170,340],.017,.001,0)]
  : [synth('triplets',[138,138,138],.41,0,0),synth('compressed',[90,90,90,90,180,90,90,90],.4,.002,6)];
const tracks = cases.map(({name,samples,reference})=>evaluate(name,samples,reference));
for (const name of recordings) {
  const folder = ['spring-rush','eight-beats-to-midnight'].includes(name) ? 'content/lunar-forge-2027/audio' : 'public/winter';
  tracks.push(evaluate(name,decode(join(folder,name+'.mp3'), true)));
}
for (const name of pieces) tracks.push(evaluate(name,decode(join(directory,name+'.wav')),piano(name)));
console.log(JSON.stringify({split,settings,revision:V3_ENGINE_REVISION,tracks},null,2));
