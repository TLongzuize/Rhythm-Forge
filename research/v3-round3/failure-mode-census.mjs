import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateV3Set } from '../../src/v3/engine.js';
import { analyzeV3, interpretTimeline } from '../../src/v3/timeline.js';
import { recoverSubdivisions } from '../../src/v3/strike.js';
import { matchAttacks } from '../../scripts/onset-matching.mjs';
import { numeric, references, settings } from '../../scripts/v3-audio-set.mjs';
import { evaluate } from '../../scripts/v3-clarity-metrics.mjs';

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
const difficulties = [
  { name: 'hard', index: 2 },
  { name: 'expert', index: 3 },
];
const hashFile = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const round = value => Number.isFinite(value) ? Number(value.toFixed(3)) : null;
const nearest = (rows, target, getTime, radius = 100, limit = 5) => rows
  .map(row => ({ row, timeMs: getTime(row) }))
  .filter(row => Number.isFinite(row.timeMs) && Math.abs(row.timeMs - target) <= radius)
  .sort((a, b) => Math.abs(a.timeMs - target) - Math.abs(b.timeMs - target))
  .slice(0, limit);

function decode(path) {
  const bytes = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'
  ], { maxBuffer: 256 * 1024 * 1024 });
  assert.equal(bytes.length % 4, 0);
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

function headsFrom(snapshot, index) {
  return [...new Set(snapshot.sets['clarity-4'][index].keys.map(([timeMs]) => timeMs))].sort((a, b) => a - b);
}

function keysFrom(snapshot, index) {
  return snapshot.sets['clarity-4'][index].keys.map(([timeMs, lane, endTimeMs]) => ({
    timeMs, lane, type: endTimeMs ? 'hold' : 'tap', ...(endTimeMs ? { endTimeMs } : {})
  })).sort((a, b) => a.timeMs - b.timeMs || a.lane - b.lane);
}

function sourceTime(row) {
  return row.targetMs ?? row.timeMs ?? row.refinedMs ?? row.sourceMs;
}

function summarizeCandidate(row, timeMs, targetMs, { trace = false } = {}) {
  const out = { timeMs: round(timeMs), deltaMs: round(timeMs - targetMs) };
  for (const field of ['detector', 'decision', 'id', 'recovery', 'band', 'height', 'strong', 'short', 'backed',
    'confidence', 'strength', 'relative', 'level', 'rank', 'threshold', 'rhythm', 'arrival', 'transientFromMs',
    'pulsePeakMs', 'sourceMs', 'refinedMs', 'finalMs', 'timingAdjustmentMs', 'replacedTimes', 'chordDecision']) {
    if (row[field] !== undefined) out[field] = typeof row[field] === 'number' ? round(row[field]) : row[field];
  }
  if (row.components) out.components = row.components;
  if (row.spectralOnly !== undefined) out.spectralOnly = row.spectralOnly;
  if (row.envelopeOnly !== undefined) out.envelopeOnly = row.envelopeOnly;
  if (row.waveformEdge !== undefined) out.waveformEdge = row.waveformEdge;
  if (row.trackedSustain !== undefined) out.trackedSustain = !!row.trackedSustain;
  if (row.tonalHoldEvidence !== undefined) out.tonalHoldEvidence = !!row.tonalHoldEvidence;
  if (row.envelope?.relative !== undefined) out.envelopeRelative = round(row.envelope.relative);
  if (trace && Array.isArray(row.final)) out.finalHeadTimesMs = row.final.map(note => round(note.timeMs));
  return out;
}

function closest(rows, target, getTime, radius = 100, options) {
  return nearest(rows, target, getTime, radius, 1).map(({ row, timeMs }) => summarizeCandidate(row, timeMs, target, options))[0] ?? null;
}

function unsupportedHeads(heads, flux, network, startMs, endMs) {
  return heads.filter(time => time >= startMs && time < endMs &&
    !flux.some(ref => Math.abs(ref - time) <= 40) && !network.some(ref => Math.abs(ref - time) <= 40));
}

