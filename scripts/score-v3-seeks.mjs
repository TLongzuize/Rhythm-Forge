// Numeric loopback observations only. See benchmarks/v3-consistency/FIREFOX.md.
// Keep each seek separate, match only the same measurement windows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const plan = {
  development: { volatile: [20, 0, 80], galaxy: [200, 0, 216] },
  transfer: { 'holiday-weasel': [0, 21], 'mountain-emperor': [0, 21], 'frozen-star': [0, 21] },
};
plan.repeat = plan.transfer;
plan.events = plan.transfer;
plan.actual = { 'carol-of-the-bells': [9, 60], 'hall-of-the-mountain-king': [9, 60] };
plan.candidate = plan.development;
plan.production = plan.transfer;
const directory = new URL('../benchmarks/v3-consistency/verification/seek/', import.meta.url);
const median = list => {
  const a = list.map(Math.abs).sort((a, b) => a - b);
  return a.length ? +((a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2).toFixed(3) : null;
};
function describe(pairs) {
  const before = median(pairs.map(x => x[0]));
  const after = median(pairs.map(x => x[1]));
  return { matched: pairs.length, before, after, gain: pairs.length ? +(before - after).toFixed(3) : null };
}

const readSet = set => readFileSync(new URL(set + '.jsonl', directory), 'utf8')
  .trim().split(/\r?\n/).map(s => JSON.parse(s));
// Diagnostics only. Keep the paired sets, denominators and exit codes fixed.
function warnAboutWindows(set, row) {
  const { track, seek, arm, error, frames, samples } = row;
  if (error) {
    console.error(JSON.stringify({ set, track, seek, arm, error }));
    return;
  }
  const times = frames.map(frame => frame[0]);
  for (const [k, sample] of samples.entries()) {
    const at = 500 + 400 * k;
    const from = times.findLast(t => t <= at);
    const to = times.find(t => t >= at);
    assert(from != null && to != null, 'Trace does not bracket the measured window');
    const { v3MinusSignalMs: v3, clockMinusSignalMs: media, correlation } = sample;
    if (correlation < .95 || !Number.isFinite(v3) || !Number.isFinite(media) ||
        Math.abs(v3) > 45 || Math.abs(media) > 100 || to - from > 45) {
      console.error(JSON.stringify({ set, track, seek, arm, windowMs: at, from, to,
        spanMs: to - from, v3, media, correlation }));
    }
  }
}

const args = process.argv.slice(2);
const warnings = args.includes('--warnings');
const selection = args.filter(arg => arg !== '--warnings');
for (const key of selection) assert(Object.hasOwn(plan, key), 'Unknown series ' + key);
for (const [set, tracks] of Object.entries(plan)) {
  if (selection.length && !selection.includes(set)) continue;
  const consecutive = set === 'actual' || set === 'production';
  const runtime = consecutive || set === 'candidate';
  // The two original recordings reuse the fixed development baseline.
  // Other runtime comparisons alternate the order of consecutive runs.
  const rows = set === 'candidate'
    ? [...readSet('development').filter(r => r.arm === 'native'), ...readSet('candidate')]
    : readSet(set);
  const seeks = [];
  let failures = 0, total = 0, pass = true;
  for (const [track, points] of Object.entries(tracks)) {
    for (const seek of points) {
      const pair = rows.filter(r => r.track === track && r.seek === seek);
      const native = pair.find(r => r.arm === (consecutive ? 'before' : 'native'));
      const wave = pair.find(r => runtime ? r.arm === 'lab' : r.enabled === 'pcm-control');
      assert(pair.length === 2 && native && wave, 'Expected two distinct playback arms');
      for (const row of pair) {
        if (warnings) warnAboutWindows(set, row);
        if (row.error || row.exitCode || row.samples?.some(s => !(s.correlation >= .95) ||
          !Number.isFinite(s.v3MinusSignalMs) || Math.abs(s.v3MinusSignalMs) > 100 ||
          !Number.isFinite(s.clockMinusSignalMs) || Math.abs(s.clockMinusSignalMs) > 100)) failures++;
        if (row.error) continue;
        assert(row.gapless && row.samples.length === 3);
        assert(Math.abs(row.duration - row.expected) <= .003);
        if (runtime || row === native) assert.equal(row.enabled, true);
        if (row === native || (runtime && !seek)) assert.equal(row.waveBytes, 0);
        else {
          const rate = ['frozen-star', 'hall-of-the-mountain-king'].includes(track) ? 48000 : 44100;
          if (!runtime) assert.equal(row.pcmRate, rate);
          // All reference recordings in this test are stereo.
          assert(Math.abs((row.waveBytes - 44) / 4 - row.expected * rate) < 1, 'PCM rate or frame count');
        }
      }
      if (!native.error && !wave.error) assert.equal(native.expected, wave.expected);
      const samples = [];
      for (let k = 0; k < 3; k++) {
        const window = pair.map(row => row.samples?.[k]);
        if (window.every(s => s?.correlation >= .95 && Number.isFinite(s.v3MinusSignalMs))) {
          samples.push([native.samples[k].v3MinusSignalMs, wave.samples[k].v3MinusSignalMs]);
        }
      }
      total += samples.length;
      if (seek > 0) seeks.push(...samples);
      const result = describe(samples);
      if (result.matched < 2 || result.gain < -5) pass = false;
      console.log(JSON.stringify({ set, track, seek, ...result }));
    }
  }
  assert.equal(rows.length, 2 * Object.values(tracks).flat().length);
  const afterSeek = describe(seeks);
  pass &&= afterSeek.gain >= 10;
  console.log(JSON.stringify({ set, total, failures, afterSeek, pairGate: pass, pass: pass && !failures }));
  // The comparison threshold and the original per-run checks are separate.
  if (!pass || failures) process.exitCode = 1;
}
