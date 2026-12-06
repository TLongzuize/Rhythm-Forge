import { WINTER_EVENT, WINTER_TRACKS, WINTER_FEATURED_VOCALS, WINTER_MUSIC_GUIDE, winterLyricAt, WINTER_JOURNEY, WINTER_FORGE, WINTER_MASTERY_SHARDS, WINTER_SNOWFLAKES, WINTER_BOSS_IDS, WINTER_RESCUES, WINTER_CLUES, WINTER_SHORTCUTS, winterEncoreStages, winterSurveyWeek, winterSurveyForWeek, WINTER_COSMETICS, WINTER_ATTACK_NAMES, WINTER_INTERFERENCE_PROFILES, formerWinterBoss, winterSurveyStages, winterPhaseTitle } from './packs/winter-data.js';
export { WINTER_EVENT, WINTER_TRACKS, WINTER_FEATURED_VOCALS, WINTER_MUSIC_GUIDE, winterLyricAt, WINTER_JOURNEY, WINTER_FORGE, WINTER_MASTERY_SHARDS, WINTER_SNOWFLAKES, WINTER_BOSS_IDS, WINTER_RESCUES, WINTER_CLUES, WINTER_SHORTCUTS, winterEncoreStages, winterSurveyWeek, winterSurveyForWeek, WINTER_COSMETICS, WINTER_ATTACK_NAMES, WINTER_INTERFERENCE_PROFILES } from './packs/winter-data.js';

export function winterInterference(boss, pressure, settings, effects) {
  if(!boss||pressure!=='attack'||!settings.effects||settings.reducedMotion||effects.interference===false)return 0;
  return Math.max(0,Math.min(1,effects.strength??.75));
}
const winterUnit = value => Math.max(0,Math.min(1,value));
function winterSmooth(value) {
  const t=winterUnit(value);
  return t*t*(3-2*t);
}

export function winterAttackVisual(boss, phase, timeMs, strength, rate = 1) {
  const profile=WINTER_INTERFERENCE_PROFILES[boss.difficulty]||WINTER_INTERFERENCE_PROFILES.easy;
  const ramp=Math.min(240,boss.beat*.48);
  const power=strength*winterSmooth(Math.min(timeMs-phase.attackStart,phase.attackEnd-timeMs)/ramp);
  return {round:boss.round,profile,power,guardMs:profile.guardMs*rate,
    wave:Math.PI*(timeMs-phase.attackStart)/boss.beat,
    tint:['#a3ddff','#7bcddc','#df9bf0'][boss.round-1]};
}

export function winterNoteVisual(attack, delta, lane) {
  if(delta<=attack.guardMs||delta>=2100)return null;
  const {profile,round,wave}=attack;
  const approach=winterSmooth((delta-attack.guardMs)/345)*winterSmooth((2100-delta)/460)*attack.power;
  const skew=Math.sin(wave*.63+lane*1.45+delta/490);
  const swell=Math.sin(wave*.52-lane*.72+delta/690);
  return {
    laneOffset:profile.drift*approach*skew*(round===2?.64:1),
    visualDelta:delta+Math.min(550,delta-attack.guardMs)*profile.speed*approach*swell*(round===1?.42:1),
    opacity:1-profile.veil*approach*(round===1?.29:(.76+.24*skew)),
    tint:approach*(round===2?.72:.85),
    echoAlpha:round===3&&delta>attack.guardMs+190?approach*.8:0,
  };
}

export function winterReceptorVisual(attack, lane) {
  const {round,wave,profile,power}=attack;
  const swing=Math.sin(wave*.7+lane*Math.PI/2)*profile.receptor*power;
  return {laneOffset:swing*(round===2?.55:1), heightOffset:swing*(round===1?.68:.92),
    opacity:1-power*(round===2?.28:.51), squeeze:1+.26*power*Math.cos(wave*.7+lane*1.4)};
}
const winterBossScale = { easy: .73, normal: .78, hard: .83, expert: .87 };
const winterHpScale = { easy: .61, normal: .77, hard: .91, expert: 1 };
const winterDamage = { marvelous: 1, perfect: .95, great: .81, good: .44, ok: .15, bad: 0, miss: 0 };

