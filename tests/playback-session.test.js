import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceV3Clock,
  beginPlaybackCountdown,
  completePlaybackResume,
  createPlaybackSession,
  pausePlaybackMedia,
  playbackCountdownLabel,
  suspendPlayback,
} from '../src/playback-session.js';

test('pause holds chart time until the matching audio start succeeds', () => {
  const session = createPlaybackSession();
  suspendPlayback(session, 1275);
  const restart = beginPlaybackCountdown(session, 10000);
  assert.equal(beginPlaybackCountdown(session, 10020), null);
  assert.deepEqual(
    [10000, 11000, 12000, 13000].map(now => playbackCountdownLabel(session, now)),
    ['3', '2', '1', 'Starting audio…'],
  );
  assert.equal(session.frozenTime, 1275);
  assert.equal(completePlaybackResume(session, restart, 13020, true), true);
  assert.equal(session.frozenTime, null);
  assert.equal(session.phase, 'playing');
  assert.equal(playbackCountdownLabel(session, 13020), 'GO');
  assert.equal(playbackCountdownLabel(session, 13321), '');
});

test('another pause invalidates an in-flight audio start', () => {
  const session = createPlaybackSession();
  suspendPlayback(session, 1000);
  const first = beginPlaybackCountdown(session, 1);
  suspendPlayback(session, 1100);
  const second = beginPlaybackCountdown(session, 4000);
  assert.equal(completePlaybackResume(session, first, 7001, true), false);
  assert.equal(completePlaybackResume(session, second, 7002, false), true);
  assert.equal(session.phase, 'paused');
  assert.equal(session.frozenTime, 1000);
  assert.equal(playbackCountdownLabel(session, 7003), '');
});

class Recording extends EventTarget {
  constructor({ seeking = false, paused = false } = {}) {
    super();
    this.seeking = seeking;
    this.paused = paused;
    this.pauseCalls = 0;
  }

  pause() {
    assert.equal(this.seeking, false, 'native pause must run outside the seek');
    this.pauseCalls++;
    this.paused = true;
  }
}

test('native playback pauses immediately when no seek is active', () => {
  const media = new Recording();
  assert.equal(pausePlaybackMedia(media), null);
  assert.equal(media.pauseCalls, 1);
  assert.equal(pausePlaybackMedia(media), null);
  assert.equal(media.pauseCalls, 1);
});

test('native pause waits for the latest seek even if a prior seeked event is delivered', () => {
  const media = new Recording({ seeking: true });
  const pending = pausePlaybackMedia(media);
  media.dispatchEvent(new Event('seeked'));
  assert.equal(media.pauseCalls, 0);
  assert.equal(pending.signal.aborted, false);
  media.seeking = false;
  media.dispatchEvent(new Event('seeked'));
  media.dispatchEvent(new Event('seeked'));
  assert.equal(media.pauseCalls, 1);
  assert.equal(pending.signal.aborted, true);
});

test('an abandoned pause cannot stop a replacement recording', () => {
  for (const interruption of ['session ended', 'emptied', 'error', 'ended']) {
    const media = new Recording({ seeking: true });
    const pending = pausePlaybackMedia(media);
    if (interruption === 'session ended') pending.abort();
    else media.dispatchEvent(new Event(interruption));
    media.seeking = false;
    media.dispatchEvent(new Event('seeked'));
    assert.equal(media.pauseCalls, 0, interruption);
    assert.equal(pending.signal.aborted, true, interruption);
  }
});

function simulateV3(rate = 1) {
  const clock = { ct: 20000, est: 20000, pn: 0, moving: false };
  return (now, position, state) => {
    advanceV3Clock(clock, { readyState: 4, playbackRate: rate, ...state }, position, now);
    return clock.est;
  };
}

test('V3 requires media progress after start, stalls and seeks', () => {
  const read = simulateV3();
  assert.equal(read(900, 20000), 20000);
  assert.equal(read(910, 20010), 20010);
  assert.equal(read(930, 20010, { readyState: 2 }), 20010);
  assert.equal(read(1700, 20010), 20010);
  assert.equal(read(1710, 20020), 20020);
  assert.equal(read(1720, 500, { seeking: true }), 500);
  assert.equal(read(2720, 500), 500);
  assert.equal(read(2730, 510), 510);
  assert.equal(read(2740, 510, { paused: true }), 510);
  assert.equal(read(5000, 510), 510);
  assert.equal(read(5100, 610, { ended: true }), 610);
});

test('V3 bounds silent stalls even with readyState 4, then recovers without rewinding', () => {
  for (const rate of [0.5, 1, 1.5, 2]) {
    const read = simulateV3(rate);
    const tick = 20000 + 20 * rate;
    assert.equal(read(20, tick), tick);
    assert.equal(read(28, tick), tick + 8 * rate);
    const stalled = read(770, tick);
    assert.equal(stalled, tick + (1000 / 60) * rate);
    assert.equal(read(780, tick + 10 * rate), stalled);
    assert.equal(read(790, tick + 20 * rate), tick + 20 * rate);
    assert.equal(read(2000, tick + 1230 * rate), tick + 1230 * rate);
  }
});

test('V3 interpolates repeated 40 ms media ticks but never extrapolates a whole delayed tick', () => {
  const read = simulateV3();
  for (let t = 0; t <= 120; t += 10) read(t, 20000 + Math.floor(t / 40) * 40);
  assert.equal(read(150, 20120), 20150);
  assert.equal(read(900, 20120), 20120 + 1000 / 30);
  assert.equal(read(910, 20160), 20160);
  assert.equal(read(940, 20160), 20160 + 1000 / 60);
  assert.equal(read(950, 0, { seeking: true }), 0);
  assert.equal(read(960, 0), 0);
});

test('V3 does not learn a coarse clock from slow render frames or repeated reads in one frame', () => {
  const read = simulateV3();
  for (let t = 0; t <= 200; t += 40) {
    read(t, 20000 + t);
    read(t + 1, 20000 + t);
  }
  assert.equal(read(240, 20200), 20200 + 1000 / 60);
});