function freeFinger(lanes, t, gap, left, right) {
  const space = lanes.map(keys => {
    let lo = 0, hi = keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (keys[mid].timeMs < t) lo = mid + 1;
      else hi = mid;
    }
    const previous = keys[lo - 1];
    return [t - (previous?.endTimeMs ?? previous?.timeMs ?? -Infinity), (keys[lo]?.timeMs ?? Infinity) - t];
  });
  let lane = -1, best = -1;
  for (let k = 0; k < 4; k++) {
    const own = Math.min(...space[k]);
    const [before, after] = space[k ^ 1];
    const adjacent = t - space[k][0] === left || t + space[k][1] === right;
    if (own <= (left === undefined || adjacent ? 200 : 180) || Math.min(before, after) < gap || before + after <= 200)
      continue;
    const slack = Math.min(220, before, after) + Math.min(400, own) / 2;
    if (slack > best) { lane = k; best = slack; }
  }
  return lane;
}

function fitsExtraKey(notes, i, time) {
  for (let left = Math.max(0, i - 18); left <= i && left + 17 < notes.length; left++) {
    const first = Math.min(time, notes[left].timeMs);
    const last = Math.max(time, notes[left + 17].timeMs);
    if (last - first <= 1000) return false;
  }
  return true;
}

function subdivisionGate(timeline, notes, peak, priorAccepted) {
  const t = Math.round(peak.timeMs);
  const contrast = nearest(timeline.contrasts ?? [], t, row => row.timeMs, 100, 1)[0]?.row;
  const event = nearest(timeline.events ?? [], t, row => row.timeMs, 100, 1)[0]?.row;
  const isolated = nearest(timeline.isolated ?? [], t, row => row.timeMs, 100, 1)[0]?.row;
  const contrastDelta = contrast ? Math.abs(contrast.timeMs - t) : Infinity;
  const eventDelta = event ? Math.abs(event.timeMs - t) : Infinity;
  const isolatedExact = isolated?.timeMs === t;
  const cueChecks = {
    contrastWithin8Ms: contrastDelta <= 8,
    eventWithin16Ms: eventDelta <= 16,
    eventConfidenceAtLeast0_1: (event?.confidence ?? -Infinity) >= 0.1,
    spectralOnlyHasExactIsolatedAttack: !event?.spectralOnly || isolatedExact,
  };
  const cueAccepted = Object.values(cueChecks).every(Boolean);
  let rejection = cueAccepted ? null : Object.entries(cueChecks).find(([, passed]) => !passed)?.[0];
  const i = notes.findIndex(note => note.timeMs >= t);
  const prevAccepted = priorAccepted > 1000 ? true : false;
  if (!rejection && t - priorAccepted <= 1000) rejection = 'one-second-insertion-ceiling';
  if (!rejection && (i <= 0 || i >= notes.length)) rejection = 'missing-two-sided-bracket';
  let left, right, a, b, ratioError, releaseDelta, lane, oneSecondFit;
  if (i > 0 && i < notes.length) {
    left = notes[i - 1].timeMs; right = notes[i].timeMs; a = t - left; b = right - t;
    if (!rejection && Math.min(a, b) < 80) rejection = '80ms-clearance';
    else if (!rejection && Math.max(a, b) > 420) rejection = '420ms-side-bound';
    else if (!rejection && right - left >= 600) rejection = '600ms-bracket-bound';
    const quiet = (timeline.quietRanges ?? []).some(row => row.startMs <= right && row.endMs >= left);
    const sustained = (timeline.lines?.sustained ?? []).some(row => row.startMs <= right && row.endMs >= left);
    if (!rejection && quiet) rejection = 'quiet-range';
    else if (!rejection && sustained) rejection = 'sustained-line';
    ratioError = Math.min(Math.abs(a - b), Math.abs(2 * a - b), Math.abs(a - 2 * b));
    if (!rejection && ratioError > 16) rejection = 'subdivision-ratio-over-16ms';
    const releases = notes.filter(note => note.type === 'hold').map(note => note.endTimeMs).sort((x, y) => x - y);
    releaseDelta = Math.min(...releases.map(value => Math.abs(value - t)), Infinity);
    if (!rejection && releaseDelta <= 80) rejection = 'hold-release-within-80ms';
    const lanes = [0, 1, 2, 3].map(key => notes.filter(note => note.lane === key));
    lane = freeFinger(lanes, t, 80, left, right);
    if (!rejection && lane < 0) rejection = 'finger-recovery';
    oneSecondFit = fitsExtraKey(notes, i, t);
    if (!rejection && !oneSecondFit) rejection = '18-keys-per-second-ceiling';
  }
  return {
    candidateMs: t,
    cueChecks,
    nearestContrastMs: contrast ? round(contrast.timeMs) : null,
    contrastDeltaMs: Number.isFinite(contrastDelta) ? round(contrastDelta) : null,
    nearestEventMs: event ? round(event.timeMs) : null,
    eventDeltaMs: Number.isFinite(eventDelta) ? round(eventDelta) : null,
    eventConfidence: event ? round(event.confidence) : null,
    spectralOnly: !!event?.spectralOnly,
    isolatedAtCandidate: isolatedExact,
    neighborsMs: Number.isFinite(left) ? [round(left), round(right)] : null,
    sideDistancesMs: Number.isFinite(a) ? [round(a), round(b)] : null,
    minClearanceMs: Number.isFinite(a) ? round(Math.min(a, b)) : null,
    bracketMs: Number.isFinite(a) ? round(right - left) : null,
    ratioErrorMs: Number.isFinite(ratioError) ? round(ratioError) : null,
    holdReleaseDistanceMs: Number.isFinite(releaseDelta) ? round(releaseDelta) : null,
    freeLane: Number.isFinite(lane) ? lane : null,
    oneSecondKeyFit: oneSecondFit ?? null,
    acceptedBySubdivision: !rejection,
    firstReject: rejection,
  };
}

