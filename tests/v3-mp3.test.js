import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectV3Mp3, mp3Window, nativeDecodeMode, decodeMp3Blocks, V3_MP3_CLOCK } from '../src/v3/mp3.js';
import { analyzeMp3Signal, resampleV3 } from '../src/v3/resample.js';
import { prepareV3Playback, runV3 } from '../src/v3/client.js';
import { synthClicks } from './helpers.js';

// Real frame lengths, with dummy contents. These fixture bytes are for the
// parser only. Integration tests use actual browser decodes, not these stubs.
function stream({
  mono = false,
  rate = 44100,
  frames = 160,
  art = 0,
  tag = false,
  padding = 1344,
  delay = 576,
  vbr = false
} = {}) {
  const parts = [];
  for (let i = 0; i <= frames; i++) {
    const slow = vbr && i % 3 === 2;
    const extra = i % 2;
    const bytes = new Uint8Array(Math.floor((144000 * (slow ? 96 : 128)) / rate) + extra);
    bytes.set([255, 251, (slow ? 112 : 144) + (rate === 48000 ? 4 : 0) + extra * 2, mono ? 192 : 0]);
    parts.push(bytes);
  }
  const start = art ? art + 10 : 0;
  const size = parts.reduce((s, b) => s + b.length, 0);
  const bytes = new Uint8Array(start + size + (tag ? 128 : 0));
  if (art) bytes.set([73, 68, 51, 4, 0, 0, 0, art >> 14, (art >> 7) & 127, art & 127]);
  if (tag) bytes.set([84, 65, 71], start + size);
  let pos = start;
  for (const part of parts) {
    bytes.set(part, pos);
    pos += part.length;
  }
  const xing = start + (mono ? 21 : 36);
  const encoder = xing + 16 + (vbr ? 104 : 0);
  const view = new DataView(bytes.buffer);
  bytes.set(Buffer.from(vbr ? 'Xing' : 'Info'), xing);
  view.setUint32(xing + 4, vbr ? 15 : 3);
  view.setUint32(xing + 8, frames);
  view.setUint32(xing + 12, size);
  bytes.set(Buffer.from('LAME3.100'), encoder);
  bytes.set([delay >> 4, (delay << 4) | (padding >> 8), padding], encoder + 21);
  return { bytes, xing, encoder, next: start + parts[0].length };
}

test('only a complete Layer III stream with consistent clocks can enable gapless import', () => {
  for (const mono of [true, false]) {
    for (const rate of [44100, 48000]) {
      const { bytes } = stream({ mono, rate, vbr: true, art: 160758, tag: true });
      const raw = 160 * 1152;
      assert.deepEqual(inspectV3Mp3(bytes.buffer), {
        rate,
        channels: mono ? 1 : 2,
        raw,
        lead: 1105,
        length: raw - 1920
      });
    }
  }
  const { bytes, next, xing, encoder } = stream({ art: 43 });
  for (const [index, value] of [
    [7, 128],
    [next + 1, 250],
    [next + 2, 148],
    [next + 2, 0],
    [next + 3, 192],
    [xing, 0],
    [xing + 7, 2],
    [xing + 11, 28],
    [xing + 15, 2],
    [encoder, 0],
    [encoder + 21, 0]
  ]) {
    const damaged = bytes.slice();
    damaged[index] = value;
    assert.equal(inspectV3Mp3(damaged), undefined, 'offset ' + index);
  }
  for (const n of [0, 2, 5, 10, xing, encoder, next, bytes.length - 1])
    assert.equal(inspectV3Mp3(bytes.subarray(0, n)), undefined);
  assert.equal(inspectV3Mp3(stream({ delay: 4095 }).bytes), undefined);
  assert.equal(inspectV3Mp3(stream({ padding: 4095 }).bytes), undefined);
  assert.equal(inspectV3Mp3(stream({ frames: 1 }).bytes), undefined);
});

