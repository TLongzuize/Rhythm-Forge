import { LUNAR_EVENT_ID } from './lunar/story.js';
import { validateLunarPassport } from './lunar/event.js';
import { validateChart } from './core.js';
import { calculateScoreV2, normalizeScoreGrade, SCORE_V2_VERSION } from './score-v2.js';
import { accountUuid, bgmTrackBlob, isAccountId } from './rf-accounts.js';
import { canonicalRfJson, RF_SAVE_PROTOCOL, rfSha256, RfSaveError } from './rf-save.js';
import { forgeLevel } from './rf-progression.js';
import { findWinterStage, WINTER_EVENT, WINTER_FORGE, WINTER_JOURNEY, WINTER_MASTERY_SHARDS, WINTER_SNOWFLAKES, winterStageRewardIsBoss } from './rf-winter.js';
import { WINTER_BOSS_IDS, WINTER_CLUES, WINTER_RESCUES, winterGauntletWin, winterSurveyForWeek } from './rf-winter.js';
import { calculatePlayRp, hashRfChart, rankedPlayEligibility, RF_RP_VERSION, totalRfPoints, unifiedDifficulty } from './rf-points.js';

const rfRecordId = /^[a-zA-Z0-9][a-zA-Z0-9._:@~-]{0,191}$/;
const rfHash = /^[0-9a-f]{64}$/;
const rfSaveJudgements = ['marvelous', 'perfect', 'great', 'good', 'ok', 'bad', 'miss'];
const rfKnownModules = new Set([
  'identity', 'profile', 'settings', 'device', 'plays', 'bestResults', 'skills',
  'projects', 'music', 'ledger', 'goals', 'seasonal', 'deletions', 'statistics', 'contentPacks',
]);
const RF_SAVE_MEDIA_BYTES = 42 * 1024 * 1024;
const RF_SAVE_RECORD_COUNT = 60_000;
const RF_SAVE_PROJECT_COUNT = 1800;

const consistent = (condition, message) => {
  if (!condition) throw new RfSaveError('CONSISTENCY', message);
};
const portable = value => JSON.parse(JSON.stringify(value));
const recordInteger = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const recordNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const rowsRfModule = (entry, limit = RF_SAVE_RECORD_COUNT) => {
  consistent(Array.isArray(entry) && entry.length <= limit, 'A save module contains too many records or has an invalid list.');
  return entry;
};
const saveText = (value, max) => typeof value === 'string' && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
const saveObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