function firstMechanism(row) {
  const lines = row.lineageNear25;
  const exact = lines.find(line => line.decision !== 'difficulty-or-mode') ?? lines[0];
  if (exact) {
    if (exact.decision === 'retimed') return 'strike-retiming';
    const decisions = {
      confidence: 'composition-confidence-floor',
      rank: 'composition-rank-threshold',
      'uncorroborated-envelope': 'timeline-envelope-corroboration',
      'unconfirmed-spectral-attack': 'timeline-spectral-confirmation',
      'minimum-spacing': 'composition-minimum-spacing',
      'competing-phrase-path': 'composition-phrase-path',
      'unsupported-phrase-transition': 'composition-transition-support',
      'one-second-key-limit': 'composition-one-second-key-ceiling',
      'finger-recovery': 'composition-finger-recovery',
      'quiet-region': 'composition-quiet-range',
      'later-energy-crest': 'recovery-later-energy-crest',
      'phrase-spacing-or-path': 'recovery-or-composition-path',
      selected: 'post-selection-stage-displacement',
      'optional-detail-or-arrangement': 'post-composition-arrangement',
    };
    if (exact.decision !== 'difficulty-or-mode')
      return decisions[exact.decision] ?? `lineage-${exact.decision || 'unclassified'}`;
    if (exact.id?.startsWith('masked-') && row.recoveryRoute?.firstReject)
      return `recovery-${row.recoveryRoute.firstReject}`;
    if (exact.id?.startsWith('subdivision-') && row.pulseRoute?.firstReject)
      return `pulse-${row.pulseRoute.firstReject}`;
    return 'unresolved-source-trace';
  }
  const rawFailure = row.rawTraceWithin25.find(item => !['candidate', 'merged'].includes(item.decision));
  if (rawFailure && !row.analysisCandidatesWithin25.length) return `timeline-${rawFailure.detector}-${rawFailure.decision}`;
  const gate = row.subdivisionCandidatesNear60[0]?.gate;
  if (gate?.firstReject) return `subdivision-${gate.firstReject}`;
  if (row.analysisCandidatesWithin25.length) return 'analysis-candidate-unresolved-after-timeline';
  if (row.rawTraceWithin25.length) return 'detector-trace-did-not-form-timeline-event';
  return 'no-measured-candidate-within-25ms';
}

function phraseTextureStats(timeline) {
  const textures = timeline.phrases.map(() => ({ witnesses: 0, tonal: 0, impacts: 0, observed: 0 }));
  for (const event of timeline.events ?? []) {
    const texture = textures[event.phraseId];
    if (!texture) continue;
    texture.observed++;
    if (event.envelope?.relative >= 1.55) {
      texture.witnesses++;
      if (event.voice || event.components?.pitched >= 0.10) texture.tonal++;
      if (event.components?.impact >= 0.075) texture.impacts++;
    }
  }
  for (const texture of textures)
    texture.tonalTexture = texture.tonal >= 3 && texture.tonal >= texture.witnesses * 0.48 &&
      texture.impacts <= 0.22 * texture.witnesses;
  return textures;
}

