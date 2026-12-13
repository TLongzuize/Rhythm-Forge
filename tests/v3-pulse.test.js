import test from 'node:test';
import assert from 'node:assert/strict';
import { pulseEvidence, guidePulse } from '../src/v3/pulse.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

test('local subdivision needs real spectral evidence, background and neighboring beats', () => {
  const hop = 8;
  const bands = Array.from({length:3}, () => new Float32Array(800));
  const peaks = [];
  const wave = {hopMs:5, energy:new Float32Array(3840).fill(0.03)};
  for (let i = 20; i < 780; i += 20) {
    peaks.push({peakMs:i*hop,relative:2,band:3,signature:[35,20,15,10,10,5,5]});
    if (i === 420) continue;
    for (const band of bands) band[i] = 1;
  }
  // Neither an empty beat, a syncopation, nor a clean attack from silence
  // should produce a new grid cue. Keep the original syncopated note.
  bands[1][429] = 4;
  const before = (400*hop-hop-24)/5;
  wave.energy.fill(0, Math.floor(before)*3, Math.floor(before)*3+3);
  const cues = pulseEvidence(peaks,bands,hop,wave);
  assert(cues.length >= 30);
  assert(!cues.some(c => c.timeMs >= 3100 && c.timeMs <= 3450));
  assert(!pulseEvidence(peaks.slice(0,8),bands,hop,wave).length);
  const offBeat = {timeMs:3424, phraseId:0, confidence:0.8};
  const rows = [[{e:offBeat}]];
  guidePulse(rows,cues.map(c=>({...c,phraseId:0})),[],undefined);
  assert(rows[0].some(row => row.e === offBeat));
});

test('guide retimes weak detections only and leaves analysis, holds and rests intact', () => {
  const original = [120,283,460,582,769].map((timeMs,i) =>
    Object.freeze({timeMs,phraseId:0,confidence:i === 1 ? .8 : .21,waveformEdge:i === 2,
      holdEvidence:i === 3 ? {endTimeMs:996} : undefined}));
  const groups = [original.map(e=>({e,rank:.32}))];
  const trace = new Map(original.map(e=>[e, {sourceMs:e.timeMs}]));
  const cues = [100,300,440,600,750,900].map(timeMs => ({timeMs,targetMs:timeMs+3,phraseId:0,level:2}));
  guidePulse(groups,cues,[{startMs:840,endMs:1040}],trace);
  assert.deepEqual(groups[0].map(row=>row.e.timeMs), [103,283,460,582,753]);
  assert.equal(original[0].timeMs,120);
  assert.equal(trace.get(groups[0][0].e).refinedMs,103);
  assert.equal(trace.get(groups[0][4].e).pulsePeakMs,750);
});

test('repeated mixed attacks preserve older V3, rests and Easy/Normal with or without tracing', () => {
  const sr = 22050;
  const samples = new Float32Array(8*sr);
  const single = new Float32Array(8*sr);
  let seed = 9301;
  const noise = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**31-1;
  for (let i=0; i<samples.length; i++) {
    const ms = i*1000/sr;
    if (ms >= 3200 && ms < 4100) continue;
    const t = ms % 152;
    single[i] = 0.024*Math.sin(i/sr*360*Math.PI) + noise()*(0.014+0.14*Math.exp(-t/13));
    samples[i] = single[i] + 0.28 * Math.sin(t * 0.25 * Math.PI) * Math.exp(-t / 30);
  }
  assert.equal(analyzeV3(single,sr).pulseCues.length,0);
  const analysis = analyzeV3(samples,sr);
  assert(analysis.pulseCues.length>10);
  const old = generateV3Set(analysis,'Prior',{compositionRevision:'recovery-1'});
  const current = generateV3Set(analysis,'New',{compositionRevision:'pulse-1'});
  const traced = generateV3Set(structuredClone(analysis),'New',{traceEvents:true,compositionRevision:'pulse-1'});
  const legacy = structuredClone(analysis);
  delete legacy.pulseCues;
  assert.deepEqual(generateV3Set(legacy,'Prior',{compositionRevision:'recovery-1'}).map(r=>r.chart),old.map(r=>r.chart));
  for (const [i,{chart,diagnostics}] of current.entries()) {
    assert.equal(chart.generator.compositionRevision,'pulse-1');
    assert.deepEqual(chart,traced[i].chart);
    if (i<2) assert.deepEqual(chart.notes,old[i].chart.notes);
    assert(!chart.notes.some(n=>n.timeMs>3250 && n.timeMs<4050));
    assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
  }
});
