// Offline measurements. Times stay in the decoder's frame until this step.
import assert from 'node:assert/strict';
import { matchAttacks } from './onset-matching.mjs';
import { sharedAttacks } from './shared-attacks.mjs';
import { measure } from './v3-geometry.mjs';

const clocks = ['flux', 'network'];
export const pct = (m, n) => (n ? (100 * m) / n : null);

export function shape(chart, shift = 0) {
  const lag = (shift * 1000) / 22050;
  const keys = chart.keys
    .map(([t, l, e]) => [t - lag, l, e ? e - lag : 0])
    .sort(([t, l], [u, r]) => t - u || l - r);
  const heads = [...new Set(keys.map((k) => k[0]))];
  return { keys, heads };
}

export function geometry({ keys }) {
  const row = measure(keys.map(([timeMs, lane, e]) => ({ timeMs, lane, type: e ? 'hold' : 'tap' })));
  let left = 0,
    closedPeak = 0;
  const last = [];
  for (const [i, [t, l, e]] of keys.entries()) {
    while (t - keys[left][0] > 1000) left++;
    closedPeak = Math.max(closedPeak, i - left + 1);
    assert(!(l in last) || t > last[l], 'Lane overlaps another head or release');
    last[l] = e || t;
  }
  return { ...row, closedPeak };
}

// Head and key agreement on entire recordings. For each ordered sequence,
// pairing the earliest feasible pair maximizes cardinality at fixed tolerance.
// Compare keys by lane and type. Holds also have to end within the tolerance.
function similar(a, b, key) {
  let j = 0,
    n = 0;
  for (const x of a) {
    const t = key ? x[0] : x;
    while (j < b.length && (key ? b[j][0] : b[j]) < t - 25) j++;
    if (j === b.length) break;
    if ((key ? b[j][0] : b[j]) > t + 25) continue;
    if (key && Math.abs(x[2] - b[j][2]) > 25) continue;
    j++;
    n++;
  }
  return n;
}

export function agreement(a, b) {
  let sameKeys = 0;
  for (let l = 0; l < 4; l++)
    for (const hold of [true, false]) {
      const isKey = ([, lane, e]) => lane === l && !!e === hold;
      sameKeys += similar(a.keys.filter(isKey), b.keys.filter(isKey), true);
    }
  return {
    headSum: a.heads.length + b.heads.length,
    keySum: a.keys.length + b.keys.length,
    sameHeads: similar(a.heads, b.heads, false),
    sameKeys,
  };
}

export function evaluate(heads, { start, end, flux, network }, added = new Set()) {
  const times = heads.filter((t) => t >= start && t < end);
  const local = times.map((t) => t - start);
  const tally = {
    heads: local.length,
    unsupported: 0,
    joint: 0,
    hit: 0,
    early: 0,
    late: 0,
    gap: 0,
    disputed: 0,
  };
  const errors = {};
  const { events } = sharedAttacks(local, flux, network);
  tally.joint = events.length;
  for (const e of events) tally[e.kind]++;
  for (const t of local)
    if (!flux.some((x) => Math.abs(x - t) <= 40) && !network.some((x) => Math.abs(x - t) <= 40))
      tally.unsupported++;
  for (const [clock, targets] of Object.entries({ flux, network })) {
    const pairs = matchAttacks(local, targets, 25);
    errors[clock] = pairs.map(([i, j]) => local[i] - targets[j]);
    tally[clock] = targets.length;
    tally[clock + '25'] = pairs.length;
    tally[clock + '10'] = matchAttacks(local, targets, 10).length;
    tally[clock + 'AddedHits'] = pairs.filter(([i]) => added.has(times[i])).length;
    tally[clock + 'Unmatched'] = local.length - pairs.length;
    tally[clock + 'Missed'] = targets.length - pairs.length;
  }
  return { tally, errors };
}

export function pool(rows) {
  assert(rows.length);
  const tally = {},
    errors = { flux: [], network: [] };
  for (const row of rows) {
    for (const [k, n] of Object.entries(row.tally)) tally[k] = (tally[k] ?? 0) + n;
    for (const clock of clocks) errors[clock].push(...row.errors[clock]);
  }
  return { tally, errors };
}

export function summarize({ tally, errors }) {
  const row = { ...tally, jointPct: pct(tally.hit, tally.joint) };
  const quantile = (a, q) => a[Math.ceil(a.length * q) - 1] ?? null;
  for (const clock of clocks) {
    const signed = errors[clock].slice().sort((a, b) => a - b);
    const abs = signed.map(Math.abs).sort((a, b) => a - b);
    row[clock + 'F1'] = pct(2 * signed.length, tally[clock] + tally.heads);
    row[clock + 'SignedMedian'] = quantile(signed, 0.5);
    row[clock + 'Median'] = quantile(abs, 0.5);
    row[clock + 'P95'] = quantile(abs, 0.95);
  }
  return row;
}

// Every old gesture must still be present. New heads are >=65 ms from
// their neighbours and a shifted gesture travels at most 56 ms.
export function changes(before, after) {
  const old = Map.groupBy(before.keys, ([t]) => t);
  const next = Map.groupBy(after.keys, ([t]) => t);
  const added = new Set(),
    moved = [];
  const missing = before.heads.filter((t) => !next.has(t));
  const fingers = (keys) => keys.map(([, lane, end]) => [lane, end]);
  for (const [t, keys] of next) {
    if (old.has(t)) {
      assert.deepEqual(fingers(keys), fingers(old.get(t)));
      continue;
    }
    const i = missing.findIndex(
      (u) =>
        Math.abs(t - u) <= 56 &&
        old.get(u).length === keys.length &&
        old.get(u).every((k, j) => k[1] === keys[j][1]),
    );
    assert(keys.every((k) => !k[2]));
    if (i === -1) {
      assert.equal(keys.length, 1);
      added.add(t);
    } else moved.push([missing.splice(i, 1)[0], t]);
  }
  assert.deepEqual(missing, [], 'Unaccounted original attacks');
  return { added, moved };
}
