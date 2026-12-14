// The 16 ms comparison in sustain.js suppresses vibrato, but can identify
// the rise of a whole chord rather than the strike inside it. Compare
// successive 8 ms frames as a second clock. No extra FFT or stored spectra.
export function transientRise(after, prior) {
  let sum = 0;
  for (let k = 1; k < after.length; k++) {
    if (after[k] > prior[k])
      sum += Math.log((1 + 800 * Math.sqrt(after[k])) / (1 + 800 * Math.sqrt(prior[k])));
  }
  return sum;
}

export function transientPeaks(rise, hop) {
  const out = [];
  for (let i = 6; i < rise.length - 6; i++) {
    const level = rise[i];
    if (level < 12 || level < rise[i - 1] || level <= rise[i + 1]) continue;
    let peak = true;
    for (let k = 2; k <= 5; k++) if (rise[i - k] > level || rise[i + k] >= level) peak = false;
    if (!peak) continue;
    const sample = rise.slice(Math.max(i - 32, 2), i + 33).sort();
    const floor = sample[sample.length >> 1] + 0.25;
    // This clock is for mixed sound with a continuous background. Leave
    // clean entrances and quieter solo voices to the existing detectors.
    if (floor < 8 || level < 1.5 * floor) continue;
    const fraction = (0.5 * (rise[i - 1] - rise[i + 1])) / (rise[i - 1] + rise[i + 1] - 2 * level);
    out.push({ timeMs: (i - 0.5 + fraction) * hop, height: level / floor });
  }
  return out;
}

// Only re-time existing candidates. Never turn an empty grid slot into
// a note. Keep the original neighbours fixed across the whole pass.
export function guideTransients(groups, peaks, pulseCues, quiet, trace) {
  if (!peaks?.length || !pulseCues?.length) return;
  const rows = groups
    .flat()
    .map((row) => ({ row, time: row.e.timeMs }))
    .sort((a, b) => a.time - b.time);
  const pulse = pulseCues.map((c) => c.targetMs).sort((a, b) => a - b);
  let nearest = 0,
    cursor = 0,
    rest = 0;
  for (const { timeMs: t, height } of peaks) {
    while (quiet[rest]?.endMs <= t) rest++;
    if (quiet[rest]?.startMs <= t) continue;
    while (pulse[nearest] < t) nearest++;
    const error = Math.min(t - (pulse[nearest - 1] ?? -Infinity), (pulse[nearest] ?? Infinity) - t);
    if (error > 240) continue;
    // In a fast run the shift could steal an adjacent subdivision.
    // Require greater contrast there and for unsupported offbeats.
    const supported = error < 16;
    const fast = nearest >= 2 && nearest + 1 < pulse.length && pulse[nearest + 1] - pulse[nearest - 2] < 380;
    if ((!supported && height < 1.7) || (fast && height < 1.75)) continue;
    while (rows[cursor]?.time < t) cursor++;
    const a = rows[cursor - 1],
      b = rows[cursor];
    const match = t - (a?.time ?? -Infinity) < (b?.time ?? Infinity) - t ? a : b;
    if (!match) continue;
    const { row, time } = match;
    const delta = Math.abs(time - t);
    const e = row.e;
    if (
      delta <= 8 ||
      delta > 44 ||
      e.timeMs !== time ||
      // With a clear waveform edge, a short FFT can hear the start of a
      // pluck almost a hop too early because the window straddles it.
      (e.waveformEdge && e.confidence >= 0.6) ||
      e.trackedSustain ||
      e.tonalHoldEvidence ||
      e.holdEvidence
    )
      continue;
    if (!supported && pulse.slice(Math.max(0, nearest - 2), nearest + 2).some((p) => Math.abs(p - time) < 18))
      continue;
    row.rank += 0.2;
    row.e = { ...e, timeMs: t };
    const record = trace?.get(e);
    if (record) {
      record.transientFromMs = time;
      record.rank = row.rank;
      record.refinedMs = t;
      trace.set(row.e, record);
    }
  }
  for (const group of groups) group.sort((a, b) => a.e.timeMs - b.e.timeMs);
}
