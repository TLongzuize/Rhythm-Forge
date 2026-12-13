// Two measurements of the same attack, centred at the same time. A short
// difference resolves fast notes. The wider one discounts energy that was
// already present at a neighbouring pitch, e.g. a sustained, moving string.
export function lineTracker(edges, binHz, frames, analysisGain) {
  // Lifted recordings have RMS capped at .012. Adjust spectral compression
  // toward the ordinary .03 level without amplifying the audio again.
  const compression = analysisGain > 1 ? 12500 : 5000;
  const history = Array.from({ length: 5 }, () => new Float32Array(edges.length));
  const direct = new Float32Array(frames),
    drift = new Float32Array(frames);
  const treble = new Float32Array(frames),
    bass = new Float32Array(frames);
  const energy = new Float32Array(frames),
    lead = new Float32Array(frames);
  const lowEnd = edges.findIndex((k) => k * binHz >= 240);
  const highStart = edges.filter((k) => k * binHz < 4000).length;
  const bends = bendTracker(edges, binHz);
  function observe(i, power, spectrum) {
    const now = history[i % 5],
      prior = history[(i + 3) % 5],
      old = history[(i + 1) % 5];
    let peak = 0,
      total = 0,
      lo = 0,
      hi = 0,
      short = 0,
      long = 0;
    for (let b = 0; b < power.length; b++) {
      total += power[b];
      if (power[b] > power[peak]) peak = b;
      if (b < lowEnd) lo += power[b];
      if (b >= highStart) hi += power[b];
      const level = (now[b] = Math.log1p(compression * Math.sqrt(power[b])));
      short += Math.max(0, level - prior[b]);
      long += Math.max(0, level - Math.max(old[b - 1] ?? 0, old[b], old[b + 1] ?? 0));
    }
    if (total > 0.000004) {
      // The strongest local register may be an overtone.
      // Interpolate across the strongest band to avoid bin-edge flips.
      if (peak && peak + 1 < power.length && power[peak] >= total * 0.23) {
        const mass = power[peak - 1] + power[peak] + power[peak + 1];
        lead[i] =
          (binHz *
            (power[peak - 1] * edges[peak - 1] +
              power[peak] * edges[peak] +
              power[peak + 1] * edges[peak + 1])) /
          mass;
      }
      energy[i] = total;
      treble[i] = Math.sqrt(hi / total);
      bass[i] = lo / total;
    }
    if (power[peak] >= total * 0.25 && total > 1e-5) bends.follow(i, spectrum, peak);
    else bends.close(i);
    if (i >= 4) direct[i - 1] = short;
    if (i >= 6) drift[i - 2] = long;
  }
  function finish(hop) {
    const ranges = [],
      cues = [];
    const smooth = (x, i) => (x[i - 2] + 4 * x[i - 1] + 6 * x[i] + 4 * x[i + 1] + x[i + 2]) / 16;
    const rise = new Float32Array(frames);
    const prefix = new Float64Array(frames + 1);
    for (let i = 0; i < frames; i++) {
      if (i >= 4 && i < frames - 3) rise[i] = smooth(direct, i) ** 0.7 * smooth(drift, i) ** 0.3;
      prefix[i + 1] = prefix[i] + rise[i];
    }
    const peaks = new Float32Array(frames);
    for (let i = 8; i < frames - 8; i++) {
      if (rise[i] <= rise[i + 1] || rise[i] < rise[i - 1]) continue;
      const a = Math.max(0, i - 100),
        b = Math.min(frames, i + 101);
      const level = rise[i] / Math.max(2, (prefix[b] - prefix[a]) / (b - a));
      if (level < 1.2) continue;
      let j = 2;
      while (j <= 8 && rise[i - j] <= rise[i] && rise[i + j] < rise[i]) j++;
      if (j > 8) peaks[i] = level;
    }
    // Evaluate the texture over five seconds around each one-second block.
    // Outside a continuous, narrow-register passage leave pulse-1 in charge.
    const sec = Math.round(1000 / hop);
    for (let start = 0; start < frames; start += sec) {
      const first = Math.max(0, start - 2 * sec),
        last = Math.min(frames, start + 3 * sec);
      const n = last - first;
      const mean = (prefix[last] - prefix[first]) / n;
      if (mean < 1.5 || mean > 8 || n < 2 * sec) continue;
      let lo = 0,
        hi = 0,
        count = 0,
        strong = 0,
        sharp = 0,
        weak = 0;
      for (let i = first; i < last; i++) {
        if (energy[i] && rise[i] >= 0.75) count++;
        if (peaks[i] >= 1.22) weak++;
        if (peaks[i] >= 1.6) strong++;
        if (peaks[i] >= 3) sharp++;
        lo += bass[i];
        hi += treble[i];
      }
      if (count < n * 0.5 || hi > n * 0.12 || (hi > n * 0.032 && lo > n * 0.04)) continue;
      const seconds = n / sec;
      if ((mean < 4 || strong < 1.2 * seconds) && sharp < 0.8 * seconds) continue;
      const density = Math.max(0, Math.min(1, (weak / seconds - 3) / 2));
      const fast = strong >= 3 * seconds && sharp < 1.5 * seconds;
      // Softer neighbours matter in rapid figures. Retain a stronger
      // floor in sparse lines and near the modulation noise floor.
      const cutoff = fast ? 1.2 : mean < 3 ? 1.8 : 1.8 - 0.6 * density;
      const end = Math.min(frames, start + sec);
      const prev = ranges.at(-1);
      if (prev?.endMs === start * hop) prev.endMs = end * hop;
      else ranges.push({ startMs: start * hop, endMs: end * hop });
      for (let i = Math.max(8, start); i < Math.min(end, frames - 8); i++) {
        const level = peaks[i];
        if (level < cutoff) continue;
        // Very soft fluctuations between two rapid phrases are common.
        if (fast && level < 1.65) {
          let near = 0;
          for (let j = 9; j <= 22; j++) {
            if (peaks[i - j] >= 1.6) near++;
            if (peaks[i + j] >= 1.6) near++;
          }
          if (!near) continue;
        }
        let pre = 0,
          post = 0;
        for (let j = 4; j <= 8; j++) {
          pre += energy[i - j];
          post += energy[i + j];
        }
        if (level < 2.8 && post < pre * 0.6 && !fast && density < 0.7) continue;
        let leading = i;
        for (let k = i - 2; k >= i - 8 && level >= 2; k--) {
          if (rise[k] < rise[i] * 0.45) break;
          if (rise[k] >= rise[i] * 0.75 && rise[k] > rise[k - 1] && rise[k] >= rise[k + 1]) leading = k;
        }
        let center = leading;
        // A swelling attack can span multiple local maxima. Give the
        // earliest substantial rise priority. For nearly equal peaks
        // interpolate, rather than flipping by a whole frame group.
        if (leading === i)
          for (let k = i + 2; k <= i + 6; k++) {
            if (rise[k] < rise[i] * 0.55) break;
            if (rise[k] >= rise[i] * 0.9 && rise[k] > rise[k - 1] && rise[k] >= rise[k + 1]) {
              center = (i + k) / 2;
              break;
            }
          }
        // Correct the residual 6 ms centroid delay at the 8 ms hop.
        const timeMs = (center - 0.75) * hop;
        const old = cues.at(-1);
        if (timeMs - (old?.timeMs ?? -Infinity) < 60) {
          if (level <= old.level) continue;
          cues.pop();
        }
        const strength = Math.min(0.6, level * 0.18);
        const a = lead[i + 3],
          b = lead[i + 6];
        const register = a > 110 && a < 1700 && Math.abs(a - b) < a * 0.06 ? (a + b) / 2 : 0;
        cues.push({
          timeMs,
          register,
          level,
          fast,
          strength,
          confidence: strength,
          band: bass[i] > 0.5 ? 0 : 1,
          bandSpread: 0,
          recovery: 'line',
          sustainEndMs: timeMs
        });
      }
    }
    const sustained = bends.finish(frames, hop);
    return { ranges, cues, sustained };
  }
  return { observe, finish };
}