function envelopeSuppressorFacts(line, timeline, textures) {
  if (line.decision !== 'uncorroborated-envelope') return undefined;
  const found = nearest(timeline.events ?? [], line.sourceMs ?? line.timeMs, event => event.timeMs, 3, 1)[0]?.row;
  if (!found) return { eventFound: false };
  const texture = textures[found.phraseId] ?? { witnesses: 0, tonal: 0, impacts: 0, tonalTexture: false };
  const components = found.components ?? {};
  const confidenceCutoff = texture.tonalTexture ? 0.45 : 0.28;
  const checks = {
    phraseHasAtLeast4EnvelopeWitnesses: texture.witnesses >= 4,
    noEventEnvelope: !found.envelope,
    notSpectralOnly: !found.spectralOnly,
    confidenceBelowPhraseCutoff: found.confidence < confidenceCutoff,
    noTrackedSustain: !found.trackedSustain,
    noTonalHoldEvidence: !found.tonalHoldEvidence,
    impactBelow0_075: (components.impact ?? 0) < 0.075,
    pitchedBelow0_12: (components.pitched ?? 0) < 0.12,
  };
  return {
    eventFound: true,
    phraseId: found.phraseId,
    phraseTexture: texture,
    confidence: round(found.confidence),
    confidenceCutoff,
    components: { impact: round(components.impact ?? 0), pitched: round(components.pitched ?? 0) },
    eventHasEnvelope: !!found.envelope,
    spectralOnly: !!found.spectralOnly,
    trackedSustain: !!found.trackedSustain,
    tonalHoldEvidence: !!found.tonalHoldEvidence,
    checks,
    suppressorTriggered: Object.values(checks).every(Boolean),
  };
}

function pulseRouteFor(line, pulseCues, heads) {
  if (!line.id?.startsWith('subdivision-')) return undefined;
  const cue = nearest(pulseCues ?? [], line.sourceMs ?? line.timeMs, row => row.timeMs, 40, 1)[0]?.row;
  if (!cue) return { cueFound: false };
  const nearestChart = closest(heads.map(timeMs => ({ timeMs })), cue.targetMs, row => row.timeMs, Infinity);
  const headDistanceMs = nearestChart ? Math.abs(nearestChart.deltaMs) : Infinity;
  let firstReject;
  if (headDistanceMs > 40 && cue.level < 1.8) firstReject = 'cue-level-below-1_8-with-no-group-within40ms';
  else if (headDistanceMs > 36 && headDistanceMs < 40) firstReject = 'guide-pulse-40ms-dead-zone';
  else if (headDistanceMs <= 36) firstReject = 'guide-pulse-near-group-veto-or-no-op';
  return {
    cueFound: true,
    cueTimeMs: round(cue.timeMs),
    targetMs: round(cue.targetMs),
    level: round(cue.level),
    nearestChartHeadMs: nearestChart?.timeMs ?? null,
    distanceToNearestChartHeadMs: round(headDistanceMs),
    admissionLevelRequiredWhenNoGroup: 1.8,
    firstReject: firstReject ?? 'guide-pulse-route-unresolved',
  };
}

function recoveryRouteFor(line, heads, difficulty) {
  if (!line.id?.startsWith('masked-')) return undefined;
  const timeMs = line.sourceMs ?? line.timeMs;
  const left = [...heads].reverse().find(time => time < timeMs);
  const right = heads.find(time => time > timeMs);
  const distances = [left === undefined ? Infinity : timeMs - left, right === undefined ? Infinity : right - timeMs];
  const clearanceMs = Math.max(76, (difficulty === 'hard' ? 105 : 70) * 0.72);
  const minimumDistanceMs = Math.min(...distances);
  return {
    candidateMs: round(timeMs),
    neighborsMs: [left ?? null, right ?? null],
    sideDistancesMs: distances.map(round),
    minimumDistanceMs: round(minimumDistanceMs),
    requiredClearanceMs: round(clearanceMs),
    firstReject: minimumDistanceMs < clearanceMs ? 'merge-recovery-clearance' : 'recovery-route-unresolved',
  };
}

function lineageSummary(row, timeMs, targetMs, timeline, textures) {
  const summary = summarizeCandidate(row, timeMs, targetMs, { trace: true });
  const gate = envelopeSuppressorFacts(row, timeline, textures);
  if (gate) summary.envelopeSuppressor = gate;
  return summary;
}

