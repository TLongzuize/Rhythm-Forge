import { rfSha256 } from './rf-save.js';

export const RF_RP_VERSION = 'rp-2.0';
export const RF_DIFFICULTY_VERSION = 'unified-1.0';
export const RF_REPLAY_VERSION = 'rf-replay-1';
export const isPackChartId = value => typeof value === 'string' && value.startsWith('rfpack:');
const rpDifficultyCache = new WeakMap();
const boundRp = (value, low, high) => Math.min(high, Math.max(low, value));
const roundRp = value => Math.round(value * 100) / 100;
const ratioRp = (value, total) => total > 0 ? boundRp(value / total, 0, 1) : 0;

export function unifiedDifficulty(chart) {
  if (rpDifficultyCache.has(chart)) return rpDifficultyCache.get(chart);
  const durationMs = Number(chart?.metadata?.audioDurationMs) || 0;
  const notes = chart?.notes || [];
  const bins = new Float32Array(Math.ceil(Math.min(durationMs, 7_200_000) / 1000) || 1);
  const previousLane = [-Infinity, -Infinity, -Infinity, -Infinity];
  const holdEnd = [-Infinity, -Infinity, -Infinity, -Infinity];
  const handCounts = [0, 0];
  let chord = 0, jacks = 0, recovery = 0, holds = 0, transitions = 0, rhythmic = 0;
  let stream = 0, currentStream = 0, previousTime = -Infinity, previousInterval = 0, priorMask = 0, groupMask = 0;
  for (const note of notes) {
    const time = note.timeMs, lane = note.lane;
    const bin = Math.floor(time / 1000);
    if (bin >= 0 && bin < bins.length) bins[bin]++;
    handCounts[lane < 2 ? 0 : 1]++;
    const laneInterval = time - previousLane[lane];
    if (laneInterval < 250) jacks += 1 - laneInterval / 250;
    if (laneInterval < 180) recovery += 1 - laneInterval / 180;
    previousLane[lane] = time;
    if (note.type === 'hold') {
      holds += 1 + Math.min(1, (note.endTimeMs - time) / 1000);
      holdEnd[lane] = note.endTimeMs;
    } else if (holdEnd[lane ^ 1] > time) holds += .3;
    if (time === previousTime) { chord++; groupMask |= 1 << lane; }
    else {
      if (priorMask && groupMask && priorMask !== groupMask &&
          ((priorMask & (priorMask - 1)) || (groupMask & (groupMask - 1)))) transitions++;
      priorMask = groupMask;
      groupMask = 1 << lane;
      const interval = time - previousTime;
      currentStream = interval < 260 ? currentStream + 1 : 0;
      stream = Math.max(stream, currentStream);
      if (previousInterval > 0 && previousInterval < 600 && interval < 600) {
        rhythmic += Math.min(1, Math.abs(Math.log2(interval / previousInterval)));
      }
      previousInterval = interval;
      previousTime = time;
    }
  }
  let peak = 0, burstSeconds = 0, sustainedRate = 0;
  const mean = notes.length / Math.max(1, durationMs / 1000);
  for (let i = 0; i < bins.length; i++) {
    const window = (bins[i] + (bins[i - 1] || 0)) / 2;
    peak = Math.max(peak, window);
    if (window >= Math.max(5, mean * 1.35)) burstSeconds++;
    sustainedRate += Math.min(window, 16);
  }
  sustainedRate /= bins.length;
  const size = Math.max(1, notes.length);
  const shape = {
    averageNps: roundRp(mean), peakNps: roundRp(peak), burstSeconds, streamLength: stream,
    chordRatio: roundRp(chord / size), jackWork: roundRp(jacks / size),
    shortRecovery: roundRp(recovery / size),
    handImbalance: roundRp(Math.abs(handCounts[0] - handCounts[1]) / size),
    rhythmVariation: roundRp(rhythmic / size), holdWork: roundRp(holds / size),
    transitions: roundRp(transitions / size), sustainedNps: roundRp(sustainedRate),
  };
  const continuous = .55 * mean + .22 * Math.min(peak, mean * 2 + 4) + .23 * sustainedRate;
  const technical = boundRp(1 + .32 * shape.chordRatio + .38 * shape.jackWork + .2 * shape.shortRecovery +
    .12 * shape.handImbalance + .12 * shape.rhythmVariation + .18 * shape.holdWork +
    .18 * shape.transitions + .06 * Math.min(1, stream / 24) + .04 * Math.min(1, burstSeconds / 20), 1, 1.85);
  const rating = notes.length ? roundRp(boundRp(.42 * continuous ** .88 * technical, .1, 20)) : 0;
  const result = Object.freeze({ version: RF_DIFFICULTY_VERSION, rating, durationMs, objects: notes.length, ...shape });
  rpDifficultyCache.set(chart, result);
  return result;
}

