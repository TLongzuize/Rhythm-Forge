import { LUNAR_CHAPTERS, LUNAR_DIFFICULTIES, LUNAR_EVENT_ID, LUNAR_ID, LUNAR_STAGES, LUNAR_SEALS, LUNAR_COSMETICS } from './story.js';
import { LUNAR_RELEASE_ASSETS } from './release-assets.js';

const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

export function lunarRecordIsTrusted(record) {
  if (!record?.active || record.id !== LUNAR_ID || record.manifest.version !== '1.0.0' ||
      record.manifest.artwork !== 'artwork/event-key-art.jpg' ||
      !Object.keys(LUNAR_RELEASE_ASSETS).length || record.songs?.length !== LUNAR_STAGES.length) return false;
  return Object.keys(record.entries ?? {}).length === Object.keys(LUNAR_RELEASE_ASSETS).length &&
    Object.entries(LUNAR_RELEASE_ASSETS).every(([path, digest]) => record.entries?.[path]?.sha256 === digest) &&
    LUNAR_STAGES.every(stage => record.songs.some(song => song.id === stage.id && song.audio === 'audio/' + stage.id + '.mp3' &&
      song.artwork === 'artwork/' + stage.id + '.jpg' &&
      song.charts.length === 4 && LUNAR_DIFFICULTIES.every(difficulty => song.charts.some(chart =>
        chart.path === 'charts/' + stage.id + '-' + difficulty + '.json' && chart.metadata.difficulty === difficulty))));
}

export function lunarStage(id) { return LUNAR_STAGES.find(stage => stage.id === id); }

export function lunarPassport(seasonal) { return seasonal?.[LUNAR_EVENT_ID] ?? { stages:{}, seals:{}, equipped:{} }; }

export function lunarStageUnlocked(passport, id) {
  const index = LUNAR_STAGES.findIndex(stage => stage.id === id);
  return index >= 0 && LUNAR_STAGES.slice(0, index).every(stage => Object.keys(passport.stages?.[stage.id] ?? {}).length);
}

export function lunarChapterProgress(passport) {
  return LUNAR_CHAPTERS.map(chapter => ({
    ...chapter,
    open:lunarStageUnlocked(passport,chapter.stages[0][0]),
    cleared:chapter.stages.filter(([id]) => Object.keys(passport.stages?.[id] ?? {}).length).length,
  }));
}

function bestEvidence(prior, next) {
  if (!prior) return next;
  if (!next) return prior;
  const best = next.accuracy > prior.accuracy || next.accuracy === prior.accuracy && next.score > prior.score ? next : prior;
  return { ...best, mastered: !!prior.mastered || !!next.mastered, date:Math.min(prior.date,next.date) };
}

export function nextLunarProgress(play, account, stage, bossHp) {
  const seasonal = account.seasonal ?? {};
  const passport = lunarPassport(seasonal);
  if (!stage || !lunarStageUnlocked(passport,stage.id) || !play.completed || play.practice || play.autoplay ||
      play.failed || play.rate !== 1 || !LUNAR_DIFFICULTIES.includes(play.difficulty) ||
      play.accuracy < 75 || stage.boss && bossHp !== 0) return { awards:[], seasonal, cleared:false };
  const stageProgress = passport.stages?.[stage.id] ?? {};
  const old = stageProgress[play.difficulty];
  const next = bestEvidence(old, {
    score:play.score, accuracy:play.accuracy, grade:play.grade, date:play.completedAt,
    mastered:!!stage.boss && play.accuracy >= 95 && play.bossPlayerHp >= .8,
  });
  return { awards:[], cleared:true, seasonal:{...seasonal,[LUNAR_EVENT_ID]:{
    ...passport, stages:{...passport.stages,[stage.id]:{...stageProgress,[play.difficulty]:next}},
  }}};
}

export function mergeLunarPassports(previous, incoming, choose) {
  const stages = {};
  for (const {id} of LUNAR_STAGES) {
    for (const difficulty of LUNAR_DIFFICULTIES) {
      const evidence = bestEvidence(previous.stages?.[id]?.[difficulty], incoming.stages?.[id]?.[difficulty]);
      if (evidence) (stages[id] ??= {})[difficulty] = evidence;
    }
  }
  const seals = {};
  for (const [id] of LUNAR_SEALS) {
    const dates = [previous.seals?.[id], incoming.seals?.[id]].filter(Number.isFinite);
    if (dates.length) seals[id] = Math.min(...dates);
  }
  return { stages, seals, equipped:{...(choose(previous,incoming).equipped || {})} };
}