function writeBase64(bytes) {
  if (bytes.toBase64) return bytes.toBase64();
  let raw = '';
  for (let offset = 0; offset < bytes.length; offset += 16_384) {
    raw += String.fromCharCode(...bytes.subarray(offset, offset + 16_384));
  }
  return btoa(raw);
}
function readBase64(base64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64);
  const raw = atob(base64), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function rfMediaType(bytes, type) {
  const chars = (offset, length) => String.fromCharCode(...bytes.subarray(offset, offset + length));
  if (['audio/wav', 'audio/x-wav', 'audio/wave'].includes(type)) return chars(0, 4) === 'RIFF' && chars(8, 4) === 'WAVE';
  if (type === 'audio/mpeg' || type === 'audio/aac') return chars(0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (['audio/mp4', 'audio/x-m4a', 'video/mp4'].includes(type)) return chars(4, 4) === 'ftyp';
  if (['audio/ogg', 'application/ogg'].includes(type)) return chars(0, 4) === 'OggS';
  if (['audio/flac', 'audio/x-flac'].includes(type)) return chars(0, 4) === 'fLaC';
  if (['audio/webm', 'video/webm'].includes(type)) return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  if (type === 'image/png') return bytes[0] === 0x89 && chars(1, 3) === 'PNG';
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (type === 'image/webp') return chars(0, 4) === 'RIFF' && chars(8, 4) === 'WEBP';
  return false;
}
const mediaTypeFromName = filename => ({
  wav: 'audio/wav', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg',
  flac: 'audio/flac', webm: 'audio/webm', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
})[String(filename || '').split('.').at(-1)?.toLowerCase()];

async function portableRfAsset(blob, name, budget) {
  consistent(blob.size >= 12 && blob.size <= budget.available, 'The selected media exceeds the total RF-USP media budget.');
  budget.available -= blob.size;
  const bytes = new Uint8Array(await blob.arrayBuffer()), type = blob.type || mediaTypeFromName(name);
  consistent(rfMediaType(bytes, type), 'A selected media file has an unsupported or incorrect type.');
  return { type, size: bytes.length, sha256:await rfSha256(bytes), bytes: writeBase64(bytes) };
}

async function restoreRfAsset(asset, budget, kind) {
  consistent(saveObject(asset) && typeof asset.type === 'string' && recordInteger(asset.size, 12, budget.available) &&
    typeof asset.bytes === 'string' && asset.bytes.length === Math.ceil(asset.size / 3) * 4 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(asset.bytes), 'Embedded media exceeded its bounds or contained invalid bytes.');
  const bytes = readBase64(asset.bytes);
  consistent(bytes.length === asset.size && rfMediaType(bytes, asset.type) &&
    (asset.type.startsWith(kind + '/') || (kind==='audio'&&asset.type==='application/ogg')),
    'An embedded media file has an incorrect type.');
  consistent(typeof asset.sha256==='string'&&rfHash.test(asset.sha256)&&await rfSha256(bytes)===asset.sha256,
    'The embedded media digest does not match.');
  budget.available -= bytes.length;
  return new Blob([bytes], { type: asset.type });
}

export async function buildRfAccountSave(snapshot, {
  gameVersion, deviceId, saveType = 'account', includeMedia = false, signal,
} = {}) {
  const { account, records, device = {} } = snapshot;
  const owner = account.id, carry = account.rfCompatibility || {};
  const modules = { ...(carry.modules || {}) };
  const set = (name, data) => {
    if (carry.modules?.[name]?.version > 1) return;
    modules[name] = { ...carry.envelopes?.[name], version: 1, data };
  };
  set('identity', { ...(carry.fields?.identity || {}), id: owner, username: account.username, guest: account.guest, createdAt: account.createdAt });
  set('profile', { ...(carry.fields?.profile || {}), displayName: account.displayName, biography: account.biography,
    avatar: account.avatar, avatarFrame: account.avatarFrame, banner: account.banner, title: account.title, privacy: account.privacy,
    winterEquipped: account.winterEquipped || {} });
  set('settings', account.settings || {});
  set('device', { ...(carry.fields?.device || {}), ...device });
  set('plays', (records.plays || []).map(row => {
    const record = { ...row };
    if (saveType !== 'full') { delete record.events; delete record.replay; delete record.analysis; }
    return portable(record);
  }));
  set('bestResults', portable(records.results || []));
  set('skills', portable(records.playerProfiles || []));
  set('ledger', portable(account.ledger || []));
  set('goals', portable(account.goals || []));
  set('seasonal', portable(account.seasonal || {}));
  const packRefs = snapshot.contentPacks ?? account.contentPacks;
  if (packRefs?.length) set('contentPacks', portable(packRefs));
  set('deletions', { list: portable(account.deletions || []), resetEpoch: account.resetEpoch || 0 });
  set('statistics', {
    ...(carry.fields?.statistics || {}),
    totalRp: totalRfPoints(records.plays || []),
    totalPlays: records.plays?.length || 0,
    forgeXp: account.ledger?.filter(item => item.resource === 'forge-xp').reduce((sum, item) => sum + item.amount, 0) || 0,
    level: forgeLevel(account.ledger?.filter(item=>item.resource==='forge-xp').reduce((sum,item)=>sum+item.amount,0)||0).level,
  });

  if (saveType === 'full') {
    const media = { available: RF_SAVE_MEDIA_BYTES };
    const projects = [];
    for (const project of records.projects || []) {
      signal?.throwIfAborted();
      const { audioBlob, imageBlob, videoBlob, ...metadata } = project;
      const item = portable(metadata);
      if (includeMedia && audioBlob instanceof Blob) item.audioAsset = await portableRfAsset(audioBlob, project.audioName, media);
      if (includeMedia && imageBlob instanceof Blob) item.imageAsset = await portableRfAsset(imageBlob, project.imageName, media);
      if (includeMedia && videoBlob instanceof Blob) item.videoAsset = await portableRfAsset(videoBlob, project.videoName, media);
      projects.push(item);
    }
    set('projects', projects);
    const music = [];
    for (const track of records.bgmTracks || []) {
      signal?.throwIfAborted();
      const blob = includeMedia ? bgmTrackBlob(track) : null;
      const { blob: legacyBlob, audioBytes, audioType, src, ...metadata } = track;
      if (blob) {
        music.push({ ...portable(metadata), asset: await portableRfAsset(blob, track.name, media) });
      }
    }
    set('music', music);
  }
  const now = Date.now();
  return {
    manifest: {
      ...carry.manifest,
      protocolVersion: carry.protocolVersion ?? RF_SAVE_PROTOCOL, minimumReader: RF_SAVE_PROTOCOL,
      gameVersion, accountId: owner, saveId: accountUuid(), deviceId,
      parents: [...new Set(account.saveParents || [])].slice(0, 16), revision: (account.saveRevision || 0) + 1,
      createdAt: account.createdAt, updatedAt: Math.max(now, account.createdAt), saveType,
      moduleVersions: Object.fromEntries(Object.entries(modules).map(([name, entry]) => [name, entry.version])),
    },
    modules,
  };
}

function uniqueSaveRows(rows, key, validate) {
  const seen = new Map();
  let duplicates = 0;
  for (const row of rows) {
    validate(row);
    const id = row[key];
    if (!seen.has(id)) seen.set(id, row);
    else {
      consistent(canonicalRfJson(seen.get(id)) === canonicalRfJson(row), 'Duplicate ID with conflicting record content: ' + id);
      duplicates++;
    }
  }
  return { rows: [...seen.values()], duplicates };
}

function validateLegacyScore(score) {
  consistent(saveObject(score) && saveText(score.chartId, 240)&&score.chartId.length>0 && ['easy','normal','hard','expert'].includes(score.difficulty) &&
    recordInteger(score.score, 0, 1_000_000) && recordNumber(score.accuracy, 0, 100) &&
    recordInteger(score.maxCombo, 0, 500_000) &&
    (!score.grade || ['SS', 'S', 'A', 'B', 'C', 'D', 'F'].includes(normalizeScoreGrade(score.grade))), 'A score is malformed or outside ScoreV2 bounds.');
}

function basicRfPlay(record, owner) {
  consistent(saveObject(record) && typeof record.id === 'string' && rfRecordId.test(record.id) &&
    record.accountId === owner, 'A play belongs to a different account or is missing its ID.');
  validateLegacyScore(record.result || record);
  consistent(recordInteger(record.completedAt ?? 0, 0, 8_640_000_000_000_000), 'A play contains an invalid timestamp.');
  if (record.events !== undefined) {
    const events = rowsRfModule(record.events, 250_000);
    for (const event of events) {
      consistent(saveObject(event) && saveText(event.noteId,240)&&event.noteId.length>0 &&
        recordInteger(event.lane, 0, 3) && recordNumber(event.expectedTimeMs, 0, 7_200_000) &&
        (event.actualTimeMs === null || recordNumber(event.actualTimeMs, -500, 7_200_500)) &&
        rfSaveJudgements.includes(event.judgement) && ['tap', 'hold-head', 'hold-tail'].includes(event.noteType),
      'A replay contains an invalid event.');
    }
  }
  if (record.replay !== undefined) {
    const replay = record.replay;
    consistent(recordInteger(replay?.maxPossibleCombo, 0, 500_000) && recordNumber(replay?.end, 0, 7_200_000) &&
      recordNumber(replay?.bounds?.start, 0, replay.end) && recordNumber(replay?.bounds?.end, replay.bounds.start, 7_200_000), 'A replay contains invalid bounds.');
  }
}

async function verifyRfPlay(record, chartById, warnings) {
  if (record.rpVersion !== RF_RP_VERSION) {
    consistent(!record.ranked || record.rpVersion == null, 'An unknown ranked play cannot be used in RP 2.0.');
    return record;
  }
  const result = record.result, counts = result?.judgements;
  consistent(record.scoreVersion === SCORE_V2_VERSION && typeof record.chartHash === 'string' && rfHash.test(record.chartHash) &&
    recordInteger(record.totalObjects, 0, 500_000) && recordNumber(record.durationMs, 0, 7_200_000) &&
    recordNumber(record.rate, .5, 1.5) && Array.isArray(record.modifiers) && record.modifiers.length <= 3 &&
    new Set(record.modifiers).size === record.modifiers.length && record.modifiers.every(item => ['mirror', 'hidden', 'sudden'].includes(item)) &&
    typeof record.ranked === 'boolean' && typeof record.completed === 'boolean' && typeof record.practice === 'boolean' &&
    typeof record.noFail === 'boolean' && typeof record.failSaved === 'boolean' && record.autoplay !== true &&
    saveObject(counts) && rfSaveJudgements.every(tier => recordInteger(counts[tier], 0, record.totalObjects)),
  'A play is inconsistent with the declared gameplay and scoring version.');
  const judged = rfSaveJudgements.reduce((sum, tier) => sum + counts[tier], 0);
  consistent(judged <= record.totalObjects && result.maxCombo <= judged, 'A play claims more judgements or combo than its chart.');
  if (record.completed) consistent(judged === record.totalObjects, 'A completed play does not account for every chart object.');
  const sequence = rowsRfModule(record.judgementSequence, 500_000);
  const sequenceCounts = Object.fromEntries(rfSaveJudgements.map(tier => [tier, 0]));
  let chain = 0, bestChain = 0;
  for (const tier of sequence) {
    consistent(rfSaveJudgements.includes(tier), 'A play contains an invalid judgement.');
    sequenceCounts[tier]++;
    chain = ['bad', 'miss'].includes(tier) ? 0 : chain + 1;
    bestChain = Math.max(bestChain, chain);
  }
  consistent(bestChain === result.maxCombo && rfSaveJudgements.every(tier => counts[tier] === sequenceCounts[tier]), 'The judgement sequence does not match the play summary.');
  const calculated = calculateScoreV2({ judgements: counts, judgementSequence: sequence, maxCombo: result.maxCombo,
    maxPossibleCombo: record.totalObjects, expectedObjects: record.totalObjects });
  consistent(calculated.score === result.score && Math.abs(calculated.accuracyRatio * 100 - result.accuracy) <= .05,
    'The saved accuracy or score does not match the judgement history.');
  const chart = chartById.get(record.chartId);
  let replaySuspended=false;
  let difficulty = record.unifiedDifficulty;
  if (chart) {
    const same = await hashRfChart(chart) === record.chartHash;
    if (!same) {
      warnings.push('A historical play has a different chart revision: ' + record.id);
      replaySuspended=true;
    }
    else {
      difficulty = unifiedDifficulty(chart);
      consistent(difficulty.rating === record.unifiedDifficulty?.rating, 'The play difficulty does not match its chart.');
    }
  }
  consistent(recordNumber(difficulty?.rating, 0, 20) && recordNumber(difficulty?.durationMs, 0, 7_200_000) &&
    recordInteger(difficulty?.objects, 0, record.practice ? 500_000 : record.totalObjects) &&
    (record.meanAbsoluteErrorMs == null || recordNumber(record.meanAbsoluteErrorMs, 0, 250)) &&
    saveText(record.songGroup, 240), 'A play is missing its difficulty and timing evidence.');
  const ranked = rankedPlayEligibility({ ...record, difficulty, replay:record.replayMode===true }).eligible;
  consistent(ranked === record.ranked, 'The play does not meet its claimed ranked eligibility.');
  const rp = calculatePlayRp({ ...record, difficulty, accuracy: result.accuracy, maxCombo: result.maxCombo, eligible: ranked });
  if (record.rp !== rp) warnings.push('Play RP was recalculated for ' + record.id);
  const { rp: _, ...raw } = record;
  return { ...raw, rp, ...(replaySuspended?{replaySuspended:true}:{}) };
}

function validateRfTransaction(transaction, owner) {
  consistent(saveObject(transaction) && rfRecordId.test(transaction.id) && transaction.accountId === owner &&
    ['forge-xp', 'winter-xp', 'aurora-shards', 'unlock'].includes(transaction.resource) &&
    ['earn', 'spend', 'unlock'].includes(transaction.type) &&
    recordInteger(transaction.amount, -100_000, 100_000) && transaction.amount !== 0 &&
    (transaction.type === 'spend' ? transaction.amount < 0 && transaction.resource === 'aurora-shards' : transaction.amount > 0) &&
    rfRecordId.test(transaction.sourceId) && recordInteger(transaction.timestamp, 0, 8_640_000_000_000_000),
  'A progression transaction has invalid ownership, amount, resource or source.');
}

function validateRfProgression(account, plays, ledger) {
  const known = new Map(plays.map(play => [play.id, play]));
  const seasonal = account.seasonal;
  consistent(saveObject(seasonal), 'The seasonal record has an invalid shape.');
  if (seasonal[LUNAR_EVENT_ID] !== undefined) {
    consistent(validateLunarPassport(seasonal[LUNAR_EVENT_ID]), 'The Lunar Forge passport is invalid.');
  }
  const passport = seasonal[WINTER_EVENT.id];
  if (passport) {
    consistent(saveObject(passport) && saveObject(passport.stages) &&
      (passport.completedAt == null || recordInteger(passport.completedAt,0,8_640_000_000_000_000)),
      'The Winter Forge passport is invalid.');
    for (const [stage, evidence] of Object.entries(passport.stages)) {
      consistent(findWinterStage(stage) && saveObject(evidence) && evidence.cleared === true &&
        recordInteger(evidence.score,0,1_000_000) && recordNumber(evidence.accuracy,0,100) &&
        recordInteger(evidence.date,0,8_640_000_000_000_000) &&
        (evidence.campaignRevision === undefined || recordInteger(evidence.campaignRevision, 1, 2)), 'A seasonal stage carries invalid completion evidence.');
    }
    const expedition = passport.expedition;
    if (expedition !== undefined) {
      const timestamp = value => recordInteger(value, 0, 8_640_000_000_000_000);
      consistent(saveObject(expedition), 'The Winter Forge journal has an invalid shape.');
      const { rescue, clues = {}, surveys = {}, gauntletWins = {} } = expedition;
      consistent(rescue === undefined || (saveObject(rescue) && Object.hasOwn(WINTER_RESCUES, rescue.id) &&
        timestamp(rescue.at) && passport.stages['lantern-trail']), 'A rescue choice has invalid evidence.');
      consistent(saveObject(clues) && Object.entries(clues).every(([id, at]) =>
        Object.hasOwn(WINTER_CLUES, id) && timestamp(at) && passport.stages[WINTER_CLUES[id].after]), 'A Winter Forge clue has invalid evidence.');
      consistent(saveObject(surveys) && Object.entries(surveys).every(([week, score]) => {
        const number = Number(week);
        return String(number) === week && recordInteger(number, 0, 20_000_000) &&
          recordInteger(score, 0, 1_000_000) && (passport.stages[winterSurveyForWeek(number).id]?.score ?? -1) >= score;
      }), 'A winter survey has invalid score evidence.');
      consistent(saveObject(gauntletWins), 'The Gauntlet scoreboard has an invalid shape.');
      const runs = new Map();
      for (const play of plays) {
        if (!play.bossRun) continue;
        if (!runs.has(play.bossRun)) runs.set(play.bossRun, []);
        runs.get(play.bossRun).push(play);
      }
      for (const [difficulty, win] of Object.entries(gauntletWins)) {
        const survivesHistoryReset = account.resetEpoch > 0 && win?.at <= account.resetEpoch &&
          WINTER_BOSS_IDS.every(id => passport.stages[id]?.cleared);
        const evidence = Array.from(runs.values()).some(run => {
          const last = run.find(play => play.completedAt === win?.at && play.difficulty === difficulty);
          if (!last) return false;
          const verified = winterGauntletWin(last, run.filter(play => play !== last));
          return verified && verified.hp === win.hp && verified.score === win.score;
        });
        consistent(['easy','normal','hard','expert'].includes(difficulty) && saveObject(win) &&
          timestamp(win.at) && recordNumber(win.hp, .00000001, 1) && recordInteger(win.score, 0, 3_000_000) &&
          (evidence || survivesHistoryReset),
        'A Gauntlet result does not match three surviving rounds.');
      }
    }
  }
  let shards = 0;
  const winterEntryIds = new Set(ledger.filter(row => row.version === WINTER_EVENT.id).map(row => row.id));
  const winterXp = ledger.filter(row => row.version === WINTER_EVENT.id && row.resource === 'winter-xp').reduce((sum, row) => sum + row.amount, 0);
  const rewardIds = new Set();
  for (const entry of ledger) {
    if (entry.playId) {
      const play = known.get(entry.playId);
      consistent(play?.completed && !play.autoplay && !play.failed && play.accuracy >= 55 && play.durationMs >= 10_000 &&
        play.completedAt === entry.timestamp, 'A progression award has no eligible play record.');
    }
    if (entry.rewardId) {
      const key = [entry.resource, entry.type, entry.rewardId].join(':');
      consistent(!rewardIds.has(key),'A reward appears more than once.');
      rewardIds.add(key);
    }
    if (entry.resource === 'forge-xp') {
      const weekly = /^weekly:\d+:(explore|accuracy|practice|technical)$/.exec(entry.sourceId);
      const claim = entry.sourceId === 'play:' + entry.playId && recordInteger(entry.amount, 1, 40) ||
        entry.sourceId === 'pb:' + entry.playId && entry.amount === 10 ||
        weekly && entry.amount === ({explore:30,accuracy:20,practice:25,technical:25})[weekly[1]];
      consistent(entry.type === 'earn' && claim, 'A Forge XP transaction is outside its reward policy.');
    }
    if (entry.resource==='aurora-shards'||entry.resource==='winter-xp'){
      consistent(entry.version===WINTER_EVENT.id,'A seasonal resource transaction refers to an unknown reward policy.');
    }
    if (entry.version !== WINTER_EVENT.id) continue;
    const prefix = WINTER_EVENT.id + ':';
    consistent(entry.sourceId.startsWith(prefix) && entry.id === entry.resource + ':' + entry.sourceId,
      'The seasonal transaction ID does not match its reward source.');
    const [kind, itemId, difficulty, ...extra] = entry.sourceId.slice(prefix.length).split(':');
    const stage = ['stage', 'mastery'].includes(kind) ? findWinterStage(itemId) : null;
    const cleared = stage && passport?.stages?.[stage.id]?.cleared;
    const firstClear = kind === 'stage' && cleared && difficulty === undefined && entry.rewardId === itemId;
    const mastery = kind === 'mastery' && cleared && passport.stages[stage.id].accuracy >= 90 && extra.length === 0 &&
      ['easy', 'normal', 'hard', 'expert'].includes(difficulty) && !(stage.minimumDifficulty && difficulty === 'easy') &&
      entry.rewardId === itemId + ':' + difficulty;
    if (entry.resource === 'aurora-shards') {
      if (entry.type === 'spend') {
        const item = WINTER_FORGE.find(reward => reward.id === itemId);
        consistent(kind === 'craft' && item && entry.rewardId === itemId && difficulty === undefined && -entry.amount === item.price &&
          winterEntryIds.has('unlock:' + entry.sourceId), 'A Gift Forge purchase does not match its inventory unlock.');
      } else consistent(entry.type === 'earn' && ((firstClear && entry.amount === (winterStageRewardIsBoss(stage) ? 38 : 23)) ||
        (mastery && entry.amount === WINTER_MASTERY_SHARDS && winterEntryIds.has('winter-xp:' + entry.sourceId))),
      'An Aurora Shard award does not match a cleared stage or its mastery claim.');
      shards += entry.amount;
    }
    if (entry.resource === 'winter-xp') {
      const snowflake = kind === 'snowflake' && WINTER_SNOWFLAKES.includes(itemId) && difficulty === undefined && entry.rewardId === 'snowflake-' + itemId;
      const amount = snowflake ? 55 : mastery ? 65 : firstClear ? (winterStageRewardIsBoss(stage) ? 150 : stage === WINTER_EVENT.finale ? 180 : 75) : 0;
      consistent(entry.type === 'earn' && amount > 0 && entry.amount === amount,
        'A Winter XP transaction is outside its reward policy.');
    }
    if (entry.resource === 'unlock') {
      const crafted = kind === 'craft' && WINTER_FORGE.some(reward => reward.id === itemId) && winterEntryIds.has('aurora-shards:' + entry.sourceId);
      const journey = kind === 'journey' && WINTER_JOURNEY.some(reward => reward.id === itemId && reward.threshold <= winterXp);
      const finale = kind === 'finale' && itemId === undefined && entry.rewardId === 'aurora-guardian' && passport?.stages?.[WINTER_EVENT.finale.id]?.cleared;
      const secret = kind === 'snowflake-complete' && itemId === undefined && entry.rewardId === 'hidden-snowflake' &&
        WINTER_SNOWFLAKES.every(id => winterEntryIds.has('winter-xp:' + prefix + 'snowflake:' + id));
      consistent(entry.type === 'unlock' && entry.amount === 1 && difficulty === undefined &&
        (((crafted || journey) && entry.rewardId === itemId) || finale || secret), 'A seasonal unlock does not match its reward requirements.');
    }
  }
  consistent(shards >= 0, 'The save has an unresolved Aurora Shard balance conflict.');
}

export async function validateRfAccountSave(doc, { signal } = {}) {
  const owner = doc.manifest.accountId, modules = doc.modules, warnings = [];
  const carry = { modules: {}, fields: {}, envelopes: {}, protocolVersion: doc.manifest.protocolVersion };
  const { format, container, protocolVersion, minimumReader, gameVersion, accountId, saveId, deviceId, parents,
    revision, createdAt, updatedAt, saveType, moduleVersions, checksum, compression, encryption, ...futureManifest } = doc.manifest;
  carry.manifest = futureManifest;
  const get = (name, fallback) => modules[name]?.version === 1 ? modules[name].data : fallback;
  for (const [name, module] of Object.entries(modules)) {
    if (!rfKnownModules.has(name) || module.version > 1) {
      carry.modules[name] = module;
      warnings.push('Future module preserved: ' + name);
    } else {
      const { version, data, ...fields } = module;
      carry.envelopes[name] = fields;
    }
  }
  const identity = get('identity'), profile = get('profile', {});
  consistent(saveObject(identity) && identity.id === owner && isAccountId(owner) && saveText(identity.username, 32) &&
    identity.username.length > 0 && typeof identity.guest === 'boolean' &&
    recordInteger(identity.createdAt, 0, 8_640_000_000_000_000), 'The account identity does not match the save manifest.');
  consistent(saveObject(profile) && (profile.displayName === undefined || saveText(profile.displayName, 48)) &&
    (profile.biography === undefined || saveText(profile.biography, 280)) && (profile.avatar === undefined || saveText(profile.avatar, 8)),
  'The profile contains invalid text fields.');
  const { id, username, guest, createdAt: joined, ...identityFuture } = identity;
  const { displayName, biography, avatar, avatarFrame, banner, title, privacy, winterEquipped, ...profileFuture } = profile;
  carry.fields.identity = identityFuture;
  carry.fields.profile = profileFuture;
  const settings = get('settings', {}), device = get('device', {});
  consistent(saveObject(settings) && saveObject(device), 'The account settings module has an invalid shape.');
  const rawDeletions=get('deletions',{list:[],resetEpoch:0});
  const deletionModule=Array.isArray(rawDeletions)?{list:rawDeletions,resetEpoch:0}:rawDeletions;
  consistent(saveObject(deletionModule)&&recordInteger(deletionModule.resetEpoch,0,8_640_000_000_000_000), 'The account reset epoch is invalid.');
  const deletions=rowsRfModule(deletionModule.list).map(row=>{
    consistent(saveObject(row)&&['projects','plays','results','playerProfiles','bgmTracks'].includes(row.store)&&
      saveText(row.id,240)&&recordInteger(row.epoch,0,8_640_000_000_000_000)&&recordInteger(row.timestamp,0,8_640_000_000_000_000),
      'A deleted record marker is malformed.');
    return row;
  });
  const contentPacks = rowsRfModule(get('contentPacks', []), 256).map(ref => {
    consistent(saveObject(ref) && Object.keys(ref).length === 2 && typeof ref.id === 'string' &&
      /^[a-z0-9][a-z0-9-]{0,23}\.[a-z0-9][a-z0-9-]{0,31}$/.test(ref.id) && typeof ref.version === 'string' &&
      /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(ref.version),
    'A required content pack reference is invalid.');
    return { id: ref.id, version: ref.version };
  });
  consistent(new Set(contentPacks.map(ref => ref.id + '@' + ref.version)).size === contentPacks.length,
    'The save contains duplicate content pack references.');
  const account = {
    id, username, guest, createdAt: joined, updatedAt, displayName: displayName || username, biography: biography || '',
    avatar: avatar || '◇', banner: saveText(banner, 64) ? banner : 'default', avatarFrame: saveText(avatarFrame, 64) ? avatarFrame : 'default',
    title: saveText(title, 72) ? title : '', winterEquipped:saveObject(winterEquipped)?winterEquipped:{}, privacy: saveObject(privacy) ? privacy : {}, settings,
    ...(contentPacks.length ? { contentPacks } : {}),
    goals: get('goals', []), seasonal: get('seasonal', {}), deletions, resetEpoch: deletionModule.resetEpoch,
    rfCompatibility: carry, saveParents: [doc.manifest.saveId], saveRevision: doc.manifest.revision,
  };
  const budget = { available: RF_SAVE_MEDIA_BYTES }, charts = new Map();
  const projectsMeta = uniqueSaveRows(rowsRfModule(get('projects', []), RF_SAVE_PROJECT_COUNT), 'id', project => {
    consistent(saveObject(project) && rfRecordId.test(project.id) && project.accountId === owner &&
      saveText(project.title, 512) && saveText(project.audioName, 512) &&
      recordNumber(project.audioDurationMs, 0, 7_200_000), 'A project has an invalid identity, duration or account.');
    for (const chart of rowsRfModule(project.charts, 64)) {
      consistent(chart?.notes?.length <= 180_000 && validateChart(chart).valid && saveText(chart.chartId,240) &&
        saveText(chart.metadata.title,512) && (chart.metadata.bpm==null||recordNumber(chart.metadata.bpm,1,2000)) &&
        (chart.generator?.seed==null||Number.isFinite(chart.generator.seed)),
        'A saved chart fails chart validation.');
    }
  });
  const projects = [];
  for (const project of projectsMeta.rows) {
    signal?.throwIfAborted();
    for (const chart of project.charts) charts.set(chart.chartId, chart);
    const { audioAsset, imageAsset, videoAsset, ...metadata } = project;
    const restored = { ...metadata };
    if (audioAsset) {
      restored.audioBlob = await restoreRfAsset(audioAsset, budget, 'audio');
      consistent(!restored.audioHash||restored.audioHash===audioAsset.sha256,'The audio does not match the project recording.');
      restored.audioHash=audioAsset.sha256;
    }
    if (imageAsset) restored.imageBlob = await restoreRfAsset(imageAsset, budget, 'image');
    if (videoAsset) restored.videoBlob = await restoreRfAsset(videoAsset, budget, 'video');
    projects.push(restored);
  }
  const playRows = uniqueSaveRows(rowsRfModule(get('plays', [])), 'id', record => basicRfPlay(record, owner));
  const plays = [];
  for (const play of playRows.rows) {
    signal?.throwIfAborted();
    plays.push(await verifyRfPlay(play, charts, warnings));
  }
  const results = uniqueSaveRows(rowsRfModule(get('bestResults', [])), 'key', record => {
    consistent(saveObject(record) && record.accountId === owner && typeof record.key === 'string' && rfRecordId.test(record.key), 'A best-score record has invalid ownership.');
    validateLegacyScore(record.result);
  }).rows;
  const skills = uniqueSaveRows(rowsRfModule(get('skills', []), 16), 'id', record => {
    consistent(saveObject(record) && record.accountId === owner && rfRecordId.test(record.id) && recordInteger(record.plays, 0, RF_SAVE_RECORD_COUNT),
      'A skill profile has invalid ownership or play count.');
  }).rows;
  const ledgers = uniqueSaveRows(rowsRfModule(get('ledger', [])), 'id', record => validateRfTransaction(record, owner));
  account.ledger = ledgers.rows;
  validateRfProgression(account,plays,ledgers.rows);
  const acknowledged = get('statistics', {});
  const statistics = { totalRp: totalRfPoints(plays), totalPlays: plays.length,
    forgeXp: ledgers.rows.filter(item => item.resource === 'forge-xp').reduce((sum, item) => sum + item.amount, 0) };
  statistics.level=forgeLevel(statistics.forgeXp).level;
  carry.fields.statistics = Object.fromEntries(Object.entries(acknowledged).filter(([name]) => !Object.hasOwn(statistics, name)));
  for (const [name, value] of Object.entries(statistics)) {
    if (Object.hasOwn(acknowledged, name) && acknowledged[name] !== value) warnings.push('Recalculated ' + name);
  }
  const musicRows = uniqueSaveRows(rowsRfModule(get('music', []), 256), 'id', track => {
    consistent(saveObject(track) && track.accountId === owner && rfRecordId.test(track.id) && saveText(track.name, 512),
      'A menu music record has invalid ownership or text.');
  }).rows;
  const music=[];
  for(const {asset,...track} of musicRows)music.push({...track,blob:await restoreRfAsset(asset,budget,'audio')});
  if (playRows.duplicates || ledgers.duplicates) warnings.push('Duplicate record IDs were deduplicated.');
  return {
    account, device, records: { projects, plays, results, playerProfiles: skills, bgmTracks: music },
    present: new Set(Object.keys(modules).filter(key => modules[key].version === 1)),
    doc, warnings, statistics, duplicates: playRows.duplicates + ledgers.duplicates,
  };
}