export function rankedPlayEligibility({ difficulty, completed = true, failed, practice, autoplay, replay, trainer,
  noFail, failSaved = false, rate = 1, modifiers = [], chartValid = true, chartId } = {}) {
  if (isPackChartId(chartId)) return { eligible: false, reason: 'Community content · Unranked' };
  if (!completed || failed) return { eligible: false, reason: 'Incomplete play' };
  if (practice || autoplay || replay || trainer) return { eligible: false, reason: 'Training or playback mode' };
  if ((noFail && failSaved) || rate !== 1) return { eligible: false, reason: 'No Fail or changed playback rate' };
  if (modifiers.some(modifier => !['mirror', 'hidden', 'sudden'].includes(modifier))) return { eligible: false, reason: 'Unsupported modifier' };
  if (!chartValid || !difficulty || difficulty.durationMs < 20_000 || difficulty.objects < 25 || !difficulty.rating) {
    return { eligible: false, reason: 'Chart is invalid or too short for ranked RP' };
  }
  return { eligible: true, reason: '' };
}

export function calculatePlayRp({ difficulty, accuracy, maxCombo, totalObjects, meanAbsoluteErrorMs, eligible }) {
  if (!eligible || !difficulty?.rating || !Number.isFinite(accuracy) || !Number.isFinite(totalObjects) || totalObjects < 1) return null;
  const accuracyFactor = boundRp(accuracy / 100, 0, 1) ** 4;
  const execution = .88 + .12 * ratioRp(maxCombo, totalObjects);
  const precision = Number.isFinite(meanAbsoluteErrorMs)
    ? .94 + .06 * (1 - boundRp(meanAbsoluteErrorMs / 70, 0, 1))
    : .94;
  const reliability = .7 + .3 * Math.min(1, Math.sqrt(totalObjects / 110), Math.sqrt(difficulty.durationMs / 45_000));
  return roundRp(18 * difficulty.rating ** 1.18 * accuracyFactor * execution * precision * reliability);
}

export function projectLiveRp(input, judgedObjects, currentCombo) {
  if (!input.eligible || !Number.isFinite(judgedObjects) || judgedObjects <= 0) return null;
  const completion = ratioRp(judgedObjects, input.totalObjects);
  const remaining = Math.max(0, input.totalObjects - judgedObjects);
  return {
    value: calculatePlayRp({ ...input, maxCombo: Math.max(input.maxCombo, currentCombo + remaining) }),
    completion,
  };
}

export async function hashRfChart(chart) {
  return rfSha256(JSON.stringify([
    chart.metadata.audioDurationMs,
    chart.notes.map(note => [note.timeMs, note.lane, note.type, note.endTimeMs ?? null]),
  ]));
}

export function rfSongGroup({ audioHash, generator, metadata }) {
  if (audioHash) return 'audio:' + audioHash;
  if (generator?.sourceFingerprint) return 'source:' + generator.sourceFingerprint;
  const title = String(metadata?.title || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 100);
  return 'metadata:' + title + ':' + Math.round((metadata?.audioDurationMs || 0) / 5000);
}

export function rankedBestPlays(records, limit = 50) {
  const best = new Map();
  for (const record of records) {
    if (isPackChartId(record.chartId) || record.rpVersion !== RF_RP_VERSION || !record.ranked || !Number.isFinite(record.rp) || !record.songGroup) continue;
    const previous = best.get(record.songGroup);
    if (!previous || record.rp > previous.rp || (record.rp === previous.rp && record.id < previous.id)) {
      best.set(record.songGroup, record);
    }
  }
  return [...best.values()].sort((a, b) => b.rp - a.rp || a.id.localeCompare(b.id)).slice(0, limit);
}

export function totalRfPoints(records) {
  return roundRp(rankedBestPlays(records).reduce((sum, record, index) => sum + record.rp * .95 ** index, 0));
}

export function masteryForPlay({ accuracy, maxCombo, totalObjects, completed, failed, practice, autoplay }) {
  if (!completed || failed || practice || autoplay || !totalObjects) return null;
  const combo = ratioRp(maxCombo, totalObjects);
  if (accuracy >= 99.4 && combo >= .98) return 'Master';
  if (accuracy >= 97 && combo >= .9) return 'Diamond';
  if (accuracy >= 92 && combo >= .75) return 'Gold';
  if (accuracy >= 85 && combo >= .5) return 'Silver';
  if (accuracy >= 70 && combo >= .25) return 'Bronze';
  return null;
}
