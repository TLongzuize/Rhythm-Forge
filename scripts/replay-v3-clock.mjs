// Replay numeric HTMLMediaElement traces. No audio or browser required.
// Compare the one-frame cap and the adaptive clock on identical input.
import { readFileSync } from 'node:fs';
import { advanceV3Clock } from '../src/playback-session.js';

const quantile = (values, q) =>
  [...values].sort((a, b) => a - b)[Math.ceil(q * values.length) - 1];
const ms = (value) => Number(value.toFixed(2));

for (const engine of ['chromium', 'firefox', 'webkit']) {
  const path = new URL(`../benchmarks/v3-consistency/verification/sync/trace-${engine}.json`, import.meta.url);
  const data = JSON.parse(readFileSync(path));
  for (const adaptive of [false, true]) {
    const jitter = [], errors = [], ahead = [];
    let flat = 0;
    for (const { frames, samples, seek } of data) {
      const clock = { ct: frames[0][1], pn: 0, moving: false, est: frames[0][1] };
      const estimates = frames.map(([time, position, readyState], i) => {
        const prev = clock.est;
        if (!adaptive) clock.coarseTicks = 0;
        advanceV3Clock(clock, { readyState, playbackRate: 1 }, position, time);
        if (time > 400 && time < 2000) {
          jitter.push(Math.abs(clock.est - prev - (time - frames[i - 1][0])));
          ahead.push(clock.est - position);
          if (clock.est === prev) flat++;
        }
        return clock.est;
      });
      samples.forEach(({ mediaSeconds, clockMinusSignalMs }, i) => {
        if (clockMinusSignalMs == null) return;
        const t = 500 + i * 400;
        const k = frames.findIndex(([time]) => time >= t);
        const fraction = (t - frames[k - 1][0]) / (frames[k][0] - frames[k - 1][0]);
        const estimate = estimates[k - 1] + (estimates[k] - estimates[k - 1]) * fraction;
        errors.push(Math.abs(estimate - ((mediaSeconds - seek) * 1000 - clockMinusSignalMs)));
      });
    }
    console.log(JSON.stringify({
      engine, adaptive, matches: errors.length, medianAbsoluteMs: ms(quantile(errors, 0.5)),
      worstAbsoluteMs: ms(Math.max(...errors)), p95StepErrorMs: ms(quantile(jitter, 0.95)),
      flat, steps: jitter.length, maxAheadMs: ms(Math.max(...ahead))
    }));
  }
}
