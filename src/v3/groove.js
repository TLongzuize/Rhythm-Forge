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

// A short attack can be obscured by a louder neighbour in the RMS
// detector. Require a distinct entrance *and* a clean decay on both
// existing curves. The 16 ms comparison can crest one frame later.
function shortAttack(rise, contrast, i) {
  let j = i;
  for (let k = i - 1; k <= i + 2; k++) if (contrast[k] > contrast[j]) j = k;
  if (j < i || j > i + 1 || contrast[j] < 10) return false;
  for (let k = 2; k <= 5; k++) {
    if (rise[i] < 1.4 * rise[i - k] || rise[i] < 1.5 * rise[i + k] ||
        contrast[j] < 1.4 * contrast[j - k] || contrast[j] < 2 * contrast[j + k])
      return false;
  }
  const left = Math.max(2, j - 32), right = Math.min(contrast.length, j + 33);
  let sum = 0;
  for (let k = left; k < right; k++) sum += contrast[k];
  return contrast[j] >= 2 * sum / (right - left);
}

export function transientPeaks(rise, hop, isolated, contrast) {
  const out = [];
  for (let i = 6; i < rise.length - 6; i++) {
    const level = rise[i];
    if (level < 12 || level < rise[i - 1] || level <= rise[i + 1]) continue;
    let peak = true;
    for (let k = 2; k <= 5; k++) if (rise[i - k] > level || rise[i + k] >= level) peak = false;
    if (!peak) continue;
    const sample = rise.slice(Math.max(i - 32, 2), i + 33).sort();
    const floor = sample[sample.length >> 1] + 0.25;
    // A real strike needs a quiet shoulder before it, even when its
    // overall level looks impressive. Skip the adjacent FFT frame on
    // each side because its window overlaps the strike itself.
    const fraction = (0.5 * (rise[i - 1] - rise[i + 1])) / (rise[i - 1] + rise[i + 1] - 2 * level);
    const timeMs = (i - 0.5 + fraction) * hop;
    if (isolated && floor >= 3 && level >= 1.65 * floor) {
      let before = 0,
        after = 0;
      for (let k = 2; k <= 5; k++) {
        before = Math.max(before, rise[i - k]);
        after = Math.max(after, rise[i + k]);
      }
      if (level >= 1.6 * before) isolated.push({ timeMs, cleanTail: level >= 1.6 * after });
    }
    // This clock is for mixed sound with a continuous background. Leave
    // clean entrances and quieter solo voices to the existing detectors.
    if (floor < 8 || level < 1.5 * floor) continue;
    const attack = { timeMs, height: level / floor };
    if (contrast && shortAttack(rise, contrast, i)) attack.short = true;
    out.push(attack);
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

// After the layout search, recover a missed attack only where a second
// detector agrees with the short FFT. Preserve all unrelated fingers.
// Edits are at least one second apart, so the original layout determines
// every local constraint and no rolling second can gain two presses.
export function recoverAccents(timeline, notes, options, edits) {
  const hard = options.difficulty === 'hard';
  if (
    (!hard && options.difficulty !== 'expert') ||
    !['technical', 'balanced'].includes(options.mode) ||
    (options.densityScale ?? 1) < 1 ||
    (options.minConfidence ?? 0.1) !== 0.1 ||
    !timeline.transients?.length ||
    !notes.length
  )
    return notes;
  const lowerBound = (items, t) => {
    let lo = 0,
      hi = items.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (items[mid].timeMs < t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const nearest = (items, t) => {
    const i = lowerBound(items, t);
    return t - (items[i - 1]?.timeMs ?? -Infinity) < (items[i]?.timeMs ?? Infinity) - t
      ? items[i - 1]
      : items[i];
  };
  const pulse = (timeline.pulseCues ?? [])
    .map((c) => ({ timeMs: c.targetMs, level: c.level }))
    .sort((a, b) => a.timeMs - b.timeMs);
  const peaks = timeline.transients;
  const candidates = [];
  let rest = 0;
  const canMove = (note, t, height) => {
    if (note.type !== 'tap' || Math.abs(t - note.timeMs) > 60) return false;
    // A clean waveform edge is more specific than either FFT window.
    const events = timeline.events ?? [];
    for (let i = lowerBound(events, note.timeMs - 8); events[i]?.timeMs <= note.timeMs + 8; i++) {
      if (events[i].waveformEdge && events[i].confidence >= 0.5) return false;
    }
    const older = nearest(peaks, note.timeMs);
    const prior = nearest(pulse, note.timeMs);
    if (Math.abs(older.timeMs - note.timeMs) <= 20 && older.height * 1.35 >= height) return false;
    return Math.abs(prior.timeMs - note.timeMs) > 16;
  };
  for (const { timeMs, height } of peaks) {
    const t = Math.round(timeMs);
    if (height < 1.65 || t < 80 || t >= timeline.durationMs - 80) continue;
    const p = nearest(pulse, t),
      e = nearest(timeline.envelopes ?? [], t);
    const backing = p && Math.abs(p.timeMs - t) <= 12 && p.level >= 1.55;
    const impact = e && Math.abs(e.timeMs - t) <= 8 && e.confidence >= 0.2 && height >= 2;
    if (!backing && !impact) continue;
    const i = lowerBound(notes, t),
      prev = notes[i - 1],
      next = notes[i];
    if (!prev || !next || next.timeMs - prev.timeMs >= 600) continue;
    while (timeline.quietRanges?.[rest]?.endMs <= prev.timeMs) rest++;
    if (timeline.quietRanges?.[rest]?.startMs <= next.timeMs) continue;
    const left = t - prev.timeMs,
      right = next.timeMs - t;
    const gap = hard ? 80 : 65;
    const dt = Math.min(left, right);
    if (Math.max(left, right) > (backing ? 420 : 225) || dt < 28) continue;
    // Collect conflicting taps. In a strong flam the previous search
    // can land on both sides of the attack without playing the attack.
    const start = lowerBound(notes, t - gap + 1);
    const stop = lowerBound(notes, t + gap);
    const drop = notes.slice(start, stop);
    if (drop.length) {
      if (
        !start ||
        stop === notes.length ||
        t - notes[start - 1].timeMs >= 600 ||
        notes[stop].timeMs - t >= 600
      )
        continue;
      if (!backing || p.level < 2 || height < 1.85 || drop.length > 2) continue;
      if (drop.length === 2 && (p.level < 4 || height < 2.25 || drop[0].timeMs >= t || drop[1].timeMs <= t))
        continue;
      if (!drop.every((n) => canMove(n, t, height))) continue;
    }
    candidates.push({ timeMs: t, drop, score: height + (backing ? Math.min(p.level, 4) * 0.2 : 0) });
  }
  if (!candidates.length) return notes;
  const lanes = [0, 1, 2, 3].map((lane) => notes.filter((n) => n.lane === lane));
  const chosen = [],
    dropped = new Set();
  for (const { timeMs: t, drop } of candidates.sort((a, b) => b.score - a.score || a.timeMs - b.timeMs)) {
    const at = lowerBound(chosen, t);
    if (t - (chosen[at - 1]?.timeMs ?? -Infinity) < 1000 || (chosen[at]?.timeMs ?? Infinity) - t < 1000)
      continue;
    let lane = -1,
      best = -1;
    const free = lanes.map((keys) => {
      const k = lowerBound(keys, t);
      const before = keys[drop.includes(keys[k - 1]) ? k - 2 : k - 1];
      const after = keys[drop.includes(keys[k]) ? k + 1 : k];
      return Math.min(
        t - (before?.endTimeMs ?? before?.timeMs ?? -Infinity),
        (after?.timeMs ?? Infinity) - t
      );
    });
    for (let key = 0; key < 4; key++) {
      const other = free[key ^ 1];
      if (free[key] < (hard ? 225 : 201) || other < (hard ? 95 : 80)) continue;
      const score =
        Math.min(other, 220) + 0.5 * Math.min(free[key], 400) + (drop.some((n) => n.lane === key) ? 80 : 0);
      if (score > best) {
        best = score;
        lane = key;
      }
    }
    if (lane < 0) continue;
    const around = notes
      .slice(lowerBound(notes, t - 1000), lowerBound(notes, t + 1001))
      .filter((n) => !drop.includes(n));
    // Include edits on the exact endpoints of the closed validation window.
    for (const other of [chosen[at - 1], chosen[at]]) {
      if (other && Math.abs(other.timeMs - t) === 1000) around.push(other);
    }
    around.sort((a, b) => a.timeMs - b.timeMs);
    if (around.some((n, i) => i >= 17 && Math.max(n.timeMs, t) - Math.min(around[i - 17].timeMs, t) <= 1000))
      continue;
    for (const n of drop) dropped.add(n);
    const note = { id: drop[0]?.id ?? 'v3-accent-' + t, timeMs: t, lane, type: 'tap' };
    chosen.splice(at, 0, note);
    edits?.push({ note, drop });
  }
  return !chosen.length
    ? notes
    : [...notes.filter((n) => !dropped.has(n)), ...chosen].sort((a, b) => a.timeMs - b.timeMs);
}

// Reuse the short spectrum's 16 ms comparison. Only count energy that
// survives a one-bin frequency shift of the older sound. This suppresses
// vibrato that can look like a fresh attack in the single-bin 8 ms rise.
export function contrastPeaks(curve, hop) {
  const out = [];
  for (let i = 8; i < curve.length - 8; i++) {
    const level = curve[i];
    if (level < 10 || level <= curve[i - 1] || level < curve[i + 1]) continue;
    let shoulder = 0,
      tail = 0;
    for (let j = 2; j <= 5; j++) {
      shoulder = Math.max(shoulder, curve[i - j]);
      tail = Math.max(tail, curve[i + j]);
    }
    if (level < 1.5 * shoulder || level <= tail) continue;
    let sum = 0,
      power = 0;
    const left = Math.max(2, i - 32),
      right = Math.min(curve.length, i + 33);
    for (let j = left; j < right; j++) {
      sum += curve[j];
      power += curve[j] ** 2;
    }
    const mean = sum / (right - left),
      rms = Math.sqrt(power / (right - left));
    // Strong entrances can stand alone. In an already busy mix allow
    // weaker shoulders only when the faster detector also agrees.
    const strong = level >= 2.6 * mean;
    if (mean < 2 || (!strong && level < 1.6 * rms)) continue;
    const fraction = (0.5 * (curve[i - 1] - curve[i + 1])) / (curve[i - 1] + curve[i + 1] - 2 * level);
    out.push({ timeMs: (i - 1 + fraction) * hop, strong, height: level / rms });
  }
  return out;
}
