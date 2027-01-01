import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeV3, interpretTimeline } from '../../src/v3/timeline.js';
import { recoverSubdivisions } from '../../src/v3/strike.js';
import { detect } from './detector.mjs';
import { numeric, references } from '../../scripts/v3-audio-set.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
const outEnv = process.env.RF_NUMERIC_OUTPUT;
assert(outEnv && isAbsolute(outEnv), 'Set RF_NUMERIC_OUTPUT to an absolute path outside the repository');
const outDir = resolve(outEnv);
assert(!outDir.startsWith(root + sep) && outDir !== root, 'Numeric output must be outside the repository');
mkdirSync(outDir, { recursive: true });

const sr = 22050;
const sourcePath = join(root, 'public/winter/volatile-reaction.mp3');
const bytes = readFileSync(sourcePath);
const sourceSha256 = createHash('sha256').update(bytes).digest('hex');
const volatileRef = references('volatile-reaction');
assert.equal(sourceSha256, volatileRef.source, 'Local Volatile Reaction MP3 must match the saved SHA');

function syntheticSignal(extra) {
  const samples = new Float32Array(sr * 3);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t * 150) * Math.exp(-t * 0.28);
    samples[i] = 0.28 * env * Math.sin(2 * Math.PI * 220 * t + 1.8 * Math.sin(2 * Math.PI * 5 * t));
    if (extra && t >= 1.2) {
      const u = t - 1.2;
      samples[i] += 0.10 * Math.min(1, u * 350) * Math.exp(-u * 9) *
        (Math.sin(2 * Math.PI * 731 * u) + 0.5 * Math.sin(2 * Math.PI * 1133 * u));
    }
  }
  return samples;
}

const sustainOnlyPeaks = detect(syntheticSignal(false), sr);
const onsetAfterSustainPeaks = detect(syntheticSignal(true), sr);
const sustainTargetHits = sustainOnlyPeaks.filter(row => Math.abs(row.timeMs - 1200) <= 30);
const sustainOther = sustainOnlyPeaks.filter(row => row.timeMs > 100 && Math.abs(row.timeMs - 1200) > 30);
const onsetTargetHits = onsetAfterSustainPeaks.filter(row => Math.abs(row.timeMs - 1200) <= 30);
const onsetOther = onsetAfterSustainPeaks.filter(row => row.timeMs > 100 && Math.abs(row.timeMs - 1200) > 30);
assert.equal(sustainTargetHits.length, 0);
assert.equal(sustainOther.length, 0);
assert(onsetTargetHits.length >= 1);
assert.equal(onsetOther.length, 0);
const syntheticGate = {
  result: 'PASS',
  sustainOnly: { eventCount: sustainOnlyPeaks.length, targetHitsWithin30ms: sustainTargetHits.length, otherEventsAfter100ms: sustainOther.length },
  onsetAfterSustain: {
    eventCount: onsetAfterSustainPeaks.length,
    detectedMs: Number(onsetTargetHits[0].timeMs.toFixed(3)),
    targetDeltaMs: Number((onsetTargetHits[0].timeMs - 1200).toFixed(3)),
    otherEventsAfter100ms: onsetOther.length,
  },
};

const decoded = execFileSync('ffmpeg', [
  '-nostdin', '-v', 'error', '-i', sourcePath, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'
], { maxBuffer: 128 * 1024 * 1024 });
assert.equal(decoded.length % 4, 0);
const pcm = new Float32Array(decoded.buffer, decoded.byteOffset, decoded.length / 4);
const snapshot = numeric('benchmarks/v3-consistency/subdivide', 'volatile-reaction');
const absoluteLabels = kind => volatileRef.windows
  .flatMap(window => window[kind].map(timeMs => window.start + timeMs))
  .sort((a, b) => a - b);
const fluxLabels = absoluteLabels('flux');
const networkLabels = absoluteLabels('network');

const centers = [30379, 43208, 41841, 42439];
const halfWindow = 300;
const context = 1400;
const levels = [
  { index: 2, name: 'hard' },
  { index: 3, name: 'expert' },
];

function slice(startMs, endMs) {
  const start = Math.round(startMs * sr / 1000);
  const end = Math.round(endMs * sr / 1000);
  assert(start >= 0 && end <= pcm.length && end > start);
  return pcm.subarray(start, end);
}

