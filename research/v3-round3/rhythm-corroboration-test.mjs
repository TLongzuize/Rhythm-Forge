import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generateV3Set } from '../../src/v3/engine.js';
import { analyzeV3 } from '../../src/v3/timeline.js';
import { prepareV3Composition, technicalRhythm } from '../../src/v3/composer.js';
import { evaluate, summarize } from '../../scripts/v3-clarity-metrics.mjs';
import { numeric, references, settings } from '../../scripts/v3-audio-set.mjs';
import { matchAttacks } from '../../scripts/onset-matching.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
const outEnv = process.env.RF_NUMERIC_OUTPUT;
assert(outEnv && isAbsolute(outEnv), 'Set RF_NUMERIC_OUTPUT to an absolute directory outside this repository');
const outDir = resolve(outEnv);
assert(outDir !== root && !outDir.startsWith(root + sep), 'Numeric output must remain outside the repository');
mkdirSync(outDir, { recursive: true });
const sr = 22050;
const sources = [
  { song: 'volatile-reaction', path: join(root, 'public/winter/volatile-reaction.mp3'), sha256: '8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50', startMs: 20000, endMs: 44000 },
  { song: 'galaxy', path: '/Users/thanhlong/Desktop/Projects/rhythm-forge/validation/audio_file_to_test/OnlyMP3_to_-__-_Galaxy_Collapse.mp3', sha256: '3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a', startMs: 200000, endMs: 220000 },
];
const levels = [{ name: 'hard', index: 2 }, { name: 'expert', index: 3 }];
const hashFile = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const round = value => Number.isFinite(value) ? Number(value.toFixed(4)) : null;
const exactSeriesMatch = (heads, labels, tolerance = 25) => matchAttacks(heads, labels, tolerance).length;

function decode(path) {
  const bytes = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 256 * 1024 * 1024 });
  assert.equal(bytes.length % 4, 0);
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

function headsFromSnapshot(snapshot, index) {
  return [...new Set(snapshot.sets['clarity-4'][index].keys.map(([timeMs]) => timeMs))].sort((a, b) => a - b);
}

function scoreWindow(heads, flux, network, startMs, endMs) {
  const localHeads = heads.filter(time => time >= startMs && time < endMs).map(time => time - startMs);
  const localFlux = flux.filter(time => time >= startMs && time < endMs).map(time => time - startMs);
  const localNetwork = network.filter(time => time >= startMs && time < endMs).map(time => time - startMs);
  const metrics = summarize(evaluate(localHeads, { start: 0, end: endMs - startMs, flux: localFlux, network: localNetwork }));
  return { heads: localHeads, flux: localFlux, network: localNetwork, metrics };
}

function supported(time, flux, network, tolerance = 40) {
  return flux.some(ref => Math.abs(ref - time) <= tolerance) || network.some(ref => Math.abs(ref - time) <= tolerance);
}

function matchingBoth(heads, flux, network, centerMs) {
  const fs = flux.filter(time => Math.abs(time - centerMs) <= 25);
  const ns = network.filter(time => Math.abs(time - centerMs) <= 25);
  return fs.length > 0 && ns.length > 0 && fs.every(ref => heads.some(head => Math.abs(head - ref) <= 25)) &&
    ns.every(ref => heads.some(head => Math.abs(head - ref) <= 25));
}

function syntheticTimeline(candidateStrength) {
  const events = [];
  for (let i = 0; i < 18; i++) {
    const candidate = i === 9;
    const timeMs = 70 + i * 100;
    const strength = candidate ? candidateStrength : 0.52;
    const confidence = candidate ? 0.2 : 0.75;
    events.push({
      timeMs, strength, confidence, band: 1, bandSpread: 0.2, coattack: 0,
      components: { pitched: candidate ? 0 : 0.16, impact: 0 },
      phraseId: 0, slot: i % 16, period: 500, pulse: 0,
      salience: 0.57 * strength + 0.23 * confidence,
      sustainEndMs: timeMs + 20,
      ...(!candidate ? { envelope: { relative: 2, band: 1, pitched: true } } : {}),
    });
  }
  return {
    events,
    phrases: [{ id: 0, startMs: 0, sectionId: 0 }],
    sections: [{ texture: 'steady' }],
    durationMs: 2000,
    quietRanges: [],
    transients: [],
    pulseCues: [],
    lines: { ranges: [], sustained: [], cues: [] },
    envelopes: events,
  };
}

