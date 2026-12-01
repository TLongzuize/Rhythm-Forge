import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { validateChart } from '../src/core.js';
import { WINTER_CHARTS } from '../src/winter-charts.js';
import {
  WINTER_EVENT, WINTER_FORGE, WINTER_JOURNEY, WINTER_TRACKS, craftWinterCosmetic, createWinterBoss,
  discoverWinterSnowflake, eventIsAvailable, findWinterStage, strikeWinterBoss, winterBossPhase,
  winterPlayProgress, winterStageUnlocked, winterState,
  WINTER_BOSS_IDS, WINTER_FEATURED_VOCALS, advanceWinterBoss, winterGauntletWin, winterLyricAt, winterRematchMet,
  winterAttackVisual, winterControlAt, winterInterference, winterNoteVisual, winterReceptorVisual,
  winterStoryChange, winterStoryLines, winterSurveyForWeek, winterSurveyWeek,
} from '../src/rf-winter.js';

test('boss interference only runs during attacks and honors intensity and accessibility', () => {
  const settings = { effects: true, reducedMotion: false }, effects = { strength: .8 };
  const boss = { round: 1 };
  assert.equal(winterInterference(boss, 'attack', settings, effects), .8);
  assert.equal(winterInterference(boss, 'warning', settings, effects), 0);
  assert.equal(winterInterference(boss, 'attack', { ...settings, reducedMotion: true }, effects), 0);
  assert.equal(winterInterference(boss, 'attack', settings, { ...effects, interference: false }), 0);
  assert.equal(winterInterference(boss, 'attack', settings, { ...effects, strength: 0 }), 0);
});

test('Warden attacks scale across all four difficulties and leave the judgement zone clear', () => {
  const tracks = WINTER_BOSS_IDS.map(id=>findWinterStage(id).track);
  for (let round = 1; round <= tracks.length; round++) {
    const profiles = ['easy','normal','hard','expert'].map(difficulty => {
      const chart = WINTER_CHARTS[tracks[round-1]][difficulty];
      const boss = createWinterBoss(chart, chart.notes.length, round);
      const t = boss.start + (round === 1 ? 14 : round === 2 ? 9 : 6) * boss.beat;
      const phase = winterBossPhase(boss,t);
      assert.equal(phase.pressure,'attack');
      const visual = winterAttackVisual(boss,phase,t,1);
      assert.equal(winterAttackVisual(boss,phase,phase.attackStart,1).power,0);
      assert.equal(winterAttackVisual(boss,phase,phase.attackEnd,1).power,0);
      for (const rate of [.7,1,1.5]) {
        const v=winterAttackVisual(boss,phase,t,1,rate);
        assert.equal(winterNoteVisual(v,v.guardMs,0),null);
        assert.equal(winterNoteVisual(v,0,3),null);
        for (let lane=0;lane<4;lane++) {
          const receptor=winterReceptorVisual(v,lane);
          assert.ok(Math.abs(receptor.laneOffset)<.5);
          for (let delta=Math.ceil(v.guardMs)+1;delta<2100;delta+=20) {
            const note=winterNoteVisual(v,delta,lane);
            assert.ok(note.visualDelta>v.guardMs&&Math.abs(note.laneOffset)<.5&&note.opacity>=.24);
          }
        }
      }
      strikeWinterBoss(boss,'miss',t);
      assert.ok(boss.playerHp>0);
      return {profile:visual.profile,hp:boss.playerHp};
    });
    for (let index=1;index<profiles.length;index++) {
      for(const key of ['drift','speed','veil','receptor'])assert.ok(profiles[index].profile[key]>profiles[index-1].profile[key]);
      assert.ok(profiles[index].hp<profiles[index-1].hp);
    }
    assert.deepEqual(profiles.map(item=>item.profile.echo),[0,1,1,2]);
  }
});