function bendTracker(edges, binHz) {
  const steady = [];

  // For long, smooth pitch bends the energy moves between adjacent bins.
  // Test continuity in the harmonic series itself. A separate register, a
  // change of timbre or an abrupt gain change ends the protected interval.
  let run;
  function close(i) {
    // Require 960 ms of continuity and real movement. Protect the attack
    // and release boundaries of the bend from suppression.
    if (run && i - run.start >= 120 && run.max > run.min * 1.01) steady.push([run.start, i]);
    run = undefined;
  }
  function follow(i, spectrum, peak) {
    const k = edges[peak];
    let pitch = 0,
      power = 0,
      share = 0;
    if (k >= 4 && k * binHz < 1400 && k + 2 < spectrum.length) {
      let center = 0,
        fundamental = 0;
      for (let j = k - 2; j <= k + 2; j++) {
        fundamental += spectrum[j];
        center += j * spectrum[j];
      }
      if (fundamental > 1e-5) {
        pitch = center / fundamental;
        let residual = 0;
        for (let j = 1; j < spectrum.length; j++) {
          power += spectrum[j];
          const partial = Math.max(1, Math.round(j / pitch));
          if (Math.abs(j - partial * pitch) > 2 + 0.04 * j) residual += spectrum[j];
        }
        share = fundamental / power;
        if (residual > 0.001 * power || share < 0.48) pitch = 0;
      }
    }
    if (
      run &&
      (!pitch ||
        Math.abs(pitch - run.pitch) > pitch * 0.025 ||
        power > run.power * 1.16 ||
        power < run.power * 0.86 ||
        Math.abs(share - run.share) > 0.014)
    ) {
      close(i);
    }
    if (!pitch) return;
    if (!run) run = { start: i, min: pitch, max: pitch };
    run.min = Math.min(run.min, pitch);
    run.max = Math.max(run.max, pitch);
    run.pitch = pitch;
    run.power = power;
    run.share = share;
  }
  function finish(frames, hop) {
    close(frames);
    return steady.map(([s, e]) => ({ startMs: (s + 5) * hop, endMs: (e - 4) * hop }));
  }
  return { follow, close, finish };
}

