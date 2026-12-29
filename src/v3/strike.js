// A later peak is not automatically a better note. Lock only a completed
// fingering that can move intact to a nearby measured attack. Keep timing
// estimates on the analysis object immutable for other levels and versions.
function firstStrikeAt(rows, timeMs, field = 'timeMs') {
  let lo = 0,
    hi = rows.length;
  while (lo < hi) {
    const m = (lo + hi) >>> 1;
    if (rows[m][field] < timeMs) lo = m + 1;
    else hi = m;
  }
  return lo;
}

function nearestStrike(rows, timeMs, field = 'timeMs') {
  if (!rows?.length) return;
  const lo = firstStrikeAt(rows, timeMs, field);
  if (!lo || (lo < rows.length && rows[lo][field] - timeMs < timeMs - rows[lo - 1][field])) return rows[lo];
  return rows[lo - 1];
}

// A spectral rise with a distinct leading shoulder can identify the main
// strike in a short roll. It can favor one eligible path over another, but
// cannot make a new attack, bypass confidence or shorten finger recovery.
export function strikeReward(timeline, timeMs) {
  const peak = nearestStrike(timeline.transients, timeMs);
  if (!peak || Math.abs(peak.timeMs - timeMs) > 18) return 0;
  // A short high-frequency consonant can precede the main pitched
  // entrance by less than the playing gap. Keep its existing voicing.
  const events = timeline.events;
  const start = firstStrikeAt(events, timeMs - 105);
  for (let i = start; i < events.length && events[i].timeMs <= timeMs + 105; i++) {
    const e = events[i];
    if (e.confidence >= 0.45 && (e.tonalHoldEvidence || e.trackedSustain?.state === 'release')) return 0;
  }
  const shoulder = nearestStrike(timeline.isolated, peak.timeMs);
  // Both lists are observations of the same 8 ms frames. Require the
  // very same peak. A second nearby transient can be a different voice.
  return shoulder?.timeMs === peak.timeMs ? 0.25 : 0.125;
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
  let maxKeys = 0,
    right = notes.length;
  const next = [notes.length, notes.length, notes.length, notes.length];
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    following[i] = next[n.lane];
    next[n.lane] = i;
    while (notes[right - 1].timeMs >= n.timeMs + 1000) right--;
    maxKeys = Math.max(maxKeys, right - i);
  }

  let out = notes,
    rest = 0,
    bend = 0;
  function choose(start, end) {
    const time = notes[start].timeMs;
    const peak = nearestStrike(timeline.transients, time);
    const peakTime = Math.round(peak.timeMs);
    const delta = Math.abs(peakTime - time);
    // The comparison window runs at an 8 ms hop. Sub-hop changes do
    // not justify overriding an existing estimate or a measured pulse.
    const focus = options.favorAttacks;
    const clear = focus && nearestStrike(timeline.isolated, peak.timeMs)?.timeMs === peak.timeMs;
    if (delta <= 8 || delta > (clear ? 56 : 42)) return;
    // The attack and its spectral peak can be distinct. Let evidence
    // select the same nearby peak, but cap the correction itself before
    // checking spacing, release clearance and the local burst limit.
    // An isolated leading shoulder can justify up to three hops. Keep
    // the earlier revision's cap for ambiguous and overlapping sounds.
    const maxShift = clear ? 24 : bound;
    const target = time + Math.sign(peakTime - time) * Math.min(delta, maxShift);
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
    if (focus && event?.tonalHoldEvidence && Math.abs(event.timeMs - time) < 16) return;
    const cue = nearestStrike(pulse, time, 'targetMs');
    if (cue && Math.abs(cue.targetMs - time) < 14 && Math.abs(cue.targetMs - peakTime) > 20) return;
    for (let k = start; k < end; k++) {
      const n = notes[k],
        before = previous[n.lane],
        after = notes[following[k]];
      // Check actual neighbouring fingers. A long hold can extend far
      // beyond the eighteen most recent keys in a fast passage. Within
      // a 200 ms repeat, focus can only move away from that finger.
      if (
        n.type !== 'tap' ||
        (before && target - before.timeMs <= 200 && (!focus || target < time)) ||
        (before?.type === 'hold' && target - before.endTimeMs < 80) ||
        (after && after.timeMs - target <= 200 && (!focus || target > time))
      )
        return;
    }
    if (fitsStrikeWindow(out, start, end, target, Math.min(18, maxKeys + 1))) return target;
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

// Check a virtual insertion against the existing, sorted layout. Each
// accepted addition is more than one full second from the previous one.
function fitsExtraKey(notes, i, time) {
  for (let left = Math.max(0, i - 18); left <= i && left + 17 < notes.length; left++) {
    const first = Math.min(time, notes[left].timeMs);
    const last = Math.max(time, notes[left + 17].timeMs);
    if (last - first <= 1000) return false;
  }
  return true;
}

function freeFinger(lanes, t, gap) {
  const space = lanes.map((keys) => {
    let lo = 0,
      hi = keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (keys[mid].timeMs < t) lo = mid + 1;
      else hi = mid;
    }
    const previous = keys[lo - 1];
    return [t - (previous?.endTimeMs ?? previous?.timeMs ?? -Infinity), (keys[lo]?.timeMs ?? Infinity) - t];
  });
  let lane = -1,
    best = -1;
  for (let k = 0; k < 4; k++) {
    const own = Math.min(...space[k]);
    const [before, after] = space[k ^ 1];
    // One quick two-finger roll is fine. Don't turn it into a one-hand
    // trill or ask a player to strike alongside an occupied finger.
    if (own <= 200 || Math.min(before, after) < gap || before + after <= 200) continue;
    const slack = Math.min(220, before, after) + Math.min(400, own) / 2;
    if (slack > best) {
      lane = k;
      best = slack;
    }
  }
  return lane;
}

