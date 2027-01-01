import { clarifyStrikes, lockStrikes, recoverStrikes, recoverSubdivisions, refineStrikes } from './strike.js';
import { recoverAccents } from './groove.js';
import { interpretTimeline } from './timeline.js';
import { composeV3, addV3DensityDetail, prepareV3Composition, technicalRhythm,
  V3_COMPOSITION_REVISION, V3_PHRASE_REVISION, V3_SPECTRAL_REVISION, V3_CONTOUR_REVISION, V3_RECOVERY_REVISION, V3_PULSE_REVISION, V3_LINE_REVISION, V3_GROOVE_REVISION, V3_PROFILES } from './composer.js';
import { assessV3, layoutUtility, measureV3Workload, phraseLayoutUtility, rateV3Difficulty } from './quality.js';
import { effortBudget, V3_POLICY_REVISION } from './effort.js';
import { arrangeV3Technical } from './arrangement.js';

const V3_ACCENT_REVISION = 'accent-1';
const V3_FULL_STRIKE_REVISION = 'strike-1';
export const V3_STRIKE_REVISION = 'strike-2';
export const V3_REPRISE_REVISION = 'reprise-1';
export const V3_FOCUS_REVISION = 'focus-1';
export const V3_CLARITY_REVISION = 'clarity-1';
const V3_SHORT_REVISION = 'clarity-2';
const V3_REFINED_REVISION = 'clarity-3';
const V3_SUBDIVISION_REVISION = 'clarity-4';
export const V3_ENGINE_REVISION = V3_SUBDIVISION_REVISION;
export const V3_COMPOSITION_REVISIONS = [
  'event-1', 'articulation-1', 'articulation-2', 'articulation-3',
  V3_COMPOSITION_REVISION, 'context-1', V3_PHRASE_REVISION, V3_SPECTRAL_REVISION,
  V3_CONTOUR_REVISION, V3_RECOVERY_REVISION, V3_PULSE_REVISION, V3_LINE_REVISION,
  V3_GROOVE_REVISION, V3_ACCENT_REVISION, V3_FULL_STRIKE_REVISION, V3_STRIKE_REVISION,
  V3_REPRISE_REVISION, V3_FOCUS_REVISION, V3_CLARITY_REVISION, V3_SHORT_REVISION,
  V3_REFINED_REVISION, V3_SUBDIVISION_REVISION
];

