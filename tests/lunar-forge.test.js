import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLunarBoss, lunarBossWindow, resolveLunarStrike } from '../src/lunar/boss.js';
import { LUNAR_RELEASE_ASSETS } from '../src/lunar/release-assets.js';
import { LUNAR_CHAPTERS, LUNAR_DIFFICULTIES, LUNAR_ID, LUNAR_COSMETICS, LUNAR_EVENT_ID, LUNAR_SEALS, LUNAR_STAGES, LUNAR_STORY } from '../src/lunar/story.js';
import { LUNAR_ACHIEVEMENTS, lunarAchievements, lunarChapterProgress, lunarClaimSeal, lunarEquip, lunarPassport, lunarStageUnlocked, lunarRecordIsTrusted, mergeLunarPassports, nextLunarProgress, validateLunarPassport } from '../src/lunar/event.js';

const play = { completed:true, practice:false, autoplay:false, failed:false, rate:1,
  difficulty:'normal', accuracy:97, score:981_450, grade:'S', completedAt:1795996800000, bossPlayerHp:.93 };
const cleared = (account, stage, adjustments={}) =>
  nextLunarProgress({...play,...adjustments},account,stage,stage?.boss ? 0 : undefined);

test('Lunar inventory has the specified progression, scene and reward counts', () => {
  assert.deepEqual(LUNAR_CHAPTERS.map(chapter=>chapter.stages.length),[3,4,4,4]);
  assert.equal(LUNAR_STAGES.length,15);
  assert.equal(new Set(LUNAR_STAGES.map(stage=>stage.id)).size,15);
  assert.equal(LUNAR_STAGES.filter(stage=>stage.boss).length,3);
  assert.equal(LUNAR_SEALS.length,12);
  assert.equal(LUNAR_COSMETICS.length,6);
  assert.equal(LUNAR_ACHIEVEMENTS.length,18);
  for (const stage of LUNAR_STAGES) assert.ok(LUNAR_STORY[stage.id]?.length>=6);
  assert.ok(LUNAR_STORY['after-the-first-dawn'].length>=10);
});

test('campaign is sequential and keeps practice, ordinary pack plays and bot results from progressing', () => {
  const guest = {seasonal:{}};
  assert.equal(lunarStageUnlocked(lunarPassport(guest.seasonal),LUNAR_STAGES[1].id),false);
  assert.equal(cleared(guest,LUNAR_STAGES[1]).cleared,false);
  assert.equal(cleared(guest,LUNAR_STAGES[0],{autoplay:true}).cleared,false);
  assert.equal(cleared(guest,LUNAR_STAGES[0],{practice:true}).cleared,false);
  assert.equal(cleared(guest,LUNAR_STAGES[0],{rate:.75}).cleared,false);
  assert.equal(cleared(guest,LUNAR_STAGES[0],{accuracy:74.99}).cleared,false);
  assert.equal(cleared(guest,null).cleared,false);
  const clear = cleared(guest,LUNAR_STAGES[0]);
  assert.equal(clear.cleared,true);
  assert.deepEqual(clear.awards,[]);
  assert.equal(lunarStageUnlocked(lunarPassport(clear.seasonal),LUNAR_STAGES[1].id),true);
  assert.deepEqual(guest.seasonal,{});
});

test('all 12 seals, 18 achievements and six cosmetics can be earned without duplicate rewards', () => {
  let seasonal = {};
  for (const stage of LUNAR_STAGES) {
    for (const difficulty of ['normal','hard','expert']) {
      const result=cleared({seasonal},stage,{difficulty,grade:'SS',accuracy:99.2});
      assert.equal(result.cleared,true,stage.id);
      seasonal=result.seasonal;
    }
  }
  let passport = lunarPassport(seasonal);
  for (const [index,[id]] of LUNAR_SEALS.entries()) {
    passport=lunarClaimSeal(passport,id,index+1);
    assert.equal(lunarClaimSeal(passport,id,index+2),passport);
  }
  assert.equal(lunarAchievements(passport).size,18);
  for (const [id] of LUNAR_COSMETICS) passport=lunarEquip(passport,id);
  assert.equal(Object.keys(passport.equipped).length,6);
  assert.ok(validateLunarPassport(passport));
});

