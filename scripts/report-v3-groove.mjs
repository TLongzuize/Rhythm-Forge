// One row per cut, reference, revision and difficulty. All scores are
// relative to that particular diagnostic. Chords have a single head.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { matchAttacks, compareAttacks } from './onset-matching.mjs';

const root = process.argv[2] || 'benchmarks/v3-groove';
const read = name => JSON.parse(readFileSync(join(root, name + '.json')));
const network = (process.argv[3] ? JSON.parse(readFileSync(process.argv[3])) : read('networks')).rows;
const galaxy = JSON.parse(readFileSync('benchmarks/v3-event-validation/networks.json'))
  .rows.find(r => r.track === 'galaxy' && r.start === 200);
const refs = JSON.parse(readFileSync('benchmarks/v3-pulse/targets.json'));
const rows = [];
function score(song, start, kind, targets, { revision, difficulty, heads, patterns }) {
  const signed = matchAttacks(heads, targets, 25).map(([i,j]) => heads[i] - targets[j]);
  const row = {
    song, start, kind, difficulty, revision, ...compareAttacks(heads, targets, 25),
    strictMatches: matchAttacks(heads, targets, 10).length,
    earlyOver10: signed.filter(t => t < -10).length, lateOver10: signed.filter(t => t > 10).length,
    keys: patterns?.keys, peakKps: patterns?.peakKeys, holds: patterns?.holds, chords: patterns?.chords,
    jacks: patterns?.jacks, switches: patterns?.switches, streams: patterns?.streams,
    handstreams: patterns?.handstreams, rests: patterns?.rests
  };
  rows.push(row);
}
function compare(song, start, flux, ref, results) {
  const net = ref?.agreement.map(t => t - 1000 * start);
  // Post hoc diagnosis, not another acceptance gate. Require two network
  // pickers plus a flux peak within 10 ms. The middle of the two clocks
  // is only an estimate. Other chart heads may be musically appropriate.
  const joint = net && matchAttacks(net, flux, 10).map(([i,j]) => (net[i] + flux[j]) / 2);
  for (const result of results) {
    score(song, start, 'flux', flux, result);
    if (net) {
      score(song, start, 'network', net, result);
      score(song, start, 'intersection', joint, result);
    }
  }
}
const transfer = read('transfer').rows;
const sources = [...transfer, ...read('volatile').rows];
assert.equal(network.length, 14);
assert.equal(sources.length, network.length);
for (const { song, start, targets, samples, results } of sources) {
  const ref = network.find(r => r.track === song && r.start === start);
  assert(ref);
  assert.equal(ref.end, start + 24);
  const audio = readFileSync(join('public/winter', song + '.mp3'));
  assert.equal(createHash('sha256').update(audio).digest('hex'), ref.sourceSha256);
  assert.deepEqual(ref.agreement, [...new Set(ref.agreement)].sort((a, b) => a - b));
  assert(ref.agreement.every(t => t >= start * 1000 && t < start * 1000 + (samples * 1000) / 22050));
  compare(song, start, targets, ref, results);
}
const timing = read('timing');
for (const [id, start, ref] of [
  ['galaxy', 200, galaxy], ['galaxyReserve', 300],
  ['volatile', 20, network.find(r => r.track === 'volatile-reaction' && r.start === 20)],
  ['volatileReserve', 80, network.find(r => r.track === 'volatile-reaction' && r.start === 80)]
]) {
  const results = timing.filter(r => r.id === id && r.kind === 'flux');
  assert.equal(results.length, 4);
  compare(id.startsWith('galaxy') ? 'galaxy' : 'volatile-clip', start, refs[id], ref, results);
}
// A diagnostic for a single systematic delay. Never fit the tested song.
for (const { song, start, targets, results } of transfer) {
  for (const { difficulty, revision, heads } of results) {
    const deltas = [];
    for (const cut of transfer) {
      if (song === cut.song) continue;
      const { heads: other } = cut.results.find(r => r.difficulty === difficulty && r.revision === revision);
      for (const [i,j] of matchAttacks(other, cut.targets, 25)) deltas.push(other[i] - cut.targets[j]);
    }
    deltas.sort((a,b) => a - b);
    const delay = deltas[Math.ceil(deltas.length / 2) - 1];
    assert(Number.isFinite(delay));
    score(song, start, 'other-five-offset', targets, {
      difficulty, revision, heads: heads.map(t => t - delay)
    });
    rows.at(-1).subtractedMs = +delay.toFixed(4);
  }
}
const fields = [...Object.keys(rows[0]), 'subtractedMs'];
console.log(fields.join(','));
for (const row of rows) console.log(fields.map(k => row[k]).join(','));
