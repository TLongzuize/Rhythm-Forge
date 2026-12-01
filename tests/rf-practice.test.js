import assert from 'node:assert/strict';
import test from 'node:test';
import { validateChart } from '../src/core.js';
import { createTrainerChart, nextAdaptiveRate, practiceHighlights, RF_TRAINER_PATTERNS, trainerMetronome } from '../src/rf-practice.js';

test('all trainer patterns produce playable 4K charts and retain a local timing source', async () => {
  assert.equal(Object.keys(RF_TRAINER_PATTERNS).length, 12);
  for (const pattern of Object.keys(RF_TRAINER_PATTERNS)) {
    const chart = createTrainerChart({ pattern, bpm: 160, subdivisions: 4, seconds: 15, difficulty: 'hard' });
    assert.equal(validateChart(chart).valid, true, pattern);
    assert.ok(chart.notes.length >= 50, pattern);
    const data = await trainerMetronome(chart).arrayBuffer();
    assert.equal(new TextDecoder().decode(data.slice(0, 4)), 'RIFF');
    assert.equal(data.byteLength, 44 + 15 * 8000 * 2);
  }
});

test('weakest section weighs misses and hold-tail breaks and adaptation stays bounded', () => {
  const events = Array.from({ length: 30 }, (_, index) => ({
    expectedTimeMs: index * 1000, judgement: index > 20 ? 'miss' : 'marvelous', combo: index > 20 ? 0 : index + 1,
    noteType: index > 20 ? 'hold-tail' : 'tap', hitErrorMs: index % 4,
  }));
  const insight = practiceHighlights(events, 30_000);
  assert.ok(insight.weakest.start >= 14_000);
  assert.ok(insight.weakest.end <= 30_000);
  assert.ok(insight.highlights.some(item => item.name === 'Combo break'));
  assert.equal(nextAdaptiveRate(.5, { accuracy: 20 }), .5);
  assert.equal(nextAdaptiveRate(1.5, { accuracy: 99 }), 1.5);
  assert.equal(nextAdaptiveRate(1, { accuracy: 94 }), 1.05);
});