test('active winter recordings and all legacy or current charts pass manifest and structural checks', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/winter/recordings.json', import.meta.url), 'utf8'));
  for (const track of WINTER_TRACKS.filter(track=>!track.archived)) {
    const asset = manifest.find(item => item.file === track.file);
    assert.ok(asset?.license && URL.canParse(asset.sourcePage) && URL.canParse(asset.sourceRecording), track.id);
    assert.equal(!!asset.vocals, !!track.vocal);
    assert.equal(createHash('sha256').update(readFileSync(new URL('../public/winter/' + track.file, import.meta.url))).digest('hex'), asset.sha256);
    for (const chart of Object.values(WINTER_CHARTS[track.id] || {})) {
      assert.ok(validateChart(chart).valid, chart.chartId);
      assert.ok(Math.abs(chart.metadata.audioDurationMs - asset.durationSeconds * 1000) < 100, chart.chartId);
    }
  }
  for(const charts of Object.values(WINTER_CHARTS))for(const chart of Object.values(charts))assert.ok(validateChart(chart).valid,chart.chartId);
  const campaign = [...WINTER_EVENT.chapters.flatMap(chapter=>chapter.stages),WINTER_EVENT.finale];
  assert.equal(new Set(campaign.map(stage=>stage.track)).size,campaign.length);
  assert.equal(new Set(manifest.map(item=>item.sha256)).size,manifest.length);
  for(const stage of campaign){
    assert.equal(Object.keys(WINTER_CHARTS[stage.track]).length,4);
    assert.ok(readFileSync(new URL('../public/winter/stage-'+stage.track+'.jpg',import.meta.url)).length>5000);
  }
  for(const id of ['joy-to-the-world','oh-holy-night','silent-night-rock','silent-night-swing','wassail','coventry-carol','angels-on-high','silent-night-vocal']){
    assert.equal(WINTER_TRACKS.find(track=>track.id===id).archived,true);
    assert.ok(!manifest.some(asset=>asset.file===id+'.mp3'));
  }
  assert.ok(WINTER_FEATURED_VOCALS.every(id => WINTER_TRACKS.find(track => track.id === id)?.vocal));
});

