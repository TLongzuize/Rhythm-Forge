// Secondary acoustic evidence. Never change beat tracking, primary attack
// times or earlier chart revisions. Each proposal still needs a playable gap.
function proposal(timeMs, band, strength, recovery) {
  return { timeMs, band, strength, confidence: strength, recovery, bandSpread: 0, sustainEndMs: timeMs };
}

// A change of pitch may move energy between partials with little change in
// broadband power. Require the new spectrum to persist into the next frame.
// A max across adjacent bins in both older frames discounts small pitch bends.
export function tonalChanges(tonal, durationMs, events) {
  const hop = 20;
  const evidence = [];
  let left = 0,
    right = 0,
    strong = 0;
  const reliable = (e) => (e.confidence >= 0.2 || e.envelope?.recurrence ? 1 : 0);
  for (let time = 60; time < durationMs - 60; time += hop) {
    while (events[right]?.timeMs <= time + 1200) strong += reliable(events[right++]);
    while (events[left]?.timeMs < time - 1200) strong -= reliable(events[left++]);
    if (strong >= 8 || right - left >= 22) continue;
    const now = tonal.at(time),
      next = tonal.at(time + hop);
    const before = tonal.at(time - 2 * hop),
      earlier = tonal.at(time - 3 * hop);
    let power = 0,
      peakPower = 0,
      rise = 0,
      fresh = 0,
      level = 0,
      dominant = 0;
    for (let k = 2; k < now.length - 1; k++) {
      power += now[k];
      peakPower = Math.max(peakPower, now[k]);
      const height = Math.sqrt(Math.min(now[k], Math.max(next[k - 1], next[k], next[k + 1])));
      const prior = Math.sqrt(
        Math.max(before[k - 1], before[k], before[k + 1], earlier[k - 1], earlier[k], earlier[k + 1])
      );
      if (height <= prior) continue;
      rise += Math.log1p(500 * (height - prior));
      const delta = Math.max(0, height - 2 * prior);
      fresh += delta * delta;
      if (delta > level) {
        dominant = k;
        level = delta;
      }
    }
    // Diffuse noise can light up many unrelated bins at once. Require a
    // concentrated spectrum, and new energy of at least 1% of the frame.
    if (level < 0.00065 || peakPower < 0.08 * power || fresh < power * 0.01 || rise < 5) continue;
    const hz = dominant * tonal.binHz;
    const peak = { time, rise, hz, level, ratio: Math.sqrt(fresh / power) };
    if (time - (evidence.at(-1)?.time ?? -Infinity) >= 100) evidence.push(peak);
    else if (rise > evidence.at(-1).rise) evidence[evidence.length - 1] = peak;
  }
  // A two-frame rise peaks after the entrance. Compensate by just over
  // half a 20 ms hop, before comparison to nearby measured attacks.
  return evidence.map(({ time, hz, level, ratio, rise }) =>
    proposal(
      time - 12,
      hz < 350 ? 0 : hz < 1400 ? 1 : 2,
      Math.min(0.66, 0.15 + 0.017 * rise + 0.65 * ratio + 12 * level),
      'tonal'
    )
  );
}

