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
    clock.inputCount = 0;
    clock.moving = false;
    clock.ct = clock.est = position;
    clock.pn = now;
    return;
  }

  // play() can resolve before the first tick. Never start judging from
  // elapsed wall time alone, even when readyState still claims enough data.
  const rate = media.playbackRate;
  if (position !== clock.ct) {
    // Some media clocks update every ~40 ms. Require two successive
    // steps with intervening reads at the same position. A slow render
    // loop alone is not evidence of a coarse media clock.
    const step = (position - clock.ct) / rate;
    const coarse = clock.moving && clock.last - clock.pn >= 5 &&
      step >= 30 && step <= 55 && Math.abs(now - clock.pn - step) <= 20;
    clock.coarseTicks = coarse ? Math.min(2, (clock.coarseTicks || 0) + 1) : 0;
    clock.moving = position > clock.ct;
    clock.ct = position;
    clock.pn = now;
  }
  clock.last = now;
  if (media.readyState < 3) clock.moving = false; // HAVE_FUTURE_DATA
  // One 60 Hz frame normally, at most two for confirmed coarse clocks.
  // Bound the prediction in chart time too, even at fast practice rates.
  const limit = clock.coarseTicks === 2 ? 1000 / 30 : 1000 / 60;
  const coast = clock.moving ? Math.min(1000 / 30, Math.min(limit, now - clock.pn) * rate) : 0;
  clock.est = Math.max(clock.est, position + coast);
  if (!clock.moving || clock.inputRate !== rate) clock.inputCount = 0;
  clock.inputRate = rate;
  if (clock.moving) {
    // Bounded, allocation-free after the first frame. Keep both sides of a
    // queued input even when a draw or another lane runs before its handler.
    const samples = clock.inputSamples ??= new Float64Array(64);
    const i = (clock.inputCount++ * 2) % samples.length;
    samples[i] = now;
    samples[i + 1] = clock.est;
  }
}

// Backdate only the judgement, never the draw clock. Interpolate between
// observations of the same media timeline. A blind subtraction of wall time
// would move notes backwards during a stall or across a practice seek.
export function v3InputDelay(clock, stamp) {
  const count = clock.inputCount;
  const data = clock.inputSamples;
  if (!clock.moving || !(count >= 2) || !(stamp > 0)) return 0;
  const age = clock.last - stamp;
  if (!(age > 0 && age <= 100)) return 0;
  const rate = clock.inputRate;
  let next = ((count - 1) * 2) % data.length;
  for (let offset = 2; offset < Math.min(count * 2, data.length); offset += 2) {
    const prev = (next + data.length - 2) % data.length;
    const span = data[next] - data[prev];
    const delta = data[next + 1] - data[prev + 1];
    // Reject discontinuities and long render gaps. Allow a frame of jitter.
    if (span > 150 || Math.abs(delta - span * rate) > 1000 / 60) return 0;
    if (data[prev] <= stamp) {
      const atInput = data[prev + 1] + delta * ((stamp - data[prev]) / span);
      return Math.min(100, age * rate, Math.max(0, clock.est - atInput));
    }
    next = prev;
  }
  return 0;
}
