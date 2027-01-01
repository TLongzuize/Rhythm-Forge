import {execFileSync} from 'node:child_process';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {detect} from './detector.mjs';
const base=fileURLToPath(new URL('../../',import.meta.url));
process.chdir(base);
const scratch=mkdtempSync(join(tmpdir(),'rf-round2-'));
process.on('exit',()=>rmSync(scratch,{recursive:true,force:true}));
cpSync(join(base,'src'),join(scratch,'src'),{recursive:true});
const strikePath=join(scratch,'src/v3/strike.js');
const strike=readFileSync(strikePath,'utf8');
if(!strike.includes('function placeStrikes(')) throw Error('Missing placement function');
writeFileSync(strikePath,strike.replace('function placeStrikes(','export function placeStrikes('));
const {analyzeV3,interpretTimeline}=await import(pathToFileURL(join(scratch,'src/v3/timeline.js')));
const {placeStrikes}=await import(pathToFileURL(strikePath));
const {numeric,references,recordings,root}=await import(base+'/scripts/v3-audio-set.mjs');
const {shape,evaluate,summarize,pool,geometry}=await import(base+'/scripts/v3-clarity-metrics.mjs');
const song=process.argv[2], path=recordings(process.env.RF_AUDIO_DIR || 'validation/audio_file_to_test')(song);
const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path,'-ac','1','-ar','22050','-f','f32le','-'],{maxBuffer:128e6});
const pcm=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
const analysis=analyzeV3(pcm,22050), timeline=interpretTimeline(analysis);
const peaks=detect(pcm,22050);
const stored=numeric(root+'/subdivide',song).sets['clarity-4'];
const refs=references(song);
const results=[];
for(const level of [2,3]){
 const before=shape(stored[level]);
 const notes=before.keys.map(([timeMs,lane,endTimeMs])=>({timeMs,lane,type:endTimeMs?'hold':'tap',...(endTimeMs?{endTimeMs}:{})}));
 const edits=[];
 const after=placeStrikes(timeline,notes,peaks,80,edits,true);
 const heads=[...new Set(after.map(n=>n.timeMs))].sort((a,b)=>a-b);
 const added=new Set(edits.map(e=>e.note.timeMs));
 geometry({keys:after.map(n=>[n.timeMs,n.lane,n.endTimeMs||0]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])});
 const b=pool(refs.windows.map(w=>evaluate(before.heads,w)));
 const a=pool(refs.windows.map(w=>evaluate(heads,w,added)));
 const ex=refs.excerpt;
 results.push({level,added:added.size,before:summarize(b),after:summarize(a),
  excerpt:ex?{before:summarize(evaluate(before.heads,ex)),after:summarize(evaluate(heads,ex,added)),
    added:[...added].filter(t=>t>=ex.start&&t<ex.end)}:null});
}

console.log(song,JSON.stringify(results.map(r=>({level:r.level,added:r.added,
 flux:[r.before.fluxF1,r.after.fluxF1,r.after.fluxAddedHits],
 network:[r.before.networkF1,r.after.networkF1,r.after.networkAddedHits],
 joint:[r.before.hit,r.after.hit],excerpt:r.excerpt&&{added:r.excerpt.added.length,flux:[r.excerpt.before.flux25,r.excerpt.after.flux25],network:[r.excerpt.before.network25,r.excerpt.after.network25]}}))));