test('the new Whiteout and Workshop recordings have separate charts at all four difficulties', () => {
  for (const [stageId, trackId] of [['warden-blizzard','mega-hyper-ultrastorm'], ['workshop-signal','mary-christmas']]) {
    const stage = findWinterStage(stageId);
    assert.equal(stage.track, trackId);
    assert.equal(Object.keys(WINTER_CHARTS[trackId]).length, 4);
    for (const chart of Object.values(WINTER_CHARTS[trackId])) {
      assert.match(chart.chartId, new RegExp(trackId));
      const notes = chart.notes.flatMap(note => note.type === 'hold'
        ? [{ time: note.timeMs, note, type: 'hold-head' }, { time: note.endTimeMs, note, type: 'hold-tail' }]
        : [{ time: note.timeMs, note, type: 'tap' }]).sort((a,b) => a.time-b.time);
      assert.ok(notes.length >= (stage.requirement.combo || 1));
      if (!stage.bossRound) continue;
      const boss = createWinterBoss(chart, notes.length, stage.bossRound);
      assert.ok(boss.tail, chart.chartId);
      for (const { time, note, type } of notes) strikeWinterBoss(boss, 'perfect', time, { noteId: note.id, noteType: type });
      assert.equal(boss.damage, boss.target);
      assert.equal(boss.playerHp, 1);
    }
  }
});
test('rescue, secret recording and returning archive weeks keep their individual progression', () => {
  const stageEvidence = { cleared: true, date: 1, score: 800000, accuracy: 91, campaignRevision: 2 };
  const progress = { stages: Object.fromEntries(['lantern-trail', 'door-of-echoes', 'echo-route', 'crystal-route', WINTER_EVENT.finale.id]
    .map(id => [id, stageEvidence])) };
  const account = { id: 'story', seasonal: { [WINTER_EVENT.id]: progress }, ledger: [] };
  assert.throws(() => winterStoryChange(account, 'clue', 'absent', 10), /chapter/);
  account.seasonal = winterStoryChange(account, 'rescue', 'choir', 11);
  account.seasonal = winterStoryChange(account, 'rescue', 'signal', 12);
  assert.match(winterStoryLines(WINTER_EVENT.chapters[1], winterState(account.seasonal)).at(-1)[1], /choir you helped/);
  const secret = findWinterStage('first-voice');
  account.seasonal = winterStoryChange(account, 'clue', 'tuning', 13);
  assert.equal(winterStageUnlocked(secret, winterState(account.seasonal)), false);
  account.seasonal = winterStoryChange(account, 'clue', 'cylinder', 14);
  assert.equal(winterStageUnlocked(secret, winterState(account.seasonal)), true);
  assert.match(winterStoryLines(WINTER_EVENT.finale, winterState(account.seasonal)).at(-1)[1], /encore/);
  assert.equal(winterSurveyWeek(Date.UTC(2026, 10, 30)), 1);
  for (const surveyWeek of [0, 4]) {
    const stage = winterSurveyForWeek(surveyWeek);
    const play = { accountId: account.id, eventStageId: stage.id, surveyWeek, score: 800000 + surveyWeek, accuracy: 99,
      maxCombo: 40, holdsCompleted: 0, chordHits: 0, difficulty: 'easy', completedAt: 20 + surveyWeek, completed: true, gameVersion: '0.4.0-dev' };
    assert.equal(winterPlayProgress({ ...play, surveyWeek: 1 }, account, account.ledger).cleared, false);
    account.seasonal = winterPlayProgress(play, account, account.ledger).seasonal;
  }
  assert.deepEqual(winterState(account.seasonal).expedition.surveys, { 0: 800000, 4: 800004 });
});

test('Gauntlet requires one ordered run and exact recovery from the previous surviving round', () => {
  const [first, second, third] = WINTER_BOSS_IDS.map((eventStageId, index) => ({
    eventStageId, accuracy: 97, score: 850000, bossRun: 'fixture-run', difficulty: 'normal', completedAt: index + 10,
    completed: true, bossHp: 0, bossStartHp: [1, .62, .72][index], bossPlayerHp: [.5, .6, .4][index],
  }));
  assert.deepEqual(winterGauntletWin(third, [second, first]), { at: 12, hp: .4, score: 2550000 });
  assert.equal(winterGauntletWin(third, [second, first, { ...first, completedAt: 9 }]), null);
  assert.equal(winterGauntletWin(third, [first, { ...second, bossStartHp: 1 }]), null);
  assert.equal(winterGauntletWin(third, [first, { ...second, completedAt: 8 }]), null);
  assert.equal(winterGauntletWin(third, [first, { ...second, practice: true }]), null);
  assert.equal(winterRematchMet({ bossRematch: 'health', bossPlayerHp: .89 }), false);
  assert.equal(winterRematchMet({ bossRematch: 'combo', maxCombo: 70, totalObjects: 70 }), true);
});

test('short lyric cues clear during instrumental breaks and resume in both arrangements', () => {
  assert.equal(winterLyricAt('silent-night-vocal', 1), 'Silent night, holy night');
  assert.equal(winterLyricAt('silent-night-rock', 9), 'Silent night, holy night');
  assert.equal(winterLyricAt('silent-night-rock', 18), '');
  assert.equal(winterLyricAt('silent-night-swing', 28), 'Round yon Virgin, Mother and Child');
  assert.equal(winterLyricAt('aurora-medley', 29.3), '');
  assert.equal(winterLyricAt('aurora-medley', 31), 'All is calm, all is bright');
});

