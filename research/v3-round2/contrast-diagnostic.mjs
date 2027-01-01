import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { analyzeV3 as analyzeBase } from '../../src/v3/timeline.js';
import { evaluate, summarize } from '../../scripts/v3-clarity-metrics.mjs';
import { numeric, references } from '../../scripts/v3-audio-set.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
const outEnv = process.env.RF_NUMERIC_OUTPUT;
const galaxyPath = process.env.RF_GALAXY_AUDIO_PATH;
assert(outEnv && isAbsolute(outEnv), 'Set RF_NUMERIC_OUTPUT to an absolute path outside the repository');
assert(galaxyPath && isAbsolute(galaxyPath), 'Set RF_GALAXY_AUDIO_PATH to the authorized local Galaxy MP3');
const outDir = resolve(outEnv);
assert(outDir !== root && !outDir.startsWith(root + sep), 'Numeric output must be outside the repository');
mkdirSync(outDir, { recursive: true });

const sr = 22050;
const centers = [30379, 43208, 41841, 42439];
const contextMs = 1400;
const halfWindowMs = 300;
const volatilePath = join(root, 'public/winter/volatile-reaction.mp3');
const expectedHashes = {
  volatile: references('volatile-reaction').source,
  galaxy: references('galaxy').source,
};
const hashFile = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const volatileSha256 = hashFile(volatilePath);
const galaxySha256 = hashFile(galaxyPath);
assert.equal(volatileSha256, expectedHashes.volatile, 'Volatile MP3 SHA must match the saved source');
assert.equal(galaxySha256, expectedHashes.galaxy, 'Galaxy MP3 SHA must match the saved source');

function decode(path) {
  const bytes = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'
  ], { maxBuffer: 128 * 1024 * 1024 });
  assert.equal(bytes.length % 4, 0);
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

const scratch = mkdtempSync(join(tmpdir(), 'rf-v3-contrast-diagnostic-'));
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
cpSync(join(root, 'src'), join(scratch, 'src'), { recursive: true });
const sustainPath = join(scratch, 'src/v3/sustain.js');
const timelinePath = join(scratch, 'src/v3/timeline.js');
let sustain = readFileSync(sustainPath, 'utf8');
let timeline = readFileSync(timelinePath, 'utf8');

function replaceOnce(source, before, after, label) {
  assert(source.includes(before), `Temporary instrumentation patch site missing: ${label}`);
  return source.replace(before, after);
}

sustain = replaceOnce(
  sustain,
  '  const contrast = new Float32Array(frames);',
  '  const contrast = new Float32Array(frames);\n  const contrastBands = Array.from({ length: 3 }, () => new Float32Array(frames));',
  'contrast curve declaration',
);
sustain = replaceOnce(
  sustain,
  '      if (after[k] > background)\n        change += Math.log((1 + 800 * Math.sqrt(after[k])) / (1 + 800 * Math.sqrt(background)));',
  '      if (after[k] > background) {\n        const contribution = Math.log((1 + 800 * Math.sqrt(after[k])) / (1 + 800 * Math.sqrt(background)));\n        change += contribution;\n        contrastBands[band][i] += contribution;\n      }',
  'band contribution accounting',
);
sustain = replaceOnce(
  sustain,
  'return { additional, isolated, contrasts:contrastPeaks(contrast, hop), transients:transientPeaks(rise, hop, isolated, contrast), envelopes:extra, recoveries, lines:envelopes.lines(hop), pulseCues:pulseEvidence(peaksByTime, novelty, hop, waveform) };',
  'return { additional, isolated, contrasts:contrastPeaks(contrast, hop), transients:transientPeaks(rise, hop, isolated, contrast), envelopes:extra, recoveries, lines:envelopes.lines(hop), pulseCues:pulseEvidence(peaksByTime, novelty, hop, waveform), diagnosticCurves:{ hopMs:hop, rise, contrast, contrastBands } };',
  'diagnostic curve return',
);
timeline = replaceOnce(
  timeline,
  'const { additional:spectralAttacks, envelopes, recoveries, lines, transients, contrasts, isolated, pulseCues } = addSustainEvidence(samples, sampleRate, events, durationMs,',
  'const { additional:spectralAttacks, envelopes, recoveries, lines, transients, contrasts, isolated, pulseCues, diagnosticCurves } = addSustainEvidence(samples, sampleRate, events, durationMs,',
  'diagnostic curve destructure',
);
timeline = replaceOnce(
  timeline,
  'return { events, spectralAttacks, envelopes, recoveries, lines, transients, contrasts, isolated, pulseCues, durationMs, quietRanges, tempoMap,',
  'return { events, spectralAttacks, envelopes, recoveries, lines, transients, contrasts, isolated, pulseCues, diagnosticCurves, durationMs, quietRanges, tempoMap,',
  'diagnostic curve propagation',
);
writeFileSync(sustainPath, sustain);
writeFileSync(timelinePath, timeline);
const { analyzeV3: analyzeInstrumented } = await import(pathToFileURL(timelinePath).href);

