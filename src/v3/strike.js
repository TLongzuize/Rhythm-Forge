// A later peak is not automatically a better note. Lock only a completed
// fingering that can move intact to a nearby measured attack. Keep timing
// estimates on the analysis object immutable for other levels and versions.
function nearestStrike(rows, timeMs, field = 'timeMs') {
  if (!rows?.length) return;
  let lo = 0,
    hi = rows.length;
  while (lo < hi) {
    const m = (lo + hi) >>> 1;
    if (rows[m][field] < timeMs) lo = m + 1;
    else hi = m;
  }
  if (!lo || (lo < rows.length && rows[lo][field] - timeMs < timeMs - rows[lo - 1][field])) return rows[lo];
  return rows[lo - 1];
}

// Only windows touching a moved key can change. Include both endpoints
// here because the validation pass counts a closed one-second interval.
function fitsStrikeWindow(notes, start, end, t, limit) {
  const at = (i) => (i >= start && i < end ? t : notes[i].timeMs);
  for (let i = Math.max(0, start - limit); i < end && i + limit < notes.length; i++)
    if (at(i + limit) - at(i) <= 1000) return false;
  return true;
}

export function lockStrikes(timeline, notes, options, edits, bound = 42) {
  const { difficulty, mode, densityScale = 1, minConfidence = 0.1 } = options;
  const hard = difficulty === 'hard';
  if (
    (!hard && difficulty !== 'expert') ||
    (mode !== 'balanced' && mode !== 'technical') ||
    densityScale < 1 ||
    minConfidence !== 0.1 ||
    !timeline.transients?.length ||
    notes.length < 3
  )
    return notes;

  const gap = hard ? 80 : 65;
  const pulse = (timeline.pulseCues ?? []).slice().sort((a, b) => a.targetMs - b.targetMs);
  const previous = [null, null, null, null];
  const following = new Int32Array(notes.length);
  let peak = 0,
    right = notes.length;
  const next = [notes.length, notes.length, notes.length, notes.length];
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    following[i] = next[n.lane];
    next[n.lane] = i;
    while (notes[right - 1].timeMs >= n.timeMs + 1000) right--;
    peak = Math.max(peak, right - i);
  }

  let out = notes,
    rest = 0,
    bend = 0;
  function choose(start, end) {
    const time = notes[start].timeMs;
    const peakTime = Math.round(nearestStrike(timeline.transients, time).timeMs);
    const delta = Math.abs(peakTime - time);
    // The comparison window runs at an 8 ms hop. Sub-hop changes do
    // not justify overriding an existing estimate or a measured pulse.
    if (delta <= 8 || delta > 42) return;
    // The attack and its spectral peak can be distinct. Let evidence
    // select the same nearby peak, but cap the correction itself before
    // checking spacing, release clearance and the local burst limit.
    const target = time + Math.sign(peakTime - time) * Math.min(delta, bound);
    const left = out[start - 1].timeMs,
      right = notes[end].timeMs;
    if (
      Math.min(target - left, right - target) < gap ||
      Math.max(time - left, right - time, target - left, right - target) >= 600
    )
      return;
    while (timeline.quietRanges?.[rest]?.endMs <= left) rest++;
    if (timeline.quietRanges?.[rest]?.startMs <= right) return;
    const sustained = timeline.lines?.sustained;
    while (sustained?.[bend]?.endMs <= left) bend++;
    if (sustained?.[bend]?.startMs <= right) return;
    const event = nearestStrike(timeline.events, time);
    if (event?.waveformEdge && event.confidence >= 0.5 && Math.abs(event.timeMs - time) <= 8) return;
    const cue = nearestStrike(pulse, time, 'targetMs');
    if (cue && Math.abs(cue.targetMs - time) < 14 && Math.abs(cue.targetMs - peakTime) > 20) return;
    for (let k = start; k < end; k++) {
      const n = notes[k],
        before = previous[n.lane],
        after = notes[following[k]];
      // Check actual neighbouring fingers. A long hold can extend far
      // beyond the eighteen most recent keys in a fast passage.
      if (
        n.type !== 'tap' ||
        (before && target - before.timeMs <= 200) ||
        (before?.type === 'hold' && target - before.endTimeMs < 80) ||
        (after && after.timeMs - target <= 200)
      )
        return;
    }
    if (fitsStrikeWindow(out, start, end, target, Math.min(18, peak + 1))) return target;
  }

  for (let start = 0, end; start < notes.length; start = end) {
    end = start + 1;
    while (notes[end]?.timeMs === notes[start].timeMs) end++;
    const target = start && end < notes.length ? choose(start, end) : undefined;
    if (target !== undefined) {
      if (out === notes) out = notes.slice();
      for (let i = start; i < end; i++) out[i] = { ...notes[i], timeMs: target };
      edits?.push({ note: out[start], drop: notes.slice(start, end), strike: true });
    }
    for (let i = start; i < end; i++) previous[notes[i].lane] = out[i];
  }
  return out;
}