export function generateV3(timeline, title, opts = {}) {
  const {
    difficulty = 'normal',
    effort,
    mode = 'balanced',
    seed = 1337,
    resourceClass = 'standard'
  } = opts;
  const compositionRevision = opts.compositionRevision ??
    (effort === undefined ? V3_ENGINE_REVISION : 'event-1');
  if (!V3_COMPOSITION_REVISIONS.includes(compositionRevision))
    throw Error('Unknown V3 composition revision.');
  const subdivisions = compositionRevision === V3_SUBDIVISION_REVISION;
  const refined = subdivisions || compositionRevision === V3_REFINED_REVISION;
  const shortAttacks = refined || compositionRevision === V3_SHORT_REVISION;
  const clarity = shortAttacks || compositionRevision === V3_CLARITY_REVISION;
  const focus = clarity || compositionRevision === V3_FOCUS_REVISION;
  const reprise = focus || compositionRevision === V3_REPRISE_REVISION;
  const bounded = reprise || compositionRevision === V3_STRIKE_REVISION;
  const strike = bounded || compositionRevision === V3_FULL_STRIKE_REVISION;
  const accent = strike || compositionRevision === V3_ACCENT_REVISION;
  const lines = accent || compositionRevision === V3_LINE_REVISION || compositionRevision === V3_GROOVE_REVISION;
  const pulsePlan = lines || compositionRevision === V3_PULSE_REVISION;
  const recovery = pulsePlan || compositionRevision === V3_RECOVERY_REVISION;
  const sourceEvents = opts.traceEvents ? [
    ...timeline.events, ...(timeline.spectralAttacks ?? []), ...(timeline.envelopes ?? []),
    ...(recovery ? timeline.recoveries ?? [] : []), ...(pulsePlan ? timeline.pulseCues ?? [] : []),
    ...(lines ? timeline.lines?.cues ?? [] : [])
  ] : null;
  const contextual = compositionRevision === 'context-1';
  const spectral = recovery || compositionRevision === V3_CONTOUR_REVISION || compositionRevision === V3_SPECTRAL_REVISION;
  const phraseRevision = spectral || compositionRevision === V3_PHRASE_REVISION;
  const phrasePlan = phraseRevision && mode !== 'beat' && mode !== 'relax';
  if (phrasePlan && (difficulty === 'hard' || difficulty === 'expert') && (timeline.spectralAttacks?.length || timeline.envelopes?.length))
    timeline = { ...timeline, events: [...timeline.events, ...(timeline.spectralAttacks ?? []),
      ...(spectral ? timeline.envelopes ?? [] : [])].sort((a, b) => a.timeMs - b.timeMs) };
  if (lines && timeline.lines?.sustained?.length) {
    const outsideBends = events => {
      let i = 0;
      const spans = timeline.lines.sustained;
      return events?.filter(e => {
        while (spans[i]?.endMs <= e.timeMs) i++;
        return !(spans[i]?.startMs <= e.timeMs);
      });
    };
    timeline = { ...timeline, events:outsideBends(timeline.events),
      transients:outsideBends(timeline.transients), recoveries:outsideBends(timeline.recoveries), pulseCues:outsideBends(timeline.pulseCues),
      lines:{ ...timeline.lines, cues:outsideBends(timeline.lines.cues) } };
  }
  const coreRevision = contextual || phraseRevision && !phrasePlan
    ? V3_COMPOSITION_REVISION : accent ? V3_GROOVE_REVISION : compositionRevision;
  const densityScale = Math.max(0.55, Math.min(1.45, opts.densityScale ?? 1));
  const addDetail = effort === undefined && densityScale > 1 && (difficulty === 'hard' || difficulty === 'expert');
  const favorAttacks = focus && densityScale >= 1 && (opts.minConfidence ?? 0.1) === 0.1 &&
    (mode === 'balanced' || mode === 'technical') && (difficulty === 'hard' || difficulty === 'expert');
  const coreOptions = {
    ...opts, difficulty, mode, compositionRevision: coreRevision,
    densityScale: addDetail ? 1 : densityScale, favorAttacks, shortAttacks
  };
  // Keep the established fingering search stable. A better release estimate
  // can change a local grip without choosing a different song-wide layout.
  const searchOptions = compositionRevision === 'articulation-3'
    ? { ...coreOptions, compositionRevision: 'articulation-2' } : coreOptions;
  const budget = effortBudget(effort, timeline.events.length, resourceClass);
  const profile = V3_PROFILES[difficulty];
  const start = performance.now();
  const rhythmEvidence = difficulty === 'hard' || difficulty === 'expert'
    ? technicalRhythm(timeline.events, opts.minConfidence ?? 0.1) : undefined;
  const plan = phrasePlan ? prepareV3Composition(timeline, searchOptions, rhythmEvidence) : undefined;
  let best,
    utility = -Infinity,
    tried = 0,
    stale = 0;
  while (tried < budget.limit && stale < budget.patience) {
    const variation = tried++;
    const intent = coreRevision === V3_COMPOSITION_REVISION || phrasePlan ? { rapidJacks: 0, rollSteps: 0 } : undefined;
    const notes = composeV3(timeline, searchOptions, variation, rhythmEvidence, intent, plan);
    const report = assessV3(notes, timeline, profile);
    const workload = phrasePlan ? measureV3Workload(notes, profile) : undefined;
    const score = workload ? phraseLayoutUtility(report, intent, workload, timeline.durationMs) : layoutUtility(report, intent);
    if (score > utility + 1e-8) {
      best = { notes, report, variation, intent, workload };
      utility = score;
      stale = 0;
    } else stale++;
    if (notes.length < 2) break;
  }
  if (!best) throw Error('V3 found no collision-free layout.');
  const { tempoMap, durationMs } = timeline;
  const core = searchOptions === coreOptions ? best.notes :
    composeV3(timeline, coreOptions, best.variation, rhythmEvidence);
  const arranged = contextual ? arrangeV3Technical(core, timeline, coreOptions, profile) : { notes: core };
  // Accent decisions are local to the winning layout. Density above 1×
  // extends that same chart and cannot remove a recovered entrance.
  const edits = accent && sourceEvents ? [] : undefined;
  const recovered = accent ? recoverAccents(timeline, arranged.notes, coreOptions, edits) : arranged.notes;
  const locked = strike ? lockStrikes(timeline, recovered, coreOptions, edits, bounded ? 12 : 42) : recovered;
  const restored = reprise ? recoverStrikes(timeline, locked, coreOptions, edits) : locked;
  const voiced = clarity ? clarifyStrikes(timeline, restored, coreOptions, edits) : restored;
  const aligned = refined ? refineStrikes(timeline, voiced, coreOptions, edits) : voiced;
  const base = subdivisions ? recoverSubdivisions(timeline, aligned, coreOptions, edits) : aligned;
  const notes = addDetail
    ? addV3DensityDetail(timeline, base, {...opts, difficulty, mode, densityScale}, rhythmEvidence) : base;
  const report = notes === best.notes ? best.report : assessV3(notes, timeline, profile);
  const workload = notes === best.notes ? best.workload : phrasePlan ? measureV3Workload(notes, profile) : undefined;
  // Identify the actual layout as well as its difficulty.
  let hash = 2166136261;
  for (const n of notes)
    for (const v of [n.timeMs, n.lane, n.endTimeMs || 0]) hash = Math.imul(hash ^ v, 16777619);
  for (const ch of title || 'Untitled track') hash = Math.imul(hash ^ ch.codePointAt(0), 16777619);
  let lineage;
  if (sourceEvents) {
    const eventTrace = new Map(sourceEvents.map(e => [e, {
      voice:e.voice, envelope:e.envelope, persistentPair:e.persistentPair,
      id:(e.recovery ? e.recovery+'-' : e.envelopeOnly ? 'envelope-' : e.spectralOnly ? 'spectral-' : 'broad-') + e.timeMs.toFixed(4),
      sourceMs:e.timeMs, refinedMs:e.timeMs, confidence:e.confidence, strength:e.strength, band:e.band,
      bandSpread:e.bandSpread, components:e.components, coattack:e.coattack, spectralRise:e.spectralRise,
      pulse:e.pulse, subdivisionError:e.subdivisionError, phrase:e.phraseId, slot:e.slot,
      decision:'difficulty-or-mode'
    }]));
    // Trace the winning layout only. Tracing never influences the search.
    const tracedOptions = { ...coreOptions, eventTrace };
    const tracedPlan = prepareV3Composition(timeline, tracedOptions, rhythmEvidence);
    composeV3(timeline, tracedOptions, best.variation, rhythmEvidence, undefined, tracedPlan);
    const byTime = new Map();
    for (const note of notes) {
      if (!byTime.has(note.timeMs)) byTime.set(note.timeMs, []);
      byTime.get(note.timeMs).push(note);
    }
    const displaced = new Map();
    for (const { note, drop, strike: shifted, inserted, contrast, subdivision } of edits ?? []) {
      for (const prior of drop) displaced.set(prior.timeMs, shifted ? 'retimed' : 'replaced-by-accent');
      eventTrace.set(note, {
        id: (subdivision ? 'subdivision-' : contrast ? 'clarity-' : inserted ? 'reprise-' : shifted ? 'strike-' : 'accent-') + note.timeMs,
        sourceMs: shifted ? drop[0].timeMs : note.timeMs, refinedMs: note.timeMs,
        decision: 'selected', replacedTimes: drop.map(n => n.timeMs), plannedWidth: shifted ? drop.length : 1
      });
    }
    lineage = [...new Set(eventTrace.values())].map(row => {
      const final = byTime.get(Math.round(row.refinedMs)) ?? [];
      if (!final.length && displaced.has(Math.round(row.refinedMs)) && row.decision === 'selected')
        row.decision = displaced.get(Math.round(row.refinedMs));
      if (final.length && row.decision !== 'selected') row.decision = 'optional-detail-or-arrangement';
      if (final.length && row.plannedWidth > final.length) row.chordDecision = 'displaced-for-hold';
      return { ...row, finalMs:final[0]?.timeMs ?? null, timingAdjustmentMs:final.length ?
        final[0].timeMs - row.refinedMs : null, final };
    }).sort((a, b) => a.refinedMs - b.refinedMs);
  }
  const chart = {
    schemaVersion: 1,
    chartId: `rf3-${(hash >>> 0).toString(16)}-${Math.round(durationMs)}-${difficulty}`,
    metadata: {
      title: title || 'Untitled track',
      difficulty,
      audioDurationMs: Math.max(1, Math.round(durationMs)),
      bpm: tempoMap.globalBpm,
      offsetMs: Math.round(tempoMap.firstBeatMs),
      difficultyRating: spectral ? rateV3Difficulty(notes,durationMs) : Math.min(10, Math.max(0.5, report.counts.nps * 0.66 + report.estimates.strainPerHead))
    },
    generator: {
      engine: 'rf-v3',
      name: 'RF Generator V3',
      version: '3.0.0-experimental',
      ...(timeline.analysisGain ? {analysisGain:timeline.analysisGain} : {}),
      seed,
      mode,
      ...(effort === undefined ? {
        policyRevision: V3_POLICY_REVISION,
        ...(compositionRevision !== 'event-1' ? { compositionRevision } : {}),
        ...(addDetail ? {densityRevision: 'optional-detail-1'} : {}),
        generationOptions: {
          densityScale,
          minConfidence: opts.minConfidence ?? 0.1,
          ...(Number.isFinite(opts.bpmOverride) ? { bpmOverride: opts.bpmOverride } : {}),
          ...(Number.isFinite(opts.offsetOverrideMs) ? { offsetOverrideMs: opts.offsetOverrideMs } : {})
        }
      } : { effort, ...(compositionRevision !== 'event-1' ? { compositionRevision } : {}) }),
      resourceClass,
      tempoMap,
      sections: timeline.sections,
      downbeat: timeline.downbeat,
      layoutCandidates: tried
    },
    notes
  };
  return {
    chart,
    diagnostics: {
      ...(lineage ? { lineage } : {}),
      generationMs: performance.now() - start,
      candidates: tried,
      optimizationPasses: tried - 1,
      utility: notes === best.notes ? utility : workload
        ? phraseLayoutUtility(report, best.intent, workload, durationMs) : layoutUtility(report, best.intent),
      ...(workload ? { workload } : {}),
      ...(best.intent ? { patternIntent: best.intent } : {}),
      ...(arranged.technique ? { contextualTechnique: arranged.technique } : {}),
      report
    }
  };
}

export function generateV3Set(analysis, title, opts = {}, onProgress = () => {}) {
  const timeline = interpretTimeline(analysis, opts);
  const difficulties = opts.difficulty ? [opts.difficulty] : ['easy', 'normal', 'hard', 'expert'];
  return difficulties.map((difficulty, i) => {
    const seed = (opts.seed ?? 1337) + ['easy', 'normal', 'hard', 'expert'].indexOf(difficulty) * 7919;
    const result = generateV3(timeline, title, { ...opts, difficulty, seed });
    onProgress((i + 1) / difficulties.length);
    return result;
  });
}
