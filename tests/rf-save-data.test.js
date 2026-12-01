import assert from 'node:assert/strict';
import test from 'node:test';
import { accountUuid, createAccountRecord } from '../src/rf-accounts.js';
import { decodeRfSave, encodeRfSave } from '../src/rf-save.js';
import { buildRfAccountSave, validateRfAccountSave } from '../src/rf-save-data.js';
import { mergeRfAccountSnapshots } from '../src/rf-save-merge.js';
import { calculateScoreV2, SCORE_V2_VERSION } from '../src/score-v2.js';
import { calculatePlayRp, hashRfChart, RF_RP_VERSION, unifiedDifficulty } from '../src/rf-points.js';
import { createDemoCharts } from '../src/core.js';
import { craftWinterCosmetic, WINTER_BOSS_IDS, WINTER_EVENT, WINTER_FORGE, winterPlayProgress } from '../src/rf-winter.js';

const chart = createDemoCharts().find(result => result.chart.metadata.difficulty === 'normal').chart;

async function localFixture(name = 'Fixture') {
  const account = createAccountRecord(name);
  const durationMs = chart.metadata.audioDurationMs;
  const expected = chart.notes.length + chart.notes.filter(note => note.type === 'hold').length;
  const judgementSequence = Array.from({ length: expected }, () => 'marvelous');
  const judgements = { marvelous: expected, perfect: 0, great: 0, good: 0, ok: 0, bad: 0, miss: 0 };
  const score = calculateScoreV2({ judgements, judgementSequence, maxCombo: expected, expectedObjects: expected }).score;
  const play = {
    id: 'fixture-play', accountId: account.id, chartId: chart.chartId, difficulty: 'normal',
    songGroup: 'source:fixture', score, accuracy: 100, maxCombo: expected, grade: 'SS',
    chartHash: await hashRfChart(chart), rpVersion: RF_RP_VERSION, ranked: true, modifiers: [],
    rate: 1, completed: true, practice: false, autoplay: false, noFail: true, failSaved: false,
    scoreVersion: SCORE_V2_VERSION, unifiedDifficulty: unifiedDifficulty(chart), totalObjects: expected, durationMs,
    meanAbsoluteErrorMs: 5, judgementSequence, completedAt: 705001,
    replay:{bounds:{start:0,end:durationMs},end:durationMs,maxPossibleCombo:expected},
    result: { chartId: chart.chartId, difficulty: 'normal', score, accuracy: 100, maxCombo: expected, grade: 'SS', judgements },
  };
  play.rp = calculatePlayRp({ ...play, difficulty: play.unifiedDifficulty, eligible: true });
  account.ledger = [{
    id: 'forge-xp:play:fixture-play', accountId: account.id, playId: play.id, sourceId: 'play:fixture-play',
    resource: 'forge-xp', type: 'earn', amount: 8, timestamp: play.completedAt,
  }];
  return { account, records: {
    projects: [{ id: 'song-alpha', accountId: account.id, title: chart.metadata.title, audioName: 'forge-demo.wav', audioDurationMs: durationMs, charts: [chart] }],
    plays: [play], results: [], playerProfiles: [], bgmTracks: [],
  }, device: { offset: 4 } };
}

const options = type => ({ gameVersion: '0.4.0-dev', deviceId: accountUuid(), saveType: type });
const validatedBytes = async doc => validateRfAccountSave(await decodeRfSave(await encodeRfSave(doc)));

test('historical grade variants remain readable without rewriting saved scores', async () => {
  const source = await localFixture();
  const play = source.records.plays[0];
  play.grade = play.result.grade = 'SSH';
  source.records.results = [{
    key: 'historical-best', accountId: source.account.id,
    result: { ...play.result, grade: 'SH' },
  }];
  const restored = await validatedBytes(await buildRfAccountSave(source, options('full')));
  assert.equal(restored.records.plays[0].grade, 'SSH');
  assert.equal(restored.records.results[0].result.grade, 'SH');
  assert.equal(restored.records.plays[0].score, play.score);
});

