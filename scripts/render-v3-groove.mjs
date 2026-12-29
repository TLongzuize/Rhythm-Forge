// Generate the local timing review. Audio is opt-in and limited to the
// licensed Volatile excerpt. Never include the owner's MP3 or the blind key.
import { sharedAttacks } from './shared-attacks.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { matchAttacks, compareAttacks } from './onset-matching.mjs';
const [input, output] = process.argv.slice(2);
assert(output, 'Use the local groove review HTML and a new HTML destination');
const read = file => JSON.parse(readFileSync('benchmarks/' + file + '.json'));
const keys = readFileSync(input, 'utf8').split('\n').find(s => s.startsWith('const data='));
const payload = JSON.parse(keys.slice('const data='.length, -1));
const { candidate, pairs } = payload;
const reprise = candidate === 'reprise-1';
assert(['reprise-1','strike-2','accent-1', 'groove-1'].includes(candidate));
const strike = candidate === 'strike-2';
const accent = reprise || strike || candidate === 'accent-1';
const raw = reprise ? [] : read(strike ? 'v3-bound/timing' : accent ? 'v3-accents/timing' : 'v3-groove/timing');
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
  const record = reprise && read('v3-reprise/outputs/' + (i ? 'galaxy' : 'volatile-reaction'));
  const heads = version => [...new Set(charts[Number(first !== version)].notes.map(n => n.timeMs - (i || reprise ? 1200 : 0)))];
  const previous = revision => reprise ? {
    heads:record.charts.find(c => c.revision === revision && c.difficulty === difficulty).heads
      .filter(t=>t>=start*1000 && t<(i ? 220000 : 44000)).map(t=>t-start*1000)
  } : raw.find(r => r.id === id && r.kind === 'flux' && r.revision === revision && r.difficulty === difficulty);
  assert.deepEqual(heads(candidate), previous(candidate).heads);
  const net = (i ? read('v3-event-validation/networks') : read('v3-groove/networks')).rows
    .find(r => r.start === start && r.track === (i ? 'galaxy' : 'volatile-reaction'));
  const sources = [targets[id], net.agreement.map(t => t - start * 1000)];
  return {
    title, difficulty, start, duration: i ? 20 : 24,
    measurements: sources.map(ref => ({
      ref,
      scores: [heads('v2'), previous(reprise ? 'strike-2' : strike ? 'accent-1' : accent ? 'groove-1' : 'intonation-1').heads, heads(candidate)].map(h => score(h, ref))
    }))
  };
});
let template = readFileSync('benchmarks/v3-groove/timeline.html', 'utf8');
if (reprise) {
  template = template.replace('Ba cặp đã đo trong bài chơi thử.',
    'So V2 mặc định, V3 strike-2 và V3 reprise-1. Cả ba dùng chart tạo từ bài đầy đủ.')
    .replace('Volatile Reaction dùng chart tạo từ đoạn cắt, Galaxy Collapse dùng chart tạo từ cả bài.', '');
}
if (process.argv.includes('--listen')) {
  assert(accent && payload.original && payload.wav);
  // Compare the same sound generated from an excerpt or with full context.
  const full = read((reprise?'v3-reprise':strike?'v3-bound':'v3-accents')+'/outputs/volatile-reaction');
  if (!reprise) cuts[0].title += ' (đoạn cắt)';
  for(const difficulty of (reprise ? ['expert'] : ['hard','expert'])){
    const sets = ['v2',reprise?'strike-2':strike?'accent-1':'groove-1',candidate].map(revision=>
      full.charts.find(r=>r.revision===revision && r.difficulty===difficulty).heads
        .filter(t=>t>=20000 && t<44000).map(t=>t-20000));
    cuts.push({title:'Volatile Reaction (cả bài)',difficulty,start:20,duration:24,
      measurements: cuts[0].measurements.map(({ref})=>({ref,scores:sets.map(h=>score(h,ref))}))});
  }
  // Identify the same shared omissions as the offline audit. For the
  // isolated clip use its own chart, never the whole-file selection.
  for (const cut of cuts) {
    const [flux, network] = cut.measurements;
    const row = flux.scores[2];
    const heads = [...row.times.filter(t => t !== null), ...row.others].sort((a,b) => a-b);
    cut.gaps = sharedAttacks(heads, flux.ref, network.ref).events.filter(
      e => ['early','late','gap'].includes(e.kind)
    );
  }
  // Only the licensed Volatile WAV and the Galaxy identity/alignment metadata.
  const {sha256,bytes,block,probes,start,frames} = payload.original;
  const audio = { ...(reprise ? {leadMs:1200} : {}), original:{sha256,bytes,block,probes,start,frames}, hash:payload.hash, wav:payload.wav };
  const markup = readFileSync('benchmarks/v3-accents/listen.html','utf8')
    .replace('20–44',reprise?'18,8–45,2':'20–44');
  const script = readFileSync('benchmarks/v3-accents/listen.js','utf8')
    .replace('/*AUDIO_ALIGNMENT*/', () => readFileSync('benchmarks/v3-recovery/audio-alignment.js','utf8'))
    .replace('/*SOURCES*/null', () => JSON.stringify(audio).replaceAll('<','\\u003c'));
  template = template.replace('<!--LISTEN-->','')
    .replace('Ba cặp đã đo trong bài chơi thử.', 'So V2 mặc định với V3 '+(strike?'accent-1 và strike-2':'groove-1 và accent-1')+' trên cùng đoạn nhạc.')
    .replace('Volatile Reaction dùng chart tạo từ đoạn cắt, Galaxy Collapse dùng chart tạo từ cả bài.', 'Galaxy dùng chart tạo từ cả bài. Volatile có thêm lựa chọn chart tạo từ đoạn cắt để đối chiếu.')
    .replace('<button id="prev">', () => markup+'<button id="prev">')
    .replace('<!--LISTEN_SCRIPT-->', () => '<script>'+script+'</script>')
    .replace(' Trang không chứa âm thanh.', '');
}
writeFileSync(output, template.replace('/*DATA*/', () => JSON.stringify(cuts).replaceAll('<', '\\u003c')), {flag:'wx'});
