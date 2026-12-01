import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateScoreV2, gradeForScoreV2, SCORE_V2_MAX, SCORE_V2_VERSION } from '../src/score-v2.js';

test('ScoreV2 perfect play reaches the standardised one-million cap', () => {
  const sequence = Array.from({ length: 100 }, () => 'marvelous');
  const result = calculateScoreV2({ judgementSequence: sequence, judgements: { marvelous: 100 }, maxCombo: 100, maxPossibleCombo: 100 });
  assert.equal(result.score, SCORE_V2_MAX);
  assert.equal(result.version, SCORE_V2_VERSION);
  assert.equal(result.accuracyRatio, 1);
  assert.equal(result.comboProgress, 1);
});

test('ScoreV2 is deterministic, bounded and penalises broken combo and lower judgements', () => {
  const params = { judgementSequence: ['marvelous', 'great', 'miss', 'perfect', 'good'], judgements: { marvelous: 1, great: 1, miss: 1, perfect: 1, good: 1 }, maxCombo: 2, maxPossibleCombo: 5 };
  const a = calculateScoreV2(params), b = calculateScoreV2(params);
  assert.deepEqual(a, b);
  assert.ok(a.score >= 0 && a.score < SCORE_V2_MAX);
  assert.ok(a.comboProgress < 1);
  assert.ok(a.accuracyRatio < 1);
});

test('ScoreV2 accounts for hold heads and tails as independent judged objects', () => {
  const result = calculateScoreV2({ judgementSequence: ['marvelous', 'marvelous', 'marvelous'], judgements: { marvelous: 3 }, maxCombo: 3, maxPossibleCombo: 3 });
  assert.equal(result.expectedObjects, 3);
  assert.equal(result.judgedObjects, 3);
  assert.equal(result.score, SCORE_V2_MAX);
});

test('ScoreV2 separates current accuracy from map completion progress', () => {
  const sequence = Array.from({ length: 10 }, () => 'marvelous');
  const result = calculateScoreV2({ judgementSequence: sequence, judgements: { marvelous: 10 }, maxCombo: 10, maxPossibleCombo: 100, expectedObjects: 100 });
  assert.equal(result.accuracyRatio, 1, 'future notes must not count as misses');
  assert.equal(result.accuracyProgress, .1);
  assert.ok(result.score > 85_000 && result.score < 120_000, `unexpected partial-map score ${result.score}`);
});

test('SS grade begins at 99 percent, including plays containing a miss', () => {
  assert.equal(gradeForScoreV2(99), 'SS');
  assert.equal(gradeForScoreV2(99.01), 'SS');
  assert.equal(gradeForScoreV2(98.99), 'S');
});

test('session accumulator matches batch ScoreV2 through every hit and after seeking', async () => {
  const { createScoreV2Recorder } = await import('../src/score-v2.js');
  const totals = { marvelous: 0, perfect: 0, great: 0, good: 0, ok: 0, bad: 0, miss: 0 };
  const record = createScoreV2Recorder(10);
  for (const entries of [['marvelous','great','bad','miss','perfect','ok','good'],['marvelous','perfect','marvelous']]) {
    const sequence = [], counts = { ...totals };
    let combo = 0, maxCombo = 0;
    for (const tier of entries) {
      sequence.push(tier);
      counts[tier]++;
      combo = ['miss','bad'].includes(tier) ? 0 : combo + 1;
      maxCombo = Math.max(maxCombo, combo);
      assert.deepEqual(record(counts, sequence, maxCombo), calculateScoreV2({
        judgements: counts, judgementSequence: sequence, maxCombo, maxPossibleCombo: 10, expectedObjects: 10,
      }));
    }
  }
});
