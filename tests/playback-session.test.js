import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginPlaybackCountdown,
  completePlaybackResume,
  createPlaybackSession,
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
