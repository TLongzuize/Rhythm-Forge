import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeV3 } from '../src/v3/timeline.js';
import {
  generateV3Set,
  V3_COMPOSITION_REVISIONS,
  V3_ENGINE_REVISION,
} from '../src/v3/engine.js';
import { V3_NATIVE_DECODE_REVISIONS } from '../src/v3/client.js';
import { clarityRuns } from '../scripts/v3-audio-set.mjs';

test('default revision matches the latest measured clarity run and its decode policy', () => {
  const measured = clarityRuns.at(-1);
  assert.equal(V3_ENGINE_REVISION, measured.revision);
  assert(V3_COMPOSITION_REVISIONS.includes(V3_ENGINE_REVISION));
  assert(V3_NATIVE_DECODE_REVISIONS.includes(V3_ENGINE_REVISION));
  assert.equal(V3_NATIVE_DECODE_REVISIONS.at(-1), V3_ENGINE_REVISION);
});

test('measured clarity runs keep their prior chain and use native decode revisions', () => {
  assert.equal(clarityRuns[0].prior, 'clarity-1');
  for (const [i, run] of clarityRuns.entries()) {
    assert(V3_COMPOSITION_REVISIONS.includes(run.revision), run.revision);
    assert(V3_NATIVE_DECODE_REVISIONS.includes(run.revision), run.revision);
    assert(V3_COMPOSITION_REVISIONS.includes(run.prior), run.prior);
    if (i) assert.equal(run.prior, clarityRuns[i - 1].revision);
  }
  assert(V3_NATIVE_DECODE_REVISIONS.includes('clarity-1'));
});

test('decode policy keeps old revisions on their original legacy decode', () => {
  for (const revision of ['event-1', 'reprise-1', 'strike-2', 'groove-1']) {
    assert(V3_COMPOSITION_REVISIONS.includes(revision), revision);
    assert(!V3_NATIVE_DECODE_REVISIONS.includes(revision), revision);
  }
  for (const revision of V3_NATIVE_DECODE_REVISIONS)
    assert(V3_COMPOSITION_REVISIONS.includes(revision), revision);
  assert.equal(new Set(V3_COMPOSITION_REVISIONS).size, V3_COMPOSITION_REVISIONS.length);
  assert.equal(new Set(V3_NATIVE_DECODE_REVISIONS).size, V3_NATIVE_DECODE_REVISIONS.length);
});

test('explicit old revisions and the default still stamp their own composition revision', () => {
  const input = analyzeV3(new Float32Array(48000), 16000);
  input.quietRanges = [];
  input.events = [400, 800, 1200, 1600, 2000, 2400].map((timeMs, i) => ({
    timeMs,
    confidence: 0.78,
    strength: 0.78,
    band: i % 3,
    bandSpread: 0.1,
    coattack: 0,
    sustainEndMs: timeMs + 30,
  }));
  const stamp = (opts) =>
    generateV3Set(input, 'Policy', { difficulty: 'hard', ...opts })[0].chart.generator
      .compositionRevision;
  const current = stamp({});
  assert.equal(current, V3_ENGINE_REVISION);
  for (const revision of [...V3_NATIVE_DECODE_REVISIONS, 'reprise-1'])
    assert.equal(stamp({ compositionRevision: revision }), revision, revision);
});