function slice(pcm, startMs, endMs) {
  const start = Math.round(startMs * sr / 1000);
  const end = Math.round(endMs * sr / 1000);
  assert(start >= 0 && end <= pcm.length && end > start, `Invalid crop ${startMs}–${endMs} ms`);
  return pcm.subarray(start, end);
}

function contrastDiagnostics(curve, index) {
  const level = curve[index];
  const shoulder = Math.max(curve[index - 2], curve[index - 3], curve[index - 4], curve[index - 5]);
  const tail = Math.max(curve[index + 2], curve[index + 3], curve[index + 4], curve[index + 5]);
  const left = Math.max(2, index - 32);
  const right = Math.min(curve.length, index + 33);
  let sum = 0;
  let power = 0;
  for (let j = left; j < right; j++) {
    sum += curve[j];
    power += curve[j] ** 2;
  }
  const mean = sum / (right - left);
  const rms = Math.sqrt(power / (right - left));
  const strong = level >= 2.6 * mean;
  const localMaximum = level > curve[index - 1] && level >= curve[index + 1];
  const common = {
    level: Number(level.toFixed(6)),
    localMaximum,
    floor10: level >= 10,
    shoulder: Number(shoulder.toFixed(6)),
    shoulderRatio: Number((level / Math.max(shoulder, 1e-12)).toFixed(6)),
    tail: Number(tail.toFixed(6)),
    tailClear: level > tail,
    mean: Number(mean.toFixed(6)),
    rms: Number(rms.toFixed(6)),
    rmsRatio: Number((level / Math.max(rms, 1e-12)).toFixed(6)),
    strong,
    meanGate: mean >= 2,
  };
  const configs = [
    ['base', 1.5, 1.6],
    ['shoulder-130', 1.3, 1.6],
    ['rms-120', 1.5, 1.2],
    ['combined', 1.3, 1.2],
  ];
  common.configs = Object.fromEntries(configs.map(([id, shoulderFactor, rmsFactor]) => {
    const shoulderGate = level >= shoulderFactor * shoulder;
    const rmsGate = mean >= 2 && (strong || level >= rmsFactor * rms);
    return [id, {
      shoulderFactor,
      shoulderGate,
      rmsFactor,
      rmsGate,
      passed: common.floor10 && localMaximum && shoulderGate && common.tailClear && rmsGate,
    }];
  }));
  return common;
}

function peakRows(curve, cropStartMs) {
  const rows = [];
  for (let i = 8; i < curve.length - 8; i++) {
    const d = contrastDiagnostics(curve, i);
    if (!d.localMaximum) continue;
    const fraction = (0.5 * (curve[i - 1] - curve[i + 1])) /
      (curve[i - 1] + curve[i + 1] - 2 * curve[i]);
    const timeMs = cropStartMs + (i - 1 + fraction) * 8;
    rows.push({ index: i, timeMs, ...d });
  }
  return rows;
}