// Detect short interruptions in a run. Require several independent measured
// envelope peaks, on both sides, and direct evidence for the missing sound.
export function maskedAttacks(envelopes, spectral) {
  const anchors = envelopes.filter((p) => p.recurrence || p.phrasePeriodMs);
  const recovered = [];
  let first = 0,
    pos = 0;
  for (const p of spectral) {
    const t = p.timeMs;
    if (p.confidence < 0.14) continue;
    while (envelopes[pos + 1]?.timeMs <= t) pos++;
    if (
      ![envelopes[pos], envelopes[pos + 1]].some(
        (e) => e && e.relative >= 0.9 && Math.abs(e.timeMs - t) <= (p.confidence >= 0.22 ? 40 : 24)
      )
    )
      continue;
    while (anchors[first]?.timeMs < t - 1300) first++;
    let supported = false;
    for (let i = first; anchors[i]?.timeMs < t - 70 && !supported; i++) {
      const a = anchors[i];
      if (a.timeMs < t - 540) continue;
      for (let j = i + 1; anchors[j]?.timeMs <= t + 540 && !supported; j++) {
        const b = anchors[j];
        if (b.timeMs < t + 70) continue;
        for (let n = 2; n <= 4 && !supported; n++) {
          const step = (b.timeMs - a.timeMs) / n;
          if (step < 78 || step > 250) continue;
          const offset = Math.round((t - a.timeMs) / step);
          if (Math.abs(t - a.timeMs - step * offset) > Math.min(19, step * 0.2)) continue;
          let runs = 0,
            hits = 0,
            prev = -Infinity;
          for (let k = first; anchors[k]?.timeMs <= t + 1300; k++) {
            const dt = anchors[k].timeMs - a.timeMs,
              index = Math.round(dt / step);
            if (Math.abs(dt - index * step) > Math.min(13, step * 0.12) || index === offset) continue;
            if (prev + 1 === index) runs++;
            prev = index;
            hits++;
          }
          supported = hits >= 6 && 2 * runs >= hits;
        }
      }
    }
    if (supported) recovered.push(proposal(t, p.band, Math.min(0.45, 0.18 + p.confidence), 'masked'));
  }
  return recovered;
}

// Test a quieter attack where only some beats carry strong transients.
// Nearby accents propose a subdivision. Require witnesses on both sides
// and on both parities to reject an unsupported double-time pulse.
export function pulseDetails(peaks, events) {
  const anchors = peaks.filter((p) => p.relative >= 2 && p.acousticRise);
  const result = [];
  let first = 0,
    pos = 0,
    prev = -1;
  for (const e of events) {
    const t = e.timeMs;
    if (e.envelope || e.confidence < 0.17 || e.strength < 0.18) continue;
    while (peaks[pos + 1]?.timeMs <= t) pos++;
    if (![peaks[pos], peaks[pos + 1]].some((p) => p?.relative >= 1.05 && Math.abs(p.timeMs - t) <= 17))
      continue;
    while (anchors[first]?.timeMs < t - 3200) first++;
    while (anchors[prev + 1]?.timeMs < t) prev++;
    if (t - (anchors[prev]?.timeMs ?? -Infinity) < 100 || (anchors[prev + 1]?.timeMs ?? Infinity) - t < 100)
      continue;
    const seed = anchors.slice(Math.max(first, prev - 2), prev + 4);
    const supports = seed.some((a) => {
      const distance = Math.abs(t - a.timeMs);
      if (distance < 340 || distance > 2400) return false;
      for (let n = Math.ceil(distance / 310); n <= distance / 135; n++) {
        const step = distance / n;
        let hits = 0,
          runs = 0,
          last = -Infinity,
          early = 0,
          late = 0,
          odd = 0;
        for (let k = first; anchors[k]?.timeMs <= t + 3200; k++) {
          const dt = anchors[k].timeMs - t,
            slot = Math.round(dt / step);
          if (Math.abs(dt - step * slot) > 16) continue;
          if (slot % 2) odd++;
          if (slot === last + 1 || slot === last + 2) runs++;
          if (dt < 0) early++;
          else late++;
          hits++;
          last = slot;
        }
        if (hits >= 7 && runs >= 3 && odd >= 2 && hits - odd >= 2 && early >= 2 && late >= 2) return true;
      }
      return false;
    });
    if (supports) result.push(proposal(t, e.band, e.strength, 'pulse'));
  }
  return result;
}

