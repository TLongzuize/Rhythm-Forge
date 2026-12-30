import { inspectV3Mp3, mp3Window, V3_MP3_CLOCK } from './mp3.js';

// A media demuxer can include a large ID3 picture in its duration estimate
// or seek into unrelated MP3 frames. Chart times use the Web Audio decoder.
// Keep the original bytes for persistence, hashing and future analysis.
const MiB = 1024 * 1024;

function mediaDuration(media, signal, expectedSrc = media.src) {
  return new Promise((resolve) => {
    const events = ['durationchange', 'loadedmetadata', 'canplay', 'error'];
    const finish = (value) => {
      clearTimeout(timer);
      clearInterval(check);
      for (const name of events) media.removeEventListener(name, inspect);
      signal.removeEventListener('abort', cancel);
      resolve(value);
    };
    const cancel = () => finish(null);
    const inspect = () => {
      if (media.src !== expectedSrc) return cancel();
      if (media.currentSrc !== expectedSrc) return;
      if (media.error) return cancel();
      if (media.readyState >= 1 && media.duration > 0 && Number.isFinite(media.duration))
        finish(media.duration * 1000);
    };
    // Some media backends publish duration=0 at loadedmetadata, then
    // expose a finite duration without another durationchange event.
    const check = setInterval(inspect, 80);
    const timer = setTimeout(cancel, 1800);
    signal.addEventListener('abort', cancel, { once: true });
    for (const name of events) media.addEventListener(name, inspect);
    // Let a newly assigned src invalidate the previous element's metadata.
    queueMicrotask(inspect);
  });
}

// Produce 16-bit PCM in short blocks so the loader remains cancellable.
// Never place a whole recording in an array of JS numbers.
export async function playbackWave(audio, signal, { start = 0, length = audio.length } = {}) {
  const channels = audio.numberOfChannels;
  if (channels !== 1 && channels !== 2) throw Error('Unsupported playback channel count');
  if (start < 0 || length <= 0 || start + length > audio.length) throw Error('Invalid playback region');
  const tracks = Array.from({ length: channels }, (_, i) => audio.getChannelData(i).subarray(start, start + length));
  const bytes = length * channels * 2;
  const header = new DataView(new ArrayBuffer(44));
  header.setUint32(0, 0x52494646); // RIFF
  header.setUint32(4, 36 + bytes, true);
  header.setUint32(8, 0x57415645); // WAVE
  header.setUint32(12, 0x666d7420); // fmt
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, channels, true);
  header.setUint32(24, audio.sampleRate, true);
  header.setUint32(28, audio.sampleRate * channels * 2, true);
  header.setUint16(32, channels * 2, true);
  header.setUint16(34, 16, true);
  header.setUint32(40, bytes, true);
  header.setUint32(36, 0x64617461); // data
  const parts = [header];
  let last = performance.now();
  for (let i = 0; i < length; i += 32768) {
    signal.throwIfAborted();
    const end = Math.min(i + 32768, length);
    const block = new DataView(new ArrayBuffer((end - i) * channels * 2));
    let cursor = 0;
    for (let j = i; j < end; j++) {
      for (let k = 0; k < channels; k++) {
        const sample = Math.round(tracks[k][j] * 32768);
        block.setInt16(cursor, Math.min(32767, Math.max(-32768, sample)), true);
        cursor += 2;
      }
    }
    parts.push(block);
    if (performance.now() - last > 8) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  signal.throwIfAborted();
  return new Blob(parts, { type: 'audio/wav' });
}

// Linux WebKit's media backend can report the exact decoded duration but
// resume MP3 playback several frames away after a seek. There is no media
// API for comparing a seek with the waveform. Limit this fallback to the
// affected backend. A Safari-looking UA alone also matches Blink and macOS.
export function unreliableMp3Seeks(platform = globalThis.navigator) {
  return /^Linux\b/.test(platform?.platform ?? '') && platform?.vendor === 'Apple Computer, Inc.';
}