function syntheticAdmission(prepare) {
  const options = { difficulty: 'hard', mode: 'balanced', densityScale: 1, minConfidence: 0.1,
    compositionRevision: 'groove-1', favorAttacks: true, shortAttacks: true };
  return [0.4, 0.22].map(candidateStrength => {
    const timeline = syntheticTimeline(candidateStrength);
    const candidate = timeline.events[9];
    const evidence = technicalRhythm(timeline.events, 0.1);
    const prepared = prepare(timeline, options, evidence);
    return {
      candidateStrength,
      candidateRhythm: round(evidence[9]),
      envelopeWitnesses: prepared.textures?.[0]?.witnesses ?? 0,
      baselineSuppressionCondition: prepared.textures?.[0]?.witnesses >= 4 && !candidate.envelope &&
        candidate.confidence < 0.45 && (candidate.components.impact ?? 0) < 0.075 && (candidate.components.pitched ?? 0) < 0.12,
      candidateAdmittedToGroups: prepared.groups.flat().some(row => row.e === candidate),
    };
  });
}

const scratch = mkdtempSync(join(tmpdir(), 'rf-v3-round3-rhythm-corroboration-'));
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
const scratchSrc = join(scratch, 'src');
cpSync(join(root, 'src'), scratchSrc, { recursive: true });
const composerPath = join(scratchSrc, 'v3/composer.js');
let composerText = readFileSync(composerPath, 'utf8');
const oldGate = 'e.confidence < (tonalTexture ? .45 : .28) && !e.trackedSustain && !e.tonalHoldEvidence &&\n        (e.components?.impact ?? 0) < .075 && (e.components?.pitched ?? 0) < .12) {';
assert(composerText.includes(oldGate), 'Expected single envelope-corroboration gate missing in temporary source copy');
composerText = composerText.replace(oldGate,
  'e.confidence < (tonalTexture ? .45 : .28) && !e.trackedSustain && !e.tonalHoldEvidence &&\n        (e.components?.impact ?? 0) < .075 && (e.components?.pitched ?? 0) < .12 && rhythm < 0.35) {');
writeFileSync(composerPath, composerText);
const variantComposer = await import(pathToFileURL(composerPath).href + '?round3=1');
const variantEnginePath = join(scratchSrc, 'v3/engine.js');
const { generateV3Set: generateVariant } = await import(pathToFileURL(variantEnginePath).href + '?round3=1');

const synthetic = {
  baseline: syntheticAdmission(prepareV3Composition),
  variant: syntheticAdmission(variantComposer.prepareV3Composition),
};
const syntheticPass = synthetic.baseline[0].baselineSuppressionCondition &&
  synthetic.baseline.every(row => !row.candidateAdmittedToGroups) &&
  synthetic.variant[0].candidateRhythm >= 0.35 && synthetic.variant[0].candidateAdmittedToGroups &&
  synthetic.variant[1].candidateRhythm < 0.35 && !synthetic.variant[1].candidateAdmittedToGroups;