test('Winter journal merges rescuers, clues, archive scores and a verified Gauntlet', async () => {
  const source = await localFixture();
  const progress = { cleared: true, date: 1, score: 900000, accuracy: 98, campaignRevision: 2 };
  source.account.seasonal = { [WINTER_EVENT.id]: {
    stages: Object.fromEntries(['lantern-trail','door-of-echoes','survey-lanterns', ...WINTER_BOSS_IDS].map(id => [id, progress])),
    expedition: { rescue: { id: 'signal', at: 2 }, clues: { tuning: 3 }, surveys: { 0: 800000 } },
  } };
  const incoming = structuredClone(source);
  const passport = incoming.account.seasonal[WINTER_EVENT.id];
  const run = WINTER_BOSS_IDS.map((eventStageId, index) => ({
    ...incoming.records.plays[0], id: 'boss-fixture-' + index, eventStageId, bossRun: 'saved-chain',
    bossStartHp: [1, .62, .72][index], bossHp: 0, bossPlayerHp: [.5, .6, .4][index], completedAt: 10 + index,
  }));
  incoming.records.plays.push(...run);
  passport.expedition = { rescue: { id: 'choir', at: 4 }, clues: { cylinder: 5 }, surveys: { 0: 900000 },
    gauntletWins: { normal: { at: 12, hp: .4, score: run.reduce((total, play) => total + play.score, 0) } } };
  const valid = await validatedBytes(await buildRfAccountSave(incoming, options('full')));
  const merged = mergeRfAccountSnapshots(source, valid).snapshot.account.seasonal[WINTER_EVENT.id].expedition;
  assert.deepEqual(merged, { ...passport.expedition, rescue: { id: 'signal', at: 2 }, clues: { tuning: 3, cylinder: 5 } });
  const changed = await buildRfAccountSave(incoming, options('full'));
  changed.modules.plays.data.find(play => play.id === 'boss-fixture-1').bossStartHp = 1;
  await assert.rejects(validatedBytes(changed), { code: 'CONSISTENCY' });

  const clearedHistory = structuredClone(incoming);
  clearedHistory.account.ledger = [];
  clearedHistory.account.resetEpoch = 20;
  clearedHistory.records.plays = [];
  const reset = await validatedBytes(await buildRfAccountSave(clearedHistory, options('account')));
  assert.deepEqual(reset.account.seasonal[WINTER_EVENT.id].expedition.gauntletWins, passport.expedition.gauntletWins);
  const mergedReset = mergeRfAccountSnapshots(valid, reset).snapshot;
  assert.equal(mergedReset.records.plays.length, 0);
  await validatedBytes(await buildRfAccountSave(mergedReset, options('account')));
});

test('full save recomputes forged aggregate RP, XP and level and retains compatible unknown modules', async () => {
  const source = await localFixture(), doc = await buildRfAccountSave(source, options('full'));
  doc.modules.statistics.data.totalRp = 999999;
  doc.modules.statistics.data.forgeXp = 444444;
  doc.modules.statistics.data.level = 200;
  doc.modules.experimentalNext = { version: 3, data: { background: { palette: ['silver', 'blue'] } } };
  doc.manifest.moduleVersions.experimentalNext = 3;
  doc.manifest.protocolVersion = '1.2';
  const decoded = await validatedBytes(doc);
  assert.equal(decoded.statistics.forgeXp, 8);
  assert.equal(decoded.statistics.level, 1);
  assert.equal(decoded.statistics.totalRp, source.records.plays[0].rp);
  assert.ok(decoded.warnings.some(item => item.includes('Future module')));
  const downgradeReturn = await buildRfAccountSave(decoded, options('full'));
  assert.deepEqual(downgradeReturn.modules.experimentalNext, doc.modules.experimentalNext);
  assert.equal(downgradeReturn.manifest.minimumReader, '1.0');
  assert.equal(downgradeReturn.manifest.protocolVersion, '1.2');
});

test('recomputed integrity still rejects invalid score data, ownership and forged XP grants', async () => {
  const source = await localFixture(), original = await buildRfAccountSave(source, options('account'));
  for (const modify of [
    doc => { doc.modules.plays.data[0].result.judgements.miss = 1; },
    doc => { doc.modules.plays.data[0].accountId = accountUuid(); },
    doc => { doc.modules.plays.data[0].autoplay = true; },
    doc => { doc.modules.ledger.data[0].amount = 10000; },
  ]) {
    const doc = structuredClone(original);
    modify(doc);
    await assert.rejects(validatedBytes(doc), { code: 'CONSISTENCY' });
  }
});

test('merging branches keeps original charts after an account save and is idempotent', async () => {
  const source = await localFixture();
  source.records.projects[0].charts[0] = { ...chart, optionalUndefined: undefined };
  const incoming = await validatedBytes(await buildRfAccountSave(source, options('account')));
  const first = mergeRfAccountSnapshots(source, incoming);
  assert.equal(first.snapshot.records.projects.length, 1);
  assert.equal(first.snapshot.records.plays.length, 1);
  assert.equal(first.snapshot.statistics.forgeXp, 8);
  const second = mergeRfAccountSnapshots(first.snapshot, incoming);
  assert.deepEqual(second.snapshot.records.plays, first.snapshot.records.plays);
  assert.deepEqual(second.snapshot.statistics, first.snapshot.statistics);
  assert.ok(!second.conflicts.some(conflict => conflict.hard));
});

test('merge detects conflicting play payloads and preserves deletion tombstones', async () => {
  const local = await localFixture();
  const remote = structuredClone(local);
  remote.records.plays[0].durationMs += 50;
  remote.account.deletions = [{ store: 'projects', id: 'song-alpha', epoch: 0, timestamp: 50 }];
  const outcome = mergeRfAccountSnapshots(local, remote);
  assert.equal(outcome.snapshot.records.projects.length, 0);
  assert.equal(outcome.conflicts.find(conflict => conflict.kind === 'plays')?.hard, true);
});

