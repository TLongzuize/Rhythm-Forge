import { LUNAR_EVENT_ID } from './lunar/story.js';
import { mergeLunarPassports } from './lunar/event.js';
import { canonicalRfJson } from './rf-save.js';
import { WINTER_EVENT } from './rf-winter.js';
import { totalRfPoints } from './rf-points.js';

const rfMergeStores = { projects: 'id', plays: 'id', results: 'key', playerProfiles: 'id', bgmTracks: 'id' };
const rfMergeModuleNames = { projects: 'projects', plays: 'plays', results: 'bestResults', playerProfiles: 'skills', bgmTracks: 'music' };
const rfMergeMediaFields = ['audioBlob', 'videoBlob', 'imageBlob', 'blob'];
const rfMusicMediaFields = ['blob', 'audioBytes', 'audioType'];
// IndexedDB preserves undefined fields in historical records. RF-USP removes
// those fields before export, so compare branches using the same JSON data model.
const portableRfCompare = value => canonicalRfJson(JSON.parse(JSON.stringify(value)));

function mergeWinterJournal(left = {}, right = {}, prefer) {
  const rescue = [left.rescue, right.rescue].filter(Boolean)
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))[0];
  const clues = { ...left.clues };
  for (const [id, at] of Object.entries(right.clues || {})) clues[id] = Math.min(clues[id] ?? at, at);
  const surveys = { ...left.surveys };
  for (const [week, score] of Object.entries(right.surveys || {})) surveys[week] = Math.max(surveys[week] ?? score, score);
  const gauntletWins = { ...left.gauntletWins };
  for (const [difficulty, win] of Object.entries(right.gauntletWins || {})) {
    const previous = gauntletWins[difficulty];
    if (!previous || win.score > previous.score || (win.score === previous.score && win.at < previous.at)) gauntletWins[difficulty] = win;
  }
  return { ...prefer(left, right), ...(rescue ? { rescue } : {}), clues, surveys, gauntletWins };
}
const compareRfValues = (left, right) => portableRfCompare(left) === portableRfCompare(right);

function recordForCompare(row, fields) {
  return Object.fromEntries(Object.entries(row).filter(([key, value]) => !fields.includes(key) && value !== undefined));
}
function combineRfRecordData(local, incoming, picked, name) {
  if (name === 'bgmTracks') {
    if (picked.blob || picked.audioBytes) return picked;
    const other = picked === local ? incoming : local;
    if (other.blob) return { ...picked, blob: other.blob };
    if (other.audioBytes) return { ...picked, audioBytes: other.audioBytes, audioType: other.audioType };
    return picked;
  }
  const merged = { ...picked };
  for (const field of rfMergeMediaFields) {
    if (!merged[field]) {
      const exactAudio = local.audioHash && local.audioHash === incoming.audioHash;
      if (field !== 'audioBlob' || exactAudio) merged[field] = local[field] || incoming[field];
    }
  }
  if (name === 'plays') {
    for (const field of ['events', 'replay', 'analysis']) merged[field] ??= local[field] ?? incoming[field];
  }
  return merged;
}

function mergeRfKeyedRows(local, incoming, key, resolve) {
  const rows = new Map(local.map(item => [item[key], item]));
  for (const row of incoming) rows.set(row[key], rows.has(row[key]) ? resolve(rows.get(row[key]), row) : row);
  return [...rows.values()].sort((left, right) => String(left[key]).localeCompare(String(right[key])));
}

