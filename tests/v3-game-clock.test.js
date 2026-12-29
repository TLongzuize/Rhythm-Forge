import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { advanceV3Clock } from '../src/playback-session.js';

// Exercise the clock used by draw and input, including offset order. Avoid
// starting the DOM, worker or real-time timers in the deterministic cases.
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const clock = app.slice(app.indexOf('const clk='), app.indexOf('function updateSkip('));

function session(engine) {
  const env = {
    game: { chart: { generator: { engine } }, playback: {}, settings: { offset: -15 }, chartOffset: 5 },
    audio: { currentTime: 20, playbackRate: 1, readyState: 4 },
    lead: { on: false },
    state: {},
    playbackBounds: () => ({ start: 20000 }),
    performance: { now: () => env.now },
    now: 100,
    context: { baseLatency: 0.01, outputLatency: 0.04 },
    clamp: (n, lo, hi) => Math.max(lo, Math.min(n, hi)),
    advanceV3Clock,
  };
  runInNewContext(clock + '\nlatCtx = context; resetClock();', env);
  return env;
}

test('V3 countdown, input and resume apply manual offsets once, independent of menu output', () => {
  const env = session('rf-v3');
  env.lead = { on: true, end: 600 };
  assert.equal(env.songMs(), 19490);
  env.now = 600;
  assert.equal(env.songMs(), 19990);
  env.lead.on = false;
  env.resetClock();
  env.context.outputLatency = 0.19;
  env.now += 750;
  assert.equal(env.songMs(), 19990);
  env.audio.currentTime = 20.25;
  assert.equal(env.songMs(), 20240);
  env.game.playback.frozenTime = 20240;
  env.audio.currentTime = 3;
  env.now += 3000;
  assert.equal(env.songMs(), 20240);
  env.game.playback.frozenTime = null;
  env.resetClock();
  assert.equal(env.songMs(), 2990);
});

test('V1, V2 and unversioned charts retain legacy latency compensation', () => {
  for (const engine of ['rf-v1', 'rf-v2', undefined]) {
    const env = session(engine);
    env.lead = { on: true, end: 600 };
    assert.equal(env.songMs(), 19440);
    env.lead.on = false;
    env.audio.paused = true;
    assert.equal(env.songMs(), 19940);
  }
});