export function eventIsAvailable(config, version) {
  const [major, minor] = String(version || '').split('.').map(Number);
  return major === config.availability.major && minor === config.availability.minor;
}

export function winterAsset(file) {
  return new URL('./public/winter/' + file, document.baseURI).href;
}

export function findWinterStage(id) {
  return WINTER_EVENT.chapters.flatMap(chapter => chapter.stages).find(stage => stage.id === id)
    || winterEncoreStages.find(stage => stage.id === id)
    || winterSurveyStages.find(stage => stage.id === id)
    || (id === WINTER_EVENT.finale.id ? WINTER_EVENT.finale : null)
    || (id === formerWinterBoss.id ? formerWinterBoss : null);
}

export function winterTrackAvailable(track, progress) {
  return !!track && !track.archived &&
    (track.id!=='reawakening'||winterStageUnlocked(findWinterStage('first-voice'),progress));
}

export const winterStageRewardIsBoss = stage => !!stage?.bossRound || stage === formerWinterBoss;

export function winterState(seasonal, ledger = []) {
  const local = seasonal?.[WINTER_EVENT.id] || {};
  const stages = local.stages || {};
  const core = WINTER_EVENT.chapters.map(chapter => !!stages[chapter.finish]?.cleared || chapter.legacy.some(id => {
    const evidence = stages[id];
    return evidence?.cleared && (evidence.campaignRevision || 1) === 1;
  }));
  const xp = ledger.filter(item => item.resource === 'winter-xp').reduce((sum, item) => sum + item.amount, 0);
  const shards = ledger.filter(item => item.resource === 'aurora-shards').reduce((sum, item) => sum + item.amount, 0);
  const unlocked = new Set(ledger.filter(item => item.resource === 'unlock' && item.rewardId).map(item => item.rewardId));
  WINTER_BOSS_IDS.forEach((id, index) => { if (stages[id]?.cleared) unlocked.add('warden-fragment-' + (index + 1)); });
  if (WINTER_BOSS_IDS.every(id => stages[id]?.cleared)) unlocked.add('warden-frame');
  if (Object.keys(local.expedition?.gauntletWins || {}).length) unlocked.add('warden-frame-gauntlet');
  const rewards = WINTER_JOURNEY.filter(item => item.threshold <= xp);
  return { ...local, stages, core, shards, xp, level: rewards.at(-1)?.level || 1, unlocked,
    complete: !!stages[WINTER_EVENT.finale.id]?.cleared };
}

export function winterStageUnlocked(stage, progress) {
  if (stage.id === WINTER_EVENT.finale.id) return progress.core.every(Boolean);
  if (stage.secret) return Object.keys(WINTER_CLUES).every(id => progress.expedition?.clues?.[id]);
  if (stage.encore || stage.survey) return progress.complete && (!stage.after || !!progress.stages[stage.after]?.cleared);
  const chapter = WINTER_EVENT.chapters.findIndex(item => item.stages.includes(stage));
  if (chapter < 0 || (chapter > 0 && !progress.core[chapter - 1])) return false;
  const cleared = id => !!progress.stages[id]?.cleared;
  const shortcut = WINTER_SHORTCUTS[WINTER_EVENT.chapters[chapter].id];
  if (shortcut?.target === stage.id && (progress.stages[shortcut.after]?.accuracy || 0) >= shortcut.accuracy) return true;
  return cleared(stage.id) || ((!stage.after || cleared(stage.after)) && (!stage.afterAny || stage.afterAny.some(cleared)));
}

export function winterStoryChange(account, action, id, now = Date.now()) {
  const progress = winterState(account.seasonal, account.ledger);
  const expedition = { ...progress.expedition };
  if (action === 'rescue') {
    if (!Object.hasOwn(WINTER_RESCUES, id) || !progress.stages['lantern-trail']?.cleared) throw Error('Relight the trail before choosing who to help.');
    expedition.rescue ||= { id, at: now };
  } else {
    const clue = WINTER_CLUES[id];
    if (!clue || !progress.stages[clue.after]?.cleared) throw Error('Explore that chapter before searching the prop.');
    expedition.clues = { ...expedition.clues, [id]: expedition.clues?.[id] || now };
  }
  return { ...account.seasonal, [WINTER_EVENT.id]: { stages: {}, ...account.seasonal?.[WINTER_EVENT.id], expedition } };
}