test('boss chord, rest, hold tail and chorus resolve consistently across real charts', () => {
  const armor = createWinterBoss(WINTER_CHARTS['carol-of-the-bells'].normal, 100, 1);
  assert.ok(armor.rest && armor.chord);
  assert.equal(winterBossPhase(armor, armor.rest.start).pressure, 'warning');
  assert.equal(winterBossPhase(armor, armor.rest.hit).pressure, 'attack');
  assert.match(winterBossPhase(armor, armor.rest.hit).mechanic, /rest/);
  for (const noteId of armor.chord.ids) strikeWinterBoss(armor, 'perfect', armor.chord.at, { noteId, noteType: 'tap' });
  assert.equal(armor.vulnerableUntil, armor.chord.at + 3 * armor.beat);
  const storm = createWinterBoss(WINTER_CHARTS[findWinterStage('warden-blizzard').track].normal, 100, 2);
  assert.ok(storm.tail);
  strikeWinterBoss(storm, 'miss', storm.tail.endTimeMs, { noteId: storm.tail.id, noteType: 'hold-tail' });
  assert.equal(storm.trail[0].cause, 'Hold release');
  const finale = createWinterBoss(WINTER_CHARTS[findWinterStage('warden-overdrive').track].normal, 100, 3, { hp: .4 });
  advanceWinterBoss(finale, finale.phraseStart);
  assert.equal(finale.playerHp, .5);
  for (let index = 0; index < 10; index++) strikeWinterBoss(finale, 'great', finale.phraseStart);
  advanceWinterBoss(finale, finale.phraseEnd + 219);
  assert.equal(finale.phraseDone, false);
  strikeWinterBoss(finale, 'miss', finale.phraseEnd - 10);
  const before = finale.damage;
  advanceWinterBoss(finale, finale.phraseEnd + 221);
  assert.ok(finale.damage < before);
  assert.match(finale.message, /restored armor/);
});

test('all Gift Forge items and all 30 Winter Journey levels are reachable through unique stage mastery', () => {
  const account = { id: 'completion-fixture', seasonal: {}, ledger: [] };
  const stages = [...WINTER_EVENT.chapters.flatMap(chapter => chapter.stages), WINTER_EVENT.finale];
  for (const stage of stages) {
    for (const difficulty of stage.minimumDifficulty ? ['normal', 'hard', 'expert'] : ['easy', 'normal', 'hard', 'expert']) {
      const play = { accountId: account.id, completed: true, accuracy: 99, maxCombo: 50, score: 950000,
        holdsCompleted: 5, chordHits: 5, bossHp: 0, bossPlayerHp: .5, difficulty,
        eventStageId: stage.id, completedAt: 1000, gameVersion: '0.4.0-dev' };
      const { seasonal, awards, cleared } = winterPlayProgress(play, account, account.ledger);
      assert.equal(cleared, true);
      account.seasonal = seasonal;
      account.ledger.push(...awards);
      assert.deepEqual(winterPlayProgress(play, account, account.ledger).awards, []);
    }
  }
  assert.equal(winterState(account.seasonal, account.ledger).level, 30);
  for (const item of WINTER_FORGE) account.ledger = craftWinterCosmetic(account, item.id, 2000);
  const state = winterState(account.seasonal, account.ledger);
  assert.ok(WINTER_FORGE.every(item => state.unlocked.has(item.id)));
  assert.ok(state.shards >= 0);
});