export function validateLunarPassport(passport) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const date = value => Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000;
  if (!object(passport) || !object(passport.stages) || !object(passport.seals) || !object(passport.equipped)) return false;
  for (const [id, difficulties] of Object.entries(passport.stages)) {
    if (!lunarStage(id) || !lunarStageUnlocked(passport,id) || !object(difficulties) || !Object.keys(difficulties).length) return false;
    for (const [difficulty, evidence] of Object.entries(difficulties)) {
      if (!LUNAR_DIFFICULTIES.includes(difficulty) || !object(evidence) || !date(evidence.date) ||
          !Number.isFinite(evidence.accuracy) || evidence.accuracy < 75 || evidence.accuracy > 100 ||
          !Number.isSafeInteger(evidence.score) || evidence.score < 0 || evidence.score > 1_000_000 ||
          !['SS','S','A','B','C','D','F'].includes(evidence.grade) || typeof evidence.mastered !== 'boolean' ||
          evidence.mastered && (!lunarStage(id).boss || evidence.accuracy < 95)) return false;
    }
  }
  const sealed = Object.entries(passport.seals).every(([id, time]) =>
    date(time) && LUNAR_SEALS.some(([key,,,stage]) => key === id && !!passport.stages[stage]));
  const achievements = lunarAchievements(passport);
  return sealed && Object.entries(passport.equipped).every(([slot,id]) =>
    LUNAR_COSMETICS.some(([key,,kind,achievement]) => key === id && slot === kind && achievements.has(achievement)));
}

export function lunarClaimSeal(passport, id, now) {
  const seal = LUNAR_SEALS.find(item => item[0] === id);
  if (!seal || !passport.stages?.[seal[3]] || own(passport.seals ?? {},id)) return passport;
  return { ...passport, seals:{...passport.seals,[id]:now} };
}

export function lunarEquip(passport, id) {
  const cosmetic = LUNAR_COSMETICS.find(item => item[0] === id);
  if (!cosmetic || !lunarAchievements(passport).has(cosmetic[3])) return passport;
  const equipped = {...passport.equipped};
  if (equipped[cosmetic[2]] === id) delete equipped[cosmetic[2]];
  else equipped[cosmetic[2]] = id;
  return {...passport,equipped};
}

export const LUNAR_ACHIEVEMENTS = [
  ['first-light','First Light','Clear the first Market stage.'],
  ['flower-market','Flower Market','Clear the last stage of the Market chapter.'],
  ['parade-returns','The Parade Returns','Clear the last stage of the Drums chapter.'],
  ['river-remembered','River Remembered','Clear the last stage of the River chapter.'],
  ['the-first-dawn','The First Dawn','Clear the last stage of the Forge chapter.'],
  ['hollow-lan-tamer','Hollow Lân Tamer','Defeat Hollow Lân.'],
  ['mirror-breaker','Mirror Breaker','Defeat The Mirror Current.'],
  ['the-last-repeat','The Last Repeat','Defeat Vô Niên.'],
  ['four-roads-one-spring','Four Roads, One Spring','Clear all fifteen stages.'],
  ['market-regular','Market Regular','Clear all Market arrangements on Normal or higher.'],
  ['drumline-veteran','Drumline Veteran','Clear all Drums arrangements on Normal or higher.'],
  ['lantern-listener','Lantern Listener','Clear all River arrangements on Normal or higher.'],
  ['forge-walker','Forge Walker','Clear all Forge arrangements on Normal or higher.'],
  ['hard-won-spring','Hard-Won Spring','Clear all stages on Hard.'],
  ['expert-witness','Expert Witness','Clear all stages on Expert.'],
  ['perfect-offering','Perfect Offering','Earn SS on SPRING RUSH in the campaign.'],
  ['lantern-collector','Lantern Collector','Find all twelve Lantern Seals.'],
  ['year-carried-forward','A Year Carried Forward','Complete the campaign and defeat every boss on Hard or Expert at 95% or higher with at least 80% HP.'],
];

export function lunarAchievements(passport) {
  const stages = passport.stages ?? {};
  const clears = (id, difficulty) => difficulty ? !!stages[id]?.[difficulty] : !!Object.keys(stages[id] ?? {}).length;
  const all = LUNAR_STAGES.every(stage => clears(stage.id));
  const bosses = LUNAR_STAGES.filter(stage => stage.boss);
  const chapterEnd = LUNAR_CHAPTERS.map(chapter => clears(chapter.stages.at(-1)[0]));
  const chapterComplete = LUNAR_CHAPTERS.map(chapter => chapter.stages.every(([id]) =>
    ['normal','hard','expert'].some(difficulty => clears(id,difficulty))));
  const flags = [
    clears(LUNAR_STAGES[0].id), ...chapterEnd, ...bosses.map(stage => clears(stage.id)), all, ...chapterComplete,
    LUNAR_STAGES.every(stage => clears(stage.id,'hard')),
    LUNAR_STAGES.every(stage => clears(stage.id,'expert')),
    Object.values(stages['spring-rush'] ?? {}).some(play => play.grade === 'SS'),
    LUNAR_SEALS.every(([id]) => own(passport.seals ?? {},id)),
    all && bosses.every(stage => ['hard','expert'].some(difficulty => stages[stage.id]?.[difficulty]?.mastered)),
  ];
  return new Set(LUNAR_ACHIEVEMENTS.filter((_,index) => flags[index]).map(([id]) => id));
}