export function winterStoryLines(scene, progress) {
  const lines = [...(scene.dialogue || [])];
  const choice = progress.expedition?.rescue?.id;
  if ((scene.id === 'workshop' || scene.id === 'workshop-signal') && choice) {
    lines.push(['Tavi', choice === 'choir' ? 'The choir you helped is here to carry the signal.' : 'The line you held kept the relay alive. We can call the choir now.']);
  }
  if (scene.secret) lines.push(['Recording · First Voice', 'I was the village’s first bell keeper. The core carried my voice into the Warden’s frame.']);
  if (scene.id === WINTER_EVENT.finale.id && progress.stages['echo-route']?.cleared && progress.stages['crystal-route']?.cleared) {
    lines.push(['Mira', 'The Echo route answered with space. Crystal answered with speed. Tonight the square gets both rhythms.'],
      ['Frost Warden', 'Leave the second lantern lit. I want to hear the encore from here.']);
  }
  return lines;
}

export function winterBossJournal(plays) {
  return WINTER_BOSS_IDS.map((id, index) => {
    const rows = plays.filter(play => play.eventStageId === id && !play.practice);
    const clears = rows.filter(play => play.completed && !play.failed && play.bossHp === 0 && play.bossPlayerHp > 0 &&
      play.accuracy >= findWinterStage(id).requirement.accuracy && (!play.bossRematch || winterRematchMet(play)));
    const byDifficulty = ['easy','normal','hard','expert'].map(difficulty => {
      const times = clears.filter(play => play.difficulty === difficulty);
      return { difficulty, bestHp: Math.max(0, ...times.map(play => play.bossPlayerHp)),
        accuracy: Math.max(0, ...times.map(play => play.accuracy)), noMiss: times.some(play => play.result?.judgements?.miss === 0) };
    });
    return { id, index, attempts: rows.length, failures: rows.length - clears.length, byDifficulty };
  });
}

export function winterRematchMet(play) {
  if (play.bossRematch === 'health') return play.bossPlayerHp >= .9;
  if (play.bossRematch === 'combo') return play.totalObjects > 0 && play.maxCombo === play.totalObjects;
  return true;
}

export function winterGauntletWin(play, prior) {
  if (!play.bossRun || play.eventStageId !== WINTER_BOSS_IDS[2]) return null;
  const matching = [...prior.filter(row => row.bossRun === play.bossRun && row.difficulty === play.difficulty), play]
    .sort((a, b) => a.completedAt - b.completedAt);
  if (matching.length !== WINTER_BOSS_IDS.length || matching.some((row, index) =>
      row.eventStageId !== WINTER_BOSS_IDS[index] || !row.completed || row.failed || row.practice || row.autoplay || row.bossRematch ||
      !Number.isFinite(row.completedAt) || (index > 0 && row.completedAt <= matching[index - 1].completedAt) ||
      row.bossHp !== 0 || !Number.isFinite(row.bossPlayerHp) || row.bossPlayerHp <= 0 || row.bossPlayerHp > 1 ||
      row.accuracy < findWinterStage(WINTER_BOSS_IDS[index]).requirement.accuracy)) return null;
  if (matching[0].bossStartHp !== 1 || matching.slice(1).some((row, index) => !Number.isFinite(row.bossStartHp) ||
      Math.abs(row.bossStartHp - Math.min(1, matching[index].bossPlayerHp + .12)) > .00001)) return null;
  return { at: play.completedAt, hp: play.bossPlayerHp, score: matching.reduce((sum, row) => sum + row.score, 0) };
}

const wardenLaneLayouts={
  inner:[0,2,1,3],
  mirror:[3,2,1,0],
  rotate:[3,0,1,2],
};
export function winterControlAt(boss,timeMs){
  if(!boss||boss.damage>=boss.target)return null;
  return boss.control?.find(window=>timeMs>=window.warning&&timeMs<window.end)||null;
}