const sourceResults = [];
for (const source of sources) {
  const actualSha256 = hashFile(source.path);
  assert.equal(actualSha256, source.sha256, `${source.song} source hash mismatch`);
  const reference = references(source.song);
  assert.equal(reference.source, actualSha256);
  const snapshot = numeric('benchmarks/v3-consistency/subdivide', source.song);
  const flux = reference.excerpt.flux.map(time => source.startMs + time);
  const network = reference.excerpt.network.map(time => source.startMs + time);
  const pcm = decode(source.path);
  const analysis = analyzeV3(pcm, sr);
  const levelsOut = [];
  for (const { name, index } of levels) {
    const baselineHeads = headsFromSnapshot(snapshot, index);
    const variant = generateVariant(analysis, source.song, { ...settings, difficulty: name })[0];
    const candidateHeads = [...new Set(variant.chart.notes.map(note => note.timeMs))].sort((a, b) => a - b);
    const before = scoreWindow(baselineHeads, flux, network, source.startMs, source.endMs);
    const after = scoreWindow(candidateHeads, flux, network, source.startMs, source.endMs);
    const added = candidateHeads.filter(time => !baselineHeads.includes(time));
    const addedInWindow = added.filter(time => time >= source.startMs && time < source.endMs);
    const addedUnsupported = added.filter(time => time >= source.startMs && time < source.endMs && !supported(time, flux, network, 40));
    const guard42439 = added.filter(time => flux.some(ref => Math.abs(ref - 42439) <= 25 && Math.abs(time - ref) <= 25) ||
      network.some(ref => Math.abs(ref - 42439) <= 25 && Math.abs(time - ref) <= 25));
    const guard43208 = added.filter(time => flux.some(ref => Math.abs(ref - 43208) <= 25 && Math.abs(time - ref) <= 25) ||
      network.some(ref => Math.abs(ref - 43208) <= 25 && Math.abs(time - ref) <= 25));
    const spacingFailures = addedInWindow.filter(time => candidateHeads.some(other => other !== time && Math.abs(other - time) < 80));
    const rescue30379 = source.song === 'volatile-reaction' ? matchingBoth(candidateHeads, flux, network, 30379) : null;
    const positive41841 = source.song === 'volatile-reaction' ? matchingBoth(candidateHeads, flux, network, 41841) : null;
    levelsOut.push({
      difficulty: name,
      baseline: { ...before.metrics },
      variant: { ...after.metrics },
      addedHeadsInWindow: added.filter(time => time >= source.startMs && time < source.endMs),
      addedUnsupportedHeads: addedUnsupported,
      targetedNewHeads: { at42439: guard42439, at43208: guard43208 },
      addedSpacingFailuresUnder80Ms: spacingFailures,
      rescue30379BothClocks: rescue30379,
      positive41841BothClocks: positive41841,
      galaxy137SharedRetained: source.song === 'galaxy' ? after.metrics.hit === 137 : null,
      unsupportedDidNotIncrease: after.metrics.unsupported <= before.metrics.unsupported,
    });
  }
  sourceResults.push({ song: source.song, sourceSha256: actualSha256, scoredWindowMs: [source.startMs, source.endMs], levels: levelsOut });
}

const allLevels = sourceResults.flatMap(source => source.levels.map(level => ({ song: source.song, ...level })));
const checks = {
  syntheticRepeatedIntervalsAdmittedAndLowSupportControlSuppressed: syntheticPass,
  volatile30379RescuedBothClocksOnHardAndExpert: allLevels.filter(row => row.song === 'volatile-reaction').every(row => row.rescue30379BothClocks),
  unsupportedDoesNotIncreaseAndNewNotesAreSupported: allLevels.every(row => row.unsupportedDidNotIncrease && row.addedUnsupportedHeads.length === 0),
  galaxy137SharedMatchesRetainedHardAndExpert: allLevels.filter(row => row.song === 'galaxy').every(row => row.galaxy137SharedRetained),
  positive41841PreservedHardAndExpert: allLevels.filter(row => row.song === 'volatile-reaction').every(row => row.positive41841BothClocks),
  noNewHeadWithin25msOf42439Or43208: allLevels.every(row => row.targetedNewHeads.at42439.length === 0 && row.targetedNewHeads.at43208.length === 0),
  allAddedHeadsRespect80msSpacing: allLevels.every(row => row.addedSpacingFailuresUnder80Ms.length === 0),
};
checks.result = Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL';
const record = {
  experiment: 'Temporary rhythm-corroboration exception at uncorroborated-envelope gate',
  hypothesis: 'Permit existing technicalRhythm >= 0.35 as corroboration for the one envelope-only suppressor, preserving every other gate.',
  sourcesOpened: sources.map(source => ({ song: source.song, path: source.song === 'volatile-reaction' ? 'public/winter/volatile-reaction.mp3' : source.path, sha256: source.sha256 })),
  reservedAndTransferAudioOpened: false,
  audioOrPcmWritten: false,
  repositoryRuntimeOrTestsChanged: false,
  synthetic,
  sourceResults,
  checks,
};
const outputPath = join(outDir, 'v3-round3-rhythm-corroboration-test.json');
writeFileSync(outputPath, JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({ output: outputPath, synthetic, checks, rows: allLevels.map(row => ({ song: row.song, difficulty: row.difficulty, baselineMisses: [row.baseline.fluxMissed, row.baseline.networkMissed], variantMisses: [row.variant.fluxMissed, row.variant.networkMissed], baselineUnsupported: row.baseline.unsupported, variantUnsupported: row.variant.unsupported, added: row.addedHeadsInWindow.length, addedUnsupported: row.addedUnsupportedHeads.length, rescue30379: row.rescue30379BothClocks, galaxyShared: row.galaxy137SharedRetained, guards: row.targetedNewHeads })) }));
