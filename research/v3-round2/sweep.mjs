import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { evaluate, summarize } from '../../scripts/v3-clarity-metrics.mjs';
import { numeric, references, recordings } from '../../scripts/v3-audio-set.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
const outputDir = process.env.RF_NUMERIC_OUTPUT;
assert(outputDir && isAbsolute(outputDir), 'Set RF_NUMERIC_OUTPUT to an absolute path outside the repository');
const outputPath = resolve(outputDir);
assert(![root, ...root.split(sep)].includes(outputPath), 'Numeric output must be outside the repository');
assert(!outputPath.startsWith(root + sep), 'Numeric output must be outside the repository');
mkdirSync(outputPath, { recursive: true });

const configs = [
  { id: 'base', transientFloor: 1.50, shoulder: 1.50, rms: 1.60, confidence: 0.100 },
  { id: 'transient-135', transientFloor: 1.35, shoulder: 1.50, rms: 1.60, confidence: 0.100 },
  { id: 'shoulder-130', transientFloor: 1.50, shoulder: 1.30, rms: 1.60, confidence: 0.100 },
  { id: 'rms-120', transientFloor: 1.50, shoulder: 1.50, rms: 1.20, confidence: 0.100 },
  { id: 'combined', transientFloor: 1.35, shoulder: 1.30, rms: 1.20, confidence: 0.090 },
];
const centers = [30379, 43208, 41841, 42439];
const halfWindow = 300;
const context = 1400;
const sr = 22050;
const levels = [
  { index: 2, difficulty: 'hard' },
  { index: 3, difficulty: 'expert' },
];
const audioPath = recordings(process.env.RF_AUDIO_DIR || 'public/winter')('volatile-reaction');
const volatileReference = references('volatile-reaction');
const galaxyReference = references('galaxy');
const volatileSnapshot = numeric('benchmarks/v3-consistency/subdivide', 'volatile-reaction');
const galaxySnapshot = numeric('benchmarks/v3-consistency/subdivide', 'galaxy');

function decode(path) {
  const bytes = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'
  ], { maxBuffer: 128 * 1024 * 1024 });
  assert.equal(bytes.length % 4, 0, 'FFmpeg output must be float32 PCM');
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

function audioSlice(pcm, startMs, endMs) {
  const start = Math.round(startMs * sr / 1000);
  const end = Math.round(endMs * sr / 1000);
  assert(start >= 0 && end <= pcm.length && end > start, `Invalid audio slice ${startMs}–${endMs} ms`);
  return pcm.subarray(start, end);
}

function absoluteLabels(ref, kind) {
  return ref.windows.flatMap((w) => w[kind].map((t) => w.start + t)).sort((a, b) => a - b);
}

function localWindow(start, end, fluxAll, networkAll) {
  return {
    start, end,
    flux: fluxAll.filter((t) => t >= start - 40 && t <= end + 40).map((t) => t - start),
    network: networkAll.filter((t) => t >= start - 40 && t <= end + 40).map((t) => t - start),
  };
}

function chartHeads(snapshot, index) {
  return [...new Set(snapshot.sets['clarity-4'][index].keys.map(([t]) => t))].sort((a, b) => a - b);
}

function chartNotes(snapshot, index, startMs, endMs) {
  return snapshot.sets['clarity-4'][index].keys
    .filter(([t]) => t >= startMs && t < endMs)
    .map(([t, lane, end]) => ({
      timeMs: t - startMs,
      lane,
      type: end ? 'hold' : 'tap',
      ...(end ? { endTimeMs: end - startMs } : {}),
    }))
    .sort((a, b) => a.timeMs - b.timeMs || a.lane - b.lane);
}

function nearest(rows, target, timeField = 'timeMs', radius = 70) {
  return rows
    .filter((row) => Math.abs(row[timeField] - target) <= radius)
    .sort((a, b) => Math.abs(a[timeField] - target) - Math.abs(b[timeField] - target))
    .slice(0, 3)
    .map((row) => ({
      timeMs: Number(row[timeField].toFixed(3)),
      deltaMs: Number((row[timeField] - target).toFixed(3)),
      ...(row.height === undefined ? {} : { height: Number(row.height.toFixed(4)) }),
      ...(row.confidence === undefined ? {} : { confidence: Number(row.confidence.toFixed(5)) }),
      ...(row.strong === undefined ? {} : { strong: row.strong }),
      ...(row.short === undefined ? {} : { short: row.short }),
      ...(row.spectralOnly === undefined ? {} : { spectralOnly: row.spectralOnly }),
    }));
}