// A peak can confirm only one existing attack. Keep its voicing and measured
// release, and return a fresh event if it needs a better onset estimate.
export function guideLines(groups, { ranges, cues }, quiet, eventTrace) {
  const rows = groups.flat().sort((a, b) => a.e.timeMs - b.e.timeMs);
  const keep = new Set();
  let index = 0,
    pause = 0;
  for (const [i, cue] of cues.entries()) {
    const time = cue.timeMs;
    while (quiet[pause]?.endMs <= time) pause++;
    if (quiet[pause]?.startMs <= time) continue;
    while (rows[index]?.e.timeMs < time - 38) index++;
    let closest,
      distance = Infinity;
    // The energy crest of a soft attack can trail its first spectral rise.
    for (let j = index; rows[j]?.e.timeMs <= time + 52; j++) {
      const row = rows[j],
        d = Math.abs(row.e.timeMs - time);
      if (row.e.phraseId === cue.phraseId && !keep.has(row) && d < distance) {
        closest = row;
        distance = d;
      }
    }
    if (closest) {
      keep.add(closest);
      const e = closest.e;
      const precise =
        (e.waveformEdge && distance <= 38) || ((e.trackedSustain || e.tonalHoldEvidence) && distance <= 24);
      closest.e = { ...e, timeMs: precise ? e.timeMs : time, register: cue.register, lineLevel: cue.level };
      const trace = eventTrace?.get(e);
      if (trace) {
        trace.refinedMs = closest.e.timeMs;
        trace.linePeakMs = time;
        eventTrace.set(closest.e, trace);
      }
    } else {
      if (
        cue.fast &&
        cue.level < 1.6 &&
        (!(cues[i - 1]?.timeMs >= time - 185) || !(cues[i + 1]?.timeMs <= time + 185))
      )
        continue;
      const row = { e: cue, rank: cue.strength + 0.1, accent: 0, rhythm: 0, arrival: 0, tonalTexture: true };
      keep.add(row);
      groups[cue.phraseId].push(row);
    }
  }
  let section = 0;
  for (const [id, group] of groups.entries()) {
    group.sort((a, b) => a.e.timeMs - b.e.timeMs);
    groups[id] = group.filter((row) => {
      const e = row.e;
      while (ranges[section]?.endMs <= e.timeMs) section++;
      if (
        keep.has(row) ||
        !(ranges[section]?.startMs <= e.timeMs) ||
        e.timeMs < 50 ||
        (e.waveformEdge && e.confidence >= 0.35) ||
        e.voice?.dyad ||
        (e.envelope?.relative >= 2 &&
          e.bandSpread >= 0.3 &&
          e.confidence >= 0.1 &&
          e.envelope.acousticRise !== false)
      )
        return true;
      const trace = eventTrace?.get(e);
      if (trace) trace.decision = 'continuing-sound';
      return false;
    });
  }
}