const rfMergeAccountFields = {
  identity: ['username', 'guest'],
  profile: ['displayName', 'biography', 'avatar', 'banner', 'avatarFrame', 'title', 'privacy', 'winterEquipped'],
  settings: ['settings'],
  goals: ['goals'],
};
function mergeRfFuture(local, incoming, conflicts, choose) {
  const old = local || {}, fresh = incoming || {};
  const resolved = { ...old, ...fresh, modules: {}, envelopes: {}, fields: {}, manifest: {} };
  const higher = [old.protocolVersion || '1.0', fresh.protocolVersion || '1.0'].sort(
    (a, b) => Number(a.split('.')[1]) - Number(b.split('.')[1]),
  ).at(-1);
  resolved.protocolVersion = higher;
  for (const category of ['modules', 'envelopes', 'fields', 'manifest']) {
    const a = old[category] || {}, b = fresh[category] || {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!Object.hasOwn(a, key)) resolved[category][key] = b[key];
      else if (!Object.hasOwn(b, key) || compareRfValues(a[key], b[key])) resolved[category][key] = a[key];
      else {
        conflicts.push({ kind: 'future', key: category + '.' + key, hard: false });
        resolved[category][key] = choose(a[key], b[key]);
      }
    }
  }
  return resolved;
}

export function mergeRfAccountSnapshots(local, incoming, { prefer = 'local' } = {}) {
  if (!local) return { snapshot: incoming, conflicts: [], mergedCount: 0 };
  if (local.account.id !== incoming.account.id) throw Error('Save branches have different universal account IDs.');
  const conflicts = [];
  const { account: old, records: oldRecords } = local, { account: fresh, records: freshRecords } = incoming;
  const choose = (a, b) => prefer === 'incoming' ? b : a;
  const account = { ...old };
  for (const [module, fields] of Object.entries(rfMergeAccountFields)) {
    if (incoming.present?.has(module) === false) continue;
    for (const key of fields) {
      const left = old[key] ?? null, right = fresh[key] ?? null;
      if (!compareRfValues(left, right)) {
        conflicts.push({ kind: 'profile', key, hard: false });
        account[key] = choose(left, right);
      }
    }
  }

  const tombstones = new Map();
  for (const entry of [...(old.deletions || []), ...(fresh.deletions || [])]) {
    const key = entry.store + ':' + entry.id;
    const previous = tombstones.get(key);
    if (!previous || previous.epoch < entry.epoch ||
        (previous.epoch === entry.epoch && previous.timestamp < entry.timestamp)) tombstones.set(key, entry);
  }
  account.deletions = [...tombstones.values()].sort((a, b) => (a.store + ':' + a.id).localeCompare(b.store + ':' + b.id));
  account.resetEpoch = Math.max(old.resetEpoch || 0, fresh.resetEpoch || 0);
  account.saveParents = [...new Set([...(old.saveParents || []), ...(fresh.saveParents || [])])].sort().slice(-16);
  account.saveRevision = Math.max(old.saveRevision || 0, fresh.saveRevision || 0);
  account.rfCompatibility = mergeRfFuture(old.rfCompatibility, fresh.rfCompatibility, conflicts, choose);

  const packRefs = new Map([...(old.contentPacks || []), ...(fresh.contentPacks || [])]
    .map(ref => [ref.id + '@' + ref.version, ref]));
  if (packRefs.size) account.contentPacks = [...packRefs.values()].slice(0, 256);
  account.seasonal = { ...(old.seasonal || {}) };
  for (const [eventId, passport] of Object.entries(fresh.seasonal || {})) {
    const previous = old.seasonal?.[eventId];
    if (!previous) account.seasonal[eventId] = passport;
    else if (eventId === LUNAR_EVENT_ID) account.seasonal[eventId] = mergeLunarPassports(previous,passport,choose);
    else if (!compareRfValues(previous,passport) && eventId === WINTER_EVENT.id) {
      const stages = { ...previous.stages };
      for (const [id, stage] of Object.entries(passport.stages || {})) {
        const first = stages[id];
        stages[id] = first ? { ...choose(first, stage), cleared: first.cleared || stage.cleared,
          campaignRevision: Math.min(first.campaignRevision || 1, stage.campaignRevision || 1),
          date: Math.min(first.date,stage.date), score: Math.max(first.score,stage.score),accuracy:Math.max(first.accuracy,stage.accuracy) } : stage;
      }
      const dates=[previous.completedAt,passport.completedAt].filter(Number.isFinite);
      account.seasonal[eventId] = { ...choose(previous,passport), stages,
        ...(previous.expedition || passport.expedition ? { expedition: mergeWinterJournal(previous.expedition, passport.expedition, choose) } : {}),
        ...(dates.length ? { completedAt:Math.min(...dates) } : {}) };
    } else if (!compareRfValues(previous,passport)) {
      conflicts.push({ kind:'seasonal',key:eventId,hard:false });
      account.seasonal[eventId]=choose(previous,passport);
    }
  }
  const retain = (row, type, key) => {
    const epoch = row.epoch || 0;
    if ((type === 'plays' || type === 'results' || type === 'playerProfiles') && epoch < account.resetEpoch) return false;
    const deletion = tombstones.get(type + ':' + row[key]);
    return !deletion || deletion.epoch < epoch;
  };
  const records = {};
  for (const [name, key] of Object.entries(rfMergeStores)) {
    const excluded = name === 'projects'
      ? [...rfMergeMediaFields, 'revision', 'updatedAt']
      : name === 'plays' ? ['events', 'replay', 'analysis', 'replaySuspended']
      : name === 'bgmTracks' ? rfMusicMediaFields : rfMergeMediaFields;
    const visible = row => retain(row, name, key);
    const oldRows = (oldRecords[name] || []).filter(visible);
    const newRows = incoming.present?.has(rfMergeModuleNames[name]) === false ? [] : (freshRecords[name] || []).filter(visible);
    records[name] = mergeRfKeyedRows(oldRows, newRows, key, (a, b) => {
      if (compareRfValues(recordForCompare(a, excluded), recordForCompare(b, excluded))) {
        const preferred = name === 'projects' ? a : choose(a, b);
        return combineRfRecordData(a, b, preferred, name);
      }
      if (name === 'results') {
        if (a.result.score !== b.result.score) return a.result.score > b.result.score ? a : b;
        // A best-score row is a cache. Resolve ties on canonical bytes.
        return portableRfCompare(a) <= portableRfCompare(b) ? a : b;
      }
      conflicts.push({ kind: name, key: a[key], hard: name === 'plays' });
      return combineRfRecordData(a, b, choose(a, b), name);
    });
  }

  const availablePlays = new Set(records.plays.map(row => row.id));
  const retainLedger = row => (row.version === WINTER_EVENT.id || (row.epoch || 0) >= account.resetEpoch) &&
    (!row.playId || availablePlays.has(row.playId));
  account.ledger = mergeRfKeyedRows((old.ledger || []).filter(retainLedger), (fresh.ledger || []).filter(retainLedger), 'id', (a, b) => {
    if (compareRfValues(a,b)) return a;
    if(a.rewardId&&a.rewardId===b.rewardId&&compareRfValues(recordForCompare(a,['timestamp']),recordForCompare(b,['timestamp']))){
      return a.timestamp <= b.timestamp ? a : b;
    }
    conflicts.push({ kind:'ledger',key:a.id,hard:true });
    return choose(a,b);
  });
  const rewards = new Map();
  for (const row of account.ledger) {
    if (!row.rewardId) continue;
    const key = row.resource + ':' + row.type + ':' + row.rewardId;
    const previous = rewards.get(key);
    if (previous && previous.id !== row.id) conflicts.push({ kind: 'reward', key: row.rewardId, hard: true });
    rewards.set(key, row);
  }
  const balance = account.ledger.filter(row => row.resource === 'aurora-shards').reduce((sum, row) => sum + row.amount, 0);
  if (balance < 0) conflicts.push({ kind: 'economy', key: 'Aurora Shards double spend', hard: true });
  const statistics = {
    totalRp: totalRfPoints(records.plays),
    totalPlays: records.plays.length,
    forgeXp: account.ledger.filter(row => row.resource === 'forge-xp').reduce((sum, row) => sum + row.amount, 0),
  };
  return { snapshot: { account, records, device: choose(local.device || {}, incoming.device || {}), statistics },
    conflicts, mergedCount: records.plays.length };
}