test('a beginner can unlock the four fragments and concert, with repeatable and distinct rewards', () => {
  const account = { id: 'fixture-account', seasonal: {}, ledger: [] };
  const stages = ['lantern-trail','village-choir','lantern-chorus','clock-restoration','workshop-wassail','workshop-signal',
    'door-of-echoes','echo-route','voice-in-the-ice','summit-crossing','warden-armor','warden-blizzard','warden-overdrive','aurora-symphony'];
  assert.equal(eventIsAvailable(WINTER_EVENT, '0.4.3'), true);
  assert.equal(eventIsAvailable(WINTER_EVENT, '0.5.0'), false);
  assert.equal(winterStageUnlocked(findWinterStage('warden-overdrive'), winterState(account.seasonal)), false);
  for (const eventStageId of stages) {
    const play = { accountId: account.id, completed: true, accuracy: 93, maxCombo: 20,
      score: 805000, bossHp: 0, bossPlayerHp: .4, holdsCompleted: 0, chordHits: 0, difficulty: 'easy', eventStageId,
      completedAt: 1001, gameVersion: '0.4.0-dev' };
    const result = winterPlayProgress(play, account, account.ledger);
    assert.equal(result.cleared, true, eventStageId);
    account.seasonal = result.seasonal;
    account.ledger.push(...result.awards);
    if (eventStageId === 'lantern-trail') assert.equal(winterState(account.seasonal).core[0], false);
    if (eventStageId === 'warden-armor') assert.equal(winterStageUnlocked(WINTER_EVENT.finale, winterState(account.seasonal)), false);
    assert.equal(winterPlayProgress(play, account, account.ledger).awards.length, 0);
  }
  const final = winterState(account.seasonal, account.ledger);
  assert.ok(final.core.every(Boolean));
  assert.ok(final.complete);
  assert.ok(final.unlocked.has('aurora-guardian'));
  assert.equal(WINTER_JOURNEY.length, 30);
  account.ledger = craftWinterCosmetic(account, 'forge-frost-trail', 1002);
  assert.equal(winterState(account.seasonal, account.ledger).shards, final.shards - 30);
  assert.throws(() => craftWinterCosmetic(account, 'forge-frost-trail'), /already/);
  account.ledger = discoverWinterSnowflake(account, 'map', 1002);
  assert.deepEqual(discoverWinterSnowflake(account, 'map', 1003), account.ledger);
});

test('legacy campaign fragments survive the longer route without promoting a new partial clear', () => {
  const evidence = { cleared: true, date: 5, score: 900000, accuracy: 90 };
  const old = { [WINTER_EVENT.id]: { stages: {
    'lantern-trail': evidence, 'bellows': evidence, 'crystal-route': evidence, 'frost-warden': evidence,
  } } };
  assert.deepEqual(winterState(old).core, [true, true, true, true]);
  const revised = { [WINTER_EVENT.id]: { stages: { 'lantern-trail': { ...evidence, campaignRevision: 2 } } } };
  assert.deepEqual(winterState(revised).core, [false, false, false, false]);
});

test('Frost Warden warns ahead of attacks, absorbs damage and drains the player’s health', () => {
  const chart = WINTER_CHARTS['carol-of-the-bells'].easy;
  const boss = createWinterBoss(chart, 100, 1);
  assert.deepEqual([0, ...boss.phaseMarks].map(time => winterBossPhase(boss, time).name),
    ['Exposed','Counterattack','Enraged']);
  const warning = boss.start + 12 * boss.beat, attack = boss.start + 15 * boss.beat;
  assert.equal(winterBossPhase(boss, warning).pressure, 'warning');
  assert.equal(winterBossPhase(boss, attack).pressure, 'attack');
  assert.equal(strikeWinterBoss(boss, 'miss', attack), 1);
  assert.ok(boss.playerHp > .75 && boss.playerHp < .85);
  const afterMiss = boss.playerHp;
  strikeWinterBoss(boss, 'miss', attack, { sameMissedHold: true });
  assert.equal(boss.playerHp, afterMiss);
  for (let i = 0; i < 76; i++) strikeWinterBoss(boss, 'perfect', 0);
  assert.ok(boss.damage < boss.target, 'armor survives a little over three quarters of the chart at Perfect');
  assert.equal(strikeWinterBoss(boss, 'perfect', 0), 0);
});

