// Track the locally repeated subdivision, independent of the global BPM.
// The spectral envelope compares frames two hops apart, so place the rise
// midway between them. Capping the weights keeps a loud snare from voting
// for the whole passage on its own.
function localPulse(peaks, center, hop) {
  const strong = peaks.filter(p => p.relative >= 1.32);
  if (strong.length < 10) return;
  const weights = strong.map(p => Math.min(2, p.relative - 1));
  let best = 0, phase, step;
  // 3.75–12.5 Hz, in 0.05 Hz steps. The central 1.6 seconds share one
  // estimate from a 6.4 s window. This is a subdivision, not the song BPM.
  for (let k = 75; k <= 250; k++) {
    const omega = k * Math.PI / 10000;
    let s = 0, c = 0;
    for (let i = 0; i < strong.length; i++) {
      const angle = (strong[i].peakMs - center - hop) * omega;
      s += weights[i] * Math.sin(angle);
      c += weights[i] * Math.cos(angle);
    }
    const power = c * c + s * s;
    if (power > best) {
      best = power;
      phase = Math.atan2(s, c) / omega;
      step = 2 * Math.PI / omega;
    }
  }
  const coherence = Math.sqrt(best) / weights.reduce((a, b) => a + b, 0);
  if (coherence < 2 / 3) return;
  const origin = center + phase;
  const error = t => t - origin - Math.round((t - origin) / step) * step;
  const limit = Math.min(24, 0.2 * step);
  const aligned = strong.filter(p => Math.abs(error(p.peakMs - hop)) <= limit);
  if (aligned.length < 9 || !aligned.some(p => Math.abs(p.peakMs - center) <= 800)) return;
  // A fast sequence from a single singing string can have high phase
  // coherence. Require recurrent low-end attacks (below 320 Hz) as well
  // as higher spectral rises before using it as a backing pulse.
  const bass = aligned.filter(p => p.signature[0] + p.signature[1] >= 40).length;
  if (3 * bass < aligned.length || !aligned.some(p => p.band >= 2)) return;
  // Reject aliases where the proposed subdivision is consistently empty.
  if (!aligned.some(p => peaks.some(q => q.relative >= 1.05 &&
      Math.abs(Math.abs(p.peakMs - q.peakMs) - step) < limit))) return;
  // Retain expressive timing when there is substantial timing scatter.
  const spread = aligned.reduce((sum, p) => sum + Math.abs(error(p.peakMs - hop)), 0) / aligned.length;
  const weight = Math.min(0.8, Math.max(0.2, 1.55 - 0.16 * spread));
  return { error, limit, weight };
}

// Pool positive spectral changes BEFORE the per-band cutoffs. A quieter
// drum transient may be distributed across all three bands. Every proposal
// requires a measured local maximum, even with a perfectly steady pulse.
export function pulseEvidence(peaks, novelty, hop, waveform) {
  if (peaks.length < 10) return [];
  const out = [];
  const [low, mid, high] = novelty;
  const sum = new Float64Array(low.length + 1);
  for (let i = 0; i < low.length; i++) sum[i + 1] = sum[i] + low[i] + mid[i] + high[i];
  const rise = low.map((value, i) => {
    const a = Math.max(0, i - 25), b = Math.min(low.length, i + 26);
    return (value + mid[i] + high[i]) / (0.5 + (sum[b] - sum[a]) / (b - a));
  });
  let left = 0, right = 0;
  for (let center = 800; center < low.length * hop + 800; center += 1600) {
    while (peaks[left]?.peakMs < center - 3200) left++;
    while (peaks[right]?.peakMs < center + 3200) right++;
    const pulse = localPulse(peaks.slice(left, right), center, hop);
    if (!pulse) continue;
    const from = Math.max(3, Math.ceil((center - 800) / hop));
    const end = Math.min(Math.ceil((center + 800) / hop), rise.length - 2);
    for (let i = from; i < end; i++) {
      const level = rise[i];
      if (level < 1.3 || level < rise[i-1] || level <= rise[i+1] ||
          level < rise[i-2] || level <= rise[i+2]) continue;
      const timeMs = (i - 1) * hop;
      const delta = pulse.error(timeMs);
      if (Math.abs(delta) > pulse.limit) continue;
      // Do not replace the sub-frame detector at a clean entrance from silence.
      const pre = Math.floor((timeMs - 24) / waveform.hopMs) * 3;
      const e = waveform.energy;
      if (pre < 0 || Math.max(e[pre], e[pre+1], e[pre+2]) < 0.004) continue;
      const band = high[i] > Math.max(low[i], mid[i]) ? 2 : mid[i] > low[i] ? 1 : 0;
      const targetMs = timeMs - delta * pulse.weight;
      if (targetMs < 0 || targetMs >= (low.length - 1) * hop) continue;
      const strength = Math.min(0.45, level * 0.16);
      out.push({ timeMs, targetMs, level, band, strength, confidence:strength, recovery:'subdivision',
        bandSpread:0, sustainEndMs:targetMs });
    }
  }
  return out;
}

// Work on the selected candidates, before the path, lane and hold searches.
// Read neighbors from the unmodified input. Leave the reusable analysis,
// earlier engine revisions and independently measured holds alone.
export function guidePulse(groups, cues, quiet, eventTrace) {
  const candidates = groups.flat().map(row => ({ row, time:row.e.timeMs }));
  const shifted = new Set();
  let cursor = 0, rest = 0;
  // Phase can jump at a window boundary. Keep both the quiet-range and
  // nearest-neighbor cursors monotone even across those seams.
  for (const cue of cues.slice().sort((a, b) => a.targetMs - b.targetMs)) {
    const t = cue.targetMs;
    while (quiet[rest]?.endMs <= t) rest++;
    if (quiet[rest]?.startMs <= t) continue;
    while (candidates[cursor]?.time < t) cursor++;
    const a = candidates[cursor - 1], b = candidates[cursor];
    const closest = t - (a?.time ?? -Infinity) < (b?.time ?? Infinity) - t ? a : b;
    const distance = Math.abs((closest?.time ?? Infinity) - t);
    let row;
    if (distance <= 36) {
      row = closest.row;
      const e = row.e;
      // A sample-level edge or confident broadband attack is a better clock
      // than the center of a spectral window, especially on isolated plucks.
      if (e.waveformEdge || e.confidence >= 0.45 || e.phraseId !== cue.phraseId || shifted.has(row) || e.trackedSustain || e.tonalHoldEvidence || e.holdEvidence ||
          Math.abs(e.timeMs - cue.timeMs) > 36) continue;
      row.rank += 0.12;
      shifted.add(row);
      if (distance <= 2 || Math.abs(e.timeMs - cue.timeMs) <= 3) continue;
    } else {
      if (distance < 40 || cue.level < 1.8) continue;
      row = { e:cue, rank:0.46, accent:0, rhythm:0.45, arrival:0 };
      groups[cue.phraseId].push(row);
    }
    const trace = eventTrace?.get(row.e);
    row.e = { ...row.e, timeMs:t };
    if (trace) {
      trace.refinedMs = t;
      trace.pulsePeakMs = cue.timeMs;
      trace.decision = 'phrase-spacing-or-path';
      eventTrace.set(row.e, trace);
    }
  }
  for (const group of groups) group.sort((a, b) => a.e.timeMs - b.e.timeMs);
}
