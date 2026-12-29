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

// position is the media time in ms. The caller resets the clock at explicit
// discontinuities (start, practice loop, replay seek and intro skip).
export function advanceV3Clock(clock, media, position, now) {
  if (media.paused || media.ended || media.seeking) {
    clock.moving = false;
    clock.ct = clock.est = position;
    clock.pn = now;
    return;
  }

  // play() can resolve before the first tick. Never start judging from
  // elapsed wall time alone, even when readyState still claims enough data.
  if (position !== clock.ct) {
    clock.moving = position > clock.ct;
    clock.ct = position;
    clock.pn = now;
  }
  if (media.readyState < 3) clock.moving = false; // HAVE_FUTURE_DATA
  // Allow a single 60 Hz frame between coarse ticks. If a stalled player
  // resumes behind that prediction, hold until it catches up, never rewind.
  const coast = clock.moving ? Math.min(1000 / 60, now - clock.pn) * media.playbackRate : 0;
  clock.est = Math.max(clock.est, position + coast);
}
