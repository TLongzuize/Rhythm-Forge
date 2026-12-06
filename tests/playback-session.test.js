import assert from 'node:assert/strict';
import test from 'node:test';
import {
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