function wardenControlWindows(notes,duration,beat,round,difficulty){
  if(round===1||difficulty==='easy')return [];
  let soundEnd=0;
  const boundaries=[];
  for(const note of notes){
    if(note.timeMs-soundEnd>=244)boundaries.push({at:(soundEnd+note.timeMs)/2,gap:note.timeMs-soundEnd});
    soundEnd=Math.max(soundEnd,note.endTimeMs||note.timeMs);
  }
  const sections=difficulty==='expert'?[[.28,.56],[.57,.84]]:[[.40,.76]];
  const windows=[];
  for(const [from,to] of sections){
    const span=boundaries.filter(boundary=>boundary.at>=duration*from&&boundary.at<=duration*to);
    if(span.length<2)continue;
    const start=span[0].at;
    const end=span.find(boundary=>boundary.at>=start+Math.max(2500,beat*6))?.at;
    if(!end)continue;
    const mode=difficulty==='normal'?'inner':round===2?'mirror':'rotate';
    const name={inner:'Inner lanes swap',mirror:'Mirror lanes',rotate:'Rotate lanes'}[mode];
    windows.push({warning:start-Math.max(1800,beat*4),start,end,name,lanes:wardenLaneLayouts[mode]});
  }
  return windows;
}

export function createWinterBoss(chart, objects, round, { hp = 1, training = false } = {}) {
  const tempo = chart.metadata.bpm || 120, beat = 60_000 / tempo, bar = (round===3&&chart.chartId.includes('volatile-reaction')?7:4) * beat;
  const duration = chart.metadata.audioDurationMs, offset = (chart.metadata.offsetMs || 0) % bar;
  const phrase = measure => Math.round((duration * measure - offset) / bar) * bar + offset;
  const difficulty = chart.metadata.difficulty;
  const chords = [];
  let longestRest = null, tail = null, lastSound = 0;
  for (let index = 0; index < chart.notes.length; index++) {
    const note = chart.notes[index], gap = note.timeMs - lastSound;
    if (lastSound > duration * .15 && note.timeMs < duration * .82 && gap >= 650 && gap > (longestRest?.duration || 0)) {
      longestRest = { start: Math.max(lastSound, note.timeMs - 2 * beat), hit: note.timeMs, duration: gap };
    }
    if (!tail && note.type === 'hold' && note.endTimeMs > duration * .42) tail = note;
    lastSound = Math.max(lastSound, note.endTimeMs || note.timeMs);
    const before = chart.notes[index - 1];
    if (before?.timeMs === note.timeMs && before.lane !== note.lane && note.timeMs > duration * .20 && note.timeMs < duration * .80) {
      if (chords.at(-1)?.at !== note.timeMs) chords.push({ at: note.timeMs, ids: new Set([before.id]) });
      chords.at(-1).ids.add(note.id);
    }
  }
  const chord = chords[Math.floor(chords.length / 2)];
  const control=training?[]:wardenControlWindows(chart.notes,duration,beat,round,difficulty);
  return { round, difficulty, damage: 0, target: Math.max(1, objects * ((winterBossScale[difficulty] || .73) + .02 * (round - 1))),
    duration, beat, start: Math.max(4 * beat, phrase(.10), (chart.notes[0]?.timeMs || 0)),
    phaseMarks: [phrase(.33), phrase(.67)], resonance: .2, playerHp: hp,
    cleanHits: 0, hitsTaken: 0, training,
    control, chord, chordHits: new Set(), rest: longestRest, tail, tailDone: false, vulnerableUntil: -1,
    phraseStart: round === 3 ? phrase(.58) : -1, phraseEnd: round === 3 ? phrase(.70) : -1,
    phraseBroken: false, phraseDone: false, aided: false, trail: [], message: '', messageUntil: -1 };
}
export function winterBossPhase(boss, timeMs) {
  if(boss.damage>=boss.target)return {phase:3,name:'Armor shattered',pressure:'quiet',mechanic:''};

  const phase = timeMs < boss.phaseMarks[0] ? 0 : timeMs < boss.phaseMarks[1] ? 1 : 2;
  const cycle = (boss.round === 1 ? 16 : boss.round === 2 ? 12 : 8) * boss.beat;
  const inCycle = (timeMs - boss.start) % cycle;
  const attack = (boss.round === 1 ? 3 : 4) * boss.beat;
  const live = timeMs >= boss.start && timeMs < boss.duration - boss.beat;
  const ambush = boss.rest && timeMs >= boss.rest.start && timeMs < boss.rest.hit + boss.beat;
  const pressure = ambush ? timeMs < boss.rest.hit ? 'warning' : 'attack' : !live ? 'quiet' :
    inCycle >= cycle - attack ? 'attack' : inCycle >= cycle - attack - 2 * boss.beat ? 'warning' : 'quiet';
  const mechanic = ambush ? 'Counter after the rest' : timeMs <= boss.vulnerableUntil && timeMs >= 0 ? 'Armor cracked' :
    boss.chord && timeMs >= boss.chord.at - 2 * boss.beat && timeMs < boss.chord.at + boss.beat ? '◇ Strike the marked chord' :
    boss.tail && timeMs >= boss.tail.endTimeMs - 2 * boss.beat && timeMs < boss.tail.endTimeMs + boss.beat ? 'Release on the hold tail' :
    boss.round === 3 && timeMs >= boss.phraseStart - 2 * boss.beat && timeMs < boss.phraseEnd ? 'Keep combo through the chorus' : '';
  const attackStart=ambush?boss.rest.hit:timeMs-inCycle+cycle-attack;
  const attackEnd=ambush?boss.rest.hit+boss.beat:Math.min(timeMs-inCycle+cycle,boss.duration-boss.beat);
  return { phase, name: winterPhaseTitle[phase], pressure, mechanic, attackStart, attackEnd };
}

