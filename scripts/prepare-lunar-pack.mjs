import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { readPackChart } from '../src/packs/format.js';
import { buildRfPack } from './rfpack.mjs';
import { LUNAR_DIFFICULTIES, LUNAR_ID, LUNAR_STAGES } from '../src/lunar/story.js';

const directory = resolve('content/lunar-forge-2027');
const recordings = JSON.parse(await readFile(resolve(directory,'recordings.json'),'utf8'));
const tracks = JSON.parse(await readFile(resolve(directory,'tracks.json'),'utf8'));
if (recordings.length !== 15 || new Set(recordings.map(record => record.sha256)).size !== 15) {
  throw Error('All 15 source recordings must be cleared and distinct.');
}
const chartsDirectory = resolve(directory,'charts');
const pretty = value => JSON.stringify(value,null,2)+'\n';

async function buildCharts() {
  await mkdir(chartsDirectory,{recursive:true});
  const quality = {};
  for (const [id,title,,artist,,mode] of tracks) {
    const audio = resolve(directory,'audio',id+'.mp3');
    const bytes = execFileSync('ffmpeg', ['-v','error','-i',audio,'-ac','1','-ar','22050','-f','f32le','-'],
      {maxBuffer:50*1024*1024});
    const samples = new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength / 4);
    const analysis = analyzeSamples(samples,22050);
    const generated = generateAllRfV2(analysis,title,2027,{ mode,densityScale:.9 });
    if (generated.length !== 4) throw Error(id+' produced an incomplete difficulty set.');
    quality[id] = {};
    for (const {chart} of generated) {
      const {metadata:{difficulty,bpm,offsetMs,difficultyRating,audioDurationMs},notes} = chart;
      if (!LUNAR_DIFFICULTIES.includes(difficulty) || !validateChart(chart).valid || notes.length < 16) {
        throw Error('Invalid generated chart: '+id+' '+difficulty);
      }
      const definition = {
        schemaVersion:1,metadata:{audioDurationMs,bpm,offsetMs,difficultyRating},
        notes:notes.map(({id,timeMs,lane,type,endTimeMs})=>({id,timeMs,lane,type,endTimeMs}))
          .sort((left,right)=>left.timeMs-right.timeMs||left.lane-right.lane),
      };
      const json = pretty(definition);
      await readPackChart(new Blob([json]),{chartId:id+'-'+difficulty,title,artist,difficulty});
      await writeFile(resolve(chartsDirectory,id+'-'+difficulty+'.json'),json);
      const minimumSpacing = [Infinity,Infinity,Infinity,Infinity];
      const ends = [-Infinity,-Infinity,-Infinity,-Infinity];
      let chords = 0;
      for (const [index,note] of definition.notes.entries()) {
        minimumSpacing[note.lane] = Math.min(minimumSpacing[note.lane],note.timeMs-ends[note.lane]);
        ends[note.lane] = note.endTimeMs ?? note.timeMs;
        if (definition.notes[index-1]?.timeMs === note.timeMs) chords++;
      }
      quality[id][difficulty] = {bpm,notes:notes.length,holds:notes.filter(note=>note.type==='hold').length,
        additionalChordNotes:chords,notesPerSecond:notes.length*1000/audioDurationMs,
        shortestLaneClearanceMs:Math.min(...minimumSpacing),durationMs:audioDurationMs};
    }
    console.log(title, Object.fromEntries(Object.entries(quality[id]).map(([difficulty,row])=>[difficulty,row.notes])));
  }
  await writeFile(resolve(directory,'chart-analysis.json'),pretty(quality));
}

