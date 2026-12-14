// Head counts and overlapping stream windows on sorted playable notes.
export function measure(notes) {
  const grouped = Map.groupBy(notes, (n) => n.timeMs);
  const times = [...grouped.keys()].sort((a, b) => a - b);
  const result = {
    heads: times.length,
    keys: notes.length,
    holds: notes.filter((n) => n.type === 'hold').length,
    chords: 0,
    jacks: 0,
    switches: 0,
    streams: 0,
    handstreams: 0,
    rests: 0,
    peakKeys: 0,
  };
  let first = 0,
    keys = 0,
    run = 1;
  for (const [i, t] of times.entries()) {
    const now = grouped.get(t);
    if (now.length > 1) result.chords++;
    keys += now.length;
    while (t - times[first] >= 1000) keys -= grouped.get(times[first++]).length;
    result.peakKeys = Math.max(keys, result.peakKeys);
    if (!i) continue;
    const previous = grouped.get(times[i - 1]),
      gap = t - times[i - 1];
    if (gap >= 600) result.rests++;
    if (gap <= 200 && now.some((n) => previous.some((p) => p.lane === n.lane))) result.jacks++;
    if (previous.length === 1 && now.length === 1 && previous[0].lane < 2 !== now[0].lane < 2)
      result.switches++;
    run = gap <= 180 ? run + 1 : 1;
    if (run >= 4) {
      const widths = times.slice(i - 3, i + 1).map((t) => grouped.get(t).length);
      if (widths.every((w) => w === 1)) result.streams++;
      if (widths.some((w) => w >= 3)) result.handstreams++;
    }
  }
  return result;
}