// The timing pass cannot fill a skipped subdivision. Audition only
// measured attacks with independent backing or a distinct leading edge.
// Keep chord voicing, holds, releases and every original timestamp.
export function recoverStrikes(timeline, notes, options, edits) {
  const { difficulty, mode, densityScale = 1, minConfidence = 0.1 } = options;
  const hard = difficulty === 'hard';
  if (
    (!hard && difficulty !== 'expert') ||
    (mode !== 'balanced' && mode !== 'technical') ||
    densityScale < 1 ||
    minConfidence !== 0.1 ||
    !timeline.isolated ||
    notes.length < 2
  )
    return notes;

  const pulse = (timeline.pulseCues ?? []).slice().sort((a, b) => a.targetMs - b.targetMs);
  const candidates = [...timeline.isolated];
  for (const { timeMs, height } of timeline.transients ?? []) {
    const t = Math.round(timeMs);
    const p = nearestStrike(pulse, t, 'targetMs');
    const e = nearestStrike(timeline.envelopes, t);
    if (
      (p && Math.abs(p.targetMs - t) <= 12 && p.level >= 2) ||
      (height >= 2 && e && Math.abs(e.timeMs - t) <= 8 && e.confidence >= 0.2)
    )
      candidates.push({ timeMs, backed: true });
  }
  if (!candidates.length) return notes;
  const lanes = [0, 1, 2, 3].map((lane) => notes.filter((n) => n.lane === lane));
  const gap = hard ? 80 : 65;
  const sustained = timeline.lines?.sustained;
  const additions = [];
  let i = 0,
    rest = 0,
    bend = 0,
    last = -Infinity;
  for (const peak of candidates.sort((a, b) => a.timeMs - b.timeMs)) {
    const t = Math.round(peak.timeMs);
    if (t - last <= 1000) continue;
    while (notes[i]?.timeMs < t) i++;
    if (!i || !notes[i]) continue;
    const left = notes[i - 1].timeMs,
      right = notes[i].timeMs;
    const a = t - left,
      b = right - t;
    if (Math.min(a, b) < gap || Math.max(a, b) > 420 || right - left >= 600) continue;
    while (timeline.quietRanges?.[rest]?.endMs < left) rest++;
    while (sustained?.[bend]?.endMs < left) bend++;
    if (timeline.quietRanges?.[rest]?.startMs <= right || sustained?.[bend]?.startMs <= right) continue;
    // A balanced subdivision can ring into the next attack. A syncopated
    // entrance without a second detector needs a clean trailing shoulder.
    const regular = Math.abs(a - b) <= Math.max(16, (0.12 * (a + b)) / 2);
    if (!peak.backed && !regular && !(peak.cleanTail && Math.max(a, b) <= 225)) continue;
    const lane = freeFinger(lanes, t, gap);
    if (lane < 0 || !fitsExtraKey(notes, i, t)) continue;
    const note = { id: 'v3-reprise-' + t, timeMs: t, lane, type: 'tap' };
    additions.push(note);
    edits?.push({ note, drop: [], inserted: true });
    last = t;
  }
  return additions.length ? [...notes, ...additions].sort((a, b) => a.timeMs - b.timeMs) : notes;
}
