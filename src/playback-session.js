export const RESUME_COUNTDOWN_MS = 3000;

export function pausePlaybackMedia(media) {
  if (media.paused) return null;
  if (!media.seeking) {
    media.pause();
    return null;
  }

  // Pausing the native player during a seek can leave WebKit's media clock
  // stalled after the next play(). The game can freeze before the seek ends.
  const pending = new AbortController();
  const cancel = () => pending.abort();
  const options = { signal: pending.signal };
  media.addEventListener('seeked', () => {
    if (media.seeking) return;
    cancel();
    media.pause();
  }, options);
  for (const event of ['emptied', 'error', 'ended']) media.addEventListener(event, cancel, options);
  return pending;
}

export function createPlaybackSession() {
  return {
    phase: 'playing',
    frozenTime: null,
    deadline: 0,
    attempt: null,
    goUntil: 0,
  };
}

export function suspendPlayback(session, chartTime) {
  if (session.phase === 'playing') session.frozenTime = chartTime;
  session.phase = 'paused';
  session.attempt = null;
  session.goUntil = 0;
}

export function beginPlaybackCountdown(session, now) {
  if (session.phase !== 'paused') return null;
  session.phase = 'countdown';
  session.deadline = now + RESUME_COUNTDOWN_MS;
  session.attempt = {};
  return session.attempt;
}

export function completePlaybackResume(session, attempt, now, started) {
  if (session.phase !== 'countdown' || session.attempt !== attempt) return false;
  session.attempt = null;
  session.phase = started ? 'playing' : 'paused';
  if (started) {
    session.frozenTime = null;
    session.goUntil = now + 300;
  }
  return true;
}

export function playbackCountdownLabel(session, now) {
  if (session.phase === 'countdown') {
    const seconds = Math.ceil((session.deadline - now) / 1000);
    return seconds > 0 ? String(seconds) : 'Starting audio…';
  }
  return now < session.goUntil ? 'GO' : '';
}