function buildVariant(config, scratch) {
  const variantRoot = join(scratch, config.id);
  const src = join(variantRoot, 'src');
  cpSync(join(root, 'src'), src, { recursive: true });

  const groovePath = join(src, 'v3/groove.js');
  let groove = readFileSync(groovePath, 'utf8');
  const grooveReplacements = [
    ['if (floor < 8 || level < 1.5 * floor) continue;',
      `if (floor < 8 || level < ${config.transientFloor} * floor) continue;`],
    ['if (level < 1.5 * shoulder || level <= tail) continue;',
      `if (level < ${config.shoulder} * shoulder || level <= tail) continue;`],
    ['if (mean < 2 || (!strong && level < 1.6 * rms)) continue;',
      `if (mean < 2 || (!strong && level < ${config.rms} * rms)) continue;`],
  ];
  for (const [before, after] of grooveReplacements) {
    assert(groove.includes(before), `Expected offline patch site missing in ${config.id}: ${before}`);
    groove = groove.replace(before, after);
  }
  writeFileSync(groovePath, groove);

  const strikePath = join(src, 'v3/strike.js');
  let strike = readFileSync(strikePath, 'utf8');
  const confidenceGate = 'event.confidence >= (options.minConfidence ?? 0.1)';
  assert(strike.includes(confidenceGate), 'Expected event confidence patch site missing');
  strike = strike.replace(confidenceGate, `event.confidence >= ${config.confidence}`);
  writeFileSync(strikePath, strike);

  const timelineUrl = pathToFileURL(join(src, 'v3/timeline.js')).href;
  const strikeUrl = pathToFileURL(strikePath).href;
  return Promise.all([import(timelineUrl), import(strikeUrl)]);
}

function isSupported(time, flux, network, tolerance = 40) {
  return flux.some((t) => Math.abs(time - t) <= tolerance) || network.some((t) => Math.abs(time - t) <= tolerance);
}

function targetLabels(target, fluxAll, networkAll) {
  const closest = (labels) => labels.filter((t) => Math.abs(t - target) <= 25)
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  const flux = closest(fluxAll);
  const network = closest(networkAll);
  assert(Number.isFinite(flux) && Number.isFinite(network), `Missing both independent labels around ${target}`);
  return { flux, network };
}

function headMatchesBoth(time, labels) {
  return Math.abs(time - labels.flux) <= 25 && Math.abs(time - labels.network) <= 25;
}

function insertionClearance(heads, additions) {
  for (const t of additions) {
    const others = heads.filter((x) => x !== t);
    if (others.some((x) => Math.abs(x - t) < 80)) return false;
  }
  return true;
}

const scratch = mkdtempSync(join(tmpdir(), 'rf-local-gate-sweep-'));
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
const pcm = decode(audioPath);
assert.equal(volatileSnapshot.source, volatileReference.source);
assert.equal(galaxySnapshot.source, galaxyReference.source);
const volFlux = absoluteLabels(volatileReference, 'flux');
const volNetwork = absoluteLabels(volatileReference, 'network');
const chosenLabels = Object.fromEntries(centers.map((center) => [center, targetLabels(center, volFlux, volNetwork)]));
const galaxyReadOnly = levels.map(({ index, difficulty }) => {
  const row = summarize(evaluate(chartHeads(galaxySnapshot, index), galaxyReference.excerpt));
  return { difficulty, flux25: row.flux25, network25: row.network25, unsupported: row.unsupported,
    hit: row.hit, joint: row.joint, jointPct: row.jointPct,
    heads: row.heads, reference: { flux: row.flux, network: row.network } };
});

const result = {
  experiment: 'offline local detector-gate sweep',
  source: 'authorized public/winter/volatile-reaction.mp3',
  sourceSha256: volatileReference.source,
  sampleRate: sr,
  contexts: { volatileMs: context, galaxyReadOnlyScoreMs: [200000, 220000] },
  scoreWindowsMs: centers.map((center) => [center - halfWindow, center + halfWindow]),
  labels: chosenLabels,
  galaxyReadOnly: { sourceSha256: galaxyReference.source, candidateVariantEvaluated: false, levels: galaxyReadOnly },
  configs,
  rows: [],
};