test('native decoder clocks can be gapless, padded or partially trimmed, never inferred from silence', () => {
  const info = inspectV3Mp3(stream().bytes);
  const { raw, length, rate } = info;
  const check = (length, sampleRate = rate, numberOfChannels = 2) =>
    mp3Window(info, { length, sampleRate, numberOfChannels });
  assert.deepEqual(check(length), { start: 0, length });
  assert.deepEqual(check(raw), { start: 1105, length });
  assert.deepEqual(check(raw - 529), { start: 576, length });
  assert.deepEqual(check(raw / 2, 22050), { start: 553, length: length / 2 });
  assert.equal(check(raw - 1), undefined);
  assert.equal(check(length + 1), undefined);
  assert.equal(check(raw, rate, 1), undefined);
  assert.equal(check(raw - 1152), undefined);
  assert.equal(check(0, 0), undefined);
  const shortPad = inspectV3Mp3(stream({ padding: 0 }).bytes);
  assert.equal(shortPad.length, raw - 1105);
});

test('centered resampling preserves rests and timing at both rates and rejects aliasing', () => {
  for (const rate of [44100, 48000]) {
    const samples = new Float32Array(rate + 17);
    const mark = Math.round(rate * 0.3946);
    samples[mark] = 1;
    const x = analyzeMp3Signal(samples, rate);
    assert.equal(x.length, Math.ceil((samples.length * 22050) / rate));
    const peak = x.indexOf(Math.max(...x));
    assert(Math.abs(peak - (mark * 22050) / rate) <= 1);
    assert(x.subarray(0, peak - 30).every((v) => v === 0));
    assert(samples.every((v, i) => v === Number(i === mark)));
    const energy = (hz) => {
      for (let i = 0; i < samples.length; i++) samples[i] = Math.sin((2 * Math.PI * hz * i) / rate);
      const y = resampleV3(samples, rate).subarray(60, -60);
      return Math.sqrt(y.reduce((s, v) => s + v * v, 0) / y.length);
    };
    assert(Math.abs(energy(2000) - Math.SQRT1_2) < 0.0001);
    assert(energy(15000) < 0.0001);
    assert.equal(resampleV3(new Float32Array([0.5]), rate)[0], 0.5);
  }
  assert.throws(() => analyzeMp3Signal(new Float32Array(), 44100), /native/);
  assert.throws(() => analyzeMp3Signal(new Float32Array(1), 32000), /native/);
});

function replace(t, name, value) {
  const old = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, name, old);
    else delete globalThis[name];
  });
}

function audio(rate, ...tracks) {
  return {
    numberOfChannels: tracks.length,
    sampleRate: rate,
    length: tracks[0].length,
    duration: tracks[0].length / rate,
    getChannelData: (i) => tracks[i]
  };
}

test('only a clocked V3 chart can request verified stereo trimming of ordinary encoder padding', async (t) => {
  const file = new Blob([stream().bytes]);
  const { raw, lead, length, rate } = inspectV3Mp3(await file.arrayBuffer());
  const left = new Float32Array(raw),
    right = left.slice();
  left[lead - 1] = right[lead + length] = 1;
  left[lead] = 0.25;
  right[lead + length - 1] = -0.5;
  let decoded = audio(rate, left, right);
  replace(
    t,
    'OfflineAudioContext',
    class {
      decodeAudioData() {
        return decoded;
      }
    }
  );
  const src = 'blob:song';
  const media = Object.assign(new EventTarget(), {
    src,
    currentSrc: src,
    duration: raw / rate,
    readyState: 1
  });
  const call = (clock) =>
    prepareV3Playback(
      media,
      file,
      Math.round((length * 1000) / rate),
      new AbortController().signal,
      undefined,
      clock
    );
  assert.equal(await call(), null);
  const wave = await call(V3_MP3_CLOCK);
  const view = new DataView(await wave.arrayBuffer());
  assert.equal(wave.size, 44 + length * 4);
  assert.equal(view.getInt16(44, true), 8192);
  assert.equal(view.getInt16(wave.size - 2, true), -16384);
  decoded = audio(rate, left.slice(0, -2), right.slice(0, -2));
  await assert.rejects(call(V3_MP3_CLOCK), /clock/);
  media.duration = length / rate;
  assert.equal(await call(V3_MP3_CLOCK), null);
});