test('Lunar passport merge retains independent difficulty records and rejects forged IDs', () => {
  const first=LUNAR_STAGES[0];
  const normal=lunarPassport(cleared({seasonal:{}},first).seasonal);
  const hard=lunarPassport(cleared({seasonal:{}},first,{difficulty:'hard'}).seasonal);
  const left=lunarClaimSeal(normal,LUNAR_SEALS[0][0],100);
  const merged=mergeLunarPassports(left,hard,(a)=>a);
  assert.deepEqual(Object.keys(merged.stages[first.id]),['normal','hard']);
  assert.deepEqual(merged.seals,left.seals);
  assert.ok(validateLunarPassport(merged));
  assert.equal(validateLunarPassport({...merged,seals:{'bogus-seal':100}}),false);
  assert.equal(validateLunarPassport({...merged,equipped:{title:'keeper-first-dawn'}}),false);
  assert.equal(Object.hasOwn(cleared({seasonal:{}},first).seasonal,LUNAR_EVENT_ID),true);
});

test('boss phase windows are reproducible and offensive hits stop at zero HP', () => {
  for (const kind of ['lion','river','keeper']) {
    for (const difficulty of ['easy','normal','hard','expert']) {
      const boss=createLunarBoss(kind,difficulty,90_000,120);
      assert.deepEqual([0,40_000,80_000].map(time=>lunarBossWindow(boss,time).phase),[0,1,2]);
      assert.deepEqual(lunarBossWindow(boss,18_000),lunarBossWindow({...boss},18_000));
      for (let index=0; index<120; index++) resolveLunarStrike(boss,'marvelous',index*735,index%4);
      assert.equal(boss.hp,0,kind+':'+difficulty);
      const defeated=boss.defeatedAt;
      resolveLunarStrike(boss,'miss',89_000,2);
      assert.equal(boss.playerHp,1);
      assert.equal(boss.defeatedAt,defeated);
      assert.equal(lunarBossWindow(boss,89_000).mode,'victory');
      assert.deepEqual(lunarBossWindow(boss,89_000).lanes,[]);
    }
  }
});

test('the official event checks its complete pinned asset set and cannot trust a reused pack ID', () => {
  const songs=LUNAR_STAGES.map(({id})=>({id,audio:'audio/'+id+'.mp3',artwork:'artwork/'+id+'.jpg',charts:LUNAR_DIFFICULTIES.map(difficulty=>({
    path:'charts/'+id+'-'+difficulty+'.json',metadata:{difficulty},
  }))}));
  const entries=Object.fromEntries(Object.entries(LUNAR_RELEASE_ASSETS).map(([path,sha256])=>[path,{sha256}]));
  const claimed={active:true,id:LUNAR_ID,manifest:{version:'1.0.0',artwork:'artwork/event-key-art.jpg'},songs,entries};
  assert.equal(lunarRecordIsTrusted(claimed),true);
  const wrong={...claimed,entries:{...entries,'audio/market-at-559.mp3':{sha256:'0'.repeat(64)}}};
  assert.equal(lunarRecordIsTrusted(wrong),false);
  assert.equal(lunarRecordIsTrusted({...claimed,active:false}),false);
  assert.equal(lunarRecordIsTrusted({...claimed,manifest:{...claimed.manifest,version:'1.0.1'}}),false);
  assert.equal(lunarRecordIsTrusted({...claimed,songs:[{...songs[0],artwork:songs[1].artwork},...songs.slice(1)]}),false);
  assert.equal(lunarRecordIsTrusted({...claimed,entries:{...entries,'artwork/foreign.jpg':{sha256:'0'.repeat(64)}}}),false);
});

test('Lunar chapter transitions derive from saved clears and leave the Winter passport intact', () => {
  const winter = { stages:{ 'lantern-trail':{ cleared:true } }, completedAt:42 };
  let seasonal = { 'winter-forge-2026': winter };
  assert.deepEqual(lunarChapterProgress(lunarPassport(seasonal)).map(chapter=>chapter.open),
    [true,false,false,false]);
  for (const stage of LUNAR_STAGES) {
    const result=cleared({seasonal},stage);
    assert.equal(result.seasonal['winter-forge-2026'],winter);
    assert.deepEqual(result.awards,[]);
    seasonal=result.seasonal;
    if (stage.id==='spring-rush') {
      const chapters=lunarChapterProgress(lunarPassport(seasonal));
      assert.deepEqual(chapters.map(chapter=>chapter.cleared),[3,0,0,0]);
      assert.deepEqual(chapters.map(chapter=>chapter.open),[true,true,false,false]);
    }
  }
  assert.deepEqual(lunarChapterProgress(lunarPassport(seasonal)).map(chapter=>chapter.cleared),[3,4,4,4]);
});
