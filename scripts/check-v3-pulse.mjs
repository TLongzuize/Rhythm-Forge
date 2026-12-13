// Verify the committed results or a local re-run with the same file names.
// Stability still requires the human precision/recall gate in score-v3-audio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const intonation = process.argv.includes('--intonation');
const dir = process.argv.slice(2).find(p=>!p.startsWith('--')) ??
  (intonation ? 'benchmarks/v3-intonation' : 'benchmarks/v3-pulse');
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
const refs = read(join(intonation ? 'benchmarks/v3-pulse' : dir,'targets.json'));
const frozen = intonation && read('benchmarks/v3-pulse/timing.json').filter(r=>r.revision==='pulse-1');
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
  if (intonation) {
    const control = frozen.find(r=>r.id===row.id && r.difficulty===row.difficulty && r.kind===row.kind);
    assert(control);
    if (row.revision === 'pulse-1') assert.deepEqual(row,control);
    else {
      assert.equal(row.revision,'intonation-1');
      assert(row.matched >= control.matched && row.strictMatches >= control.strictMatches);
      assert(row.unmatchedHeads <= control.unmatchedHeads);
    }
    continue;
  }
  if (row.revision !== 'pulse-1') continue;
  const prior = rows.find(r=>r.id===row.id && r.difficulty===row.difficulty && r.kind===row.kind && r.revision==='recovery-1');
  assert(row.matched >= prior.matched && row.strictMatches > prior.strictMatches && row.f1 >= prior.f1);
}
if (intonation) for (const ref of frozen) for (const revision of ['pulse-1','intonation-1'])
  assert.equal(rows.filter(r=>r.id===ref.id && r.difficulty===ref.difficulty && r.kind===ref.kind && r.revision===revision).length,1);
const old = table(intonation ? 'benchmarks/v3-pulse/recording-scores.csv' : 'benchmarks/v3-recovery/recording-scores.csv');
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

if (intonation) {
  assert(precision >= .9 && recall >= .9);
  const sensitivity = read(join(dir,'sensitivity.json'));
  assert.deepEqual(sensitivity.flags,[]);
  assert.equal(sensitivity.rows.length,432);
  const grouped = Map.groupBy(sensitivity.rows.filter(r=>r.revision==='intonation-1'),
    r=>[r.variant,r.split,r.difficulty].join('/'));
  assert.equal(grouped.size,24);
  for (const [name, cases] of grouped) {
    const changes = cases.map(r=>{
      const prior = sensitivity.rows.find(x=>x.revision==='pulse-1' && x.track===r.track &&
        x.pcmHash===r.pcmHash && x.difficulty===r.difficulty && x.variant===r.variant);
      assert(prior && r.detected && r.annotated===prior.annotated && r.f1>=prior.f1-.050001, name);
      return r.f1-prior.f1;
    });
    assert(changes.reduce((a,b)=>a+b,0)/cases.length >= -.020001,name);
  }
  const bends = read(join(dir,'bends.json'));
  assert.equal(bends.length,36*8);
  assert.equal(bends.filter(r=>r.compositionRevision==='intonation-1' && !r.extraHeads).length,36*4);
  for (const split of ['development','reserve']) {
    const {rows} = read(join(dir,'motion-'+split+'.json'));
    assert.equal(rows.length,12);
    const motion = new Map();
    for (const {kind,targets,results} of rows) {
      assert.equal(results.length,8);
      for (const r of results) {
        assert.deepEqual(r.heads,[...new Set(r.heads)].sort((a,b)=>a-b));
        for (const [key,value] of Object.entries(compareAttacks(r.heads,targets,25))) assert.equal(r[key],value);
        const errors = matchAttacks(r.heads,targets,25).map(([i,j])=>r.heads[i]-targets[j]);
        assert.equal(r.early,errors.filter(e=>e < -10).length);
        assert.equal(r.late,errors.filter(e=>e > 10).length);
        if (kind==='vibrato') assert(r.detected <= 1);
        if (r.compositionRevision!=='intonation-1') continue;
        const old = results.find(x=>x.compositionRevision==='pulse-1' && x.difficulty===r.difficulty);
        assert(old);
        if (kind!=='vibrato') assert(r.f1 >= old.f1-.050001);
        if (kind!=='bowed' || !['hard','expert'].includes(r.difficulty)) continue;
        const sum = motion.get(r.difficulty) ?? [0,0,0,0];
        sum[0]+=old.motion.right; sum[1]+=old.motion.eligible;
        sum[2]+=r.motion.right; sum[3]+=r.motion.eligible;
        motion.set(r.difficulty,sum);
      }
    }
    assert.equal(motion.size,2);
    for (const [level,[a,b,c,d]] of motion) {
      assert(c/d > a/b);
      console.log('PASS',split,level,'melodic direction',a+'/'+b,'to',c+'/'+d);
    }
  }
  console.log('PASS paired renderings, harmonic bends and articulated lines');
}