function localCurves(analysis, cropStartMs, centerMs) {
  const curves = analysis.diagnosticCurves;
  assert.equal(curves.hopMs, 8);
  const start = centerMs - halfWindowMs;
  const end = centerMs + halfWindowMs;
  const rows = [];
  for (let i = 0; i < curves.contrast.length; i++) {
    const timeMs = cropStartMs + i * curves.hopMs;
    if (timeMs < start || timeMs >= end) continue;
    rows.push({
      timeMs: Number(timeMs.toFixed(3)),
      rise: Number(curves.rise[i].toFixed(6)),
      contrast: Number(curves.contrast[i].toFixed(6)),
      contrastBands: curves.contrastBands.map(values => Number(values[i].toFixed(6))),
    });
  }
  return rows;
}

const volatilePcm = decode(volatilePath);
const volatileWindows = [];
for (const centerMs of centers) {
  const cropStartMs = Math.floor((centerMs - contextMs) / 40) * 40;
  const cropEndMs = centerMs + contextMs;
  const crop = slice(volatilePcm, cropStartMs, cropEndMs);
  const analysis = analyzeInstrumented(crop, sr);
  const peaks = peakRows(analysis.diagnosticCurves.contrast, cropStartMs);
  const around = peaks.filter(row => Math.abs(row.timeMs - centerMs) <= 100);
  const closestCombined = around
    .filter(row => row.configs.combined.passed)
    .sort((a, b) => Math.abs(a.timeMs - centerMs) - Math.abs(b.timeMs - centerMs))[0] ?? null;
  const closestRaw = around
    .filter(row => row.floor10)
    .sort((a, b) => Math.abs(a.timeMs - centerMs) - Math.abs(b.timeMs - centerMs))[0] ?? null;
  volatileWindows.push({
    centerMs,
    cropContextMs: [cropStartMs, cropEndMs],
    curveWindowMs: [centerMs - halfWindowMs, centerMs + halfWindowMs],
    runtime: {
      eventsWithin100ms: (analysis.events ?? []).filter(row => Math.abs(row.timeMs + cropStartMs - centerMs) <= 100).map(row => ({
        timeMs: Number((row.timeMs + cropStartMs).toFixed(3)),
        deltaMs: Number((row.timeMs + cropStartMs - centerMs).toFixed(3)),
        confidence: Number((row.confidence ?? 0).toFixed(6)),
      })),
      transientsWithin100ms: (analysis.transients ?? []).filter(row => Math.abs(row.timeMs + cropStartMs - centerMs) <= 100).map(row => ({
        timeMs: Number((row.timeMs + cropStartMs).toFixed(3)),
        deltaMs: Number((row.timeMs + cropStartMs - centerMs).toFixed(3)),
        height: Number((row.height ?? 0).toFixed(6)),
        short: !!row.short,
      })),
      emittedContrastsWithin100ms: (analysis.contrasts ?? []).filter(row => Math.abs(row.timeMs + cropStartMs - centerMs) <= 100).map(row => ({
        timeMs: Number((row.timeMs + cropStartMs).toFixed(3)),
        deltaMs: Number((row.timeMs + cropStartMs - centerMs).toFixed(3)),
        strong: !!row.strong,
        height: Number((row.height ?? 0).toFixed(6)),
      })),
    },
    closestRawLocalMaximum: closestRaw ? {
      timeMs: Number(closestRaw.timeMs.toFixed(3)),
      deltaMs: Number((closestRaw.timeMs - centerMs).toFixed(3)),
      ...closestRaw,
    } : null,
    closestCombinedPass: closestCombined ? {
      timeMs: Number(closestCombined.timeMs.toFixed(3)),
      deltaMs: Number((closestCombined.timeMs - centerMs).toFixed(3)),
      ...closestCombined,
    } : null,
    curveRows: localCurves(analysis, cropStartMs, centerMs),
  });
}

