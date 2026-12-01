import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoCharts } from '../src/core.js';
import { calculatePlayRp, projectLiveRp, rankedPlayEligibility, RF_RP_VERSION, totalRfPoints, unifiedDifficulty } from '../src/rf-points.js';
import { awardsForForgePlay, deriveForgeProgression, forgeLevel, forgeRankCounts, forgeAchievementCards } from '../src/rf-progression.js';

const demo = createDemoCharts().map(item => item.chart);

test('unified chart difficulty is monotone across the four existing demo arrangements', () => {
  const difficulty = demo.map(unifiedDifficulty);
  assert.ok(difficulty.every((row, index) => !index || row.rating > difficulty[index - 1].rating), JSON.stringify(difficulty));
  const alternateLabel = { ...demo[1], metadata: { ...demo[1].metadata, difficulty: 'expert' } };
  assert.equal(unifiedDifficulty(alternateLabel).rating, difficulty[1].rating);
});

test('RP responds to accuracy, quality and chart workload and agrees with its full projection', () => {
  const difficulty = unifiedDifficulty(demo[2]);
  const input = { difficulty, accuracy: 96, maxCombo: 65, totalObjects: 108, meanAbsoluteErrorMs: 26, eligible: true };
  const value = calculatePlayRp(input);
  assert.ok(value > calculatePlayRp({ ...input, accuracy: 90 }));
  assert.ok(value > calculatePlayRp({ ...input, maxCombo: 20 }));
  assert.ok(value > calculatePlayRp({ ...input, meanAbsoluteErrorMs: 48 }));
  assert.ok(value > calculatePlayRp({ ...input, difficulty: unifiedDifficulty(demo[0]) }));
  assert.equal(projectLiveRp(input, 108, 0).value, value);
  assert.equal(calculatePlayRp({ ...input, eligible: false }), null);
  assert.equal(rankedPlayEligibility({ difficulty, modifiers: ['mirror'] }).eligible, true);
  assert.equal(rankedPlayEligibility({ difficulty, noFail: true }).eligible, true);
  for (const denied of [{ noFail: true, failSaved: true }, { practice: true }, { autoplay: true }, { rate: .75 }, { failed: true }]) {
    assert.equal(rankedPlayEligibility({ difficulty, ...denied }).eligible, false);
  }
});

test('duplicate song groups share one ranked slot and best play weighting is deterministic', () => {
  const rows = [
    { id: 'a', rpVersion: RF_RP_VERSION, ranked: true, songGroup: 'song-a', rp: 30 },
    { id: 'b', rpVersion: RF_RP_VERSION, ranked: true, songGroup: 'song-a', rp: 25 },
    { id: 'c', rpVersion: RF_RP_VERSION, ranked: true, songGroup: 'song-b', rp: 20 },
    { id: 'd', rpVersion: 'legacy', ranked: true, songGroup: 'song-d', rp: 100 },
  ];
  assert.equal(totalRfPoints(rows), 49);
  assert.equal(totalRfPoints([...rows].reverse()), 49);
});

test('XP is transactional, manual-play scoped and levels can be reconstructed', () => {
  const now = Date.UTC(2026, 10, 25);
  const play = { id: 'play-1', accountId: 'local', completed: true, accuracy: 91, completedAt: now,
    durationMs: 31_000, score: 700000, maxCombo: 28, totalObjects: 100, songGroup: 'song-a' };
  const earned = awardsForForgePlay(play, [], [], 2);
  assert.ok(earned.some(row => row.resource === 'forge-xp'));
  assert.ok(earned.some(row => row.rewardId === 'first-clear'));
  assert.equal(awardsForForgePlay({ ...play, autoplay: true }, [], [], 2).length, 0);
  assert.equal(awardsForForgePlay(play, [play], earned, 2).length, 0);
  assert.equal(deriveForgeProgression([play], earned, 2, now).level, 1);
  assert.deepEqual(forgeLevel(100), { level: 2, start: 100, next: 280 });
});

test('rank shelf derives one ranked grade per recording independently of attempts and order', () => {
  const row={ranked:true,completed:true,difficulty:'normal'};
  const plays=[
    {...row,songGroup:'a',grade:'A',score:900000},
    {...row,songGroup:'a',grade:'S',score:960000},
    {...row,songGroup:'a',grade:'SH',score:966000},
    {...row,songGroup:'a',grade:'SS',score:999999,practice:true},
    {...row,songGroup:'b',grade:'SSH',score:999999},
    {...row,songGroup:'c',grade:'SS',score:1000000,ranked:false},
    {...row,songGroup:'d',grade:'A',score:930000},
  ];
  const expected={SS:1,S:1,A:1};
  assert.deepEqual(forgeRankCounts(plays),expected);
  assert.deepEqual(forgeRankCounts([...plays,...plays].reverse()),expected);
});
test('seasonal achievements unlock once and the profile derives the award state', () => {
  const play={id:'winter-1',accountId:'local',songGroup:'winter-one',ranked:true,completed:true,accuracy:98,
    durationMs:30000,completedAt:Date.UTC(2026,10,25,12),score:970000,maxCombo:55};
  const passport={stages:{'lantern-trail':{cleared:true},'crystal-route':{cleared:true}}};
  const ledger=awardsForForgePlay(play,[],[],1,passport);
  assert.ok(ledger.some(row=>row.rewardId==='winter-first'));
  assert.ok(!awardsForForgePlay(play,[play],ledger,1,passport).some(row=>row.rewardId==='winter-first'));
  const cards=forgeAchievementCards([play],deriveForgeProgression([play],ledger,1),passport);
  assert.equal(cards.find(card=>card.id==='winter-first').earned,true);
  assert.equal(cards.find(card=>card.id==='winter-routes').value,1);
});
