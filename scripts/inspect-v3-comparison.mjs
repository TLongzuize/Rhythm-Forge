// Build a self-contained, read-only review of the frozen WAV fixtures.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

const [folder,destination] = process.argv.slice(2);
const read = file => JSON.parse(readFileSync(join(folder,file)));
const {sections,settings,rows} = read('scores.json');
const data = [];
for (const [title,file] of [['Signal Shift',join(folder,'Signal-Shift.wav')],['Neon Circuit','public/audio/forge-demo.wav']]) {
  const bytes = execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar','22050','-f','f32le','-'],{maxBuffer:4000000});
  const samples = new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
  const analysis = analyzeV3(samples,22050);
  assert.ok(!analysis.analysisGain);
  const prior = generateV3Set(analysis,title,{...settings,compositionRevision:'spectral-1'});
  const labels = sections.filter(s=>(s.name==='neon')===(title==='Neon Circuit'));
  const charts = prior.map(({chart})=>{
    const difficulty = chart.metadata.difficulty;
    const load = id => read(title+'-'+id+'-'+difficulty+'.json').notes;
    return [load('V2'),chart.notes,load('V3')];
  });
  const peaks = Array.from({length:2400},(_,i)=>{
    const chunk = samples.subarray(Math.floor(i*220.5),Math.floor((i+1)*220.5));
    return Math.round(100*Math.sqrt(Math.max(...chunk.map(Math.abs))));
  });
  const revision = read(title+'-V3-expert.json').generator.compositionRevision;
  assert.match(revision, /^[a-z]+-[0-9]+$/);
  data.push({labels,charts,peaks,revision,audio:readFileSync(file).toString('base64')});
}
writeFileSync(destination, `<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Rhythm Forge · So nhịp</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1260px;padding:3vw;background:#0b111a;color:#f4f7ff;font:16px system-ui}
header,nav,footer,.key{display:flex;align-items:center;flex-wrap:wrap;gap:12px}header{justify-content:space-between}
small{color:#78e4d3;letter-spacing:.15em}h1{margin:6px 0 16px;font-size:clamp(24px,4vw,42px)}
button,select{padding:10px 14px;border:1px solid #42506a;border-radius:8px;background:#162232;color:inherit;font:inherit;cursor:pointer}
button:first-child{background:#79e9cf;color:#0c1923;font-weight:750}
nav{margin:12px 0}input{width:100%;accent-color:#79e9cf}canvas{width:100%;display:block;border-radius:10px;touch-action:pan-y}
.key,footer,p{color:#b7c6d9;font-size:14px;line-height:1.6}.key{margin:18px 0 8px}output{font-variant-numeric:tabular-nums}
</style>
<header><div><small>RHYTHM FORGE / CONTOUR-1</small><h1>Đối chiếu nhịp</h1></div>
<select id="song" aria-label="Bài"><option>Signal Shift</option><option>Neon Circuit</option></select></header>
<nav><button id="play">Phát</button><select id="diff" aria-label="Độ khó"><option>Easy</option><option>Normal</option><option selected>Hard</option><option>Expert</option></select>
<select id="zoom" aria-label="Khoảng hiển thị"><option value="2000">2 giây</option><option value="4000" selected>4 giây</option><option value="8000">8 giây</option></select>
<select id="speed" aria-label="Tốc độ"><option value="1">1×</option><option value=".5">0,5×</option></select>
<output id="clock"></output></nav>
<nav id="cuts"></nav><input id="seek" type="range" min="0" max="24000" value="14500" step="1" aria-label="Vị trí">
<div class="key"><span style="color:#ffd374">◆ Nhấn bắt buộc</span><span>· Nốt phụ</span><span>▬ Giữ phím</span><span>Vùng vàng ±25 ms</span></div>
<canvas id="plot" aria-label="Bốn lane trên cùng trục thời gian cho từng engine"></canvas>
<p id="summary"></p>
<footer>Nhấp vào biểu đồ để tua. Đường trắng theo đồng hồ audio của trình duyệt. Thứ tự lane từ trên xuống là D F J K. Mỗi cột tính một lần nhấn dù có nhiều phím. Đây là màn hình phân tích, không dùng để đo độ trễ thiết bị.</footer>
<script>
const tracks=${JSON.stringify(data)}, scores=${JSON.stringify(rows)};
const byId=id=>document.getElementById(id);
const song=byId('song'), diff=byId('diff'), seek=byId('seek'), plot=byId('plot'), ctx=plot.getContext('2d');
const play=byId('play'), speed=byId('speed'), zoom=byId('zoom'), audio=new Audio();
let start=0, scale=0;
function draw(){
 const w=plot.clientWidth,h=474,dpr=window.devicePixelRatio||1,now=+seek.value,span=+zoom.value;
 if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
  plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr);plot.style.height=h+'px';
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#111b29';ctx.fillRect(0,0,w,h);
 const track=tracks[song.selectedIndex], section=track.labels.find(s=>now<s.end)||track.labels.at(-1);
 start=Math.max(0,Math.min(24000-span,now-span*.4));scale=(w-36)/span;
 const x=t=>28+(t-start)*scale;
 function rect(left,top,width,height,color){ctx.fillStyle=color;ctx.fillRect(left,top,width,height)}
 function text(value,left,top,color){ctx.fillStyle=color;ctx.font='13px system-ui';ctx.fillText(value,left,top)}
 for(let i=Math.ceil(start/10);i<Math.min(2400,(start+span)/10);i++){
  const height=track.peaks[i]*.5;rect(x(i*10),40-height/2,Math.max(1,scale*10),height,'#578198');
 }
 const tick=span/(w<600?4:8);
 for(let t=Math.ceil(start/tick)*tick;t<start+span;t+=tick)text((t/1000).toFixed(2),x(t)-12,15,'#c9d7ee');
 const labels=['V2 · Default','V3 · spectral-1','V3 · '+track.revision],colors=['#b3c7ff','#cbacf5','#78e4d3'];
 track.charts[diff.selectedIndex].forEach((notes,i)=>{
  const y=103+i*129;
  text(labels[i],8,y-9,colors[i]);
  for(let lane=0;lane<4;lane++){
   rect(28,y+lane*22,w-36,21,lane<2?'#19283b':'#1b2e39');
   text('DFJK'[lane],10,y+lane*22+15,'#b7c6d9');
  }
  for(const s of track.labels){
   for(const t of s.accents)if(t>=start&&t<=start+span){
    rect(x(t-25),y,50*scale,87,'#ffd37419');rect(x(t),y,1,87,'#ffd37460');
    if(i===0)text('◆',x(t)-5,78,'#ffd374');
   }
   if(i===0)for(const t of s.detail)if(t>=start&&t<=start+span)text('·',x(t)-1,78,'#c3d2ea');
  }
  for(const n of notes){
   if(n.timeMs>start+span||(n.endTimeMs||n.timeMs)<start)continue;
   const top=y+22*n.lane+4, left=x(n.timeMs);
   if(n.endTimeMs)rect(left,top+3,(n.endTimeMs-n.timeMs)*scale,7,colors[i]+'99');
   if(n.timeMs>=start)rect(left-2,top,5,13,colors[i]);
  }
 });
 rect(x(now),22,1.5,h-36,'white');
 byId('clock').textContent=(now/1000).toFixed(3)+' / 24 s';
 const part=scores.filter(s=>s.section===section.name&&s.difficulty===diff.value.toLowerCase());
 byId('summary').textContent='Đoạn '+section.start/1000+'–'+section.end/1000+' giây · '+part.map(s=>s.engine+' bắt '+(section.accents.length-s.missed.length)+'/'+section.accents.length+' mốc, '+s.outside.length+' ngoài mốc, '+s.chords+' hợp âm').join(' · ');
}
function jump(ms){seek.value=ms;audio.currentTime=+seek.value/1000;draw()}
function load(){
 const track=tracks[song.selectedIndex];audio.pause();
 audio.src='data:audio/wav;base64,'+track.audio;audio.playbackRate=+speed.value;
 byId('cuts').replaceChildren();
 for(const [i,section] of track.labels.entries()){
  const b=document.createElement('button');b.textContent=track.labels.length===1?'Nhịp lặp':['Bass và LN','Đổi tempo','Nhịp lệch'][i];
  b.onclick=()=>jump(section.start);byId('cuts').append(b);
 }
 draw();
}
function follow(){if(!audio.paused){seek.value=audio.currentTime*1000;draw();requestAnimationFrame(follow)}}
play.onclick=()=>{if(audio.paused){jump(+seek.value>=23995?0:+seek.value);audio.play()}else audio.pause()};
audio.onplay=()=>{play.textContent='Dừng';follow()};audio.onpause=()=>{play.textContent='Phát'};
song.onchange=load;seek.oninput=()=>jump(+seek.value);diff.onchange=zoom.onchange=window.onresize=draw;
speed.onchange=()=>audio.playbackRate=+speed.value;
plot.onclick=e=>jump(start+(e.offsetX-28)/scale);load();
</script></html>`);