test('native import, cache, explicit older revision, decoder fallback and cancellation stay isolated', async (t) => {
  const file = new Blob([stream({ mono: true }).bytes]);
  const { raw, lead, length, rate } = inspectV3Mp3(await file.arrayBuffer());
  const source = new Float32Array(raw);
  const make = (sr) => synthClicks({ sr, startMs: 400, segments: [{ bpm: 140, ms: 3500 }] }).samples;
  source.set(make(rate), lead);
  let mismatch = false,
    cancel;
  const rates = [],
    jobs = [],
    progress = [];
  replace(t, 'navigator', { deviceMemory: 8, hardwareConcurrency: 8 });
  replace(
    t,
    'OfflineAudioContext',
    class {
      constructor(_, __, hz) {
        this.hz = hz;
      }
      decodeAudioData() {
        rates.push(this.hz);
        cancel?.abort();
        return audio(this.hz, this.hz === rate ? (mismatch ? source.slice(0, -713) : source) : make(this.hz));
      }
    }
  );
  replace(t, 'self', {});
  await import('../src/v3/worker.js?native');
  replace(
    t,
    'Worker',
    class {
      postMessage(data) {
        jobs.push(data);
        self.postMessage = (reply) => this.onmessage({ data: reply });
        self.onmessage({ data });
      }
      terminate() {}
    }
  );
  const run = (opts, key = file) =>
    runV3(
      file,
      'Clicks',
      { difficulty: 'hard', ...opts },
      (cancel ?? new AbortController()).signal,
      (n) => progress.push(n),
      key
    );
  const [first] = await run();
  assert.deepEqual(jobs[0].region, { start: lead, length });
  assert.equal(first.chart.generator.audioClock, V3_MP3_CLOCK);
  assert.equal(first.chart.metadata.audioDurationMs, Math.round((length * 1000) / rate));
  assert(Math.abs(first.chart.notes[0].timeMs - 400) < 15);
  assert.equal(progress[0], 12);
  assert(progress.every((p, i) => !i || p >= progress[i - 1]));
  const [same] = await run({ compositionRevision: 'clarity-1' });
  assert.deepEqual(same.chart, {
    ...first.chart,
    generator: { ...first.chart.generator, compositionRevision: 'clarity-1' },
  });
  assert.equal(same.chart.generator.compositionRevision, 'clarity-1');
  assert.equal(first.chart.generator.compositionRevision, 'clarity-3');
  assert.equal(same.chart.generator.audioClock, V3_MP3_CLOCK);
  assert(jobs[1].analysis);
  const [focus] = await run({ compositionRevision: 'focus-1' });
  assert.equal(focus.chart.generator.audioClock, V3_MP3_CLOCK);
  assert.equal(focus.chart.generator.compositionRevision, 'focus-1');
  assert(jobs[2].analysis);
  const [older] = await run({ compositionRevision: 'reprise-1' });
  assert.equal(older.chart.generator.audioClock, undefined);
  assert.equal(older.chart.generator.compositionRevision, 'reprise-1');
  mismatch = true;
  const [fallback] = await run();
  assert.equal(fallback.chart.generator.audioClock, undefined);
  assert.deepEqual(rates, [rate, 22050, rate, 22050]);
  cancel = new AbortController();
  await assert.rejects(run({}, {}), { name: 'AbortError' });
  assert.equal(jobs.length, 5);
});

test('long imports can use indexed MPEG blocks without increasing the old PCM or playback budgets', () => {
  const info = { rate: 44100, channels: 2 };
  const mode = (seconds, compact) => nativeDecodeMode({ ...info, raw: seconds * info.rate }, compact);
  assert.equal(nativeDecodeMode(), undefined);
  assert.equal(mode(165, true), 'whole');
  assert.equal(mode(407, true), 'blocks');
  assert.equal(mode(407, false), 'whole');
  assert.equal(mode(770, false), 'blocks');
  assert.equal(mode(490, true), undefined);
  assert.equal(mode(1000, false), undefined);
});