function nearest(rows, target, field = 'timeMs', radius = 100, timeOffset = 0) {
  return rows
    .filter(row => Math.abs(row[field] - target) <= radius)
    .sort((a, b) => Math.abs(a[field] - target) - Math.abs(b[field] - target))
    .slice(0, 3)
    .map(row => ({
      timeMs: Number((row[field] + timeOffset).toFixed(3)),
      deltaMs: Number((row[field] - target).toFixed(3)),
      ...(row.height === undefined ? {} : { height: Number(row.height.toFixed(5)) }),
      ...(row.confidence === undefined ? {} : { confidence: Number(row.confidence.toFixed(5)) }),
      ...(row.strong === undefined ? {} : { strong: row.strong }),
      ...(row.spectralOnly === undefined ? {} : { spectralOnly: row.spectralOnly }),
    }));
}

function headsFor(index) {
  return [...new Set(snapshot.sets['clarity-4'][index].keys.map(([timeMs]) => timeMs))]
    .sort((a, b) => a - b);
}

function nearestChartPair(heads, target) {
  let i = 0;
  while (i < heads.length && heads[i] <= target) i++;
  return { left: heads[i - 1], right: heads[i] };
}

const windows = [];
for (const center of centers) {
  const cropStart = Math.floor((center - context) / 40) * 40;
  const cropEnd = center + context;
  const crop = slice(cropStart, cropEnd);
  const timeline = interpretTimeline(analyzeV3(crop, sr));
  const offlineCue = detect(crop, sr).map(row => ({ ...row, timeMs: row.timeMs + cropStart }));
  const start = center - halfWindow;
  const end = center + halfWindow;
  const cuesNearTarget = offlineCue
    .filter(row => Math.abs(row.timeMs - center) <= 80)
    .map(row => ({ timeMs: Number(row.timeMs.toFixed(3)), deltaMs: Number((row.timeMs - center).toFixed(3)), score: Number(row.score.toFixed(5)) }));
  const cueSupport = offlineCue
    .filter(row => row.timeMs >= start && row.timeMs < end)
    .map(row => {
      const flux = fluxLabels.filter(label => Math.abs(label - row.timeMs) <= 40)
        .sort((a, b) => Math.abs(a - row.timeMs) - Math.abs(b - row.timeMs))[0];
      const network = networkLabels.filter(label => Math.abs(label - row.timeMs) <= 40)
        .sort((a, b) => Math.abs(a - row.timeMs) - Math.abs(b - row.timeMs))[0];
      return {
        timeMs: Number(row.timeMs.toFixed(3)),
        deltaMs: Number((row.timeMs - center).toFixed(3)),
        score: Number(row.score.toFixed(5)),
        fluxSupportMs: Number.isFinite(flux) ? Number(flux.toFixed(3)) : null,
        networkSupportMs: Number.isFinite(network) ? Number(network.toFixed(3)) : null,
      };
    });
  windows.push({
    centerMs: center,
    scoreWindowMs: [start, end],
    cropContextMs: [cropStart, cropEnd],
    runtimeNearest: {
      transients: nearest(timeline.transients ?? [], center - cropStart, 'timeMs', 100, cropStart),
      contrasts: nearest(timeline.contrasts ?? [], center - cropStart, 'timeMs', 100, cropStart),
      events: nearest(timeline.events ?? [], center - cropStart, 'timeMs', 100, cropStart),
      isolated: nearest(timeline.isolated ?? [], center - cropStart, 'timeMs', 100, cropStart),
    },
    fixedOfflineNoveltyCueWithin80ms: cuesNearTarget,
    fixedOfflineNoveltyCueCountInWindow: offlineCue.filter(row => row.timeMs >= start && row.timeMs < end).length,
    fixedOfflineNoveltyCueSupportInWindow: cueSupport,
    fixedOfflineNoveltyCueUnsupportedCount: cueSupport.filter(row => row.fluxSupportMs === null && row.networkSupportMs === null).length,
    levelChart: levels.map(({ index, name }) => ({
      difficulty: name,
      headsWithin25ms: headsFor(index).filter(timeMs => Math.abs(timeMs - center) <= 25),
    })),
  });
}