function winterBossMessage(boss, text, at) {
  boss.message = text;
  boss.messageUntil = at + 2 * boss.beat;
}

export function advanceWinterBoss(boss, timeMs) {
  if (boss.round !== 3 || boss.damage >= boss.target) return;
  if (!boss.aided && timeMs >= boss.phraseStart - 2 * boss.beat) {
    boss.aided = true;
    if (boss.playerHp > 0) boss.playerHp = Math.min(1, boss.playerHp + .10);
    winterBossMessage(boss, 'Warden grounds the core · +10% HP', timeMs);
  }
  // Wait for the final note's late judgement window to close.
  if (!boss.phraseDone && timeMs >= boss.phraseEnd + 220) {
    boss.phraseDone = true;
    if (boss.phraseBroken) boss.damage = Math.max(0, boss.damage - boss.target * .02);
    else boss.vulnerableUntil = timeMs + 4 * boss.beat;
    winterBossMessage(boss, boss.phraseBroken ? 'The missed phrase restored armor' : 'Chorus held · weak point exposed', timeMs);
  }
}

export function strikeWinterBoss(boss, judgement, timeMs, { sameMissedHold = false, noteId, noteType } = {}) {
  if (boss.damage >= boss.target) return 0;
  const active = winterBossPhase(boss, timeMs).pressure === 'attack';
  const weak = judgement === 'miss' || judgement === 'bad';
  const hp = boss.playerHp;
  const tail = boss.tail?.id === noteId && noteType === 'hold-tail' && !boss.tailDone;
  if (tail) {
    boss.tailDone = true;
    if (!weak) { boss.vulnerableUntil = timeMs + 2 * boss.beat; winterBossMessage(boss, 'Clean release · armor exposed', timeMs); }
  }
  if (!weak && noteType !== 'hold-tail' && boss.chord?.ids.has(noteId)) {
    boss.chordHits.add(noteId);
    if (boss.chordHits.size === boss.chord.ids.size) {
      boss.vulnerableUntil = timeMs + 3 * boss.beat;
      winterBossMessage(boss, 'Chord broke the armor', timeMs);
    }
  }
  if (weak && !sameMissedHold) {
    const miss = judgement === 'miss';
    const penalty = ((miss ? .15 : .085) + .035 * boss.round + (active ? .15 : 0) + (tail ? .06 : 0)) * (winterHpScale[boss.difficulty]||1);
    boss.playerHp = Math.max(boss.training ? .05 : 0, boss.playerHp - penalty);
    boss.hitsTaken++;
    boss.cleanHits = 0;
    if (boss.round === 3 && timeMs >= boss.phraseStart && timeMs < boss.phraseEnd) boss.phraseBroken = true;
    if (noteId && hp > boss.playerHp) boss.trail.push({ at: timeMs, hp: boss.playerHp, lost: hp - boss.playerHp,
      cause: tail ? 'Hold release' : active ? 'Warden attack' : 'Guard broken' });
    if (boss.round === 3) boss.damage = Math.max(0, boss.damage - (active ? 3 : 1));
  } else if (!weak) {
    const armor = timeMs <= boss.vulnerableUntil ? 1.30 : active && boss.round === 1 ? .70 : 1;
    boss.damage = Math.min(boss.target, boss.damage + (winterDamage[judgement] || 0) * armor);
    if (judgement === 'marvelous' || judgement === 'perfect') {
      boss.cleanHits++;
      if (boss.playerHp > 0 && boss.cleanHits % 16 === 0) boss.playerHp = Math.min(1, boss.playerHp + (boss.round === 2 ? .07 : .04));
    } else boss.cleanHits = 0;
  }
  boss.resonance = Math.min(1, Math.max(.08, boss.resonance + (judgement === 'miss' ? -.1 : (winterDamage[judgement] || 0) * .015)));
  return Math.max(0, 1 - boss.damage / boss.target);
}