// Estimate concurrent pitched attacks even below the absolute voice floor.
// Require independent growth, persistence and substantial local peak energy.
export function simultaneousPitches(tonal, time) {
  const past = tonal.at(time - 40),
    body = tonal.at(time + 40),
    tail = tonal.at(time + 80);
  const power = (s, k) => s[k - 1] + s[k] + s[k + 1];
  let total = 0;
  for (const x of body) total += x;
  if (total < 0.00004) return false;
  const peaks = [];
  for (let k = Math.ceil(90 / tonal.binHz); k < body.length - 4 && k * tonal.binHz < 1650; k++) {
    if (body[k] < total * 0.018 || body[k] < body[k - 1] || body[k] <= body[k + 1]) continue;
    const current = power(body, k);
    if (
      current < total * 0.052 ||
      power(tail, k) < 0.25 * current ||
      current < 6 * Math.max(power(past, k - 1), power(past, k), power(past, k + 1))
    )
      continue;
    peaks.push({ k, current });
  }
  if (peaks.length < 2) return false;
  peaks.sort((a, b) => b.current - a.current);
  const lead = peaks[0];
  if (lead.current < 0.1 * total) return false;
  for (let j = 1; j < peaks.length; j++) {
    const other = peaks[j];
    if (other.current < 0.2 * lead.current) break;
    const low = Math.min(lead.k, other.k),
      high = Math.max(lead.k, other.k);
    if (high - low < 4 || Math.abs(high - low * Math.round(high / low)) < 2) continue;
    let common = false;
    for (let d = 2; d <= 6; d++) {
      const base = low / d;
      if (base * tonal.binHz < 48) break;
      if (
        Math.abs(high - base * Math.round(high / base)) < 1.6 &&
        power(body, Math.round(base)) > 0.04 * other.current
      )
        common = true;
    }
    if (!common) return true;
  }
  return false;
}

// Merge before the layout search, so recovered attacks go through the same
// finger, phrase, long-note and peak-load checks as regular candidates.
export function mergeRecoveries(groups, recoveries, quiet, technical, gap, eventTrace) {
  const accepted = groups.flat();
  const displaced = new Set();
  let cursor = 0,
    rest = 0,
    last = -Infinity;
  for (const e of recoveries) {
    const t = e.timeMs;
    while (quiet[rest]?.endMs <= t) rest++;
    if (quiet[rest]?.startMs <= t) continue;
    const masked = e.recovery !== 'tonal';
    if ((masked && !technical) || (!masked && e.strength < (technical ? 0.34 : 0.46))) continue;
    while (accepted[cursor]?.e.timeMs < t) cursor++;
    const distance = Math.min(
      t - (accepted[cursor - 1]?.e.timeMs ?? -Infinity),
      (accepted[cursor]?.e.timeMs ?? Infinity) - t,
      t - last
    );
    const clearance = e.recovery === 'pulse' ? 135 : masked ? Math.max(76, gap * 0.72) : Math.max(105, gap);
    if (distance < clearance) {
      // A soft pitch change often leads the RMS crest. Prefer the earlier
      // attack only when a second spectral measurement agrees with it.
      const later = accepted[cursor]?.e;
      if (
        masked ||
        e.strength < 0.45 ||
        !later ||
        later.timeMs - t !== distance ||
        distance < 15 ||
        distance > 42 ||
        later.confidence >= 0.25 ||
        Math.abs((later.envelope?.timeMs ?? Infinity) - t) > 12 ||
        later.trackedSustain ||
        later.tonalHoldEvidence ||
        later.holdEvidence ||
        t - last < clearance ||
        t - (accepted[cursor - 1]?.e.timeMs ?? -Infinity) < clearance
      )
        continue;
      displaced.add(later);
      if (eventTrace) eventTrace.get(later).decision = 'later-energy-crest';
    }
    groups[e.phraseId].push({ e, rank: e.strength, accent: 0, rhythm: masked ? 0.45 : 0, arrival: 0 });
    last = t;
    if (eventTrace) eventTrace.get(e).decision = 'phrase-spacing-or-path';
  }
  for (const [i, group] of groups.entries()) {
    groups[i] = group.filter((x) => !displaced.has(x.e)).sort((a, b) => a.e.timeMs - b.e.timeMs);
  }
}