function geometryProbe(candidateTime) {
  const left = 42793;
  const right = 43374;
  const localTarget = candidateTime;
  const notes = [
    { id: 'fixed-left', timeMs: left, lane: 0, type: 'tap' },
    { id: 'fixed-right', timeMs: right, lane: 2, type: 'tap' },
  ];
  const local = {
    transients: [{ timeMs: localTarget, height: 1.3792 }],
    contrasts: [{ timeMs: localTarget + 2.63, strong: false, height: 1 }],
    events: [{ timeMs: localTarget + 10.20, confidence: 0.0995 }],
    isolated: [],
    quietRanges: [],
    lines: { sustained: [] },
  };
  const results = levels.map(({ name }) => {
    const edits = [];
    recoverSubdivisions(local, notes, {
      difficulty: name,
      mode: 'balanced',
      densityScale: 1,
      minConfidence: 0.09,
      favorAttacks: true,
    }, edits);
    return { difficulty: name, additions: edits.filter(edit => edit.inserted).map(edit => edit.note.timeMs) };
  });
  const gap = right - left;
  const a = candidateTime - left;
  const b = right - candidateTime;
  const ratioErrors = [Math.abs(a - b), Math.abs(2 * a - b), Math.abs(a - 2 * b)];
  const exactTwoThirds = left + (2 * gap) / 3;
  const ratioErrorMs = Math.min(...ratioErrors);
  return {
    anchorsMs: [left, right],
    candidateMs: candidateTime,
    distancesMs: { left: Number(a.toFixed(3)), right: Number(b.toFixed(3)) },
    candidateFractionOfGap: Number((a / gap).toFixed(5)),
    ratioErrorsMs: ratioErrors.map(value => Number(value.toFixed(3))),
    geometryConditions: {
      gapMs: gap,
      minimumNeighborClearanceMs: Number(Math.min(a, b).toFixed(3)),
      minimumNeighborClearanceAtLeast80ms: Math.min(a, b) >= 80,
      maximumSideMs: Number(Math.max(a, b).toFixed(3)),
      maximumSideAtMost420ms: Math.max(a, b) <= 420,
      totalGapUnder600ms: gap < 600,
      nearestRatioErrorMs: Number(ratioErrorMs.toFixed(3)),
      ratioToleranceMs: 16,
      ratioPasses: ratioErrorMs <= 16,
    },
    nearestAllowedTwoThirdsMs: Number(exactTwoThirds.toFixed(3)),
    deltaFromAllowedTwoThirdsMs: Number((candidateTime - exactTwoThirds).toFixed(3)),
    acceptedByGeometryProbe: results,
  };
}

const observedGeometry = geometryProbe(43201.59);
const controlGeometry = geometryProbe(42793 + (2 * (43374 - 42793)) / 3);
const chartHasBoth = (target, index) => {
  const heads = headsFor(index);
  const nearestWithin25 = labels => labels.some(label => Math.abs(label - target) <= 25 &&
    heads.some(head => Math.abs(head - label) <= 25));
  return nearestWithin25(fluxLabels) && nearestWithin25(networkLabels);
};
const additions = [];
const noNewNear42439 = additions.every(timeMs => Math.abs(timeMs - 42439) > 25);
const overallRescue = {
  bothMissesAtHardAndExpert: [30379, 43208].every(target =>
    levels.every(({ index }) => additions.some(timeMs => Math.abs(timeMs - target) <= 25 &&
      fluxLabels.some(label => Math.abs(label - timeMs) <= 25) &&
      networkLabels.some(label => Math.abs(label - timeMs) <= 25)))),
  positive41841Preserved: levels.every(({ index }) => chartHasBoth(41841, index)),
  '42439NoNewNote': noNewNear42439,
  minimum80msSpacingPreserved: additions.every((timeMs, i) => additions.every((other, j) => i === j || Math.abs(timeMs - other) >= 80)),
  noUnsupportedNewNotes: additions.every(timeMs => fluxLabels.some(label => Math.abs(label - timeMs) <= 40) ||
    networkLabels.some(label => Math.abs(label - timeMs) <= 40)),
};
overallRescue.result = Object.values(overallRescue).every(Boolean) ? 'PASS' : 'FAIL';
const record = {
  experiment: 'Phase F independent causal diagnosis',
  sourcePath: 'public/winter/volatile-reaction.mp3',
  sourceSha256,
  sampleRate: sr,
  reservedAndTransferOpened: false,
  runtimeOrDefaultsChanged: false,
  syntheticGate,
  windows,
  subdivisionGeometry: { observedCandidate: observedGeometry, exactTwoThirdsControl: controlGeometry },
  overallRescueCriteria: {
    ...overallRescue,
    note: 'No runtime or chart candidate was added; the offline cue does not bypass the contrast requirement.',
  },
};

const outputPath = join(outDir, 'v3-round2-phase-f.json');
writeFileSync(outputPath, JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({
  output: outputPath,
  sourceSha256,
  syntheticGate: record.syntheticGate,
  windows: windows.map(({ centerMs, runtimeNearest, fixedOfflineNoveltyCueWithin80ms, fixedOfflineNoveltyCueCountInWindow, fixedOfflineNoveltyCueUnsupportedCount, levelChart }) => ({
    centerMs, runtimeNearest, fixedOfflineNoveltyCueWithin80ms, fixedOfflineNoveltyCueCountInWindow, fixedOfflineNoveltyCueUnsupportedCount, levelChart,
  })),
  subdivisionGeometry: record.subdivisionGeometry,
  overallRescueCriteria: record.overallRescueCriteria,
}));