function winterTransaction(owner, resource, type, key, amount, timestamp, rewardId) {
  return { id: resource + ':' + key, accountId: owner, resource, type, amount, sourceId: key, timestamp, version: WINTER_EVENT.id, ...(rewardId ? { rewardId } : {}) };
}
export function winterPlayProgress(play, account, ledger, prior = []) {
  const previous = winterState(account.seasonal, ledger);
  const stage = findWinterStage(play.eventStageId);
  if (!stage || !play.completed || play.failed || play.autoplay || play.practice || !winterStageUnlocked(stage, previous) ||
      (stage.minimumDifficulty && play.difficulty === 'easy')) return { seasonal: account.seasonal, awards: [], cleared: false };
  const requirement = stage.requirement;
  const cleared = play.accuracy >= requirement.accuracy && play.maxCombo >= (requirement.combo || 0) &&
    play.holdsCompleted >= (requirement.holds || 0) && play.chordHits >= (requirement.chords || 0) &&
    (!stage.bossRound || (play.bossHp === 0 && play.bossPlayerHp > 0 && winterRematchMet(play))) &&
    (!stage.survey || (Number.isSafeInteger(play.surveyWeek) && play.surveyWeek >= 0 && winterSurveyForWeek(play.surveyWeek) === stage));
  if (!cleared) return { seasonal: account.seasonal, awards: [], cleared: false };
  const old = previous.stages[stage.id];
  const stamp = play.completedAt, owner = play.accountId;
  const stages = { ...previous.stages, [stage.id]: {
    cleared: true, campaignRevision: old?.cleared ? old.campaignRevision || 1 : 2, date: old?.date || stamp,
    score: Math.max(old?.score || 0, play.score), accuracy: Math.max(old?.accuracy || 0, play.accuracy),
  } };
  const expedition = { ...previous.expedition };
  if (stage.survey) expedition.surveys = { ...expedition.surveys, [play.surveyWeek]: Math.max(play.score, expedition.surveys?.[play.surveyWeek] || 0) };
  const gauntlet = winterGauntletWin(play, prior);
  if (gauntlet && gauntlet.score > (expedition.gauntletWins?.[play.difficulty]?.score || 0)) {
    expedition.gauntletWins = { ...expedition.gauntletWins, [play.difficulty]: gauntlet };
  }
  const seasonal = { ...(account.seasonal || {}), [WINTER_EVENT.id]: {
    ...account.seasonal?.[WINTER_EVENT.id], eventId: WINTER_EVENT.id, eventName: WINTER_EVENT.name,
    season: 2026, gameVersion: play.gameVersion, stages, expedition,
    ...(stage === WINTER_EVENT.finale ? { completedAt: previous.completedAt || stamp } : {}),
  } };
  const ids = new Set(ledger.map(row => row.id));
  const awards = [];
  function add(row) {
    if (ids.has(row.id)) return;
    ids.add(row.id);
    awards.push(row);
  }
  const key = WINTER_EVENT.id + ':stage:' + stage.id;
  add(winterTransaction(owner, 'winter-xp', 'earn', key, winterStageRewardIsBoss(stage) ? 150 : stage === WINTER_EVENT.finale ? 180 : 75, stamp, stage.id));
  add(winterTransaction(owner, 'aurora-shards', 'earn', key, winterStageRewardIsBoss(stage) ? 38 : 23, stamp, stage.id));
  const masteryKey = WINTER_EVENT.id + ':mastery:' + stage.id + ':' + play.difficulty;
  if (play.accuracy >= 90) {
    const rewardId = stage.id + ':' + play.difficulty;
    add(winterTransaction(owner, 'winter-xp', 'earn', masteryKey, 65, stamp, rewardId));
    add(winterTransaction(owner, 'aurora-shards', 'earn', masteryKey, WINTER_MASTERY_SHARDS, stamp, rewardId));
  }
  const xp = previous.xp + awards.filter(item => item.resource === 'winter-xp').reduce((sum, item) => sum + item.amount, 0);
  for (const item of WINTER_JOURNEY) {
    if (item.threshold <= xp) add(winterTransaction(owner, 'unlock', 'unlock', WINTER_EVENT.id + ':journey:' + item.id, 1, stamp, item.id));
  }
  if (stage === WINTER_EVENT.finale) add(winterTransaction(owner, 'unlock', 'unlock', WINTER_EVENT.id + ':finale', 1, stamp, 'aurora-guardian'));
  return { seasonal, awards, cleared: true };
}

