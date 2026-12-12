import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareAttacks, matchAttacks } from './onset-matching.mjs';

const [root, out] = process.argv.slice(2);
assert(root && out, 'Supply audio_file_to_test and the output directory of replay-v3-audio.mjs.');
const read = (...parts) => JSON.parse(readFileSync(join(...parts)));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const baseline = file => read('benchmarks/v3-event-validation',file+'.json');
// Pin the transcriptions as well as the audio. These five note lists were
// checked against key down/up from the original MIDI with mido.
const transcriptions = {
  train:'6f0022e861b7de728cd8fc30e9061f62faef176ecb5431a13693f426eaa1f89b',
  validation:'ecfb9624e5d2b4c4dd68f068e74cd6cc9f17489d716714d084e0dd9a9504d000',
  test:'d1a64cf71ad2234839eb9cefc281510b24b6994db9bfd9340f81d527cee4ac98',
  'unseen-test':'3169a701b0e5b632929a497ad22c2138b8d9084fb05743f73acb170a5bc35e27',
  'unseen-validation':'5ad6266f8069b4ba4f0ed1bdbad0f28285f3f249d6e734402c1804f24cad7c89'
};
const cuts = baseline('reference').cuts;
const networks = baseline('networks').rows;
const rows = [], ledger = [], tracks = [];
const ascending = (a,b) => a-b;
const group = times => {
  const result = [];
  for (const t of times.toSorted(ascending)) if (!result.length || t-result.at(-1)>25) result.push(t);
  return result;
};

function windows({id,folder,hash:audioHash,durationMs,pcmHash}) {
  const base = join(root,folder,id);
  if (folder==='onset-leveau') {
    const path = base+'.goodlabels.json';
    const split = ['classic2','guitar2','piano1','violin2'].includes(id)?'holdout':'development';
    const control = baseline('annotated-'+split).report.find(r=>r.track===id);
    assert.equal(audioHash,control.audioSha256);
    assert.equal(hash(path),control.consensusSha256);
    const primary = read(path).labels_time.map(t=>1000*t).sort(ascending);
    return [{kind:'human-'+split,start:0,end:durationMs,primary}];
  }
  if (folder==='maestro-v3') {
    const control = baseline('piano').find(r=>r.split===id);
    assert.equal(audioHash,control.wavSha256);
    assert.equal(hash(base+'.midi'),control.midiSha256);
    assert.equal(hash(base+'.json'),transcriptions[id]);
    const primary = group(read(base+'.json').notes.map(n=>n.startMs));
    assert.equal(primary.length, control.stats.v2.heads.annotated);
    return [{kind:'midi',start:0,end:durationMs,primary}];
  }
  return networks.filter(n=>n.sourceSha256===audioHash && n.end!=null).map(n=>{
    const cut = cuts.find(c=>c.track===id && c.start===n.start);
    assert.equal(cut.pcmSha256,pcmHash);
    const primary = n.agreement;
    const candidates = [...n.rnn,...n.cnn,...cut.cues.filter(c=>c.evidence==='agreement').map(c=>c.ms)];
    const secondary = group(candidates.filter(t=>t>=n.start*1000 && t<n.end*1000 &&
      !primary.some(a=>Math.abs(t-a)<=25)));
    return {kind:'machine',start:n.start*1000,end:n.end*1000,primary,secondary};
  });
}

function score(chart, win, id, engine) {
  const {start,end,primary,secondary=[],kind} = win;
  const notes = chart.notes.filter(n=>n.timeMs>=start && n.timeMs<end);
  const heads = [...new Set(notes.map(n=>n.timeMs))].sort(ascending);
  const key = {id,kind,start,end,engine,difficulty:chart.metadata.difficulty};
  const pairs = matchAttacks(heads,primary,25);
  const taken = new Set(pairs.map(([i])=>i));
  const hits = new Map(pairs.map(([i,j])=>[primary[j],heads[i]]));
  const unused = heads.filter((_,i)=>!taken.has(i));
  const missed = primary.filter(t=>!hits.has(t));
  const near = matchAttacks(unused,missed,50);
  const extra = matchAttacks(unused,secondary,25);
  const detail = new Set(extra.map(([i])=>i));
  const metrics = compareAttacks(heads,primary,25);
  assert.equal(hits.size,metrics.matched);
  const gaps = new Set(missed);
  const offsets = near.map(([i,j])=>{
    gaps.delete(missed[j]);
    return [missed[j],unused[i]-missed[j]];
  });
  ledger.push({...key,matchedPairs:[...hits],nearCueAndDelta:offsets,gaps:[...gaps],
    secondaryPairs:extra.map(([i,j])=>[secondary[j],unused[i]]),
    outside:unused.filter((_,i)=>!detail.has(i))});
  rows.push({...key,...metrics,near:near.length,gaps:gaps.size,secondary:extra.length,
    outside:unused.length-extra.length,keys:notes.length,holds:notes.filter(n=>n.type==='hold').length});
}

for (const file of readdirSync(out).sort().filter(f=>/^[a-f0-9]{64}\.json$/.test(f))) {
  const row = read(out,file);
  const {engines,...meta} = row;
  const refs = windows(meta);
  for (const [engine,{charts,digest,elapsedMs}] of Object.entries(engines)) {
    assert.equal(charts.length,4);
    assert.equal(createHash('sha256').update(JSON.stringify(charts.map(c=>c.notes))).digest('hex'),digest);

    for (const chart of charts) {
      for (const win of refs) score(chart,win,row.id,engine);
      const heads = new Set(chart.notes.map(n=>n.timeMs)).size;
      const releases = new Map();
      let conflicts = 0;
      for (const n of chart.notes.toSorted((a,b)=>a.timeMs-b.timeMs)) {
        if (n.timeMs < (releases.get(n.lane) ?? -Infinity)+45) conflicts++;
        if (n.type==='hold') releases.set(n.lane,n.endTimeMs);
      }
      if (conflicts || !heads) process.exitCode = 1;
      tracks.push({...meta,engine,digest,elapsedMs,difficulty:chart.metadata.difficulty,conflicts,
        heads,keys:chart.notes.length,holds:chart.notes.filter(n=>n.type==='hold').length});
    }
  }
}
assert(rows.length && tracks.length);
for (const [name,data] of Object.entries({tracks,scores:rows})) {
  const keys = Object.keys(data[0]);
  const lines = [keys.join(','),...data.map(r=>keys.map(k=>r[k]).join(','))];
  writeFileSync(join(out,name+'.csv'),lines.join('\n')+'\n');
}
writeFileSync(join(out,'ledger.json'),JSON.stringify(ledger));
console.log(tracks.length,'charts,',rows.length,'scores');

const failures = tracks.filter(t=>!t.heads || t.conflicts);
if (failures.length) console.error('FAIL empty or conflicting charts', failures.map(t=>[t.id,t.engine,t.difficulty]));
const holdout = rows.filter(r=>r.kind==='human-holdout' && r.engine==='v3' && r.difficulty==='expert');
if (holdout.length===4) {
  const sum = key => holdout.reduce((s,r)=>s+r[key],0);
  const precision = sum('matched')/sum('detected'), recall = sum('matched')/sum('annotated');
  const pass = precision>=0.9 && recall>=0.9;
  console.log(pass?'PASS':'FAIL','Expert consensus',{precision,recall});
  if (!pass) process.exitCode = 1;
} else console.log('NOT RUN complete Expert consensus');
