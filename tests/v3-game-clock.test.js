import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { advanceV3Clock, v3InputDelay } from '../src/playback-session.js';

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
    v3InputDelay,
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

function move(env, time, ms = time - 100) {
  env.now = time;
  env.audio.currentTime = (20000 + ms) / 1000;
  return env.songMs();
}

const key = (timeStamp) => ({ timeStamp, isTrusted: true });

test('V3 judges the original input time across later frames and queued chord events', () => {
  const env = session('rf-v3');
  move(env, 112);
  move(env, 128);
  move(env, 148);
  move(env, 164);
  assert.equal(env.inputSongMs(key(125)), 20015); // offset -15 +5
  assert.equal(env.songMs(), 20054);
  move(env, 172);
  assert.equal(env.inputSongMs(key(125)), 20015);
  assert.equal(env.inputSongMs(key(163)), 20053);
  assert.equal(env.songMs(), 20062);
});

test('V3 ignores invalid, stale, synthetic and pre-seek timestamps', () => {
  const env = session('rf-v3');
  for (let t = 110; t <= 250; t += 10) move(env, t);
  for (const stamp of [0, -1, 149, NaN, Infinity, 251, 1700000000000]) {
    assert.equal(env.inputSongMs(key(stamp)), 20140);
  }
  assert.equal(env.inputSongMs({ timeStamp: 225, isTrusted: false }), 20140);
  env.now = 260;
  env.audio.currentTime = 1;
  env.resetClock();
  env.now = 275;
  env.audio.currentTime = 1.015;
  assert.equal(Math.round(env.inputSongMs(key(245))), 1005);
  env.now = 290;
  env.audio.currentTime = 1.030;
  assert.equal(Math.round(env.inputSongMs(key(245))), 1020);
  assert.equal(Math.round(env.inputSongMs(key(280))), 1010);
});

test('V3 respects rate, ring wrap, stalls, clock jumps and loss of data', () => {
  for (const rate of [0.5, 1, 1.5, 2]) {
    const env = session('rf-v3');
    env.audio.playbackRate = rate;
    for (let t = 104; t <= 500; t += 4) move(env, t, rate * (t - 100));
    assert.equal(env.inputSongMs(key(470)), 19990 + rate * 370);
    assert.equal(env.inputSongMs(key(410)), 19990 + rate * 400 - Math.min(100, 90 * rate));
    env.now = 600;
    const flat = env.songMs();
    assert.equal(env.inputSongMs(key(530)), flat);
    assert.equal(move(env, 620, 2500), 22490);
    assert.equal(env.inputSongMs(key(605)), 22490);
    env.audio.readyState = 2;
    move(env, 630, 2510);
    env.audio.readyState = 4;
    move(env, 640, 2520);
    assert.equal(env.inputSongMs(key(628)), 22510);
  }
});

test('V3 never estimates across a pause, rate transition or an autoplay event', () => {
  const env = session('rf-v3');
  move(env, 110);
  move(env, 140);
  env.game.autoplay = { replay: true };
  assert.equal(env.inputSongMs(key(120)), 20030);
  env.game.autoplay = null;
  env.audio.playbackRate = 2;
  move(env, 150, 60);
  assert.equal(env.inputSongMs(key(135)), 20050);
  env.audio.paused = true;
  assert.equal(env.inputSongMs(key(145)), 20050);
  env.audio.paused = false;
  move(env, 170, 100);
  assert.equal(env.inputSongMs(key(155)), 20090);
});

test('trusted timestamps do not backdate V1, V2 or unversioned gameplay', () => {
  for (const engine of ['rf-v1', 'rf-v2', undefined]) {
    const subject = session(engine);
    const control = session(engine);
    for (const t of [110, 140, 180]) {
      move(subject, t);
      move(control, t);
    }
    assert.equal(subject.inputSongMs(key(136)), control.songMs());
  }
});

test('V3 recovers queued presses only after the media clock confirms a delayed tick', () => {
  // Firefox Linux, Frozen Star, 21 s seek. Relative readings from the
  // production trace. The key event is simulated, not a human judgement.
  const env = session('rf-v3');
  for (const [t, position] of [
    [665,576.166], [691,576.166], [702,618.25], [735,618.25],
    [744,658.958], [776,658.958], [786,699.312], [816,699.312],
  ]) move(env, t, position);
  const capped = move(env, 921, 699.312);
  assert.equal(env.inputSongMs(key(890)), capped);
  const drawn = move(env, 931, 835.729);
  const expected = 19990 + 699.312 + (835.729 - 699.312) * (890 - 786) / (931 - 786);
  assert.ok(Math.abs(env.inputSongMs(key(890)) - expected) < 0.01);
  assert.equal(env.songMs(), drawn);
  assert.equal(env.inputSongMs(key(829)), drawn); // expired
});

test('V3 never bridges an unconfirmed stall or a gap across an invalid timeline', () => {
  for (const reason of ['stalled', 'jump', 'long', 'buffering', 'seeking', 'rate', 'pause', 'wrapped']) {
    const env = session('rf-v3');
    for (let t = 110; t <= 280; t += 10) move(env, t, Math.floor((t - 100) / 40) * 40);
    if (reason === 'buffering') env.audio.readyState = 2;
    if (reason === 'seeking') env.audio.seeking = true;
    if (reason === 'pause') env.audio.paused = true;
    if (reason === 'rate') env.audio.playbackRate = 2;
    if (reason === 'wrapped') for (let t = 281; t < 366; t++) move(env, t, 160);
    move(env, 366, 160);
    Object.assign(env.audio, {readyState: 4, seeking: false, paused: false, playbackRate: 1});
    const t = reason === 'long' ? 440 : 380;
    const pos = reason === 'stalled' ? 200 : reason === 'jump' ? 400 : t - 100;
    const drawn = move(env, t, pos);
    const judged = env.inputSongMs(key(t - 50));
    assert.equal(judged, drawn, reason);
  }
});

test('V3 uses the playback rate on both sides of a confirmed gap', () => {
  for (const rate of [0.5, 1, 1.5, 2]) {
    const env = session('rf-v3');
    env.audio.playbackRate = rate;
    for (let t = 100; t <= 290; t += 10) move(env, t, rate * Math.floor((t - 100) / 40) * 40);
    move(env, 380, rate * 160);
    const drawn = move(env, 390, rate * 290);
    assert.equal(env.inputSongMs(key(350)), drawn - rate * 40);
    assert.equal(env.inputSongMs(key(350)), drawn - rate * 40);
    assert.equal(env.songMs(), drawn);
  }
});