export function craftWinterCosmetic(account, cosmeticId, time = Date.now()) {
  const item = WINTER_FORGE.find(entry => entry.id === cosmeticId), ledger = account.ledger || [];
  const progress = winterState(account.seasonal, ledger);
  if (!item || !progress.core[1]) throw Error('Restore the Clockwork Workshop to open the Gift Forge.');
  if (progress.unlocked.has(item.id)) throw Error('This cosmetic is already in the collection.');
  if (progress.shards < item.price) throw Error('You need more Aurora Shards to craft this item.');
  const key = WINTER_EVENT.id + ':craft:' + item.id;
  return [
    ...ledger,
    winterTransaction(account.id, 'aurora-shards', 'spend', key, -item.price, time, item.id),
    winterTransaction(account.id, 'unlock', 'unlock', key, 1, time, item.id),
  ];
}

export function discoverWinterSnowflake(account, id, time = Date.now()) {
  if (!WINTER_SNOWFLAKES.includes(id)) throw Error('This snowflake does not belong to the expedition.');
  const ledger = account.ledger || [], key = WINTER_EVENT.id + ':snowflake:' + id;
  if (ledger.some(item => item.sourceId === key)) return ledger;
  const updated = [...ledger, winterTransaction(account.id, 'winter-xp', 'earn', key, 55, time, 'snowflake-' + id)];
  const discoveries = updated.filter(item => item.sourceId.startsWith(WINTER_EVENT.id + ':snowflake:')).length;
  const { xp } = winterState(account.seasonal, updated);
  for (const item of WINTER_JOURNEY) {
    const id = WINTER_EVENT.id + ':journey:' + item.id;
    if (item.threshold <= xp && !updated.some(row => row.sourceId === id)) {
      updated.push(winterTransaction(account.id, 'unlock', 'unlock', id, 1, time, item.id));
    }
  }
  if (discoveries === WINTER_SNOWFLAKES.length) updated.push(winterTransaction(account.id, 'unlock', 'unlock', WINTER_EVENT.id + ':snowflake-complete', 1, time, 'hidden-snowflake'));
  return updated;
}