test('Hard and Expert can recover from a miss and lose only when HP runs out', () => {
  const track = WINTER_CHARTS[findWinterStage('warden-overdrive').track];
  for (const difficulty of ['hard', 'expert']) {
    const boss = createWinterBoss(track[difficulty], 100, 3);
    const attack = boss.start + 7 * boss.beat;
    assert.equal(winterBossPhase(boss, attack).pressure, 'attack');
    strikeWinterBoss(boss, 'miss', attack);
    const remaining = boss.playerHp;
    assert.ok(remaining > 0 && remaining < 1);
    for (let i = 0; i < 16; i++) strikeWinterBoss(boss, 'perfect', attack);
    assert.ok(boss.playerHp > remaining);
    for (let i = 0; i < 6; i++) strikeWinterBoss(boss, 'miss', attack);
    assert.equal(boss.playerHp, 0);
  }
  for (const id of WINTER_BOSS_IDS) {
    const stage = findWinterStage(id);
    for (const difficulty of ['hard', 'expert']) {
      const chart = WINTER_CHARTS[stage.track][difficulty];
      const events = chart.notes.flatMap(note => note.type === 'hold'
        ? [{ note, time: note.timeMs, type: 'hold-head' }, { note, time: note.endTimeMs, type: 'hold-tail' }]
        : [{ note, time: note.timeMs, type: 'tap' }]).sort((a, b) => a.time - b.time);
      const boss = createWinterBoss(chart, events.length, stage.bossRound);
      const missed = events.find(event => event.type === 'tap' && event.time >= boss.start);
      assert.ok(missed);
      for (const event of events) {
        advanceWinterBoss(boss, event.time);
        strikeWinterBoss(boss, event === missed ? 'miss' : 'marvelous', event.time,
          { noteId: event.note.id, noteType: event.type });
      }
      assert.equal(boss.hitsTaken, 1);
      assert.equal(boss.damage, boss.target, chart.chartId);
      assert.ok(boss.playerHp > 0, chart.chartId);
    }
  }
});

test('the final boss round can regain armor after a weak hit', () => {
  const track = WINTER_CHARTS[findWinterStage('warden-overdrive').track];
  const boss = createWinterBoss(track.easy, 100, 3);
  for (let i = 0; i < 30; i++) strikeWinterBoss(boss, 'perfect', 0);
  const hp=1-boss.damage/boss.target;
  assert.ok(strikeWinterBoss(boss, 'bad', 0) > hp);
  assert.ok(boss.playerHp < 1);
});

test('Warden control windows preserve holds, warn before remapping, and are one-way after defeat', () => {
  for(const [round,id] of WINTER_BOSS_IDS.entries()){
    const files=WINTER_CHARTS[findWinterStage(id).track];
    for(const [difficulty,chart] of Object.entries(files)){
      const boss=createWinterBoss(chart,chart.notes.length,round+1);
      const planned=round===0||difficulty==='easy'?0:difficulty==='expert'?2:1;
      assert.equal(boss.control.length,planned,id+' '+difficulty);
      for(const control of boss.control){
        assert.ok(control.start-control.warning>=1800);
        assert.equal(winterControlAt(boss,control.warning-1),null);
        assert.equal(winterControlAt(boss,control.start),control);
        assert.equal(winterControlAt(boss,control.end),null);
        assert.equal(new Set(control.lanes).size,4);
        for(const note of chart.notes.filter(note=>note.type==='hold')){
          assert.ok(!(note.timeMs<control.start&&note.endTimeMs>control.start));
          assert.ok(!(note.timeMs<control.end&&note.endTimeMs>control.end));
        }
      }
      boss.damage=boss.target;
      const hp=boss.playerHp;
      assert.equal(winterBossPhase(boss,boss.start).pressure,'quiet');
      assert.equal(winterControlAt(boss,boss.control[0]?.start||0),null);
      assert.equal(strikeWinterBoss(boss,'miss',boss.start),0);
      advanceWinterBoss(boss,boss.phraseEnd+1000);
      assert.equal(boss.playerHp,hp);
      assert.equal(boss.damage,boss.target);
    }
  }
});
