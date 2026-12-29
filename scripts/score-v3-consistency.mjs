// Re-score stored charts offline. This cannot test the current generator or playback.
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { controls, levels, numeric, references, reserve, root } from './v3-audio-set.mjs';
import { sharedAttacks } from './shared-attacks.mjs';
import { matchAttacks } from './onset-matching.mjs';

const { values, positionals } = parseArgs({
  options: {
    dir: { type: 'string', default: root + '/reference' },
    csv: { type: 'boolean' },
    reserve: { type: 'boolean' },
  },
  allowPositionals: true,
});
const group = values.reserve ? reserve : controls;
const songs = positionals.length ? positionals : group;
assert.equal(new Set(songs).size, songs.length, 'Duplicate recording');
assert(
  songs.every((s) => group.includes(s)),
  'Unknown recording or mixed control/reserve sets',
);

function tally() {
  return {
    heads: 0,
    joint: 0,
    hit: 0,
    gap: 0,
    early: 0,
    late: 0,
    disputed: 0,
    flux: 0,
    flux25: 0,
    flux10: 0,
    network: 0,
    network25: 0,
    network10: 0,
  };
}

function measure(heads, { start, end, flux, network }) {
  const local = heads.filter((t) => t >= start && t < end).map((t) => t - start);
  const row = tally();
  row.heads = local.length;
  const { events } = sharedAttacks(local, flux, network);
  row.joint = events.length;
  for (const event of events) row[event.kind]++;
  for (const [name, targets] of Object.entries({ flux, network })) {
    row[name] = targets.length;
    for (const ms of [10, 25]) row[name + ms] = matchAttacks(local, targets, ms).length;
  }
  return row;
}

function percentage(n, d) {
  return d ? ((100 * n) / d).toFixed(3) : 'NA';
}
const columns = ['scope', 'engine', ...Object.keys(tally()), 'jointHitPct', 'fluxF1Pct', 'networkF1Pct'];
const rows = [];
function report(scope, engine, row) {
  rows.push([
    scope,
    engine,
    ...Object.values(row),
    percentage(row.hit, row.joint),
    percentage(2 * row.flux25, row.heads + row.flux),
    percentage(2 * row.network25, row.heads + row.network),
  ]);
}
const pooled = new Map();
let expected;
for (const song of songs) {
  const { sets } = numeric(values.dir, song);
  const { windows, excerpt } = references(song);
  const versions = Object.keys(sets).sort();
  expected ??= versions;
  assert.deepEqual(versions, expected, 'Mixed engine revisions in ' + song);
  for (const [engine, charts] of Object.entries(sets)) {
    assert.equal(charts.length, levels.length, song + ' ' + engine);
    if (!pooled.has(engine)) pooled.set(engine, tally());
    for (const [index, chart] of charts.entries()) {
      if (!values.csv && index < 2) continue;
      const heads = [...new Set(chart.keys.map((key) => key[0]))].sort((a, b) => a - b);
      const name = song + '/' + levels[index];
      for (const w of windows) {
        const row = measure(heads, w);
        if (values.csv) report(name + '/' + w.start, engine, row);
        if (index >= 2) for (const k of Object.keys(row)) pooled.get(engine)[k] += row[k];
      }
      // Excerpts have their own labels. Never count them twice in the pool.
      if (excerpt) report(name + '/excerpt', engine, measure(heads, excerpt));
    }
  }
}
for (const [engine, row] of pooled) report('H+E/' + songs.length, engine, row);
if (values.csv) {
  for (const row of [columns, ...rows]) console.log(row.join(','));
} else {
  console.log('Stored charts only | Hard + Expert | ' + values.dir);
  const show = ([scope, engine, n, total, hits, ...rest]) =>
    console.log(
      scope.padEnd(33),
      engine.padEnd(11),
      String(n).padStart(6),
      (hits + '/' + total).padStart(13),
      ...rest.slice(-3).map((s) => s.padStart(9)),
    );
  show(columns);
  rows.forEach(show);
}
