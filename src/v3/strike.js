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

function strikeReleases(notes) {
  return notes.filter((n) => n.type === 'hold').sort((a, b) => a.endTimeMs - b.endTimeMs);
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

function protectedStrike(events = [], time, refine = false) {
  for (let j = firstStrikeAt(events, time - 16); events[j]?.timeMs <= time + 16; j++) {
    const e = events[j];
    if (e.waveformEdge || e.trackedSustain || e.tonalHoldEvidence) return true;
    // Both spectral clocks can lead a pitched entrance. Prefer an
    // acoustic rise already within half a hop of the existing gesture.
    if (refine && e.envelope?.acousticRise && Math.abs(e.envelope.timeMs - time) <= 4) return true;
  }
  return false;
}

export function lockStrikes(timeline, notes, options, edits, bound = 42) {
  return alignStrikes(timeline, notes, options, edits, bound, false);
}

// Keep the completed voicing. This second pass cannot influence which
// accents were recovered, consume an insertion slot or add a key.
export function refineStrikes(timeline, notes, options, edits) {
  if (!options.favorAttacks || !timeline.contrasts?.length) return notes;
  return alignStrikes(timeline, notes, options, edits, 24, true);
}

function strikeOptionsUnsupported(difficulty, mode, densityScale, minConfidence) {
  return (
    (difficulty !== 'hard' && difficulty !== 'expert') ||
    (mode !== 'balanced' && mode !== 'technical') ||
    densityScale < 1 ||
    minConfidence !== 0.1
  );
}

function alignStrikes(timeline, notes, options, edits, bound, refine) {
  const { difficulty, mode, densityScale = 1, minConfidence = 0.1 } = options;
  const hard = difficulty === 'hard';
  if (
    strikeOptionsUnsupported(difficulty, mode, densityScale, minConfidence) ||
    !timeline.transients?.length ||
    notes.length < 3
  )
    return notes;

  const gap = hard ? 80 : 65;
  const pulse = (timeline.pulseCues ?? []).slice().sort((a, b) => a.targetMs - b.targetMs);
  const releases = refine ? strikeReleases(notes) : [];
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
    const focus = options.favorAttacks;
    let target;
    if (refine) {
      // At most six 8 ms hops away, the nearest peaks on both clocks
      // must agree to half a hop. Move towards their common centre.
      if (delta <= 4 || delta > 48) return;
      const slow = nearestStrike(timeline.contrasts, time);
      if (Math.abs(slow.timeMs - peak.timeMs) > 4) return;
      const shift = Math.round((peak.timeMs + slow.timeMs) / 2) - time;
      target = time + Math.max(-bound, Math.min(bound, shift));
      const release = nearestStrike(releases, target, 'endTimeMs');
      if (release && Math.abs(release.endTimeMs - target) <= 80) return;
      if (protectedStrike(timeline.events, time, true)) return;
    } else {
      // A single clock cannot justify a sub-hop adjustment. An isolated
      // leading shoulder can justify up to three hops in focus and later.
      const clear = focus && nearestStrike(timeline.isolated, peak.timeMs)?.timeMs === peak.timeMs;
      if (delta <= 8 || delta > (clear ? 56 : 42)) return;
      const maxShift = clear ? 24 : bound;
      target = time + Math.sign(peakTime - time) * Math.min(delta, maxShift);
    }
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
    if (refine && cue && Math.abs(cue.targetMs - time) <= 14 && Math.abs(cue.targetMs - target) > 14) return;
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

function freeFinger(lanes, t, gap, left, right) {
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
    // In a running figure a non-adjacent return can follow another
    // finger. Keep the full recovery window for adjacent strikes.
    const adjacent = t - space[k][0] === left || t + space[k][1] === right;
    if (
      own <= (left === undefined || adjacent ? 200 : 180) ||
      Math.min(before, after) < gap ||
      before + after <= 200
    )
      continue;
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
    strikeOptionsUnsupported(difficulty, mode, densityScale, minConfidence) ||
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
  candidates.sort((a, b) => a.timeMs - b.timeMs);
  return placeStrikes(timeline, notes, candidates, hard ? 80 : 65, edits, false);
}

// Only fill a subdivision at a measured attack. The ratio is a veto,
// never a source of new times. Allow full 80 ms clearance even on Expert.
export function recoverSubdivisions(timeline, notes, options, edits) {
  if (!options.favorAttacks || !timeline.contrasts?.length || !timeline.events?.length || notes.length < 2)
    return notes;
  const candidates = (timeline.transients ?? []).filter(({ timeMs }) => {
    const contrast = nearestStrike(timeline.contrasts, timeMs);
    if (Math.abs(contrast.timeMs - timeMs) > 8) return false;
    const event = nearestStrike(timeline.events, timeMs);
    if (Math.abs(event.timeMs - timeMs) > 16 || !(event.confidence >= (options.minConfidence ?? 0.1)))
      return false;
    // A spectral-only event can reflect the same rise as both clocks.
    // Require a clean leading shoulder before counting it a third time.
    return !event.spectralOnly || nearestStrike(timeline.isolated, timeMs)?.timeMs === timeMs;
  });
  return placeStrikes(timeline, notes, candidates, 80, edits, true);
}

// All candidates are in time order. Use only the fixed input voicing
// for both rhythmic context and finger occupancy.
function placeStrikes(timeline, notes, candidates, gap, edits, subdivision) {
  if (!candidates.length) return notes;
  const lanes = [0, 1, 2, 3].map((lane) => notes.filter((n) => n.lane === lane));
  const releases = subdivision ? strikeReleases(notes) : [];
  const sustained = timeline.lines?.sustained;
  const additions = [];
  let i = 0,
    rest = 0,
    bend = 0,
    last = -Infinity;
  for (const peak of candidates) {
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
    if (subdivision) {
      if (Math.min(Math.abs(a - b), Math.abs(2 * a - b), Math.abs(a - 2 * b)) > 16) continue;
      const release = nearestStrike(releases, t, 'endTimeMs');
      if (release && Math.abs(release.endTimeMs - t) <= 80) continue;
    } else {
      // A balanced subdivision can ring into the next attack. A syncopated
      // entrance without a second detector needs a clean trailing shoulder.
      const regular = Math.abs(a - b) <= Math.max(16, (0.12 * (a + b)) / 2);
      if (!peak.backed && !regular && !(peak.cleanTail && Math.max(a, b) <= 225)) continue;
    }
    const lane = subdivision ? freeFinger(lanes, t, gap, left, right) : freeFinger(lanes, t, gap);
    if (lane < 0 || !fitsExtraKey(notes, i, t)) continue;
    const note = { id: (subdivision ? 'v3-subdivision-' : 'v3-reprise-') + t, timeMs: t, lane, type: 'tap' };
    additions.push(note);
    edits?.push({ note, drop: [], inserted: true, ...(subdivision ? { subdivision: true } : {}) });
    last = t;
  }
  return additions.length ? [...notes, ...additions].sort((a, b) => a.timeMs - b.timeMs) : notes;
}

// Reconsider the final layout on a separate spectral comparison. Move an
// unsupported tap (or a whole chord) intact before considering extra keys.
// Choose against a fixed chart so an insertion cannot certify the next one.
export function clarifyStrikes(timeline, notes, options, edits) {
  if (!options.favorAttacks || notes.length < 2) return notes;
  const peaks = timeline.contrasts ?? [];
  const extra = options.shortAttacks ? timeline.transients?.filter(p => p.short) : null;
  if (!peaks.length && !extra?.length) return notes;
  // Keep the original peaks intact for retiming. A short attack can only
  // fill a gap after every prior contrast decision has had first choice.
  const candidates = extra?.length
    ? [...peaks, ...extra].sort((a, b) => a.timeMs - b.timeMs) : peaks;
  const gap = options.difficulty === 'hard' ? 80 : 65;
  const lanes = [0, 1, 2, 3].map((lane) => notes.filter((n) => n.lane === lane));
  const pulse = (timeline.pulseCues ?? []).slice().sort((a, b) => a.targetMs - b.targetMs);
  const choices = [];
  const releases = notes.filter((n) => n.type === 'hold').sort((a, b) => a.endTimeMs - b.endTimeMs);
  function canShift(start, end, t, peak) {
    const time = notes[start].timeMs;
    const delta = t - time;
    if (Math.abs(delta) > 56 || Math.abs(nearestStrike(pulse, time, 'targetMs')?.targetMs - time) <= 14)
      return false;
    const fast = nearestStrike(timeline.transients, time);
    if (fast && Math.abs(fast.timeMs - time) <= 16) return false;
    const old = nearestStrike(peaks, time);
    if (old !== peak && Math.abs(old.timeMs - time) <= 20 && old.height >= 0.7 * peak.height) return false;
    if (protectedStrike(timeline.events, time)) return false;
    for (let j = start; j < end; j++) {
      const n = notes[j],
        keys = lanes[n.lane];
      if (n.type !== 'tap') return false;
      const i = firstStrikeAt(keys, time);
      const neighbor = keys[i + (delta > 0 ? 1 : -1)];
      if (
        neighbor &&
        Math.abs(t - (delta < 0 ? (neighbor.endTimeMs ?? neighbor.timeMs) : neighbor.timeMs)) <= 200
      )
        return false;
    }
    return fitsStrikeWindow(notes, start, end, t, 18);
  }
  let rest = 0,
    bend = 0;
  for (const peak of candidates) {
    const t = Math.round(peak.timeMs);
    const fast = nearestStrike(timeline.transients, t);
    if (!peak.short && !peak.strong && !(fast?.height >= 1.6 && Math.abs(fast.timeMs - t) <= 12)) continue;
    const i = firstStrikeAt(notes, t);
    if (!i || i === notes.length || Math.abs(nearestStrike(releases, t, 'endTimeMs')?.endTimeMs - t) <= 80)
      continue;
    const a = t - notes[i - 1].timeMs,
      b = notes[i].timeMs - t;
    if (Math.min(a, b) <= 16 || Math.max(a, b) >= 600) continue;
    let start = i,
      end = i;
    if (Math.min(a, b) < gap) {
      if (peak.short) continue;
      const time = notes[a < b ? i - 1 : i].timeMs;
      while (notes[start - 1]?.timeMs === time) start--;
      while (notes[end]?.timeMs === time) end++;
    }
    const left = notes[start - 1]?.timeMs,
      right = notes[end]?.timeMs;
    if (
      left === undefined ||
      right === undefined ||
      Math.min(t - left, right - t) < gap ||
      Math.max(t - left, right - t) > 420
    )
      continue;
    // A weaker contrast needs both clocks and the surrounding rhythm.
    // Never invent a note from the midpoint itself.
    if (start === end && (right - left >= 600 || (!peak.strong && !peak.short && Math.abs(a - b) > 20))) continue;
    while (timeline.quietRanges?.[rest]?.endMs < left) rest++;
    while (timeline.lines?.sustained?.[bend]?.endMs < left) bend++;
    if (timeline.quietRanges?.[rest]?.startMs <= right || timeline.lines?.sustained?.[bend]?.startMs <= right)
      continue;
    if (start !== end) {
      if (!canShift(start, end, t, peak)) continue;
      choices.push({ t, peak, drop: notes.slice(start, end) });
    } else {
      const lane = freeFinger(lanes, t, gap, notes[i - 1].timeMs, notes[i].timeMs);
      if (lane < 0 || !fitsExtraKey(notes, i, t)) continue;
      choices.push({ t, peak, lane, drop: [] });
    }
  }
  // Only one change can affect any closed second. Adjacent buckets
  // cover both boundaries even for long, densely accented songs.
  const dropSet = new Set(),
    added = [],
    buckets = new Map();
  for (const { t, lane, drop } of choices.sort((a, b) =>
    Number(!!a.peak.short) - Number(!!b.peak.short) || b.peak.height - a.peak.height || a.t - b.t)) {
    const bin = Math.floor(t / 1000);
    if (buckets.has(bin) || t - buckets.get(bin - 1) <= 1000 || buckets.get(bin + 1) - t <= 1000) continue;
    buckets.set(bin, t);
    const changed = drop.length
      ? drop.map((n) => ({ ...n, timeMs: t }))
      : [{ id: 'v3-clarity-' + t, type: 'tap', lane, timeMs: t }];
    for (const n of drop) dropSet.add(n);
    added.push(...changed);
    edits?.push({ note: changed[0], drop, strike: !!drop.length, contrast: true });
  }
  return added.length
    ? [...notes.filter((n) => !dropSet.has(n)), ...added].sort((a, b) => a.timeMs - b.timeMs)
    : notes;
}