for (const config of configs) {
  const [{ analyzeV3, interpretTimeline }, { recoverSubdivisions }] = await buildVariant(config, scratch);
  const perLevel = new Map(levels.map(({ index }) => [index, { volAdds: [], diagnostics: {} }]));
  for (const center of centers) {
    // Preserve the common phase of the analyzer's 5 ms and 8 ms clocks.
    const cropStart = Math.floor((center - context) / 40) * 40;
    const cropEnd = center + context;
    const cropped = audioSlice(pcm, cropStart, cropEnd);
    const timeline = interpretTimeline(analyzeV3(cropped, sr));
    const localDiagnostics = {
      targetMs: center,
      transient: nearest(timeline.transients ?? [], center - cropStart),
      contrast: nearest(timeline.contrasts ?? [], center - cropStart),
      event: nearest(timeline.events ?? [], center - cropStart),
      isolated: nearest(timeline.isolated ?? [], center - cropStart),
    };
    for (const { index, difficulty } of levels) {
      const notes = chartNotes(volatileSnapshot, index, cropStart, cropEnd);
      const edits = [];
      recoverSubdivisions(timeline, notes, {
        difficulty, mode: 'balanced', densityScale: 1, minConfidence: 0.1, favorAttacks: true,
      }, edits);
      const additions = edits.filter((edit) => edit.inserted)
        .map((edit) => edit.note.timeMs + cropStart)
        .filter((time) => time >= center - halfWindow && time < center + halfWindow);
      const row = perLevel.get(index);
      row.volAdds.push(...additions);
      row.diagnostics[center] = localDiagnostics;
    }
  }

  const levelRows = [];
  for (const { index, difficulty } of levels) {
    const baseHeads = chartHeads(volatileSnapshot, index);
    const additions = [...new Set(perLevel.get(index).volAdds)].sort((a, b) => a - b);
    const combinedHeads = [...new Set([...baseHeads, ...additions])].sort((a, b) => a - b);
    const localChecks = centers.map((center) => {
      const start = center - halfWindow;
      const end = center + halfWindow;
      const window = localWindow(start, end, volFlux, volNetwork);
      const before = summarize(evaluate(baseHeads, window));
      const inWindowAdds = additions.filter((t) => t >= start && t < end);
      const after = summarize(evaluate(combinedHeads, window, new Set(inWindowAdds)));
      return {
        centerMs: center,
        additions: inWindowAdds,
        before: { flux25: before.flux25, network25: before.network25, unsupported: before.unsupported },
        after: { flux25: after.flux25, network25: after.network25, unsupported: after.unsupported },
        addedUnsupported: inWindowAdds.filter((t) => !isSupported(t, volFlux, volNetwork, 40)),
      };
    });
    const targetChecks = [30379, 43208, 41841, 42439].map((target) => {
      const matchingHeads = combinedHeads.filter((t) => Math.abs(t - target) <= 25);
      const targetAdditions = additions.filter((t) => Math.abs(t - target) <= 25);
      return {
        targetMs: target,
        referenceMs: chosenLabels[target],
        baselineHeads: baseHeads.filter((t) => Math.abs(t - target) <= 25),
        addedHeads: targetAdditions,
        anyHeadMatchesBoth: matchingHeads.some((t) => headMatchesBoth(t, chosenLabels[target])),
        addedHeadMatchesBoth: targetAdditions.some((t) => headMatchesBoth(t, chosenLabels[target])),
      };
    });

    levelRows.push({
      difficulty,
      additions,
      targetChecks,
      localChecks,
      insertion80msClear: insertionClearance(combinedHeads, additions),
      galaxyReadOnly: galaxyReadOnly.find((row) => row.difficulty === difficulty),
      detectorDiagnostics: perLevel.get(index).diagnostics,
    });
  }

  const rescue = [30379, 43208].every((target) => levelRows.every((row) =>
    row.targetChecks.find((check) => check.targetMs === target).addedHeadMatchesBoth));
  const positive = levelRows.every((row) =>
    row.targetChecks.find((check) => check.targetMs === 41841).anyHeadMatchesBoth);
  const spacingControl = levelRows.every((row) =>
    row.targetChecks.find((check) => check.targetMs === 42439).addedHeads.length === 0);
  const localSupported = levelRows.every((row) => row.insertion80msClear && row.localChecks.every((check) =>
    check.addedUnsupported.length === 0 && check.after.unsupported <= check.before.unsupported));
  const galaxyReadOnlyReported = galaxyReadOnly.length === 2 && galaxyReadOnly.every((row) =>
    Number.isFinite(row.flux25) && Number.isFinite(row.network25));
  const checks = { rescueBothMissesAtBothLevels: rescue, preserve41841AtBothLevels: positive,
    block42439AtBothLevels: spacingControl, noUnsupportedOrSub80msAdds: localSupported,
    galaxyReadOnlyBaselineRecorded: galaxyReadOnlyReported };
  levelRows.forEach((row) => { row.localChecks = row.localChecks.map((check) => ({
    ...check, deltaFlux25: check.after.flux25 - check.before.flux25,
    deltaNetwork25: check.after.network25 - check.before.network25,
    deltaUnsupported: check.after.unsupported - check.before.unsupported,
  })); });
  result.rows.push({ config, checks, status: Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', levels: levelRows });
}

const file = join(outputPath, 'v3-round2-local-gate-sweep.json');
writeFileSync(file, JSON.stringify(result, null, 2) + '\n');
const summary = {
  output: file,
  sourceSha256: result.sourceSha256,
  rows: result.rows.map(({ config, status, checks, levels: rows }) => {
    return {
      config: config.id,
      status,
      checks,
      levels: rows.map(({ difficulty, targetChecks, localChecks, insertion80msClear, galaxyReadOnly }) => {
        return {
          difficulty,
          targetAdditions: Object.fromEntries(targetChecks.map((c) => [c.targetMs, c.addedHeads])),
          rescue: targetChecks.filter((c) => c.targetMs === 30379 || c.targetMs === 43208)
            .every((c) => c.addedHeadMatchesBoth),
          positive41841: targetChecks.find((c) => c.targetMs === 41841).anyHeadMatchesBoth,
          control42439Additions: targetChecks.find((c) => c.targetMs === 42439).addedHeads,
          localAddedUnsupported: localChecks.reduce((n, c) => n + c.addedUnsupported.length, 0),
          localDelta: localChecks.map((c) => [c.centerMs, c.deltaFlux25, c.deltaNetwork25, c.deltaUnsupported]),
          insertion80msClear,
          galaxyReadOnly,
        };
      }),
    };
  }),
};
console.log(JSON.stringify(summary));
