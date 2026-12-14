// Secondary diagnostic. Keep the reference assignments independent, including
// competition from attacks which are present on only one of the two clocks.
import { matchAttacks } from './onset-matching.mjs';

export function sharedAttacks(heads, flux, network) {
  const indices = (events) => new Map(matchAttacks(heads, events, 25).map(([i, j]) => [j, i]));
  const f = indices(flux),
    n = indices(network);
  const events = matchAttacks(flux, network, 16).map(([i, j]) => {
    const a = flux[i],
      b = network[j],
      t = (a + b) / 2;
    if (f.has(i) && f.get(i) === n.get(j)) return { t, kind: 'hit' };
    let near = Infinity;
    for (const h of heads) {
      if (Math.min(Math.abs(h - a), Math.abs(h - b)) <= 25) return { t, kind: 'disputed' };
      if (Math.abs(h - t) < Math.abs(near)) near = h - t;
    }
    return { t, kind: Math.abs(near) > 60 ? 'gap' : near < 0 ? 'early' : 'late' };
  });
  const pulses = events.filter(({ kind, t }, i) => {
    if (kind !== 'gap' || events[i - 1]?.kind !== 'hit' || events[i + 1]?.kind !== 'hit') return false;
    const left = t - events[i - 1].t,
      right = events[i + 1].t - t;
    return (
      Math.min(left, right) >= 85 &&
      Math.max(left, right) <= 400 &&
      Math.abs(left - right) <= Math.max(20, (0.15 * (left + right)) / 2)
    );
  });
  return { events, pulses };
}