const galaxyPcm = decode(galaxyPath);
const galaxyExcerptMs = [200000, 220000];
const galaxyCropMs = [198600, 221400];
const galaxyCrop = slice(galaxyPcm, galaxyCropMs[0], galaxyCropMs[1]);
const galaxyInstrumented = analyzeInstrumented(galaxyCrop, sr);
const galaxyBaseline = analyzeBase(galaxyCrop, sr);
for (const key of ['events', 'transients', 'contrasts', 'isolated', 'pulseCues']) {
  assert.deepEqual(galaxyInstrumented[key] ?? [], galaxyBaseline[key] ?? [], `Instrumentation changed baseline ${key}`);
}
const galaxyReference = references('galaxy');
const galaxySnapshot = numeric('benchmarks/v3-consistency/subdivide', 'galaxy');
assert.equal(galaxyReference.source, galaxySha256);
const galaxyLevels = [
  { index: 2, difficulty: 'hard' },
  { index: 3, difficulty: 'expert' },
].map(({ index, difficulty }) => {
  const heads = [...new Set(galaxySnapshot.sets['clarity-4'][index].keys.map(([timeMs]) => timeMs))].sort((a, b) => a - b);
  const row = summarize(evaluate(heads, galaxyReference.excerpt));
  return {
    difficulty,
    chartHeadsIn200to220s: heads.filter(t => t >= galaxyExcerptMs[0] && t < galaxyExcerptMs[1]).length,
    flux25: row.flux25,
    network25: row.network25,
    joint: row.joint,
    jointReference: Math.min(row.flux, row.network),
    unsupported: row.unsupported,
  };
});
const galaxySignals = {
  events: (galaxyInstrumented.events ?? []).filter(row => row.timeMs >= galaxyExcerptMs[0] - galaxyCropMs[0] && row.timeMs < galaxyExcerptMs[1] - galaxyCropMs[0]).length,
  transients: (galaxyInstrumented.transients ?? []).filter(row => row.timeMs >= galaxyExcerptMs[0] - galaxyCropMs[0] && row.timeMs < galaxyExcerptMs[1] - galaxyCropMs[0]).length,
  contrasts: (galaxyInstrumented.contrasts ?? []).filter(row => row.timeMs >= galaxyExcerptMs[0] - galaxyCropMs[0] && row.timeMs < galaxyExcerptMs[1] - galaxyCropMs[0]).length,
  pulseCues: (galaxyInstrumented.pulseCues ?? []).filter(row => row.targetMs >= galaxyExcerptMs[0] - galaxyCropMs[0] && row.targetMs < galaxyExcerptMs[1] - galaxyCropMs[0]).length,
};

const record = {
  experiment: 'Phase F local contrast gate diagnosis and exact-SHA Galaxy baseline',
  sampleRate: sr,
  sourceSha256: { volatile: volatileSha256, galaxy: galaxySha256 },
  sourcesOpened: ['public/winter/volatile-reaction.mp3', galaxyPath],
  reservedAndTransferAudioOpened: false,
  numericOutputContainsAudioOrPcm: false,
  runtimeOrDefaultsChanged: false,
  instrumentedAnalyzerMatchesBaseGalaxySignals: true,
  contrastGates: {
    minLevel: 10,
    shoulderOffsetsFrames: [-5, -4, -3, -2],
    tailVetoOffsetsFrames: [2, 3, 4, 5],
    localMeanRmsFrames: [-32, 32],
    strongRatio: 2.6,
    configs: { base: { shoulder: 1.5, rms: 1.6 }, shoulder130: { shoulder: 1.3, rms: 1.6 }, rms120: { shoulder: 1.5, rms: 1.2 }, combined: { shoulder: 1.3, rms: 1.2 } },
  },
  volatileWindows,
  galaxyBaseline: {
    exactShaSource: galaxySha256,
    analyzedWindowMs: galaxyExcerptMs,
    cropWithContextMs: galaxyCropMs,
    runtimeSignalsInWindow: galaxySignals,
    clarity4Baseline: galaxyLevels,
    candidateEvaluated: false,
    candidateReason: 'The fixed independent novelty cue failed the frozen complete Volatile rescue criteria; no candidate was eligible for a Galaxy variant run.',
  },
};
const outputPath = join(outDir, 'v3-round2-contrast-diagnostic.json');
writeFileSync(outputPath, JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({
  output: outputPath,
  sourceSha256: record.sourceSha256,
  volatile: volatileWindows.map(({ centerMs, runtime, closestRawLocalMaximum, closestCombinedPass }) => ({ centerMs, runtime, closestRawLocalMaximum, closestCombinedPass })),
  galaxyBaseline: record.galaxyBaseline,
}));
