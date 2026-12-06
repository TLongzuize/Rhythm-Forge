import { isPackChartId, masteryForPlay, totalRfPoints } from './rf-points.js';
import { normalizeScoreGrade } from './score-v2.js';

export const FORGE_PROGRESSION_VERSION = 'forge-xp-1';
const FORGE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const FORGE_WEEK_ORIGIN = Date.UTC(1970, 0, 5);
const forgeMasteries = ['Bronze', 'Silver', 'Gold', 'Diamond', 'Master'];
const weekFor = timestamp => Math.max(0, Math.floor((timestamp - FORGE_WEEK_ORIGIN) / FORGE_WEEK_MS));

export function forgeRankCounts(records) {
  const priority={SS:3,S:2,A:1};
  const best=new Map();
  for(const play of records){
    if(isPackChartId(play.chartId)||!play.ranked||!play.completed||play.failed||play.practice||play.trainer||play.autoplay||!play.songGroup)continue;
    const grade=normalizeScoreGrade(play.grade ?? play.result?.grade);
    if(!Object.hasOwn(priority,grade))continue;
    const previous=best.get(play.songGroup);
    if(!previous||priority[grade]>priority[previous])best.set(play.songGroup,grade);
  }
  const counts={SS:0,S:0,A:0};
  for(const grade of best.values())counts[grade]++;
  return counts;
}

export function forgeLevel(xp) {
  const threshold = level => 40 * (level - 1) ** 2 + 60 * (level - 1);
  const level = Math.max(1, Math.floor(1 + (-60 + Math.sqrt(3600 + 160 * Math.max(0, xp))) / 80));
  return { level, start: threshold(level), next: threshold(level + 1) };
}

export const forgeChallenges = count => [
  { id: 'explore', title: 'Library tour', target: Math.max(1, Math.min(3, count)), xp: 30,
    progress: plays => new Set(plays.filter(play => !play.practice && !play.trainer).map(play => play.songGroup)).size },
  { id: 'accuracy', title: 'Clean take', target: 1, xp: 20,
    progress: plays => plays.some(play => !play.practice && play.accuracy >= 90) ? 1 : 0 },
  { id: 'practice', title: 'Practice with intent', target: 2, xp: 25,
    progress: plays => plays.filter(play => play.practice || play.trainer).length },
  { id: 'technical', title: 'Technical step', target: 1, xp: 25,
    progress: plays => plays.some(play => (play.unifiedDifficulty?.rating || 0) >= 2 && play.accuracy >= 80) ? 1 : 0 },
];

