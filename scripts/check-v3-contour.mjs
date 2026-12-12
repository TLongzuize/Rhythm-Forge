// Compare regenerated measurements with the frozen splits and V2/legacy layouts.
// This is a regression check. It does not assign a release status.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const reference = 'benchmarks/v3-contour';
const directory = process.argv[2] ?? reference;
const load = (file, dir=directory) => JSON.parse(readFileSync(join(dir,file+'.json')));
const mean = numbers => numbers.reduce((sum,x)=>sum+x,0)/numbers.length;
const baseline = load('baseline',reference);
const next = load('acceptance');
assert.deepEqual(next.sections,baseline.sections);
assert.deepEqual(next.settings,baseline.settings);
assert.equal(next.rows.length,baseline.rows.length);
const missed = rows => rows.filter(r=>r.engine==='V3').reduce((n,r)=>n+r.missed.length,0);
assert.ok(missed(next.rows) < missed(baseline.rows));
for (const [i,row] of next.rows.entries()) {
  const old = baseline.rows[i];
  for (const field of ['engine','difficulty','section','hash']) assert.equal(row[field],old[field]);
  if (row.engine === 'V2') assert.deepEqual(row,old);
  assert.ok(row.missed.length <= old.missed.length && row.outside.length <= old.outside.length);
}
const neon = next.rows.filter(r=>r.section==='neon' && r.engine==='V3');
assert.ok(neon[2].chords < neon[3].chords && neon[2].switches > neon[3].switches);

for (const split of ['development','holdout']) {
  const frozen = load(split,reference);
  const {tracks,settings} = load(split);
  assert.deepEqual(frozen.settings,settings);
  assert.equal(tracks.length,frozen.tracks.length);
  const changes = new Map();
  for (const [i,{name,pcm,scores}] of tracks.entries()) {
    const expected = frozen.tracks[i];
    assert.equal(name,expected.name);
    assert.equal(pcm,expected.pcm,name);
    for (const engine of ['spectral','v2']) assert.deepEqual(scores[engine],expected.scores[engine],name);
    assert.equal(scores.candidate.length,4);
    for (const [j,chart] of scores.candidate.entries()) {
      const old = scores.spectral[j];
      const label = name+' '+chart.difficulty;
      assert.equal(chart.difficulty,old.difficulty);
      assert.ok(chart.valid && chart.keys && !chart.collisions && !chart.invalidHolds && !chart.close,label);
      if (!old.attacks) continue;
      for (const [set,key] of [['attacks','f1'],['accents','recall'],['polyphony','f1']]) {
        assert.equal(chart[set].annotated,old[set].annotated,label);
        if (!old[set].annotated) continue;
        const delta = chart[set][key]-old[set][key];
        const id = chart.difficulty+' '+set;
        assert.ok(delta >= -.050001,label+' '+key+' '+delta);
        if (!changes.has(id)) changes.set(id,[]);
        changes.get(id).push(delta);
      }
    }
  }
  for (const [id,deltas] of changes) assert.ok(mean(deltas) >= -.020001,split+' '+id);
  const {rows} = load('levels-'+split);
  const levelBase = load('levels-'+split,reference).rows;
  assert.equal(rows.length,levelBase.length);
  const gains = [];
  for (const [i,{results:{original,bounded},level,type,hiss}] of rows.entries()) {
    const ref = levelBase[i];
    assert.deepEqual([level,type,hiss,original],[ref.level,ref.type,ref.hiss,ref.results.original]);
    if (type !== 'plucks' || level === .4) assert.deepEqual(bounded,original);
    else {
      const delta = bounded.f1-original.f1;
      assert.ok(delta >= -.050001);
      gains.push(delta);
    }
  }
  assert.ok(mean(gains)>0);
  console.log('PASS',split,tracks.length,'tracks and',rows.length,'level controls');
}

const voices = load('voices');
const prior = load('voices-before',reference);
assert.equal(voices.length,prior.length);
const improvements = [];
for (const [index,test] of voices.entries()) {
  const control = prior[index];
  for (const prop of ['low','high','level','noise','decay']) assert.equal(test[prop],control[prop]);
  assert.equal(test.scores.length,2);
  for (const [i,row] of test.scores.entries()) {
    const before = control.scores[i];
    assert.equal(row.difficulty,before.difficulty);
    assert.ok(row.attacks.f1 >= before.attacks.f1-.050001);
    if (test.level === .018) improvements.push(row.chords.f1-before.chords.f1);
    else assert.deepEqual(row,before);
  }
}
assert.ok(mean(improvements)>0);
console.log('PASS voice controls, quiet chord F1 change in points', (100*mean(improvements)).toFixed(2));
