import test from 'node:test';
import assert from 'node:assert/strict';
import { playbackWave, playbackCorrection, unreliableMp3Seeks, installPlaybackWave } from '../src/v3/playback.js';
import { prepareV3Playback } from '../src/v3/client.js';

function metadata(duration) {
  return Object.assign(new EventTarget(), {
    src: 'blob:current',
    currentSrc: 'blob:current',
    duration,
    readyState: 1
  });
}
function buffer(rate, ...tracks) {
  return {
    sampleRate: rate,
    length: tracks[0].length,
    numberOfChannels: tracks.length,
    duration: tracks[0].length / rate,
    getChannelData: (index) => tracks[index]
  };
}

test('temporary PCM playback preserves stereo, frame positions and segment boundaries', async () => {
  const left = new Float32Array(32769),
    right = left.slice();
  left.set([1.2, -0.75, 0]);
  right.set([-1.2, 0.5, 0]);
  left[32768] = 0.25;
  const wave = await playbackWave(buffer(22050, left, right), new AbortController().signal);
  const bytes = new DataView(await wave.arrayBuffer());
  assert.equal(wave.type, 'audio/wav');
  assert.equal(wave.size, 44 + 32769 * 4);
  assert.equal(bytes.getUint32(4, true), wave.size - 8);
  assert.equal(bytes.getUint16(22, true), 2);
  assert.equal(bytes.getUint32(24, true), 22050);
  assert.equal(bytes.getUint32(40, true), 32769 * 4);
  assert.deepEqual(
    [44, 46, 48, 50, wave.size - 4, wave.size - 2].map((i) => bytes.getInt16(i, true)),
    [32767, -32768, -24576, 16384, 8192, 0]
  );
});

test('an ordinary MP3 delay leaves the original media alone, even across a source switch', async () => {
  const element = metadata(400);
  element.currentSrc = 'blob:old';
  const pending = prepareV3Playback(element, new Blob(), 5000, new AbortController().signal);
  await Promise.resolve();
  element.currentSrc = element.src;
  element.duration = 5.025;
  element.dispatchEvent(new Event('durationchange'));
  assert.equal(await pending, null);
});

test('a stale loader cannot decode a song or attach the wrong one', async () => {
  const controller = new AbortController();
  let decoded = false;
  const job = playbackCorrection(metadata(50), new Blob(), 41000, controller.signal, () => {
    decoded = true;
  });
  controller.abort();
  await assert.rejects(job, { name: 'AbortError' });
  assert.equal(decoded, false);
  const next = new AbortController();
  const slow = prepareV3Playback(metadata(NaN), new Blob(), 10000, next.signal);
  next.abort();
  await assert.rejects(slow, { name: 'AbortError' });
});

test('late duration, failed media and a mismatched file stay bounded by the Web Audio recording', async (t) => {
  const old = globalThis.OfflineAudioContext;
  t.after(() => {
    if (old) globalThis.OfflineAudioContext = old;
    else delete globalThis.OfflineAudioContext;
  });
  let decodes = 0;
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() {
      decodes++;
      return buffer(44100, new Float32Array(44100));
    }
  };
  const signal = new AbortController().signal;
  const original = new Blob(['untouched']);
  const delayed = metadata(0);
  const corrected = prepareV3Playback(delayed, original, 1000, signal);
  await Promise.resolve();
  delayed.duration = 3;
  assert.equal((await corrected).size, 88244);
  const unreadable = metadata(NaN);
  unreadable.error = { code: 4 };
  assert.equal((await prepareV3Playback(unreadable, original, 1000, signal)).type, 'audio/wav');
  await assert.rejects(prepareV3Playback(metadata(45), original, 4000, signal), /duration differs/);
  await assert.rejects(prepareV3Playback(metadata(45), original, 6000000, signal), /budget/);
  await assert.rejects(prepareV3Playback(metadata(45), { size: 33554433 }, 1000, signal), /budget/);
  assert.equal(decodes, 3);
  assert.equal(await original.text(), 'untouched');
});

test('only Linux WebKit takes the MP3 seek fallback even with accurate metadata', async (t) => {
  const vendor = 'Apple Computer, Inc.';
  const linux = { vendor, platform: 'Linux x86_64' };
  assert.equal(unreliableMp3Seeks(linux), true);
  assert.equal(unreliableMp3Seeks({ vendor, platform: 'MacIntel' }), false);
  assert.equal(unreliableMp3Seeks({ ...linux, vendor: 'Google Inc.' }), false);
  assert.equal(unreliableMp3Seeks({ ...linux, vendor: '' }), false);
  assert.equal(unreliableMp3Seeks(null), false);
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'navigator', saved);
    else delete globalThis.navigator;
  });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: linux });
  const signal = new AbortController().signal;
  let queued = false;
  await playbackCorrection(metadata(165), new Blob(), 165000, signal, () => { queued = true; });
  assert.equal(queued, true);
  await assert.rejects(prepareV3Playback(metadata(165), { size: 33554433 }, 165000, signal), /budget/);
});

test('recover an explicit WebKit WAV error with the same bytes, bounded by loader ownership', async () => {
  const platform = { vendor: 'Apple Computer, Inc.', platform: 'Linux x86_64' };
  const wave = new Blob(['unchanged']);
  async function trial(action, expected) {
    const media = metadata(0);
    const controller = new AbortController();
    let tries = 0;
    const result = installPlaybackWave(media, wave, controller.signal, blob => {
      assert.equal(blob, wave);
      const url = media.currentSrc = media.src = 'blob:take-' + ++tries;
      media.error = { code: 4 };
      if (action === 'success' && tries === 2) {
        media.error = null;
        media.duration = 1;
      } else if (action === 'switch') {
        queueMicrotask(() => { media.src = 'blob:new-song'; });
      } else if (action === 'abort') {
        queueMicrotask(() => controller.abort());
      } else if (action === 'network') media.error.code = 2;
      return url;
    }, platform);
    if (action === 'abort') await assert.rejects(result, { name: 'AbortError' });
    else if (action === 'persistent') await assert.rejects(result, /temporary playback/);
    else await result;
    assert.equal(tries, expected);
  }
  await trial('success', 2);
  await trial('abort', 1);
  await trial('switch', 1);
  await trial('network', 1);
  await trial('persistent', 4);
});