const records = [];
for (const source of sources) {
  const actualSha256 = hashFile(source.path);
  assert.equal(actualSha256, source.sha256, `${source.song} source hash mismatch`);
  const reference = references(source.song);
  assert.equal(reference.source, actualSha256);
  const snapshot4 = numeric('benchmarks/v3-consistency/subdivide', source.song);
  const snapshot3 = numeric('benchmarks/v3-consistency/refine', source.song);
  assert.equal(snapshot4.source, actualSha256);
  assert.equal(snapshot3.source, actualSha256);
  const flux = reference.excerpt.flux.map(time => source.startMs + time);
  const network = reference.excerpt.network.map(time => source.startMs + time);
  const sharedPairs = matchAttacks(flux, network, 16);
  const sharedByFlux = new Map(sharedPairs.map(([fi, ni]) => [fi, ni]));
  const sharedByNetwork = new Map(sharedPairs.map(([fi, ni]) => [ni, fi]));
  const pcm = decode(source.path);
  const rawTrace = [];
  const analysis = analyzeV3(pcm, sr, () => {}, rawTrace);
  const timeline = interpretTimeline(analysis);
  const sourceRecord = {
    song: source.song,
    sourcePath: source.song === 'volatile-reaction' ? 'public/winter/volatile-reaction.mp3' : source.path,
    sourceSha256: actualSha256,
    sampleRate: sr,
    scoredWindowMs: [source.startMs, source.endMs],
    referenceCounts: { flux: flux.length, network: network.length, shared: sharedPairs.length },
    levels: [],
  };
  for (const { name, index } of difficulties) {
    const generated = generateV3Set(analysis, source.song, { ...settings, difficulty: name, traceEvents: true })[0];
    const baseline = snapshot4.sets['clarity-4'][index];
    const generatedKeys = generated.chart.notes.map(note => [note.timeMs, note.lane, note.endTimeMs ?? 0]);
    assert.deepEqual(generatedKeys, baseline.keys, `${source.song} ${name} trace run must reproduce stored clarity-4 keys`);
    const heads = [...new Set(generated.chart.notes.map(note => note.timeMs))].sort((a, b) => a - b);
    const oldHeads = [...new Set(snapshot3.sets['clarity-3'][index].keys.map(([timeMs]) => timeMs))].sort((a, b) => a - b);
    const oldNotes = snapshot3.sets['clarity-3'][index].keys.map(([timeMs, lane, endTimeMs]) => ({
      timeMs, lane, type: endTimeMs ? 'hold' : 'tap', ...(endTimeMs ? { endTimeMs } : {})
    })).sort((a, b) => a.timeMs - b.timeMs || a.lane - b.lane);
    let subdivisionTimeline = timeline;
    if (timeline.spectralAttacks?.length || timeline.envelopes?.length) {
      subdivisionTimeline = {
        ...subdivisionTimeline,
        events: [...timeline.events, ...(timeline.spectralAttacks ?? []), ...(timeline.envelopes ?? [])]
          .sort((a, b) => a.timeMs - b.timeMs),
      };
    }
    if (subdivisionTimeline.lines?.sustained?.length) {
      const spans = subdivisionTimeline.lines.sustained;
      const outsideBends = rows => {
        let i = 0;
        return rows?.filter(event => {
          while (spans[i]?.endMs <= event.timeMs) i++;
          return !(spans[i]?.startMs <= event.timeMs);
        });
      };
      subdivisionTimeline = {
        ...subdivisionTimeline,
        events: outsideBends(subdivisionTimeline.events),
        transients: outsideBends(subdivisionTimeline.transients),
        recoveries: outsideBends(subdivisionTimeline.recoveries),
        pulseCues: outsideBends(subdivisionTimeline.pulseCues),
        lines: { ...subdivisionTimeline.lines, cues: outsideBends(subdivisionTimeline.lines.cues) },
      };
    }
    const textureStats = phraseTextureStats(subdivisionTimeline);
    const subdivisionEdits = [];
    const replayed = recoverSubdivisions(subdivisionTimeline, oldNotes, {
      difficulty: name, mode: 'balanced', densityScale: 1, minConfidence: 0.1, favorAttacks: true,
    }, subdivisionEdits);
    const replayedKeys = replayed.map(note => [note.timeMs, note.lane, note.endTimeMs ?? 0])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const expectedKeys = [...baseline.keys].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    assert.deepEqual(replayedKeys, expectedKeys, `${source.song} ${name} subdivision replay must reproduce stored clarity-4 keys`);
    const subdivisionGates = new Map();
    let lastInserted = -Infinity;
    for (const peak of subdivisionTimeline.transients ?? []) {
      const gate = subdivisionGate(subdivisionTimeline, oldNotes, peak, lastInserted);
      subdivisionGates.set(Math.round(peak.timeMs), gate);
      if (gate.cueChecks && Object.values(gate.cueChecks).every(Boolean) && gate.acceptedBySubdivision)
        lastInserted = Math.round(peak.timeMs);
    }
    const lineage = generated.diagnostics.lineage ?? [];
    const inWindowHeads = heads.filter(time => time >= source.startMs && time < source.endMs);
    const unsupported = unsupportedHeads(heads, flux, network, source.startMs, source.endMs);
    const fluxMatched = new Set(matchAttacks(inWindowHeads, flux.filter(t => t >= source.startMs && t < source.endMs), 25).map(([, j]) => j));
    const networkMatched = new Set(matchAttacks(inWindowHeads, network.filter(t => t >= source.startMs && t < source.endMs), 25).map(([, j]) => j));
    const localFlux = flux.filter(t => t >= source.startMs && t < source.endMs);
    const localNetwork = network.filter(t => t >= source.startMs && t < source.endMs);
    const sharedMetrics = evaluate(inWindowHeads.map(time => time - source.startMs), {
      start: 0,
      end: source.endMs - source.startMs,
      flux: localFlux.map(time => time - source.startMs),
      network: localNetwork.map(time => time - source.startMs),
    });
    const fluxMissIndices = new Set(localFlux.map((_, i) => i).filter(i => !fluxMatched.has(i)));
    const networkMissIndices = new Set(localNetwork.map((_, i) => i).filter(i => !networkMatched.has(i)));
    const sharedMisses = sharedPairs.flatMap(([fi, ni]) => {
      if (flux[fi] < source.startMs || flux[fi] >= source.endMs || network[ni] < source.startMs || network[ni] >= source.endMs) return [];
      const fiLocal = localFlux.indexOf(flux[fi]), niLocal = localNetwork.indexOf(network[ni]);
      return fluxMissIndices.has(fiLocal) && networkMissIndices.has(niLocal) ? [{ fi, ni }] : [];
    });
    const sharedMissByFlux = new Map(sharedMisses.map(pair => [pair.fi, pair.ni]));
    const sharedMissByNetwork = new Map(sharedMisses.map(pair => [pair.ni, pair.fi]));
    const missRows = [];
    for (const [clock, refs, missIndices, sharedIndex] of [
      ['flux', localFlux, fluxMissIndices, sharedByFlux],
      ['network', localNetwork, networkMissIndices, sharedByNetwork],
    ]) {
      for (const referenceIndex of missIndices) {
        const targetMs = refs[referenceIndex];
        const sharedCounterpartIndex = sharedIndex.get(referenceIndex);
        const sharedBothMiss = clock === 'flux'
          ? sharedMissByFlux.has(referenceIndex)
          : sharedMissByNetwork.has(referenceIndex);
        const lineagePoints = lineage.flatMap(row => [...new Set([row.sourceMs, row.refinedMs, row.finalMs].filter(Number.isFinite))]
          .map(timeMs => ({ row, timeMs })));
        const nearestLineages = lineagePoints.filter(item => Math.abs(item.timeMs - targetMs) <= 100)
          .sort((a, b) => Math.abs(a.timeMs - targetMs) - Math.abs(b.timeMs - targetMs)).slice(0, 8);
        const lineageNear25 = lineagePoints.filter(item => Math.abs(item.timeMs - targetMs) <= 25)
          .sort((a, b) => Math.abs(a.timeMs - targetMs) - Math.abs(b.timeMs - targetMs)).slice(0, 8)
          .map(({ row, timeMs }) => lineageSummary(row, timeMs, targetMs, subdivisionTimeline, textureStats));
        const referenceNeighborhood = { flux: closest(localFlux.map(timeMs => ({ timeMs })), targetMs, row => row.timeMs, 100), network: closest(localNetwork.map(timeMs => ({ timeMs })), targetMs, row => row.timeMs, 100) };
        const nearbyTransients = nearest(subdivisionTimeline.transients ?? [], targetMs, row => row.timeMs, 60, 6);
        const subdivisionCandidatesNear60 = nearbyTransients.map(({ row, timeMs }) => ({
          transient: summarizeCandidate(row, timeMs, targetMs),
          gate: subdivisionGates.get(Math.round(row.timeMs)) ?? {
            candidateMs: Math.round(row.timeMs), acceptedBySubdivision: false, firstReject: 'candidate-cue-predicate-failed',
          },
        }));
        const analysisCandidatesWithin25 = [
          ...nearest(timeline.events ?? [], targetMs, row => row.timeMs, 25, 4).map(({ row, timeMs }) => ({ stage: 'timeline-event', ...summarizeCandidate(row, timeMs, targetMs) })),
          ...nearest(timeline.spectralAttacks ?? [], targetMs, row => row.timeMs, 25, 4).map(({ row, timeMs }) => ({ stage: 'spectral-attack', ...summarizeCandidate(row, timeMs, targetMs) })),
          ...nearest(timeline.envelopes ?? [], targetMs, row => row.timeMs, 25, 4).map(({ row, timeMs }) => ({ stage: 'envelope-attack', ...summarizeCandidate(row, timeMs, targetMs) })),
          ...nearest(timeline.recoveries ?? [], targetMs, row => row.timeMs, 25, 4).map(({ row, timeMs }) => ({ stage: `recovery-${row.recovery ?? 'unknown'}`, ...summarizeCandidate(row, timeMs, targetMs) })),
          ...nearest(timeline.pulseCues ?? [], targetMs, sourceTime, 25, 4).map(({ row, timeMs }) => ({ stage: 'pulse-cue', ...summarizeCandidate(row, timeMs, targetMs) })),
        ].sort((a, b) => Math.abs(a.deltaMs) - Math.abs(b.deltaMs));
        const rawTraceWithin25 = nearest(rawTrace, targetMs, sourceTime, 25, 8)
          .map(({ row, timeMs }) => summarizeCandidate(row, timeMs, targetMs));
        const nearestChart = closest(heads.map(timeMs => ({ timeMs })), targetMs, row => row.timeMs, 120);
        const row = {
          clock,
          targetMs: round(targetMs),
          sharedReference: sharedCounterpartIndex !== undefined,
          sharedPairBothMissed: sharedBothMiss,
          pairedOtherClockMs: sharedCounterpartIndex === undefined ? null : round(clock === 'flux' ? network[sharedCounterpartIndex] : flux[sharedCounterpartIndex]),
          nearestChart,
          referenceNeighborhood,
          rawTraceWithin25,
          rawTraceNearby: nearest(rawTrace, targetMs, sourceTime, 100, 5).map(({ row, timeMs }) => summarizeCandidate(row, timeMs, targetMs)),
          analysisCandidatesWithin25,
          nearestAnalysisEvidence: {
            mainEvent: closest(timeline.events ?? [], targetMs, row => row.timeMs, 100),
            spectralAttack: closest(timeline.spectralAttacks ?? [], targetMs, row => row.timeMs, 100),
            envelopeAttack: closest(timeline.envelopes ?? [], targetMs, row => row.timeMs, 100),
            recovery: closest(timeline.recoveries ?? [], targetMs, row => row.timeMs, 100),
            pulseCue: closest(timeline.pulseCues ?? [], targetMs, sourceTime, 100),
          transient: closest(subdivisionTimeline.transients ?? [], targetMs, row => row.timeMs, 100),
            contrast: closest(timeline.contrasts ?? [], targetMs, row => row.timeMs, 100),
            isolated: closest(timeline.isolated ?? [], targetMs, row => row.timeMs, 100),
          },
          lineageNear25,
          lineageNearby: nearestLineages.map(({ row, timeMs }) => lineageSummary(row, timeMs, targetMs, subdivisionTimeline, textureStats)),
          subdivisionCandidatesNear60,
          clarity3HeadWithin25: oldHeads.some(time => Math.abs(time - targetMs) <= 25),
        };
        const pulseLineage = row.lineageNear25.find(line => line.id?.startsWith('subdivision-'));
        const recoveryLineage = row.lineageNear25.find(line => line.id?.startsWith('masked-'));
        if (pulseLineage) row.pulseRoute = pulseRouteFor(pulseLineage, subdivisionTimeline.pulseCues, heads);
        if (recoveryLineage) row.recoveryRoute = recoveryRouteFor(recoveryLineage, heads, name);
        row.firstMechanism = firstMechanism(row);
        missRows.push(row);
      }
    }
    const mechanismRows = new Map();
    for (const row of missRows) {
      const value = mechanismRows.get(row.firstMechanism) ?? { mechanism: row.firstMechanism, missedReferenceLabels: 0, fluxMisses: 0, networkMisses: 0, jointSharedEvents: 0, unsupportedHeadsWithin80Ms: new Set(), missesWithUnsupportedNeighbor: 0 };
      value.missedReferenceLabels++;
      if (row.clock === 'flux') value.fluxMisses++;
      else value.networkMisses++;
      const nearbyUnsupported = unsupported.filter(time => Math.abs(time - row.targetMs) <= 80);
      if (nearbyUnsupported.length) value.missesWithUnsupportedNeighbor++;
      for (const time of nearbyUnsupported) value.unsupportedHeadsWithin80Ms.add(time);
      mechanismRows.set(row.firstMechanism, value);
    }
    const jointAssigned = new Set();
    for (const row of missRows.filter(item => item.clock === 'flux' && item.sharedPairBothMissed)) {
      const counterpart = row.pairedOtherClockMs;
      const other = missRows.find(item => item.clock === 'network' && item.sharedPairBothMissed && item.targetMs === counterpart);
      if (!other || jointAssigned.has(`${row.targetMs}/${counterpart}`)) continue;
      jointAssigned.add(`${row.targetMs}/${counterpart}`);
      if (row.firstMechanism === other.firstMechanism) {
        const value = mechanismRows.get(row.firstMechanism);
        value.jointSharedEvents++;
      }
    }
    const mechanisms = [...mechanismRows.values()].map(value => ({
      ...value,
      unsupportedHeadsWithin80Ms: value.unsupportedHeadsWithin80Ms.size,
    })).sort((a, b) => a.mechanism.localeCompare(b.mechanism));
    sourceRecord.levels.push({
      difficulty: name,
      chartHeadsInWindow: inWindowHeads.length,
      subdivisionReplay: {
        matchedStoredClarity4Exactly: true,
        addedHeads: subdivisionEdits.filter(edit => edit.subdivision).map(edit => round(edit.note.timeMs)),
      },
      referenceLabels: { flux: localFlux.length, network: localNetwork.length, shared: sharedPairs.filter(([fi, ni]) => flux[fi] >= source.startMs && flux[fi] < source.endMs && network[ni] >= source.startMs && network[ni] < source.endMs).length },
      matches: { shared: sharedMetrics.tally.hit },
      misses: { flux: fluxMissIndices.size, network: networkMissIndices.size, sharedEventsMissedByBoth: sharedMisses.length, unsupportedBaselineHeads: unsupported.length },
      mechanisms,
      missedReferenceDetails: missRows,
    });
  }
  records.push(sourceRecord);
}

