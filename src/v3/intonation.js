// Two measurements of the same attack, centred at the same time. A short
// difference resolves fast notes. The wider one discounts energy that was
// already present at a neighbouring pitch, e.g. a sustained, moving string.
export function lineTracker(edges, binHz, frames) {
  const history = Array.from({ length:5 }, () => new Float32Array(edges.length));
  const direct = new Float32Array(frames), drift = new Float32Array(frames);
  const treble = new Float32Array(frames), bass = new Float32Array(frames);
  const active = new Uint8Array(frames);
  const lowEnd = edges.findIndex(k => k*binHz >= 240);
  const highStart = edges.findIndex(k => k*binHz >= 4000);
  function observe(i, power) {
    const now = history[i%5], prior = history[(i+3)%5], old = history[(i+1)%5];
    let total = 0, lo = 0, hi = 0, short = 0, long = 0;
    for (let b = 0; b < power.length; b++) {
      total += power[b];
      if (b < lowEnd) lo += power[b];
      if (b >= highStart) hi += power[b];
      const level = now[b] = Math.log1p(5000 * Math.sqrt(power[b]));
      short += Math.max(0, level-prior[b]);
      long += Math.max(0, level-Math.max(old[b-1] ?? 0,old[b],old[b+1] ?? 0));
    }
    if (total > .000004) {
      active[i] = 1;
      treble[i] = Math.sqrt(hi/total);
      bass[i] = lo/total;
    }
    if (i >= 4) direct[i-1] = short;
    if (i >= 6) drift[i-2] = long;
  }
  function finish(hop) {
    const ranges = [], cues = [];
    const smooth = (x,i) => (x[i-2]+4*x[i-1]+6*x[i]+4*x[i+1]+x[i+2])/16;
    const rise = new Float32Array(frames);
    const prefix = new Float64Array(frames+1);
    for (let i = 0; i < frames; i++) {
      if (i >= 4 && i < frames-3) rise[i] = smooth(direct,i)**.7 * smooth(drift,i)**.3;
      prefix[i+1] = prefix[i]+rise[i];
    }
    const peaks = new Float32Array(frames);
    for (let i = 5; i < frames-4; i++) {
      if (rise[i] <= rise[i+1] || rise[i] < rise[i-1]) continue;
      const a = Math.max(0,i-100), b = Math.min(frames,i+101);
      const level = rise[i] / Math.max(2,(prefix[b]-prefix[a])/(b-a));
      if (level < 1.12) continue;
      let j = 2;
      while (j <= 8 && rise[i-j] <= rise[i] && rise[i+j] < rise[i]) j++;
      if (j > 8) peaks[i] = level;
    }
    // Evaluate the texture over five seconds around each one-second block.
    // Outside a continuous, narrow-register passage leave pulse-1 in charge.
    const sec = Math.round(1000/hop);
    for (let start = 0; start < frames; start += sec) {
      const first = Math.max(0,start-2*sec), last = Math.min(frames,start+3*sec);
      const n = last-first;
      const mean = (prefix[last]-prefix[first])/n;
      if (mean < 2 || mean > 8 || n < 2*sec) continue;
      let lo = 0, hi = 0, count = 0, strong = 0, sharp = 0, weak = 0;
      for (let i = first; i < last; i++) {
        count += active[i];
        if (peaks[i] >= 1.22) weak++;
        if (peaks[i] >= 1.6) strong++;
        if (peaks[i] >= 3) sharp++;
        lo += bass[i];
        hi += treble[i];
      }
      if (count < n*.94 || hi > n*.032 && lo > n*.04) continue;
      const seconds = n/sec;
      if (strong < 1.4*seconds && sharp < .8*seconds) continue;
      const cutoff = Math.min(2.25,Math.max(1.20, 2.54 - .27 * weak/seconds + .18 * sharp/seconds));
      const end = Math.min(frames,start+sec);
      const prev = ranges.at(-1);
      if (prev?.endMs === start*hop) prev.endMs = end*hop;
      else ranges.push({ startMs:start*hop, endMs:end*hop });
      for (let i = Math.max(5,start); i < Math.min(end,frames-4); i++) {
        const level = peaks[i];
        if (level < cutoff) continue;
        const timeMs = (i-.9)*hop;
        const old = cues.at(-1);
        if (timeMs - (old?.timeMs ?? -Infinity) < 60) {
          if (level <= old.level) continue;
          cues.pop();
        }
        const strength = Math.min(.6,level*.18);
        cues.push({ timeMs, level, strength, confidence:strength, band:bass[i] > .5 ? 0 : 1, bandSpread:0,
          recovery:'line', sustainEndMs:timeMs });
      }
    }
    return { ranges, cues };
  }
  return { observe, finish };
}

// A peak can confirm only one existing attack. Keep its voicing and measured
// release, and return a fresh event if it needs a better onset estimate.
export function guideLines(groups, { ranges, cues }, quiet, eventTrace) {
  const rows = groups.flat();
  const keep = new Set();
  let index = 0, pause = 0;
  for (const cue of cues) {
    const time = cue.timeMs;
    while (quiet[pause]?.endMs <= time) pause++;
    if (quiet[pause]?.startMs <= time) continue;
    while (rows[index]?.e.timeMs < time-38) index++;
    let closest, distance = Infinity;
    for (let i = index; rows[i]?.e.timeMs <= time+38; i++) {
      const row = rows[i], d = Math.abs(row.e.timeMs-time);
      if (row.e.phraseId === cue.phraseId && !keep.has(row) && d < distance) {
        closest = row;
        distance = d;
      }
    }
    if (closest) {
      keep.add(closest);
      const e = closest.e;
      if (e.waveformEdge || e.trackedSustain || e.tonalHoldEvidence || e.holdEvidence) continue;
      closest.e = { ...e, timeMs:time };
      const trace = eventTrace?.get(e);
      if (trace) {
        trace.refinedMs = time;
        eventTrace.set(closest.e,trace);
      }
    } else {
      const row = { e:cue, rank:cue.strength+.1, accent:0, rhythm:0, arrival:0, tonalTexture:true };
      keep.add(row);
      groups[cue.phraseId].push(row);
    }
  }
  let section = 0;
  for (const [id, group] of groups.entries()) {
    group.sort((a,b)=>a.e.timeMs-b.e.timeMs);
    groups[id] = group.filter(row => {
      const e = row.e;
      while (ranges[section]?.endMs <= e.timeMs) section++;
      if (keep.has(row) || !(ranges[section]?.startMs <= e.timeMs) || e.timeMs < 50 ||
          e.waveformEdge || e.trackedSustain || e.tonalHoldEvidence) return true;
      const trace = eventTrace?.get(e);
      if (trace) trace.decision = 'continuing-sound';
      return false;
    });
  }
}