test('reset epochs preserve new personal bests and keep old general progress deleted in either merge order', async () => {
  const older = await localFixture();
  const key = chart.chartId + ':normal';
  const oldPlay = older.records.plays[0];
  older.records.results = [{ key, accountId: older.account.id, result: oldPlay.result }];
  older.account.ledger.push({ id: 'unlock:achievement:first-clear', resource: 'unlock', type: 'unlock', rewardId: 'first-clear' });
  const newer = structuredClone(older);
  newer.account.resetEpoch = 100;
  newer.account.ledger = [];
  newer.records.plays = [{ ...oldPlay, id: 'after-reset', epoch: 100, score: 750000 }];
  newer.records.results = [{ key, accountId: newer.account.id, epoch: 100, result: { ...oldPlay.result, score: 750000 } }];
  for (const [local, incoming] of [[older, newer], [newer, older]]) {
    const { snapshot, conflicts } = mergeRfAccountSnapshots(local, incoming);
    assert.deepEqual(conflicts, []);
    assert.deepEqual(snapshot.records.results, newer.records.results);
    assert.deepEqual(snapshot.records.plays, newer.records.plays);
    assert.deepEqual(snapshot.account.ledger, []);
  }
});

test('offline Gift Forge branches deduplicate the same purchase and flag distinct purchases that overspend', async () => {
  const fixture = await localFixture();
  for (const [index, stageId] of ['lantern-trail','village-choir','lantern-chorus','clock-restoration','workshop-wassail','workshop-signal'].entries()) {
    const { seasonal, awards, cleared } = winterPlayProgress({ accountId:fixture.account.id, eventStageId:stageId,
      completed:true, accuracy:99, maxCombo:50, holdsCompleted:5, chordHits:5, score:900000,
      difficulty:'normal', completedAt:index+50, gameVersion:'0.4.0-dev' }, fixture.account, fixture.account.ledger);
    assert.equal(cleared, true);
    fixture.account.seasonal = seasonal;
    fixture.account.ledger.push(...awards);
  }
  for (const id of ['forge-summit-background', 'forge-christmas-lights']) fixture.account.ledger = craftWinterCosmetic(fixture.account, id, 80);
  const [a,b] = WINTER_FORGE.filter(item => item.price === 42 || item.price === 45);
  const branch = async (item, timestamp) => {
    const copy = structuredClone(fixture);
    copy.account.ledger = craftWinterCosmetic(copy.account, item.id, timestamp);
    return validatedBytes(await buildRfAccountSave(copy, options('full')));
  };
  const first = await branch(a, 90), duplicate = await branch(a, 99), second = await branch(b, 95);
  const same = mergeRfAccountSnapshots(first, duplicate);
  assert.deepEqual(same.conflicts, []);
  assert.deepEqual(same.snapshot.account.ledger.filter(row => row.type === 'spend' && row.rewardId === a.id).map(row => row.timestamp), [90]);
  const distinct = mergeRfAccountSnapshots(first, second);
  assert.deepEqual(distinct.conflicts.filter(row => row.hard), [{ kind:'economy', key:'Aurora Shards double spend', hard:true }]);
  assert.ok(distinct.snapshot.account.ledger.some(row => row.version === WINTER_EVENT.id));
});

test('full backups bind media bytes to both the asset digest and song identity', async () => {
  const local = await localFixture();
  const { trainerMetronome } = await import('../src/rf-practice.js');
  const { rfSha256 } = await import('../src/rf-save.js');
  const media = trainerMetronome(chart);
  local.records.projects[0].audioBlob = media;
  local.records.projects[0].audioHash = await rfSha256(await media.arrayBuffer());
  const doc = await buildRfAccountSave(local, { ...options('full'), includeMedia: true });
  const valid = await validatedBytes(doc);
  assert.equal(valid.records.projects[0].audioBlob.size, media.size);
  doc.modules.projects.data[0].audioAsset.sha256 = '0'.repeat(64);
  await assert.rejects(validatedBytes(doc), { code: 'CONSISTENCY' });
});

test('standalone menu music round-trips and merges with legacy Blob storage', async () => {
  const local = await localFixture();
  const { trainerMetronome } = await import('../src/rf-practice.js');
  const media = trainerMetronome(chart);
  const audioBytes = await media.arrayBuffer();
  local.records.bgmTracks = [{ id: 'bgm-fixture', accountId: local.account.id, name: 'Menu.wav', audioBytes, audioType: media.type }];
  const doc = await buildRfAccountSave(local, { ...options('full'), includeMedia: true });
  assert.equal(Object.hasOwn(doc.modules.music.data[0], 'audioBytes'), false);
  assert.equal(Object.hasOwn(doc.modules.music.data[0], 'audioType'), false);
  const validated = await validatedBytes(doc);
  assert.deepEqual(await validated.records.bgmTracks[0].blob.arrayBuffer(), audioBytes);
  const merged = mergeRfAccountSnapshots(local, validated);
  assert.equal(merged.conflicts.some(conflict => conflict.kind === 'bgmTracks'), false);
  assert.deepEqual(merged.snapshot.records.bgmTracks, local.records.bgmTracks);
});
