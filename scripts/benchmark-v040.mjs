import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { analyzeSamples, createDemoCharts, demoAnalysis, generateChart, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { calculatePlayRp, unifiedDifficulty } from '../src/rf-points.js';
import { analyzeV3, interpretTimeline } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

const revision = 'ad835c8';
const oldModule = path => {
  const source = execFileSync('git', ['show', revision + ':' + path], { encoding: 'utf8' })
    .replace(/from '([.][^']+)'/g, (_, target) => 'from ' + JSON.stringify(pathToFileURL(resolve(target)).href));
  return import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
};
const originalV2 = await oldModule('rfgen-v2.js');
const originalCore = await oldModule('core.js');

const analysis = demoAnalysis();
for (const difficulty of ['easy', 'normal', 'hard', 'expert']) {
  const opts = { seed: 42, difficulty };
  assert.deepEqual(originalCore.generateChart(analysis, 'Legacy regression', opts).chart, generateChart(analysis, 'Legacy regression', opts).chart);
}

const tracks = [
  ['forge-demo', 'public/audio/forge-demo.wav', 0, 24],
  ['winter-village', 'public/winter/jingle-bells.mp3', 13, 44],
  ['winter-warden', 'public/winter/tuba-plum.mp3', 0, 48],
  ['galaxy-finale', 'validation/audio_file_to_test/OnlyMP3_to_-__-_Galaxy_Collapse.mp3', 200, 40],
  ['mutilator-figure', 'research/musical-layers/output/inspection/mutilator-figure.wav', 0, 40],
];
const evidence = { baseline: revision, seed: 1337, sampleRate: 22050, tracks: [], rp: [] };
function chartStats(chart) {
  const times = new Map(), lanes = [0, 0, 0, 0];
  for (const note of chart.notes) {
    times.set(note.timeMs, (times.get(note.timeMs) || 0) + 1);
    lanes[note.lane]++;
  }
  return {
    notes: chart.notes.length, heads: times.size, chordRows: [...times.values()].filter(value => value > 1).length,
    holds: chart.notes.filter(note => note.type === 'hold').length, lanes,
    patternFamilies: new Set(chart.generator.patterns?.map(row => row.id)).size,
    realizedPatternFamilies: Object.keys(chart.generator.patternDiagnostics?.realizedPatterns || {}).length,
    plannedChords: chart.generator.patternDiagnostics?.plannedChordRows,
    realizedChords: chart.generator.patternDiagnostics?.realizedChordRows,
    rating: unifiedDifficulty(chart).rating,
  };
}
for (const [id, file, start, duration] of tracks) {
  let bytes;
  try {
    readFileSync(file);
    bytes = execFileSync('ffmpeg',['-v','error','-ss',String(start),'-i',file,'-t',String(duration),'-ac','1','-ar','22050','-f','f32le','-'],
      { maxBuffer: 20 * 1024 * 1024 });
  } catch (error) {
    evidence.tracks.push({ id, unavailable: error.message.split('\n')[0] });
    continue;
  }
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const features = analyzeSamples(pcm, 22050);
  const before = originalV2.generateAllRfV2(features, id, evidence.seed);
  const after = generateAllRfV2(features, id, evidence.seed);
  const currentV3 = analyzeV3(pcm, 22050), timeline = interpretTimeline(currentV3);
  const v3Charts = generateV3Set(currentV3, id, { seed: evidence.seed, densityScale: 1, mode: 'balanced' });
  const row = { id, segmentStartSeconds: start, durationSeconds: pcm.length / 22050, v3BroadBandEvents: timeline.events.length,
    v3SpectralAttacks: timeline.spectralAttacks?.length || 0, charts: [] };
  for (let i = 0; i < after.length; i++) {
    const oldChart = before[i].chart, newChart = after[i].chart, v3Chart = v3Charts[i].chart;
    assert.ok([oldChart,newChart,v3Chart].every(chart=>validateChart(chart).valid), id);
    const summary = { difficulty: newChart.metadata.difficulty, v2Baseline: chartStats(oldChart),
      v2Pattern21: chartStats(newChart), v3Experimental: chartStats(v3Chart), v3Revision: v3Chart.generator.compositionRevision };
    row.charts.push(summary);
  }
  evidence.tracks.push(row);
  console.log(id, row.charts.at(-1).v2Baseline.patternFamilies, '→', row.charts.at(-1).v2Pattern21.realizedPatternFamilies, 'Expert pattern families');
}
for (const { chart } of createDemoCharts()) {
  const difficulty = unifiedDifficulty(chart);
  const stats = [72, 85, 92, 98, 100].map(accuracy => ({
    accuracy,
    rp: calculatePlayRp({ difficulty, accuracy, maxCombo: Math.round(difficulty.objects * accuracy / 100),
      totalObjects: difficulty.objects, meanAbsoluteErrorMs: (100 - accuracy) * 2, eligible: true }),
  }));
  evidence.rp.push({ difficulty: chart.metadata.difficulty, rating: difficulty.rating, results: stats });
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(evidence, null, 2) + '\n');