test('chunked import verifies frame offsets, joins and decoder lengths before trusting any PCM', async () => {
  const { bytes, next } = stream({ frames: 1217, vbr: true, art: 500 });
  const meta = inspectV3Mp3(bytes, true);
  assert.equal(meta.offsets[0], next);
  assert.equal(meta.offsets.at(-1), bytes.byteLength);
  assert.equal(meta.offsets.length, 1218);
  const ref = new Float32Array(meta.raw);
  for (let i = 0; i < ref.length; i++) ref[i] = ((i * 13 + 7) % 2003) / 2048;
  async function attempt(action) {
    const controller = new AbortController();
    const progress = [];
    let frame = 0,
      calls = 0;
    const decoder = {
      async decodeAudioData(slice) {
        calls++;
        const start = frame ? frame - 32 : 0;
        const end = Math.min(frame + 1200, 1217);
        assert.deepEqual(new Uint8Array(slice), bytes.subarray(meta.offsets[start], meta.offsets[end]));
        const first = start * 1152 + Number(action === 'seam' && frame > 0);
        const last = end * 1152 - Number(action === 'short');
        const x = ref.slice(first, last);
        if (first !== start * 1152) {
          const moved = new Float32Array(x.length + 1);
          moved.set(x);
          return audio(meta.rate, moved, moved);
        }
        if (action === 'cancel') controller.abort();
        frame = end;
        return audio(meta.rate, x, action === 'inverted' ? x.map((n) => -n) : x);
      }
    };
    const pending = decodeMp3Blocks(bytes.buffer, meta, decoder, controller.signal, (p) => progress.push(p));
    if (action === 'cancel') {
      await assert.rejects(pending, { name: 'AbortError' });
      assert.equal(calls, 1);
      assert.deepEqual(progress, []);
    } else if (action === 'ok') {
      assert.deepEqual(await pending, ref);
      assert.equal(calls, 2);
      assert.deepEqual(progress, [10, 11]);
    } else assert.equal(await pending, undefined);
  }
  for (const action of ['ok', 'seam', 'short', 'inverted', 'cancel']) await attempt(action);
});

test('Firefox Linux seek repair keeps the source rate and verifies the decoder window', async (t) => {
  const platform = {
    platform: 'Linux x86_64', vendor: '', userAgent: 'Gecko/20100101 Firefox/144.0', hardwareConcurrency: 8
  };
  const simulated = { ...platform };
  replace(t, 'navigator', simulated);
  const rates = [];
  let decoded;
  replace(t, 'OfflineAudioContext', class {
    constructor(_channels, _frames, rate) { rates.push(rate); }
    async decodeAudioData() { return decoded; }
  });
  for (const rate of [44100, 48000]) {
    const file = new Blob([stream({ rate }).bytes]);
    const { length, lead, raw } = inspectV3Mp3(await file.arrayBuffer());
    const left = new Float32Array(raw);
    left[lead] = .5;
    decoded = audio(rate, left, new Float32Array(raw));
    const src = 'blob:input';
    const media = Object.assign(new EventTarget(), {
      src, currentSrc: src, duration: length / rate, readyState: 1
    });
    const call = (seek, clock = V3_MP3_CLOCK, install) => prepareV3Playback(
      media, file, Math.round(length * 1000 / rate), new AbortController().signal, install, clock, seek
    );
    assert.equal(await call(false), null);
    assert.equal(await call(true, 'legacy'), null);
    for (const excluded of [
      { platform: 'MacIntel' }, { platform: 'Win32' }, { userAgent: 'Android Firefox/144.0' },
      { userAgent: 'Chrome/144.0' }, { platform: 'Linux armv8l' }
    ]) {
      Object.assign(simulated, platform, excluded);
      assert.equal(await call(true), null);
    }
    Object.assign(simulated, platform);
    const wave = await call(true);
    const view = new DataView(await wave.arrayBuffer());
    assert.equal(view.getUint32(24, true), rate);
    assert.equal(wave.size, 44 + length * 4);
    assert.equal(view.getInt16(44, true), 16384);
    const original = decoded;
    const half = new Float32Array(Math.round(length * 22050 / rate));
    decoded = audio(22050, half, half);
    await assert.rejects(call(true), /sample rate/);
    decoded = original;
    await assert.rejects(call(true, V3_MP3_CLOCK, () => {
      media.error = { code: 4 };
      return media.src = media.currentSrc = 'blob:replacement';
    }), /temporary playback/);
  }
  assert.deepEqual(rates, [44100, 44100, 44100, 48000, 48000, 48000]);
});

test('optional seek repair skips oversize MP3s without reading or downsampling them', async (t) => {
  replace(t, 'navigator', {
    platform: 'Linux x86_64', vendor: '', userAgent: 'Firefox/144.0', hardwareConcurrency: 4
  });
  replace(t, 'OfflineAudioContext', class { constructor() { assert.fail('unexpected decode'); } });
  for (const [duration, size] of [[407, 8000000], [90, 33554433]]) {
    const file = { size, arrayBuffer: () => assert.fail('unexpected read') };
    const media = Object.assign(new EventTarget(), { src: 'x', currentSrc: 'x', duration, readyState: 1 });
    assert.equal(await prepareV3Playback(media, file, duration * 1000, new AbortController().signal,
      undefined, V3_MP3_CLOCK, true), null);
  }
});