const output = {
  experiment: 'V3 clarity-4 failure-mode census',
  sourcesOpened: sources.map(source => source.song === 'volatile-reaction'
    ? { song: source.song, path: 'public/winter/volatile-reaction.mp3', sha256: source.sha256 }
    : { song: source.song, path: source.path, sha256: source.sha256 }),
  reservedAndTransferAudioOpened: false,
  audioOrPcmWritten: false,
  runtimeTestsDefaultsOrRevisionChanged: false,
  tolerancesMs: { chartMatch: 25, commonReferencePairing: 16, unsupportedHead: 40, detailedTraceRadius: 100 },
  method: 'Current traceEvents clarity-4 generation, checked against stored clarity-4. Subdivision replay from stored clarity-3 must reproduce clarity-4. Reference clocks use the existing independent one-to-one matcher.',
  records,
};
const outputPath = join(outDir, 'v3-round3-failure-mode-census.json');
writeFileSync(outputPath, JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({
  output: outputPath,
  rows: records.flatMap(record => record.levels.map(level => ({
    song: record.song,
    difficulty: level.difficulty,
    heads: level.chartHeadsInWindow,
    misses: level.misses,
    mechanisms: level.mechanisms.map(({ mechanism, missedReferenceLabels, jointSharedEvents, unsupportedHeadsWithin80Ms }) => ({ mechanism, missedReferenceLabels, jointSharedEvents, unsupportedHeadsWithin80Ms })),
  }))),
}));