// In desktop Firefox on Linux, currentTime can agree with the gapless
// duration but the audio runs ahead after seeking. Do not infer an offset.
// Avoid the extra decode for ordinary starts and untested platforms.
function firefoxSeekPlayback(platform = globalThis.navigator) {
  return platform?.platform === 'Linux x86_64' && platform.vendor === '' &&
    /\bFirefox\/\d+/.test(platform.userAgent || '') && !/Android/.test(platform.userAgent);
}

export async function playbackCorrection(media, file, durationMs, signal, enqueue, clock, willSeek = false) {
  signal.throwIfAborted();
  const observed = unreliableMp3Seeks() ? null : await mediaDuration(media, signal);
  signal.throwIfAborted();
  // Ordinary encoder padding is much smaller. Do not infer an offset from
  // the duration, and never rewrite a chart on the basis of a file header.
  // A valid V3 file which the media element cannot open also needs repair.
  const gapless = clock === V3_MP3_CLOCK;
  // For a normalized chart even a frame of priming matters. Duration
  // disagreement requests a checked re-decode, never a timing offset.
  const aligned = observed != null && Math.abs(observed - durationMs) <= (gapless ? 2 : 150);
  if (aligned && !(willSeek && gapless && firefoxSeekPlayback())) return null;
  return enqueue(async () => {
    signal.throwIfAborted();
    const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    const compact =
      (globalThis.navigator?.deviceMemory ?? 8) <= 4 || (globalThis.navigator?.hardwareConcurrency ?? 8) <= 4;
    const budget = (compact ? 80 : 160) * MiB;
    let rate = (durationMs / 1000) * 44100 * 8 <= budget ? 44100 : 22050;
    // An already playable MP3 is preferable to a downsampled repair.
    // Preflight before reading the file, then check the source frame count.
    if (aligned && (!Offline || rate !== 44100 || file.size > 32 * MiB)) return null;
    if (!Offline || !(durationMs > 0) || (durationMs / 1000) * rate * 8 > budget || file.size > 32 * MiB)
      throw Error('Playback conversion exceeds budget');
    const data = await file.arrayBuffer();
    signal.throwIfAborted();
    const meta = gapless ? inspectV3Mp3(data) : undefined;
    if (aligned) {
      if (!meta || meta.raw * meta.channels * 4 > budget) return null;
      rate = meta.rate;
    }
    if (gapless && !meta) throw Error('Original gapless recording required');
    const audio = await new Offline(1, 1, rate).decodeAudioData(data);
    signal.throwIfAborted();
    if (aligned && audio.sampleRate !== rate) throw Error('Unexpected seek repair sample rate');
    const region = mp3Window(meta, audio);
    if (gapless && !region) throw Error('Unrecognized MP3 playback clock');
    const ms = region ? region.length * 1000 / audio.sampleRate : audio.duration * 1000;
    if (audio.length * audio.numberOfChannels * 4 > budget || Math.abs(ms - durationMs) > (gapless ? 2 : 50))
      throw Error('Recording duration differs from chart');
    return playbackWave(audio, signal, region);
  });
}

// Linux WebKit sometimes rejects a valid local WAV during demuxing, even
// for a single contiguous Blob. Reopen the same bytes via a fresh URL on
// an explicit decode/source error only. The caller owns the URL lifetime.
export async function installPlaybackWave(media, wave, signal, install, platform = globalThis.navigator) {
  for (let attempt = 0; attempt < 4; attempt++) {
    signal.throwIfAborted();
    const url = install(wave);
    if (!url) return;
    if (firefoxSeekPlayback(platform)) {
      const opened = await mediaDuration(media, signal, url);
      signal.throwIfAborted();
      if (media.src === url && !opened) throw Error('Unable to open temporary playback WAV');
      return;
    }
    if (!unreliableMp3Seeks(platform)) return;
    const duration = await mediaDuration(media, signal);
    signal.throwIfAborted();
    if (media.src !== url || media.currentSrc !== url || duration || ![3, 4].includes(media.error?.code))
      return;
    if (attempt === 3) throw Error('Unable to open temporary playback WAV');
  }
}
