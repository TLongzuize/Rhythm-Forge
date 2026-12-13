// Verify the committed results or a local re-run with the same file names.
// Stability still requires the human precision/recall gate in score-v3-audio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const dir = process.argv[2] ?? 'benchmarks/v3-pulse';
const read = path => JSON.parse(readFileSync(path));
const table = path => {
  // The recording tables use only unquoted identifiers and numbers.
  const [header,...rows] = readFileSync(path,'utf8').trim().split(/\r?\n/);
  const names = header.split(',');
  return rows.map(row => {
    const cells = row.split(',');
    assert.equal(cells.length,names.length);
    return Object.fromEntries(names.map((name,i)=>[name,cells[i]]));
  });
};
const refs = read(join(dir,'targets.json'));
const rows = read(join(dir,'timing.json'));
const network = read('benchmarks/v3-event-validation/networks.json').rows.find(
  x => x.start === 200 && x.agreement.length === 149
).agreement.map(t => t-200000);
assert.equal(rows.length,18);
for (const row of rows) {
  const labels = row.kind === 'network' ? network : refs[row.id];
  const match = matchAttacks(row.heads,labels,25);
  const deltas = match.map(([i,j]) => row.heads[i]-labels[j]);
  assert.deepEqual(row.heads,[...new Set(row.heads)].sort((a,b)=>a-b));
  assert.equal(row.strictMatches,matchAttacks(row.heads,labels,10).length);
  assert.equal(row.earlyOver10,deltas.filter(t=>t < -10).length);
  assert.equal(row.lateOver10,deltas.filter(t=>t > 10).length);
  const used = new Set(match.map(([,j])=>j));
  assert.deepEqual(row.misses,labels.filter((_,j)=>!used.has(j)));
  for (const [key,value] of Object.entries(compareAttacks(row.heads,labels,25))) assert.equal(row[key],value);
  if (row.revision !== 'pulse-1') continue;
  const prior = rows.find(r=>r.id===row.id && r.difficulty===row.difficulty && r.kind===row.kind && r.revision==='recovery-1');
  assert(row.matched >= prior.matched && row.strictMatches > prior.strictMatches && row.f1 >= prior.f1);
}
const old = table('benchmarks/v3-recovery/recording-scores.csv');
const next = table(join(dir,'recording-scores.csv'));
assert.equal(next.length,184);
const changes = new Map();
for (const [i,r] of next.entries()) {
  const prior = old[i];
  for (const key of ['id','kind','start','end','difficulty','engine','annotated']) assert.equal(r[key],prior[key]);
  if (r.engine === 'v2' || ['easy','normal'].includes(r.difficulty)) assert.deepEqual(r,prior);
  const diff = Number(r.f1) - Number(prior.f1);
  assert(diff >= -0.050001,[r.id,r.difficulty,diff].join(' '));
  const name = [r.kind,r.engine,r.difficulty].join('/');
  if (!changes.has(name)) changes.set(name,[]);
  changes.get(name).push(diff);
}
for (const [name,deltas] of changes) assert(deltas.reduce((a,b)=>a+b,0)/deltas.length >= -0.020001,name);
console.log('PASS paired timing and 23 regression windows, 4 levels, 2 engines');
const human = next.filter(r=>r.kind==='human-holdout' && r.difficulty==='expert' && r.engine==='v3');
const total = key => human.reduce((sum,r)=>sum+Number(r[key]),0);
const precision = total('matched')/total('detected'), recall = total('matched')/total('annotated');
console.log('Expert human target',precision >= .9 && recall >= .9 ? 'PASS' : 'FAIL',{precision,recall});