const forgeAchievementDefinitions=[
  ['first-clear','First clear','Play','Finish a standard run.',1,'♪'],
  ['sharp-focus','Sharp focus','Play','Finish a ranked run with 98% accuracy.',1,'◎'],
  ['combo-100','One hundred in a row','Play','Reach a 100-note combo in a ranked run.',100,'✦'],
  ['full-combo','Every note','Play','Full combo a ranked chart of at least 25 objects.',1,'◇'],
  ['technical-clear','Technical clear','Play','Reach 92% on a ranked chart rated 2.50 or higher.',1,'▤'],
  ['locked-in','Locked in','Timing','Record 60 or more timed inputs with mean absolute error at or below 21 ms.',1,'⌖'],
  ['steady-hands','Steady hands','Timing','Record 100 timed inputs, with a timing spread of at most 25 ms.',1,'≋'],
  ['hold-keeper','Hold keeper','Timing','Clear 20 hold tails in one ranked song.',20,'↧'],
  ['new-height','New height','Progression','Improve your best score on a ranked chart.',1,'↗'],
  ['rp-100','100 Rhythm Points','Progression','Reach 100 total RP.',100,'◆'],
  ['rp-300','300 Rhythm Points','Progression','Reach 300 total RP.',300,'◈'],
  ['level-5','Forge level five','Progression','Reach Forge level 5.',5,'♜'],
  ['level-10','Forge level ten','Progression','Reach Forge level 10.',10,'♛'],
  ['explorer','Library explorer','Progression','Clear 10 different ranked songs.',10,'◉'],
  ['mastery-gold-three','Mastery trio','Progression','Reach Gold mastery or higher on three ranked songs.',3,'✧'],
  ['collection-3','Wardrobe collector','Progression','Earn three collection unlocks.',3,'◆'],
  ['trainer-three','Focused repetition','Practice','Finish three pattern trainer attempts.',3,'⌘'],
  ['practice-variety','Practice circuit','Practice','Finish practice segments on three different songs.',3,'↻'],
  ['sections-revisited','Return to the break','Practice','Reach an accuracy goal in focused practice.',1,'↩'],
  ['winter-first','Light in the snow','Winter Forge','Clear the first Winter Forge song.',1,'❋'],
  ['winter-routes','Two paths through the ice','Winter Forge','Clear both Cavern routes.',2,'◇'],
  ['winter-warden','Keeper of the Core','Winter Forge','Defeat all three Frost Warden rounds.',3,'❄'],
  ['winter-finale','The lights are home','Winter Forge','Complete Aurora Symphony.',1,'✷'],
  ['winter-secret','A voice kept safe','Winter Forge','Recover and play a hidden recording.',1,'✴'],
];
export const FORGE_ACHIEVEMENT_TITLES={
  'locked-in':'On the Beat','rp-300':'Forge Virtuoso','winter-warden':'Keeper of the Core',
};
export const FORGE_ACHIEVEMENT_FRAMES={
  'steady-hands':{id:'achievement-steady-hands',name:'Silver Pulse',color:'#acd8f4'},
  'winter-finale':{id:'achievement-winter-finale',name:'Lantern Keeper',color:'#ffc783'},
};
export function forgeEarnedProfileRewards(ledger){
  const earned=new Set(ledger.filter(row=>row.type==='unlock'&&row.sourceId==='achievement:'+row.rewardId).map(row=>row.rewardId));
  return {
    titles:Object.entries(FORGE_ACHIEVEMENT_TITLES).filter(([id])=>earned.has(id)).map(([,title])=>title),
    frames:Object.entries(FORGE_ACHIEVEMENT_FRAMES).filter(([id])=>earned.has(id)).map(([,frame])=>frame),
  };
}
function forgeAchievementProgress(records,progression,passport){
  const ranked=records.filter(play=>!isPackChartId(play.chartId)&&play.ranked&&play.completed&&!play.failed&&!play.practice&&!play.trainer&&!play.autoplay&&!play.replayMode);
  const clears=records.filter(play=>!isPackChartId(play.chartId)&&play.completed&&!play.failed&&!play.autoplay&&!play.replayMode&&play.accuracy>=55);
  const has=condition=>ranked.some(condition)?1:0;
  const peak=read=>ranked.reduce((top,play)=>Math.max(top,read(play)||0),0);
  const passed=id=>passport?.stages?.[id]?.cleared?1:0;
  return {
    'first-clear':clears.some(play=>!play.practice&&!play.trainer)?1:0,
    'sharp-focus':has(play=>play.accuracy>=98),
    'combo-100':peak(play=>play.maxCombo),
    'full-combo':has(play=>play.maxCombo===play.totalObjects&&play.totalObjects>=25),
    'technical-clear':has(play=>play.unifiedDifficulty?.rating>=2.5&&play.accuracy>=92),
    'locked-in':has(play=>play.analysis?.timing?.overall?.sampleSize>=60&&play.meanAbsoluteErrorMs!=null&&play.meanAbsoluteErrorMs<=21),
    'steady-hands':has(play=>play.analysis?.timing?.overall?.sampleSize>=100&&play.analysis.timing.overall.standardDeviationMs!=null&&play.analysis.timing.overall.standardDeviationMs<=25),
    'hold-keeper':peak(play=>play.holdsCompleted),
    'rp-100':progression.totalRp,'rp-300':progression.totalRp,'level-5':progression.level,'level-10':progression.level,
    'explorer':new Set(ranked.map(play=>play.songGroup).filter(Boolean)).size,
    'mastery-gold-three':new Set(ranked.filter(play=>forgeMasteries.indexOf(masteryForPlay(play))>=2).map(play=>play.songGroup).filter(Boolean)).size,
    'collection-3':progression.collections.length,
    'trainer-three':clears.filter(play=>play.trainer).length,
    'practice-variety':new Set(clears.filter(play=>play.practice&&!play.trainer).map(play=>play.songGroup).filter(Boolean)).size,
    'sections-revisited':clears.some(play=>play.practice&&!play.trainer&&play.result?.practiceGoal?.kind==='accuracy'&&play.result.practiceGoal.success)?1:0,
    'winter-first':passed('lantern-trail'),'winter-routes':passed('echo-route')+passed('crystal-route'),
    'winter-warden':passed('warden-armor')+passed('warden-blizzard')+passed('warden-overdrive'),
    'winter-finale':passed('aurora-symphony'),'winter-secret':passed('first-voice'),
  };
}

export function forgeAchievementCards(records,progression,passport){
  const earned=new Set(progression.achievements.map(award=>award.rewardId));
  const progress=forgeAchievementProgress(records,progression,passport);
  return forgeAchievementDefinitions.map(([id,title,category,description,target,symbol])=>({
    id,title,category,description,target,symbol,reward:FORGE_ACHIEVEMENT_TITLES[id]||FORGE_ACHIEVEMENT_FRAMES[id]?.name,earned:earned.has(id),value:earned.has(id)?target:Math.min(target,progress[id]||0),
    rare:['locked-in','steady-hands','rp-300','level-10','mastery-gold-three','winter-warden','winter-finale','winter-secret'].includes(id),
  }));
}

