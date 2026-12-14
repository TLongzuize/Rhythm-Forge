// Generate a small audio-free local timeline from exactly the three scored
// review pairs. Never include the source recording or the blind letter key.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { matchAttacks, compareAttacks } from './onset-matching.mjs';
const [input, output] = process.argv.slice(2);
assert(output, 'Use the local groove review HTML and a new HTML destination');
const read = file => JSON.parse(readFileSync('benchmarks/' + file + '.json'));
const keys = readFileSync(input, 'utf8').split('\n').find(s => s.startsWith('const data='));
const { candidate, pairs } = JSON.parse(keys.slice('const data='.length, -1));
assert.equal(candidate, 'groove-1');
const raw = read('v3-groove/timing');
const targets = read('v3-pulse/targets');
function score(heads, ref) {
  const pairs = matchAttacks(heads, ref, 25);
  const used = new Set(pairs.map(([i]) => i));
  const times = new Map(pairs.map(([i,j]) => [j, heads[i]]));
  return {
    ...compareAttacks(heads, ref, 25),
    strict: matchAttacks(heads, ref, 10).length,
    times: ref.map((_,j) => times.get(j) ?? null),
    others: heads.filter((_,i) => !used.has(i))
  };
}
const cuts = pairs.slice(0, 3).map(({ title, first, charts }, i) => {
  const id = i ? 'galaxy' : 'volatile';
  const start = i ? 200 : 20;
  const difficulty = charts[0].metadata.difficulty;
  const heads = version => [...new Set(charts[Number(first !== version)].notes.map(n => n.timeMs - (i ? 1200 : 0)))];
  const previous = revision => raw.find(r => r.id === id && r.kind === 'flux' && r.revision === revision && r.difficulty === difficulty);
  assert.deepEqual(heads(candidate), previous(candidate).heads);
  const net = (i ? read('v3-event-validation/networks') : read('v3-groove/networks')).rows
    .find(r => r.start === start && r.track === (i ? 'galaxy' : 'volatile-reaction'));
  const sources = [targets[id], net.agreement.map(t => t - start * 1000)];
  return {
    title, difficulty, start, duration: i ? 20 : 24,
    measurements: sources.map(ref => ({
      ref,
      scores: [heads('v2'), previous('intonation-1').heads, heads(candidate)].map(h => score(h, ref))
    }))
  };
});
const template = readFileSync('benchmarks/v3-groove/timeline.html', 'utf8');
writeFileSync(output, template.replace('/*DATA*/', () => JSON.stringify(cuts).replaceAll('<', '\\u003c')), {flag:'wx'});