if (process.argv.includes('--charts')) await buildCharts();
else {
  for (const record of recordings) {
    const bytes = await readFile(resolve(directory,'audio',record.id+'.mp3'));
    if (bytes.length !== record.distributedBytes ||
        createHash('sha256').update(bytes).digest('hex') !== record.distributedSha256) {
      throw Error('The recording differs from its licensed source record: '+record.id);
    }
  }
  const songs = recordings.map(({id,title,artist,recording}) => ({
    id,title,artist:artist+' · '+recording,audio:'audio/'+id+'.mp3',artwork:'artwork/'+id+'.jpg',
    charts:LUNAR_DIFFICULTIES.map(difficulty=>({id:(id==='the-last-night-of-binh-ngo'?'last-night-binh-ngo':id)+'-'+difficulty,path:'charts/'+id+'-'+difficulty+'.json',difficulty})),
  }));
  if (!LUNAR_STAGES.every(stage=>songs.some(song=>song.id===stage.id))) throw Error('Song inventory is missing event stages.');
  const manifest = {
    format:'1.0',id:LUNAR_ID,name:'LUNAR FORGE 2027',author:'Rhythm Forge',
    description:'THE FIRST DAWN. Fifteen rhythm arrangements for a Vietnamese Tết fantasy, with four difficulties per song. Install this optional pack in a Forge Universe v0.5.0 build with the official Lunar event provider to open the expedition.',
    version:'1.0.0',type:'expansion',capabilities:['music','theme'],game:{min:'0.5.0'},dependencies:[],
    license:{name:'Soundtrack CC BY 4.0',notice:'Licensed recordings by Scott Buckley (https://www.scottbuckley.com.au/library/), Shane Ivers (https://www.silvermansound.com/) and Neon Husky (https://neonhusky.dev/free/). CC BY 4.0 terms: https://creativecommons.org/licenses/by/4.0/. The artist field retains original titles. Complete performances re-encoded to MP3. Preserve the companion LICENSES.md when sharing this pack.',redistribute:true},
    artwork:'artwork/event-key-art.jpg',preview:'audio/spring-rush.mp3',
    theme:{id:'lunar-vermilion',name:'Lunar Vermilion',accent:'#a51f29'},songs,
    assets:['artwork/event-key-art.jpg',...songs.flatMap(song=>[song.audio,song.artwork,...song.charts.map(chart=>chart.path)])],
  };
  await writeFile(resolve(directory,'manifest.json'),pretty(manifest));
  const {archive,result} = await buildRfPack(directory);
  const output = resolve(process.argv[2] || 'artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack');
  await mkdir(resolve(output,'..'),{recursive:true});
  await writeFile(output,new Uint8Array(await archive.arrayBuffer()));
  const assets = Object.fromEntries(result.manifest.assets.map(row=>[row.path,row.sha256]));
  await writeFile(resolve('src/lunar/release-assets.js'),
    'export const LUNAR_RELEASE_ASSETS = Object.freeze('+pretty(assets).trim()+');\n');
  const license = '# LUNAR FORGE 2027 soundtrack credits\n\n' +
    'The recordings below are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The full performances were re-encoded to 192 kbps MP3. No musical edits were made. The stage labels are names within the game. Keep these credits with any redistributed recording or pack.\n\n' +
    recordings.map(row=>'- **'+row.title+'** · “'+row.recording+'” by '+row.artist+'. [Artist source]('+row.source+')').join('\n')+'\n\n' +
    'The event illustrations were generated for this project. No third-party artwork from the music pages is included.\n';
  await writeFile(resolve('content/lunar-forge-2027/LICENSES.md'),license);
  await writeFile(resolve(output,'../LICENSES.md'),license);
  await writeFile(resolve(output,'../asset-provenance.json'),pretty({recordings,packAssets:result.manifest.assets}));
  await writeFile(resolve('src/lunar/credits.js'),'export const LUNAR_CREDITS = Object.freeze('+pretty(
    recordings.map(({id,title,recording,artist,source,license})=>({id,title,recording,artist,source,license}))).trim()+');\n');
  console.log(output, archive.size, result.songs.length, result.songs.reduce((size,song)=>size+song.charts.length,0));
}