export function deriveForgeProgression(records, ledger, libraryCount = 0, timestamp = Date.now()) {
  const xp = ledger.filter(entry => entry.resource === 'forge-xp').reduce((sum, entry) => sum + entry.amount, 0);
  const achievements = ledger.filter(entry => entry.type === 'unlock' && entry.sourceId.startsWith('achievement:'));
  const collections = ledger.filter(entry => entry.type === 'unlock' && !entry.sourceId.startsWith('achievement:'));
  const masteries = new Map();
  for (const play of records) {
    if (isPackChartId(play.chartId) || !play.songGroup) continue;
    const mastery = masteryForPlay({ ...play, accuracy: play.accuracy ?? play.result?.accuracy });
    if (forgeMasteries.indexOf(mastery) > forgeMasteries.indexOf(masteries.get(play.songGroup))) masteries.set(play.songGroup, mastery);
  }
  const currentWeek = weekFor(timestamp);
  const weekly = records.filter(play => !isPackChartId(play.chartId) && play.completed && !play.autoplay && weekFor(play.completedAt) === currentWeek);
  const challenges = forgeChallenges(libraryCount).map(challenge => ({
    ...challenge, completed: challenge.progress(weekly),
    claimed: ledger.some(row => row.sourceId === 'weekly:' + currentWeek + ':' + challenge.id),
  }));
  return { xp, ...forgeLevel(xp), totalRp: totalRfPoints(records), rankCounts:forgeRankCounts(records), achievements, collections, masteries, challenges };
}

function progressionTransaction(play, sourceId, amount, { resource = 'forge-xp', kind = 'earn', rewardId } = {}) {
  return {
    id: resource + ':' + sourceId, accountId: play.accountId, resource, type: kind, sourceId, amount,
    timestamp: play.completedAt, version: FORGE_PROGRESSION_VERSION, epoch: play.epoch || 0,
    ...(rewardId ? { rewardId } : { playId: play.id }),
  };
}

export function awardsForForgePlay(play, prior, ledger, libraryCount, passport) {
  if (isPackChartId(play.chartId) || !play.completed || play.failed || play.autoplay || play.replayMode || !play.songGroup ||
      !Number.isFinite(play.durationMs) || play.durationMs < 10_000 || play.accuracy < 55) return [];
  const ids = new Set(ledger.map(row => row.id)), added = [];
  const earned = new Set(ledger.filter(row => row.type === 'unlock').map(row => row.rewardId));
  function add(row) {
    if (ids.has(row.id)) return;
    ids.add(row.id);
    added.push(row);
  }
  function achievement(id, condition) {
    if (!condition || earned.has(id)) return;
    add(progressionTransaction(play, 'achievement:' + id, 1, { resource: 'unlock', kind: 'unlock', rewardId: id }));
  }
  const today = Math.floor(play.completedAt / 86_400_000);
  const attemptsToday = prior.filter(row => row.completed && row.songGroup === play.songGroup &&
    Math.floor(row.completedAt / 86_400_000) === today && !!row.practice === !!play.practice).length;
  if (attemptsToday < 3) {
    const xp = Math.round(Math.min(40, 5 + play.durationMs / 10_000) * (1 - attemptsToday * .24));
    add(progressionTransaction(play, 'play:' + play.id, xp));
  }
  const similar = prior.filter(row => row.ranked && row.completed && !row.practice && row.chartHash === play.chartHash);
  if (play.ranked && !play.practice && !play.trainer && similar.length && play.score > Math.max(...similar.map(row => row.score))) {
    if (!similar.some(row => ledger.some(entry => entry.sourceId === 'pb:' + row.id &&
        Math.floor(entry.timestamp / 86_400_000) === today))) add(progressionTransaction(play, 'pb:' + play.id, 10));
    achievement('new-height', true);
  }
  const all = [...prior, play];
  const projection = deriveForgeProgression(all, [...ledger, ...added], libraryCount, play.completedAt);
  const goals=forgeAchievementProgress(all,projection,passport);
  for(const [id,,,,target] of forgeAchievementDefinitions)achievement(id,goals[id]>=target);
  const week = weekFor(play.completedAt);
  for (const challenge of projection.challenges) {
    if (challenge.completed < challenge.target || challenge.claimed) continue;
    const rewardId = 'weekly:' + week + ':' + challenge.id;
    add(progressionTransaction(play, rewardId, challenge.xp, { rewardId }));
  }
  return added;
}
