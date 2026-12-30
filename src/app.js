import { LUNAR_COSMETICS, LUNAR_DIFFICULTIES, LUNAR_EVENT_ID, LUNAR_ID, LUNAR_STAGES, LUNAR_STORY } from './lunar/story.js';
import { LUNAR_ACHIEVEMENTS, lunarAchievements, lunarChapterProgress, lunarClaimSeal, lunarEquip, lunarPassport, lunarRecordIsTrusted, lunarStage, lunarStageUnlocked, nextLunarProgress } from './lunar/event.js';
import { createLunarBoss, drawLunarBossCue, lunarBossWindow, resolveLunarStrike } from './lunar/boss.js';
import { lunarHubMarkup, lunarLineMarkup, lunarPackInvitation, lunarResultsMarkup, lunarWordmark, seasonalHubMarkup, lunarLanterns } from './lunar/interface.js';
import { LUNAR_PORTRAITS } from './lunar/portraits.js';
import { resolveSavedPackContent, savedPackContentMessage } from './packs/save-content.js';
import { comparePackVersions, isPackId, matchesPackRange, slicePackAsset } from './packs/format.js';
import { canMarkPackDamaged, createPackRegistry } from './packs/registry.js';
import { officialDemoProject, officialPackProviders, officialWinterProject, WINTER_PACK_ID } from './packs/official.js';
import { packManagerMarkup, selectedPackRecord } from './packs/manager-ui.js';
import { createTrainerChart, measurePracticeGoal, nextAdaptiveRate, practiceHighlights, practicePageMarkup, setlistChart, setlistDifficulties, trainerMetronome } from './rf-practice.js';
import { WINTER_CHARTS } from './winter-charts.js';
import { distributionEdition } from './rf-edition.js';
import { craftWinterCosmetic, createWinterBoss, discoverWinterSnowflake, findWinterStage, strikeWinterBoss, WINTER_COSMETICS, WINTER_EVENT, WINTER_TRACKS, winterAsset, winterBossPhase, winterPlayProgress, winterStageUnlocked, winterState } from './rf-winter.js';
import { advanceWinterBoss, WINTER_BOSS_IDS, WINTER_CLUES, WINTER_MUSIC_GUIDE, winterBossJournal, winterLyricAt, winterStoryChange, winterStoryLines, winterSurveyWeek } from './rf-winter.js';
import { WINTER_FEATURED_VOCALS, winterTrackAvailable } from './rf-winter.js';
import { WINTER_ATTACK_NAMES, winterAttackVisual, winterControlAt, winterInterference, winterNoteVisual, winterReceptorVisual } from './rf-winter.js';
import { winterDialogueMarkup, winterIntroMarkup, winterMarkup, winterSpotlight } from './rf-winter-ui.js';
import { winterAtmosphere, winterFestoon, winterHomeOrnaments, winterIntroOrbit, winterWreath } from './rf-winter-ui.js';
import { calculatePlayRp, hashRfChart, isPackChartId, projectLiveRp, rankedPlayEligibility, rfSongGroup, RF_DIFFICULTY_VERSION, RF_REPLAY_VERSION, RF_RP_VERSION, totalRfPoints, unifiedDifficulty } from './rf-points.js';
import { awardsForForgePlay, deriveForgeProgression, forgeEarnedProfileRewards } from './rf-progression.js';
import { rfCheckpointMarkup, rfSaveMarkup } from './rf-save-ui.js';
import { inspectRfSave, rfSaveCapabilities } from './rf-save.js';
import { mergeRfAccountSnapshots } from './rf-save-merge.js';
import { runRfSaveTask } from './rf-save-client.js';
import { accountMarkup } from './rf-account-ui.js';
import { accountUuid, bgmTrackBlob, commitRfAccountSnapshot, commitRfPlayRecord, createAccountRecord, createLocalPin, deleteRfAccount, duplicateRfAccount, getRfGuest, insertRfAccount, isAccountId, migrateLegacyRfAccount, normalizeAccountText, openRfAccountDb, readLegacyRfRecords, readRfStore, readRfAccountSnapshot, saveRfBestResult, saveRfCheckpoint, scopedRfRequest, storeBgmTrackMedia, updateRfAccount, verifyLocalPin, writeRfProject } from './rf-accounts.js';
import { planAutoplay, planReplay } from './autoplay.js';
import { advanceV3Clock, v3InputDelay, beginPlaybackCountdown, completePlaybackResume, createPlaybackSession, pausePlaybackMedia, playbackCountdownLabel, RESUME_COUNTDOWN_MS, suspendPlayback } from './playback-session.js';
import { checkGenerationDestination, createGenerationManager, generationIsActive, projectRevision } from './generation-manager.js';
import { DEFAULT_SETTINGS, DIFFICULTIES, JUDGEMENT_TIERS, LANE_COLORS, analyzeAudioFile, clamp, createDemoCharts, judgeDelta, validateChart } from './core.js';
import { calculateScoreV2, createScoreV2Recorder, getJudgementAccuracyRatio, gradeForScoreV2, normalizeScoreGrade, SCORE_V2_VERSION } from './score-v2.js';
import { analyzePlay, updatePlayerSkillProfile, PERFORMANCE_ALGORITHM_VERSION } from './performance-analysis.js';

const root = document.querySelector('#root');
// Load the HUD face before the first gameplay frame.
void document.fonts?.load('700 20px Orbitron').catch(() => {});
const DEFAULT_AUTOPLAY_ACCURACY = 98;
const AUTOPLAY_LABELS = { perfect:'Autoplay', human:'Autoplay like human', replay:'Replay' };
function autoplayAccuracy(value){
  const number=Number(value);
  return value==null||value===''||!Number.isFinite(number)?DEFAULT_AUTOPLAY_ACCURACY:clamp(number,0,100);
}
const AUDIO_DEMO = './public/audio/forge-demo.wav';
const APP_VERSION = document.querySelector('meta[name="application-version"]')?.content;
const edition = distributionEdition(document.querySelector('meta[name="rhythm-forge-edition"]')?.content);
const packRegistry = createPackRegistry({ gameVersion: APP_VERSION, builtins: officialPackProviders(edition, AUDIO_DEMO) });
let packCatalog = packRegistry.builtins(), packRefreshGeneration = 0, packPreviewGeneration = 0;
const packPreviewUrls = new Set();
const packUi = { query: '', filter: 'all', sort: 'featured', selected: null };
const winterBrandAvailable = packCatalog.has(WINTER_PACK_ID);
const winterCampaignAvailable = () => !!packCatalog.get(WINTER_PACK_ID)?.active;
const winterLiteNotice = "You're playing Rhythm Forge Lite Edition. The complete Winter Forge 2026 experience is available in the Web and Full editions.";
const GENERATOR_OPTIONS = {
  v1: { name: 'RF Generator V1', subtitle: 'Our Legacy Generator' },
  v2: { name: 'RF Generator V2', subtitle: 'Our Advanced Generator', status: 'Default' },
  v3: {
    name: 'RF Generator V3', subtitle: 'Next-Generation Chart Generator', status: 'Experimental',
    description: 'V3 is under active development. Some charts may have inaccurate note detection, missing chords, or inconsistent difficulty. For reliable generation, use V2.',
  },
};
const NCS_URL = 'https://ncs.io/usage-policy';
const REMEMBER_ACCOUNT='rfv040-active-account';
const RF_RELEASES_URL='https://github.com/TLongzuize/Rhythm-Forge/releases';
let releaseInfo=null,versionStatus='';
const DEVICE_SETTINGS=new Set(['offset','keys','orientation']);
const accountDrafts=new Map();
const preferredReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const winterMusicOrder=[...WINTER_FEATURED_VOCALS.map(id=>WINTER_TRACKS.findIndex(track=>track.id===id)),
  ...WINTER_TRACKS.map((_,index)=>index).filter(index=>!WINTER_TRACKS[index].archived&&!WINTER_FEATURED_VOCALS.includes(WINTER_TRACKS[index].id))];
const winterView={panel:'expedition',chapter:'village',difficulty:'easy',status:'',surveyWeek:winterSurveyWeek(),effects:{},music:{enabled:false,index:winterMusicOrder[0],volume:.26,muted:false,lyrics:false}};
let winterPreview=null,winterTransitionTimer=0;
let winterMix=0;
let trainingObjectUrl=null,lastPractice=null;
let setlist=[],setRun=null;
const saveUi={controller:null,status:'',file:null,encrypted:false,preview:null,checkpoints:[],handles:new Map()};
let switchingAccount=false;
const state = {
  screen: 'home', projects: [], project: null, chart: null, charts: [], settings: loadSettings(),
  audioFile: null, audioSrc: AUDIO_DEMO, audioName: 'forge-demo.wav', analysis: null, diagnostics: null,
  seed: loadSettings().seed, genEngine:'v2', bpmOverride: '', offsetOverride: '', density: 1, confidence: .1, difficulty: 'normal',
  analyzing: false, progress: 0, analysisError: '', paused: false, autoplayBlocked: false, result: null, bestResults: [],
  toast: '', backgroundUrl: '', backgroundType: '', mobileNavOpen: false, confirmDelete: null,
  account:null, accounts:[], localPlays: [], bgmTracks: [], playerProfile: null, searchQuery: '', diffFilter: 'all',
};
let dbPromise;
let mediaObjectUrl = null;
let correctedV3Url = null, correctedV3Source = null;
function releaseV3Playback(){
  if(correctedV3Url)URL.revokeObjectURL(correctedV3Url);
  correctedV3Url=null;correctedV3Source=null;
}
let songArtworkUrl = null;
let backgroundMedia = null;
let backgroundVideo = null;
const dirtyProjectIds=new Set();
const accountId=()=>state.account?.id??null;
const newId=()=>globalThis.crypto?.randomUUID?.()??`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const generationManager=createGenerationManager({
  execute:executeGeneration,
  commit:saveGeneratedProject,
  onChange:generationChanged,
  createId:newId,
});
let game = null;
let gameRaf = 0;
let editorRaf = 0;
let gameObserver = null;
let editorObserver = null;
let editorZoom = 1.5;
let editorSnap = '1/4';
let editorShowWaveform = true;
let editorSelectedId = null;
let editorUndo = [];
let editorRedo = [];
let editorNotice = 'Choose Tap or Hold, then click an empty lane. Select a note to edit.';
let editorTool = 'tap';
let lastLogoToggleAt = 0;
let bgmUnlocked = false;
let songResumeId = null;
let audioUnlocked = false;
let pulseBeat = 0;
let rfReadyResolve;
const rfReady = new Promise(r => { rfReadyResolve = r; });
let currentBgmId = null;
let currentPreviewId = null;
let currentBgmUrl = '';
let currentPreviewUrl = '';
let visualizerRaf = 0;
const pulseAnalyserByAudio = new WeakMap();
let toastTimer = 0;

// ---- Smooth audio clock -------------------------------------------------
// currentTime can advance in steps. Keep legacy interpolation for existing
// modes. V3 waits for the media clock and limits interpolation during stalls.
const clk={moving:false,ct:-1,pn:0,est:0,last:0,skipVis:null};
const playOffsetMs=()=>game?game.settings.offset+game.chartOffset:0;
let latCtx=null;
function primeLatency(){try{if(!latCtx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)latCtx=new AC({latencyHint:'interactive'});}latCtx?.resume?.();}catch{}}
function outputLatencyMs(){try{return latCtx?clamp(((latCtx.outputLatency||0)+(latCtx.baseLatency||0))*1000,0,250):0;}catch{return 0;}}
// Gameplay uses a native media element. The separate menu AudioContext
// cannot tell us its output delay. Keep legacy compensation outside V3.
function playbackLatencyMs(chart){
  return chart?.generator?.engine==='rf-v3'?0:outputLatencyMs();
}
function resetClock(){
  const now=performance.now(),position=audio.currentTime*1000;
  clk.inputCount=0;clk.coarseTicks=0;clk.moving=false;clk.ct=clk.est=position;clk.pn=clk.last=now;
}
function songMs(){
  if(game?.playback.frozenTime!=null)return game.playback.frozenTime;
  const ct=audio.currentTime*1000,pn=performance.now();
  if(lead.on){const rem=state.paused?lead.rem:Math.max(0,lead.end-pn);return playbackBounds().start-rem-playbackLatencyMs(game?.chart)+playOffsetMs();}
  if(game?.chart.generator?.engine==='rf-v3')advanceV3Clock(clk,audio,ct,pn);
  else if(audio.paused||audio.ended){clk.ct=ct;clk.pn=pn;clk.est=ct;clk.last=pn;}
  else{
    if(ct!==clk.ct){clk.ct=ct;clk.pn=pn;}
    const target=clk.ct+(pn-clk.pn)*audio.playbackRate,dt=clk.last?pn-clk.last:0;clk.last=pn;
    if(!clk.est||Math.abs(target-clk.est)>90)clk.est=target;
    else{clk.est+=dt*audio.playbackRate;clk.est+=(target-clk.est)*.12;}
  }
  const ms=clk.est-playbackLatencyMs(game?.chart)+playOffsetMs();
  if(state.screen==='game')updateSkip(clk.est);
  return ms;
}
function inputSongMs(event){
  const now=songMs();
  if(game?.chart.generator?.engine!=='rf-v3'||!event?.isTrusted||game.autoplay||
    lead.on||state.paused||game.playback.frozenTime!=null)return now;
  return now-v3InputDelay(clk,event.timeStamp);
}
function updateSkip(ms){const first=game?.chart?.notes?.[0]?.timeMs||0,vis=first>6000&&ms<first-3500&&!state.paused;if(vis===clk.skipVis)return;clk.skipVis=vis;const b=document.getElementById('osu-skip');if(b)b.classList.toggle('show',vis);}
function skipIntro(){
  const first=game?.chart?.notes?.[0]?.timeMs||0;
  if(state.paused||first<=6000)return;
  if(game?.autoplay)seekSpectator(first-2500);
  else{
    audio.currentTime=(first-2500)/1000;
    if(game.chart.generator?.engine==='rf-v3')resetClock();
  }
}
const lead={on:false,end:0,rem:0,timer:0,tick:0,attempt:null};
let selId=null,resultReplay=null;
const audio = document.createElement('audio');
audio.preload = 'auto'; audio.volume = state.settings.volume; audio.src = AUDIO_DEMO; audio.id = 'global-audio'; audio.style.display = 'none'; audio.crossOrigin='anonymous'; document.body.append(audio);
const previewAudio=document.createElement('audio');previewAudio.preload='none';previewAudio.volume=state.settings.volume*.82;previewAudio.crossOrigin='anonymous';previewAudio.id='song-preview-audio';previewAudio.style.display='none';document.body.append(previewAudio);
const winterAudio=document.createElement('audio');winterAudio.preload='none';winterAudio.loop=false;
const bgmAudio=document.createElement('audio');bgmAudio.preload='auto';bgmAudio.loop=false;bgmAudio.volume=state.settings.bgmVolume??.22;bgmAudio.crossOrigin='anonymous';bgmAudio.id='menu-bgm-audio';bgmAudio.style.display='none';document.body.append(bgmAudio);
audio.addEventListener('ended', () => { if(state.screen!=='game'||game?.playback.phase!=='playing'||!audio.ended)return;if(game.settings.practiceMode&&!game.autoplay?.replay)resetPracticeLoop();else finishGame(); });
previewAudio.addEventListener('ended',()=>{stopSongPreview();resumeMenuMusic();});
audio.addEventListener('error',()=>{
  if(!state.project?.packRecord||audio.currentSrc!==state.audioSrc||!['loader','game'].includes(state.screen))return;
  if(state.screen==='loader')clearLoader();
  route('library');
  showToast('This browser could not decode the pack recording.');
});
bgmAudio.addEventListener('ended',()=>{if(currentBgmUrl)URL.revokeObjectURL(currentBgmUrl);currentBgmUrl='';void playNextBgm();});
// Only menu audio drives the pulse. Keep gameplay on the native media path so
// WebKit can pause and resume a recording without the Web Audio source graph.
for(const media of [previewAudio,bgmAudio]){media.addEventListener('play',()=>{attachAudioPulse(media);startAudioPulse();});media.addEventListener('pause',startAudioPulse);}


function attachAudioPulse(media){
  if(pulseAnalyserByAudio.has(media))return pulseAnalyserByAudio.get(media);
  try{primeLatency();if(!latCtx||latCtx.state!=='running')return null;
    const source=latCtx.createMediaElementSource(media),analyser=latCtx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.3;source.connect(analyser);analyser.connect(latCtx.destination);
    const node={analyser,data:new Uint8Array(analyser.frequencyBinCount),prev:new Float32Array(analyser.frequencyBinCount),avg:.02,lastBeat:0};pulseAnalyserByAudio.set(media,node);return node;}catch{return null;}
}
function spawnPulseRing(){
  if(state.settings.reducedMotion||preferredReducedMotion.matches||document.hidden)return;
  const host=document.querySelector('.lz-logo-gap');if(!host)return;
  if(host.querySelectorAll('.rf-pulse-ring').length>5)return;
  const ring=document.createElement('i');ring.className='rf-pulse-ring';ring.addEventListener('animationend',()=>ring.remove());host.append(ring);
}
// Beat detector: low/mid spectral flux against a running average. Drives --rf-beat (fast attack, exponential decay)
// so the logo and icons kick on the actual drum hits instead of tracking raw loudness.
function startAudioPulse(){
  if(visualizerRaf)return;
  let last=performance.now();
  const root=document.documentElement;let lastBeatVar=-1,lastLevelVar=-1;
  const tick=now=>{visualizerRaf=0;const dt=Math.min(64,Math.max(1,now-last));last=now;
    // The intro has its own choreography. Avoid repainting the covered menu on every beat.
    if(document.getElementById('rf-splash'))return;
    if(state.screen==='game'){
      pulseBeat=0;
      root.style.removeProperty('--rf-beat');
      root.style.removeProperty('--rf-audio-level');
      return;
    }
    if(latCtx&&latCtx.state==='suspended')latCtx.resume().catch(()=>{});
    const media=!previewAudio.paused?previewAudio:!bgmAudio.paused?bgmAudio:null;let level=0;
    pulseBeat*=Math.exp(-dt/150);
    if(media&&!state.settings.reducedMotion&&!preferredReducedMotion.matches){const node=pulseAnalyserByAudio.get(media)||attachAudioPulse(media);
      if(node){node.analyser.getByteFrequencyData(node.data);const d=node.data,pv=node.prev;let flux=0,low=0;
        for(let i=1;i<8;i++){const v=d[i]/255,diff=v-pv[i];if(diff>0)flux+=diff;pv[i]=v;low+=v;}
        low/=7;level=Math.min(1,low*1.15);
        // Kick/bass onsets only (47–330 Hz), adaptive threshold, 230 ms refractory period => one pulse per drum hit, not per hi-hat.
        const thr=Math.max(.3,node.avg*2.1);
        if(flux>thr&&low>.2&&now-node.lastBeat>230){node.lastBeat=now;pulseBeat=Math.max(pulseBeat,Math.min(1,.65+flux*.3));spawnPulseRing();}
        node.avg=node.avg*.9+flux*.1;}}
    if(pulseBeat<.01)pulseBeat=0;
    const b=Math.round(pulseBeat*100)/100,l=Math.round(level*100)/100;
    if(b!==lastBeatVar){lastBeatVar=b;root.style.setProperty('--rf-beat',String(b));}
    if(l!==lastLevelVar){lastLevelVar=l;root.style.setProperty('--rf-audio-level',String(l));}
    if(media||pulseBeat>0)visualizerRaf=requestAnimationFrame(tick);};
  visualizerRaf=requestAnimationFrame(tick);
}
async function loadBgmTracks(owner){
  const saved=await dbRequest('bgmTracks','readonly','getAll',undefined,owner);
  return mergeBuiltInBgm(saved);
}
function mergeBuiltInBgm(saved){
  if(!winterCampaignAvailable())return saved.filter(track=>!track.winterFile);
  const soundtrack=winterMusicOrder.map(index=>WINTER_TRACKS[index]).map(track=>({
    id:'winter-bgm-'+track.id,name:track.title,winterFile:track.file,builtIn:true,
  }));
  const reserved=new Set(soundtrack.map(track=>track.id));
  return [...soundtrack,...saved.filter(track=>!reserved.has(track.id))];
}
function pauseMenuBgm(){if(!bgmAudio.paused)bgmAudio.pause();}
function menuMusicAllowed(){
  return bgmUnlocked&&state.settings.bgmEnabled&&screenEventBrand()!==LUNAR_EVENT_ID&&!['game','loader'].includes(state.screen)&&previewAudio.paused&&(root.querySelector('[data-pack-audio]')?.paused ?? true);
}
function resumeMenuBgm(){
  if(!currentBgmId||!bgmAudio.src||bgmAudio.ended){void playNextBgm();return;}
  bgmAudio.volume=state.settings.bgmVolume??.22;
  if(bgmAudio.paused)void bgmAudio.play().catch(()=>{});
}
function playNextBgm(){
  if(!menuMusicAllowed()||winterView.music.enabled||!state.bgmTracks.length)return Promise.resolve();
  const pool=state.bgmTracks.filter(track=>track.id!==currentBgmId);
  const track=currentBgmId ? pool[Math.floor(Math.random()*pool.length)]||state.bgmTracks[0] : state.bgmTracks[0];
  const source=track.winterFile?winterAsset(track.winterFile):track.src;
  const blob=bgmTrackBlob(track);
  if(!blob&&!source)return Promise.resolve();
  pauseMenuBgm();
  if(currentBgmUrl)URL.revokeObjectURL(currentBgmUrl);
  currentBgmUrl=blob?URL.createObjectURL(blob):'';
  currentBgmId=track.id;bgmAudio.src=currentBgmUrl||source;bgmAudio.currentTime=0;
  bgmAudio.volume=Number(state.settings.bgmVolume??.22);
  return bgmAudio.play().catch(()=>{});
}
function unlockMenuAudio(){bgmUnlocked=true;try{primeLatency();}catch{}if(state.screen!=='game'&&previewAudio.paused)resumeMenuMusic();}
// After a play session the song the player just left keeps playing in the menus (osu!-style) instead of a random BGM.
function resumeMenuMusic(){
  if(!menuMusicAllowed()){
    pauseWinterMusic();pauseMenuBgm();return;
  }
  const id=songResumeId;songResumeId=null;
  if(winterView.music.enabled){void syncWinterMusic();return;}
  pauseWinterMusic();
  if(id&&state.projects.some(p=>p.id===id)){previewProject(id);if(!previewAudio.paused||currentPreviewId===id)return;}
  resumeMenuBgm();
}
function chooseBgmFiles(){
  let input=document.getElementById('menu-bgm-file');
  if(!input){
    input=document.createElement('input');
    input.id='menu-bgm-file';input.type='file';input.accept='audio/*,.mp3,.wav,.ogg,.flac,.m4a';input.multiple=true;input.hidden=true;
    input.addEventListener('change',async()=>{
      const files=Array.from(input.files||[]);
      const owner=accountId();
      if(files.length)await addBgmFiles(files,owner);
      input.value='';
    });
    document.body.append(input);
  }
  input.click();
}
async function addBgmFiles(files,owner){
  if(!owner){showToast('Local storage is required to save music.');return;}
  const valid=[...files].filter(file=>file.type.startsWith('audio/')||/\.(mp3|wav|ogg|oga|flac|m4a|aac|webm)$/i.test(file.name));
  if(!valid.length){showToast('Choose one or more audio files.');return;}
  let added=0,rejected=0;
  for(const file of valid){
    if(file.size>150*1024*1024){rejected++;continue;}
    try{
      const track=await storeBgmTrackMedia({id:'bgm-'+newId(),name:file.name,blob:file,addedAt:Date.now()});
      await dbRequest('bgmTracks','readwrite','put',track,owner);
      if(owner===accountId())state.bgmTracks.push(track);
      added++;
    }catch{rejected++;}
  }
  if(owner!==accountId())return;
  render();
  showToast(added+' background track(s) added.'+(rejected?' '+rejected+' could not be saved. Check file sizes and browser storage.':''));
  if(bgmUnlocked)resumeMenuMusic();
}
async function removeBgmTrack(id){
  const owner=accountId(),track=state.bgmTracks.find(item=>item.id===id);
  if(!owner||!track||track.builtIn)return;
  try{await dbRequest('bgmTracks','readwrite','delete',id,owner);}
  catch{if(owner===accountId())showToast('The background track could not be removed.');return;}
  if(owner!==accountId())return;
  state.bgmTracks=state.bgmTracks.filter(item=>item.id!==id);
  if(currentBgmId===id){
    pauseMenuBgm();bgmAudio.removeAttribute('src');bgmAudio.load();
    if(currentBgmUrl)URL.revokeObjectURL(currentBgmUrl);
    currentBgmUrl='';currentBgmId=null;resumeMenuMusic();
  }
  render();
}
let previewGeneration=0;
function stopSongPreview(){previewGeneration++;stopWinterPreview();previewAudio.pause();previewAudio.removeAttribute('src');previewAudio.load();if(currentPreviewUrl){URL.revokeObjectURL(currentPreviewUrl);currentPreviewUrl='';}currentPreviewId=null;}
async function previewProject(id){
  bgmUnlocked=true;
  const project=libraryProjects().find(item=>item.id===id);
  if(!project||currentPreviewId===id&&!previewAudio.paused)return;
  stopSongPreview();
  const generation=previewGeneration;
  let blob=project.audioBlob,src;
  try{
    if(project.packRecord)blob=await packRegistry.asset(project.packRecord,project.packSong.audio,{verify:true});
    if(generation!==previewGeneration||state.screen!=='library')return;
    if(blob){currentPreviewUrl=URL.createObjectURL(blob);src=currentPreviewUrl;}
    else if(project.sourceUrl)src=project.sourceUrl(project.audioName);
    else if(project.audioName==='forge-demo.wav')src=AUDIO_DEMO;
    else if(state.project?.id===id&&state.audioSrc)src=state.audioSrc;
    if(!src)throw Error('Preview audio is unavailable. Re-import the original track to listen.');
    pauseMenuBgm();pauseWinterMusic();currentPreviewId=id;previewAudio.src=src;
    previewAudio.currentTime=0;previewAudio.volume=state.settings.volume*.82;
    await previewAudio.play();
  }catch(error){if(generation===previewGeneration)showToast(error.message);}
}

document.addEventListener('click', onClick);
document.addEventListener('pointerup',e=>{const laneButton=e.target.closest?.('[data-action="touch-lane"]');if(laneButton&&game)releaseHoldsForLane(Number(laneButton.dataset.lane));});
document.addEventListener('pointercancel',e=>{const laneButton=e.target.closest?.('[data-action="touch-lane"]');if(laneButton&&game)releaseHoldsForLane(Number(laneButton.dataset.lane));});
document.addEventListener('change', onChange);
document.addEventListener('input', onInput);
document.addEventListener('keydown', onGlobalKeyDown);
window.addEventListener('beforeunload', () => { releaseV3Playback(); if (mediaObjectUrl) URL.revokeObjectURL(mediaObjectUrl); if(songArtworkUrl) URL.revokeObjectURL(songArtworkUrl); if (state.backgroundUrl) URL.revokeObjectURL(state.backgroundUrl); });

function icon(name, size = 16) {
  const p = {
    wave: '<path d="M2 10h2l2-6 3 12 3-9 2 5h2l2-3 2 1"/>', home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    library: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 6h8M8 9h6"/>',
    wand: '<path d="m15 4 5 5M3 21l12-12M5 3v4M3 5h4M17 15v4m-2-2h4"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    game: '<path d="M6 12h4m-2-2v4m7-3h.01M18 13h.01"/><path d="M7 7h10a4 4 0 0 1 3.8 2.8l1.2 4.4A3 3 0 0 1 19.1 18a3 3 0 0 1-2.1-.9l-2-2.1H9l-2 2.1A3 3 0 0 1 1.9 14l1.3-4.2A4 4 0 0 1 7 7z"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    lantern: '<path d="M12 2v3M8 5h8M8 18h8M12 18v4M8 5c-4 2-4 10 0 13m8-13c4 2 4 10 0 13M9 6c-1 5-1 7 0 11m6-11c1 5 1 7 0 11"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 5l3 2 3-2M9 19l3-2 3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>', pause: '<path d="M7 4h4v16H7zM15 4h4v16h-4z" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>', save: '<path d="M5 3h12l4 4v14H3V3z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>', trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
    check: '<path d="m5 12 4 4L19 6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v3"/>', redo: '<path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0-6 6v3"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7m9 2h-7"/>', file: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M13 2v7h7M8 14h8M8 18h8"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', gauge: '<path d="M4 19a9 9 0 1 1 16 0"/><path d="m12 13 5-5m-6 7a2 2 0 1 0 2-2"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 15h8"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3h.01"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || p.wave}</svg>`;
}
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function rfLogoSvg(size=28){return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" fill="none" aria-hidden="true" focusable="false"><path d="M32 3 57 17.5v29L32 61 7 46.5v-29L32 3Z" fill="currentColor" fill-opacity=".16"/><path d="M32 3 57 17.5v29L32 61 7 46.5v-29L32 3Z" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/><rect x="17" y="30" width="6" height="14" rx="3" fill="currentColor"/><rect x="26" y="20" width="6" height="24" rx="3" fill="currentColor"/><rect x="35" y="25" width="6" height="19" rx="3" fill="currentColor"/><rect x="44" y="34" width="6" height="10" rx="3" fill="currentColor"/></svg>`;}
function brandMark(size=28,extra=''){return `<span class="rf-brand-mark ${extra}" style="--brand-size:${size}px" aria-hidden="true">${rfLogoSvg(size)}</span>`;}
function formatDuration(ms) { if(!ms)return '—';const s=Math.floor(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
function safeHexColor(value,fallback='#ffffff'){const color=String(value||'').trim();return /^#[0-9a-f]{6}$/i.test(color)?color:fallback;}
function hexRgba(value,alpha=1){const color=safeHexColor(value),n=parseInt(color.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${clamp(alpha,0,1)})`;}
function migrateChartV23(chart){
  if(!chart?.metadata)return chart;
  const existing=chart.generator?.tempoMap?.segments;
  if(Array.isArray(existing)&&existing.length)return chart;
  const bpm=clamp(Number(chart.metadata.bpm)||120,30,300),duration=Math.max(1,Number(chart.metadata.audioDurationMs)||1),offset=Number(chart.metadata.offsetMs)||0;
  return {...chart,generator:{...(chart.generator||{}),runtimeMigration:'tempo-map-fallback-v1',tempoMap:{version:1,firstBeatMs:offset,globalBpm:bpm,confidence:0,lowConfidence:true,source:'metadata-migration',segments:[{startTime:0,endTime:duration,bpm,confidence:0,source:'metadata-migration'}]}}};
}
function migrateProjectV23(project){return project?{...project,revision:projectRevision(project),charts:(project.charts||[]).map(migrateChartV23)}:project;}
function practiceBounds(chart=game?.chart,settings=game?.settings??state.settings){
  const duration=Math.max(0,Number(chart?.metadata?.audioDurationMs)||Number.isFinite(audio.duration)&&audio.duration*1000||0);
  if(settings.focusBounds){
    return {start:clamp(settings.focusBounds.start,0,duration),end:clamp(settings.focusBounds.end,0,duration)};
  }
  if(!settings.practiceMode||duration<=0)return {start:0,end:duration};
  const start=clamp(Number(settings.practiceStartPct)||0,0,95)/100*duration;
  const end=clamp(Number(settings.practiceEndPct)||100,5,100)/100*duration;
  return {start:Math.min(start,Math.max(0,end-1000)),end:Math.max(start+1000,end)};
}
function playbackBounds(){
  return game?.autoplay?.replay?.bounds ?? practiceBounds();
}
function firstNoteIndexAt(timeMs,notes=game?.chart?.notes||[]){let lo=0,hi=notes.length;while(lo<hi){const mid=(lo+hi)>>1;if(notes[mid].timeMs<timeMs)lo=mid+1;else hi=mid;}return lo;}
function screenName(screen) { return ({packs:'Content Packs',profile:'Profile',tasks:'Generation tasks',home:'Menu',library:'Song select',generator:'Chart generator',editor:'Chart editor',settings:'Settings',game:'Play mode',results:'Run results'})[screen]||'Overview'; }
function loadSettings(input){
  let source;
  try{source=input??JSON.parse(localStorage.getItem('rf-settings')||'{}');}catch{source={};}
  const settings={...DEFAULT_SETTINGS,keys:[...DEFAULT_SETTINGS.keys],laneColors:[...DEFAULT_SETTINGS.laneColors]};
  const candidates={...source};
  if(candidates.layoutV!==3){delete candidates.line;delete candidates.speed;}
  if(candidates.showRP===undefined&&typeof candidates.showPP==='boolean')candidates.showRP=candidates.showPP;
  for(const [key,initial] of Object.entries(DEFAULT_SETTINGS)){
    const value=candidates[key];
    if(typeof initial==='boolean'&&typeof value==='boolean')settings[key]=value;
    if(typeof initial==='number'&&typeof value==='number'&&Number.isFinite(value))settings[key]=value;
    if(typeof initial==='string'&&typeof value==='string'&&/^[a-zA-Z0-9-]{1,32}$/.test(value))settings[key]=value;
  }
  settings.offset=clamp(settings.offset,-250,250);settings.rate=clamp(settings.rate,.5,1.5);
  settings.speed=clamp(settings.speed,.1,10);settings.line=clamp(settings.line,.3,.98);
  settings.volume=clamp(settings.volume,0,1);settings.sfx=clamp(settings.sfx,0,1);
  settings.bgmVolume=clamp(settings.bgmVolume,0,1);settings.dim=clamp(settings.dim,0,.9);
  settings.seed=clamp(Math.trunc(settings.seed),0,0xffffffff);
  if(Array.isArray(candidates.keys)&&candidates.keys.length===4&&new Set(candidates.keys).size===4&&candidates.keys.every(key=>typeof key==='string'&&key.length===1))settings.keys=[...candidates.keys];
  if(Array.isArray(candidates.laneColors)&&candidates.laneColors.length===4)settings.laneColors=candidates.laneColors.map((value,index)=>safeHexColor(value,DEFAULT_SETTINGS.laneColors[index]));
  settings.skinAccent=safeHexColor(candidates.skinAccent,DEFAULT_SETTINGS.skinAccent);
  if(!DIFFICULTIES.includes(settings.difficulty))settings.difficulty=DEFAULT_SETTINGS.difficulty;
  if(Number.isFinite(candidates.autoplayAccuracy))settings.autoplayAccuracy=autoplayAccuracy(candidates.autoplayAccuracy);
  settings.orientation=['auto','portrait','landscape'].includes(candidates.orientation)?candidates.orientation:'auto';
  settings.favoriteIds=Array.isArray(candidates.favoriteIds)?candidates.favoriteIds.filter(item=>typeof item==='string'&&item.length<256).slice(0,1800):[];
  settings.librarySort=['recent','title','difficulty','accuracy','rp','last-played'].includes(candidates.librarySort)?candidates.librarySort:'recent';
  settings.contentAccentPack=isPackId(candidates.contentAccentPack)?candidates.contentAccentPack:'';
  settings.winterSnow=candidates.winterSnow!==false;settings.winterCinematic=candidates.winterCinematic!==false;
  for(const modifier of ['mirror','hidden','sudden','showRival','adaptivePractice']){
    settings[modifier]=!!candidates[modifier];
  }
  return settings;
}
function readLocal(key,fallback=null){
  try{return JSON.parse(localStorage.getItem(key)??'null')??fallback;}catch{return fallback;}
}
function writeLocal(key,value){
  // file:// and privacy-restricted contexts may disable localStorage.
  try{
    if(value==null)localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
  }catch{}
}
function separateDeviceSettings(settings){
  const preferences={},device={};
  for(const [key,value] of Object.entries(settings)){
    if(DEVICE_SETTINGS.has(key))device[key]=value;
    else preferences[key]=value;
  }
  return {preferences,device};
}
function saveSettings(){
  const owner=accountId();
  if(!owner)return;
  const {preferences,device}=separateDeviceSettings(state.settings);
  writeLocal('rfv040-device:'+owner,device);
  void openDb().then(db=>updateRfAccount(db,owner,{settings:preferences})).then(account=>{
    if(accountId()===owner)state.account=account;
  }).catch(()=>{if(accountId()===owner)showToast('Preferences could not be saved to the local account.');});
}
function openDb(){
  // Share an in-flight open, including one still pending after a UI timeout.
  // An actual rejection must allow the next explicit retry to open again.
  dbPromise??=openRfAccountDb().catch(error=>{dbPromise=null;throw error;});
  return dbPromise;
}
function withTimeout(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message||'Storage operation timed out')),ms);})]).finally(()=>clearTimeout(timer));}
async function dbRequest(store,mode,method,value,owner=accountId()){
  const db=await withTimeout(openDb(),4500,'Local database could not be opened.');
  return scopedRfRequest(db,owner,store,mode,method,value);
}
async function loadProjects(owner){
  return (await dbRequest('projects','readonly','getAll',undefined,owner)).sort((a,b)=>b.updatedAt-a.updatedAt);
}
function upsertLibraryProject(updated){
  state.projects=[updated,...state.projects.filter(p=>p.id!==updated.id)].sort((a,b)=>b.updatedAt-a.updatedAt);
}
async function saveProject(project,notify=false){
  const owner=accountId();
  const previous=state.projects.find(item=>item.id===project.id);
  const expected=previous&&!previous.unsavedNew?projectRevision(project):null;
  const updated={...project,accountId:owner,revision:newId(),updatedAt:Date.now()};
  delete updated.unsavedNew;
  state.project=updated;
  upsertLibraryProject(updated);
  try{
    const db=await openDb();
    await writeRfProject(db,owner,updated,expected);
    if(accountId()===owner&&state.projects.find(x=>x.id===updated.id)===updated)dirtyProjectIds.delete(updated.id);
    if(notify&&owner===accountId())showToast('Project saved locally.');
    return updated;
  }catch(error){
    if(owner===accountId()){
      const draft={...project,unsavedNew:expected===null};
      if(state.project===updated)state.project=draft;
      if(state.projects.find(item=>item.id===updated.id)===updated)upsertLibraryProject(draft);
      dirtyProjectIds.add(updated.id);
      showToast(error.message||'The project is available in this session. Local storage could not save it.');
    }
    return null;
  }
}
let previousModalFocus=null;
function setupLocalDialog(host,close){
  previousModalFocus=document.activeElement;
  root.inert=true;
  host.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(event.key!=='Tab')return;
    const focusable=[...host.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])')];
    if(!focusable.length){event.preventDefault();return;}
    const from=focusable.indexOf(document.activeElement);
    if(event.shiftKey&&from<=0){event.preventDefault();focusable.at(-1).focus();}
    else if(!event.shiftKey&&(from<0||from===focusable.length-1)){event.preventDefault();focusable[0].focus();}
  });
}
function clearLocalDialog(host){
  if(!host)return;
  host.remove();root.inert=false;
  if(previousModalFocus?.isConnected)previousModalFocus.focus({preventScroll:true});
  previousModalFocus=null;
}
function showConfirmModal(title,body,label,fn){
  closeDeleteModal();
  const host=document.createElement('div');host.id='rf-delete-modal';host.className='rf-modal-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.innerHTML=`<div class="rf-modal"><div class="rf-modal-ico">${icon('trash',20)}</div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p><div class="rf-modal-actions"><button type="button" class="btn btn-quiet" data-rf="cancel">Cancel</button><button type="button" class="btn btn-danger" data-rf="confirm">${escapeHtml(label)}</button></div></div>`;
  host.addEventListener('click',e=>{const b=e.target.closest('[data-rf]');if(e.target===host||b?.dataset.rf==='cancel'){closeDeleteModal();return;}if(b?.dataset.rf==='confirm'){closeDeleteModal();void fn();}});
  document.body.append(host);setupLocalDialog(host,closeDeleteModal);host.querySelector('[data-rf="cancel"]')?.focus();
}
async function applyLibraryMutation(owner,change,kind){
  const db=await openDb(),previous=await readRfAccountSnapshot(db,owner);
  const snapshot=change(previous);
  return {account:await commitRfAccountSnapshot(db,snapshot,previous,kind),records:snapshot.records};
}
async function resetUserData(){
  const owner=accountId();
  if(!owner)return;
  try{
    const saved=await applyLibraryMutation(owner,previous=>({
      account:{...previous.account,resetEpoch:Date.now(),ledger:(previous.account.ledger||[]).filter(row=>row.version===WINTER_EVENT.id)},
      records:{...previous.records,results:[],plays:[],playerProfiles:[]},
    }),'pre-reset');
    if(accountId()!==owner)return;
    state.account=saved.account;
    for(const key of Object.keys(beatOffCache))delete beatOffCache[key];
    try{
      const drop=Array.from({length:localStorage.length},(_,index)=>localStorage.key(index)).filter(key=>
        key?.startsWith('rfv040-prev:'+owner+':')||key?.startsWith('rfv040-off:'+owner+':'));
      for(const key of drop)localStorage.removeItem(key);
    }catch{}
    state.bestResults=[];state.localPlays=[];state.playerProfile=null;state.result=null;resultReplay=null;
    if(state.screen!=='game')render();
    showToast('Scores and play history reset. Time Machine saved a checkpoint.');
  }catch(error){if(accountId()===owner)showToast(error.message);}
}
async function deleteAllSongs(){
  const owner=accountId();
  if(!owner)return;
  try{
    const saved=await applyLibraryMutation(owner,previous=>({
      account:{...previous.account,deletions:[...(previous.account.deletions||[]),...previous.records.projects.map(
        item=>({store:'projects',id:item.id,epoch:item.epoch||0,timestamp:Date.now()}))]},
      records:{...previous.records,projects:[],results:[]},
    }),'pre-delete');
    if(accountId()!==owner)return;
    state.account=saved.account;
    stopSongPreview();songResumeId=null;selId=null;
    dirtyProjectIds.clear();
    state.projects=[];state.bestResults=[];state.project=null;state.chart=null;state.charts=[];state.analysis=null;state.result=null;resultReplay=null;
    if(state.screen!=='game')render();
    showToast('Songs removed. Time Machine saved a checkpoint.');
    resumeMenuMusic();
  }catch(error){if(accountId()===owner)showToast(error.message);}
}
function closeDeleteModal(){clearLocalDialog(document.getElementById('rf-delete-modal'));}
function showDeleteModal(id){
  closeDeleteModal();const p=state.projects.find(x=>x.id===id);if(!p)return;
  const host=document.createElement('div');host.id='rf-delete-modal';host.className='rf-modal-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.innerHTML=`<div class="rf-modal"><div class="rf-modal-ico">${icon('trash',20)}</div><h3>Delete this song?</h3><p><b>${escapeHtml(p.title)}</b> and its charts will be removed. Time Machine keeps a recovery checkpoint.</p><div class="rf-modal-actions"><button type="button" class="btn btn-quiet" data-rf="cancel">Cancel</button><button type="button" class="btn btn-danger" data-rf="confirm">Delete song</button></div></div>`;
  host.addEventListener('click',e=>{const b=e.target.closest('[data-rf]');if(e.target===host||b?.dataset.rf==='cancel'){closeDeleteModal();return;}if(b?.dataset.rf==='confirm'){closeDeleteModal();void deleteProject(id);}});
  document.body.append(host);setupLocalDialog(host,closeDeleteModal);host.querySelector('[data-rf="cancel"]')?.focus();
}
async function deleteProject(id){
  const owner=accountId(),project=state.projects.find(item=>item.id===id);
  if(!owner||!project)return;
  try{
    const saved=await applyLibraryMutation(owner,previous=>{
      const old=previous.records.projects.find(item=>item.id===id);
      const chartIds=new Set((old?.charts||[]).map(chart=>chart.chartId));
      return {
        account:{...previous.account,deletions:[...(previous.account.deletions||[]),
          {store:'projects',id,epoch:old?.epoch||0,timestamp:Date.now()}]},
        records:{...previous.records,projects:previous.records.projects.filter(item=>item.id!==id),
          results:previous.records.results.filter(item=>!chartIds.has(item.result.chartId))},
      };
    },'pre-delete');
    if(accountId()!==owner)return;
    state.account=saved.account;
    state.projects=state.projects.filter(item=>item.id!==id);
    state.bestResults=saved.records.results.map(item=>item.result);
    dirtyProjectIds.delete(id);
    if(currentPreviewId===id)stopSongPreview();
    if(songResumeId===id)songResumeId=null;
    if(selId===id)selId=null;
    if(state.project?.id===id&&state.screen!=='game'){
      state.project=null;state.chart=null;state.charts=[];state.analysis=null;
    }
    if(state.screen!=='game'){render();showToast('Song removed. Time Machine saved a checkpoint.');resumeMenuMusic();}
  }catch(error){if(accountId()===owner&&state.screen!=='game')showToast(error.message);}
}
async function loadResults(owner){
  return (await dbRequest('results','readonly','getAll',undefined,owner)).map(item=>item.result);
}
async function loadLocalPlays(owner){
  const plays=await dbRequest('plays','readonly','getAll',undefined,owner);
  return plays.sort((a,b)=>(b.completedAt||0)-(a.completedAt||0));
}
async function loadPlayerProfile(owner){return await dbRequest('playerProfiles','readonly','get','local-player',owner);}
async function savePlayRecord(record,owner,session){
  const next={...record,id:record.id||session.id,accountId:owner,schemaVersion:3,
    algorithmVersion:PERFORMANCE_ALGORITHM_VERSION,events:Array.isArray(record.events)?record.events:[]};
  try{
    next.chartHash=await hashRfChart(session.sourceChart);
    const db=await openDb(),saved=await commitRfPlayRecord(db,owner,next,(play,prior,ledger,library,account)=>{
      if(session.extras.lunarStage && play.contentPackId===LUNAR_ID){
        return nextLunarProgress(play,account,session.extras.lunarStage,session.lunarBoss?.hp);
      }
      if(isPackChartId(play.chartId))return {awards:[],seasonal:account.seasonal};
      const seasonal=winterPlayProgress(play,account,ledger,prior);
      return {...seasonal,awards:[...awardsForForgePlay(play,prior,ledger,library,seasonal.seasonal?.[WINTER_EVENT.id]),...seasonal.awards]};
    });
    if(accountId()!==owner)return;
    const priorPassport=currentLunarPassport();
    const priorLunar=lunarAchievements(priorPassport);
    state.account=saved.account;
    state.localPlays=[saved.record,...saved.prior].sort((a,b)=>b.completedAt-a.completedAt);
    if(state.result?.playId===next.id){
      state.result.rpGain=Math.max(0,Math.round((totalRfPoints(state.localPlays)-totalRfPoints(saved.prior))*100)/100);
      state.result.xpGain=saved.awards.filter(item=>item.resource==='forge-xp').reduce((sum,item)=>sum+item.amount,0);
      const progress=deriveForgeProgression(state.localPlays,saved.account.ledger||[],state.projects.length);
      state.result.level=progress.level;
      state.result.levelProgress=(progress.xp-progress.start)/Math.max(1,progress.next-progress.start);
      state.result.mastery=progress.masteries.get(next.songGroup)||null;
      state.result.awards=saved.awards.filter(item=>item.resource==='unlock').map(item=>item.rewardId);
      const unlocked=saved.awards.filter(item=>item.type==='unlock'&&item.sourceId.startsWith('achievement:'));
      if(unlocked.length)showToast(unlocked.length===1?'Achievement unlocked · '+unlocked[0].rewardId.replaceAll('-',' '):
        unlocked.length+' achievements unlocked · View your profile');
      state.result.eventCleared=saved.cleared;
      if(session.extras.lunarStage){
        const passport=currentLunarPassport();
        const nextLunar=lunarAchievements(passport);
        const stage=session.extras.lunarStage;
        if(saved.cleared){
          const stageIndex=LUNAR_STAGES.findIndex(item=>item.id===stage.id);
          const nextStage=LUNAR_STAGES[stageIndex+1];
          state.result.lunarChapterCleared=!nextStage || nextStage.chapter!==stage.chapter;
          state.result.lunarExpeditionCleared=!nextStage;
          if(nextStage && lunarStageUnlocked(passport,nextStage.id))state.result.lunarNextStage={id:nextStage.id,title:nextStage.title};
        }
        state.result.lunarNewAchievements=LUNAR_ACHIEVEMENTS.filter(([id])=>nextLunar.has(id)&&!priorLunar.has(id)).map(([,name])=>name);
        state.result.lunarNewCosmetics=LUNAR_COSMETICS.filter(([, , ,id])=>nextLunar.has(id)&&!priorLunar.has(id)).map(([,name])=>name);
      }
      if(saved.cleared&&next.eventStageId===WINTER_EVENT.finale.id&&state.screen==='results')showWinterEnding();
      if(state.screen==='results'&&!document.querySelector('.winter-victory-host,#lf-dialog')){
        render();
        const lunar=session.extras.lunarStage;
        if(saved.cleared&&lunar&&!Object.keys(priorPassport.stages?.[lunar.id] ?? {}).length&&LUNAR_STORY['after-'+lunar.id]){
          showLunarDialogue('after-'+lunar.id);
        }
      }
      if(saved.cleared&&game?.id===next.id&&session.extras.eventStage?.bossRound<3&&state.screen==='results')showWinterTransition(state.result);
    }
  }catch{if(accountId()===owner)showToast('Local play history could not be saved. The current result is still available.');}
}
async function savePlayerProfile(profile,owner){
  try{await dbRequest('playerProfiles','readwrite','put',{id:'local-player',...profile},owner);}catch{}
}
async function saveResult(result,owner){
  const key=`${result.chartId}:${result.difficulty}`;
  try{
    const db=await openDb();
    const stored=await saveRfBestResult(db,owner,key,result);
    if(accountId()===owner){
      state.bestResults=[stored,...state.bestResults.filter(play=>play.chartId!==result.chartId||play.difficulty!==result.difficulty)];
      if(state.screen==='results'&&state.result===result&&!document.querySelector('.winter-victory-host,#lf-dialog'))render();
    }
  }catch{if(owner===accountId())showToast('The result is available for this session. Its best score could not be saved.');}
}
function showToast(message){state.toast=message;renderToast();clearTimeout(toastTimer);toastTimer=setTimeout(()=>{state.toast='';renderToast();},3600);}
function renderToast(){let el=document.querySelector('.toast');if(!state.toast){el?.remove();return;}if(!el){el=document.createElement('div');el.className='toast';document.body.append(el);}el.innerHTML=`<span class="toast-icon">${icon('check',15)}</span><span>${escapeHtml(state.toast)}</span><button class="icon-btn" data-action="dismiss-toast">${icon('x',14)}</button>`;}
function navItem(id, label, ico, active, count){return `<button class="nav-item ${active?'active':''}" data-action="navigate" data-screen="${id}">${icon(ico,17)}<span>${label}</span>${count>0?`<small>${count}</small>`:''}${active?'<i class="nav-active-bar"></i>':''}</button>`;}
function playEventBrand(extras, project){
  if(extras?.lunarStage)return LUNAR_EVENT_ID;
  if(extras?.eventStage)return WINTER_EVENT.id;
  if(project?.packId===LUNAR_ID&&lunarRecordIsTrusted(project.packRecord))return LUNAR_EVENT_ID;
  if(project?.packId===WINTER_PACK_ID)return WINTER_EVENT.id;
  return '';
}

function screenEventBrand(){
  switch(state.screen){
    case 'winter':return WINTER_EVENT.id;
    case 'lunar':return LUNAR_EVENT_ID;
    case 'loader':return playEventBrand(state.loader?.meta,state.project);
    case 'game':return game?.eventBrand ?? '';
    case 'results':return state.result?.eventBrand ||
      (state.result?.lunarStageId?LUNAR_EVENT_ID:state.result?.eventStageId?WINTER_EVENT.id:'');
    default:return '';
  }
}

function lunarThemeEnabled(){
  return state.settings.contentAccentPack===LUNAR_ID&&lunarAvailable();
}

function usesLunarTheme(){
  return lunarThemeEnabled()&&screenEventBrand()!==WINTER_EVENT.id;
}

const lunarThemeArt = new Map();
const lunarThemeImages = {
  home:'artwork/event-key-art.jpg',
  welcome:'artwork/the-first-dawn.jpg',
};
let lunarThemeKey = null;
let lunarThemeLoad = 0;

function syncLunarTheme(){
  const enabled=lunarThemeEnabled();
  document.body.classList.toggle('rf-lunar-theme',usesLunarTheme());
  const record=enabled?lunarPack():null;
  const key=record?.key ?? null;
  if(key===lunarThemeKey)return;
  lunarThemeKey=key;
  const load=++lunarThemeLoad;
  for(const [id,url] of lunarThemeArt){
    URL.revokeObjectURL(url);
    document.body.style.removeProperty('--lf-theme-'+id);
  }
  lunarThemeArt.clear();
  if(!record)return;
  for(const [id,path] of Object.entries(lunarThemeImages)){
    void packRegistry.asset(record,path,{verify:true}).then(blob=>{
      if(load!==lunarThemeLoad||lunarPack()?.key!==key||!lunarThemeEnabled())return;
      const url=URL.createObjectURL(blob);
      lunarThemeArt.set(id,url);
      document.body.style.setProperty('--lf-theme-'+id,`url("${url}")`);
    }).catch(()=>{});
  }
}

function usesWinterTheme(){
  const event=screenEventBrand();
  return winterCampaignAvailable() && (event===WINTER_EVENT.id ||
    !event && !lunarThemeEnabled() && state.screen!=='events' && state.settings.theme==='winter-forge');
}

function winterWordmark(){
  return '<span class="rf-winter-wordmark" data-event-logo="'+WINTER_EVENT.id+'">'+icon('snow',18)+' Winter Forge 2026</span>';
}
let lastShellScreen=null;
const winterPageSeals={
  library:['.lz-title h2','disc'], generator:['.page-heading h1','wand'],
  editor:['.large-empty-state h2','grid'], tasks:['.page-heading h1','clock'],
  profile:['.page-heading h1','user'], saves:['.page-heading h1','save'],
  winter:['.winter-hero h1','snow'], practice:['.page-heading h1','gauge'],
  versions:['.page-heading h1','file'], settings:['.page-heading h1','settings'],
  results:['.osu-res-title h2','wave'],
};
function mountWinterPageSeal(){
  const page=winterPageSeals[state.screen];
  if(!page)return;
  root.querySelector(page[0])?.insertAdjacentHTML('afterbegin',`<span class="winter-page-seal" aria-hidden="true">${icon(page[1],19)}</span>`);
}
function shell(content,libraryActions=''){const rfEnter=lastShellScreen!==state.screen;lastShellScreen=state.screen;if(gameRaf)cancelAnimationFrame(gameRaf);if(editorRaf)cancelAnimationFrame(editorRaf);if(gameObserver){gameObserver.disconnect();gameObserver=null;}if(editorObserver){editorObserver.disconnect();editorObserver=null;}
  const festival=usesWinterTheme();
  const nav=state.screen==='results'?'game':state.screen;
  const tab=(id,label,ico)=>{
    const active=nav===id || id==='events'&&['winter','lunar'].includes(nav);
    return `<button class="osu-tab ${active?'active':''}" data-action="navigate" data-screen="${id}" aria-label="${escapeHtml(label)}" aria-current="${active?'page':'false'}">${icon(ico,15)}<span>${escapeHtml(label)}</span></button>`;
  };
  const mobileButton=(route,label,glyph,related=[])=>`<button data-action="navigate" data-screen="${route}" aria-current="${[route,...related].includes(nav)?'page':'false'}">${icon(glyph,19)}<span>${label}</span></button>`;
  const mobileMenu=`<nav class="rf-mobile-menu" aria-label="Rhythm Forge">${mobileButton('home','Home','home')}${mobileButton('library','Play','game',['practice','results'])}
    ${mobileButton('events','Events','lantern',['winter','lunar'])}${mobileButton('generator','Create','wand',['editor','tasks'])}${mobileButton('profile','Profile','user',['settings','saves'])}</nav>`;
  const packAccent = selectedPackTheme()?.accent;
  const packStyle = packAccent ? ` style="--accent:${safeHexColor(packAccent)};--rf-pack-accent:${safeHexColor(packAccent)}"` : '';
  const bgStyle=state.backgroundType==='image'&&state.backgroundUrl?` style="background-image:url('${state.backgroundUrl}')"`:'';
  const atmosphere=festival?winterAtmosphere:state.screen==='home'&&usesLunarTheme()?lunarLanterns():'';
  root.innerHTML=`<div class="app-shell osu theme-${escapeHtml(state.settings.theme)} osu-screen-${state.screen}${festival?' osu-festival':''}${rfEnter?' rf-enter':''}" data-skin="${escapeHtml(state.settings.skin||'midnight')}" data-event-brand="${screenEventBrand()}"${packStyle}><div class="osu-bg"${bgStyle}></div><div class="osu-dim"></div>${atmosphere}<header class="osu-top lz-top"><button class="lz-ico ${nav==='settings'?'danger':''}" data-action="navigate" data-screen="settings" title="Settings" aria-label="Settings">${icon('settings',22)}</button><button class="lz-ico ${nav==='home'?'on':''}" data-action="navigate" data-screen="home" title="Menu">${icon('home',22)}</button><nav class="lz-modes" aria-label="Workspace">${tab('library','Song select','library')}${tab('practice','Practice & setlists','gauge')}${tab('events','Events','lantern')}${tab('generator','Generator','wand')}${tab('editor','Edit','grid')}${tab('tasks','Tasks','clock')}</nav><div class="lz-top-right"><button class="lz-ico lz-user-button" data-action="navigate" data-screen="profile" aria-label="Profile and local accounts" title="Profile and local accounts">${icon('user',21)}</button><span class="lz-clockbox">${icon('clock',22)}<span><b class="lz-clock">${new Date().toLocaleTimeString('en-GB')}</b><small class="lz-run">running 00:00:00</small></span></span></div>${festival&&state.screen!=='home'?winterFestoon():''}</header><main class="content-area osu-content" id="main-content">${content}</main><footer class="osu-bottom lz-bottom"><span>${icon('wave',13)} ${escapeHtml(state.project?.title||'Nothing playing')}</span><span>${state.projects.length} songs · ${state.bestResults.length} scores</span><span>Rhythm Forge</span></footer>${libraryActions?`<div class="rf-library-dock">${libraryActions}${mobileMenu}</div>`:mobileMenu}</div>`;
  if(festival)mountWinterPageSeal();
  if(state.screen==='game')mountGame();if(state.screen==='editor'&&state.chart)mountEditor();if(state.screen==='settings'){mountSettingsEnhancements();mountGameplayEnhancements();}const previewVideo=document.getElementById('background-preview-video');if(previewVideo&&state.backgroundUrl){previewVideo.src=state.backgroundUrl;previewVideo.muted=true;previewVideo.loop=true;previewVideo.playsInline=true;void previewVideo.play().catch(()=>{});}renderToast();}
function render(){
  releasePackPreviews();
  syncLunarTheme();
  document.body.classList.toggle('rf-winter-theme',usesWinterTheme()&&state.settings.theme==='winter-forge');
  if(usesWinterTheme()&&!document.body.style.getPropertyValue('--winter-scene')){
    document.body.style.setProperty('--winter-scene',`url('${winterAsset('expedition.jpg')}')`);
  }
  document.body.classList.toggle('rf-reduced-motion',!!state.settings.reducedMotion);
  document.body.classList.toggle('rf-playing',state.screen==='game');
  if(state.screen==='loader'){renderLoader();return;}
  if(state.screen==='game'){renderFullscreenGame();return;}
  if(state.screen==='library'){
    const {content,actions,selected}=library();
    shell(content,actions);
    mountLibraryCover(selected);
    return;
  }
  if(state.screen==='packs'){
    shell(packManagerMarkup(packCatalog,{
      ...packUi,activeTheme:state.settings.contentAccentPack,lunarEventPackId:lunarAvailable()?LUNAR_ID:null,
    },escapeHtml));
    mountPackPreviews();
    return;
  }
  if(state.screen==='events'){
    shell(seasonalHubMarkup(seasonalHubEntries(),escapeHtml));
    mountLunarArtwork();
    return;
  }
  if(state.screen==='lunar'){
    shell(lunarHubMarkup({passport:currentLunarPassport(),available:lunarAvailable(),installed:!!lunarPack(),...lunarView},escapeHtml));
    mountLunarArtwork();
    return;
  }
  let content='';if(state.screen==='home')content=dashboard();else if(state.screen==='generator')content=generator();else if(state.screen==='tasks')content=generationTasksPage();else if(state.screen==='profile')content=accountPage()+lunarProfileMarkup();else if(state.screen==='saves')content=saveManagerPage();else if(state.screen==='winter')content=winterEventPage();else if(state.screen==='practice')content=practiceStudioPage();else if(state.screen==='versions')content=versionPage();else if(state.screen==='editor')content=state.chart?editorPage():'<div class="large-empty-state"><div class="empty-icon">'+icon('grid',22)+'</div><h2>No chart open</h2><p>Generate a chart from audio or open a project from your song library.</p><button class="btn btn-primary" data-action="navigate" data-screen="generator">Open generator ↗</button></div>';else if(state.screen==='settings')content=settingsPage();else if(state.screen==='results')content=resultsPage();shell(content);
}
function mountSettingsEnhancements(){
  const host=document.getElementById('set-2');if(!host||host.querySelector('.rf-skin-studio'))return;
  const make=(label,key,value,options)=>`<div class="settings-control-row"><div><strong>${label}</strong><span>Changes are previewed instantly below.</span></div><select data-setting="${key}">${options.map(([v,l])=>`<option value="${v}" ${value===v?'selected':''}>${l}</option>`).join('')}</select></div>`;
  const colorInputs=state.settings.laneColors.map((color,lane)=>`<label><span>Lane ${lane+1}</span><input type="color" data-lane-color="${lane}" value="${safeHexColor(color,DEFAULT_SETTINGS.laneColors[lane])}" aria-label="Lane ${lane+1} note color"></label>`).join('');
  const studio=document.createElement('div');studio.className='rf-skin-studio';studio.innerHTML=`<div class="rf-skin-heading"><span>PLAYFIELD STUDIO</span><small>Independent tap, hold, receptor, scale and color styling</small></div><canvas class="rf-skin-preview" width="640" height="220" aria-label="Live tap, hold and receptor skin preview"></canvas>${make('Note skin','noteSkin',state.settings.noteSkin,[['orb','Prism Orb'],['mania','Mania Bar'],['diamond','Diamond'],['neon','Neon Core'],['minimal','Minimal Line'],['arrow','Arrow']])}${make('Receptor skin','receptorSkin',state.settings.receptorSkin,[['ring','Precision Ring'],['key','Keycap'],['diamond','Diamond'],['bar','Minimal Bar'],['arrow','Arrow']])}${sliderSetting('Note scale','Scale tap and hold notes without changing lane spacing.','noteScale',state.settings.noteScale,.5,2,.05)}${sliderSetting('Button scale','Scale receptor buttons independently from notes.','receptorScale',state.settings.receptorScale,.5,2,.05)}${toggleRow('Custom lane colors','Override the selected skin with one color per note lane.','customLaneColors',state.settings.customLaneColors)}<div class="rf-color-settings"><div><strong>Note colors</strong><span>Each lane can use an independent color.</span></div><div class="rf-color-grid">${colorInputs}</div></div><div class="rf-color-settings"><div><strong>Skin accent</strong><span>HUD labels, lane guides, health glow and progress.</span></div><label class="rf-accent-picker"><input type="color" data-setting="skinAccent" value="${safeHexColor(state.settings.skinAccent,DEFAULT_SETTINGS.skinAccent)}" aria-label="Skin accent color"><span>${safeHexColor(state.settings.skinAccent,DEFAULT_SETTINGS.skinAccent).toUpperCase()}</span></label></div>${toggleRow('Lane guides','Subtle guides improve four-lane readability.','showLaneGuides',state.settings.showLaneGuides)}`;
  host.append(studio);drawSkinPreview(studio.querySelector('.rf-skin-preview'));
  const gameSkin=[...document.querySelectorAll('select[data-setting="skin"]')][0];if(gameSkin)for(const [v,l] of [['cyber','Cyber Pulse'],['sakura','Sakura Glass']])if(![...gameSkin.options].some(o=>o.value===v)){const option=new Option(l,v,v===state.settings.skin,v===state.settings.skin);gameSkin.add(option);}
}
function drawSkinPreview(canvas){
  if(!canvas)return;
  const ctx=canvas.getContext('2d'),{width,height}=canvas;
  const settings=state.settings,palette=gameplayPalette(settings.skin,settings,usesLunarTheme());
  const noteSize=42*settings.noteScale,receptorSize=40*settings.receptorScale;
  ctx.fillStyle='#080a12';
  ctx.fillRect(0,0,width,height);
  for(let lane=0;lane<4;lane++){
    const x=110+lane*140,direction=arrowDirectionForLane(lane),color=palette.lanes[lane];
    ctx.strokeStyle=palette.guide;
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();
    if(lane%2===0)drawHoldNote(ctx,x,94,Math.max(30,noteSize/2+5),noteSize,settings.noteSkin,color,direction);
    else drawNoteShape(ctx,x,102,noteSize,settings.noteSkin,color,direction);
    drawReceptorShape(ctx,x,171,receptorSize,settings.receptorSkin,color,lane===1,settings.receptorThickness,direction);
  }
}
function mountGameplayEnhancements(){
  const timing=document.getElementById('set-1'),hud=document.getElementById('set-3'),audioPanel=document.getElementById('set-4');
  if(timing&&!timing.querySelector('#rf-start-calibration')){
    timing.insertAdjacentHTML('beforeend','<div class="settings-control-row"><div><strong>Timing calibration wizard</strong><span>Tap 12 audible beats to measure your input offset.</span></div><button type="button" class="btn btn-secondary btn-sm" id="rf-start-calibration">Calibrate</button></div>');
    timing.querySelector('#rf-start-calibration').addEventListener('click',startCalibrationWizard);
  }
  if(hud&&!hud.querySelector('[data-setting="showRP"]'))hud.insertAdjacentHTML('beforeend',toggleRow('RP','Live Rhythm Points, using the same performance model as the results screen.','showRP',state.settings.showRP));
  if(hud&&!hud.querySelector('[data-setting="showGhost"]'))hud.insertAdjacentHTML('beforeend',toggleRow('Previous-play ghost','Replay the latest recorded inputs as translucent receptor pulses.','showGhost',state.settings.showGhost));
  if(audioPanel&&!audioPanel.querySelector('[data-setting="hitSoundSkin"]'))audioPanel.insertAdjacentHTML('beforeend',selectSetting('Hit sound skin','hitSoundSkin',state.settings.hitSoundSkin,[['digital','Digital'],['classic','Classic'],['soft','Soft']]));
}
function refreshSongOptions(){
  const host=document.getElementById('rf-song-options');
  if(!host)return;
  const s=state.settings;
  const charts=libraryProjects().find(project=>project.id===selId)?.charts;
  const chart=charts?.find(chart=>chart.metadata.difficulty===(state.diffFilter==='all'?s.difficulty:state.diffFilter))||charts?.[0];
  const rank=chart&&rankedPlayEligibility({chartId:chart.chartId,difficulty:unifiedDifficulty(chart),practice:s.practiceMode,noFail:s.noFail,rate:s.rate});
  for(const slider of host.querySelectorAll('[type=range][data-setting]'))slider.value=s[slider.dataset.setting];
  host.querySelector('output').textContent=rank?(rank.eligible?s.noFail?'Ranked while HP stays above zero':'Ranked configuration':'Unranked · '+rank.reason):'Select a chart to check ranked eligibility';
  for(const button of host.querySelectorAll('[role="switch"]')){
    const enabled=!!s[button.dataset.setting];
    button.setAttribute('aria-checked',String(enabled));
    button.classList.toggle('enabled',enabled);
  }
}
function showSongOptions(){
  if(document.getElementById('rf-song-options'))return;
  const host=document.createElement('div');
  host.id='rf-song-options';host.className='rf-modal-host';
  host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-labelledby','rf-song-options-title');
  host.innerHTML=`<section class="rf-modal rf-song-options-panel"><header><h2 id="rf-song-options-title">Song options</h2>
    <button class="btn btn-quiet" data-action="close-song-options">Done</button></header><output aria-live="polite"></output>
      ${selectSetting('Screen orientation','orientation',state.settings.orientation,[['auto','Automatic'],['portrait','Portrait'],['landscape','Landscape']])}
      ${winterCampaignAvailable()?toggleRow('Winter ambient effects','Show the aurora glow during Winter Forge play.','winterSnow',state.settings.winterSnow):''}
      ${winterCampaignAvailable()?toggleRow('Winter cinematics','Show the introduction and concert ending.','winterCinematic',state.settings.winterCinematic):''}
      ${toggleRow('Adaptive practice','Adjust retry speed according to your accuracy goal.','adaptivePractice',state.settings.adaptivePractice)}
      ${toggleRow('PB Rival','Compare score and accuracy to your recorded personal best.','showRival',state.settings.showRival)}
      ${toggleRow('Mirror','Reflect the chart lanes. Ranked runs keep the same RP formula.','mirror',state.settings.mirror)}
      ${toggleRow('Hidden','Fade the notes as they approach the receptor.','hidden',state.settings.hidden)}
      ${toggleRow('Sudden','Reveal notes closer to the receptor.','sudden',state.settings.sudden)}
      ${selectSetting('Music rate','rate',String(state.settings.rate),[['0.5','0.50×'],['0.65','0.65×'],['0.75','0.75×'],['0.85','0.85×'],['0.9','0.90×'],['1','1.00×'],['1.1','1.10×'],['1.25','1.25×'],['1.5','1.50×']])}
      ${toggleRow('Practice mode','Loop only the selected section. Practice plays never submit score or RP.','practiceMode',state.settings.practiceMode)}
      ${sliderSetting('Practice start','Start of the loop as song progress.','practiceStartPct',state.settings.practiceStartPct,0,95,1)}
      ${sliderSetting('Practice end','End of the loop as song progress.','practiceEndPct',state.settings.practiceEndPct,5,100,1)}
      ${toggleRow('No fail','Keep playing after health reaches zero.','noFail',state.settings.noFail)}
    </section>`;
  document.body.append(host);
  setupLocalDialog(host,()=>clearLocalDialog(host));
  refreshSongOptions();
  host.querySelector('button')?.focus();
}
function calibrationTone(accent=false){
  primeLatency();if(!latCtx)return;const now=latCtx.currentTime,osc=latCtx.createOscillator(),gain=latCtx.createGain();osc.type='sine';osc.frequency.setValueAtTime(accent?1320:880,now);gain.gain.setValueAtTime(0.0001,now);gain.gain.exponentialRampToValueAtTime(.18,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+.075);osc.connect(gain).connect(latCtx.destination);osc.start(now);osc.stop(now+.09);
}
function startCalibrationWizard(){
  document.getElementById('rf-calibration-modal')?.remove();primeLatency();void latCtx?.resume?.();
  const host=document.createElement('div');host.id='rf-calibration-modal';host.className='rf-modal-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.innerHTML=`<div class="rf-modal rf-calibration-modal"><div class="rf-cal-pulse" aria-hidden="true"></div><h3>Timing calibration</h3><p id="rf-cal-status">Listen first. After four warm-up beats, tap anywhere or press Space on every sound.</p><strong id="rf-cal-count">Warm-up 0 / 4</strong><small>Keep a steady rhythm. Do not react to the animation.</small><div class="rf-modal-actions"><button type="button" class="btn btn-quiet" data-cal="cancel">Cancel</button><button type="button" class="btn btn-primary" data-cal="start">Start</button></div></div>`;
  document.body.append(host);const count=host.querySelector('#rf-cal-count'),status=host.querySelector('#rf-cal-status'),pulse=host.querySelector('.rf-cal-pulse');let timer=0,beat=-1,lastBeat=0,lastCaptured=-1,running=false,errors=[];
  const cleanup=()=>{clearInterval(timer);document.removeEventListener('keydown',onKey,true);host.remove();};
  const finish=()=>{running=false;clearInterval(timer);const sorted=errors.slice().sort((a,b)=>a-b),mid=sorted.length>>1,median=sorted.length?(sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2):0,recommended=clamp(Math.round(state.settings.offset-median),-250,250);status.textContent=errors.length>=8?`Median tap error ${median>0?'+':''}${Math.round(median)} ms. Recommended global offset: ${recommended>0?'+':''}${recommended} ms.`:'Not enough valid taps. Keep each tap within 250 ms of the sound and try again.';count.textContent=`${errors.length} / 12 valid taps`;host.querySelector('.rf-modal-actions').innerHTML=errors.length>=8?`<button type="button" class="btn btn-quiet" data-cal="retry">Retry</button><button type="button" class="btn btn-primary" data-cal="apply">Apply ${recommended>0?'+':''}${recommended} ms</button>`:`<button type="button" class="btn btn-quiet" data-cal="cancel">Close</button><button type="button" class="btn btn-primary" data-cal="retry">Retry</button>`;host.dataset.recommended=String(recommended);};
  const tick=()=>{beat++;lastBeat=performance.now();lastCaptured=-1;calibrationTone(beat%4===0);pulse.classList.remove('hit');void pulse.offsetWidth;pulse.classList.add('hit');if(beat<4)count.textContent=`Warm-up ${beat+1} / 4`;else{count.textContent=`Tap ${Math.min(12,beat-3)} / 12`;status.textContent='Tap with the sound — pointer or Space.';}if(beat>=15)setTimeout(finish,300);};
  const start=()=>{clearInterval(timer);beat=-1;errors=[];running=true;status.textContent='Listen to four warm-up beats.';tick();timer=setInterval(tick,500);};
  const tap=()=>{if(!running||beat<4||beat>15||lastCaptured===beat)return;const error=performance.now()-lastBeat;if(Math.abs(error)<=250){errors.push(error);lastCaptured=beat;count.textContent=`Tap ${errors.length} / 12`;}};
  const onKey=e=>{if(e.code==='Space'){e.preventDefault();tap();}else if(e.key==='Escape')cleanup();};document.addEventListener('keydown',onKey,true);
  host.addEventListener('pointerdown',e=>{const button=e.target.closest('[data-cal]');if(button)return;tap();});
  host.addEventListener('click',e=>{const action=e.target.closest('[data-cal]')?.dataset.cal;if(!action)return;if(action==='cancel')cleanup();else if(action==='start'||action==='retry')start();else if(action==='apply'){changeSetting('offset',Number(host.dataset.recommended));cleanup();render();showToast('Timing calibration applied.');}});
}
function clearRenderLoops(){if(gameRaf){cancelAnimationFrame(gameRaf);gameRaf=0;}if(editorRaf){cancelAnimationFrame(editorRaf);editorRaf=0;}if(gameObserver){gameObserver.disconnect();gameObserver=null;}if(editorObserver){editorObserver.disconnect();editorObserver=null;}}
function renderFullscreenGame(){
  if(game?.canvas?.isConnected){syncPlaybackControls();return;}
  clearRenderLoops();
  // During play, replace the entire app root with the game surface. No studio chrome or toast overlays.
  document.querySelector('.toast')?.remove();
  state.toast='';clearTimeout(toastTimer);
  root.innerHTML=`<div class="app-shell theme-${escapeHtml(state.settings.theme)} rhythm-fullscreen-shell" data-event-brand="${screenEventBrand()}" data-skin="${escapeHtml(state.settings.skin||'midnight')}">${gamePage()}</div>`;
  if(game?.chart)mountGame();
  syncPlaybackControls();
}
async function requestGameFullscreen(){
  const orientation=state.settings.orientation;
  const touchDevice=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
  // Some mobile browsers enter landscape as soon as native fullscreen starts.
  // Automatic uses the responsive playfield in the regular browser viewport.
  if(touchDevice&&(orientation==='auto'||!screen.orientation?.lock))return;
  // An embedded player can reserve space for the host's navigation.
  // WebKit reports a policy violation even when reading fullscreenEnabled.
  if(window.frameElement?.hasAttribute('data-inline-playback'))return;
  if(document.fullscreenEnabled===false||document.fullscreenElement||!root.requestFullscreen)return;
  try{
    await root.requestFullscreen({navigationUI:'hide'});
    if(state.screen!=='loader'&&state.screen!=='game'){exitBrowserFullscreen();return;}
    if(orientation&&orientation!=='auto'&&screen.orientation?.lock){
      try{await screen.orientation.lock(orientation);}
      catch{if(touchDevice)exitBrowserFullscreen();}
    }
  }catch{}
}
function exitBrowserFullscreen(){
  if(document.fullscreenElement!==root||!document.exitFullscreen)return;
  try{screen.orientation?.unlock?.();}catch{}
  try{void document.exitFullscreen().catch(()=>{});}catch{}
}
function resumeGameLoop(){
  if(game?.drawLoop&&!gameRaf&&state.screen==='game'&&!game.finished)gameRaf=requestAnimationFrame(game.drawLoop);
}
function judgeLabel(key){return JUDGEMENT_TIERS.find(t=>t.key===key)?.label||String(key||'READY').toUpperCase();}
function judgementCountsMarkup(counts){return JUDGEMENT_TIERS.map(t=>`<span class="judge-count judge-${t.key}"><b>${t.key==='marvelous'?'MARV':t.key==='perfect'?'PERF':t.label}</b> <strong>${counts?.[t.key]||0}</strong></span>`).join('');}
function dashboard(){
  const festival=usesWinterTheme();
  const banner=!usesLunarTheme()&&winterBrandAvailable&&state.settings.theme==='winter-forge'&&readLocal('rfv040-winter-banner:'+(accountId()||'guest'))!==false;
  const b=(cls,act,ico,label,extra='')=>`<button class="lz-mb ${cls}" ${act} ><span class="lz-mb-in">${ico==='logo'?rfLogoSvg(40):icon(ico,38)}<em>${label}</em></span></button>`;
  return `<div class="osu-menu lz-menu open${banner?' winter-banner-visible':''}">${festival?winterHomeOrnaments():''}<div class="lz-strip"><div class="lz-strip-btns">${b('lz-gray','data-action="navigate" data-screen="settings"','settings','settings')}<span class="lz-logo-gap"><button class="lz-logo" data-action="logo" aria-label="Rhythm Forge menu">${festival?winterWreath():''}${rfLogoSvg(96)}<span class="lz-wm">rhythm<b>forge</b></span></button></span>${b('lz-purple','data-action="navigate" data-screen="library"','logo','play')}${b('lz-orange','data-action="navigate" data-screen="editor"','grid','edit')}${b('lz-green','data-action="navigate" data-screen="generator"','wand','generate')}${b('lz-pink','data-action="choose-audio"','plus','import')}</div></div>${festival?'':Array.from({length:14},(_,i)=>`<i class="lz-tri" style="--x:${(i*37)%100}%;--s:${28+(i*23)%60}px;--d:${9+(i*7)%9}s;--dl:-${(i*5)%11}s"></i>`).join('')}<i class="lz-ring r1"></i><i class="lz-ring r2"></i><i class="lz-ring r3"></i>${banner?winterSpotlight(currentWinterProgress(),escapeHtml,winterCampaignAvailable()?'':winterLiteNotice):''}</div>`; }
function statCard(ico,label,value,foot){return `<div class="stat-card"><div class="stat-top"><span class="stat-icon">${icon(ico,17)}</span><span class="stat-label">${label}</span></div><strong class="stat-value">${value}</strong><span class="stat-foot">${foot}</span></div>`;}
function actionCard(no,ico,title,copy,tag,action){return `<button class="action-card" data-action="${action}"><div class="action-card-top"><span class="action-icon">${icon(ico,19)}</span><span class="action-number">/${no}</span></div><h3>${title}</h3><p>${copy}</p><div class="action-card-footer"><span>${tag}</span><span class="action-arrow">↗</span></div></button>`;}
function projectRow(p){return `<button class="project-row" data-action="open-project" data-id="${escapeHtml(p.id)}"><div class="project-art">${icon('wave',20)}</div><div class="project-main"><strong>${escapeHtml(p.title)}</strong><span>${[p.audioName].filter(Boolean).map(escapeHtml).join(' · ')}</span></div><div class="project-chart-count"><b>${(p.charts||[]).length}</b><span>CHARTS</span></div><div class="project-duration">${icon('clock',13)} ${formatDuration(p.audioDurationMs)}</div><span class="project-open">↗</span></button>`;}
function diffStars(chart){return chart.rating??unifiedDifficulty(chart).rating;}
import { runV3, prepareV3Playback } from './v3/client.js';
import { V2_MODES as MODES } from './rfgen-v2.js';
import { generateAllRfV2Async, generateRfV2Async, generateV1Async } from './genclient.js';
let genMode='balanced';
const LZ_START=Date.now();let lzTab='details',genAdv=false;
const DIFF_COLORS={easy:'#88d84a',normal:'#66ccff',hard:'#ffcc22',expert:'#ff66aa'};
function localRankEntries(chart){
  if(!chart)return [];
  const matches=play=>play.chartId===chart.chartId&&play.difficulty===chart.metadata.difficulty;
  const plays=state.localPlays.filter(play=>matches(play)&&!play.practice&&!play.trainer&&!play.autoplay);
  const legacy=state.bestResults.filter(matches).filter(result=>!plays.some(play=>
    play.score===result.score&&play.completedAt===result.completedAt)).map(result=>({
      ...result,id:`legacy-${result.chartId}-${result.difficulty}`,
    }));
  return [...plays,...legacy].sort((a,b)=>b.score-a.score||(b.completedAt||0)-(a.completedAt||0)).slice(0,10);
}
async function openRankResult(projectId,chartId,entryId){
  const initial=libraryProjects().find(item=>item.id===projectId);
  if(!initial)return;
  const owner=accountId(), screen=state.screen;
  let project;
  try { project=await loadPlayableProject(initial); }
  catch(error){showToast(error.message);return;}
  if(owner!==accountId()||screen!==state.screen)return;
  const chart=project.charts?.find(item=>item.chartId===chartId);
  const entry=localRankEntries(chart).find(item=>item.id===entryId);
  if(!entry)return;
  const replayMatches=!entry.chartHash||await hashRfChart(chart)===entry.chartHash;
  if(owner!==accountId()||screen!==state.screen)return;
  loadProjectChart(project,chart);
  selId=projectId;
  const saved=entry.result??entry;
  state.result={...saved,grade:normalizeScoreGrade(saved.grade),rp:Object.hasOwn(entry,'rp')?entry.rp:saved.rp,ranked:entry.ranked??saved.ranked,performance:saved.performance??entry.analysis};
  resultReplay=null;
  if(replayMatches&&!entry.replaySuspended&&Array.isArray(entry.events)&&entry.events.length){
    const end=chart.metadata.audioDurationMs;
    const replay=entry.replay??{};
    const recordedEnd=entry.events.reduce((latest,event)=>
      Math.max(latest,event.eventTimestampMs??event.actualTimeMs??0),0);
    resultReplay={
      chart,result:state.result,events:entry.events,bounds:replay.bounds??{start:0,end},
      end:replay.end??(saved.failed?clamp(recordedEnd,0,end):end),
      maxPossibleCombo:replay.maxPossibleCombo??chart.notes.length+
        chart.notes.filter(note=>note.type==='hold'&&note.endTimeMs<end).length,
    };
  }
  state.paused=false;
  state.screen='results';
  render();
}
function audioForProject(project){
  return !!(project?.audioBlob||project?.sourceUrl||project?.packRecord||project?.audioName==='forge-demo.wav');
}
function libraryProjectStats(projects){
  const byProject=new Map(),ids=new Map();
  for(const project of projects){
    byProject.set(project.id,{accuracy:0,rp:0,last:0,mastery:null,lastPlay:null});
    for(const chart of project.charts||[])if(!ids.has(chart.chartId))ids.set(chart.chartId,project.id);
  }
  const mastery=deriveForgeProgression(state.localPlays,state.account?.ledger||[],state.projects.length).masteries;
  for(const play of state.localPlays){
    const statistics=byProject.get(play.projectId||ids.get(play.chartId));
    if(!statistics)continue;
    statistics.accuracy=Math.max(statistics.accuracy,play.accuracy||0);
    statistics.rp=Math.max(statistics.rp,play.rp||0);
    if(!play.practice&&(play.completedAt||0)>=statistics.last){
      statistics.last=play.completedAt||0;statistics.lastPlay=play;
    }
    statistics.mastery=mastery.get(play.songGroup)||statistics.mastery;
  }
  return byProject;
}
function library(){let ps=libraryProjects();const stats=libraryProjectStats(ps);
  const source=state.librarySource||'all';
  if(source==='imported')ps=ps.filter(project=>!project.packOrigin);
  else if(source!=='all')ps=ps.filter(project=>project.packOrigin===source||project.packId===source);
  const favorites=state.settings.favoriteIds||[];
  const sort=state.settings.librarySort;
  if(sort==='title')ps.sort((a,b)=>a.title.localeCompare(b.title));
  if(sort==='difficulty')ps.sort((a,b)=>Math.max(0,...(b.charts||[]).map(diffStars))-Math.max(0,...(a.charts||[]).map(diffStars)));
  const field={accuracy:'accuracy',rp:'rp','last-played':'last'}[sort];
  if(field)ps.sort((a,b)=>stats.get(b.id)[field]-stats.get(a.id)[field]);
  if(state.libraryFavorites)ps=ps.filter(project=>favorites.includes(project.id));
  const df=state.diffFilter||'all',q0=(state.searchQuery||'').trim().toLowerCase();
  const hay=x=>`${x.title} ${x.artist||''} ${x.audioName||''} ${(x.charts||[]).map(c=>c.metadata.difficulty).join(' ')}`.toLowerCase();
  const matches=x=>(!q0||hay(x).includes(q0))&&(df==='all'||(x.charts||[]).some(c=>c.metadata.difficulty===df));
  const vis=ps.filter(matches);
  if(selId&&!vis.some(p=>p.id===selId))selId=null;const p=vis.find(x=>x.id===selId)||vis[0]||null;if(p)selId=p.id;
  const sd=df!=='all'?df:state.settings.difficulty,ch=p&&((p.charts||[]).find(c=>c.metadata.difficulty===sd)||(p.charts||[])[0]);
  const diffRows=x=>DIFFICULTIES.map(d=>{const c=(x.charts||[]).find(y=>y.metadata.difficulty===d);return c?`<div class="lz-diff ${ch&&c.chartId===ch.chartId?'active':''}" style="--dc:${DIFF_COLORS[d]}" data-action="select-diff" data-difficulty="${d}" data-id="${escapeHtml(x.id)}"><i></i><b>[4K] ${d}</b><span>★ ${diffStars(c).toFixed(2)}</span></div>`:'';}).join('');
  const list=ps.length?ps.map(x=>{const on=p&&x.id===p.id;return `<div class="lz-card ${on?'active':''}" ${matches(x)?'':'hidden'} data-difficulties="${(x.charts||[]).map(c=>c.metadata.difficulty).join(',')}" data-search="${escapeHtml(`${x.title} ${x.artist||''} ${x.audioName||''} ${(x.charts||[]).map(c=>c.metadata.difficulty).join(' ')}`.toLowerCase())}" data-action="select-song" data-id="${escapeHtml(x.id)}"><div class="lz-card-icon">${brandMark(32)}</div><div class="lz-card-t"><strong>${escapeHtml(x.title)}</strong><div class="library-song-state">
    ${favorites.includes(x.id)?'<span>Favorite</span>':''}${stats.get(x.id)?.mastery?`<span>${stats.get(x.id).mastery}</span>`:''}${!audioForProject(x)?'<span>Missing audio</span>':''}
    ${activeGeneration(x.id)?'<span>Generating</span>':''}${stats.get(x.id)?.last?'<span>Played</span>':''}</div><div class="lz-card-tags">${DIFFICULTIES.map(d=>(x.charts||[]).some(c=>c.metadata.difficulty===d)?`<i style="background:${DIFF_COLORS[d]}"></i>`:'').join('')}</div></div>${on?`<div class="lz-diffs">${diffRows(x)}</div>`:''}${x.packOrigin?'':`<button class="lz-card-delete" data-action="delete-project" data-id="${escapeHtml(x.id)}" aria-label="Delete ${escapeHtml(x.title)}" title="Delete song">${icon('trash',15)}</button>`}</div>`;}).join(''):`<div class="lz-card active" data-action="demo"><div class="lz-card-t"><strong>Quick demo · Neon Circuit</strong></div></div>`;
  let left;
  if(!p&&ps.length)left=`<div class="lz-info"><div class="lz-title"><h2>No matches</h2><p>No songs match the current search or difficulty filter.</p></div><div class="osu-actions"><button class="btn btn-secondary btn-lg" data-action="clear-filters">Clear filters</button></div></div>`;
  else if(!p)left=`<div class="lz-info"><div class="lz-title"><h2>No songs yet</h2><p>Import an audio file, generate a chart, then play it here.</p></div><div class="osu-actions"><button class="btn btn-primary btn-lg" data-action="choose-audio">${icon('plus',16)} Import song</button><button class="btn btn-secondary btn-lg" data-action="demo">${icon('play',16)} Quick demo</button></div></div>`;
  else{const rs=ch?state.bestResults.filter(r=>r.chartId===ch.chartId).sort((a,b)=>b.score-a.score):[];
    const prior=stats.get(p.id)?.lastPlay;
    const shift=prior?.accuracy>=96?1:prior?.accuracy<70?-1:0;
    const target=DIFFICULTIES[clamp(DIFFICULTIES.indexOf(prior?.difficulty||sd)+shift,0,3)];
    const recommendation=(p.charts||[]).find(item=>item.metadata.difficulty===target)?.metadata.difficulty||ch?.metadata.difficulty||'';
    const holds=ch?(ch.holdCount??ch.notes.filter(n=>n.type==='hold').length):0;
    const localEntries=localRankEntries(ch);
    const rank=localEntries.length?localEntries.map((entry,i)=>{
      const r=entry.result??entry;
      const grade=normalizeScoreGrade(r.grade);
      return `<button type="button" class="lz-rank" data-action="rank-result" data-id="${escapeHtml(p.id)}" data-chart="${escapeHtml(ch.chartId)}" data-entry="${escapeHtml(entry.id)}" style="--o:${i*10}px" aria-label="View result, rank ${i+1}, score ${r.score.toLocaleString()}">
        <em>#${i+1}</em><span class="lz-rank-who"><b>${escapeHtml(state.account?.guest?'Guest':state.account?.displayName||state.account?.username||'Guest')}</b><small>${new Date(r.completedAt||entry.completedAt||Date.now()).toLocaleDateString()}</small></span>
        <span class="lz-rank-m"><small>MAX COMBO</small><b>${r.maxCombo}x</b></span><span class="lz-rank-m"><small>ACCURACY</small><b>${r.accuracy.toFixed(2)}%</b></span>
        <strong>${r.score.toLocaleString()}</strong><span class="lz-grade g-${escapeHtml(String(grade).toLowerCase())}">${escapeHtml(grade)}</span>
      </button>`;
    }).join(''):`<p class="lz-empty">No local scores yet. Complete a play to set your first record.</p>`;
    const cover = p.artworkUrl || p.packId===LUNAR_ID&&p.packSong?.artwork;
    const coverBrand = cover ? playEventBrand(null,p) : '';
    left=`<div class="lz-info"><div class="lz-title"><h2>${escapeHtml(p.title)}</h2></div>
    ${coverBrand?`<div class="rf-song-cover" data-cover-brand="${coverBrand}"><img alt="" data-library-cover ${p.artworkUrl?`src="${escapeHtml(p.artworkUrl)}"`:''}></div>`:''}<div class="library-detail-status">
    ${recommendation?`<span>Recommended ${escapeHtml(recommendation)}</span>`:''}
    ${rs.length?`<span>PB ${rs[0].score.toLocaleString()} · ${rs[0].accuracy.toFixed(1)}%</span>`:''}
    ${p.packOrigin==='community'?'<span>Community · Unranked</span>':''}
    ${!audioForProject(p)?'<span>Original audio is missing.</span>':''}</div><div class="lz-meta"><span>${icon('play',12)} ${state.bestResults.filter(r=>ch&&r.chartId===ch.chartId).length}</span><span>${icon('clock',13)} ${formatDuration(p.audioDurationMs)}</span><span>${icon('wave',13)} ${escapeHtml(ch?.metadata.bpm||'—')} BPM</span></div>${ch?`<div class="lz-diffbar" style="--dc:${DIFF_COLORS[ch.metadata.difficulty]}"><span class="lz-star">★ ${diffStars(ch).toFixed(2)}</span><b>${ch.metadata.difficulty}</b> ${p.packOrigin==='community'?'· Community chart':'generated by '+escapeHtml(GENERATOR_OPTIONS[ch.generator?.engine?.replace(/^rf-/, '')]?.name||ch.generator?.name||GENERATOR_OPTIONS.v1.name)}</div><div class="lz-stats"><span><small>Notes</small>${(ch.noteCount??ch.notes.length)-holds}</span><span><small>Hold notes</small>${holds}</span><span><small>Keys</small>4</span><span><small>Seed</small>${escapeHtml(ch.generator?.seed??'—')}</span></div>`:''}<div class="lz-tabs"><button class="${lzTab==='details'?'on':''}" data-action="lz-tab" data-tab="details">Details</button><button class="${lzTab==='rank'?'on':''}" data-action="lz-tab" data-tab="rank">Local rank</button></div><div class="lz-tab-body">${lzTab==='rank'?rank:`<div class="lz-actions">${p.packOrigin?'':`<button class="btn btn-secondary" data-action="open-project" data-id="${escapeHtml(p.id)}">${icon('grid',15)} Edit</button><button class="btn btn-secondary" data-action="gen-project" data-id="${escapeHtml(p.id)}">${icon('wand',15)} Regenerate</button>`}<button class="btn btn-secondary" data-action="favorite-song" data-id="${escapeHtml(p.id)}" aria-pressed="${favorites.includes(p.id)}">${favorites.includes(p.id)?'Remove favorite':'Favorite'}</button>
    ${ch&&audioForProject(p)?`<button class="btn btn-secondary" data-action="quick-practice-song" data-id="${escapeHtml(p.id)}">Quick practice</button>
      <button class="btn btn-secondary" data-action="${p.id===officialDemoProject().id?'demo':'play-project'}" data-id="${escapeHtml(p.id)}">${p.id===officialDemoProject().id?'Quick demo':'Quick retry'}</button>`:''}
    ${!audioForProject(p)?'<label class="btn btn-secondary file-button">Relink audio<input type="file" data-field="relink-audio" accept="audio/*" hidden></label>':''}
    ${p.packOrigin?'':`<button class="btn btn-danger" data-action="delete-project" data-id="${escapeHtml(p.id)}" aria-label="Delete song">${icon('trash',15)}</button>`}</div>`}</div></div>`;}
  const pid=p?escapeHtml(p.id):'';
  const autoControls=ch?'<div class="lz-autoplay">'+
    ['perfect','human'].map(mode=>`<button class="lz-pill" data-action="autoplay-project" data-id="${pid}" data-mode="${mode}">${AUTOPLAY_LABELS[mode]}</button>`).join('')+
    `<label class="lz-pill">Target accuracy <input id="autoplay-accuracy" type="number" min="0" max="100" step="0.1" value="${autoplayAccuracy(state.settings.autoplayAccuracy)}">%</label></div>`:'';

  const content=`<div class="osu-select lz-select">${left}<div class="osu-list lz-list"><div class="lz-search"><input id="song-search" type="search" placeholder="Search songs, artists, difficulty…" aria-label="Search songs" autocomplete="off" value="${escapeHtml(state.searchQuery)}"><small id="song-count">${vis.length} song${vis.length===1?'':'s'}</small></div><div class="lz-filters"><label class="lz-pill lz-filter-select">Sort <select id="song-sort" aria-label="Sort songs">${[['recent','Recently added'],['title','Title'],['difficulty','Difficulty'],['accuracy','Accuracy'],['rp','Best RP'],['last-played','Last played']].map(([id,label])=>`<option value="${id}" ${sort===id?'selected':''}>${label}</option>`).join('')}</select></label>
    <button class="lz-pill" data-action="favorite-filter" aria-pressed="${!!state.libraryFavorites}">Favorites</button><button class="lz-pill" data-action="navigate" data-screen="practice">Practice studio</button>
    <button class="lz-pill" data-action="navigate" data-screen="packs">Content Packs</button>
    <label class="lz-pill lz-filter-select">Source <select id="song-source-filter" aria-label="Filter by source">${[
      ['all','All songs'],['imported','Imported songs'],['official','Official content'],['community','Community content'],
      ...[...packCatalog.values()].filter(pack=>pack.active).map(pack=>[pack.id,pack.manifest.name])
    ].map(([id,label])=>`<option value="${escapeHtml(id)}" ${source===id?'selected':''}>${escapeHtml(label)}</option>`).join('')}</select></label><label class="lz-pill lz-filter-select">Difficulty <select id="song-difficulty-filter" aria-label="Filter by difficulty"><option value="all" ${df==='all'?'selected':''}>All</option>${DIFFICULTIES.map(d=>`<option value="${d}" ${df===d?'selected':''}>${d}</option>`).join('')}</select></label><button class="lz-pill blue" data-action="choose-audio">${icon('plus',13)} Import</button></div>${autoControls}<div class="lz-list-scroll">${list}<div class="lz-search-empty" id="song-search-empty" ${ps.length&&!vis.length?'':'hidden'}>No songs match your search.</div></div></div></div>`;
  const actions=`<div class="lz-foot-bar"><button class="lz-back" data-action="navigate" data-screen="home">${icon('arrow',20)} Back</button><button class="lz-fb" ${p&&p.charts?.length?`data-action="play-project" data-id="${pid}"`:'disabled'}>${icon('play',22)}<span>Play</span></button><button class="lz-fb" data-action="random-song">${icon('redo',22)}<span>Random</span></button><button class="lz-fb" data-action="song-options">${icon('settings',22)}<span>Options</span></button></div>${p&&p.charts?.length?`<button type="button" class="lz-corner" data-action="play-project" data-id="${pid}" aria-label="Play selected song">${brandMark(88,'rf-brand-corner')}<i aria-hidden="true">${icon('play',24)}</i></button>`:''}`;
  return {content,actions,selected:p};
}
function generator(){
  // Every generator saves to a local account. Keep a failed startup
  // recoverable before the user chooses audio or requests an analysis.
  if(!accountId())return `<div class="subpage generator-page"><div class="panel gen-card">
    <h1>Open local storage</h1>
    <p role="status">${switchingAccount?'Opening your local account…':'Generator needs local storage to save charts. Allow storage for this page and close other tabs running Rhythm Forge, then retry.'}</p>
    ${state.accountStatus?'<p class="inline-error">'+escapeHtml(state.accountStatus)+'</p>':''}
    <button class="btn btn-primary" data-action="retry-generator-storage" ${switchingAccount?'disabled':''}>Retry local storage</button>
  </div></div>`;
  const job=activeGeneration();
  state.analyzing=!!job;state.progress=job?.progress??0;state.generationStage=job?.status;
  const hasAudio=!!(state.audioFile||state.audioSrc),cs=state.charts||[],p=state.project;
  const map=cs.find(c=>c.generator?.engine==='rf-v3')?.generator.tempoMap;
  const a=state.genEngine==='v3' ? (map?{bpm:Number(map.globalBpm.toFixed(2)),
    durationMs:p?.audioDurationMs,bpmConfidence:map.confidence,beatOffsetMs:map.firstBeatMs}:null) : state.analysis;
  const rows=cs.map(c=>{const d=c.metadata.difficulty,h=c.notes.filter(n=>n.type==='hold').length;return `<div class="gen-row" style="--dc:${DIFF_COLORS[d]}"><i></i><b>${d}</b><span>${c.notes.length} notes · ${h} holds</span><em>★ ${diffStars(c).toFixed(2)}</em>${c.quality?`<em title="${escapeHtml(Object.values(c.quality.metrics).map(m=>m.why).join(' | '))}">Q ${c.quality.overall}</em>`:''}</div>`;}).join('');
  const qIssues=cs.flatMap(c=>(c.quality?.issues||[]).filter(i=>i.severity!=='suggestion').slice(0,2).map(i=>`<li class="gen-issue ${i.severity}">[${c.metadata.difficulty}] ${escapeHtml(i.message)}</li>`)).join('');
  return `<div class="subpage generator-page gen-simple"><div class="page-heading"><div><span class="eyebrow">AUTO CHARTER</span><h1>Generate charts</h1><p>Choose a song and generate up to four difficulties.</p></div><div class="account-actions"><button class="btn btn-secondary" data-action="navigate" data-screen="tasks">Tasks</button><button class="btn btn-secondary" data-action="navigate" data-screen="editor">Editor</button></div></div>
<div class="panel gen-card"><button class="audio-source-card ${hasAudio?'has-audio':''}" data-action="choose-audio"><div class="source-art">${icon('wave',24)}</div><div class="source-details"><strong>${escapeHtml(p?.title||(state.audioFile?'Imported audio':'No song selected'))}</strong><span>${escapeHtml(state.audioName||'Click to choose MP3 · WAV · OGG · FLAC · M4A')}</span>${a?`<div class="source-tags"><span>${formatDuration(a.durationMs)}</span><span>${a.bpm} BPM</span></div>`:''}</div><span class="source-change">${hasAudio?'CHANGE ↗':'CHOOSE ↗'}</span></button>
  <button class="btn btn-primary btn-lg gen-go" data-action="analyze" ${state.analyzing||!hasAudio?'disabled':''}>${icon('wand',18)} ${cs.length?'Generate again':'Generate all difficulties'}</button>
  ${hasAudio&&p?'<label class="btn btn-quiet btn-sm file-button">Import Chart JSON<input type="file" accept="application/json,.json" data-field="import-chart" hidden></label>':''}
  <div class="gen-engine-picker" role="group" aria-labelledby="gen-engine-label">
    <span id="gen-engine-label" class="gen-engine-label">Generator</span>
    ${Object.entries(GENERATOR_OPTIONS).map(([engine, option])=>`<button type="button"
      class="gen-engine-option ${state.genEngine===engine?'selected':''}" data-action="set-gen-engine"
      data-engine="${engine}" aria-pressed="${state.genEngine===engine}"
      ${option.description?'aria-describedby="gen-v3-description"':''}>
      <span class="gen-engine-title">${icon('wand',14)}<strong>${option.name}</strong>
      ${option.status?`<span class="gen-engine-badge">${option.status}</span>`:''}</span>
      <small>${option.subtitle}</small>
      ${option.description?`<span id="gen-v3-description" class="gen-engine-description">${option.description}</span>`:''}
    </button>`).join('')}
  </div>
  ${state.analyzing?`<div class="analysis-progress"><div class="progress-label"><span>${escapeHtml(state.generationStage||'queued')}</span><strong>${Math.round(state.progress)}%</strong><button class="text-btn" data-action="cancel-analysis">Cancel</button></div><div class="progress-track"><i style="width:${state.progress}%"></i></div></div>`:''}${state.analysisError?`<div class="inline-error">${icon('x',15)}${escapeHtml(state.analysisError)}</div>`:''}
${cs.length&&!state.analyzing?`<div class="gen-result"><h3>${icon('check',16)} ${cs.length} charts ready</h3>${rows}${qIssues?`<ul class="gen-issues">${qIssues}</ul>`:''}<div class="gen-actions">${p?`<button class="btn btn-primary" data-action="play-project" data-id="${escapeHtml(p.id)}">${icon('play',15)} Play</button><button class="btn btn-secondary" data-action="open-project" data-id="${escapeHtml(p.id)}">${icon('grid',15)} Edit</button>`:''}<button class="btn btn-secondary" data-action="navigate" data-screen="library">Song select</button></div></div>`:''}
<section class="gen-mode-picker" aria-labelledby="gen-mode-title"><div class="gen-mode-heading"><div><span class="gen-mode-kicker">CHART PERSONALITY</span><h3 id="gen-mode-title">Choose your rhythm</h3><p>Pick the way your chart should follow the music.</p></div><span class="gen-mode-count">05 <i>MODES</i></span></div><div class="gen-mode-grid" role="group" aria-label="Generation mode">${[
  ['balanced','Balanced','activity','A natural mix of pulse, accents and musical movement.','ALL-ROUNDER'],
  ['beat','Beat Focus','gauge','Prioritizes the main beat for a clear, steady flow.','ON THE BEAT'],
  ['melodic','Melodic','wave','Follows melodic activity and phrase changes.','MUSIC-LED'],
  ['technical','Technical','keyboard','More subdivisions, sharper patterns and denser play.','HIGH PRECISION'],
  ['relax','Relax','disc','Lighter density with more space between moments.','CHILL']
].map(([key,label,ico,desc,tag],i)=>`<button type="button" class="gen-mode-option ${genMode===key?'selected':''}" data-action="set-gen-mode" data-mode="${key}" aria-pressed="${genMode===key}" aria-label="${label}: ${desc}"><span class="gen-mode-top"><span class="gen-mode-icon">${icon(ico,19)}</span><span class="gen-mode-index">0${i+1}</span><span class="gen-mode-check">${icon('check',13)}</span></span><strong>${label}</strong><small>${desc}</small><span class="gen-mode-tag">${tag}</span></button>`).join('')}</div></section><button class="gen-adv-toggle" data-action="gen-adv">${icon('settings',14)} Advanced ${genAdv?'▴':'▾'}</button>${genAdv?`<div class="gen-adv"><div class="control-grid"><label class="control-field"><span>Seed</span><input type="number" data-field="seed" value="${state.seed}"/><small>Change it for a different layout.</small></label><label class="control-field"><span>BPM override</span><input type="number" min="30" max="300" placeholder="${a?a.bpm:'Auto'}" data-field="bpmOverride" value="${escapeHtml(state.bpmOverride)}"/><small>${a?`Detected ${a.bpm} BPM (${Math.round(a.bpmConfidence*100)}%)`:'Blank = auto.'}</small></label><label class="control-field"><span>Beat offset (ms)</span><input type="number" placeholder="${a?Math.round(a.beatOffsetMs):'Auto'}" data-field="offsetOverride" value="${escapeHtml(state.offsetOverride)}"/><small>Shift the beat grid.</small></label></div><div class="range-control"><div><span>Density</span><strong id="density-value">${state.density.toFixed(2)}×</strong></div><input type="range" min="0.55" max="1.45" step="0.05" data-field="density" value="${state.density}"/><div class="range-extremes"><span>SPARSE</span><span>BUSY</span></div></div></div>`:''}</div></div>`;}
function diagnosticsPanel(d){const maxLane=Math.max(1,...d.laneDistribution),maxSub=Math.max(1,...Object.values(d.subdivisionDistribution));return `<div class="panel diagnostic-panel"><div class="panel-heading"><div class="panel-heading-icon amber">${icon('activity',18)}</div><div><h3>Generation report</h3><p>Metrics from this generator run.</p></div><span class="report-time">${d.generationMs.toFixed(1)} ms</span></div><div class="diagnostic-stats">${diagStat('BPM ESTIMATE',d.bpm.toFixed(1),'BPM',`${Math.round(d.bpmConfidence*100)}% confidence`)}${diagStat('CANDIDATES',d.candidateCount.toLocaleString(),'events',`${d.selectedCount} selected`)}${diagStat('NOTE DENSITY',d.notesPerSecond.toFixed(2),'NPS',`${d.noteCount} total notes`)}${diagStat('PEAK WINDOW',d.peakLocalDensity,'notes/sec','Rolling 1-second window')}</div><div class="diagnostics-charts"><div class="mini-chart"><div class="mini-chart-title">LANE DISTRIBUTION</div><div class="lane-bar-chart">${d.laneDistribution.map((n,i)=>`<div class="lane-bar-item"><div><i style="height:${Math.max(4,n/maxLane*100)}%;background:${LANE_COLORS[i]}"></i></div><span>L${i+1}</span><small>${n}</small></div>`).join('')}</div></div><div class="mini-chart"><div class="mini-chart-title">SUBDIVISION MIX</div><div class="subdivision-list">${Object.entries(d.subdivisionDistribution).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([label,n])=>`<div><span>${label}</span><div><i style="width:${n/maxSub*100}%"></i></div><b>${n}</b></div>`).join('')||'<span class="table-muted">No selected subdivision data.</span>'}</div></div></div><div class="diagnostic-footer"><span><i class="health-dot ${d.validationErrors?'bad':'good'}"></i>${d.validationErrors?`${d.validationErrors} validation errors`:'Structural validation passed'}</span><span>Pattern variety ${d.patternVariety}/6 · Repetition ${(d.repetitionRate*100).toFixed(0)}%</span><span>Chord ratio ${(d.chordRatio*100).toFixed(1)}%</span></div>${d.warnings.length?`<div class="warning-list">${d.warnings.map(w=>`<p><span>!</span>${escapeHtml(w)}</p>`).join('')}</div>`:''}</div>`;}
function diagStat(label,value,unit,note){return `<div class="diagnostic-stat"><span>${label}</span><strong>${value}<small>${unit}</small></strong><em>${note}</em></div>`;}

function editorPage(){const c=state.chart,v=validateChart(c);return `<div class="editor-page"><div class="editor-toolbar"><div class="editor-actions"><button class="icon-btn" data-action="undo" title="Undo (Ctrl+Z)" ${editorUndo.length?'':'disabled'}>${icon('undo',16)}</button><button class="icon-btn" data-action="redo" title="Redo (Ctrl+Y)" ${editorRedo.length?'':'disabled'}>${icon('redo',16)}</button><span class="toolbar-divider"></span><button class="btn btn-quiet btn-sm ${editorTool==='tap'?'active':''}" data-action="editor-tool" data-tool="tap">${icon('plus',14)} Tap tool</button><button class="btn btn-quiet btn-sm ${editorTool==='hold'?'active':''}" data-action="editor-tool" data-tool="hold">${icon('clock',14)} Hold tool</button><button class="btn btn-quiet btn-sm" data-action="preview-chart">${icon('play',14)} Preview</button><button class="btn btn-quiet btn-sm" data-action="save-chart">${icon('save',14)} Save chart</button><button class="btn btn-quiet btn-sm" data-action="export-chart">${icon('download',14)} Export JSON</button><label class="btn btn-quiet btn-sm file-button">${icon('upload',14)} Import JSON<input type="file" accept="application/json,.json" data-field="import-chart" hidden></label></div><div class="editor-actions"><label class="inline-setting">BPM <input type="number" min="30" max="300" data-field="chart-bpm" value="${c.metadata.bpm||120}"></label><label class="inline-setting">Snap <select data-field="editor-snap"><option value="1/2" ${editorSnap==='1/2'?'selected':''}>1/2 beat</option><option value="1/4" ${editorSnap==='1/4'?'selected':''}>1/4 beat</option><option value="1/8" ${editorSnap==='1/8'?'selected':''}>1/8 beat</option><option value="1/16" ${editorSnap==='1/16'?'selected':''}>1/16 beat</option></select></label><button class="icon-btn" data-action="zoom-out" title="Zoom out">−</button><button class="icon-btn" data-action="zoom-in" title="Zoom in">+</button></div></div><div class="editor-title-row"><div><span class="eyebrow">CHART EDITOR / ${c.metadata.difficulty.toUpperCase()}</span><h2>${escapeHtml(c.metadata.title)}</h2><p>${c.notes.length} notes · ${Math.round(c.metadata.audioDurationMs/1000)} sec · ${c.metadata.bpm||'—'} BPM</p></div><div class="editor-health"><i class="health-dot ${v.valid?'good':'bad'}"></i><span>${v.valid?'Structure valid':`${v.errors.length} errors`}</span><button class="text-btn" data-action="toggle-validation">${state.validationOpen?'Hide report':'Inspect report'}</button></div></div><div class="lane-labels"><span>LANE 1</span><span>LANE 2</span><span>LANE 3</span><span>LANE 4</span></div><div class="editor-canvas-scroll" id="editor-scroll"><canvas class="editor-canvas" id="editor-canvas" aria-label="Chart timeline editor. Click to add or select notes."></canvas></div><div class="timeline-footer"><span>${escapeHtml(editorNotice)}</span><label class="check-setting"><input type="checkbox" data-field="show-waveform" ${editorShowWaveform?'checked':''}> Waveform</label><span>0:00</span><span>${formatDuration(c.metadata.audioDurationMs)}</span></div>${state.chart.notes.find(n=>n.id===editorSelectedId)?selectedNotePanel(state.chart.notes.find(n=>n.id===editorSelectedId)) : ''}${state.validationOpen?validationPanel(v):''}<div class="editor-shortcuts"><span>SHORTCUTS</span><kbd>CTRL Z</kbd> Undo <kbd>CTRL Y</kbd> Redo <kbd>← →</kbd> Move time <kbd>↑ ↓</kbd> Move lane <kbd>DEL</kbd> Delete</div></div>`;}
function selectedNotePanel(n){const duration=n.type==='hold'?Math.max(0,n.endTimeMs-n.timeMs):0;return `<div class="selected-note-panel"><div class="selected-note-copy"><span class="eyebrow">SELECTED NOTE</span><strong>Lane ${n.lane+1} <i style="background:#fff"></i></strong><span>${(n.timeMs/1000).toFixed(3)}s · ${n.type.toUpperCase()}${n.type==='hold'?` · ${(duration/1000).toFixed(2)}s`:''}</span></div><div class="selected-note-actions"><button class="icon-btn" data-action="nudge" data-delta="-1" title="Move earlier">←</button><button class="icon-btn" data-action="nudge" data-delta="1" title="Move later">→</button><button class="icon-btn" data-action="nudge-lane" data-delta="-1" title="Previous lane">↑</button><button class="icon-btn" data-action="nudge-lane" data-delta="1" title="Next lane">↓</button>${n.type==='hold'?`<button class="btn btn-secondary btn-sm" data-action="hold-duration" data-delta="-1">− 1 beat</button><button class="btn btn-secondary btn-sm" data-action="hold-duration" data-delta="1">+ 1 beat</button>`:`<button class="btn btn-secondary btn-sm" data-action="convert-hold">${icon('clock',13)} Convert to Hold</button>`}<button class="btn btn-danger btn-sm" data-action="delete-note">${icon('trash',13)} Delete</button></div></div>`;}
function validationPanel(v){const issues=[...v.errors,...v.warnings];return `<div class="validation-report"><div class="report-heading"><strong>Validation report</strong><span>${v.errors.length} errors · ${v.warnings.length} warnings</span></div>${!issues.length?'<p class="success-copy">No structural errors or quality warnings detected.</p>':`<div class="validation-list">${issues.slice(0,30).map(i=>`<div class="validation-item"><span class="issue-kind ${i.severity}">${i.severity}</span><span>${escapeHtml(i.message)}</span></div>`).join('')}</div>`}</div>`;}

function settingsPage(){const s=state.settings;return `<div class="subpage settings-page"><div class="page-heading"><div><span class="eyebrow">MAKE THE GAME FEEL RIGHT</span><h1>Settings</h1><p>Calibrate timing and presentation for your setup. Preferences save automatically.</p></div><button class="btn btn-secondary" data-action="reset-settings">${icon('redo',15)} Reset defaults</button></div><div class="settings-layout lz-settings"><nav class="lz-setnav"><button data-action="scroll-to" data-target="set-1">Input & timing</button><button data-action="scroll-to" data-target="set-2">Layout & skin</button><button data-action="scroll-to" data-target="set-3">HUD</button><button data-action="scroll-to" data-target="set-4">Audio</button><button data-action="scroll-to" data-target="set-5">Background</button><button data-action="scroll-to" data-target="set-6">Menu music</button><button data-action="scroll-to" data-target="set-7">Data</button></nav><div class="settings-main"><section class="panel settings-panel" id="set-1"><div class="panel-heading"><div class="panel-heading-icon violet">${icon('keyboard',18)}</div><div><h3>Input & timing</h3><p>Four lanes, one consistent timing convention.</p></div></div><div class="key-map-grid">${s.keys.map((k,i)=>`<div class="key-map"><span>LANE ${i+1}</span><button class="key-cap ${state.captureKey===i?'capturing':''}" data-action="capture-key" data-lane="${i}">${state.captureKey===i?'PRESS KEY':escapeHtml(k.toUpperCase())}</button><small>${['LEFT','DOWN','UP','RIGHT'][i]}</small></div>`).join('')}</div>${numberSetting('Global timing offset','Positive values shift judgement forward.','offset',s.offset,'ms',-250,250,1)}${scrollSpeedSetting(s.speed)}${sliderSetting('Hit position','Vertical position of the receptors.','line',s.line,.3,.98,.01)}${toggleRow('Upscroll','Notes travel from bottom to top instead of top to bottom.','upscroll',s.upscroll)}</section><section class="panel settings-panel" id="set-2"><div class="panel-heading"><div class="panel-heading-icon amber">${icon('disc',18)}</div><div><h3>Layout & skin</h3><p>Sizes are a percentage of screen height, so they scale on any display.</p></div></div>${sliderSetting('Note size','Diameter of notes.','noteSize',s.noteSize,4,25,.1)}${sliderSetting('Receptor size','Diameter of the hit buttons.','receptorSize',s.receptorSize,4,25,.1)}${sliderSetting('Lane spacing','Distance between lane centres.','laneSpacing',s.laneSpacing,6,30,.1)}${sliderSetting('Receptor outline','Thickness of the hit button ring.','receptorThickness',s.receptorThickness,1,12,.5)}${sliderSetting('Note opacity','Transparency of notes.','noteOpacity',s.noteOpacity,.2,1,.05)}${sliderSetting('HUD scale','Size of score, combo, health and other overlays.','hudScale',s.hudScale,.5,1.8,.05)}</section><section class="panel settings-panel" id="set-3"><div class="panel-heading"><div class="panel-heading-icon violet">${icon('keyboard',18)}</div><div><h3>HUD elements</h3><p>Show or hide each part of the play screen.</p></div></div>${toggleRow('Hit error bar','osu!-style timing bar at the top.','showHitError',s.showHitError)}${sliderSetting('Hit error bar width','Width of the timing bar.','hitErrorWidth',s.hitErrorWidth,150,800,10)}${toggleRow('Score & accuracy','Score boxes and accuracy (top right).','showScore',s.showScore)}${toggleRow('Combo','Combo counter.','showCombo',s.showCombo)}${toggleRow('Judgement text','Perfect / Great / Good / Miss popups.','showJudgement',s.showJudgement)}${toggleRow('BPM','BPM readout (bottom right).','showBPM',s.showBPM)}${toggleRow('Clicks per second','Live hit rate.','showCPS',s.showCPS)}${toggleRow('Song progress','Thin progress line at the bottom.','showProgress',s.showProgress)}</section><section class="panel settings-panel" id="set-4"><div class="panel-heading"><div class="panel-heading-icon cyan">${icon('wave',18)}</div><div><h3>Audio & effects</h3><p>Keep note readability ahead of decoration.</p></div></div>${rangeSetting('Audio volume','volume',s.volume,0,1,.05,'%')}${rangeSetting('Background dimming','dim',s.dim,0,.9,.05,'%')}${rangeSetting('Sound effects volume','sfx',s.sfx,0,1,.05,'%')}${toggleRow('Visual effects','Glow and hit flashes.','effects',s.effects)}${toggleRow('Reduced motion','Reduce ambient movement and effects.','reducedMotion',s.reducedMotion)}</section><section class="panel settings-panel" id="set-5"><div class="panel-heading"><div class="panel-heading-icon amber">${icon('disc',18)}</div><div><h3>Background media</h3><p>Use an image or video from your device for this session.</p></div></div>${state.backgroundUrl?`<div class="background-preview" style="${state.backgroundType==='image'?`background-image:url('${state.backgroundUrl}')`:''}">${state.backgroundType==='video'?'<video id="background-preview-video" muted autoplay loop playsinline></video>':''}<span>${state.backgroundType.toUpperCase()} BACKGROUND SELECTED</span><button class="btn btn-danger btn-sm" data-action="clear-background">${icon('trash',13)} Remove</button></div>`:`<div class="background-empty"><div>${icon('disc',20)}</div><span>No custom background selected.</span><button class="btn btn-secondary btn-sm" data-action="choose-background">${icon('upload',14)} Choose image / video</button></div>`}${selectSetting('Game skin','skin',s.skin||'midnight',[['midnight','Midnight'],['aurora','Aurora'],['sunset','Sunset'],['neon','Neon Circuit'],['graphite','Graphite'],['rose','Rose Quartz'],['ocean','Deep Ocean']])}${selectSetting('Interface theme','theme',lunarThemeEnabled()?'lunar-forge':s.theme,[['winter-forge','Winter Forge 2026'],...(lunarAvailable()?[['lunar-forge','Lunar Forge 2027']]:[]),['violet','Classic'],['cyan','Cyan'],['amber','Amber']])}${selectSetting('Default difficulty','difficulty',s.difficulty,DIFFICULTIES.map(d=>[d,d]))}<p class="settings-note">${icon('shield',14)} Preferences save locally. Background media is session-only; it is not embedded in exported charts.</p></section><section class="panel settings-panel" id="set-6"><div class="panel-heading"><div class="panel-heading-icon cyan">${icon('wave',18)}</div><div><h3>Menu background music</h3><p>${winterCampaignAvailable()?'The Winter Forge soundtrack is included. Add your own tracks to the rotation.':'Add your own tracks to the rotation.'}</p></div></div>${toggleRow('Enable background music','Music plays in menus and pauses during gameplay.','bgmEnabled',s.bgmEnabled!==false)}${rangeSetting('Background music volume','bgmVolume',s.bgmVolume??.22,0,1,.02,'%')}${winterBrandAvailable?`<div class="settings-control-row"><div><strong>Winter Forge banner</strong><span>Show the event card on Home.</span></div><button class="btn btn-secondary" data-action="winter-show-banner" ${readLocal('rfv040-winter-banner:'+(accountId()||'guest'))===false?'':'disabled'}>Show banner</button></div>`:''}<div class="bgm-toolbar"><button class="btn btn-secondary btn-sm" data-action="add-bgm">${icon('plus',14)} Add music files</button><span>${state.bgmTracks.length} track(s) available</span></div><div class="bgm-track-list">${state.bgmTracks.map(track=>`<div class="bgm-track"><span class="bgm-track-icon">${icon('disc',15)}</span><strong title="${escapeHtml(track.name)}">${escapeHtml(track.name)}</strong>${track.builtIn?'<small class="bgm-built-in">WINTER FORGE</small>':`<button class="icon-btn" data-action="remove-bgm" data-id="${escapeHtml(track.id)}" aria-label="Remove ${escapeHtml(track.name)}">${icon('trash',13)}</button>`}</div>`).join('')||'<p class="table-muted">No background music added yet.</p>'}</div><p class="settings-note">Your added tracks are stored locally.${winterCampaignAvailable()?' The event soundtrack is included.':''}</p></section><section class="panel settings-panel" id="set-7"><div class="panel-heading"><div class="panel-heading-icon amber">${icon('trash',18)}</div><div><h3>Data</h3><p>Manage what Rhythm Forge stores in this browser.</p></div></div><div class="settings-control-row"><div><strong>Reset data</strong><span>Clears scores, play history, skill profile and timing offsets. Songs and settings are kept.</span></div><button class="btn btn-danger btn-sm" data-action="reset-data">${icon('redo',14)} Reset data</button></div><div class="settings-control-row"><div><strong>Delete all songs</strong><span>Removes every imported song with its charts and scores (${state.projects.length} song${state.projects.length===1?'':'s'}).</span></div><button class="btn btn-danger btn-sm" data-action="delete-all-songs" ${state.projects.length?'':'disabled'}>${icon('trash',14)} Delete all songs</button></div></section></div><aside class="settings-side"><div class="panel settings-summary"><span class="eyebrow">CURRENT CONFIGURATION</span><h3>Ready to play.</h3><p>Your settings are saved as you change them.</p><div class="summary-row"><span>KEY MAP</span><strong>${s.keys.map(k=>k.toUpperCase()).join(' · ')}</strong></div><div class="summary-row"><span>TIMING OFFSET</span><strong>${s.offset>0?'+':''}${s.offset} ms</strong></div><div class="summary-row"><span>NOTE SPEED</span><strong>${s.speed.toFixed(1)}×</strong></div><div class="summary-row"><span>DEFAULT DIFFICULTY</span><strong>${s.difficulty.toUpperCase()}</strong></div><div class="settings-side-note">${icon('activity',16)}<span>Browser audio timing can vary by device. Adjust offset by 5 ms steps to fine-tune.</span></div></div><div class="panel calibration-card"><div class="calibration-visual"><div class="calibration-ring"></div><div class="calibration-dot"></div></div><strong>Timing calibration</strong><p>V3 follows the native music clock. Other charts apply ${Math.round(outputLatencyMs())} ms of automatic compensation before your offset.</p><p>Play a chart and adjust the offset until your hits line up with audio.</p><div class="calibration-buttons"><button class="btn btn-secondary btn-sm" data-action="adjust-offset" data-delta="-5">− 5 ms</button><button class="btn btn-secondary btn-sm" data-action="adjust-offset" data-delta="5">+ 5 ms</button></div></div></aside></div></div>`;}
function numberSetting(label,desc,key,value,unit,min,max,step){return `<div class="settings-control-row"><div><strong>${label}</strong><span>${desc}</span></div><label class="value-control"><input type="number" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><span>${unit}</span></label></div>`;}
function sliderSetting(label,desc,key,value,min,max,step){return `<div class="scroll-speed-setting"><div class="scroll-speed-heading"><div><strong>${label}</strong><span>${desc}</span></div><label class="value-control"><input id="setting-${key}-num" type="number" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${Number(value)}"><output id="setting-${key}-value">${fmtSetting(key,Number(value))}</output></label></div><input aria-label="${label}" type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;}
function scrollSpeedSetting(value){return sliderSetting('Note scroll speed','Fine control from 0.10× (very slow) to 10× (extreme). Default 1.00×.','speed',value,.1,10,.05)+`<div class="speed-presets">${[.5,.75,1,1.5,2,3,5,8].map(v=>`<button class="btn btn-quiet btn-sm ${Math.abs(v-value)<.001?'active':''}" data-action="set-speed" data-value="${v}">${v}×</button>`).join('')}</div>`;}
function rangeSetting(label,key,value,min,max,step,unit){return `<div class="range-setting"><div><span>${label}</span><strong id="setting-${key}-value">${Math.round(value*100)}%</strong></div><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;}
function toggleRow(label,desc,key,value){return `<div class="settings-control-row"><div><strong>${label}</strong><span>${desc}</span></div><button role="switch" aria-label="${escapeHtml(label)}" aria-checked="${value}" class="toggle ${value?'enabled':''}" data-action="toggle-setting" data-setting="${key}"><i></i></button></div>`;}
function selectSetting(label,key,value,options){return `<div class="settings-control-row"><div><strong>${label}</strong><span>Apply to the current workspace.</span></div><select aria-label="${escapeHtml(label)}" data-setting="${key}">${options.map(([v,l])=>`<option value="${v}" ${value===v?'selected':''}>${l}</option>`).join('')}</select></div>`;}

function spectatorControls(){
  if(!game?.autoplay)return '';
  const mode=game.autoplay.mode,bounds=playbackBounds(),end=spectatorEnd(),time=clamp(audio.currentTime*1000,bounds.start,end);
  return `<div class="autoplay-status">
    <span>${AUTOPLAY_LABELS[mode]}${mode==='human'?` · ${game.autoplay.accuracy}% target`:''}</span>
    <div class="autoplay-seek">
      <button type="button" data-action="spectator-back" aria-label="Back 5 seconds">−5s</button>
      <input id="spectator-position" type="range" aria-label="Playback position" min="${bounds.start}" max="${end}" step="1" value="${time}">
      <output id="spectator-time">${formatDuration(time)} / ${formatDuration(end)}</output>
    </div>
  </div>`;
}
function gamePage(){
  if(!game?.chart)return `<section class="rhythm-game" id="rhythm-game"><div class="play-empty"><button class="btn btn-primary" data-action="demo">Start demo</button></div></section>`;
  const counts=game?.counts;
  return `<section class="rhythm-game${game.eventBoss?' winter-boss-game':''}" id="rhythm-game">
    <header class="play-topline" aria-label="Gameplay controls">
      <div class="play-controls">
        <button class="btn btn-quiet btn-sm" data-action="toggle-mute" aria-label="Toggle audio" title="Toggle audio">${icon('wave',14)} <span>${audio.muted?'Audio off':'Audio'}</span></button>
        <button class="btn btn-quiet btn-sm" data-action="restart-game" aria-label="Retry chart" title="Retry chart">${icon('redo',14)} <span>Retry</span></button>
        <button class="btn btn-primary btn-sm" id="game-pause-control" data-action="pause-game" aria-label="Pause game" title="Pause">${icon('pause',14)} <span>Pause</span></button>
        ${game.extras.setlist?`<button class="btn btn-quiet btn-sm" data-action="skip-setlist-song">Skip song</button>`:''}
        <button class="btn btn-quiet btn-sm play-exit" data-action="exit-game"  aria-label="Exit game" title="Exit game">${icon('x',14)} <span>Exit</span></button>
      </div>
    </header>
    ${game.eventBoss?`<aside class="winter-boss-hud" id="winter-boss-hud" aria-label="Frost Warden">
      <div class="winter-boss-heading"><b>❄ Frost Warden</b><span>Round ${game.eventBoss.round} / 3</span></div>
      <progress id="winter-boss-health" max="1" value="${game.bossHp}" aria-label="Frost Warden armor"></progress>
      <span id="winter-phase">Exposed</span>
    </aside>`:''}
    ${game.lunarBoss?'<aside class="lf-boss-hud" id="lf-boss-hud" aria-label="Lunar boss status"><strong data-lf-boss-title></strong><meter min="0" max="1" value="1" aria-label="Boss health"></meter><span data-lf-boss-caption></span></aside>':''}
    ${spectatorControls()}
    <div class="play-hud">
      <div class="play-metric score-metric"><span>SCORE</span><strong id="hud-score">${(game?.score||0).toLocaleString('en-US')}</strong></div>
      <div class="play-metric accuracy-metric"><span>ACCURACY</span><strong id="hud-accuracy">${scoreAccuracyFor(counts||{}).toFixed(2)}%</strong></div>
      <div class="live-judgement"><span class="live-judgement-label">JUDGEMENT</span><strong id="last-judgement">READY</strong></div>
    </div>
    ${game.extras.showLyrics?'<output class="winter-lyrics winter-game-lyrics" id="winter-game-lyrics" aria-label="Current lyric"></output>':''}
    <div class="autoplay-banner" id="initial-audio-banner" hidden><span>Tap Start audio to begin.</span><button class="btn btn-primary btn-sm" data-action="resume-audio">${icon('play',14)} Start audio</button></div>
    <button class="osu-skip" id="osu-skip" data-action="skip-intro">Skip ▸</button><div class="game-canvas-wrap" id="game-wrap"><output id="combo-milestone" class="combo-milestone"></output><canvas class="game-canvas" id="game-canvas" aria-label="Four lane rhythm game playfield"></canvas><div class="touch-pads" id="touch-pads" role="group" aria-label="Touch lane controls">${game.settings.keys.map((key,lane)=>`<div class="touch-pad" data-lane="${lane}" style="--lane:${lane}" aria-label="Lane ${lane+1}, key ${escapeHtml(key.toUpperCase())}"></div>`).join('')}</div><div class="pause-overlay lz-pause" id="game-pause-overlay" hidden><h2>Paused</h2><button class="lz-pbtn g" data-action="resume-game">Continue</button><button class="lz-pbtn o" data-action="restart-game">Retry</button><button class="lz-pbtn r" data-action="exit-game">Quit</button><p class="lz-pstat">Accuracy <b id="pause-accuracy"></b><br>Score <b id="pause-score"></b></p><p id="resume-audio-error" role="status" hidden>Audio could not start. Select Continue to try again.</p></div><div id="resume-countdown" class="resume-countdown" aria-live="polite" hidden></div>
    <button id="resume-audio-gesture" data-action="resume-audio-gesture" class="btn btn-primary" hidden>Start audio and resume</button></div>
  </section>`;
}
function performanceSummaryMarkup(result){
  const perf=result.performance;
  if(!perf)return '';
  const timing=perf.timing?.overall||{},bins=timing.histogram?.bins||[];
  const maxBin=Math.max(1,...bins.map(bin=>bin.count));
  const signed=value=>value>0?'+'+value:String(value);
  const milliseconds=value=>Number.isFinite(value)?signed(value)+' ms':'—';
  const timingDirection={early:'Early',late:'Late',balanced:'Centered',centered:'Centered'}[timing.bias]||'Insufficient data';
  const stat=(name,value,detail)=>`<div><small>${name}</small><strong>${value}</strong><span>${detail}</span></div>`;
  const skillNames={stream:'Streams',jack:'Repeats',chord:'Chords',burst:'Bursts',jumpstream:'Jumpstreams',hold:'Holds',reading:'Reading'};
  const skills=Object.entries(skillNames).filter(([key])=>perf.skills?.[key]?.status==='measured');
  const recovery=perf.stability?.recovery;
  const advice=(perf.recommendations||[]).filter(item=>item.confidence>=.45).slice(0,3);
  const weakest=result.weakest;
  return `<section class="rf-performance-card">
    <header class="rf-insight-header"><h3>Post-play insights</h3><span>${timing.sampleSize||0} timed inputs</span></header>
    <div class="rf-performance-grid">
      ${stat('Mean hit error',milliseconds(timing.meanMs),timingDirection)}
      ${stat('Timing spread',milliseconds(timing.standardDeviationMs).replace(/^\+/u,''),'Standard deviation')}
      ${stat('Consistency',Number.isFinite(perf.consistency?.score)?perf.consistency.score+'%':'—','Across timed inputs')}
      ${stat('Combo recovery',Number.isFinite(recovery?.recoveryRate)?recovery.recoveryRate+'%':'—',recovery?.measuredRecoveries?`After ${recovery.measuredRecoveries} missed inputs`:'No measurable recovery')}
    </div>
    ${timing.sampleSize>=5&&bins.length?`<div class="rf-timing-chart"><h4>Timing distribution</h4>
      <div class="rf-timing-bars" role="img" aria-label="Histogram of hit error from early to late">${bins.map(bin=>`<i class="${bin.centerMs<0?'early':bin.centerMs>0?'late':'center'}" title="${milliseconds(bin.centerMs)} · ${bin.count} inputs" style="height:${bin.count?Math.max(2,bin.count/maxBin*100):0}%"></i>`).join('')}</div>
      <div class="rf-timing-axis"><span>Early</span><span>On time</span><span>Late</span></div></div>`:''}
    ${skills.length?`<div class="rf-skill-tags">${skills.map(([key,label])=>`<span>${label}<b>${Math.round(perf.skills[key].score)}</b><small>${perf.skills[key].sampleSize} inputs</small></span>`).join('')}</div>`:''}
    ${weakest||advice.length?`<div class="rf-practice"><h4>Practice targets</h4>
      ${weakest===lastPractice?.bounds&&weakest?`<p><b>${formatDuration(weakest.start||1)} – ${formatDuration(weakest.end)}</b><button class="btn btn-secondary btn-sm" data-action="weakest-section">Practice this section</button></p>`:''}
      ${advice.map(item=>`<p><b>${escapeHtml(item.issue)}</b><span>${escapeHtml(item.practice)}</span></p>`).join('')}</div>`:''}
    </section>`;
}
function resultPracticeTools(result){
  const replay=resultReplay?.result===result;
  const highlights=result.highlights?.length?`<section class="panel account-panel"><h3>Performance highlights</h3><ul>${result.highlights.map(item=>
    `<li><strong>${escapeHtml(item.name)}</strong><span>${formatDuration(item.time)}</span>
    ${replay?`<button class="btn btn-quiet" data-action="replay-highlight" data-time="${Math.round(item.time)}">Watch</button>`:''}</li>`).join('')}</ul></section>`:'';
  const setlistNext=game?.extras.setlist&&setRun?.id===game.extras.setlist?'<button class="btn btn-primary" data-action="next-setlist-song">Next song</button>':'';
  const names={accuracy:'Accuracy',combo:'Combo',completion:'Completion',timing:'Timing error in ms',repetitions:'Clean repeats'};
  const goal=result.practiceGoal;
  return `${goal?`<p>${names[goal.kind]} · ${Number.isFinite(goal.actual)?goal.actual.toFixed(1):'—'} / ${goal.target} · ${goal.success?'Reached':'Try again'}</p>`:''}
    ${result.personalGoal?`<p>Personal goal · ${result.personalGoal.accuracy}% and ${result.personalGoal.combo}x · ${result.personalGoal.reached?'Reached':'In progress'}</p>`:''}
    ${highlights}<div class="account-actions">
    ${setlistNext}<button class="btn btn-secondary" data-action="share-performance">Share performance</button></div>`;
}
function resultTitle(result){
  return findWinterStage(result.eventStageId)?.title||result.chartTitle||state.project?.title||state.chart?.metadata.title||'Play result';
}
function resultsPage(){if(!state.result)return dashboard();const r=state.result,c=r.judgements??{},best=!r.autoplay&&state.bestResults.find(x=>x.chartId===r.chartId&&x.difficulty===r.difficulty);return `<div class="osu-results"><div class="osu-res-rank"><span class="g-${escapeHtml(String(r.grade).toLowerCase())}">${r.grade}</span></div><div class="osu-res-card"><div class="osu-res-title"><h2>${escapeHtml(resultTitle(r))}</h2><span style="--dc:${DIFF_COLORS[r.difficulty]||'#ff66aa'}">${r.difficulty}</span></div><div class="osu-res-score"><strong>${r.score.toLocaleString()}</strong><em>Max ${SCORE_V2_VERSION.includes('lazer')?'1,000,000':''}</em></div><div class="osu-res-row"><div><small>ACCURACY</small><b>${r.accuracy.toFixed(2)}%</b></div><div><small>MAX COMBO</small><b>${r.maxCombo.toLocaleString()}x</b></div><div><small>GRADE</small><b>${r.grade}</b></div></div><div class="osu-res-judge">${JUDGEMENT_TIERS.map(t=>`<div class="result-judgement ${t.key}"><span>${t.label}</span><strong>${c[t.key]||0}</strong></div>`).join('')}</div>${best&&best.score===r.score?`<div class="personal-best">${icon('check',15)} New personal best</div>`:''}${r.playId&&!r.autoplay?`<div class="osu-res-row"><div><small>PLAY RP</small><b>${r.rp==null?'—':r.rp.toFixed(2)}</b></div><div><small>TOTAL RP GAIN</small><b>${r.ranked&&r.rpGain!=null?'+'+r.rpGain.toFixed(2):'—'}</b></div><div><small>FORGE XP</small><b>${r.xpGain==null?'—':'+'+r.xpGain}</b></div></div>${!r.ranked?`<p>${escapeHtml(r.rankReason)}</p>`:''}${r.level?`<p>Level ${r.level} · ${Math.round(r.levelProgress*100)}% to next level${r.mastery?' · '+escapeHtml(r.mastery)+' mastery':''}</p>`:''}
    ${r.awards?.length?`<p>Unlocked ${r.awards.map(award=>escapeHtml(award.replaceAll('-',' '))).join(', ')}</p>`:''}
     ${r.eventStageId?winterResultMarkup(r):''}${lunarResultsMarkup(r,escapeHtml)}`:''}${r.autoplay?`<p class="autoplay-result">${AUTOPLAY_LABELS[r.autoplay.mode]}${r.autoplay.mode==='human'?` · ${r.autoplay.accuracy}% target`:''} · Unranked</p>`:performanceSummaryMarkup(r)}${!r.autoplay?resultPracticeTools(r):''}<div class="results-actions">${resultReplay?.result===r?`<button class="btn btn-secondary btn-lg" data-action="watch-replay">${icon('play',16)} Watch replay</button>`:''}<button class="btn btn-primary btn-lg" data-action="restart-game">${icon('redo',16)} Retry</button>${r.eventStageId?`<button class="btn btn-secondary btn-lg" data-action="navigate" data-screen="winter">Return to expedition</button>`:`<button class="btn btn-secondary btn-lg" data-action="navigate" data-screen="library">${icon('library',16)} Song select</button>`}<button class="btn btn-quiet btn-lg" data-action="open-editor">${icon('grid',16)} Inspect</button></div></div></div>`;}
function updatePackScreen(focus) {
  if (state.screen !== 'packs') return;
  render();
  if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  if (focus === '.rf-pack-status' && packUi.candidate && !packUi.busy && innerWidth <= 710) {
    root.querySelector('.rf-pack-dossier h2')?.scrollIntoView({ block: 'start' });
  }
}

function packProgress({ phase, completed, total }) {
  const status = root.querySelector('.rf-pack-status');
  if (status) status.textContent = `${phase === 'storage' ? 'Preparing pack storage' : 'Checking pack assets'} · ${completed} / ${total}`;
}

async function refreshContentPacks() {
  const generation = ++packRefreshGeneration;
  let changed = false, lunarAvailabilityChanged = false;
  try {
    const catalog = await withTimeout(packRegistry.list(), 4000, 'Pack storage could not be opened.');
    if (generation !== packRefreshGeneration) return;
    const wasWinter = winterCampaignAvailable();
    const wasLunar = lunarAvailable();
    changed = !!packUi.storageError || catalog.size !== packCatalog.size || [...catalog].some(([id, item]) => {
      const prior = packCatalog.get(id);
      return !prior || item.key !== prior.key || item.active !== prior.active || item.enabled !== prior.enabled ||
        item.readiness !== prior.readiness || item.issues.join('') !== prior.issues.join('');
    });
    packCatalog = catalog;
    lunarAvailabilityChanged = wasLunar !== lunarAvailable();
    if (state.librarySource && !['all','imported','official','community'].includes(state.librarySource) &&
      !packCatalog.get(state.librarySource)?.active) state.librarySource = 'all';
    packUi.storageError = '';
    if (wasWinter !== winterCampaignAvailable()) {
      state.bgmTracks = mergeBuiltInBgm(state.bgmTracks.filter(track => !track.builtIn));
      if (!winterCampaignAvailable()) {
        stopWinterPreview();
        pauseWinterMusic();
        winterView.music.enabled = false;
        if(currentBgmId?.startsWith('winter-bgm-')){
          pauseMenuBgm();
          currentBgmId=null;
          bgmAudio.removeAttribute('src');
        }
      }
      resumeMenuMusic();
    }
  } catch (error) {
    if (generation !== packRefreshGeneration) return;
    changed = packUi.storageError !== error.message;
    packUi.storageError = error.message;
  }
  if (!changed) return;
  if (state.screen === 'packs') {
    if (!packUi.busy) updatePackScreen();
  } else if ((lunarAvailabilityChanged && !['game','loader'].includes(state.screen)) ||
      ['library','practice','events','winter','lunar'].includes(state.screen)) render();
}

function releasePackPreviews() {
  packPreviewGeneration++;
  const audioPreview = root.querySelector('[data-pack-audio]');
  if (audioPreview?.src) {
    audioPreview.pause();
    audioPreview.removeAttribute('src');
    audioPreview.load();
  }
  for (const url of packPreviewUrls) {
    // Give file-origin media requests time to release their last reference.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  packPreviewUrls.clear();
}

function mountPackPreviews() {
  const generation = packPreviewGeneration;
  const candidate = packUi.candidate;
  const record = candidate ?? selectedPackRecord(packCatalog,packUi);
  if (!record) return;
  async function mount(selector, path, embedded) {
    const host = root.querySelector(selector);
    if (!host || !path && !(embedded && record.readiness === 'ready')) return;
    try {
      let url;
      if (embedded && record.readiness === 'ready') url = embedded();
      else {
        const blob = candidate ? slicePackAsset(packUi.file, record.entries[path]) : await packRegistry.asset(record, path, { verify: true });
        if (generation !== packPreviewGeneration || !host.isConnected) return;
        url = URL.createObjectURL(blob);
        packPreviewUrls.add(url);
      }
      if (!url || !host.isConnected) return;
      if (host instanceof HTMLAudioElement) {
        host.src = url;
        host.addEventListener('play', () => { pauseMenuBgm(); pauseWinterMusic(); });
        host.addEventListener('pause', resumeMenuMusic);
      } else {
        const img = document.createElement('img');
        img.alt = '';
        img.src = url;
        host.replaceChildren(img);
        host.hidden = false;
      }
    } catch (error) {
      if (host.isConnected) {
        host.hidden = true;
        const status = root.querySelector('.rf-pack-status');
        if (status) status.textContent = error.message;
      }
    }
  }
  void mount('[data-pack-art]', record.manifest.artwork, record.artworkUrl);
  void mount('[data-pack-audio]', record.manifest.preview, record.previewUrl);
}

function packReview(file, scanned) {
  const existing = packCatalog.get(scanned.manifest.id);
  const repair = !!existing && (existing.readiness === 'damaged' || existing.manifest.version === scanned.manifest.version);
  packUi.file = file;
  packUi.candidate = scanned;
  packUi.candidateLabel = repair ? 'Repair pack' : existing ? 'Install update' : 'Install pack';
  packUi.expectedKey = existing?.key ?? null;
  packUi.repair = repair;
  const dependencyIssues = scanned.manifest.dependencies.flatMap(({ id, range }) => {
    const dep = packCatalog.get(id);
    return dep?.active && matchesPackRange(dep.manifest.version, range) ? [] : [`Install or enable a compatible version of ${id}.`];
  });
  const oldVersion = existing?.readiness === 'damaged' ? null : existing?.manifest.version;
  if (oldVersion && comparePackVersions(scanned.manifest.version, oldVersion) < 0) {
    dependencyIssues.push('A newer version is installed. Use Roll back if a previous version is available.');
  }
  packUi.candidateBlocked = dependencyIssues.join(' ');
}

function clearPackReview() {
  packUi.candidate = null;
  packUi.file = null;
}

async function runPackOperation(label, work) {
  if (packUi.busy) return;
  packUi.busy = new AbortController();
  packUi.status = label;
  updatePackScreen('.rf-pack-status');
  try { packUi.status = await work(packUi.busy.signal); }
  catch (error) { packUi.status = error.name === 'AbortError' ? 'Pack operation cancelled.' : error.message; }
  finally {
    packUi.busy = null;
    updatePackScreen('.rf-pack-status');
  }
}

function openPackFile(file) {
  return runPackOperation('Reading pack manifest…', async signal => {
    clearPackReview();
    const scanned = await packRegistry.inspect(file, { signal, progress: packProgress });
    packReview(file, scanned);
    return 'File validated. Review the pack before applying changes.';
  });
}

function downloadPackBlob(blob, name) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function packAction(action, target) {
  if (action === 'cancel') { packUi.busy?.abort(); return; }
  if (packUi.busy) return;
  if (action === 'select') {
    packUi.selected = target.dataset.id;
    clearPackReview();
    updatePackScreen('[data-action="pack-select"][aria-current="true"]');
    if (innerWidth <= 710) root.querySelector('.rf-pack-dossier h2')?.scrollIntoView({ block: 'start' });
    return;
  }
  if (action === 'discard') { clearPackReview(); packUi.status = ''; updatePackScreen('[data-pack-file]'); return; }
  if (action === 'install' && packUi.candidate && !packUi.candidateBlocked) {
    void runPackOperation('Writing pack and registry together…', async signal => {
      const record = await packRegistry.install(packUi.file, { signal, repair: packUi.repair, expectedKey: packUi.expectedKey, progress: packProgress });
      packUi.selected = record.id;
      clearPackReview();
      await refreshContentPacks();
      return `${record.manifest.name} v${record.manifest.version} is installed.`;
    });
    return;
  }
  const record = selectedPackRecord(packCatalog,packUi);
  if (action === 'refresh' || action === 'cleanup') {
    void runPackOperation('Checking storage…', async () => {
      const cleaned = action === 'cleanup' ? await packRegistry.cleanup() : null;
      packUi.quota = await packRegistry.estimate();
      await refreshContentPacks();
      return cleaned === null ? packUi.storageError || 'Storage refreshed.' : `Removed ${cleaned} unused archive entries.`;
    });
  } else if (action === 'theme' && record.active && (record.id!==LUNAR_ID||lunarAvailable())) {
    changeSetting('contentAccentPack', state.settings.contentAccentPack === record.id ? '' : record.id, false);
    render();
  } else if (action === 'validate') {
    void runPackOperation('Validating installed assets…', async signal => {
      try { await packRegistry.validate(record, { signal, progress: packProgress }); }
      catch (error) {
        if (canMarkPackDamaged(error)) {
          await packRegistry.markDamaged(record);
          await refreshContentPacks();
        }
        throw error;
      }
      return 'All installed assets passed validation.';
    });
  } else if (action === 'export') {
    void runPackOperation('Checking archive and export permissions…', async () => {
      let archive;
      try { archive = await packRegistry.export(record); }
      catch (error) {
        if (canMarkPackDamaged(error)) {
          await packRegistry.markDamaged(record);
          await refreshContentPacks();
        }
        throw error;
      }
      downloadPackBlob(archive, `${record.id}-${record.manifest.version}.rfpack`);
      return 'Pack download started.';
    });
  } else if (['enable', 'disable', 'ask-uninstall', 'ask-rollback'].includes(action)) {
    const next = action.replace('ask-', '');
    const change = () => runPackOperation('Updating content registry…', async () => {
      await packRegistry.change(record.id, next, { expectedKey: record.key ?? null });
      if (next === 'uninstall') packUi.selected = null;
      await refreshContentPacks();
      return { enable: 'Pack enabled.', disable: 'Pack disabled.', uninstall: 'Pack files removed. Your play records have been kept.', rollback: 'Previous pack version restored.' }[next];
    });
    if (next === 'uninstall' || next === 'rollback') {
      showConfirmModal(next === 'uninstall' ? 'Uninstall this pack?' : 'Restore the previous pack version?',
        next === 'uninstall' ? 'All local accounts will lose access to these pack files. Scores, replays and progress stay in your saves.' :
          'The current pack version will be replaced. Records from other chart revisions will stay in your history.',
        next === 'uninstall' ? 'Uninstall' : 'Roll back', change);
    } else void change();
  }
}

document.addEventListener('submit', event => {
  if (!event.target.matches('[data-pack-search]')) return;
  event.preventDefault();
  packUi.query = String(new FormData(event.target).get('query')).slice(0, 120);
  packUi.selected = null;
  updatePackScreen('[data-pack-search] input');
});

window.addEventListener('focus', () => {
  if(lunarThemeEnabled() || ['home','settings','library','practice','events','winter','lunar'].includes(state.screen)){
    void refreshContentPacks();
  }
});

function libraryProjects() {
  const list = [...state.projects];
  if (!list.some(item => item.id === officialDemoProject().id)) list.push(officialDemoProject());
  if (winterCampaignAvailable()) {
    const progress = currentWinterProgress();
    for (const track of WINTER_TRACKS) {
      if (track.archived || !winterTrackAvailable(track, progress)) continue;
      const item = officialWinterProject(track);
      if (item) list.push(item);
    }
  }
  for (const record of packCatalog.values()) {
    if (record.source !== 'installed' || !record.active) continue;
    for (const song of record.songs) list.push({
      id: 'rfpack:' + record.id + ':' + song.id, packId: record.id, packOrigin: 'community',
      title: song.title, artist: song.artist, audioName: song.audio.split('/').at(-1),
      audioDurationMs: song.charts[0].metadata.audioDurationMs, charts: song.charts,
      packRecord: record, packSong: song,
    });
  }
  return list;
}

async function loadPlayableProject(project) {
  if (!project.packRecord) return project;
  const current = packCatalog.get(project.packId);
  if (!current?.active || current.key !== project.packRecord.key) throw Error('The pack changed. Select the song again.');
  try {
    const playable = await packRegistry.loadSong(current, project.packSong);
    if (!audio.canPlayType(playable.audioBlob.type)) throw Error('This browser does not support the recording format.');
    const artwork=project.packId===LUNAR_ID&&project.packSong.artwork;
    const artworkBlob=artwork?await packRegistry.asset(current,artwork,{verify:true}).catch(()=>null):null;
    return { ...project, ...playable, artworkBlob, audioHash: project.charts[0].recording };
  } catch (error) {
    if (['MISSING_ASSET', 'INTEGRITY'].includes(error.code)) {
      void packRegistry.markDamaged(current).then(refreshContentPacks).catch(() => {});
    }
    throw error;
  }
}


const lunarView={tab:'expedition',chapter:null,difficulty:'normal',loading:false};
let lunarArtUrl;
const currentLunarPassport=()=>lunarPassport(state.account?.seasonal);
const lunarPack=()=>packCatalog.get(LUNAR_ID);
const lunarAvailable=()=>lunarRecordIsTrusted(lunarPack());

function seasonalHubEntries(){
  const winter=packCatalog.get(WINTER_PACK_ID);
  const winterProgress=currentWinterProgress();
  const winterStages=[...WINTER_EVENT.chapters.flatMap(chapter=>chapter.stages),WINTER_EVENT.finale];
  const lunar=lunarPack(), passport=currentLunarPassport(), available=lunarAvailable();
  const winterActive=winterCampaignAvailable();
  return [
    {id:WINTER_EVENT.id,title:'The Lost Aurora',description:'Restore the Aurora Core and face the Frost Warden.',
      logo:winterWordmark(),cover:winterActive?`<img src="${escapeHtml(winterAsset('expedition.jpg'))}" alt="">`:'',
      completed:winterStages.filter(stage=>winterProgress.stages[stage.id]?.cleared).length,total:winterStages.length,
      status:winterActive?'Enabled':winter?.readiness==='unavailable'?'Web and Full editions':'Disabled',
      route:winterActive||!edition.winterCampaign?'winter':'packs',
      action:winterActive?'Enter Winter Forge':edition.winterCampaign?'Manage Winter Forge':'View Winter Passport',
      content:winterActive?'Winter expedition, soundtrack and seasonal collection.':'Winter progress is retained in your account.'},
    {id:LUNAR_EVENT_ID,title:'The First Dawn',description:'Follow An and Mộc Dương through four chapters to sound the First Bell.',
      logo:lunarWordmark(),cover:available?'<img data-lunar-art="artwork/event-key-art.jpg" alt="">':'',
      completed:lunarChapterProgress(passport).reduce((sum,chapter)=>sum+chapter.cleared,0),total:LUNAR_STAGES.length,
      status:available?'Enabled':!lunar?'Optional Content Pack':!lunar.enabled?'Disabled':'Verified archive required',
      route:available?'lunar':'packs',action:available?'Enter Lunar Forge':'Manage Lunar Forge',
      content:available?'15 stages, three bosses and 12 Lantern Seals.':'Install the separate Lunar Forge 2027 pack in Content Packs.'},
  ];
}


function mountLibraryCover(project){
  const image=root.querySelector('[data-library-cover]:not([src])');
  if(!image||!project?.packRecord||!project.packSong.artwork)return;
  loadPackImage(image,project.packRecord,project.packSong.artwork);
}

function loadPackImage(image,record,path){
  const generation=packPreviewGeneration;
  void packRegistry.asset(record,path,{verify:true}).then(blob=>{
    if(generation!==packPreviewGeneration||!image.isConnected)return;
    const url=URL.createObjectURL(blob);
    packPreviewUrls.add(url);
    image.src=url;
  }).catch(()=>{if(image.isConnected)image.remove();});
}

function mountLunarArtwork(){
  const record=lunarPack();
  if(!lunarRecordIsTrusted(record))return;
  for(const image of root.querySelectorAll('[data-lunar-art]'))loadPackImage(image,record,image.dataset.lunarArt);
}

function showLunarDialogue(id, activate, after){
  const scene=LUNAR_STORY[id];
  if(!scene){activate?.();after?.();return;}
  if(document.getElementById('lf-dialog'))return;
  const host=document.createElement('div');
  host.id='lf-dialog';
  host.className=id==='after-the-first-dawn'?'lf-dialog lf-dialog-finale':'lf-dialog';
  host.setAttribute('role','dialog');
  host.setAttribute('aria-modal','true');
  host.setAttribute('aria-labelledby','lunar-dialog-title');
  let position=0;
  const close=()=>{clearLocalDialog(host);after?.();};
  const draw=()=>{
    host.innerHTML=lunarLineMarkup(scene,position,!!activate,escapeHtml);
    host.querySelector('[data-lunar-dialog="next"]').focus();
  };
  host.addEventListener('click',event=>{
    const action=event.target.closest('[data-lunar-dialog]')?.dataset.lunarDialog;
    if(action==='back'&&position>0){position--;draw();}
    if(action==='next'&&position<scene.length-1){position++;draw();return;}
    if(action==='next'||action==='skip'){close();activate?.();}
  });
  document.body.append(host);
  setupLocalDialog(host,close);
  draw();
}

async function playLunarStage(id){
  const stage=lunarStage(id), record=lunarPack(), owner=accountId(), difficulty=lunarView.difficulty;
  if(lunarView.loading||!stage||!lunarRecordIsTrusted(record)||!lunarStageUnlocked(currentLunarPassport(),id))return;
  lunarView.loading=true;
  try{
    const song=record.songs.find(item=>item.id===id);
    const palette=currentLunarPassport().equipped ?? {};
    const artwork=palette.background==='first-dawn'?'artwork/the-first-dawn.jpg':'artwork/'+id+'.jpg';
    const [loaded,art] = await Promise.all([
      packRegistry.loadSong(record,song),packRegistry.asset(record,artwork,{verify:true}),
    ]);
    if(state.screen!=='lunar'||accountId()!==owner||lunarPack()?.key!==record.key||!lunarAvailable())return;
    const chart=loaded.charts.find(item=>item.metadata.difficulty===difficulty);
    if(!chart||!audio.canPlayType(loaded.audioBlob.type))throw Error('The selected Lunar Forge chart or recording cannot be played.');
    if(lunarArtUrl)URL.revokeObjectURL(lunarArtUrl);
    lunarArtUrl=URL.createObjectURL(art);
    loadProjectChart({id:'rfpack:'+LUNAR_ID+':'+id,packId:LUNAR_ID,packOrigin:'community',
      packRecord:record,packSong:song,title:stage.title,artist:song.artist,
      audioName:song.audio.split('/').at(-1),...loaded},chart);
    startGame(chart,true,null,{lunarStage:stage,lunarPackKey:record.key,lunarArtwork:lunarArtUrl,
      title:stage.title,artist:song.artist,rate:1});
  }catch(error){if(accountId()===owner)showToast(error.message);}
  finally{lunarView.loading=false;}
}

async function changeLunarPassport(action,id){
  const owner=accountId();
  if(!owner||!lunarAvailable())return;
  try{
    const db=await openDb();
    const account=await updateRfAccount(db,owner,current=>{
      const passport=lunarPassport(current.seasonal);
      const updated=action==='seal'?lunarClaimSeal(passport,id,Date.now()):lunarEquip(passport,id);
      return {seasonal:{...current.seasonal,[LUNAR_EVENT_ID]:updated}};
    });
    if(accountId()===owner){state.account=account;render();}
  }catch(error){if(accountId()===owner)showToast(error.message);}
}

function lunarProfileMarkup(){
  if(!lunarAvailable())return '';
  const cosmetics=currentLunarPassport().equipped ?? {};
  const avatar=cosmetics.avatar&&LUNAR_PORTRAITS.goat;
  const title=cosmetics.title&&LUNAR_COSMETICS.find(([id])=>id===cosmetics.title)?.[1];
  if(!avatar&&!title&&!cosmetics.frame)return '';
  return `<section class="panel account-panel lf-profile ${cosmetics.frame?'lf-profile-framed':''}">
    ${avatar?`<img class="lf-portrait" src="${avatar}" alt="Mộc Dương profile avatar">`:''}
    <div><h2>Lunar Forge cosmetics</h2>${title?`<p>${escapeHtml(title)}</p>`:''}${lunarPackInvitation()}</div>
  </section>`;
}

function updateLunarBossHud(current){
  const boss=game.lunarBoss, host=document.getElementById('lf-boss-hud');
  if(!boss||!host)return;
  const window=lunarBossWindow(boss,current);
  const captions={opening:'Get ready',warning:'Warning',attack:'Attack',recovery:'Recovery',victory:'Defeated'};
  const lanes=window.mode==='warning'||window.mode==='attack'?' · Lanes '+window.lanes.map(lane=>lane+1).join(' and '):'';
  const text=captions[window.mode]+lanes;
  if(host.dataset.mode!==window.mode) host.dataset.mode=window.mode;
  const heading=host.querySelector('[data-lf-boss-title]');
  const title=window.name+' · '+window.title;
  if(heading.textContent!==title)heading.textContent=title;
  const caption=host.querySelector('[data-lf-boss-caption]');
  if(caption.textContent!==text)caption.textContent=text;
  const hp=host.querySelector('meter');
  if(hp.value!==boss.hp)hp.value=boss.hp;
}

function selectedPackTheme() {
  const pack = packCatalog.get(state.settings.contentAccentPack);
  return pack?.active && pack.id!==LUNAR_ID ? pack.manifest.theme : null;
}

function savePackReferences() {
  const refs = new Map((state.account?.contentPacks || []).map(record => [record.id+'@'+record.version, record]));
  for (const pack of packCatalog.values()) {
    if (pack.readiness !== 'ready') continue;
    refs.set(pack.id+'@'+pack.manifest.version, { id: pack.id, version: pack.manifest.version });
  }
  for (const play of state.localPlays) {
    if (isPackId(play.contentPackId) && play.contentPackVersion) {
      refs.set(play.contentPackId+'@'+play.contentPackVersion,{id:play.contentPackId,version:play.contentPackVersion});
    }
  }
  return [...refs.values()].slice(-256);
}


function route(screen){if(switchingAccount||saveUi.controller)return;if(screen!==state.screen&&['library','winter','lunar'].includes(state.screen))stopSongPreview();if(packUi.busy&&state.screen==='packs'&&screen!=='packs')return;if(screen==='saves')void refreshSaveCheckpoints();
  if(screen==='lunar'){
    if(!lunarAvailable())screen='packs';
    else void refreshContentPacks();
  }
  if(screen==='events')void refreshContentPacks();
  if(screen==='packs'){void refreshContentPacks();void packRegistry.estimate().then(quota=>{packUi.quota=quota;});}if(screen==='home'&&state.screen==='home'){state.mobileNavOpen=false;showSplash(true);return;}if(screen===state.screen&&screen!=='game'){state.mobileNavOpen=false;return;}if(screen==='library'&&state.screen==='home')primeLatency();if(state.screen==='game'&&screen!=='game'){stopGameplayPlayback();exitBrowserFullscreen();}if(screen==='game'){if(state.chart)startGame(state.chart);else startDemo();return;}if(screen==='editor'&&(!state.chart||state.project?.packOrigin)){state.screen='generator';showToast('Open a chart or generate one first.');}else state.screen=screen;state.mobileNavOpen=false;if(screen==='game'){pauseMenuBgm();stopSongPreview();}render();if(['events','lunar','winter'].includes(screen))window.scrollTo(0,0);if(screen!=='game')resumeMenuMusic();}
function startDemoNow(){
  const demoId='project-rhythm-forge-demo';
  let project=state.projects.find(item=>item.id===demoId);
  if(!project){
    const now=Date.now();
    const {packId,packOrigin,...demo}=officialDemoProject();
    project={...demo,createdAt:now,updatedAt:now};
    if(accountId()){void saveProject(project);project=state.project;}
    else upsertLibraryProject(project);
  }
  const chart=project.charts.find(item=>item.metadata.difficulty==='normal')||project.charts[0];
  loadProjectChart(project,chart);
  songResumeId=demoId;
  startGameNow(chart,true,null,AUDIO_DEMO);
}
function startGameNow(chart=state.chart,reset=true,autoplay=null,source=state.audioSrc,extras={}){
  if(!chart){showToast('Generate or select a chart first.');return;}
  if(extras.lunarStage && (!lunarAvailable()||extras.lunarPackKey!==lunarPack()?.key)){
    route('lunar');showToast('The approved Lunar recording set is unavailable.');return;
  }
  if(!source){showToast('The audio file is missing. Reselect it before playing.');return;}
  game?.pendingMediaPause?.abort();
  requestGameFullscreen();
  pauseMenuBgm();pauseWinterMusic();stopSongPreview();
  state.chart=migrateChartV23(chart);
  state.result=null;state.paused=false;state.autoplayBlocked=false;state.screen='game';
  if(reset||!game)resetGame(autoplay,source,extras);
  prepareGameAudio(game.audioSrc);
  audio.playbackRate=game.settings.rate;
  audio.volume=game.settings.volume;
  audio.muted=false;
  render();
  beginLead();
  if(extras.replayStart!=null&&game.autoplay)seekSpectator(extras.replayStart);
  resumeGameLoop();
}
// ---- Pre-play loader (osu!-style player loader, 10 s) ----------------------
const LOADER_MS=10000,beatOffCache={};let loaderTimer=0,loaderTick=0;
function beatOff(id){if(!id)return 0;if(!(id in beatOffCache)){try{beatOffCache[id]=Number(localStorage.getItem('rfv040-off:'+accountId()+':'+id))||0;}catch{beatOffCache[id]=0;}}return beatOffCache[id];}
function setBeatOff(id,v){if(!id)return;v=clamp(Math.round(v),-250,250);beatOffCache[id]=v;try{localStorage.setItem('rfv040-off:'+accountId()+':'+id,String(v));}catch{}}
function fmtMs(v){return `${v>0?'+':''}${v} ms`;}
function prevPlay(id){try{const p=JSON.parse(localStorage.getItem('rfv040-prev:'+accountId()+':'+id)||'null');return p&&p.e?.length>=5?p:null;}catch{return null;}}
function savePrevPlay(){try{const id=game?.chartId,e=game?.allErrors;if(!id||!e?.length)return;localStorage.setItem('rfv040-prev:'+game.ownerId+':'+id,JSON.stringify({o:playOffsetMs(),e:e.slice(-4000).map(x=>Math.round(x*10)/10)}));}catch{}}
function clearLoader(){state.loader?.preparing?.abort();clearTimeout(loaderTimer);clearInterval(loaderTick);loaderTimer=loaderTick=0;state.loader=null;}
function openLoader(chart,fn,meta={}){clearLoader();songResumeId=state.project?.id||songResumeId;requestGameFullscreen();pauseMenuBgm();pauseWinterMusic();stopSongPreview();primeLatency();audio.pause();state.paused=false;state.loader={chart,fn,meta,t0:performance.now()};state.screen='loader';render();loaderTimer=setTimeout(launchLoader,LOADER_MS);}
function launchLoader(){
  const loader=state.loader;
  if(!loader||state.screen!=='loader')return;
  if(loader.preparing){
    loader.startRequested=true;
    showToast('Preparing audio for playback…');
    return;
  }
  clearLoader();
  loader.fn();
}
function prepareGameAudio(src){
  finishAudioPrime?.();
  if(audio.src!==new URL(src,location.href).href)audio.src=src;
}
function startGame(chart=state.chart,reset=true,autoplay=null,extras={}){
  if(!chart){showToast('Generate or select a chart first.');return;}
  const localPack = state.project?.packId && packCatalog.get(state.project.packId);
  if (state.project?.packId && !localPack?.active && !extras.eventStage && !extras.trainer) {
    showToast('This content pack is disabled or unavailable. Re-enable it to play.');
    return;
  }
  let source=extras.audioSrc||state.audioSrc;
  if(!source){showToast('The audio file is missing. Reselect it before playing.');return;}
  openLoader(chart,()=>startGameNow(chart,reset,autoplay,source,extras),extras);
  const file=state.audioFile;
  if(chart.generator?.engine!=='rf-v3'||source!==state.audioSrc||!file||
     state.project?.packOrigin||!(chart.generator.audioClock||/\.mp3$/i.test(file.name)||file.type==='audio/mpeg')){
    prepareGameAudio(source);return;
  }
  const clock=chart.generator.audioClock, duration=chart.metadata.audioDurationMs;
  // Keep one verified source through a retry or replay of the same recording.
  if(correctedV3Source?.file===file&&correctedV3Source.clock===clock&&correctedV3Source.duration===duration&&
     audio.currentSrc===correctedV3Url&&audio.src===correctedV3Url&&!audio.error&&audio.readyState>=1){
    source=correctedV3Url;
    return;
  }
  prepareGameAudio(source);
  const willSeek=!!autoplay||extras.focusBounds?.start>0||chart.notes?.[0]?.timeMs>6000||
    (state.settings.practiceMode&&state.settings.practiceStartPct>0);
  const loader=state.loader;
  const controller=loader.preparing=new AbortController();
  const active=()=>state.loader===loader&&state.screen==='loader'&&!controller.signal.aborted;
  const originalSource=source;
  controller.signal.addEventListener('abort',()=>{
    if(source!==originalSource&&source===correctedV3Url)releaseV3Playback();
  },{once:true});
  void prepareV3Playback(audio,file,duration,controller.signal,wave=>{
    if(!active())return;
    const url=URL.createObjectURL(wave);
    releaseV3Playback();
    source=correctedV3Url=url;
    prepareGameAudio(source);
    return url;
  },clock,willSeek).catch(()=>{
    if(!active())return;
    if(source!==originalSource&&source===correctedV3Url){
      releaseV3Playback();
      source=originalSource;
      prepareGameAudio(source);
    }
    showToast('Playback timing may be inaccurate. Try importing a WAV copy.');
  }).finally(()=>{
    if(!active())return;
    if(source!==originalSource&&source===correctedV3Url)correctedV3Source={file,clock,duration};
    loader.preparing=null;
    if(loader.startRequested)launchLoader();
  });
}
function startDemo(){const n=createDemoCharts().find(x=>x.chart.metadata.difficulty==='normal');openLoader(n.chart,()=>startDemoNow(),{title:'NEON CIRCUIT',artist:'Rhythm Forge Original Demo'});}
function loaderAdjust(global){const l=state.loader;if(!l)return;const p=prevPlay(l.chart.chartId);if(!p)return;const mean=p.e.reduce((a,b)=>a+b,0)/p.e.length,ideal=p.o-mean;if(global){changeSetting('offset',Math.round(ideal-beatOff(l.chart.chartId)),false);}else setBeatOff(l.chart.chartId,ideal-state.settings.offset);showToast(`Adjusted using your previous play (${mean<0?'early':'late'} ${Math.abs(mean).toFixed(1)} ms).`);renderLoader(true);}
function renderLoader(keepTimer){clearRenderLoops();const l=state.loader;if(!l){state.screen='library';render();return;}
  const c=l.chart,s=state.settings,m=c.metadata,id=c.chartId,p=state.project,title=l.meta.title||p?.title||m.title||'Untitled',artist=l.meta.artist||p?.artist||m.artist||'',diff=m.difficulty,stars=diffStars(c).toFixed(2),prev=prevPlay(id);
  let hist='',meanTxt='No previous play recorded.';if(prev){const bins=new Array(61).fill(0);for(const d of prev.e)if(Math.abs(d)<=150)bins[Math.round((d+150)/5)]++;const mx=Math.max(1,...bins);hist=`<div class="ol-hist">${bins.map((n,i)=>{const d=Math.abs(i*5-150);return `<i style="height:${Math.max(2,n/mx*100)}%;background:${d<=30?'#66ccff':d<=60?'#88d84a':'#ffcc22'}"></i>`;}).join('')}</div><div class="ol-axis"><span>-150</span><span>-90</span><span>-30</span><span>0</span><span>+30</span><span>+90</span><span>+150</span></div>`;const mean=prev.e.reduce((a,b)=>a+b,0)/prev.e.length;meanTxt=`${mean<0?'early':'late'} ${Math.abs(mean).toFixed(2)} ms`;}
  const rg=(label,key,val,min,max,step,txt)=>`<div class="ol-row"><div><span>${label}</span><output id="setting-${key}-value">${txt}</output></div><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const tg=(label,key,on)=>`<div class="ol-toggle"><span>${label}</span><button role="switch" aria-checked="${on}" class="${on?'on':''}" data-action="loader-toggle" data-setting="${key}"><i></i></button></div>`;
  const art=l.meta.lunarArtwork||(l.meta.eventStage?winterAsset('stage-'+l.meta.eventStage.track+'.jpg'):songArtworkUrl||p?.artworkUrl||(state.backgroundType==='image'?state.backgroundUrl:''));
  const bg=art?` style="background-image:url('${art}')"`:'';
  syncLunarTheme();
  const festival=usesWinterTheme();
  const event=screenEventBrand();
  root.innerHTML=`<div class="osu-loader${festival?' osu-festival':''}" data-event-brand="${event}" style="--dim:${s.dim}"><div class="ol-bg"${bg}></div><div class="ol-shade"></div>${festival?winterAtmosphere:''}
    <div class="ol-center"><div class="ol-logo">${event===LUNAR_EVENT_ID?lunarWordmark():event===WINTER_EVENT.id?winterWreath()+brandMark(74,'rf-brand-hero')+winterWordmark():brandMark(74,'rf-brand-hero')}</div><h1>${escapeHtml(title)}</h1><div class="ol-banner"><span>${escapeHtml(title)}</span></div><h3 style="--dc:${DIFF_COLORS[diff]||'#ff66aa'}">${escapeHtml(diff)}</h3><div class="ol-star">★ ${stars}</div><dl><dt>Source</dt><dd>-</dd><dt>Mapper</dt><dd>Rhythm Forge</dd><dt>BPM · Note</dt><dd>${m.bpm||'—'} · ${c.notes.length}</dd></dl><div class="ol-progress"><i></i></div><button class="btn btn-primary ol-start" data-action="loader-start">Start now</button></div>
  <aside class="ol-panel"><h4>Visual settings</h4>${rg('Background dimming','dim',s.dim,0,.9,.05,Math.round(s.dim*100)+'%')}${tg('Visual effects','effects',!!s.effects)}${tg('Reduced motion','reducedMotion',!!s.reducedMotion)}
  <h4>Audio settings</h4>${rg('Music volume','volume',s.volume,0,1,.05,Math.round(s.volume*100)+'%')}${rg('Hit sound volume','sfx',s.sfx,0,1,.05,Math.round(s.sfx*100)+'%')}
  <div class="ol-row"><div><span>Beatmap audio offset</span><output id="beat-off-value">${fmtMs(beatOff(id))}</output></div><input type="range" data-field="beat-offset" min="-250" max="250" step="1" value="${beatOff(id)}"></div>
  <div class="ol-prev"><span>Previous play:</span>${hist||'<div class="ol-hist empty"></div>'}<div class="ol-mean"><span>Average hit error</span><b>${meanTxt}</b></div><button class="ol-adjust" data-action="loader-adjust" ${prev?'':'disabled'}>Adjust using previous play</button><p>You can also <a href="#" data-action="loader-adjust-global" onclick="return false">adjust the global offset</a> based on this play. Automatic compensation: ${Math.round(playbackLatencyMs(c))} ms.</p></div>
  <h4>Input settings</h4>${rg('Note scroll speed','speed',s.speed,.1,10,.05,s.speed.toFixed(2)+'×')}${tg('Upscroll (notes move upward)','upscroll',!!s.upscroll)}</aside>
  <footer class="ol-foot"><button class="ol-back" data-action="loader-back">${icon('arrow',20)}<span>Back</span></button></footer></div>`;
  if(!keepTimer){clearInterval(loaderTick);loaderTick=setInterval(()=>{const el=document.getElementById('loader-count');if(!state.loader||!el){clearInterval(loaderTick);return;}el.textContent=Math.max(0,Math.ceil((LOADER_MS-(performance.now()-state.loader.t0))/1000));},250);}
  else{const i=document.querySelector('.ol-progress i');if(i){const done=Math.min(1,(performance.now()-state.loader.t0)/LOADER_MS);i.style.animation='none';i.style.width=done*100+'%';requestAnimationFrame(()=>{i.style.transition=`width ${Math.max(0,LOADER_MS*(1-done))}ms linear`;i.style.width='100%';});}}
  renderToast();}
// ---- Lead-in: notes scroll in from the edge and a 3-2-1 count runs before the music starts ----
function clearLead(){lead.on=false;lead.attempt=null;clearTimeout(lead.timer);clearInterval(lead.tick);lead.timer=lead.tick=0;document.getElementById('osu-count')?.remove();}
function beginLead(){
  const bounds=playbackBounds(),first=game.chart?.notes?.find(note=>note.timeMs>=bounds.start)?.timeMs??bounds.start,h=document.getElementById('game-canvas')?.clientHeight||700,
    travel=h*game.settings.line/(.42*game.settings.speed*(h/900)),ms=clamp(travel-(first-bounds.start)+1500,2200,8000);
  clearLead();lead.on=true;lead.rem=ms;lead.end=performance.now()+ms;lead.timer=setTimeout(endLead,ms);
  audio.pause();
  const start=bounds.start/1000;
  // Assigning currentTime at the same position still asks browsers to seek.
  // Prepare the start position during the countdown, before audio.play().
  if(Math.abs(audio.currentTime-start)>.001)audio.currentTime=start;
  resetClock();
  lead.tick=setInterval(()=>{if(!lead.on||state.screen!=='game'){clearInterval(lead.tick);document.getElementById('osu-count')?.remove();return;}
    const rem=state.paused?lead.rem:lead.end-performance.now();let el=document.getElementById('osu-count');
    if(rem>3000||rem<=0||state.paused){el?.remove();return;}
    if(!el){el=document.createElement('div');el.id='osu-count';document.getElementById('rhythm-game')?.appendChild(el);}
    const n=String(Math.ceil(rem/1000));if(el.textContent!==n){el.textContent=n;el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');}},80);
}
function endLead(){
  if(!lead.on||state.screen!=='game'||state.paused)return;
  const session=game,attempt={};
  lead.attempt=attempt;
  const done=(started)=>{
    if(game!==session||state.screen!=='game'||state.paused||lead.attempt!==attempt)return;
    clearLead();
    resetClock();
    state.autoplayBlocked=!started;
    syncPlaybackControls();
    resumeGameLoop();
  };
  void audio.play().then(()=>done(true),()=>done(false));
}

function scoreAccuracyFor(counts){return getJudgementAccuracyRatio(counts,undefined)*100;}
function gameMaxObjects(chart,settings){if(!chart)return 0;const bounds=practiceBounds(chart,settings),notes=settings.practiceMode?chart.notes.filter(note=>note.timeMs>=bounds.start&&note.timeMs<bounds.end):chart.notes;return notes.length+notes.filter(note=>note.type==='hold'&&Number.isFinite(note.endTimeMs)&&note.endTimeMs<bounds.end).length;}
function scoreGameNow(){
  if(!game)return;
  game.scoreBreakdown=game.recordScore(game.counts,game.judgementSequence,game.maxCombo);
  game.score=game.scoreBreakdown.score;
}
function localTempoAt(timeMs){const segments=game.chart?.generator?.tempoMap?.segments;if(Array.isArray(segments)&&segments.length){for(let i=segments.length-1;i>=0;i--)if(timeMs>=segments[i].startTime)return Number(segments[i].bpm)||120;}return Number(game.chart?.metadata?.bpm)||120;}
function applyHealth(judgement){if(!game||game.eventBoss||game.lunarBoss)return;const delta={marvelous:.014,perfect:.011,great:.006,good:-.012,ok:-.035,bad:-.075,miss:-.115}[judgement]??0;game.health=clamp(game.health+delta,0,1);if(game.health===0&&game.settings.noFail)game.failSaved=true;}
function playHitSound(judgement,lane=0){
  const volume=Number(game.settings.sfx)||0;if(!volume||judgement==='miss')return;primeLatency();if(!latCtx)return;const now=latCtx.currentTime,osc=latCtx.createOscillator(),gain=latCtx.createGain(),skin=game.settings.hitSoundSkin||'digital',quality={marvelous:1,perfect:.96,great:.86,good:.72,ok:.58,bad:.42}[judgement]??.5;baseHitSound(osc,gain,skin,lane,quality,now,volume);osc.connect(gain).connect(latCtx.destination);osc.start(now);osc.stop(now+(skin==='soft'?.13:.075));
}
function baseHitSound(osc,gain,skin,lane,quality,now,volume){const base=skin==='classic'?520:skin==='soft'?350:760;osc.type=skin==='classic'?'triangle':skin==='soft'?'sine':'square';osc.frequency.setValueAtTime(base+lane*(skin==='soft'?28:55),now);if(skin==='digital')osc.frequency.exponentialRampToValueAtTime((base+lane*55)*1.35,now+.035);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*.12*quality),now+.004);gain.gain.exponentialRampToValueAtTime(.0001,now+(skin==='soft'?.12:.065));}
function recordGamePress(lane){if(!game)return;const now=performance.now();game.keyPresses.push({at:now,lane});game.keyPresses=game.keyPresses.filter(x=>now-x.at<4000);}
function chartSectionsForAnalysis(chart,sections){const duration=Number(chart?.metadata?.audioDurationMs)||0,bounds=[0,...sections.map(Number).filter(Number.isFinite).filter(t=>t>0&&t<duration),duration].sort((a,b)=>a-b);return bounds.slice(1).map((end,index)=>({id:`section-${index+1}`,name:`Section ${index+1}`,startTimeMs:bounds[index],endTimeMs:end})).filter(section=>section.endTimeMs>section.startTimeMs);}
function recordPerformanceEvent(note,noteType,judgement,delta=null,actualTimeMs=null,expectedTimeMs=null){
  if(!game||!note)return;
  if(game.eventBoss){
    const boss=game.eventBoss;
    const noteTime=expectedTimeMs??(noteType==='hold-tail'?note.endTimeMs:note.timeMs);
    const sameMissedHold=judgement==='miss'&&noteType==='hold-tail'&&boss.lastMissedHead===note.id;
    game.bossHp=strikeWinterBoss(boss,judgement,noteTime,{sameMissedHold,noteId:note.id,noteType});
    game.health=boss.playerHp;
    boss.lastMissedHead=judgement==='miss'&&noteType==='hold-head'?note.id:null;
    if(boss.damage<boss.target&&[50,100,250].includes(game.combo))boss.resonance=Math.min(1,boss.resonance+.12);
  }
  if(game.lunarBoss){
    const t=expectedTimeMs??(noteType==='hold-tail'?note.endTimeMs:note.timeMs);
    resolveLunarStrike(game.lunarBoss,judgement,t,note.lane);
    game.health=game.lunarBoss.playerHp;
  }
  if(game.extras.eventStage&&noteType!=='hold-tail'&&!['miss','bad'].includes(judgement)){
    const count=(game.trackedChords.get(note.timeMs)||0)+1;
    game.trackedChords.set(note.timeMs,count);
    if(count===2)game.chordHits++;
  }
  if(game.autoplay){game.judgementSequence.push(judgement);return;}
const expected=Number.isFinite(expectedTimeMs)?expectedTimeMs:Number(noteType==='hold-tail'?note.endTimeMs:note.timeMs);const actual=Number.isFinite(actualTimeMs)?actualTimeMs:null;const hitError=Number.isFinite(delta)?delta:actual===null?null:actual-expected;const bpm=Number(game.chart?.metadata?.bpm)||120;const neighbors=game.noteDensity.get(note.id)||1;const section=game.analysisSections.find(item=>expected>=item.startTimeMs&&expected<item.endTimeMs);game.events.push({id:`${note.id}:${noteType}:${game.events.length}`,noteId:note.id,eventTimestampMs:Number.isFinite(actual)?actual:songMs(),expectedTimeMs:expected,actualTimeMs:actual,hitErrorMs:Number.isFinite(hitError)?hitError:null,lane:note.lane,noteType,judgement,combo:game.combo,sectionId:section?.id??null,chartSection:section?.name??null,beatPosition:expected/(60000/bpm),patternId:note.patternId??note.patternName??null,difficulty:game.chart?.metadata?.difficulty??null,density:neighbors});game.judgementSequence.push(judgement);}
function markMiss(note,noteType=note.type==='hold'?'hold-head':'tap',expectedTimeMs=note.timeMs,includeTail=true){if(!game||!note)return;game.counts.miss=(game.counts.miss||0)+1;applyHealth('miss');game.combo=0;game.flash={lane:note.lane,judgement:'miss',at:performance.now()};recordPerformanceEvent(note,noteType,'miss',null,null,expectedTimeMs);if(includeTail&&noteType==='hold-head'&&note.type==='hold'&&scoredHoldTail(note)&&!game.tailJudged.has(note.id)){game.tailJudged.add(note.id);game.counts.miss++;applyHealth('miss');recordPerformanceEvent(note,'hold-tail','miss',null,null,note.endTimeMs);}}
function computeNoteDensity(notes){
  const counts=new Map();
  let first=0,last=0;
  for(const note of notes){
    while(notes[first]?.timeMs<note.timeMs-1000)first++;
    while(notes[last]?.timeMs<=note.timeMs+1000)last++;
    counts.set(note.id,last-first);
  }
  return counts;
}
// Keep the original chart for saving, analysis and recorded replays.
// A timing window near a practice boundary must not pull in another phrase.
function v3PracticeView(chart,settings,bounds,autoplay){
  if(autoplay||!settings.practiceMode||chart.generator?.engine!=='rf-v3')return chart;
  const start=firstNoteIndexAt(bounds.start,chart.notes);
  const end=firstNoteIndexAt(bounds.end,chart.notes);
  return {...chart,notes:chart.notes.slice(start,end)};
}
function resetGame(autoplay=null,source=state.audioSrc,extras={}){
  clearInterval(game?.resumeTick);
  clearTimeout(game?.resumeTimer);
  clearLead();resetClock();primeLatency();clk.skipVis=null;
  if(gameRaf)cancelAnimationFrame(gameRaf);
  if(game?.hudAnimRaf)cancelAnimationFrame(game.hudAnimRaf);
  const sourceChart=state.chart;
  const replaySettings=autoplay?.replay?.result;
  const mods=replaySettings?.modifiers||['mirror','hidden','sudden'].filter(modifier=>state.settings[modifier]);
  const layout=mods.includes('mirror')?{...sourceChart,notes:sourceChart.notes.map(note=>({...note,lane:3-note.lane}))}:sourceChart;
  const settings=Object.freeze({...state.settings,keys:[...state.settings.keys],laneColors:[...state.settings.laneColors],
    ...(extras.eventStage?{practiceMode:false,rate:1,noFail:!extras.eventStage.bossRound}:{}),
    ...(extras.lunarStage?{practiceMode:false,rate:1,noFail:false,
      ...(currentLunarPassport().equipped?.receptor==='golden-bell'?{laneColors:['#e8b94e','#f4e7ca','#e8b94e','#f4e7ca']}:{}),
    }:{}),
    ...(extras.focusBounds||extras.trainer?{practiceMode:true,noFail:true,focusBounds:extras.focusBounds}:{}),
    rate:replaySettings?.rate??(extras.lunarStage||(extras.eventStage&&!extras.bossTraining)?1:extras.rate??(Number(state.settings.rate)||1))});
  const bounds=practiceBounds(layout,settings);
  const chart=v3PracticeView(layout,settings,bounds,autoplay);
  const project=extras.eventStage?null:state.project;
  const eventBrand=playEventBrand(extras,project);
  const lunarStyle=lunarThemeEnabled()&&eventBrand!==WINTER_EVENT.id;
  const winterStyle=winterCampaignAvailable()&&(eventBrand===WINTER_EVENT.id||!eventBrand&&!lunarStyle&&settings.theme==='winter-forge');
  const wardrobe=winterStyle?state.account?.winterEquipped:null;
  const background=WINTER_COSMETICS.find(item=>item.slot==='background'&&item.id===wardrobe?.background);
  const hitEffect=extras.lunarStage&&currentLunarPassport().equipped?.effect==='vermilion-spark'?{color:'#f86d59'}:
    WINTER_COSMETICS.find(item=>item.slot==='hitEffect'&&item.id===wardrobe?.hitEffect);
  const cover=extras.lunarArtwork || (extras.eventStage&&winterStyle
    ? winterAsset(`stage-${extras.eventStage.track}.jpg`)
    : project && (songArtworkUrl || project.artworkUrl));
  const artSource=cover||(winterStyle?winterAsset(background?.style||'expedition.jpg'):lunarStyle?lunarThemeArt.get('home'):null);
  const eventArt=artSource?new Image():null;
  if(eventArt)eventArt.src=artSource;
  const lunarBoss=createLunarBoss(extras.lunarStage?.boss,chart.metadata.difficulty,chart.metadata.audioDurationMs,gameMaxObjects(chart,settings));
  const eventBoss=extras.eventStage?.bossRound?createWinterBoss(extras.bossReferenceChart||sourceChart,gameMaxObjects(chart,settings),extras.eventStage.bossRound,
    {hp:extras.bossStartHp??1,training:!!extras.bossTraining}):null;
  const context={id:newId(),ownerId:accountId(),projectId:project?.id,projectTitle:project?.title,
    sourceChart,chart,settings,mods,audioSrc:source,chartOffset:beatOff(chart.chartId),analysisSections:chartSectionsForAnalysis(chart,state.analysis?.sections||[]),noteDensity:computeNoteDensity(chart.notes),
    songGroup:rfSongGroup({...sourceChart,audioHash:project?.audioHash}),unifiedDifficulty:unifiedDifficulty(sourceChart),failSaved:false,
    extras,eventBoss,eventArt,eventBrand,winterStyle,lunarStyle,hitEffect,lunarBoss,practiceGoal:extras.goal||null,bossHp:eventBoss?1:null,trackedChords:new Map(),chordHits:0,
    bossEffects:Object.freeze({...winterView.effects})};
  const previous=settings.showGhost?state.localPlays.find(play=>play.chartId===chart.chartId&&play.difficulty===chart.metadata.difficulty&&JSON.stringify(play.modifiers||[])===JSON.stringify(mods)&&Array.isArray(play.events)&&play.events.length):null,ghostEvents=(previous?.events||[]).filter(event=>Number.isFinite(event.actualTimeMs)&&Number.isInteger(event.lane)&&event.judgement!=='miss').sort((a,b)=>a.actualTimeMs-b.actualTimeMs);
  const ghostStart=ghostEvents.findIndex(event=>event.actualTimeMs>=bounds.start-250);
  const rival=settings.showRival&&!autoplay&&!settings.practiceMode?state.localPlays.filter(play=>play.chartId===sourceChart.chartId&&
    Array.isArray(play.events)&&play.events.length&&play.completed&&!play.practice&&play.rate===settings.rate&&
    JSON.stringify(play.modifiers||[])===JSON.stringify(mods)).sort((a,b)=>b.score-a.score)[0]:null;
  context.rival=rival?{events:[...rival.events].sort((a,b)=>a.expectedTimeMs-b.expectedTimeMs),cursor:0,counts:{},lastUpdate:0,sequence:[],combo:0,maxCombo:0,last:null,recordScore:createScoreV2Recorder(gameMaxObjects(chart,settings))}:null;
  const replay=autoplay?.replay,expectedObjects=replay?.maxPossibleCombo??gameMaxObjects(chart,settings);
  const plan=replay?planReplay(chart.notes,replay.events,replay.bounds):
    autoplay?planAutoplay(chart.notes,bounds,autoplay.accuracy,autoplay.mode==='human'):null;
  game={...context,playback:createPlaybackSession(),autoplay,autoplayPlan:plan,autoplayCursor:0,silentSpectator:false,chartId:chart.chartId,judged:new Set(),tailJudged:new Set(),score:0,scoreBreakdown:null,combo:0,maxCombo:0,maxPossibleCombo:expectedObjects,recordScore:createScoreV2Recorder(expectedObjects),counts:Object.fromEntries(JUDGEMENT_TIERS.map(t=>[t.key,0])),judgementSequence:[],events:[],finished:false,failed:false,flash:null,pressed:new Map(),pointerLanes:new Set(),pointerLaneById:new Map(),activeHolds:new Map(),fallenHolds:new Set(),muted:false,canvas:null,lastMissUpdate:0,missCursor:firstNoteIndexAt(bounds.start-220,chart.notes),displayScore:0,displayAccuracy:100,displayCombo:0,displayBpm:null,displayCps:0,displayPeakCps:0,displayHealth:1,displayProgress:0,displayRp:0,hudAnimRaf:0,holdBonus:0,health:1,errors:[],allErrors:[],errorTotal:0,keyPresses:[],peakCps:0,judgeText:'',judgeAt:0,loopCount:1,ghostEvents,ghostCursor:ghostStart<0?ghostEvents.length:ghostStart,ghostFlashes:[]};
  if(eventBoss){game.health=eventBoss.playerHp;game.displayHealth=eventBoss.playerHp;}
}
function resetPracticeLoop(){
  if(!game||!game.settings.practiceMode)return;
  if(game.extras.trainer||game.extras.focusBounds){finishGame(false);return;}const bounds=practiceBounds(),preserve={canvas:game.canvas,geo:game.geo,drawLoop:game.drawLoop,loopCount:(game.loopCount||1)+1};
  for(const hold of [...game.activeHolds.values()])breakHold(hold.note.id);game.autoplayCursor=0;game.judged.clear();game.tailJudged.clear();game.activeHolds.clear();game.fallenHolds.clear();game.counts=Object.fromEntries(JUDGEMENT_TIERS.map(t=>[t.key,0]));game.judgementSequence=[];game.events=[];game.errors=[];game.allErrors=[];game.errorTotal=0;game.score=0;game.scoreBreakdown=null;game.combo=0;game.maxCombo=0;game.health=1;game.displayScore=0;game.displayAccuracy=100;game.displayCombo=0;game.displayBpm=null;game.displayCps=0;game.displayPeakCps=0;game.displayHealth=1;game.displayProgress=clamp(bounds.start/Math.max(1,Number(game.chart?.metadata?.audioDurationMs)||1),0,1);game.displayRp=0;game.flash=null;game.judgeText='';game.missCursor=firstNoteIndexAt(bounds.start-220);const ghostStart=game.ghostEvents.findIndex(event=>event.actualTimeMs>=bounds.start-250);game.ghostCursor=ghostStart<0?game.ghostEvents.length:ghostStart;game.ghostFlashes=[];Object.assign(game,preserve);try{audio.currentTime=bounds.start/1000;}catch{}resetClock();if(audio.paused)void audio.play().catch(()=>{});updateGameHud();
}
function syncPlaybackControls(){
  if(!game||state.screen!=='game')return;
  const phase=game.playback.phase;
  const screen=document.getElementById('rhythm-game');
  if(!screen)return;
  screen.dataset.playback=phase;
  const button=document.getElementById('game-pause-control'),overlay=document.getElementById('game-pause-overlay');
  const paused=phase==='paused';
  const action=paused?'resume-game':'pause-game',label=paused?'Resume':'Pause';
  if(button.dataset.action!==action){
    button.dataset.action=action;button.title=label;button.setAttribute('aria-label',label+' game');
    button.innerHTML=icon(paused?'play':'pause',14)+' <span>'+label+'</span>';
  }
  if(paused){
    document.getElementById('pause-accuracy').textContent=scoreAccuracyFor(game.counts).toFixed(2)+'%';
    document.getElementById('pause-score').textContent=game.score.toLocaleString('en-US');
  }
  overlay.hidden=!paused;
  document.getElementById('resume-audio-error').hidden=!game.resumeAudioError;
  document.getElementById('initial-audio-banner').hidden=!state.autoplayBlocked||phase!=='playing';
  const resumeButton=document.getElementById('resume-audio-gesture');
  resumeButton.hidden=!game.resumeWithGesture;
  const count=document.getElementById('resume-countdown'),step=game.resumeWithGesture?'':playbackCountdownLabel(game.playback,performance.now());
  if(count.textContent!==step)count.textContent=step;
  count.hidden=!step;
}

function pauseGame(){
  if(!game||state.screen!=='game'||game.finished||game.playback.phase==='paused')return;
  const now=performance.now(),frozen=songMs();
  if(game.playback.phase==='playing'){
    for(const hold of game.activeHolds.values()){
      if(!game.autoplay&&isLaneHeld(hold.lane)){
        hold.lastHeldAt=frozen;
        hold.awaitingRegrab=true;
      }
    }
    if(lead.on)lead.rem=Math.max(0,lead.end-now);
  }
  clearTimeout(lead.timer);
  lead.attempt=null;
  clearInterval(game.resumeTick);
  clearTimeout(game.resumeTimer);
  game.resumeWithGesture=null;
  suspendPlayback(game.playback,frozen);
  state.paused=true;
  game.pendingMediaPause?.abort();
  game.pendingMediaPause=pausePlaybackMedia(audio);
  syncPlaybackControls();
  resumeGameLoop();
}

function resumeGame(){
  if(!game||state.screen!=='game'||game.finished)return;
  const session=game,attempt=beginPlaybackCountdown(session.playback,performance.now());
  if(!attempt)return;
  const needUserGesture=session.resumeAudioError;
  session.resumeAudioError=false;
  const current=()=>game===session&&state.screen==='game'&&session.playback.attempt===attempt;
  const done=(started)=>{
    if(!current()||!completePlaybackResume(session.playback,attempt,performance.now(),started))return;
    clearInterval(session.resumeTick);
    session.resumeWithGesture=null;
    state.paused=!started;
    session.resumeAudioError=!started;
    state.autoplayBlocked=false;
    if(started)resetClock();
    syncPlaybackControls();
    resumeGameLoop();
  };
  session.resumeTick=setInterval(()=>{
    if(current())syncPlaybackControls();
    else clearInterval(session.resumeTick);
  },80);
  session.resumeTimer=setTimeout(()=>{
    if(!current())return;
    if(lead.on){
      lead.end=performance.now()+lead.rem;
      lead.timer=setTimeout(endLead,lead.rem);
      done(true);
      return;
    }
    const play=()=>{
      if(!current())return;
      if(audio.seeking){done(false);return;}
      // The media flag can clear before its seeked event is delivered.
      if(session.pendingMediaPause&&!session.pendingMediaPause.signal.aborted){
        session.pendingMediaPause.abort();
        audio.pause();
      }
      void audio.play().then(()=>done(true),()=>done(false));
    };
    if(needUserGesture){session.resumeWithGesture=play;syncPlaybackControls();}
    else play();
  },RESUME_COUNTDOWN_MS);
  syncPlaybackControls();
}

function stopGameplayPlayback(){
  clearLead();
  clearInterval(game?.resumeTick);
  clearTimeout(game?.resumeTimer);
  game?.pendingMediaPause?.abort();
  if(game)game.playback.attempt=null;
  audio.pause();
  state.paused=false;
}

function startBlockedAudio(){
  if(!game||state.screen!=='game'||state.paused||!state.autoplayBlocked)return;
  const session=game;
  void audio.play().then(()=>{
    if(game!==session||state.screen!=='game'||state.paused)return;
    resetClock();
    state.autoplayBlocked=false;
    syncPlaybackControls();
    resumeGameLoop();
  },()=>{});
}
function restartGame(){
  const mode=state.screen==='results'?state.result?.autoplay:game?.autoplay;
  if(game&&(state.screen==='game'||state.result?.playId===game.id)){
    const extras={...game.extras};
    if(extras.bossRun&&!mode){
      closeWinterTransition();
      playWinterStage(WINTER_BOSS_IDS[0],{bossRun:newId(),bossStartHp:1,difficulty:game.chart.metadata.difficulty});
      return;
    }
    if(state.screen==='results'&&state.result){
      extras.repetitions=state.result.practiceGoal?.repetitions||0;
      if(extras.adaptive)extras.rate=nextAdaptiveRate(game.settings.rate,state.result,extras.goal?.kind==='accuracy'?extras.goal.target:92);
    }
    startGameNow(game.sourceChart,true,mode,game.audioSrc,extras);
  }else startGameNow(state.chart,true,mode);
}
function watchReplay(position){
  if(resultReplay?.result!==state.result||!resultReplay)return;
  startGame(resultReplay.chart,true,{mode:'replay',replay:resultReplay},{...resultReplay.extras,replayStart:position});
}
function returnFromReplay(){
  clearInterval(game.resumeTick);
  clearTimeout(game.resumeTimer);
  game.pendingMediaPause?.abort();
  audio.pause();clearLead();exitBrowserFullscreen();
  game.finished=true;
  state.result=game.autoplay.replay.result;
  state.screen='results';state.paused=false;render();resumeMenuMusic();
}
function finishGame(failed=false){
  if(!game||game.finished||!game.chart)return;
  if(game.autoplay?.replay){returnFromReplay();return;}
  if(game.autoplay&&!failed){
    game.silentSpectator=true;
    advanceAutoplay(Infinity);
    game.silentSpectator=false;
  }
  // A practice boundary or media end may precede the next animation frame.
  if(!failed&&manualV3Holds()&&game.activeHolds.size)updateActiveHolds(Math.min(songMs(),practiceBounds().end));
  game.finished=true;game.failed=failed;if(!game.autoplay)savePrevPlay();if(game.hudAnimRaf){cancelAnimationFrame(game.hudAnimRaf);game.hudAnimRaf=0;}
  for(const hold of [...game.activeHolds.values()])breakHold(hold.note.id);
  const range=practiceBounds();
  if(!failed)for(const note of game.chart.notes){
    if(note.timeMs<range.start||note.timeMs>=range.end||game.judged.has(note.id))continue;
    game.judged.add(note.id);markMiss(note,undefined,undefined,!game.settings.practiceMode||note.endTimeMs<range.end);
  }
  if((game.eventBoss||game.lunarBoss)&&game.health<=0){failed=true;game.failed=true;}
  scoreGameNow();
  const accuracy=scoreAccuracyFor(game.counts),rate=Number(game.settings.rate)||1;
  const completed=!failed&&game.judgementSequence.length===game.maxPossibleCombo;
  const rank=rankedPlayEligibility({chartId:game.sourceChart.chartId,difficulty:game.unifiedDifficulty,completed,failed,practice:game.settings.practiceMode,trainer:!!game.extras.trainer,
    autoplay:!!game.autoplay,noFail:game.settings.noFail,failSaved:game.failSaved,rate,modifiers:game.mods});
  const meanAbsoluteErrorMs=game.allErrors.length?game.errorTotal/game.allErrors.length:null;
  const rp=calculatePlayRp({difficulty:game.unifiedDifficulty,accuracy,maxCombo:game.maxCombo,totalObjects:game.maxPossibleCombo,
    meanAbsoluteErrorMs,eligible:rank.eligible});
  const metadata={...game.chart.metadata,difficultyRating:(Number(game.chart.metadata.difficultyRating)||1)*Math.pow(rate,1.25)},performanceAnalysis=analyzePlay({events:game.events,maxCombo:game.maxCombo,maxPossibleCombo:game.maxPossibleCombo,chartMetadata:metadata,sections:game.analysisSections});
  state.result={score:game.score,scoreVersion:SCORE_V2_VERSION,scoreBreakdown:game.scoreBreakdown,accuracy,combo:game.combo,maxCombo:game.maxCombo,judgements:{...game.counts},grade:failed?'F':gradeForScoreV2(accuracy),failed,practice:!!game.settings.practiceMode,autoplay:game.autoplay,rate,rp,playId:game.id,ranked:rank.eligible,rankReason:rank.reason,
    modifiers:game.mods,unifiedDifficulty:game.unifiedDifficulty,eventStageId:game.extras.eventStage?.id,
    bossHp:game.bossHp,bossPlayerHp:game.eventBoss||game.lunarBoss?game.health:null,bossHitsTaken:game.eventBoss?.hitsTaken,
    eventBrand:game.eventBrand,lunarStageId:game.extras.lunarStage?.id,lunarBossHp:game.lunarBoss?.hp,
    bossRun:game.extras.bossRun,bossStartHp:game.eventBoss?(game.extras.bossStartHp??1):undefined,
    bossRematch:game.extras.bossRematch,bossTrail:game.eventBoss?.trail,
    chartTitle:(!game.extras.trainer&&game.projectTitle)||game.sourceChart.metadata.title,chartId:game.chart.chartId,difficulty:game.chart.metadata.difficulty,completedAt:Date.now(),holdsCompleted:game.holdsCompleted||0,holdBonus:0,performance:performanceAnalysis};
  resultReplay=null;
  if(!game.autoplay){
    const insight=practiceHighlights(game.events,game.chart.metadata.audioDurationMs);
    state.result.highlights=insight.highlights;
    if(game.practiceGoal)state.result.practiceGoal=measurePracticeGoal(game.practiceGoal,{accuracy,maxCombo:game.maxCombo,completed,meanAbsoluteErrorMs},game.extras.repetitions);
    const activeGoal=state.account?.goals;
    if(activeGoal?.enabled)state.result.personalGoal={accuracy:activeGoal.accuracy,combo:activeGoal.combo,
      reached:accuracy>=activeGoal.accuracy&&game.maxCombo>=activeGoal.combo};
    if(insight.weakest&&!game.extras.trainer){
      lastPractice={chart:game.sourceChart,audio:game.audioSrc===correctedV3Url?state.audioSrc:game.audioSrc,bounds:insight.weakest,event:game.extras.eventStage};
      state.result.weakest=insight.weakest;
    }
    if(game.extras.setlist&&setRun?.id===game.extras.setlist)setRun.results[setRun.index]={title:game.chart.metadata.title,score:game.score,accuracy};
    resultReplay={chart:game.sourceChart,extras:game.extras,result:state.result,events:game.events.slice(),
      bounds:practiceBounds(),end:audio.currentTime*1000,maxPossibleCombo:game.maxPossibleCombo};
  }
  if(!game.autoplay&&game.ownerId){
    if(!failed&&!game.settings.practiceMode&&!isPackChartId(game.sourceChart.chartId)){
      state.playerProfile=updatePlayerSkillProfile(state.playerProfile,performanceAnalysis);
      void savePlayerProfile(state.playerProfile,game.ownerId);
    }
    const record={id:game.id,chartId:game.chart.chartId,projectId:game.projectId,difficulty:game.chart.metadata.difficulty,
      songGroup:game.songGroup,score:game.score,accuracy,maxCombo:game.maxCombo,grade:state.result.grade,completedAt:state.result.completedAt,
      durationMs:game.settings.practiceMode?range.end-range.start:game.unifiedDifficulty.durationMs,totalObjects:game.maxPossibleCombo,completed,failed,
      rate,modifiers:game.mods,practice:game.settings.practiceMode,trainer:!!game.extras.trainer,autoplay:false,noFail:game.settings.noFail,
      failSaved:game.failSaved,scoreVersion:SCORE_V2_VERSION,rpVersion:RF_RP_VERSION,difficultyVersion:RF_DIFFICULTY_VERSION,
      generatorVersion:game.chart.generator?.engineVersion||game.chart.generator?.version||null,chartVersion:game.chart.schemaVersion,replayVersion:RF_REPLAY_VERSION,
      unifiedDifficulty:game.unifiedDifficulty,meanAbsoluteErrorMs,rp,ranked:rank.eligible,
      ...(isPackChartId(game.sourceChart.chartId) ? {
        chartValid:false,contentPackId:state.project?.packId,contentPackVersion:state.project?.packRecord?.manifest.version,
      }:{}),
      eventStageId:game.extras.eventStage?.id,bossHp:game.bossHp,bossPlayerHp:state.result.bossPlayerHp,
      bossRun:state.result.bossRun,bossStartHp:state.result.bossStartHp,bossRematch:state.result.bossRematch,surveyWeek:game.extras.surveyWeek,
      chordHits:game.chordHits,holdsCompleted:game.holdsCompleted||0,gameVersion:APP_VERSION,
      judgementSequence:[...game.judgementSequence],result:{...state.result},analysis:performanceAnalysis,events:resultReplay.events,
      replay:{bounds:resultReplay.bounds,end:resultReplay.end,maxPossibleCombo:resultReplay.maxPossibleCombo}};
    void savePlayRecord(record,game.ownerId,game);
  }
  audio.pause();exitBrowserFullscreen();state.screen='results';
  if(!game.settings.practiceMode&&!game.autoplay&&!failed)void saveResult(state.result,game.ownerId);
  const victory=completed&&!game.autoplay&&!game.settings.practiceMode&&game.extras.eventStage?.bossRound===3&&
    game.bossHp===0&&accuracy>=game.extras.eventStage.requirement.accuracy;
  if(victory&&game.settings.winterCinematic!==false&&winterView.effects.cinematic!==false)showWinterVictory();
  else render();
  resumeMenuMusic();
}
function findNearestNote(lane,now,windowMs=220,position=null){
  if(!game?.chart?.notes?.length)return null;const notes=game.chart.notes;let lo=0,hi=notes.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(notes[mid].timeMs<now-windowMs)lo=mid+1;else hi=mid;}
  let best=null,bestDelta=windowMs+1;
  for(let i=lo;i<notes.length&&notes[i].timeMs<=now+windowMs;i++){const n=notes[i];if((position==null?n.lane!==lane:wardenInputLane(position,n.timeMs)!==n.lane)||game.judged.has(n.id))continue;const delta=Math.abs(n.timeMs-now);if(delta<bestDelta){best=n;bestDelta=delta;}}
  return best;
}
function registerHit(lane,delta,note,hitTime=songMs(),recordedJudgement){
  if(!game||game.judged.has(note.id))return;
  const judgement=recordedJudgement??judgeDelta(delta);game.judged.add(note.id);game.counts[judgement]=(game.counts[judgement]||0)+1;
  applyHealth(judgement);
  if(judgement==='miss'||judgement==='bad'){game.combo=0;}else{game.combo++;game.maxCombo=Math.max(game.maxCombo,game.combo);}
  recordPerformanceEvent(note,note.type==='hold'?'hold-head':'tap',judgement,delta,hitTime,note.timeMs);
  if(note.type==='hold'&&judgement==='miss'){game.fallenHolds.add(note.id);if(!game.autoplay?.replay&&scoredHoldTail(note)&&!game.tailJudged.has(note.id)){game.tailJudged.add(note.id);game.counts.miss++;applyHealth('miss');recordPerformanceEvent(note,'hold-tail','miss',null,null,note.endTimeMs);}}
  if(note.type==='hold'&&judgement!=='miss'){game.activeHolds.set(note.id,{note,lane,startedAt:hitTime,lastHeldAt:hitTime,releasedAt:null,headErrorMs:delta});}
  if(game.silentSpectator)return;
  scoreGameNow();game.flash={lane,judgement,at:performance.now()};playHitSound(judgement,lane);onJudge(judgement,delta);updateGameHud(judgement);
}
function isLaneHeld(lane){
  return !!game&&(game.pointerLanes.has(lane)||[...game.pressed.values()].includes(lane));
}
function wardenControl(time){
  if(game?.autoplay)return null;
  return winterControlAt(game?.eventBoss,time);
}
function wardenInputLane(position,time){
  const control=wardenControl(time);
  return control&&time>=control.start?control.lanes.indexOf(position):position;
}
function wardenVisualLane(lane,time){
  const control=wardenControl(time);
  return control&&time>=control.start?control.lanes[lane]:lane;
}
function prepareLanePress(position,event){
  const now=inputSongMs(event);
  const regrab=[...game.activeHolds.values()].find(hold=>hold.position===position&&hold.awaitingRegrab&&
    now-hold.lastHeldAt<=HOLD_RELEASE_GRACE_MS);
  if(regrab)return {lane:regrab.lane,note:null,now,position};
  const note=findNearestNote(null,now,220,position);
  return { lane:note?.lane??wardenInputLane(position,now), note, now, position };
}
function completeHold(noteId,recordedJudgement,heldUntil){
  if(!game)return;const hold=game.activeHolds.get(noteId);if(!hold)return;game.activeHolds.delete(noteId);
  if(!scoredHoldTail(hold.note))return;
  game.tailJudged.add(noteId);
  const observed=Number.isFinite(hold.releasedAt)?hold.releasedAt:heldUntil??songMs();
  // Crossing a tail while held completes it on the song clock, even when
  // the next frame or keyup arrives late. Never credit time before a regrab.
  const actualTail=manualV3Holds()
    ? Math.min(observed,Math.max(hold.note.endTimeMs,hold.heldSince??hold.startedAt))
    : observed;
  const tailDelta=actualTail-hold.note.endTimeMs,judgement=recordedJudgement??judgeDelta(tailDelta);
  game.counts[judgement]=(game.counts[judgement]||0)+1;applyHealth(judgement);if(judgement==='miss'||judgement==='bad')game.combo=0;else{game.combo++;game.maxCombo=Math.max(game.maxCombo,game.combo);}
  recordPerformanceEvent(hold.note,'hold-tail',judgement,tailDelta,actualTail,hold.note.endTimeMs);game.holdsCompleted=(game.holdsCompleted||0)+1;if(game.silentSpectator)return;scoreGameNow();game.flash={lane:hold.lane,judgement,at:performance.now()};playHitSound(judgement,hold.lane);onJudge(judgement,tailDelta);updateGameHud(judgement);
}
function breakHold(noteId){
  if(!game)return;const hold=game.activeHolds.get(noteId);if(!hold)return;game.activeHolds.delete(noteId);game.fallenHolds.add(noteId);if(game.tailJudged.has(noteId)||!scoredHoldTail(hold.note))return;game.tailJudged.add(noteId);game.counts.miss++;applyHealth('miss');game.combo=0;recordPerformanceEvent(hold.note,'hold-tail','miss',null,null,hold.note.endTimeMs);if(game.silentSpectator)return;scoreGameNow();game.flash={lane:hold.lane,judgement:'miss',at:performance.now()};updateGameHud('miss');
}
const HOLD_RELEASE_GRACE_MS=145;
const HOLD_TAIL_LENIENCY_MS=170;
function releaseHoldsForLane(lane,event){
  if(state.screen!=='game'||!game||game.autoplay||state.paused||lead.on||audio.paused||isLaneHeld(lane))return;
  const now=inputSongMs(event);
  for(const hold of [...game.activeHolds.values()])if(hold.lane===lane){
    if(hold.awaitingRegrab)continue;
    if(now>=hold.note.endTimeMs-HOLD_TAIL_LENIENCY_MS){hold.releasedAt=now;completeHold(hold.note.id);}
    else hold.releasedAt=now;
  }
}
// Match gameMaxObjects: a tail at the exclusive end belongs to neither
// the score nor the replay, even when its head was played or missed.
function scoredHoldTail(note){
  return !manualV3Holds()||!game.settings.practiceMode||note.endTimeMs<practiceBounds().end;
}
function manualV3Holds(){
  return !game.autoplay&&game.chart.generator?.engine==='rf-v3';
}
function updateActiveHolds(current){
  const v3=manualV3Holds();
  for(const hold of game.activeHolds.values()){
    const heldNow=isLaneHeld(hold.lane);
    const released=v3&&Number.isFinite(hold.releasedAt);
    const releaseGap=current-(released?hold.releasedAt:hold.lastHeldAt??hold.startedAt??current);
    if(hold.awaitingRegrab){
      if(heldNow){
        hold.awaitingRegrab=false;
        if(v3)hold.heldSince=current;
      }
      else {
        if(releaseGap>HOLD_RELEASE_GRACE_MS)breakHold(hold.note.id);
        continue;
      }
    }
    if(heldNow&&released){
      if(releaseGap>HOLD_RELEASE_GRACE_MS){breakHold(hold.note.id);continue;}
      hold.heldSince=current;
    }
    if(heldNow){hold.lastHeldAt=current;hold.releasedAt=null;}
    if(current>=hold.note.endTimeMs-(v3?0:20)){
      if(heldNow||releaseGap<=HOLD_TAIL_LENIENCY_MS)completeHold(hold.note.id,undefined,v3?current:undefined);
      else breakHold(hold.note.id);
    }else if(!heldNow&&releaseGap>HOLD_RELEASE_GRACE_MS){breakHold(hold.note.id);}
  }
}
function advanceAutoplay(time){
  while(game.autoplayPlan[game.autoplayCursor]?.time<=time){
    if(game.eventBoss)advanceWinterBoss(game.eventBoss,game.autoplayPlan[game.autoplayCursor].time);
    const {note,delta,tail,miss,includesTail,judgement}=game.autoplayPlan[game.autoplayCursor++];
    if(tail){
      const hold=game.activeHolds.get(note.id);
      if(miss){
        if(hold)breakHold(note.id);
        else{
          game.tailJudged.add(note.id);
          markMiss(note,'hold-tail',note.endTimeMs,false);
          if(!game.silentSpectator){scoreGameNow();onJudge('miss');updateGameHud('miss');}
        }
      }else if(hold){
        hold.releasedAt=note.endTimeMs+delta;
        completeHold(note.id,judgement);
      }
    }else if(miss){
      game.judged.add(note.id);
      if(note.type==='hold')game.fallenHolds.add(note.id);
      markMiss(note,undefined,undefined,includesTail);
      if(!game.silentSpectator){scoreGameNow();onJudge('miss');updateGameHud('miss');}
    }else{
      if(!game.silentSpectator)recordGamePress(note.lane);
      registerHit(note.lane,delta,note,note.timeMs+delta,judgement);
    }
  }
}
function spectatorEnd(){
  const {start,end}=playbackBounds();
  return Math.max(start,Math.min(end,game.autoplay.replay?.end??end));
}
function updateSpectatorPosition(time, preview=false){
  const slider=document.getElementById('spectator-position'),output=document.getElementById('spectator-time');
  if(!slider||!output||(!preview&&slider.matches(':active')))return;
  if(!preview)slider.value=time;
  const label=`${formatDuration(time)} / ${formatDuration(spectatorEnd())}`;
  if(output.textContent!==label)output.textContent=label;
}
function seekSpectator(time){
  if(state.screen!=='game'||!game?.autoplay||!Number.isFinite(time))return;
  const position=clamp(time,playbackBounds().start,spectatorEnd());
  const startPlayback=lead.on&&!state.paused;
  clearLead();
  audio.currentTime=position/1000;
  resetClock();
  const g=game;
  g.autoplayCursor=0;
  for(const collection of [g.judged,g.tailJudged,g.fallenHolds,g.activeHolds])collection.clear();
  g.counts=Object.fromEntries(JUDGEMENT_TIERS.map(tier=>[tier.key,0]));
  g.judgementSequence=[];g.errors=[];g.allErrors=[];g.errorTotal=0;g.keyPresses=[];g.ghostFlashes=[];
  g.combo=0;g.maxCombo=0;g.lastCombo=0;g.holdsCompleted=0;g.health=1;
  if(g.lunarBoss)g.lunarBoss=createLunarBoss(g.extras.lunarStage.boss,g.chart.metadata.difficulty,
    g.chart.metadata.audioDurationMs,g.maxPossibleCombo);
  if(g.eventBoss){g.eventBoss=createWinterBoss(g.extras.bossReferenceChart||g.sourceChart,g.maxPossibleCombo,g.extras.eventStage.bossRound,
    {hp:g.extras.bossStartHp??1,training:!!g.extras.bossTraining});g.bossHp=1;g.health=g.eventBoss.playerHp;}
  g.flash=null;g.judgeText='';g.judgeAt=0;g.avgErr=0;g.popAt=0;
  g.ghostCursor=g.ghostEvents.findIndex(event=>event.actualTimeMs>=position);
  if(g.ghostCursor<0)g.ghostCursor=g.ghostEvents.length;

  const chartTime=position-playbackLatencyMs(game?.chart)+playOffsetMs();
  if(state.paused)g.playback.frozenTime=chartTime;
  g.silentSpectator=true;
  advanceAutoplay(chartTime);
  if(g.eventBoss){advanceWinterBoss(g.eventBoss,chartTime);g.health=g.eventBoss.playerHp;g.bossHp=Math.max(0,1-g.eventBoss.damage/g.eventBoss.target);}
  g.silentSpectator=false;
  scoreGameNow();
  g.displayScore=g.score;g.displayAccuracy=scoreAccuracyFor(g.counts);
  g.displayCombo=g.combo;g.displayHealth=g.health;g.displayProgress=position/Math.max(1,playbackBounds().end);
  updateGameHud();
  updateSpectatorPosition(position);
  if(startPlayback){state.autoplayBlocked=true;startBlockedAudio();}
  resumeGameLoop();
}
function onJudge(j,delta){if(!game)return;game.judgeText=j;game.judgeAt=performance.now();if(j!=='miss'&&Number.isFinite(delta)){(game.allErrors||(game.allErrors=[])).push(delta);game.errorTotal+=Math.abs(delta);game.errors.push({d:delta,t:performance.now()});if(game.errors.length>60)game.errors.shift();}}
function laneFromX(x,w){const g=game?.geo;return g?clamp(Math.round((x-g.x0)/g.sp),0,3):clamp(Math.floor(x/Math.max(1,w)*4),0,3);}
const JCOL={marvelous:'#8ff3ff',perfect:'#ffe14d',great:'#5dff8a',good:'#4da6ff',ok:'#c58bff',bad:'#ff9a3c',miss:'#ff4d4d'};
function liveRp(){
  if(!game)return null;
  const errors=game.allErrors,meanAbsoluteErrorMs=errors.length?game.errorTotal/errors.length:null;
  const ranked=rankedPlayEligibility({chartId:game.sourceChart.chartId,difficulty:game.unifiedDifficulty,practice:game.settings.practiceMode,
    autoplay:!!game.autoplay,noFail:game.settings.noFail,failSaved:game.failSaved,rate:game.settings.rate,modifiers:game.mods});
  const rp=projectLiveRp({difficulty:game.unifiedDifficulty,accuracy:scoreAccuracyFor(game.counts),maxCombo:game.maxCombo,
    totalObjects:game.maxPossibleCombo,meanAbsoluteErrorMs,eligible:ranked.eligible},game.judgementSequence.length,game.combo);
  return rp&&{value:rp.value,label:'Projected RP'};
}
function drawHud(ctx,w,h,current){
  const S=game.settings,g=game,k=Math.max(.62,Math.min(1.35,h/1512*S.hudScale)),F="'Orbitron','Exo 2',system-ui,sans-serif",CY=safeHexColor(S.skinAccent,DEFAULT_SETTINGS.skinAccent),now=performance.now();
  const judged=g.judgementSequence.length,acc=judged?scoreAccuracyFor(g.counts):100,bpm=localTempoAt(current)*audio.playbackRate;
  const portrait=w<h*.8;ctx.save();if(portrait)ctx.translate(0,Math.min(54,24*k));
  const dt=Math.min(.1,(now-(g.hudT||now))/1000);g.hudT=now;
  const ease=(cur,target,rate)=>{cur=cur??target;const d=target-cur;return Math.abs(d)<.005?target:cur+d*(1-Math.exp(-dt*rate));};
  g.keyPresses=g.keyPresses.filter(x=>now-x.at<4000);
  const cps=g.keyPresses.filter(x=>now-x.at<1000).length,rawProgress=Number.isFinite(audio.duration)&&audio.duration>0?clamp(current/(audio.duration*1000),0,1):0,rp=liveRp();
  g.peakCps=Math.max(g.peakCps||0,cps);
  g.displayScore=ease(g.displayScore,g.score,12);
  g.displayAccuracy=ease(g.displayAccuracy,acc,10);
  g.displayCombo=ease(g.displayCombo,g.combo,18);
  g.displayBpm=ease(g.displayBpm,bpm,8);
  g.displayCps=ease(g.displayCps,cps,12);
  g.displayPeakCps=ease(g.displayPeakCps,g.peakCps,8);
  g.displayHealth=ease(g.displayHealth,g.health,10);
  g.displayProgress=ease(g.displayProgress,rawProgress,6);
  if(rp?.value!=null)g.displayRp=ease(g.displayRp,Number(rp.value),8);
  if(g.combo>(g.lastCombo||0))g.popAt=now;g.lastCombo=g.combo;
  const T=(t,x,y,size,col='#fff',al='left',wt=700,it='')=>{ctx.font=`${it} ${wt} ${size*k}px ${F}`;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y);return ctx.measureText(t).width;};
  const fixedText=(value,right,y,size,step,col='#fff',wt=650)=>{const chars=String(value);ctx.font=`${wt} ${size*k}px ${F}`;ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='alphabetic';for(let i=0;i<chars.length;i++)ctx.fillText(chars[i],right-(chars.length-i-.5)*step*k,y);};
  const scoreCells=(value,x,y)=>{const bs=34*k,gap=7*k,str=String(Math.max(0,Math.min(9999999,Math.round(value)))).padStart(7,'0'),first=str.search(/[1-9]/);for(let i=0;i<7;i++){const visible=value===0?i===6:i>=first;ctx.lineWidth=2*k;ctx.strokeStyle=visible?'rgba(255,255,255,.9)':'rgba(255,255,255,.22)';ctx.strokeRect(x+i*(bs+gap),y,bs,bs);if(visible)T(str[i],x+i*(bs+gap)+bs/2,y+bs*.76,23,'#fff','center',700);}return 7*bs+6*gap;};
  if(S.showScore){const scoreX=Math.max(18*k,w-575*k),scoreY=36*k,accLabelY=portrait?91*k:94*k,accY=portrait?133*k:136*k;T('SCORE',scoreX,27*k,17,CY);scoreCells(g.displayScore,scoreX,scoreY);T('ACCURACY',w-20*k,accLabelY,11,CY,'right',700);fixedText(`${g.displayAccuracy.toFixed(2).padStart(6,' ')}%`,w-18*k,accY,44,30,'#fff',650);}
  if(S.showRP){const rpLabelY=portrait?158*k:161*k,rpY=portrait?184*k:187*k;T('PROJECTED RP',w-24*k,rpLabelY,11,CY,'right',700);T(rp?.value==null?'—':g.displayRp.toFixed(2),w-24*k,rpY,20,'#fff','right',650);}
  if(S.practiceMode){T(`PRACTICE · ${(Number(S.rate)||1).toFixed(2)}× · LOOP ${g.loopCount||1}`,24*k,27*k,12,'#b9ff72','left',700);}
  const combo=Math.max(0,Math.round(g.displayCombo));
  if(S.showCombo){if(!portrait){T('COMBO',60*k,h-104*k,18,CY);T(combo+'X',60*k,h-58*k,38,'#fff','left',650);}const pop=1+.28*Math.max(0,1-(now-(g.popAt||0))/200);ctx.save();ctx.translate(w/2,h*.612);ctx.scale(pop,pop);T(combo+'X',0,0,44,'#fff','center',600);ctx.restore();}
  if(S.showJudgement&&g.judgeText&&now-g.judgeAt<650){const t=(now-g.judgeAt)/650;ctx.globalAlpha=1-t*t;T(judgeLabel(g.judgeText),w/2,h*.47+t*14*k,g.judgeText==='miss'?64:72,JCOL[g.judgeText]||'#fff','center',600,'italic');ctx.globalAlpha=1;}
  if(S.showBPM&&!portrait){const displayBpm=g.displayBpm??bpm,bpmText=Math.abs(displayBpm-Math.round(displayBpm))<.05?String(Math.round(displayBpm)):displayBpm.toFixed(1);const wd=T('BPM',w-8*k,h-150*k,26,'#fff','right',600);T(bpmText,w-8*k-wd-14*k,h-150*k,72,'#fff','right',500);T('LIVE',w-8*k,h-180*k,11,CY,'right',700);}
  if(S.showCPS&&!portrait){const cpsText=g.displayCps<10?g.displayCps.toFixed(1):String(Math.round(g.displayCps)),wd=T('CLICKS / SEC',w-12*k,h-40*k,19,'#fff','right',500);T(cpsText,w-12*k-wd-16*k,h-40*k,58,'#fff','right',500);T(`PEAK ${g.displayPeakCps.toFixed(1)}`,w-12*k,h-14*k,11,CY,'right',650);}
  if(S.showHitError){
    const bw=S.hitErrorWidth*k,cx=w/2,cy=34*k,half=bw/2,sc=half/220,tiers=JUDGEMENT_TIERS.filter(t=>Number.isFinite(t.windowMs));
    ctx.save();for(let i=tiers.length-1;i>=0;i--){const t=tiers[i],ww=t.windowMs*sc;ctx.globalAlpha=.32;ctx.fillStyle=JCOL[t.key];ctx.fillRect(cx-ww,cy-3*k,ww*2,6*k);}
    ctx.globalAlpha=1;const rec=g.errors.filter(e=>now-e.t<6000);
    for(const e of rec){const a=1-(now-e.t)/6000,d=clamp(e.d,-220,220),tier=tiers.find(t=>Math.abs(e.d)<=t.windowMs)||tiers[tiers.length-1];ctx.globalAlpha=Math.max(.12,a);ctx.fillStyle=JCOL[tier.key];ctx.fillRect(cx+d*sc-1.5*k,cy-12*k,3*k,24*k);}
    ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillRect(cx-1.5*k,cy-16*k,3*k,32*k);
    const last=g.errors.slice(-20);if(last.length){const m=clamp(last.reduce((a,e)=>a+e.d,0)/last.length,-220,220);g.avgErr=ease(g.avgErr,m,10);const ax=cx+g.avgErr*sc;ctx.beginPath();ctx.moveTo(ax,cy+11*k);ctx.lineTo(ax-7*k,cy+24*k);ctx.lineTo(ax+7*k,cy+24*k);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();}
    ctx.restore();T('EARLY',cx-half-8*k,cy+5*k,13,'rgba(255,255,255,.55)','right',500);T('LATE',cx+half+8*k,cy+5*k,13,'rgba(255,255,255,.55)','left',500);
  }
  if(S.showHealth){
    const barWidth=Math.min(w-48,portrait?340*k:clamp(w*.31,380,620));
    const barHeight=portrait?10*k:clamp(15*S.hudScale,13,22);
    const x=24,y=portrait?155*k:100*k;
    const healthRatio=clamp(g.displayHealth,0,1);
    const lowHealth=g.health<.25;
    ctx.save();
    ctx.fillStyle='rgba(255,255,255,.13)';
    roundRect(ctx,x,y,barWidth,barHeight,barHeight/2);ctx.fill();
    if(healthRatio>0){
      ctx.shadowColor=lowHealth?'#ff334f':CY;ctx.shadowBlur=14;
      const gradient=ctx.createLinearGradient(x,0,x+barWidth,0);
      gradient.addColorStop(0,lowHealth?'#ff334f':CY);
      gradient.addColorStop(1,lowHealth?'#ff8878':'#b9ff72');
      ctx.fillStyle=gradient;
      roundRect(ctx,x,y,barWidth*healthRatio,barHeight,barHeight/2);ctx.fill();
    }
    ctx.restore();
    T(`HP ${Math.round(healthRatio*100)}%`,x,y-7*k,11,'rgba(255,255,255,.78)','left',700);
  }
  ctx.restore();
  if(g.health<.25){
    const severity=clamp((.25-g.health)/.25,0,1);
    const pulse=S.reducedMotion?1:.75+.25*Math.sin(now/240);
    const opacity=(.18+severity*.22)*pulse;
    const edgeWidth=Math.min(w,h)*.14;
    ctx.save();
    const edges=[[0,0,edgeWidth,0,0,0,edgeWidth,h],[w,0,w-edgeWidth,0,w-edgeWidth,0,edgeWidth,h],[0,0,0,edgeWidth,0,0,w,edgeWidth],[0,h,0,h-edgeWidth,0,h-edgeWidth,w,edgeWidth]];
    for(const [x1,y1,x2,y2,x,y,width,height] of edges){
      const gradient=ctx.createLinearGradient(x1,y1,x2,y2);
      gradient.addColorStop(0,`rgba(255,25,55,${opacity})`);
      gradient.addColorStop(1,'rgba(255,25,55,0)');
      ctx.fillStyle=gradient;ctx.fillRect(x,y,width,height);
    }
    ctx.restore();
  }
  if(S.showProgress&&Number.isFinite(audio.duration)&&audio.duration>0){ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(0,h-5,w,5);ctx.fillStyle=CY;ctx.fillRect(0,h-5,w*g.displayProgress,5);}
}
function updateGameHud(judgement){
  if(!game)return;const stage=document.getElementById('game-wrap');
  if(judgement&&stage){stage.dataset.judgement=judgement;stage.classList.remove('judgement-pop');void stage.offsetWidth;stage.classList.add('judgement-pop');}
  if(judgement&&[50,100,250,500,750,1000].includes(game.combo)&&game.settings.effects&&!game.settings.reducedMotion){
    const badge=document.getElementById('combo-milestone');
    if(badge){
      badge.textContent=game.combo+' COMBO';
      badge.classList.remove('milestone-show');void badge.offsetWidth;badge.classList.add('milestone-show');
    }
  }
  if(judgement){const last=document.getElementById('last-judgement');if(last){last.textContent=judgeLabel(judgement);last.className=`judgement-${judgement}`;}}
  const counts=document.getElementById('judge-counts');if(counts)counts.innerHTML=judgementCountsMarkup(game.counts);
  const scoreEl=document.getElementById('hud-score'),accuracyEl=document.getElementById('hud-accuracy'),comboEl=document.getElementById('hud-combo');
  // This DOM snapshot updates on judgements only. Interpolation belongs to the per-frame canvas.
  if(comboEl)comboEl.textContent=Math.round(game.combo).toLocaleString('en-US');
  if(scoreEl)scoreEl.textContent=Math.round(game.score).toLocaleString('en-US');
  if(accuracyEl)accuracyEl.textContent=`${scoreAccuracyFor(game.counts).toFixed(2)}%`;
}
function mountGame(){
  const canvas=document.getElementById('game-canvas');
  if(!canvas||!game?.chart)return;
  if(gameRaf)cancelAnimationFrame(gameRaf);
  game.canvas=canvas;
  const wrap=document.getElementById('game-wrap');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let dpr=1,draw;
  const resize=()=>{
    if(game?.canvas!==canvas)return;
    const rect=canvas.getBoundingClientRect();
    const sp=Math.min(game.settings.laneSpacing/100*canvas.clientHeight,canvas.clientWidth/4.2);
    const x0=canvas.clientWidth/2-1.5*sp;
    // Keep the canvas and touch hitboxes in sync even when playback is paused.
    game.geo={x0,sp};
    wrap.style.setProperty('--px0',x0+'px');
    wrap.style.setProperty('--psp',sp+'px');
    dpr=Math.min(window.devicePixelRatio||1,2);
    const width=Math.max(1,Math.floor(rect.width*dpr));
    const height=Math.max(1,Math.floor(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
      if(draw)resumeGameLoop();
    }
  };
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  gameObserver=observer;
  const chart=game.chart;
  canvas.style.touchAction='none';
  const laneDown=(position,event)=>{
    const {pointerId}=event;
    if(state.screen!=='game'||!game||game.autoplay||game.pointerLaneById.has(pointerId))return;
    const input=prepareLanePress(position,event),lane=input.lane;
    const alreadyHeld=isLaneHeld(lane);
    game.pointerLaneById.set(pointerId,lane);
    game.pointerLanes.add(lane);
    if(!alreadyHeld)pressGameLane(input);
  };
  const laneUp=(event)=>{
    if(!game)return;
    const lane=game.pointerLaneById.get(event.pointerId);
    if(lane===undefined)return;
    if(event.type!=='pointerup'&&state.screen==='game')pauseGame();
    game.pointerLaneById.delete(event.pointerId);
    if(!Array.from(game.pointerLaneById.values()).includes(lane)){
      game.pointerLanes.delete(lane);
      releaseHoldsForLane(lane,event);
    }
  };
  canvas.onpointerdown=(event)=>{if(state.screen!=='game'||!game)return;if(event.pointerType==='mouse'&&event.button!==0)return;event.preventDefault();const rect=canvas.getBoundingClientRect();laneDown(laneFromX(event.clientX-rect.left,rect.width),event);try{canvas.setPointerCapture(event.pointerId);}catch{}};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=laneUp;
  // Dedicated touch hitboxes: full-height columns aligned to the lanes (outer lanes extend to the screen edges).
  const pads=document.getElementById('touch-pads');
  if(pads){const padOf=el=>el?.closest?.('.touch-pad');
    pads.onpointerdown=(event)=>{const pad=padOf(event.target);if(!pad)return;if(event.pointerType==='mouse'&&event.button!==0)return;event.preventDefault();pad.classList.add('down');pad.dataset.pid=(pad.dataset.pid?pad.dataset.pid+',':'')+event.pointerId;laneDown(Number(pad.dataset.lane),event);try{pads.setPointerCapture(event.pointerId);}catch{}};
    const end=(event)=>{laneUp(event);for(const pad of pads.querySelectorAll('.touch-pad.down')){const ids=(pad.dataset.pid||'').split(',').filter(x=>x&&x!==String(event.pointerId));pad.dataset.pid=ids.join(',');if(!ids.length)pad.classList.remove('down');}};
    pads.onpointerup=pads.onpointercancel=pads.onlostpointercapture=end;
    pads.oncontextmenu=e=>e.preventDefault();}
  draw=(now)=>{
    gameRaf=0;
    if(state.screen!=='game'||game?.finished){observer.disconnect();gameRaf=0;return;}
    const advancing=!state.paused&&(!audio.paused||lead.on)&&!state.autoplayBlocked;
    const judging=advancing&&!lead.on&&!audio.paused;
    if(advancing)gameRaf=requestAnimationFrame(draw);
    if(game.playback.goUntil&&now>=game.playback.goUntil){game.playback.goUntil=0;syncPlaybackControls();}
    const w=canvas.clientWidth,h=canvas.clientHeight,current=songMs();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(game.eventArt?.complete&&game.eventArt.naturalWidth){
      const image=game.eventArt,round=game.eventBoss?.round||0;
      const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)*(round===3?1.19:round===2?1.08:1);
      const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
      const shade=game.lunarStyle?Math.max(.7,game.settings.dim):game.extras.lunarStage?Math.max(.63,game.settings.dim):game.extras.eventStage?winterArtShade(chart.notes,game.noteDensity,current,round):clamp(game.settings.dim,0,.9);
      ctx.drawImage(image,(w-width)/2+(round===2?(width-w)*.12:0),(h-height)/2,width,height);
      const backgroundShade=round===2?'8,31,49':round===3?'35,9,55':'4,7,19';
      ctx.fillStyle=`rgba(${backgroundShade},${shade})`;ctx.fillRect(0,0,w,h);
    }else if(state.backgroundUrl&&backgroundMedia&&(backgroundMedia.complete||backgroundMedia.readyState>=2)){
      try{ctx.drawImage(backgroundMedia,0,0,w,h);}
      catch{ctx.fillStyle='#0b0e15';ctx.fillRect(0,0,w,h);}
    }else{
      ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    }
    if(state.backgroundUrl){ctx.fillStyle=`rgba(6,8,15,${clamp(game.settings.dim,0,.9)})`;ctx.fillRect(0,0,w,h);}

    const S=game.settings,{sp,x0}=game.geo;
    if(game.lunarBoss)drawLunarBossCue(ctx,game.lunarBoss,current,{
      laneOrigin:x0,laneSpacing:sp,width:w,height:h,steady:S.reducedMotion||preferredReducedMotion.matches,
    });
    const control=wardenControl(current),mapping=control&&current>=control.start?control.lanes:null;
    const lanePosition=lane=>mapping?.[lane]??lane;
    if(game.extras.showLyrics){
      const output=document.getElementById('winter-game-lyrics');
      const lyric=winterLyricAt(game.extras.eventStage.track,Math.max(0,current)/1000);
      if(output&&output.textContent!==lyric)output.textContent=lyric;
    }
    if(game.rival&&judging)drawRivalDelta(ctx,w,h,current,now);
    if(game.autoplay&&judging)advanceAutoplay(current);
    if(judging&&game.eventBoss){
      advanceWinterBoss(game.eventBoss,current);
      game.health=game.eventBoss.playerHp;
      game.bossHp=Math.max(0,1-game.eventBoss.damage/game.eventBoss.target);
    }
    const bossPhase=game.eventBoss?renderWinterBoss(current,game):null;
    const bossPressure=bossPhase?.pressure;
    const interference=preferredReducedMotion.matches?0:winterInterference(game.eventBoss,bossPressure,game.settings,game.bossEffects);
    const attack=interference?winterAttackVisual(game.eventBoss,bossPhase,current,interference,audio.playbackRate):null;
    if(game.autoplay){
      updateSpectatorPosition(audio.currentTime*1000);
      if(judging&&game.autoplay.replay&&audio.currentTime*1000>=spectatorEnd()){returnFromReplay();return;}
    }
    if(judging&&!game.autoplay?.replay&&game.settings.practiceMode&&current>=practiceBounds().end){resetPracticeLoop();return;}
    const line=w<h*.8?Math.min(game.settings.line,.84):game.settings.line;
    const down=!game.settings.upscroll;
    const judgeY=down?h*line:h*(1-line);
    const speed=.42*game.settings.speed*(h/900);
    const beat=60000/(chart.metadata.bpm||120);
    const palette=gameplayPalette(S.skin,S,game.lunarStyle);
    if(game.winterStyle&&game.eventArt&&S.effects&&S.winterSnow&&!S.reducedMotion){
      const glow=ctx.createLinearGradient(0,0,w,0);
      const strength=game.eventBoss?.resonance||.22;
      glow.addColorStop(0,`rgba(83,225,234,${strength*.25})`);glow.addColorStop(.45,'transparent');glow.addColorStop(1,`rgba(164,107,255,${strength*.24})`);
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
    if(S.effects&&!S.reducedMotion&&!preferredReducedMotion.matches&&game.bossEffects.edge!==false&&(bossPressure==='warning'||bossPressure==='attack')){
      const storm=ctx.createLinearGradient(0,0,w,0);
      const intensity=(bossPressure==='attack'?.54:.24)*(game.bossEffects.strength??.75)*(game.bossHp<=.25?1:.72);
      const color=['63,153,231','138,212,247','149,62,186'][game.eventBoss.round-1];
      storm.addColorStop(0,`rgba(${color},${intensity})`);
      storm.addColorStop(.28,'transparent');
      storm.addColorStop(.72,'transparent');
      storm.addColorStop(1,`rgba(${color},${intensity})`);
      ctx.fillStyle=storm;ctx.fillRect(0,0,w,h);
    }
    if(S.effects&&!S.reducedMotion&&game.hitEffect&&game.flash&&now-game.flash.at<210&&game.flash.judgement!=='miss'){
      const age=clamp((now-game.flash.at)/210,0,1);
      ctx.save();ctx.globalAlpha=(1-age)*.62;ctx.strokeStyle=game.hitEffect.color;ctx.lineWidth=2.3;
      ctx.beginPath();ctx.arc(x0+lanePosition(game.flash.lane)*sp,judgeY,Math.max(12,sp*(.31+age*.25)),0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(S.showLaneGuides){ctx.save();ctx.lineWidth=1;for(let lane=0;lane<4;lane++){const x=x0+lane*sp;ctx.strokeStyle=palette.guide;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}ctx.restore();}

    if(attack?.power&&attack.round===2){
      const center=judgeY+(down?-1:1)*h*(.30+.12*Math.sin(attack.wave*.48));
      const fog=ctx.createLinearGradient(0,center-h*.11,0,center+h*.11);
      fog.addColorStop(0,'transparent');
      fog.addColorStop(.52,hexRgba(attack.tint,attack.power*attack.profile.veil*.32));
      fog.addColorStop(1,'transparent');
      ctx.fillStyle=fog;ctx.fillRect(0,center-h*.11,w,h*.22);
    }

    // While held, the skinned head locks to the receptor and its matching tail keeps moving.
    // Missed or broken holds keep falling past the receptor with reduced opacity.
    const noteDiameter=Math.min(Math.max(10,S.noteSize/100*h)*clamp(Number(S.noteScale)||1,.5,2),w/3.1,sp*1.3),noteRadius=noteDiameter/2;
    const scroll=down?-speed:speed;
    let lo=0,hi=chart.notes.length;while(lo<hi){const mid=(lo+hi)>>1;if(chart.notes[mid].timeMs<current-15000)lo=mid+1;else hi=mid;}
    for(let i=lo;i<chart.notes.length&&chart.notes[i].timeMs<=current+5200;i++){
      const n=chart.notes[i],held=game.activeHolds.has(n.id),fallen=game.fallenHolds.has(n.id);
      if(game.judged.has(n.id)&&!held&&!fallen)continue;
      const delta=n.timeMs-current,center=x0+(game.activeHolds.get(n.id)?.position??wardenVisualLane(n.lane,n.timeMs))*sp;
      const fx=attack?.power&&!fallen&&!held?winterNoteVisual(attack,delta,n.lane):null;
      const x=center+(n.type==='tap'?(fx?.laneOffset||0)*sp:0);
      const y=judgeY+(held?0:fx?.visualDelta??delta)*scroll;
      const laneColor=palette.lanes[n.lane];
      const hidden=game.mods.includes('hidden')?clamp((delta-70)/290,0,1):1;
      const sudden=game.mods.includes('sudden')?clamp((800-delta)/230,0,1):1;
      const opacity=S.noteOpacity*hidden*sudden*(fx?.opacity??1);
      const color=fx?mixWinterNoteColor(laneColor,attack.tint,fx.tint):laneColor;
      if(n.type==='hold'&&Number.isFinite(n.endTimeMs)){
        const endDelta=n.endTimeMs-current;
        const tailFx=attack?.power&&!fallen?winterNoteVisual(attack,endDelta,n.lane):null;
        const yEnd=judgeY+(tailFx?.visualDelta??endDelta)*scroll;
        const top=Math.min(y,yEnd)-noteRadius,bottom=Math.max(y,yEnd)+noteRadius;
        if(bottom>=0&&top<=h){
          ctx.globalAlpha=(held?S.noteOpacity:opacity)*(fallen?.35:1);
          drawHoldNote(ctx,x,y,yEnd,noteDiameter,S.noteSkin,color,arrowDirectionForLane(n.lane));
        }
        continue;
      }
      if(y< -noteRadius||y>h+noteRadius)continue;
      if(fx?.echoAlpha)drawWinterEchoes(ctx,attack,fx,x,y,n.lane,sp,noteRadius,Math.sign(scroll),S.noteOpacity*hidden*sudden);
      ctx.globalAlpha=opacity;drawNoteShape(ctx,x,y,noteDiameter,S.noteSkin,color,arrowDirectionForLane(n.lane));
      if(game.eventBoss?.chord?.ids.has(n.id)&&game.bossEffects.warnings!==false){
        ctx.font=`700 ${Math.max(12,noteRadius*.9)}px Nunito, system-ui`;ctx.fillStyle='#ffe2a0';
        ctx.fillText('◇',x+noteRadius*.92,y-noteRadius*.55);
      }
    }
    ctx.globalAlpha=1;
    if(judging&&!game.autoplay)updateActiveHolds(current);

    const recR=Math.min(Math.max(8,S.receptorSize/100*h)*clamp(Number(S.receptorScale)||1,.5,2),w/3.1,sp*1.3)/2;
    for(let lane=0;lane<4;lane++){
      const x=x0+lanePosition(lane)*sp,pressed=isLaneHeld(lane)||game.autoplay&&([...game.activeHolds.values()].some(hold=>hold.lane===lane)||game.keyPresses.some(press=>press.lane===lane&&now-press.at<75));
      if(attack?.power&&!pressed){
        const fx=winterReceptorVisual(attack,lane);
        ctx.globalAlpha=fx.opacity;
        drawReceptorShape(ctx,x+fx.laneOffset*sp,judgeY+fx.heightOffset*sp,recR*2*fx.squeeze,S.receptorSkin,attack.tint,false,S.receptorThickness,arrowDirectionForLane(lane),mixWinterNoteColor('#ffffff',attack.tint,attack.power));
        drawWinterReceptorAnchor(ctx,x,judgeY,recR,attack.tint);
      }else drawReceptorShape(ctx,x,judgeY,recR*2,S.receptorSkin,palette.lanes[lane],pressed,S.receptorThickness,arrowDirectionForLane(lane));
      if(control){
        ctx.font=`800 ${Math.max(11,recR*.52)}px Nunito, system-ui`;
        ctx.fillStyle='#f1e8ff';ctx.textAlign='center';
        ctx.fillText(S.keys[lanePosition(lane)].toUpperCase(),x,judgeY+recR*.24);
        ctx.textAlign='start';
      }
    }
    if(advancing&&S.showGhost&&game.ghostEvents.length){
      while(game.ghostCursor<game.ghostEvents.length&&game.ghostEvents[game.ghostCursor].actualTimeMs<=current){const event=game.ghostEvents[game.ghostCursor++];if(current-event.actualTimeMs<250)game.ghostFlashes.push({lane:event.lane,at:now,judgement:event.judgement});}
      game.ghostFlashes=game.ghostFlashes.filter(flash=>now-flash.at<240);ctx.save();for(const flash of game.ghostFlashes){const age=(now-flash.at)/240,x=x0+lanePosition(flash.lane)*sp,r=recR*(1.05+age*.8);ctx.globalAlpha=(1-age)*.62;ctx.strokeStyle=JCOL[flash.judgement]||'#7fe3ff';ctx.lineWidth=Math.max(1,3*h/900);ctx.beginPath();ctx.arc(x,judgeY,r,0,Math.PI*2);ctx.stroke();}ctx.restore();
    }
    drawHud(ctx,w,h,current);
    if(game.lunarBoss)updateLunarBossHud(current);

    if(judging&&!game.autoplay){
      while(game.missCursor<chart.notes.length&&chart.notes[game.missCursor].timeMs<current-220){
        const n=chart.notes[game.missCursor++];if(game.judged.has(n.id))continue;
        if(n.type==='hold')game.fallenHolds.add(n.id);
        game.judged.add(n.id);markMiss(n);scoreGameNow();
        onJudge('miss');updateGameHud('miss');
        if(game.eventBoss&&game.health<=0){finishGame(true);return;}
      }
      if(game.eventBoss){
        advanceWinterBoss(game.eventBoss,current);
        game.health=game.eventBoss.playerHp;
        game.bossHp=Math.max(0,1-game.eventBoss.damage/game.eventBoss.target);
      }
    }
    if(judging&&!game.autoplay&&game.health<=0&&!game.settings.noFail&&!game.finished){finishGame(true);return;}
    if(advancing&&audio.ended&&!game.finished)finishGame();
  };
  game.drawLoop=draw;gameRaf=requestAnimationFrame(draw);
}
function drawWinterEchoes(ctx,attack,fx,x,y,lane,spacing,radius,scrollSign,opacity){
  ctx.save();
  ctx.strokeStyle=attack.tint;
  ctx.lineWidth=2;
  ctx.setLineDash([5,4]);
  const direction=lane<2?1:-1;
  for(let echo=0;echo<attack.profile.echo;echo++){
    ctx.globalAlpha=opacity*fx.echoAlpha*(echo?.66:1);
    ctx.beginPath();
    ctx.arc(x+direction*spacing*(echo?.72:.38),y+scrollSign*spacing*(echo?.82:.44),radius*.82,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.restore();
}
function mixWinterNoteColor(from,to,amount){
  const start=parseInt(from.slice(1),16),end=parseInt(to.slice(1),16);
  const channel=shift=>Math.round((start>>shift&255)*(1-amount)+(end>>shift&255)*amount);
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}
function drawWinterReceptorAnchor(ctx,x,y,radius,tint){
  ctx.save();
  ctx.globalAlpha=.92;ctx.strokeStyle=tint;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-radius*.34,y);ctx.lineTo(x+radius*.34,y);ctx.moveTo(x,y-radius*.34);ctx.lineTo(x,y+radius*.34);ctx.stroke();
  ctx.globalAlpha=.63;ctx.setLineDash([3,4]);
  ctx.beginPath();ctx.arc(x,y,radius*.84,0,Math.PI*2);ctx.stroke();ctx.restore();
  ctx.globalAlpha=1;
}
function roundRect(ctx,x,y,w,h,r){const radius=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+radius,y);ctx.arcTo(x+w,y,x+w,y+h,radius);ctx.arcTo(x+w,y+h,x,y+h,radius);ctx.arcTo(x,y+h,x,y,radius);ctx.arcTo(x,y,x+w,y,radius);ctx.closePath();}
function gameplayPalette(skin,settings,lunar=false){const sets={midnight:['#f8fbff','#f8fbff','#f8fbff','#f8fbff'],aurora:['#79f2ff','#9dffb3','#d79cff','#7ed6ff'],sunset:['#ffb45f','#ff7d82','#ffd36a','#ff8bd4'],neon:['#00f5ff','#9dff00','#ff3df2','#ffe600'],graphite:['#f2f4f8','#b9c0ca','#f2f4f8','#b9c0ca'],rose:['#ff9fbd','#ffd0df','#ff7fa9','#ffe2ec'],ocean:['#69d7ff','#4ca8ff','#7de8dc','#a1c4ff'],cyber:['#00eaff','#815cff','#ff3c9e','#b9ff36'],sakura:['#ffc0d5','#ff8fbd','#e0b6ff','#ffd9e6']},fnf=['#c24bff','#37c7ff','#55e772','#ff4f72'],preset=lunar?['#ffc56f','#7de0b7','#fff0ca','#ff8877']:(sets[skin]||sets.midnight),base=!lunar&&!settings.customLaneColors&&(settings.noteSkin==='arrow'||settings.receptorSkin==='arrow')?fnf:preset,lanes=settings.customLaneColors?settings.laneColors.map((color,index)=>safeHexColor(color,preset[index])):base,accent=lunar&&settings.skinAccent===DEFAULT_SETTINGS.skinAccent?'#efb769':safeHexColor(settings.skinAccent,DEFAULT_SETTINGS.skinAccent);return{lanes,accent,guide:hexRgba(accent,skin==='midnight'?.07:.11)};}
function arrowDirectionForLane(lane){return ['left','down','up','right'][clamp(Math.round(Number(lane)||0),0,3)];}
function drawArrowPath(ctx,x,y,r,direction='down'){ctx.save();ctx.translate(x,y);const rotation={left:Math.PI/2,down:0,up:Math.PI,right:-Math.PI/2}[direction]??0;ctx.rotate(rotation);ctx.beginPath();ctx.moveTo(0,r);ctx.lineTo(r,-r*.05);ctx.lineTo(r*.42,-r*.05);ctx.lineTo(r*.42,-r);ctx.lineTo(-r*.42,-r);ctx.lineTo(-r*.42,-r*.05);ctx.lineTo(-r,-r*.05);ctx.closePath();ctx.restore();}
function drawHoldNote(ctx,x,headY,tailY,size,skin='orb',color='#fff',direction='down'){
  const top=Math.min(headY,tailY),height=Math.abs(headY-tailY);
  if(skin==='orb'){
    const radius=size/2;
    ctx.save();
    ctx.fillStyle=color;
    roundRect(ctx,x-radius,top-radius,size,height+size,radius);
    ctx.fill();
    ctx.restore();
    return;
  }
  const bodyWidths={mania:.82,diamond:.5,neon:.42,minimal:.13,arrow:.3};
  const bodyW=Math.max(3,size*(bodyWidths[skin]||.56));
  ctx.save();ctx.fillStyle=color;ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=Math.max(1,size*.045);
  if(skin==='minimal'){ctx.globalAlpha*=.9;ctx.fillRect(x-bodyW/2,top,bodyW,height);}
  else if(skin==='diamond'){roundRect(ctx,x-bodyW/2,top,bodyW,height,Math.min(4,bodyW*.14));ctx.fill();ctx.stroke();}
  else if(skin==='mania'){ctx.fillRect(x-bodyW/2,top,bodyW,height);ctx.strokeRect(x-bodyW/2,top,bodyW,height);}
  else{if(skin==='neon'){ctx.shadowColor=color;ctx.shadowBlur=size*.32;}roundRect(ctx,x-bodyW/2,top,bodyW,height,skin==='arrow'?bodyW*.18:bodyW/2);ctx.fill();ctx.stroke();if(skin==='arrow'){ctx.globalAlpha*=.35;ctx.fillStyle='#fff';roundRect(ctx,x-bodyW*.13,top,bodyW*.26,height,bodyW*.1);ctx.fill();}}
  ctx.restore();
  drawNoteShape(ctx,x,headY,size,skin,color,direction);
}
function drawNoteShape(ctx,x,y,size,skin='orb',color='#fff',direction='down'){const r=size/2;ctx.save();ctx.fillStyle=color;ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=Math.max(1,size*.055);if(skin==='mania'){roundRect(ctx,x-r,y-r*.56,size,r*1.12,r*.18);ctx.fill();ctx.stroke();}else if(skin==='diamond'){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();ctx.stroke();}else if(skin==='arrow'){drawArrowPath(ctx,x,y,r*.92,direction);ctx.fill();ctx.stroke();}else if(skin==='neon'){ctx.shadowColor=color;ctx.shadowBlur=size*.35;ctx.beginPath();ctx.arc(x,y,r*.86,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=Math.max(2,size*.09);ctx.strokeStyle='#fff';ctx.stroke();}else if(skin==='minimal'){roundRect(ctx,x-r,y-r*.28,size,r*.56,r*.2);ctx.fill();}else{const grad=ctx.createRadialGradient(x-r*.2,y-r*.28,r*.05,x,y,r);grad.addColorStop(0,'#fff');grad.addColorStop(.28,color);grad.addColorStop(1,color);ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
function drawReceptorShape(ctx,x,y,size,skin='ring',color='#fff',pressed=false,thickness=5,direction='down',outline='#fff'){const r=size/2;ctx.save();ctx.fillStyle=pressed?hexRgba(color,.28):'rgba(255,255,255,.015)';ctx.strokeStyle=pressed?color:outline;ctx.lineWidth=thickness*(pressed?1.35:1);if(skin==='key'){roundRect(ctx,x-r,y-r*.62,size,r*1.24,r*.2);ctx.fill();ctx.stroke();}else if(skin==='diamond'){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();ctx.stroke();}else if(skin==='arrow'){drawArrowPath(ctx,x,y,r*.88,direction);ctx.fill();ctx.stroke();}else if(skin==='bar'){roundRect(ctx,x-r,y-r*.2,size,r*.4,r*.15);ctx.fill();ctx.stroke();}else{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
function mountEditor(){const canvas=document.getElementById('editor-canvas'),scroll=document.getElementById('editor-scroll'),chart=state.chart;if(!canvas||!scroll||!chart)return;if(editorRaf)cancelAnimationFrame(editorRaf);const ctx=canvas.getContext('2d');if(!ctx)return;let dpr=1;const draw=()=>{if(state.screen!=='editor'||!state.chart){return;}const w=Math.max(800,scroll.clientWidth*editorZoom),h=440;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0a0d15';ctx.fillRect(0,0,w,h);const laneH=h/4;if(editorShowWaveform){const feats=state.analysis?.features||[];ctx.strokeStyle='rgba(103,232,249,.24)';ctx.lineWidth=1;ctx.beginPath();if(feats.length){const step=Math.max(1,Math.floor(feats.length/(w/2)));for(let i=0;i<feats.length;i+=step){const f=feats[i],x=f.timeMs/chart.metadata.audioDurationMs*w,amp=Math.min(40,f.rms*150);ctx.moveTo(x,18-amp);ctx.lineTo(x,18+amp);}}else{for(let i=0,n=Math.max(20,Math.floor(w/3));i<n;i++){const x=i/n*w,amp=3+Math.abs(Math.sin(i*.117)*Math.cos(i*.037))*14;ctx.moveTo(x,18-amp);ctx.lineTo(x,18+amp);}}ctx.stroke();}for(let lane=0;lane<4;lane++){ctx.fillStyle=lane%2?'rgba(255,255,255,.014)':'rgba(255,255,255,.027)';ctx.fillRect(0,lane*laneH,w,laneH);ctx.strokeStyle='rgba(255,255,255,.075)';ctx.beginPath();ctx.moveTo(0,(lane+1)*laneH);ctx.lineTo(w,(lane+1)*laneH);ctx.stroke();}const beat=60000/(chart.metadata.bpm||120),grid=beat/4;for(let t=0;t<=chart.metadata.audioDurationMs;t+=grid){const x=t/chart.metadata.audioDurationMs*w,bi=Math.round(t/beat),isBeat=Math.abs(t/beat-bi)<.001;ctx.strokeStyle=isBeat?'rgba(167,139,250,.23)':'rgba(255,255,255,.055)';ctx.lineWidth=isBeat?1.2:1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();if(isBeat&&bi%4===0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.font='10px system-ui';ctx.fillText(String(Math.floor(bi/4)+1),x+3,h-8);}}for(const n of chart.notes){const x=n.timeMs/chart.metadata.audioDurationMs*w,y=n.lane*laneH+laneH/2,r=Math.max(7,Math.min(14,laneH*.2));if(n.type==='hold'&&Number.isFinite(n.endTimeMs)){const ex=n.endTimeMs/chart.metadata.audioDurationMs*w;ctx.strokeStyle='rgba(255,255,255,.56)';ctx.lineWidth=Math.max(4,r*.72);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,y);ctx.stroke();}ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#fff';ctx.shadowColor='#fff';ctx.shadowBlur=n.id===editorSelectedId?12:3;ctx.fill();ctx.shadowBlur=0;if(n.id===editorSelectedId){ctx.beginPath();ctx.arc(x,y,r+4,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();}}ctx.strokeStyle='rgba(255,255,255,.2)';ctx.beginPath();ctx.moveTo(0,55);ctx.lineTo(w,55);ctx.stroke();};draw();const observer=new ResizeObserver(draw);observer.observe(scroll);editorObserver=observer;editorRaf=requestAnimationFrame(function loop(){if(state.screen!=='editor'){observer.disconnect();return;}draw();editorRaf=requestAnimationFrame(loop);});canvas.onclick=event=>{const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height,time=clamp(x,0,1)*state.chart.metadata.audioDurationMs,lane=clamp(Math.floor(y*4),0,3)|0,snap=beatMs(state.chart.metadata.bpm||120,editorSnap),near=state.chart.notes.filter(n=>n.lane===lane&&Math.abs(n.timeMs-time)<Math.max(90,snap*.45)).sort((a,b)=>Math.abs(a.timeMs-time)-Math.abs(b.timeMs-time))[0];if(near){editorSelectedId=near.id;editorNotice=`Selected lane ${near.lane+1} · ${(near.timeMs/1000).toFixed(2)}s`;render();return;}const t=Math.max(0,Math.min(state.chart.metadata.audioDurationMs-1,Math.round(time/snap)*snap));let note={id:`edit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,timeMs:Math.round(t),lane,type:editorTool};if(editorTool==='hold'){const beat=60000/(state.chart.metadata.bpm||120);let end=Math.min(state.chart.metadata.audioDurationMs-1,t+beat*2);const nextSame=state.chart.notes.filter(n=>n.lane===lane&&n.timeMs>t).sort((a,b)=>a.timeMs-b.timeMs)[0];if(nextSame)end=Math.min(end,nextSame.timeMs-40);if(end-t<beat*.5){showToast('There is not enough free space in this lane for a hold note.');return;}note.endTimeMs=Math.round(end);}commitChart({...state.chart,notes:[...state.chart.notes,note].sort((a,b)=>a.timeMs-b.timeMs||a.lane-b.lane)},`Added ${editorTool==='hold'?'hold':'tap'} at ${(t/1000).toFixed(2)}s`);editorSelectedId=note.id;render();};}
function beatMs(bpm,snap){const div={'1/2':2,'1/4':4,'1/8':8,'1/16':16}[snap]||4;return 60000/bpm*4/div;}
function commitChart(next,message){if(!state.chart)return;if(state.project)dirtyProjectIds.add(state.project.id);editorUndo.push(JSON.parse(JSON.stringify(state.chart)));if(editorUndo.length>150)editorUndo.shift();editorRedo=[];state.chart=next;state.charts=state.charts.some(c=>c.chartId===next.chartId)?state.charts.map(c=>c.chartId===next.chartId?next:c):[...state.charts,next];if(state.project)state.project={...state.project,charts:state.project.charts.some(c=>c.chartId===next.chartId)?state.project.charts.map(c=>c.chartId===next.chartId?next:c):[...state.project.charts,next],updatedAt:Date.now()};state.projects=state.project?[state.project,...state.projects.filter(p=>p.id!==state.project.id)]:state.projects;editorNotice=message;}
function undoEdit(){if(!state.chart||!editorUndo.length)return;editorRedo.push(JSON.parse(JSON.stringify(state.chart)));state.chart=editorUndo.pop();editorNotice='Undo complete';refreshChartInProject();render();}
function redoEdit(){if(!state.chart||!editorRedo.length)return;editorUndo.push(JSON.parse(JSON.stringify(state.chart)));state.chart=editorRedo.pop();editorNotice='Redo complete';refreshChartInProject();render();}
function refreshChartInProject(){if(state.project){dirtyProjectIds.add(state.project.id);state.project={...state.project,charts:state.project.charts.some(c=>c.chartId===state.chart.chartId)?state.project.charts.map(c=>c.chartId===state.chart.chartId?state.chart:c):[...state.project.charts,state.chart]};state.projects=[state.project,...state.projects.filter(p=>p.id!==state.project.id)];}}
function selectedNote(){return state.chart?.notes.find(n=>n.id===editorSelectedId);}
function nudgeSelected(delta,laneDelta=0){
  const note=selectedNote();
  if(!note)return;
  const duration=note.type==='hold'?note.endTimeMs-note.timeMs:0;
  const limit=Math.max(0,state.chart.metadata.audioDurationMs-duration-1);
  const timeMs=Math.round(clamp(note.timeMs+delta,0,limit));
  const next={...note,timeMs,lane:clamp(note.lane+laneDelta,0,3)|0,...(duration?{endTimeMs:timeMs+duration}:{})};
  const notes=state.chart.notes.map(item=>item.id===note.id?next:item).sort((a,b)=>a.timeMs-b.timeMs||a.lane-b.lane);
  commitChart({...state.chart,notes},laneDelta?'Lane changed':'Timing adjusted');
  render();
}
(function(){const ACC='audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.webm';const go=f=>{if(f)importAudio(f).catch(e=>showToast('Import failed: '+(e?.message||e)));};const mk=()=>document.querySelectorAll('[data-action="choose-audio"]').forEach(b=>{if(b.querySelector('input[type=file]'))return;b.style.position='relative';const i=document.createElement('input');i.type='file';i.accept=ACC;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0';i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.value='';go(f);});b.appendChild(i);});new MutationObserver(mk).observe(document.body,{childList:true,subtree:true});mk();document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>{e.preventDefault();go(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]);});})();
function chooseAudio(){let input=document.getElementById('rf-audio-input');if(!input){input=document.createElement('input');input.id='rf-audio-input';input.type='file';input.accept='audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.webm';input.style.cssText='position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';if(file)importAudio(file).catch(e=>showToast('Import failed: '+(e?.message||e)));});document.body.appendChild(input);}input.click();}
async function importAudio(file){
  // The global file picker and drop handler can run outside Generator.
  if(!accountId())await rfReady;
  if(!accountId()){
    showToast('Open local storage in Generator before importing audio.');
    return;
  }
  if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|oga|flac|m4a|aac|webm)$/i.test(file.name)){showToast('Choose an audio file (MP3, WAV, OGG, FLAC, M4A, AAC, or WebM).');return;}if(file.size>500*1024*1024){showToast('Audio files are limited to 500 MB.');return;}if(state.screen==='game'||state.screen==='loader')return;releaseV3Playback();if(mediaObjectUrl)URL.revokeObjectURL(mediaObjectUrl);mediaObjectUrl=URL.createObjectURL(file);state.audioFile=file;state.audioSrc=mediaObjectUrl;state.audioName=file.name;state.analysis=null;state.diagnostics=null;state.analysisError='';state.charts=[];state.chart=null;state.difficulty='normal';const project={id:newId(),title:file.name.replace(/\.[^.]+$/,''),artist:'',audioName:file.name,audioDurationMs:0,createdAt:Date.now(),updatedAt:Date.now(),charts:[],audioBlob:file};state.project=project;void saveProject(project);state.screen='generator';render();showToast(`Loaded ${file.name}. Analyze it to generate charts.`);}
function loadProjectChart(p,chart){
  releaseV3Playback();
  if(songArtworkUrl)URL.revokeObjectURL(songArtworkUrl);
  songArtworkUrl=p.artworkBlob?URL.createObjectURL(p.artworkBlob):null;
  state.project=p;state.charts=[...(p.charts||[])];state.chart=chart;state.difficulty=state.chart?.metadata.difficulty||'normal';state.diagnostics=null;state.analysis=null;if(p.audioBlob){if(mediaObjectUrl)URL.revokeObjectURL(mediaObjectUrl);mediaObjectUrl=URL.createObjectURL(p.audioBlob);state.audioFile=new File([p.audioBlob],p.audioName,{type:p.audioBlob.type||'audio/wav'});state.audioSrc=mediaObjectUrl;state.audioName=p.audioName;}else if(p.sourceUrl){state.audioFile=null;state.audioSrc=p.sourceUrl(p.audioName);state.audioName=p.audioName;}else if(p.audioName==='forge-demo.wav'){state.audioFile=null;state.audioSrc=AUDIO_DEMO;state.audioName=p.audioName;state.analysis=null;}else{state.audioFile=null;state.audioSrc='';state.audioName=p.audioName;}editorUndo=[];editorRedo=[];}
function openProject(id){
  const project=state.projects.find(item=>item.id===id);
  if(!project)return;
  loadProjectChart(project,project.charts?.[0]??null);
  state.screen=state.chart?'editor':'generator';
  render();
  if(!state.audioSrc)showToast('Audio file is missing. Reselect it to play or analyze; chart data is preserved.');
}
async function playProject(id,autoplay=null){const difficulty=state.screen==='library'&&state.diffFilter!=='all'?state.diffFilter:state.settings.difficulty;
  const initial=libraryProjects().find(item=>item.id===id);
  if(!initial)return;
  const owner=accountId(),screen=state.screen;
  try{
    const project=await loadPlayableProject(initial);
    if(owner!==accountId()||screen!==state.screen)return;
    const chart=project.charts.find(item=>item.metadata.difficulty===difficulty)||project.charts[0];
    if(chart){loadProjectChart(project,chart);startGame(chart,true,autoplay);}
  }catch(error){showToast(error.message);}}
function activeGeneration(projectId=state.project?.id){
  return generationManager.list(accountId()).find(job=>job.snapshot.projectId===projectId&&generationIsActive(job));
}
function cancelActiveGeneration(){
  const job=activeGeneration();
  if(job)generationManager.cancel(job.id,accountId());
}
async function waitForGenerationIdle(signal,report,progress){
  if(state.screen==='game'||state.screen==='loader'){
    report('deferred',progress);
    while(state.screen==='game'||state.screen==='loader'){
      signal.throwIfAborted();
      await new Promise(resolve=>setTimeout(resolve,150));
    }
  }
  signal.throwIfAborted();
}
async function executeGeneration(snapshot,signal,report){
  const {engine,options,title}=snapshot;
  let file=snapshot.audio;
  if(!file&&snapshot.demo){
    const response=await fetch(AUDIO_DEMO);
    if(!response.ok)throw Error('Demo audio could not be loaded.');
    file=new File([await response.blob()],'forge-demo.wav',{type:'audio/wav'});
  }
  signal.throwIfAborted();
  if(!file)throw Error('Import an audio file first.');
  const audioHash=snapshot.audioHash||await hashGenerationAudio(file);
  signal.throwIfAborted();
  let analysis=null,results;
  if(engine==='v3'){
    results=await runV3(file,title,options,signal,value=>{
      report(value>=78?'composing':value>=20?'analyzing':'decoding',Math.min(97,value));
    },snapshot.sourceKey);
  }else{
    analysis=await analyzeAudioFile(file,value=>{
      report(value>=42?'analyzing':'decoding',value*.74);
    },()=>signal.aborted,{
      signal,beforeMainThread:()=>waitForGenerationIdle(signal,report,45),
    });
    report('composing',76);
    const execution={signal,beforeMainThread:()=>waitForGenerationIdle(signal,report,76)};
    if(engine==='v1')results=await generateV1Async(analysis,title,options,execution);
    else if(options.difficulty)results=await generateRfV2Async(analysis,title,options,execution);
    else results=await generateAllRfV2Async(analysis,title,options.seed,options,execution);
  }
  const entries=Array.isArray(results)?results:[results];
  if(!entries.length||entries.some(entry=>!entry?.chart||!validateChart(entry.chart).valid)){
    throw Error('The generator produced an invalid chart. The original charts are preserved.');
  }
  return {entries,analysis,audioHash,file};
}
async function hashGenerationAudio(file){
  if(!globalThis.crypto?.subtle)return null;
  const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}

async function saveGeneratedProject(snapshot,result,signal){
  const db=await withTimeout(openDb(),4500,'Local database could not be opened.');
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['projects','accounts'],'readwrite'),store=tx.objectStore('projects');
    const accounts=tx.objectStore('accounts'),owner=accounts.get(snapshot.accountId);
    const request=store.get([snapshot.accountId,snapshot.projectId]);
    let project,failure;
    const abort=()=>{try{tx.abort();}catch{}};
    signal.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,4500);
    const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);};
    request.onsuccess=()=>{
      try{
        signal.throwIfAborted();
        const current=request.result;
        checkGenerationDestination(current,snapshot);
        if((snapshot.accountId===accountId()?dirtyProjectIds:accountDrafts.get(snapshot.accountId)?.dirty)?.has(snapshot.projectId))throw Error('Save the open edits before generating again.');
        const generated=result.entries.map(entry=>entry.chart);
        const replaced=new Set(generated.map(chart=>chart.metadata.difficulty));
        const charts=snapshot.options.difficulty
          ? [...current.charts.filter(chart=>!replaced.has(chart.metadata.difficulty)),...generated]
          : generated;
        project={...current,revision:newId(),updatedAt:Date.now(),charts,
          audioDurationMs:generated[0].metadata.audioDurationMs,
          audioHash:result.audioHash,audioBlob:current.audioBlob||result.file};
        if(!owner.result)throw Error('The destination account has been deleted.');
        store.put(project);
        accounts.put({...owner.result,dataRevision:accountUuid()});
      }catch(error){failure=error;abort();}
    };
    tx.oncomplete=()=>{cleanup();resolve({record:project,entries:result.entries,analysis:result.analysis});};
    tx.onabort=()=>{cleanup();reject(failure||tx.error||signal.reason||Error('Generation could not be saved.'))};
  });
}
function generationChanged(job){
  if(job.snapshot.accountId!==accountId()){job.project=null;return;}
  const sameProject=state.project?.id===job.snapshot.projectId;
  const generatorOpen=state.screen==='generator'&&sameProject;
  if(job.status==='completed'){
    const {record,entries,analysis}=job.project;
    if(!dirtyProjectIds.has(record.id))upsertLibraryProject(record);
    if(generatorOpen&&!dirtyProjectIds.has(record.id)&&projectRevision(state.project)===job.snapshot.projectRevision){
      const entry=entries.find(item=>item.chart.metadata.difficulty===state.difficulty)||entries[0];
      state.project=record;state.charts=record.charts;state.chart=entry.chart;
      state.analysis=analysis;state.diagnostics=entry.diagnostics;state.analysisError='';
    }
    // Task history needs only ownership and status once the library has the charts.
    job.project=null;
  }
  if(generatorOpen&&job.status==='failed')state.analysisError=job.error;
  if(generatorOpen){
    const previousStage=state.generationStage;
    state.analyzing=!!activeGeneration();
    state.progress=job.progress;
    state.generationStage=job.status;
    if(previousStage!==job.status||!state.analyzing)render();
    else{
      const bar=document.querySelector('.progress-track i'),label=document.querySelector('.progress-label strong');
      if(bar)bar.style.width=job.progress+'%';
      if(label)label.textContent=Math.round(job.progress)+'%';
    }
  }
  if(state.screen==='tasks'){
    const row=document.querySelector(`[data-job-row="${job.id}"]`);
    if(row&&row.dataset.stage===job.status){
      row.querySelector('progress').value=job.progress;
    }else render();
  }else if(state.screen==='library'&&!generationIsActive(job))render();
}
function openGeneratedProject(id){
  const job=generationManager.list(accountId()).find(item=>item.id===id&&item.status==='completed');
  if(job)openProject(job.snapshot.projectId);
}
function generationTasksPage(){
  const jobs=generationManager.list(accountId());
  return `<div class="subpage generation-tasks"><div class="page-heading"><div><h1>Generation tasks</h1><p>Charts save to their original song while you use Rhythm Forge.</p></div></div>
  ${jobs.length?[...jobs].reverse().map(job=>{
    const {title,engine,options,projectId}=job.snapshot;
    const active=generationIsActive(job),queued=jobs.filter(item=>item.status==='queued').indexOf(job);
    const open=job.status==='completed'&&state.projects.some(project=>project.id===projectId);
    return `<section class="panel generation-task" data-job-row="${job.id}" data-stage="${job.status}"><div><h2>${escapeHtml(title)}</h2><p>${GENERATOR_OPTIONS[engine].name} · ${escapeHtml(options.difficulty||'All difficulties')}</p></div>
      <div><strong>${escapeHtml(job.status)}${queued>=0?` · ${queued+1} in queue`:''}</strong><progress value="${job.progress}" max="100" aria-label="Generation progress"></progress>
      ${job.error?`<p role="status">${escapeHtml(job.error)}</p>`:''}</div>
      ${active?`<button class="btn btn-secondary" data-action="cancel-job" data-id="${job.id}">Cancel</button>`:open?`<button class="btn btn-primary" data-action="open-job-project" data-id="${job.id}">Open song</button>`:job.status==='completed'?'':`<button class="btn btn-secondary" data-action="retry-job" data-id="${job.id}">Retry</button>`}</section>`;
  }).join(''):'<div class="panel generation-task"><p>Choose a song in Generator to start a task.</p><button class="btn btn-primary" data-action="navigate" data-screen="generator">Open generator</button></div>'}
  </div>`;
}
async function analyzeAndGenerate(singleDifficulty){
  const engine=state.genEngine,options={...genOverrides(),mode:genMode,difficulty:singleDifficulty};
  const audio=state.audioFile,demo=state.audioSrc===AUDIO_DEMO,owner=accountId();
  let project=state.project;
  if(activeGeneration(project?.id))return;
  try{
    if(project?.packOrigin)throw Error('Import your own recording to generate a new chart.');
    if(!audio&&!demo)throw Error('Import an audio file first.');
    if(!owner)throw Error('Generation needs a writable local account to save the new charts.');
    if(!project){
      const now=Date.now();
      project=await saveProject({id:newId(),title:'NEON CIRCUIT',artist:'Rhythm Forge Original Demo',
        audioName:'forge-demo.wav',createdAt:now,updatedAt:now,charts:[]});
      if(!project)throw Error('The destination song could not be saved.');
    }
    if(dirtyProjectIds.has(project.id))throw Error('Save your chart edits before generating again.');
    state.analysisError='';
    generationManager.enqueue({accountId:owner,projectId:project.id,projectRevision:projectRevision(project),
      // IndexedDB returns a new Blob wrapper after each commit. The active
      // File stays stable until the user changes recordings.
      audio,audioHash:project.audioHash,sourceKey:audio||AUDIO_DEMO,demo,
      title:project.title,engine,options});
  }catch(error){
    if(state.screen==='generator'&&accountId()===owner){state.analysisError=error.message;render();}
  }
}
function regenerateSelected(){void analyzeAndGenerate(state.difficulty);}
function selectDifficulty(diff){
  state.difficulty=diff;
  const match=state.charts.find(chart=>chart.metadata.difficulty===diff);
  if(match){state.chart=match;state.diagnostics=null;render();}
  else void analyzeAndGenerate(diff);
}
function genOverrides(){return {seed:state.seed,bpmOverride:state.bpmOverride.trim()?Number(state.bpmOverride):undefined,offsetOverrideMs:state.offsetOverride.trim()?Number(state.offsetOverride):undefined,densityScale:state.density,minConfidence:state.confidence};}
function exportChart(){if(!state.chart)return;const blob=new Blob([JSON.stringify(state.chart,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${state.chart.metadata.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${state.chart.metadata.difficulty}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('Chart JSON exported.');}
async function importChart(file) {
  const source = state.audioSrc, projectId = state.project?.id, screen = state.screen;
  const stillCurrent = () => source === state.audioSrc && projectId === state.project?.id && screen === state.screen;
  try {
    if(file.size>32*1024*1024)throw Error('Chart files are limited to 32 MB.');
    const chart = JSON.parse(await file.text());
    if (!stillCurrent()) return;
    const validation = validateChart(chart);
    if (!validation.valid) {
      showToast(`Chart import failed: ${validation.errors[0]?.message || 'invalid chart'}`);
      return;
    }
    chart.notes.sort((a,b)=>a.timeMs-b.timeMs||a.lane-b.lane);
    state.chart = chart;
    state.difficulty = chart.metadata.difficulty;
    state.diagnostics = null;
    state.charts = state.charts.some(c => c.chartId === chart.chartId)
      ? state.charts.map(c => c.chartId === chart.chartId ? chart : c) : [...state.charts, chart];
    if (state.project) {
      void saveProject({
        ...state.project,
        charts: state.charts,
        audioDurationMs: state.project.audioDurationMs || chart.metadata.audioDurationMs
      });
    }
    state.screen = 'editor';
    editorSelectedId = null;
    editorUndo = [];
    editorRedo = [];
    render();
    showToast(`Imported ${chart.notes.length} notes.`);
  } catch (error) {
    if (stillCurrent()) showToast(`Chart import failed: ${error.message || 'invalid JSON'}`);
  }
}
async function saveCurrentChart(){if(state.project?.packOrigin){showToast('Pack charts are managed by their content pack.');return;}if(!state.chart){showToast('No chart to save.');return;}if(!state.project){state.project={id:`project-${Date.now().toString(36)}`,title:state.chart.metadata.title,artist:state.chart.metadata.artist||'',audioName:state.audioName,audioDurationMs:state.chart.metadata.audioDurationMs,createdAt:Date.now(),updatedAt:Date.now(),charts:[state.chart],audioBlob:state.audioFile};}else{const charts=state.project.charts||[];state.project={...state.project,charts:charts.some(c=>c.chartId===state.chart.chartId)?charts.map(c=>c.chartId===state.chart.chartId?state.chart:c):[...charts,state.chart]};}await saveProject(state.project,true);render();}
const SETTING_RANGES={speed:[.1,10],line:[.3,.98],hitErrorWidth:[150,800],noteSize:[4,25],receptorSize:[4,25],noteScale:[.5,2],receptorScale:[.5,2],laneSpacing:[6,30],receptorThickness:[1,12],noteOpacity:[.2,1],hudScale:[.5,1.8],practiceStartPct:[0,95],practiceEndPct:[5,100]};
const fmtSetting=(k,v)=>['speed','hudScale','noteScale','receptorScale'].includes(k)?v.toFixed(2)+'×':['noteSize','receptorSize','laneSpacing','practiceStartPct','practiceEndPct'].includes(k)?v.toFixed(1)+'%':k==='receptorThickness'||k==='hitErrorWidth'?v.toFixed(1)+' px':Math.round(v*100)+'%';
function changeSetting(key,value,shouldRender=true){
  if(key==='theme'){
    if(value==='lunar-forge'){
      if(!lunarAvailable())return;
      key='contentAccentPack';
      value=LUNAR_ID;
    }else if(state.settings.contentAccentPack===LUNAR_ID){
      state.settings={...state.settings,contentAccentPack:''};
    }
  }
  const numKeys=['speed','line','volume','sfx','dim','offset','rate',...Object.keys(SETTING_RANGES)];if(numKeys.includes(key))value=Number(value);if(SETTING_RANGES[key])value=clamp(value,...SETTING_RANGES[key]);if(key==='offset')value=clamp(value,-250,250);if(key==='rate')value=clamp(value,.5,1.5);if(key==='practiceStartPct')value=Math.min(value,Number(state.settings.practiceEndPct)-5);if(key==='practiceEndPct')value=Math.max(value,Number(state.settings.practiceStartPct)+5);if(key==='volume'||key==='sfx')value=clamp(value,0,1);if(key==='dim')value=clamp(value,0,.9);if(key==='bgmVolume')value=clamp(value,0,1);if(key==='skinAccent')value=safeHexColor(value,DEFAULT_SETTINGS.skinAccent);state.settings={...state.settings,[key]:value};if(key==='reducedMotion')document.body.classList.toggle('rf-reduced-motion',value);saveSettings();refreshSongOptions();audio.volume=state.settings.volume;previewAudio.volume=state.settings.volume*.82;bgmAudio.volume=Number(state.settings.bgmVolume??.22);const rootEl=document.querySelector('.app-shell');if(rootEl){rootEl.classList.remove('theme-violet','theme-cyan','theme-amber');rootEl.classList.add(`theme-${state.settings.theme}`);rootEl.setAttribute('data-skin',state.settings.skin||'midnight');}if(shouldRender&&state.screen==='settings')render();}
function setBackground(file){if(!file)return;if(!file.type.startsWith('image/')&&!file.type.startsWith('video/')){showToast('Choose an image or video background.');return;}if(state.backgroundUrl)URL.revokeObjectURL(state.backgroundUrl);state.backgroundUrl=URL.createObjectURL(file);state.backgroundType=file.type.startsWith('video/')?'video':'image';if(backgroundVideo){backgroundVideo.pause();backgroundVideo.remove();backgroundVideo=null;}if(state.backgroundType==='video'){backgroundVideo=document.createElement('video');backgroundVideo.src=state.backgroundUrl;backgroundVideo.muted=true;backgroundVideo.loop=true;backgroundVideo.playsInline=true;void backgroundVideo.play().catch(()=>{});backgroundMedia=backgroundVideo;}else{backgroundMedia=new Image();backgroundMedia.src=state.backgroundUrl;}render();showToast('Background loaded for this session.');}
function onClick(event){const target=event.target.closest('[data-action]');if(!target)return;const action=target.dataset.action;if(action.startsWith('pack-')){packAction(action.slice(5),target);return;}if(action!=='select-song'&&action!=='play-project'&&action!=='touch-lane')unlockMenuAudio();switch(action){case 'navigate':route(target.dataset.screen);break;
    case 'retry-generator-storage':
      if(!accountId()&&!switchingAccount&&!saveUi.controller&&state.screen==='generator'){
        const restore=withAccountOperation(loadInitialAccount);
        render();
        void restore.then(()=>{if(state.screen==='generator')render();});
      }
      break;
    case 'check-release':void checkRelease();break;
    case 'skip-release':writeLocal('rfv040-skip-release',releaseInfo?.tag);releaseInfo=null;render();break;
    case 'later-release':releaseInfo=null;versionStatus='Update reminder dismissed.';render();break;
    case 'prepare-offline-web':void prepareOfflineWeb();break;
    case 'favorite-filter':state.libraryFavorites=!state.libraryFavorites;render();break;
    case 'favorite-song':toggleSongFavorite(target.dataset.id);break;
    case 'quick-practice-song':quickPracticeSong(target.dataset.id);break;
    case 'weakest-section':startWeakestPractice();break;
    case 'replay-highlight':watchReplay(Math.max(0,Number(target.dataset.time)-1600));break;
    case 'quick-setlist':startQuickSetlist();break;
    case 'start-setlist':startSetlist(setlist);break;
    case 'next-setlist-song':advanceSetlist();break;
    case 'skip-setlist-song':advanceSetlist(true);break;
    case 'move-setlist-song':moveSetlistSong(Number(target.dataset.index));break;
    case 'remove-setlist-song':setlist.splice(Number(target.dataset.index),1);render();break;
    case 'winter-show-banner':writeLocal('rfv040-winter-banner:'+(accountId()||'guest'),true);render();break;
    case 'winter-hide-banner':writeLocal('rfv040-winter-banner:'+(accountId()||'guest'),false);render();root.querySelector('.osu-screen-home .lz-top .on')?.focus();break;
    case 'lunar-tab':lunarView.tab=target.dataset.id;render();break;
    case 'lunar-chapter':
      lunarView.chapter=target.dataset.id;render();
      root.querySelector('[data-action="lunar-chapter"][aria-pressed="true"]')?.focus({preventScroll:true});
      break;
    case 'lunar-finale':lunarView.tab='finale';route('lunar');break;
    case 'lunar-continue':
      if(!lunarAvailable()||!lunarStageUnlocked(currentLunarPassport(),target.dataset.id))break;
      lunarView.tab='expedition';
      lunarView.chapter=lunarStage(target.dataset.id).chapter;
      if(state.result?.difficulty)lunarView.difficulty=state.result.difficulty;
      route('lunar');
      if(state.screen==='lunar')showLunarDialogue(target.dataset.id,()=>void playLunarStage(target.dataset.id));
      break;
    case 'lunar-scene':if(lunarAvailable()&&lunarStageUnlocked(currentLunarPassport(),target.dataset.id))
      showLunarDialogue(target.dataset.id,()=>void playLunarStage(target.dataset.id));break;
    case 'lunar-read':
      if(lunarAvailable()&&target.dataset.id.startsWith('after-')&&Object.keys(currentLunarPassport().stages?.[target.dataset.id.slice(6)] ?? {}).length)
        showLunarDialogue(target.dataset.id);
      break;
    case 'lunar-seal':void changeLunarPassport('seal',target.dataset.id);break;
    case 'lunar-equip':void changeLunarPassport('equip',target.dataset.id);break;
    case 'winter-panel':winterView.panel=target.dataset.id;render();break;
    case 'winter-chapter':winterView.chapter=target.dataset.id;render();break;
    case 'winter-preview':void playWinterPreview(target.dataset.id);break;
    case 'winter-rescue':void changeWinterAccount('rescue',target.dataset.id);break;
    case 'winter-clue':void changeWinterAccount('clue',target.dataset.id);break;
    case 'winter-journal-scene':{
      const scene=WINTER_EVENT.chapters.find(chapter=>chapter.id===target.dataset.id)||findWinterStage(target.dataset.id);
      if(scene)showWinterDialogue(undefined,scene);
      break;
    }
    case 'winter-side-scene':showWinterSideScene(target.dataset.id);break;
    case 'winter-failure-hint':showWinterFailureHint(target.dataset.id);break;
    case 'winter-rehearse':playWinterStage(target.dataset.id,{bossTraining:true});break;
    case 'winter-rematch':if(currentWinterProgress().complete)playWinterStage(target.dataset.id,{bossRematch:target.dataset.goal||'health'});break;
    case 'winter-gauntlet':if(currentWinterProgress().stages['warden-overdrive']?.cleared)playWinterStage(WINTER_BOSS_IDS[0],{bossRun:newId(),bossStartHp:1});break;
    case 'winter-advance':advanceWinterRound();break;
    case 'winter-ending-encore':dismissWinterIntro();winterView.panel='encore';route('winter');break;
    case 'winter-practice-hit':practiceWinterHit(Number(target.dataset.at));break;
    case 'winter-skip-transition':closeWinterTransition();break;
    case 'winter-play':{
      const stage=findWinterStage(target.dataset.id);
      if((stage?.dialogue||stage?.secret)&&state.settings.winterCinematic!==false)showWinterDialogue(stage);
      else playWinterStage(target.dataset.id);
      break;
    }
    case 'winter-chapter-story':showWinterDialogue();break;
    case 'close-winter-dialogue':closeWinterDialogue();break;
    case 'winter-start-stage':closeWinterDialogue();playWinterStage(target.dataset.id);break;
    case 'winter-intro':showWinterIntro(true);break;
    case 'enter-winter':dismissWinterIntro();route('winter');break;
    case 'dismiss-winter':dismissWinterIntro();break;
    case 'winter-craft':void changeWinterAccount('craft',target.dataset.id);break;
    case 'winter-equip':void changeWinterAccount('equip',target.dataset.id);break;
    case 'winter-secret':void changeWinterAccount('secret',target.dataset.id);break;
    case 'winter-theme':changeSetting('theme',state.settings.theme==='winter-forge'&&!lunarThemeEnabled()?'violet':'winter-forge',false);render();break;
    case 'winter-track':stepWinterMusic(Number(target.dataset.step));break;
    case 'toggle-winter-music':changeWinterMusic('enabled',!winterView.music.enabled);break;
    case 'winter-postcard':showWinterPostcardOptions();break;
    case 'song-options':showSongOptions();break;
    case 'close-song-options':clearLocalDialog(document.getElementById('rf-song-options'));break;
    case 'share-performance':void exportPerformanceCard();break;
    case 'public-profile-card':void exportWinterCard(false);break;case 'account-logout':accountLogout();break;case 'account-delete':confirmAccountDelete();break;
    case 'cancel-save-operation':saveUi.controller?.abort();break;
    case 'discard-save-preview':saveUi.preview=null;saveUi.file=null;saveUi.status='Preview discarded.';render();break;
    case 'restore-checkpoint':void previewRecovery(target.dataset.id);break;case 'gen-adv':genAdv=!genAdv;render();break;case 'set-gen-mode':if(Object.hasOwn(MODES,target.dataset.mode)&&target.dataset.mode!=='custom'){genMode=target.dataset.mode;render();}break;case 'set-gen-engine':{state.genEngine=target.dataset.engine;writeLocal('rfv040-engine:'+accountId(),state.genEngine);render();break;}case 'lz-tab':lzTab=target.dataset.tab;render();break;case 'rank-result':openRankResult(target.dataset.id,target.dataset.chart,target.dataset.entry);break;case 'scroll-to':document.getElementById(target.dataset.target)?.scrollIntoView({behavior:'smooth',block:'start'});break;case 'random-song':{const ps=libraryProjects().filter(item=>!state.librarySource||state.librarySource==='all'||item.packOrigin===state.librarySource||item.packId===state.librarySource||state.librarySource==='imported'&&!item.packOrigin);if(ps.length){const picked=ps[Math.floor(Math.random()*ps.length)];selId=picked.id;previewProject(picked.id);state.searchQuery='';render();}break;}case 'loader-back':clearLoader();songResumeId=null;exitBrowserFullscreen();route('library');break;case 'loader-start':launchLoader();break;case 'loader-adjust':loaderAdjust(false);break;case 'loader-adjust-global':loaderAdjust(true);break;case 'loader-toggle':changeSetting(target.dataset.setting,!state.settings[target.dataset.setting],false);renderLoader(true);break;case 'select-song':selId=target.dataset.id;previewProject(selId);render();break;case 'select-diff':changeSetting('difficulty',target.dataset.difficulty,false);render();break;case 'gen-project':openProject(target.dataset.id);state.screen='generator';render();break;case 'skip-intro':skipIntro();break;case 'demo':startDemo();break;case 'choose-audio':if(event.target.type!=='file')chooseAudio();break;case 'set-speed':changeSetting('speed',Number(target.dataset.value));break;case 'add-bgm':chooseBgmFiles();break;case 'remove-bgm':void removeBgmTrack(target.dataset.id);break;case 'choose-background':{const input=document.createElement('input');input.type='file';input.accept='image/*,video/*';input.onchange=()=>setBackground(input.files?.[0]);input.click();break;}case 'clear-background':if(state.backgroundUrl)URL.revokeObjectURL(state.backgroundUrl);state.backgroundUrl='';state.backgroundType='';backgroundMedia=null;if(backgroundVideo){backgroundVideo.pause();backgroundVideo.remove();backgroundVideo=null;}render();break;case 'open-mobile':state.mobileNavOpen=true;render();break;case 'close-mobile':state.mobileNavOpen=false;render();break;case 'help':showToast('Import a local track, generate a chart, then play or edit it. Press D F J K on desktop.');break;case 'engine-status':showToast('Audio engine ready · Web Audio API · Local processing');break;case 'dismiss-toast':state.toast='';renderToast();break;case 'open-project':openProject(target.dataset.id);break;case 'play-project':playProject(target.dataset.id);break;case 'autoplay-project':{const mode=target.dataset.mode;if(Object.hasOwn(AUTOPLAY_LABELS,mode))playProject(target.dataset.id,{mode,accuracy:mode==='perfect'?100:autoplayAccuracy(document.getElementById('autoplay-accuracy')?.value)});break;}case 'delete-project':showDeleteModal(target.dataset.id);break;case 'reset-data':showConfirmModal('Reset data?','Reset scores, play history, Forge XP, general achievements and calibration for this account.','Reset data',resetUserData);break;case 'delete-all-songs':if(state.projects.length)showConfirmModal('Delete all songs?',`All ${state.projects.length} songs, their charts will be removed. Time Machine keeps a recovery checkpoint.`,'Delete all',deleteAllSongs);break;case 'clear-filters':state.diffFilter='all';state.librarySource='all';state.searchQuery='';render();break;case 'cancel-delete':state.confirmDelete=null;render();break;case 'confirm-delete':void deleteProject(state.confirmDelete);state.confirmDelete=null;break;case 'analyze':void analyzeAndGenerate();break;case 'cancel-analysis':cancelActiveGeneration();break;
    case 'cancel-job':generationManager.cancel(target.dataset.id,accountId());break;
    case 'retry-job':try{generationManager.retry(target.dataset.id,accountId());}catch(error){showToast(error.message);}break;
    case 'open-job-project':openGeneratedProject(target.dataset.id);break;case 'difficulty':selectDifficulty(target.dataset.difficulty);break;case 'regenerate':regenerateSelected();break;case 'play-chart':startGame(state.chart);break;case 'open-editor':if(state.project?.packOrigin){showToast('Pack charts are managed by their content pack.');break;}if(state.chart){audio.pause();exitBrowserFullscreen();state.paused=false;state.screen='editor';editorUndo=[];editorRedo=[];editorSelectedId=null;render();}else showToast('Generate a chart first.');break;case 'preview-chart':startGame(state.chart);break;case 'save-chart':void saveCurrentChart();break;case 'export-chart':exportChart();break;case 'toggle-validation':state.validationOpen=!state.validationOpen;render();break;case 'undo':undoEdit();break;case 'redo':redoEdit();break;case 'zoom-in':editorZoom=Math.min(4,Math.round(editorZoom*1.25*100)/100);render();break;case 'zoom-out':editorZoom=Math.max(.6,Math.round(editorZoom/1.25*100)/100);render();break;case 'editor-tool':editorTool=target.dataset.tool==='hold'?'hold':'tap';render();break;case 'convert-hold':{const n=selectedNote();if(n&&n.type!=='hold'){const beat=60000/(state.chart.metadata.bpm||120),nextSame=state.chart.notes.filter(x=>x.lane===n.lane&&x.timeMs>n.timeMs).sort((a,b)=>a.timeMs-b.timeMs)[0],end=Math.min(state.chart.metadata.audioDurationMs-1,n.timeMs+beat*2,nextSame?nextSame.timeMs-40:Infinity);if(end-n.timeMs<beat*.5){showToast('There is not enough free space for a hold tail.');break;}commitChart({...state.chart,notes:state.chart.notes.map(x=>x.id===n.id?{...x,type:'hold',endTimeMs:Math.round(end)}:x)},'Converted tap to hold');render();}break;}case 'hold-duration':{const n=selectedNote();if(n?.type==='hold'){const beat=60000/(state.chart.metadata.bpm||120),delta=Number(target.dataset.delta)*beat,nextSame=state.chart.notes.filter(x=>x.lane===n.lane&&x.timeMs>n.timeMs).sort((a,b)=>a.timeMs-b.timeMs)[0],end=Math.min(state.chart.metadata.audioDurationMs-1,nextSame?nextSame.timeMs-40:Infinity,Math.max(n.timeMs+beat*.5,n.endTimeMs+delta));if(end-n.timeMs<beat*.5){showToast('A hold note must be at least half a beat long.');break;}commitChart({...state.chart,notes:state.chart.notes.map(x=>x.id===n.id?{...x,endTimeMs:Math.round(end)}:x)},'Hold duration updated');render();}break;}case 'delete-note':{const n=selectedNote();if(n){commitChart({...state.chart,notes:state.chart.notes.filter(x=>x.id!==n.id)},'Note deleted');editorSelectedId=null;render();}break;}case 'nudge':nudgeSelected(Number(target.dataset.delta)*beatMs(state.chart.metadata.bpm||120,editorSnap));break;case 'nudge-lane':nudgeSelected(0,Number(target.dataset.delta));break;case 'reset-settings':state.settings={...DEFAULT_SETTINGS};saveSettings();render();showToast('Settings reset to defaults.');break;case 'toggle-setting':{const key=target.dataset.setting;changeSetting(key,!state.settings[key]);if(key==='bgmEnabled')resumeMenuMusic();break;}case 'capture-key':state.captureKey=Number(target.dataset.lane);render();showToast('Press any letter or number key to assign it.');break;case 'adjust-offset':changeSetting('offset',state.settings.offset+Number(target.dataset.delta));break;case 'clear-background':if(state.backgroundUrl)URL.revokeObjectURL(state.backgroundUrl);state.backgroundUrl='';state.backgroundType='';backgroundMedia=null;render();break;case 'pause-game':pauseGame();break;case 'resume-game':resumeGame();break;case 'restart-game':restartGame();break;case 'resume-audio':startBlockedAudio();break;case 'resume-audio-gesture':game?.resumeWithGesture?.();break;case 'watch-replay':watchReplay();break;case 'spectator-back':seekSpectator(audio.currentTime*1000-5000);break;case 'exit-game':if(game?.autoplay?.replay){returnFromReplay();break;}stopGameplayPlayback();exitBrowserFullscreen();state.screen='home';render();resumeMenuMusic();break;case 'toggle-mute':audio.muted=!audio.muted;target.innerHTML=`${icon('wave',15)} ${audio.muted?'Muted':'Audio'}`;break;case 'touch-lane':{const lane=Number(target.dataset.lane);if(state.screen==='game'&&game&&!game.autoplay&&!state.paused){const now=songMs(),n=state.chart.notes.filter(n=>n.lane===lane&&!game.judged.has(n.id)).sort((a,b)=>Math.abs(a.timeMs-now)-Math.abs(b.timeMs-now))[0];if(n&&Math.abs(n.timeMs-now)<=220)registerHit(lane,now-n.timeMs,n);}break;}case 'toggle-difficulty':break;}}
function onChange(event){const el=event.target;
  if(el.matches('[data-practice-form="setlist"] select[name="project"]')){
    const project=playableLibrary().find(item=>item.id===el.value);
    const difficulty=el.form.elements.difficulty;
    const prior=difficulty.value;
    const options=setlistDifficulties(project).map(value=>new Option(value,value));
    difficulty.replaceChildren(...options);
    if(options.some(option=>option.value===prior))difficulty.value=prior;
    el.form.querySelector('[type="submit"]').disabled=!options.length;
    return;
  }
  if(el.matches('[data-pack-file]')){if(el.files?.[0])void openPackFile(el.files[0]);return;}
  if(el.matches('[data-pack-field]')){packUi[el.dataset.packField]=el.value;packUi.selected=null;updatePackScreen(`[data-pack-field="${el.dataset.packField}"]`);return;}
  if(el.id==='song-source-filter'){state.librarySource=el.value;selId=null;render();root.querySelector('#song-source-filter')?.focus();return;}

  if(el.id==='song-sort'){changeSetting('librarySort',el.value,false);render();return;}
  if(el.dataset.field==='relink-audio'){const file=el.files?.[0];if(file)void relinkSongAudio(selId,file);return;}
  if(el.id==='spectator-position'){seekSpectator(el.valueAsNumber);return;}if(el.id==='autoplay-accuracy'){const accuracy=autoplayAccuracy(el.value);el.value=accuracy;changeSetting('autoplayAccuracy',accuracy,false);return;}if(el.matches('#song-difficulty-filter')){state.diffFilter=el.value||'all';if(state.diffFilter!=='all')changeSetting('difficulty',state.diffFilter,false);render();return;}if(el.matches('[data-field="genMode"]')){genMode=el.value;return;}if(el.matches('[data-field="seed"]'))state.seed=Number(el.value)||0;else if(el.matches('[data-field="bpmOverride"]'))state.bpmOverride=el.value;else if(el.matches('[data-field="offsetOverride"]'))state.offsetOverride=el.value;else if(el.matches('[data-field="editor-snap"]'))editorSnap=el.value;else if(el.matches('[data-field="show-waveform"]')){editorShowWaveform=el.checked;if(state.screen==='editor')render();}else if(el.matches('[data-field="chart-bpm"]')){const bpm=Number(el.value);if(Number.isFinite(bpm)&&bpm>=30&&bpm<=300){commitChart({...state.chart,metadata:{...state.chart.metadata,bpm}},`BPM set to ${bpm}`);render();}}else if(el.matches('[data-field="import-chart"]')){if(el.files?.[0])void importChart(el.files[0]);el.value='';}else if(el.matches('[data-setting]')){const key=el.dataset.setting;changeSetting(key,el.value);}}
function onInput(event){
  const el=event.target;
  if(el.id==='spectator-position'){updateSpectatorPosition(el.valueAsNumber,true);return;}
  if(el.matches('[data-lane-color]')){const lane=clamp(Number(el.dataset.laneColor)||0,0,3),colors=[...state.settings.laneColors];colors[lane]=safeHexColor(el.value,DEFAULT_SETTINGS.laneColors[lane]);state.settings={...state.settings,laneColors:colors,customLaneColors:true};saveSettings();const toggle=document.querySelector('[data-action="toggle-setting"][data-setting="customLaneColors"]');if(toggle){toggle.classList.add('enabled');toggle.setAttribute('aria-checked','true');}drawSkinPreview(document.querySelector('.rf-skin-preview'));return;}
  if(el.matches('[data-setting]')&&el.type==='color'){const key=el.dataset.setting;changeSetting(key,el.value,false);const label=el.parentElement?.querySelector('span');if(label)label.textContent=safeHexColor(el.value,DEFAULT_SETTINGS.skinAccent).toUpperCase();drawSkinPreview(document.querySelector('.rf-skin-preview'));return;}
  if(el.matches('#song-search')){state.searchQuery=el.value;const query=el.value.trim().toLowerCase();let visible=0;document.querySelectorAll('.lz-card[data-search]').forEach(card=>{const diff=document.getElementById('song-difficulty-filter')?.value||'all';const show=(!query||card.dataset.search.includes(query))&&(diff==='all'||card.dataset.difficulties.split(',').includes(diff));card.hidden=!show;if(show)visible++;});const count=document.getElementById('song-count');if(count)count.textContent=`${visible} song${visible===1?'':'s'}`;const empty=document.getElementById('song-search-empty');if(empty)empty.hidden=visible>0;return;}
  if(el.matches('[data-field="beat-offset"]')){const id=state.loader?.chart.chartId;setBeatOff(id,Number(el.value));const o=document.getElementById('beat-off-value');if(o)o.textContent=fmtMs(beatOff(id));return;}
  if(el.matches('[data-field="density"]')){state.density=Number(el.value);const out=document.getElementById('density-value');if(out)out.textContent=`${state.density.toFixed(2)}×`;}
  else if(el.matches('[data-field="confidence"]')){state.confidence=Number(el.value);const out=document.getElementById('confidence-value');if(out)out.textContent=state.confidence.toFixed(2);}
  else if(el.matches('[data-setting]')){const key=el.dataset.setting;if(el.type==='range'){changeSetting(key,Number(el.value),false);const out=document.getElementById(`setting-${key}-value`);if(out)out.textContent=fmtSetting(key,Number(el.value));const num=document.getElementById(`setting-${key}-num`);if(num)num.value=el.value;if(key==='noteScale'||key==='receptorScale')drawSkinPreview(document.querySelector('.rf-skin-preview'));}}
}
function onGlobalKeyDown(event){if(state.captureKey!==undefined&&state.captureKey!==null){event.preventDefault();const key=event.key.toLowerCase();if(key.length===1&&!state.settings.keys.some((x,i)=>x===key&&i!==state.captureKey)){const keys=[...state.settings.keys];keys[state.captureKey]=key;state.settings.keys=keys;state.captureKey=null;saveSettings();render();}else if(key==='escape'){state.captureKey=null;render();}return;}const target=event.target;if(state.screen==='editor'&&!(target instanceof HTMLInputElement)&&!(target instanceof HTMLSelectElement)&&!(target instanceof HTMLTextAreaElement)){if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();event.shiftKey?redoEdit():undoEdit();return;}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();redoEdit();return;}if(event.key==='Delete'||event.key==='Backspace'){if(selectedNote()){event.preventDefault();const n=selectedNote();commitChart({...state.chart,notes:state.chart.notes.filter(x=>x.id!==n.id)},'Note deleted');editorSelectedId=null;render();}return;}if(event.key==='ArrowLeft'){event.preventDefault();nudgeSelected(-beatMs(state.chart.metadata.bpm||120,editorSnap));return;}if(event.key==='ArrowRight'){event.preventDefault();nudgeSelected(beatMs(state.chart.metadata.bpm||120,editorSnap));return;}if(event.key==='ArrowUp'){event.preventDefault();nudgeSelected(0,-1);return;}if(event.key==='ArrowDown'){event.preventDefault();nudgeSelected(0,1);return;}}
  if(state.screen!=='game'||!game||event.repeat)return;
  if(event.key==='Escape'||(event.code==='Space'&&!(target instanceof HTMLButtonElement)&&!(target instanceof HTMLInputElement))){
    event.preventDefault();
    if(game.playback.phase==='paused')resumeGame();
    else pauseGame();
    return;
  }
  const key=event.key.toLowerCase(),position=game.settings.keys.indexOf(key);
  if(position<0||game.autoplay||game.pressed.has(key))return;
  const input=prepareLanePress(position,event),lane=input.lane;
  event.preventDefault();
  const alreadyHeld=isLaneHeld(lane);
  game.pressed.set(key,lane);
  if(!alreadyHeld)pressGameLane(input);
}
function pressGameLane({lane,note,now,position}){
  if(!game||game.finished||state.paused||lead.on||audio.paused||state.autoplayBlocked)return;
  for(const hold of game.activeHolds.values()){
    if(hold.lane!==lane)continue;
    const v3=manualV3Holds();
    const liftedAt=hold.awaitingRegrab?hold.lastHeldAt:v3?hold.releasedAt:null;
    if(!Number.isFinite(liftedAt))continue;
    if(now-liftedAt>HOLD_RELEASE_GRACE_MS){
      if(v3)breakHold(hold.note.id);
      continue;
    }
    if(v3)hold.heldSince=now;
    hold.awaitingRegrab=false;
    hold.lastHeldAt=now;
    hold.releasedAt=null;
    return;
  }
  recordGamePress(lane);
  if(note){
    registerHit(lane,now-note.timeMs,note,game.chart.generator?.engine==='rf-v3'?now:undefined);
    const held=game.activeHolds.get(note.id);
    if(held)held.position=position;
  }
}
window.addEventListener('keyup',event=>{
  if(state.screen!=='game'||!game)return;
  const key=event.key.toLowerCase();
  const lane=game.pressed.get(key);
  if(game.pressed.delete(key))releaseHoldsForLane(lane,event);
});
function suspendUnfocusedGameplay(){
  if(state.screen!=='game'||!game||game.finished)return;
  pauseGame();
  game.pressed.clear();
  game.pointerLanes.clear();
  game.pointerLaneById.clear();
  for(const pad of document.querySelectorAll('.touch-pad.down')){
    pad.classList.remove('down');
    delete pad.dataset.pid;
  }
}
window.addEventListener('blur',suspendUnfocusedGameplay);
window.addEventListener('pagehide',suspendUnfocusedGameplay);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendUnfocusedGameplay();});

function versionPage(){
  const updates=readLocal('rfv040-update-checks',true);
  const offline=edition.id==='web'&&'serviceWorker' in navigator;
  return `<div class="subpage account-page"><div class="page-heading"><div><h1>Version archive</h1><p>Rhythm Forge keeps your version choice and progress under your control.</p></div></div>
  <section class="panel account-panel"><h2>Current version ${escapeHtml(APP_VERSION||'')}</h2><p>Forge Universe · ${edition.label}</p>
    <p>Install music packs, manage local content and return to the Winter Forge expedition from Content Packs.</p>
    <button class="btn btn-secondary" type="button" data-action="navigate" data-screen="packs">Content Packs</button>
    <a class="btn btn-secondary" href="${RF_RELEASES_URL}" target="_blank" rel="noopener noreferrer">Browse published versions</a>
    <label class="account-checkbox"><input type="checkbox" data-update-checks ${updates?'checked':''}> Allow optional online release checks</label>
    <button class="btn btn-secondary" type="button" data-action="check-release" ${updates?'':'disabled'}>Check for a release</button>
    <p id="version-status" role="status">${escapeHtml(versionStatus)}</p>
    ${releaseInfo?`<div class="account-actions"><a class="btn btn-primary" href="${RF_RELEASES_URL}/tag/${encodeURIComponent(releaseInfo.tag)}" target="_blank" rel="noopener noreferrer">View ${escapeHtml(releaseInfo.tag)}</a><button class="btn btn-secondary" data-action="later-release">Remind me later</button><button class="btn btn-secondary" data-action="skip-release">Skip this version</button></div>`:''}
  </section><section class="panel account-panel"><h2>Offline access</h2>
    ${offline?'<button class="btn btn-primary" data-action="prepare-offline-web">Store this Web build offline</button>':'<p>This edition includes its game assets in the HTML file.</p>'}
    <p>Use Save Manager to export progress before changing browser, device, or game version.</p>
    <button class="btn btn-secondary" data-action="navigate" data-screen="saves">Save manager</button>
  </section></div>`;
}
async function checkRelease(){
  if(!readLocal('rfv040-update-checks',true))return;
  versionStatus='Checking published releases…';render();
  try{
    const response=await fetch('https://api.github.com/repos/TLongzuize/Rhythm-Forge/releases/latest',{signal:AbortSignal.timeout(6000)});
    if(!response.ok)throw Error('The release archive is temporarily unavailable.');
    const tag=(await response.json()).tag_name;
    if(typeof tag!=='string'||!/^v\d+\.\d+\.\d+$/.test(tag))throw Error('The release archive did not provide a supported version.');
    const parts=value=>value.replace(/^v/,'').split('-')[0].split('.').map(Number);
    const [actual,installed]=[parts(tag),parts(APP_VERSION)];
    const differences=actual.map((number,index)=>number-installed[index]);
    releaseInfo=differences.find(number=>number!==0)>0&&readLocal('rfv040-skip-release')!==tag?{tag}:null;
    versionStatus=releaseInfo?'A newer release is available.':'There is no newer available release.';
  }catch(error){versionStatus=error.message;}
  if(state.screen==='versions')render();
}
async function prepareOfflineWeb(){
  versionStatus='Preparing the offline Web build…';render();
  try{
    const registration=await navigator.serviceWorker.register('./rf-offline.js');
    if(registration.waiting)registration.waiting.postMessage('ACTIVATE_BUILD');
    if(registration.installing)registration.installing.addEventListener('statechange',()=>{
      if(registration.waiting)registration.waiting.postMessage('ACTIVATE_BUILD');
    });
    await withTimeout(navigator.serviceWorker.ready,45_000,'The browser could not finish storing the offline build.');
    if(!registration.active)throw Error('The offline build is still preparing.');
    versionStatus='This Web build is available offline in this browser.';
  }catch(error){versionStatus=error.message;}
  if(state.screen==='versions')render();
}
document.addEventListener('change',event=>{
  if(event.target.matches('[data-update-checks]')){
    writeLocal('rfv040-update-checks',event.target.checked);releaseInfo=null;render();
  }
});

function toggleSongFavorite(id){
  if(!libraryProjects().some(item=>item.id===id))return;
  const ids=new Set(state.settings.favoriteIds||[]);
  if(ids.has(id))ids.delete(id);else ids.add(id);
  changeSetting('favoriteIds',[...ids],false);
  render();
}
async function quickPracticeSong(id){
  const initial=libraryProjects().find(item=>item.id===id);
  if(!audioForProject(initial))return;
  const owner=accountId(),screen=state.screen;
  let project;
  try{project=await loadPlayableProject(initial);}
  catch(error){showToast(error.message);return;}
  if(owner!==accountId()||screen!==state.screen)return;
  const chart=project.charts.find(item=>item.metadata.difficulty===(state.diffFilter==='all'?state.settings.difficulty:state.diffFilter))||project.charts[0];
  if(!chart)return;
  loadProjectChart(project,chart);
  startGame(chart,true,null,{audioSrc:state.audioSrc,focusBounds:{start:0,end:Math.min(14_000,chart.metadata.audioDurationMs)},
    goal:{kind:'accuracy',target:state.account?.goals?.accuracy||92},adaptive:state.settings.adaptivePractice,title:'Practice · '+project.title});
}
async function relinkSongAudio(id,file){
  const owner=accountId(),project=state.projects.find(item=>item.id===id);
  if(!owner||!project||file.size>500*1024*1024||!file.type.startsWith('audio/')){
    showToast('Choose the original supported audio file.');return;
  }
  try{
    const hash=await hashGenerationAudio(file);
    if(owner!==accountId()||state.screen!=='library'||state.projects.find(item=>item.id===id)!==project)return;
    if(project.audioHash&&hash!==project.audioHash)throw Error('This file does not match the saved recording.');
    if(!project.audioHash&&file.name!==project.audioName)throw Error('This historical chart requires the original audio filename.');
    const stored=await saveProject({...project,audioBlob:file,audioHash:hash},true);
    if(stored&&state.screen==='library'&&accountId()===owner)render();
  }catch(error){if(accountId()===owner&&state.screen==='library')showToast(error.message);}
}

function playableLibrary(){
  return libraryProjects().filter(project=>project.charts?.length&&audioForProject(project));
}
function practiceStudioPage(){
  return practicePageMarkup({projects:playableLibrary(),setlist,setRun,goals:state.account?.goals,missSection:lastPractice?.bounds},escapeHtml);
}
function startWeakestPractice(){
  if(!lastPractice||state.screen==='results'&&state.result?.weakest!==lastPractice.bounds)return;
  const goal=state.account?.goals?.enabled?state.account.goals.accuracy:92;
  startGame(lastPractice.chart,true,null,{audioSrc:lastPractice.audio,
    focusBounds:lastPractice.bounds,rate:Math.min(1,state.settings.rate),goal:{kind:'accuracy',target:goal},adaptive:state.settings.adaptivePractice,
    title:'Weakest section · '+lastPractice.chart.metadata.title});
}
function moveSetlistSong(index){
  if(!Number.isInteger(index)||index<=0||index>=setlist.length)return;
  [setlist[index-1],setlist[index]]=[setlist[index],setlist[index-1]];render();
}
function startQuickSetlist(){
  const pool=playableLibrary().filter(project=>setlistDifficulties(project).length),queue=[];
  while(pool.length&&queue.length<3){
    const project=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
    const difficulties=setlistDifficulties(project);
    const difficulty=difficulties.includes(state.settings.difficulty)?state.settings.difficulty:difficulties[0];
    queue.push({id:project.id,title:project.title,difficulty});
  }
  startSetlist(queue);
}
function startSetlist(queue){
  if(!queue.length)return;
  setRun={id:newId(),owner:accountId(),queue:queue.map(item=>({...item})),index:0,results:[],finished:false};
  openSetlistSong();
}
async function openSetlistSong(){
  if(!setRun||setRun.owner!==accountId())return;
  const session=setRun,screen=state.screen;
  while(session.index<session.queue.length){
    const index=session.index, entry=session.queue[index];
    const candidate=playableLibrary().find(item=>item.id===entry.id);
    let reason=candidate?'Difficulty unavailable':'Content unavailable';
    if(setlistChart(candidate,entry.difficulty)){
      try{
        const project=await loadPlayableProject(candidate);
        if(session!==setRun||session.index!==index||state.screen!==screen)return;
        const chart=setlistChart(project,entry.difficulty);
        if(chart){
          loadProjectChart(project,chart);
          startGame(chart,true,null,{setlist:session.id,title:`Setlist ${index+1}/${session.queue.length} · ${project.title}`});
          return;
        }
      }catch(error){reason=error.message;}
    }
    if(session!==setRun||session.index!==index||state.screen!==screen)return;
    session.results[index]={title:entry.title,skipped:true,reason};
    session.index++;
  }
  setRun.finished=true;
  if(state.screen==='practice')render();
  else route('practice');
}
function advanceSetlist(skip=false){
  if(!setRun||setRun.finished||setRun.owner!==accountId())return;
  if(skip){
    setRun.results[setRun.index]={title:setRun.queue[setRun.index].title,skipped:true};
    if(state.screen==='game'){stopGameplayPlayback();state.screen='practice';}
  }
  setRun.index++;
  openSetlistSong();
}
function drawRivalDelta(ctx,w,h,current,now){
  const rival=game.rival;
  if(now-rival.lastUpdate>=250){
    rival.lastUpdate=now;
    let changed=false;
    while(rival.events[rival.cursor]?.expectedTimeMs<=current){
      const judgement=rival.events[rival.cursor++].judgement;
      rival.sequence.push(judgement);
      rival.counts[judgement]=(rival.counts[judgement]||0)+1;
      rival.combo=['bad','miss'].includes(judgement)?0:rival.combo+1;
      rival.maxCombo=Math.max(rival.maxCombo,rival.combo);changed=true;
    }
    if(changed){
      rival.last=rival.recordScore(rival.counts,rival.sequence,rival.maxCombo);
    }
  }
  if(!rival.last)return;
  const score=game.score-rival.last.score,accuracy=scoreAccuracyFor(game.counts)-rival.last.accuracyRatio*100,combo=game.combo-rival.combo;
  const change=number=>(number>=0?'+':'')+number;
  ctx.save();ctx.font='600 11px Orbitron, system-ui';ctx.textAlign='right';ctx.fillStyle=score>=0?'#9ef2d7':'#ffc2ab';
  ctx.fillText(`PB ${change(score)} · ${change(+accuracy.toFixed(1))}% · ${change(combo)}x`,w-16,h-18);ctx.restore();
}
document.addEventListener('submit',event=>{
  const form=event.target;
  if(!form.matches('form[data-practice-form]'))return;
  event.preventDefault();
  const data=new FormData(form),kind=form.dataset.practiceForm;
  if(kind==='trainer'){
    const chart=createTrainerChart(Object.fromEntries(data));
    if(trainingObjectUrl)URL.revokeObjectURL(trainingObjectUrl);
    trainingObjectUrl=URL.createObjectURL(trainerMetronome(chart,data.has('metronome')));
    startGame(chart,true,null,{audioSrc:trainingObjectUrl,trainer:true,rate:clamp(Number(data.get('rate'))||1,.5,1.5),
      adaptive:data.has('adaptive'),goal:{kind:data.get('goalKind'),target:Number(data.get('goal'))},title:chart.metadata.title});
  }else if(kind==='setlist'){
    const project=playableLibrary().find(item=>item.id===data.get('project'));
    const difficulty=data.get('difficulty');
    if(!setlistChart(project,difficulty)){showToast('Choose a difficulty available for this song.');return;}
    if(setlist.length<16){setlist.push({id:project.id,title:project.title,difficulty});render();}
  }else if(kind==='goal'&&state.account){
    const goals={enabled:data.has('enabled'),accuracy:clamp(Number(data.get('accuracy'))||92,55,100),combo:clamp(Number(data.get('combo'))||40,5,5000)};
    void withAccountOperation(async db=>{
      state.account=await updateRfAccount(db,accountId(),{goals});
      if(state.screen==='practice')render();
    });
  }
});

function currentWinterProgress(){
  return winterState(state.account?.seasonal,state.account?.ledger||[]);
}
function winterEventPage(){
  if(!winterCampaignAvailable()){
    const complete=currentWinterProgress().complete;
    return `<div class="winter-page"><section class="winter-panel">
      <h1 data-event-logo="${WINTER_EVENT.id}">WINTER FORGE 2026</h1><p>${edition.winterCampaign?"This pack is disabled. Enable it from Content Packs.":winterLiteNotice}</p>
      <p>Winter Forge progress travels with your RF-USP backup.</p>
      <div class="winter-actions">
        <button class="btn btn-primary" data-action="navigate" data-screen="packs">Content Packs</button>
        <button class="btn btn-secondary" data-action="navigate" data-screen="library">Song select</button>
        <button class="btn btn-secondary" data-action="navigate" data-screen="saves">Save manager</button>
        ${complete?'<button class="btn btn-secondary" data-action="winter-postcard">Save Winter Postcard</button>':''}
      </div></section></div>`;
  }
  return winterMarkup({progress:{...currentWinterProgress(),mapSeen:true},panel:winterView.panel,chapter:winterView.chapter,
    difficulty:winterView.difficulty,equipped:state.account?.winterEquipped,music:winterView.music,status:winterView.status,
    plays:state.localPlays,surveyWeek:winterView.surveyWeek,currentWeek:winterSurveyWeek(),effects:winterView.effects},escapeHtml);
}
function showWinterIntro(force=false){
  if(!winterCampaignAvailable()||(!force&&(readLocal('rfv040-winter-intro')||state.settings.reducedMotion||state.settings.winterCinematic===false)))return;
  if(document.getElementById('winter-intro'))return;
  const host=document.createElement('div');
  host.id='winter-intro';host.className='winter-intro-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.setAttribute('aria-label','The Lost Aurora introduction');host.innerHTML=winterIntroMarkup();
  document.body.append(host);setupLocalDialog(host,dismissWinterIntro);host.querySelector('button')?.focus();
}
function dismissWinterIntro(){
  clearLocalDialog(document.getElementById('winter-intro'));
  writeLocal('rfv040-winter-intro',true);
}
function showWinterEnding(){
  if(state.settings.reducedMotion||state.settings.winterCinematic===false)return;
  const host=document.createElement('div');
  host.id='winter-intro';host.className='winter-intro-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.setAttribute('aria-label','Aurora Symphony ending');
  const progress=currentWinterProgress();
  const bothRoutes=progress.stages['echo-route']?.cleared&&progress.stages['crystal-route']?.cleared;
  host.innerHTML=`<section class="winter-intro-card" style="--winter-art:url('${winterAsset('expedition.jpg')}')">
    <p class="winter-period">AURORA SYMPHONY</p><h1>${bothRoutes?'Two rhythms, one square':'The lights are home'}</h1>
    <p>The Aurora Core shines again. Your final concert is recorded in the Seasonal Passport.</p>
    ${bothRoutes?`<p>Mira · “The Echo route left room between the beats. The Crystal route filled it. We needed both to bring this song home.”</p>
      <p>Frost Warden · “Leave the second lantern lit. I’m staying for the encore.”</p>`:''}
    <div class="winter-actions"><button class="btn btn-primary" data-action="winter-postcard">Save Winter Postcard</button>
    ${bothRoutes?'<button class="btn btn-secondary" data-action="winter-ending-encore">Open encore</button>':''}
    <button class="btn btn-secondary" data-action="dismiss-winter">Continue</button></div></section>`;
  document.body.append(host);setupLocalDialog(host,dismissWinterIntro);host.querySelector('button')?.focus();
}
function closeWinterDialogue(){clearLocalDialog(document.getElementById('winter-dialogue'));}
function showWinterDialogue(stage, scene=stage||WINTER_EVENT.chapters.find(item=>item.id===winterView.chapter)){
  if(document.getElementById('winter-dialogue'))return;
  const progress=currentWinterProgress();
  if(!scene||stage&&!winterStageUnlocked(stage,progress))return;
  const dialogue=winterStoryLines(scene,progress);
  if(!dialogue.length)return;
  const host=document.createElement('div');
  host.id='winter-dialogue';host.className='winter-intro-host';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.setAttribute('aria-label',scene.title||scene.name);
  host.innerHTML=winterDialogueMarkup({title:scene.title||scene.name,dialogue,stage},escapeHtml);
  document.body.append(host);setupLocalDialog(host,closeWinterDialogue);host.querySelector('button')?.focus();
}
function playWinterStage(id, options={}){
  if(!winterCampaignAvailable())return;
  const stage=findWinterStage(id),progress=currentWinterProgress(),difficulty=options.difficulty||winterView.difficulty;
  const rehearsal=options.bossTraining&&stage?.bossRound&&progress.core[2];
  if(!stage||(!rehearsal&&!winterStageUnlocked(stage,progress))||(stage.minimumDifficulty&&difficulty==='easy'))return;
  const chartDifficulty=rehearsal&&options.at==null?'normal':difficulty;
  let chart=WINTER_CHARTS[stage.track]?.[chartDifficulty];
  const track=WINTER_TRACKS.find(item=>item.id===stage.track);
  if(!chart||!track){showToast('The recording or chart is not available in this build.');return;}
  if(rehearsal){
    const landmarks=createWinterBoss(chart,chart.notes.length,stage.bossRound);
    const anchor=options.at??(stage.bossRound===1?landmarks.chord?.at:stage.bossRound===2?landmarks.tail?.endTimeMs:landmarks.rest?.hit)??landmarks.start;
    const start=Math.max(0,anchor-6000),end=Math.min(chart.metadata.audioDurationMs,anchor+14000);
    const section=chart.notes.filter(note=>note.timeMs>=start&&note.timeMs<end&&(!note.endTimeMs||note.endTimeMs<end));
    const simplified=section.filter((note,index)=>index%2===0||note.type==='hold'||note.timeMs===anchor||
      section[index-1]?.timeMs===note.timeMs||section[index+1]?.timeMs===note.timeMs);
    chart={...chart,chartId:chart.chartId+'-rehearsal-'+Math.round(start),notes:simplified};
    options={...options,focusBounds:{start,end},rate:.7,bossReferenceChart:WINTER_CHARTS[stage.track][chartDifficulty]};
  }
  stopWinterPreview();
  startGame(chart,true,null,{...options,audioSrc:winterAsset(track.file),eventStage:stage,
    title:rehearsal?'Rehearsal · '+stage.title:stage.title,artist:track.artist||'Kevin MacLeod',
    surveyWeek:stage.survey?winterView.surveyWeek:undefined,showLyrics:winterView.music.lyrics&&!!WINTER_MUSIC_GUIDE[track.id]?.lyrics});
}

function showWinterSideScene(id){
  const lines={'village-wassail':['Mira','I learned every door’s rhythm delivering lanterns. The choir knows them all now.'],
    bellows:['Tavi','My first machine only worked if I kept one pedal down. Thanks for holding this one.'],
    'shrine-bells':['Frost Warden','I kept the warm bell apart from the others. Its sound helps me remember the square.']};
  if(lines[id]&&currentWinterProgress().stages[id]?.cleared)showWinterDialogue(undefined,{title:'After the side challenge',dialogue:[lines[id]]});
}
function showWinterFailureHint(id){
  const setbacks=winterBossJournal(state.localPlays).find(item=>item.id===id)?.failures||0;
  const lines={
    'warden-armor':['Wait for the marked chord. Play the whole group together to crack my armor.', 'Listen for the silence just before the counterattack. Keep your hands ready for the next note.', 'Your hits do less damage during an attack. Use the exposed beats that follow.'],
    'warden-blizzard':['A long note has two ends. Release on the tail to expose the weak point.', 'Sixteen clean hits in a row will recover some HP. Start a new streak after a mistake.', 'Read the HUD when the whiteout rolls in. The warning arrives before the damage window.'],
    'warden-overdrive':['Guard your combo through the chorus. A broken phrase repairs my armor.', 'When you see the old lullaby cue, take the opening. Hold the phrase that follows.', 'The core rebuilds more armor during an attack. Train that section from your HP chart.'],
  };
  if(!setbacks||!lines[id])return;
  showWinterDialogue(undefined,{title:'The Warden’s advice',dialogue:lines[id].slice(0,Math.min(setbacks,lines[id].length)).map(line=>['Frost Warden',line])});
}
function closeWinterTransition(){clearTimeout(winterTransitionTimer);clearLocalDialog(document.getElementById('winter-round-transition'));}
function showWinterVictory(){
  const host=document.createElement('div');
  host.id='winter-round-transition';host.className='winter-intro-host winter-victory-host';
  host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Frost Warden defeated');
  host.innerHTML=`<section class="winter-intro-card winter-victory" style="--winter-art:url('${winterAsset('frost-warden.jpg')}')">
    <div class="winter-victory-fragments" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <p class="winter-period">AURORA OVERDRIVE</p><h2>The core is free</h2>
    <p>Frost Warden · “Open the gate. I want to hear the village.”</p>
    <button class="btn btn-primary" id="winter-victory-continue">See results</button></section>`;
  const finish=()=>{
    closeWinterTransition();
    if(state.screen==='results')render();
  };
  document.body.append(host);setupLocalDialog(host,finish);
  host.querySelector('button').addEventListener('click',finish);
  host.querySelector('button').focus();
  winterTransitionTimer=setTimeout(finish,preferredReducedMotion.matches||state.settings.reducedMotion?1150:3300);
}
function showWinterTransition(result){
  if(result.practice||result.bossRematch||state.settings.reducedMotion||winterView.effects.cinematic===false)return;
  closeWinterTransition();
  const host=document.createElement('div');host.id='winter-round-transition';host.className='winter-intro-host';host.setAttribute('role','dialog');
  host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Warden armor cracked');
  host.innerHTML=`<section class="winter-intro-card winter-round-crack" style="--winter-art:url('${winterAsset('frost-warden.jpg')}')"><h2>Armor cracked</h2>
    <p>Frost Warden · “The core is trying to pull me back. Stay with the next song.”</p><button class="btn btn-secondary" data-action="winter-skip-transition">Skip transition</button></section>`;
  document.body.append(host);setupLocalDialog(host,closeWinterTransition);host.querySelector('button')?.focus();
  winterTransitionTimer=setTimeout(closeWinterTransition,2600);
}
function advanceWinterRound(){
  const result=state.result,round=WINTER_BOSS_IDS.indexOf(result?.eventStageId);
  if(state.screen!=='results'||!result.eventCleared||round<0||round>=2)return;
  const next=WINTER_BOSS_IDS[round+1];
  closeWinterTransition();
  if(result.bossRun)playWinterStage(next,{bossRun:result.bossRun,difficulty:result.difficulty,bossStartHp:Math.min(1,result.bossPlayerHp+.12)});
  else showWinterDialogue(findWinterStage(next));
}
function practiceWinterHit(at){if(Number.isFinite(at)&&state.result)playWinterStage(state.result.eventStageId,{bossTraining:true,at,difficulty:state.result.difficulty});}
function winterResultMarkup(result){
  const stage=findWinterStage(result.eventStageId);
  if(result.practice)return '<p>Rehearsal ended. Expedition clears and Gauntlet scores come from full songs.</p>';
  const status=result.eventCleared?'Expedition objective cleared':result.eventCleared===false?'Expedition objective outstanding':'Checking expedition progress';
  if(!stage?.bossRound)return `<p>${status}</p>`;
  const next=WINTER_EVENT.chapters.at(-1).stages.find(item=>item.after===stage.id&&item.bossRound);
  const playerHP=Math.ceil((result.bossPlayerHp||0)*100),armor=Math.ceil((result.bossHp||0)*100);
  const detail=playerHP===0?'The Warden depleted your HP.':armor>0?'Some of the Warden’s armor held.':`You survived with ${playerHP}% HP.`;
  const hits=(result.bossTrail||[]).slice().sort((a,b)=>a.at-b.at);
  const duration=WINTER_CHARTS[stage.track]?.[result.difficulty]?.metadata.audioDurationMs||1;
  return `<section class="winter-boss-result"><h3>${status}</h3><p>${detail} Warden armor ${armor}% · Hits taken ${result.bossHitsTaken||0}</p>
    ${result.bossRematch?`<p>Rematch goal · ${result.bossRematch==='health'?'Finish at 90% HP or higher':'Finish with full combo'}.</p>`:''}
    ${hits.length?`<details open><summary>HP loss by attack</summary><div class="winter-hp-timeline" aria-hidden="true">${hits.map(hit=>
      `<i style="--position:${clamp(hit.at/duration,0,1)*100}%;--hp:${clamp(hit.hp,0,1)*100}%"></i>`).join('')}</div>
      <ol class="winter-hp-chart">${hits.map(hit=>
      `<li><span>${formatDuration(hit.at)} · ${hit.cause}</span><meter min="0" max="1" value="${hit.hp}" aria-label="Health after attack"></meter>
      <button class="btn btn-secondary" data-action="winter-practice-hit" data-at="${hit.at}">Practice</button></li>`).join('')}</ol></details>`:''}
    ${result.eventCleared===false&&!result.practice?`<button class="btn btn-secondary" data-action="winter-failure-hint" data-id="${stage.id}">Read Warden’s advice</button>`:''}
    ${next&&result.eventCleared&&!result.bossRematch?`<button class="btn btn-primary" data-action="winter-advance">Continue to round ${next.bossRound}${result.bossRun?' · '+Math.min(100, playerHP+12)+'% HP':''}</button>`:''}</section>`;
}
function winterArtShade(notes,density,time,round){
  const radius=1900;
  let peak=0;
  for(let i=firstNoteIndexAt(time-radius,notes);i<notes.length&&notes[i].timeMs<time+radius;i++){
    const distance=Math.abs(notes[i].timeMs-time)/radius;
    const blend=(1-distance)**2*(1+2*distance);
    peak=Math.max(peak,blend*clamp((density.get(notes[i].id)||0)/12,.55,1));
  }
  return (round?.55:.46)+peak*(round?.34:.38);
}
function renderWinterBoss(time,session){
  const phase=winterBossPhase(session.eventBoss,time);
  const host=document.getElementById('winter-boss-hud'),bar=document.getElementById('winter-boss-health');
  if(!host||!bar)return;
  const pressureChanged=host.dataset.pressure!==phase.pressure;
  if(host.dataset.phase!==String(phase.phase)||pressureChanged){
    host.dataset.phase=phase.phase;
    host.dataset.pressure=phase.pressure;
    if(pressureChanged&&phase.pressure==='warning'&&!state.paused&&session.bossEffects.cue!==false)playWinterAlarm(session.settings.sfx);
  }
  const label=document.getElementById('winter-phase');
  const control=wardenControl(time);
  const message=phase.phase!==3&&time<=session.eventBoss.messageUntil&&time>=0?session.eventBoss.message:'';
  const promptText=control?(control.start>time?control.name+' incoming':control.name+' active'):
    session.bossEffects.warnings===false?phase.name:message||phase.mechanic||
    (phase.pressure==='warning'?'Attack incoming':phase.pressure==='attack'?
      (!preferredReducedMotion.matches&&winterInterference(session.eventBoss,phase.pressure,session.settings,session.bossEffects)?
        session.eventBoss.round===3&&session.eventBoss.difficulty==='easy'?'Aurora surge · Watch the hit line':WINTER_ATTACK_NAMES[session.eventBoss.round-1]:'Warden attacking'):phase.name);
  if(label.textContent!==promptText)label.textContent=promptText;
  if(bar.value!==session.bossHp)bar.value=session.bossHp;
  return phase;
}
function playWinterAlarm(volume){
  if(!volume||!latCtx||latCtx.state!=='running')return;
  const start=latCtx.currentTime,osc=latCtx.createOscillator(),gain=latCtx.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(580,start);osc.frequency.setValueAtTime(405,start+.09);
  gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(Math.min(.05,volume*.06),start+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,start+.2);
  osc.connect(gain).connect(latCtx.destination);osc.start(start);osc.stop(start+.2);
}
async function changeWinterAccount(mode,id){
  const owner=accountId();
  if(!owner){showToast('Local storage is required to save Winter Forge progress.');return;}
  try{
    const db=await openDb();
    const updated=await updateRfAccount(db,owner,account=>{
      if(mode==='craft')return {ledger:craftWinterCosmetic(account,id)};
      if(mode==='secret')return {ledger:discoverWinterSnowflake(account,id)};
      if(mode==='rescue'||mode==='clue')return {seasonal:winterStoryChange(account,mode,id)};
      const item=WINTER_COSMETICS.find(entry=>entry.id===id);
      if(!item||!winterState(account.seasonal,account.ledger).unlocked.has(id))throw Error('This item is not in your collection.');
      return {winterEquipped:{...account.winterEquipped,[item.slot]:item.id},
        ...(item.slot==='title'?{title:item.name}:item.slot==='avatar'?{avatar:item.style}:{}),
        ...(item.slot==='noteSkin'||item.slot==='receptorSkin'?{settings:{[item.slot]:item.style,skinAccent:item.color}}:{})};
    });
    if(accountId()!==owner)return;
    state.account=updated;
    state.settings=loadSettings({...updated.settings,...readLocal('rfv040-device:'+owner,{})});
    winterView.status=mode==='rescue'?'Your choice was recorded in the journal.':mode==='clue'?WINTER_CLUES[id].text:
      mode==='craft'?'Cosmetic crafted.':mode==='secret'?'Snowflake logged in the expedition.':'Cosmetic equipped.';
  }catch(error){winterView.status=error.message;}
  if(state.screen==='winter')render();
}
function stopWinterPreview(){
  if(!winterPreview)return;
  clearTimeout(winterPreview.timer);
  winterPreview=null;
  previewAudio.pause();
}
async function playWinterPreview(id){
  if(!winterCampaignAvailable())return;
  const track=WINTER_TRACKS.find(item=>item.id===id);
  if(!track||!winterTrackAvailable(track,currentWinterProgress()))return;
  if(winterPreview?.id===id){stopWinterPreview();resumeMenuMusic();return;}
  stopSongPreview();pauseWinterMusic();pauseMenuBgm();
  const current={id,timer:0};winterPreview=current;
  previewAudio.src=winterAsset(track.file);
  previewAudio.volume=state.settings.volume*.82;
  const seekPreview=()=>{if(winterPreview===current)previewAudio.currentTime=WINTER_MUSIC_GUIDE[id]?.preview??6;};
  previewAudio.addEventListener('loadedmetadata',seekPreview,{once:true});
  try {
    await previewAudio.play();
    if(winterPreview!==current)return;
    current.timer=setTimeout(()=>{stopWinterPreview();resumeMenuMusic();},12000);
  }catch{if(winterPreview===current){stopWinterPreview();resumeMenuMusic();}}
  finally{previewAudio.removeEventListener('loadedmetadata',seekPreview);}
}
function winterMenuPlaying(){
  return winterCampaignAvailable()&&winterView.music.enabled&&menuMusicAllowed();
}
function pauseWinterMusic(){winterMix++;winterAudio.pause();}
async function syncWinterMusic(){
  if(!winterMenuPlaying())return;
  pauseMenuBgm();
  const track=WINTER_TRACKS[winterView.music.index],source=winterAsset(track.file);
  const target=winterView.music.muted?0:winterView.music.volume;
  const sameTrack=winterAudio.src===new URL(source,location.href).href;
  if(sameTrack&&!winterAudio.paused&&winterAudio.volume===target){winterMix++;return;}
  const mix=++winterMix;
  if(!sameTrack){
    winterAudio.pause();winterAudio.src=source;winterAudio.volume=0;
  }
  try{if(winterAudio.paused)await winterAudio.play();}catch{return;}
  const from=winterAudio.volume,began=performance.now();
  const fade=now=>{
    if(winterMix!==mix||!winterMenuPlaying())return;
    const ratio=clamp((now-began)/350,0,1);
    winterAudio.volume=from+(target-from)*ratio;
    if(ratio<1)requestAnimationFrame(fade);
  };
  requestAnimationFrame(fade);
}
function changeWinterMusic(key,value){
  const music=winterView.music;
  music[key]=key==='index'?(value+WINTER_TRACKS.length)%WINTER_TRACKS.length:value;
  writeLocal('rfv040-winter-music:'+accountId(),music);
  resumeMenuMusic();
  if(state.screen==='winter'&&key!=='volume')render();
}
function stepWinterMusic(step){
  const progress=currentWinterProgress(),count=winterMusicOrder.length;
  let position=winterMusicOrder.indexOf(winterView.music.index);
  do{position=(position+step+count)%count;}while(!winterTrackAvailable(WINTER_TRACKS[winterMusicOrder[position]],progress));
  changeWinterMusic('index',winterMusicOrder[position]);
}
winterAudio.addEventListener('ended',()=>{if(winterMenuPlaying())stepWinterMusic(1);});
winterAudio.addEventListener('timeupdate',()=>{
  const out=document.getElementById('winter-music-lyrics'),id=WINTER_TRACKS[winterView.music.index]?.id;
  if(out&&WINTER_MUSIC_GUIDE[id]?.lyrics)out.textContent=winterLyricAt(id,winterAudio.currentTime);
});
document.addEventListener('change',event=>{
  const element=event.target,key=element.dataset.winterSetting;
  if(key==='difficulty'&&DIFFICULTIES.includes(element.value)){winterView.difficulty=element.value;render();}
  if(key==='track')changeWinterMusic('index',Number(element.value));
  if(key==='volume')changeWinterMusic('volume',clamp(Number(element.value),0,1));
  if(key==='mute')changeWinterMusic('muted',element.checked);
  if(key==='lyrics')changeWinterMusic('lyrics',element.checked);
  if(key==='survey-week'){winterView.surveyWeek=clamp(Math.floor(Number(element.value)||1)-1,0,winterSurveyWeek());render();}
  if(['warnings','edge','interference','cue','cinematic','strength'].includes(key)){
    winterView.effects={...winterView.effects,[key]:key==='strength'?clamp(Number(element.value),0,1):element.checked};
    writeLocal('rfv040-winter-fx:'+accountId(),winterView.effects);
  }
});
function showWinterPostcardOptions(){
  if(!currentWinterProgress().complete||document.getElementById('winter-postcard-options'))return;
  if(document.getElementById('winter-intro'))dismissWinterIntro();
  const progress=currentWinterProgress(),characters=[['mira','Mira'],['tavi','Tavi']];
  if(progress.core[3])characters.push(['warden','Frost Warden']);
  const host=document.createElement('div');host.className='winter-intro-host';host.id='winter-postcard-options';
  host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Winter Postcard');
  host.innerHTML=`<form class="panel account-panel winter-postcard-form"><h2>Winter Postcard</h2>
    ${winterCampaignAvailable()?`<label>Scene<select name="scene"><option value="expedition.jpg">Festival map</option>${progress.core[3]?'<option value="frost-warden.jpg">Aurora Summit</option>':''}</select></label>`:''}
    <label>Character<select name="character">${characters.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
    <label>Song<select name="song"><option value="">Hide song</option>${Object.keys(progress.stages).map(findWinterStage).filter(Boolean)
      .map(stage=>`<option value="${stage.id}">${escapeHtml(WINTER_TRACKS.find(track=>track.id===stage.track)?.title||stage.title)}</option>`).join('')}</select></label>
    <label><input type="checkbox" name="attempts"> Show attempts before first clear</label>
    <div class="winter-actions"><button class="btn btn-primary" type="submit">Download PNG</button><button class="btn btn-secondary" type="button">Cancel</button></div></form>`;
  const close=()=>clearLocalDialog(host);
  host.querySelector('[type=button]').addEventListener('click',close);
  host.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    const options=new FormData(event.target);close();void exportWinterCard(true,Object.fromEntries(options));
  });
  document.body.append(host);setupLocalDialog(host,close);host.querySelector('select').focus();
}
async function exportWinterCard(postcard,options={}){
  const account=state.account;
  const plays=state.localPlays,libraryCount=state.projects.length,progress=currentWinterProgress();
  if(postcard&&!progress.complete)return;
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
  const ctx=canvas.getContext('2d');
  if(!ctx){showToast('Image export is unavailable.');return;}
  const shade=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  if(winterCampaignAvailable()){
    const image=new Image();
    image.src=winterAsset(postcard&&options.scene==='frost-warden.jpg'?'frost-warden.jpg':'expedition.jpg');
    try{await image.decode();}catch{showToast('Winter artwork could not be loaded.');return;}
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    shade.addColorStop(0,'rgba(9,13,34,.93)');shade.addColorStop(1,'rgba(9,13,34,.1)');
  }else{
    shade.addColorStop(0,'#10162d');shade.addColorStop(.62,'#202449');shade.addColorStop(1,'#254a55');
  }
  ctx.fillStyle=shade;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#c4dfff';ctx.font='700 26px system-ui';ctx.fillText(postcard?'WINTER FORGE 2026':'RHYTHM FORGE PROFILE',78,108);
  ctx.fillStyle='#fff';ctx.font='800 66px system-ui';ctx.fillText(postcard?'The Lost Aurora':account?.displayName||'Local player',78,220,890);
  ctx.font='600 34px system-ui';ctx.fillText([account?.avatar,account?.username].filter(Boolean).join(' '),78,298,850);
  if(postcard){
    const character={mira:['Mira','✦','#ffe2a2'],tavi:['Tavi','⚙','#ffbc8b'],warden:['Frost Warden','❄','#b8e9ff']}[options.character];
    if(character){
      const [name,sigil,color]=character;
      ctx.fillStyle='#172644';
      ctx.beginPath();ctx.arc(103,348,27,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=color;ctx.font='600 32px system-ui';ctx.textAlign='center';ctx.fillText(sigil,103,359);ctx.textAlign='start';
      ctx.font='600 34px system-ui';ctx.fillText(name,146,360);
      ctx.fillStyle='#fff';
    }else ctx.fillText('Aurora Guardian',78,360);
    const stage=options.song&&findWinterStage(options.song);
    if(stage&&progress.stages[stage.id]?.cleared){
      const track=WINTER_TRACKS.find(item=>item.id===stage.track);
      ctx.fillText(track?.title||stage.title,78,534,940);
      if(options.attempts){
        const first=progress.stages[stage.id].date;
        const attempts=plays.filter(play=>play.eventStageId===stage.id&&!play.practice&&play.completedAt<=first).length;
        if(attempts)ctx.fillText(attempts+' '+(attempts===1?'attempt':'attempts')+' to first clear',78,582,940);
      }
    }
  }
  if(!postcard&&account?.title){ctx.font='600 30px system-ui';ctx.fillText(account.title,78,359,940);}
  if(account?.privacy?.shareStats){
    const progression=deriveForgeProgression(plays,account.ledger||[],libraryCount);
    ctx.fillText('Level '+progression.level+'  ·  '+progression.totalRp.toFixed(2)+' RP',78,425,940);
  }
  saveShareImage(canvas,postcard?'winter-postcard.png':'rhythm-forge-profile.png');
}
function saveShareImage(canvas,filename){
  canvas.toBlob(blob=>{
    if(!blob){showToast('The image could not be exported.');return;}
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=filename;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  },'image/png');
}
async function exportPerformanceCard(){
  const result=state.result;
  if(state.screen!=='results'||!result||result.autoplay)return;
  const player=state.account?.guest?'Guest':state.account?.displayName||state.account?.username||'Guest';
  const title=resultTitle(result);
  const winter=usesWinterTheme()||!!result.eventStageId;
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=630;
  const ctx=canvas.getContext('2d');
  if(!ctx){showToast('Image export is unavailable.');return;}
  const font="Nunito, system-ui";
  try{await document.fonts.load(`800 58px ${font}`);}catch{}
  const backdrop=ctx.createLinearGradient(0,0,1200,630);
  backdrop.addColorStop(0,winter?'#163d44':'#501a46');backdrop.addColorStop(1,'#12152a');
  ctx.fillStyle=backdrop;ctx.fillRect(0,0,1200,630);
  ctx.fillStyle=winter?'#97eed7':'#ffa4d6';ctx.fillRect(0,0,1200,8);
  const write=(value,x,y,size,weight=700,color='#fff',width=1030)=>{
    ctx.fillStyle=color;ctx.font=`${weight} ${size}px ${font}`;ctx.fillText(value,x,y,width);
  };
  write('RHYTHM FORGE  /  PERFORMANCE',74,82,26,800,'#d4d5f0');
  write(title||'Play result',74,171,58,900);
  write(`${player} · ${result.difficulty} · ${result.ranked?'Ranked':'Unranked'}`,74,225,29,700,'#ccd3ec');
  const cells=[['Score',result.score.toLocaleString()],['Accuracy',result.accuracy.toFixed(2)+'%'],
    ['Combo',result.maxCombo+'x'],['Grade',result.grade],['Play RP',result.ranked&&Number.isFinite(result.rp)?result.rp.toFixed(2):'—']];
  cells.forEach(([name,value],index)=>{
    const x=74+index*211;
    ctx.fillStyle='#ffffff12';ctx.fillRect(x,272,197,117);
    write(name,x+16,308,22,700,'#ccd3ec');write(value,x+16,359,40,900,'#fff',166);
  });
  JUDGEMENT_TIERS.forEach((tier,index)=>{
    const x=74+index*149;
    write(tier.label,x,461,17,800,'#ccd3ec',142);
    write(String(result.judgements?.[tier.key]||0),x,503,28);
  });
  const timing=result.performance?.timing?.overall;
  if(timing?.sampleSize>=5)write(`Mean hit error ${timing.meanMs>0?'+':''}${timing.meanMs} ms · ${timing.sampleSize} inputs`,74,574,23,700,'#ccd3ec');
  saveShareImage(canvas,'rhythm-forge-performance.png');
}
function saveManagerPage(){
  return rfSaveMarkup({busy:!!saveUi.controller,status:saveUi.status,file:saveUi.file,encrypted:saveUi.encrypted,
    capabilities:rfSaveCapabilities(),preview:saveUi.preview,checkpoints:saveUi.checkpoints,account:state.account,packContent:resolveSavedPackContent(savePackReferences(),state.localPlays,state.bestResults,packCatalog,!packUi.storageError)},escapeHtml);
}
async function refreshSaveCheckpoints(){
  const owner=accountId();
  if(!owner)return;
  try{
    const checkpoints=await dbRequest('backups','readonly','getAll',undefined,owner);
    if(accountId()!==owner)return;
    saveUi.checkpoints=checkpoints.map(item=>({id:item.id,label:item.label,kind:item.kind,createdAt:item.createdAt,
      plays:item.records?.plays?.length||0,projects:item.records?.projects?.length||0})).sort((a,b)=>b.createdAt-a.createdAt);
    const list=document.getElementById('save-checkpoint-list');
    if(list)list.innerHTML=rfCheckpointMarkup(saveUi.checkpoints,escapeHtml,!!saveUi.controller);
  }catch(error){if(state.screen==='saves')saveUi.status=error.message;}
}
function launchSaveOperation(label,operation){
  if(saveUi.controller||switchingAccount)return;
  const controller=new AbortController();
  saveUi.controller=controller;saveUi.status=label;
  if(state.screen==='saves')render();
  void (async()=>{
    try{await operation(controller.signal);}
    catch(error){saveUi.status=controller.signal.aborted?'Operation cancelled.':error.message;}
    finally{
      saveUi.controller=null;
      if(state.screen==='saves')render();
      void refreshSaveCheckpoints();
    }
  })();
}
function deviceRfId(){
  const current=readLocal('rfv040-device-id');
  if(isAccountId(current))return current;
  const id=accountUuid();
  writeLocal('rfv040-device-id',id);
  return id;
}
async function chooseQuickSaveTarget(owner,name){
  if(!window.showSaveFilePicker)return null;
  const previous=saveUi.handles.get(owner)||state.account?.quickSaveFile;
  if(previous){
    const permission={mode:'readwrite'};
    if(await previous.queryPermission(permission)==='granted'||await previous.requestPermission(permission)==='granted')return previous;
    saveUi.handles.delete(owner);
  }
  return window.showSaveFilePicker({suggestedName:name,types:[{description:'Rhythm Forge save',accept:{'application/vnd.rhythm-forge.save':['.rfsave']}}]});
}
async function applyRfImport(preview,data,mode,signal){
  const owner=preview.incoming.account.id,db=await openDb();
  const actual=preview.local?await readRfStore(db,'accounts','get',owner):null;
  if(actual?.pin&&owner!==accountId()&&!await verifyLocalPin(String(data.get('pin')||''),actual.pin))throw Error('The target account PIN does not match.');
  signal.throwIfAborted();
  if(mode==='branch'){
    await saveRfCheckpoint(db,preview.incoming,'import branch','Imported branch');
    saveUi.status='The file was kept as a separate branch.';
  }else{
    const merge=mergeRfAccountSnapshots(preview.local,preview.incoming,{prefer:data.get('prefer')});
    if(merge.conflicts.some(conflict=>conflict.hard))throw Error('Resolve the record or economy conflict before merging these saves.');
    const account=await commitRfAccountSnapshot(db,merge.snapshot,preview.local,preview.local?'pre-merge':'pre-import');
    if(!readLocal('rfv040-device:'+owner))writeLocal('rfv040-device:'+owner,preview.incoming.device);
    await activateAccount(account);
    state.accounts=await readRfStore(db,'accounts','getAll');
    saveUi.status=preview.local?'Merge saved to the local account.':'Account imported and saved locally.';
  }
  saveUi.preview=null;saveUi.file=null;
}
function previewRecovery(id){
  if(dirtyProjectIds.size){saveUi.status='Save any open chart edits before restoring a checkpoint.';render();return;}
  launchSaveOperation('Reading checkpoint…',async signal=>{
    const owner=accountId(),db=await openDb();
    const backup=await dbRequest('backups','readonly','get',id,owner);
    if(!backup||backup.account.id!==owner||!backup.records)throw Error('The checkpoint is no longer available.');
    const previous=await readRfAccountSnapshot(db,owner);
    signal.throwIfAborted();
    saveUi.status='Checkpoint ready to restore.';
    showConfirmModal('Restore this checkpoint?', 'Its account data becomes active. Time Machine saves the current data before applying the checkpoint.', 'Restore checkpoint',()=>{
      launchSaveOperation('Restoring checkpoint…',async ()=>{
        const account=await commitRfAccountSnapshot(db,backup,previous,'pre-recovery');
        await activateAccount(account);
        saveUi.status='Checkpoint restored.';
      });
    });
  });
}
function onSaveSubmit(event){
  const form=event.target;
  if(!form.matches('form[data-save-form]'))return;
  event.preventDefault();
  const action=form.dataset.saveForm,data=new FormData(form),submitter=event.submitter?.value;
  const owner=accountId();
  if(action==='export'){
    const type=data.get('saveType'),password=String(data.get('password')||'');
    const confirm=String(data.get('confirmation')||'');
    if(!owner)return;
    if(password!==confirm){saveUi.status='The passwords do not match.';render();return;}
    const fallback='rhythm-forge-'+type+'.rfsave';
    launchSaveOperation('Preparing export…',async signal=>{
      const target=submitter==='quick'?await chooseQuickSaveTarget(owner,fallback):null;
      try{
        const db=await openDb(),snapshot=await readRfAccountSnapshot(db,owner);
        snapshot.device=readLocal('rfv040-device:'+owner,{});
        snapshot.contentPacks=savePackReferences();
        const file=await runRfSaveTask('export',snapshot,{saveType:type,includeMedia:data.has('includeMedia'),
          password:password||undefined,gameVersion:APP_VERSION,deviceId:deviceRfId()},signal);
        signal.throwIfAborted();
        if(target){
          const writable=await target.createWritable();
          try{await writable.write(file);signal.throwIfAborted();await writable.close();}
          catch(error){try{await writable.abort();}catch{}throw error;}
          saveUi.handles.set(owner,target);
          void updateRfAccount(db,owner,{quickSaveFile:target}).then(account=>{if(accountId()===owner)state.account=account;}).catch(()=>{});
          saveUi.status='Quick Save file written.';
        }else{
          const url=URL.createObjectURL(file),link=document.createElement('a');
          link.href=url;link.download=fallback;link.click();
          setTimeout(()=>URL.revokeObjectURL(url),1000);
          saveUi.status='Backup encoded. The browser has started the download.';
        }
      }catch(error){if(target)saveUi.handles.delete(owner);throw error;}
    });
  }else if(action==='inspect'){
    const file=saveUi.file;
    if(!file)return;
    saveUi.preview=null;
    launchSaveOperation('Validating file and account records…',async signal=>{
      const incoming=await runRfSaveTask('import',file,{password:String(data.get('password')||'')},signal);
      const packContent=resolveSavedPackContent(incoming.account.contentPacks,incoming.records.plays,incoming.records.results,packCatalog,!packUi.storageError);
      for(const ref of packContent){
        const message=savedPackContentMessage(ref);
        if(message)incoming.warnings.push(message);
      }
      const db=await openDb(),existing=await readRfStore(db,'accounts','get',incoming.account.id);
      const local=existing?await readRfAccountSnapshot(db,existing.id):null;
      if(local)local.device=readLocal('rfv040-device:'+existing.id,{});
      signal.throwIfAborted();
      saveUi.preview={incoming,local,merge:mergeRfAccountSnapshots(local,incoming),needsPin:!!existing?.pin&&existing.id!==owner};
      saveUi.status='Validation complete. Review the preview to continue.';
    });
  }else if(action==='commit'&&saveUi.preview){
    const preview=saveUi.preview;
    if(dirtyProjectIds.size&&preview.incoming.account.id===owner&&submitter!=='branch'){
      saveUi.status='Save any open chart edits before merging into this account.';render();return;
    }
    launchSaveOperation('Writing account data…',signal=>applyRfImport(preview,data,submitter,signal));
  }else if(action==='checkpoint'&&owner){
    launchSaveOperation('Saving checkpoint…',async signal=>{
      const db=await openDb(),snapshot=await readRfAccountSnapshot(db,owner);
      signal.throwIfAborted();
      await saveRfCheckpoint(db,snapshot,'manual',normalizeAccountText(data.get('label'),80)||'Manual checkpoint');
      saveUi.status='Checkpoint saved locally.';
    });
  }
}
document.addEventListener('submit',onSaveSubmit);
document.addEventListener('change',event=>{
  if(event.target.matches('[data-show-save-password]')){
    for(const input of event.target.form.querySelectorAll('input[name="password"],input[name="confirmation"]')){
      input.type=event.target.checked?'text':'password';
    }
  }
  if(event.target.matches('[data-save-file]')){
    const file=event.target.files?.[0];
    if(!file)return;
    saveUi.file=null;saveUi.preview=null;saveUi.encrypted=false;
    launchSaveOperation('Reading save format…',async signal=>{
      const header=await inspectRfSave(file);
      signal.throwIfAborted();
      saveUi.file=file;saveUi.encrypted=header.encrypted;
      saveUi.status=header.encrypted?'Password required to verify this file.':'File format recognized. Validate and preview to continue.';
    });
  }
});
function legacyPreferences(owner,device){
  if(readLocal('rfv040-device:'+owner)!==null)return;
  writeLocal('rfv040-device:'+owner,device);
  try{
    const engine=localStorage.getItem('rf-gen-engine');
    if(Object.hasOwn(GENERATOR_OPTIONS,engine))writeLocal('rfv040-engine:'+owner,engine);
    const keys=Array.from({length:localStorage.length},(_,index)=>localStorage.key(index));
    for(const key of keys){
      if(key?.startsWith('rf-off:'))localStorage.setItem('rfv040-off:'+owner+':'+key.slice(7),localStorage.getItem(key));
      if(key?.startsWith('rf-prev:'))localStorage.setItem('rfv040-prev:'+owner+':'+key.slice(8),localStorage.getItem(key));
    }
  }catch{}
}
async function legacyRecords(){
  const records=await readLegacyRfRecords();
  const projects=readLocal('rf-projects',[]);
  const results=readLocal('rf-results',{});
  if(Array.isArray(projects)){
    const byId=new Map(projects.filter(project=>typeof project?.id==='string').map(project=>[project.id,project]));
    for(const project of records.projects||[])byId.set(project.id,project);
    records.projects=[...byId.values()];
  }
  if(results&&typeof results==='object'){
    const byKey=new Map(Object.entries(results).filter(([,result])=>result?.chartId).map(([key,result])=>[key,{key,result}]));
    for(const result of records.results||[])byKey.set(result.key,result);
    records.results=[...byKey.values()];
  }
  return records;
}
function accountPage(){
  return accountMarkup({account:state.account,accounts:state.accounts,projects:state.projects,plays:state.localPlays,
    results:state.bestResults,skills:state.playerProfile,
    progression:state.account?deriveForgeProgression(state.localPlays,state.account.ledger||[],state.projects.length):null,error:state.accountStatus,busy:switchingAccount,
    remembered:readLocal(REMEMBER_ACCOUNT)===accountId()},escapeHtml);
}
async function activateAccount(account,{remember=false,preserveDraft=true}={}){
  if(state.screen==='game'||state.screen==='loader')throw Error('Finish or exit gameplay before switching accounts.');
  const [projects,results,plays,bgmTracks,skills]=await Promise.all([
    loadProjects(account.id),loadResults(account.id),loadLocalPlays(account.id),
    loadBgmTracks(account.id),loadPlayerProfile(account.id),
  ]);
  if(state.screen==='game'||state.screen==='loader')throw Error('Finish or exit gameplay before switching accounts.');
  const previous=accountId();
  if(previous!==account.id){
    saveUi.preview=null;saveUi.file=null;saveUi.checkpoints=[];
    lunarView.tab='expedition';
    lunarView.chapter=null;
    if(lunarArtUrl){URL.revokeObjectURL(lunarArtUrl);lunarArtUrl=null;}
  }
  if(previous&&previous!==account.id&&preserveDraft&&dirtyProjectIds.size){
    const draftProjects=state.projects.filter(project=>dirtyProjectIds.has(project.id));
    accountDrafts.set(previous,{projects:draftProjects,dirty:new Set(dirtyProjectIds),chartId:state.chart?.chartId,
      projectId:state.project?.id,undo:editorUndo,redo:editorRedo});
  }
  stopSongPreview();pauseMenuBgm();
  bgmAudio.removeAttribute('src');bgmAudio.load();currentBgmId=null;
  if(currentBgmUrl){URL.revokeObjectURL(currentBgmUrl);currentBgmUrl='';}
  releaseV3Playback();
  if(mediaObjectUrl){URL.revokeObjectURL(mediaObjectUrl);mediaObjectUrl=null;}
  if(songArtworkUrl){URL.revokeObjectURL(songArtworkUrl);songArtworkUrl=null;}
  if(state.backgroundUrl)URL.revokeObjectURL(state.backgroundUrl);
  if(backgroundVideo){backgroundVideo.pause();backgroundVideo.remove();backgroundVideo=null;}
  backgroundMedia=null;
  state.backgroundUrl='';state.backgroundType='';
  state.account=account;
  pauseWinterMusic();
  winterAudio.removeAttribute('src');winterAudio.load();
  const winterMusic=readLocal('rfv040-winter-music:'+account.id,{});
  const storedTrack=WINTER_TRACKS[winterMusic.index];
  winterView.status='';
  winterView.chapter='village';
  winterView.panel='expedition';
  winterView.music={enabled:winterCampaignAvailable()&&!!winterMusic.enabled,index:storedTrack&&winterTrackAvailable(storedTrack,winterState(account.seasonal,account.ledger))?
    winterMusic.index:winterMusicOrder[0],
    volume:Number.isFinite(winterMusic.volume)?clamp(winterMusic.volume,0,1):.26,muted:!!winterMusic.muted,lyrics:!!winterMusic.lyrics};
  winterView.effects=readLocal('rfv040-winter-fx:'+account.id,{})||{};
  state.projects=projects.map(migrateProjectV23);
  state.bestResults=results;state.localPlays=plays;state.bgmTracks=bgmTracks;state.playerProfile=skills;
  state.chart=null;state.charts=[];state.project=null;state.analysis=null;state.diagnostics=null;
  state.audioFile=null;state.audioSrc=AUDIO_DEMO;state.audioName='forge-demo.wav';
  state.analysisError='';state.result=null;state.searchQuery='';state.diffFilter='all';state.librarySource='all';state.libraryFavorites=false;state.captureKey=null;
  state.settings=loadSettings({...account.settings,...readLocal('rfv040-device:'+account.id,{})});
  const engine=readLocal('rfv040-engine:'+account.id);
  state.genEngine=Object.hasOwn(GENERATOR_OPTIONS,engine)?engine:'v2';
  state.seed=state.settings.seed;state.difficulty=state.settings.difficulty;state.density=1;state.confidence=.1;
  state.bpmOverride='';state.offsetOverride='';genMode='balanced';
  resultReplay=null;game=null;selId=null;setlist=[];setRun=null;lastPractice=null;
  if(trainingObjectUrl){URL.revokeObjectURL(trainingObjectUrl);trainingObjectUrl=null;}songResumeId=null;editorUndo=[];editorRedo=[];editorSelectedId=null;
  dirtyProjectIds.clear();
  for(const key of Object.keys(beatOffCache))delete beatOffCache[key];
  const draft=accountDrafts.get(account.id);
  if(draft){
    for(const project of draft.projects)upsertLibraryProject(project);
    for(const id of draft.dirty)dirtyProjectIds.add(id);
    const project=draft.projects.find(item=>item.id===draft.projectId);
    if(project){loadProjectChart(project,project.charts.find(chart=>chart.chartId===draft.chartId)??project.charts[0]);editorUndo=draft.undo;editorRedo=draft.redo;}
    accountDrafts.delete(account.id);
  }
  writeLocal(REMEMBER_ACCOUNT,remember&&!account.guest?account.id:null);
  audio.volume=state.settings.volume;previewAudio.volume=state.settings.volume*.82;
}
async function withAccountOperation(operation){
  if(switchingAccount||saveUi.controller)return;
  switchingAccount=true;
  state.accountStatus='';
  const status=document.getElementById('account-operation-status');
  if(status)status.textContent='Saving changes…';
  try{
    const db=await withTimeout(openDb(),4500,'Local account storage is unavailable.');
    await operation(db);
    state.accounts=await readRfStore(db,'accounts','getAll');
  }catch(error){state.accountStatus=error.message;}
  finally{
    switchingAccount=false;
    if(state.screen==='profile')render();
    if(bgmUnlocked)resumeMenuMusic();
  }
}
function onAccountSubmit(event){
  const form=event.target;
  if(!form.matches('form[data-account-form]'))return;
  event.preventDefault();
  const kind=form.dataset.accountForm,data=new FormData(form);
  const sourceId=accountId(),username=data.get('username');
  const remember=readLocal(REMEMBER_ACCOUNT)===sourceId;
  void withAccountOperation(async db=>{
    if(kind==='switch'){
      const id=data.get('id');
      if(!isAccountId(id))throw Error('Choose a local account.');
      const account=await readRfStore(db,'accounts','get',id);
      if(!account||!await verifyLocalPin(String(data.get('pin')||''),account.pin))throw Error('The account or local PIN does not match.');
      await activateAccount(account);
    }else if(kind==='create'){
      const account=await insertRfAccount(db,createAccountRecord(username));
      await activateAccount(account);
    }else if(kind==='duplicate'){
      const account=await duplicateRfAccount(db,sourceId,createAccountRecord(username));
      await activateAccount(account);
    }else if(kind==='convert'){
      if(!state.account?.guest)throw Error('Only a guest profile can be converted.');
      const name=createAccountRecord(username,{id:sourceId}).username;
      state.account=await updateRfAccount(db,sourceId,{username:name,displayName:name,guest:false});
    }else if(kind==='pin'){
      const current=await readRfStore(db,'accounts','get',sourceId);
      if(!current||!await verifyLocalPin(String(data.get('previousPin')||''),current.pin))throw Error('The current PIN does not match.');
      const input=String(data.get('pin')||'');
      const pin=input?await createLocalPin(input):null;
      state.account=await updateRfAccount(db,sourceId,latest=>{
        if(JSON.stringify(latest.pin??null)!==JSON.stringify(current.pin??null))throw Error('The PIN changed in another tab. Reopen the profile before trying again.');
        return {pin};
      });
      writeLocal(REMEMBER_ACCOUNT,remember&&!pin?sourceId:null);
    }else if(kind==='update'){
      const username=normalizeAccountText(data.get('username'),32);
      if(!username)throw Error('Enter a username.');
      state.account=await updateRfAccount(db,sourceId,latest=>{
        const rewards=forgeEarnedProfileRewards(latest.ledger||[]);
        const title=data.get('achievementTitle'),frame=data.get('achievementFrame');
        return {username,displayName:normalizeAccountText(data.get('displayName'),48)||username,
          avatar:normalizeAccountText(data.get('avatar'),8)||'◇',biography:normalizeAccountText(data.get('biography'),280),
          ...(rewards.titles.includes(title)?{title}:{}),
          ...(frame==='default'||rewards.frames.some(item=>item.id===frame)?{avatarFrame:frame}:{}),
          privacy:{...latest.privacy,shareStats:data.has('shareStats')}};
      });
    }
    state.accountStatus=kind==='switch'?'Switched accounts.':'Saved locally.';
  });
}
function accountLogout(){
  void withAccountOperation(async db=>activateAccount(await getRfGuest(db)));
}
function confirmAccountDelete(){
  const owner=accountId();
  if(!owner)return;
  showConfirmModal('Delete this local account?', 'The account, songs and play history in this browser will be removed. Keep a backup before deleting.', 'Delete account',()=>{
    return withAccountOperation(async db=>{
      await deleteRfAccount(db,owner);
      accountDrafts.delete(owner);
      await activateAccount(await getRfGuest(db),{preserveDraft:false});
    });
  });
}
document.addEventListener('submit',onAccountSubmit);
document.addEventListener('change',event=>{
  if(!event.target.matches('[data-account-remember]')||!state.account||state.account.guest||state.account.pin)return;
  writeLocal(REMEMBER_ACCOUNT,event.target.checked?accountId():null);
});
async function loadInitialAccount(db){
  const {preferences,device}=separateDeviceSettings(loadSettings());
  const legacyOwner=await migrateLegacyRfAccount(db,legacyRecords,preferences);
  legacyPreferences(legacyOwner,device);
  const remember=readLocal(REMEMBER_ACCOUNT);
  const remembered=isAccountId(remember)?await readRfStore(db,'accounts','get',remember):null;
  const account=remembered&&!remembered.pin?remembered:await getRfGuest(db);
  const packReady=refreshContentPacks();
  await activateAccount(account,{remember:account===remembered});
  await packReady;
}
async function init(){
  // Paint the application shell immediately, before the local database or migration is ready.
  render();
  const db=await withTimeout(openDb(),4500,'Local account storage is unavailable.');
  await loadInitialAccount(db);
  state.accounts=await readRfStore(db,'accounts','getAll');
  render();
  rfReadyResolve();
  if(bgmUnlocked)resumeMenuMusic();
}

showSplash();
void init().catch(error=>{
  rfReadyResolve();
  console.error('Rhythm Forge startup recovery:',error);
  state.projects=state.projects||[];state.bestResults=state.bestResults||[];state.localPlays=state.localPlays||[];
  try{render();showToast('Some local data could not be loaded. The app is running with temporary storage.');}
  catch(renderError){console.error('Rhythm Forge render failure:',renderError);root.innerHTML='<main style="min-height:100vh;display:grid;place-content:center;padding:32px;background:#090b11;color:#f6f7fb;font:16px system-ui;text-align:center"><h1>Rhythm Forge</h1><p>The app could not finish starting.</p><p style="color:#aab2c5">Close this tab and reopen Rhythm Forge in a recent version of Chrome, Edge, or Safari.</p></main>';}
});

setInterval(()=>{const c=document.querySelector('.lz-clock');if(!c)return;c.textContent=new Date().toLocaleTimeString('en-GB');const r=document.querySelector('.lz-run');if(r){const t=Math.floor((Date.now()-LZ_START)/1000),p=n=>String(n).padStart(2,'0');r.textContent=`running ${p(Math.floor(t/3600))}:${p(Math.floor(t/60)%60)}:${p(t%60)}`;}},1000);

// Main menu: clicking the logo slides the button strip in/out; Enter/Space also toggles it.
document.addEventListener('click',e=>{const logo=e.target.closest('.lz-logo');if(!logo)return;const m=logo.closest('.lz-menu');if(!m)return;const now=performance.now();if(now-lastLogoToggleAt<500)return;lastLogoToggleAt=now;
  if(m.classList.contains('open')){navigate_to_library();}else{m.classList.add('open');}});
function navigate_to_library(){route('library');}


// The start gesture unlocks browser audio before the visual transition into Home.
// Prime the existing recording inside the gesture. Swapping the preloaded
// source for an empty WAV and back can stall WebKit's media pipeline.
// A delayed play promise must never pause a subsequent game or restore
// the demo over a recording selected from the library.
let finishAudioPrime=null;
function unlockGameplayAudio(){
  if(audioUnlocked)return;
  audioUnlocked=true;
  const source=audio.src;
  const finish=()=>{
    if(finishAudioPrime!==finish)return;
    finishAudioPrime=null;
    if(audio.src===source){
      audio.pause();
      if(audio.currentTime>0)audio.currentTime=0;
    }
    audio.muted=false;
  };
  finishAudioPrime=finish;
  audio.muted=true;
  try{void audio.play().then(finish,finish);}catch{finish();}
}
function applySplashTheme(el,festival,mayRevealArtwork){
  if(!mayRevealArtwork())return;
  const lunar=usesLunarTheme();
  const theme=lunar?'lunar':festival?'winter':'classic';
  if(el.dataset.splashTheme===theme)return;
  el.dataset.splashTheme=theme;
  el.classList.toggle('osu-festival',festival);
  el.classList.toggle('lf-theme-welcome',lunar);
  el.classList.remove('rf-splash-art-ready');
  el.querySelector('.rf-splash-decoration').innerHTML=lunar?lunarLanterns():festival?
    winterAtmosphere+winterHomeOrnaments()+'<div class="rf-intro-lights" aria-hidden="true"></div>'+
    '<div class="rf-intro-landscape" aria-hidden="true"><i></i><i></i><i></i></div>'+winterIntroOrbit:'';
  const logo=el.querySelector('#rf-splash-logo');
  logo.innerHTML=`${festival?winterWreath():''}${rfLogoSvg(110)}<span class="rf-wm">rhythm<b>forge</b></span>`;
  el.querySelector('.winter-period').hidden=!festival;
  el.querySelector('.lf-welcome-title').hidden=!lunar;
  el.querySelector('.rf-splash-edition-name').hidden=lunar;
  el.querySelector('.rf-splash-bg .rf-splash-art')?.remove();
  if(festival&&winterCampaignAvailable()){
    const artwork=new Image();
    artwork.className='rf-splash-art';
    artwork.alt='';
    el.querySelector('.rf-splash-bg').append(artwork);
    const revealArtwork=()=>{
      if(artwork.isConnected&&mayRevealArtwork())el.classList.add('rf-splash-art-ready');
    };
    if(!artwork.decode)artwork.addEventListener('load',revealArtwork,{once:true});
    artwork.src=winterAsset('expedition.jpg');
    if(artwork.decode)void artwork.decode().then(revealArtwork,()=>{});
  }else{
    el.querySelector('.rf-splash-art')?.remove();
  }
}
function showSplash(replay=false){
  if(document.getElementById('rf-splash'))return;
  const el=document.createElement('div');el.id='rf-splash';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Rhythm Forge start screen');
  el.innerHTML=`<div class="rf-splash-bg"></div><div class="rf-splash-decoration"></div>
    <div class="rf-splash-logo-wrap"><button type="button" class="rf-splash-logo" id="rf-splash-logo" aria-label="Start Rhythm Forge">${rfLogoSvg(110)}<span class="rf-wm">rhythm<b>forge</b></span></button></div>
    <div class="rf-splash-caption"><p class="rf-splash-edition-name">Forge Universe</p><h1 class="lf-welcome-title" hidden><span>The First <em>Dawn</em></span></h1><p class="winter-period" hidden>Winter Forge 2026</p>${edition.id==='lite'?'<p>Lite Edition</p>':''}<p class="rf-splash-hint" id="rf-splash-hint" role="status">Loading…</p></div>
    <div class="rf-splash-footer"><span class="rf-splash-ver">v${APP_VERSION}</span><button type="button" class="rf-splash-skip">Skip intro</button></div>`;
  const logo=el.querySelector('#rf-splash-logo'),skip=el.querySelector('.rf-splash-skip');
  let started=false,leaving=false,timeout=0;
  // Keep the current scenery once the player starts or skips the intro.
  const mayRevealArtwork=()=>!started;
  // Use the release theme while the active account is loading.
  applySplashTheme(el,usesWinterTheme(),mayRevealArtwork);
  if(replay)el.classList.add('rf-intro-replay','rf-intro-entering');
  root.classList.add('rf-behind-welcome');
  root.classList.toggle('rf-welcome-covered',!replay);
  document.body.append(el);
  if(replay)requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('rf-intro-entering')));
  const reduced=()=>state.settings.reducedMotion||preferredReducedMotion.matches;
  const finish=()=>{
    if(!el.isConnected)return;
    clearTimeout(timeout);
    clearLocalDialog(el);
    root.classList.remove('rf-behind-welcome','rf-welcome-covered');
    startAudioPulse();
    if(state.screen==='home'&&usesWinterTheme())showWinterIntro();
    if(!root.inert)root.querySelector('.lz-top [data-screen="home"]')?.focus({preventScroll:true});
  };
  const leave=(quick=false)=>{
    if(leaving)return;
    leaving=true;
    clearTimeout(timeout);
    void rfReady.then(()=>{
      // Restore the menu under the opaque scene for one paint before blending.
      root.classList.remove('rf-welcome-covered');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!el.isConnected)return;
        const duration=reduced()?140:quick?280:450;
        el.style.setProperty('--rf-splash-fade-duration',duration+'ms');
        el.classList.add('rf-intro-leaving');
        timeout=setTimeout(finish,duration+120);
      }));
    });
  };
  el.addEventListener('transitionend',event=>{
    if(event.target!==el||event.propertyName!=='opacity')return;
    const opacity=getComputedStyle(el).opacity;
    if(!leaving&&opacity==='1')root.classList.add('rf-welcome-covered');
    if(el.classList.contains('rf-intro-leaving')&&opacity==='0')finish();
  });
  const start=(skipIntro=false)=>{
    if(started){if(skipIntro)leave(true);return;}
    started=true;
    bgmUnlocked=true;
    try{primeLatency();latCtx?.resume?.();}catch{}
    unlockGameplayAudio();
    resumeMenuMusic();
    logo.disabled=true;
    skip.focus({preventScroll:true});
    if(skipIntro){leave(true);return;}
    void rfReady.then(()=>{
      if(leaving||!el.isConnected)return;
      if(reduced()){leave(true);return;}
      el.classList.add('rf-intro-play');
      timeout=setTimeout(leave,usesWinterTheme()?2050:1150);
    });
  };
  setupLocalDialog(el,()=>start(true));
  logo.focus({preventScroll:true});
  logo.addEventListener('click',()=>start());
  skip.addEventListener('click',()=>start(true));
  void rfReady.then(()=>{
    applySplashTheme(el,usesWinterTheme(),mayRevealArtwork);
    if(!started)el.querySelector('#rf-splash-hint').textContent='Click the logo to start';
  });
}

root.addEventListener('change',event=>{
  if(event.target.matches('[data-lunar-difficulty]')&&LUNAR_DIFFICULTIES.includes(event.target.value)){
    lunarView.difficulty=event.target.value;
    render();
    root.querySelector('[data-lunar-difficulty]')?.focus({preventScroll:true});
  }
});
