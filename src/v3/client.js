import { inspectV3Mp3, mp3Window, nativeDecodeMode, decodeMp3Blocks, V3_MP3_CLOCK } from './mp3.js';
import { playbackCorrection, installPlaybackWave } from './playback.js';

// Keep just the most recent analysis. A discarded File must not keep the
// recording or its features alive. The built-in demo uses a stable string.
let analysisCache = new WeakMap();
let decodeQueue = Promise.resolve();

// Both generation and the exceptional playback repair can require a full
// native decode. Keep at most one of those operations live at a time.
function enqueueDecode(decode) {
  const task = decodeQueue.then(decode);
  decodeQueue = task.then(() => {}, () => {});
  return task;
}

export async function prepareV3Playback(media, file, durationMs, signal, install, clock, willSeek = false) {
  const wave = await playbackCorrection(media, file, durationMs, signal, enqueueDecode, clock, willSeek);
  if (wave && install) await installPlaybackWave(media, wave, signal, install);
  return wave;
}

function makeV3Worker() {
  return new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
}

function checkV3Abort(signal) {
  if (signal.aborted) throw signal.reason || Error('V3 generation cancelled.');
}

async function decodeV3(file, signal, compact, native, progress) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) throw Error('V3 requires a browser with offline Web Audio decoding.');
  if (!file?.size || file.size > (compact ? 64 : 192) * 1024 * 1024)
    throw Error('This audio file exceeds the V3 decode budget or is empty.');
  const bytes = await file.arrayBuffer();
  checkV3Abort(signal);
  const budget = (compact ? 128 : 384) * 1024 * 1024;
  const meta = native && file.size <= 32 * 1024 * 1024 ? inspectV3Mp3(bytes, true) : undefined;
  const mode = nativeDecodeMode(meta, compact);
  const rate = mode ? meta.rate : 22050;
  let audio;
  try {
    const decoder = new Offline(1, 1, rate);
    if (mode === 'blocks') {
      const mono = await decodeMp3Blocks(bytes, meta, decoder, signal, progress);
      if (!mono) return null;
      return {
        samples: mono.buffer, sampleRate: rate, audioClock: V3_MP3_CLOCK,
        region: { start: meta.lead, length: meta.length }
      };
    }
    audio = await decoder.decodeAudioData(bytes);
  } catch (cause) {
    checkV3Abort(signal);
    if (mode) return null;
    throw Error('V3 could not decode this audio. Check the file or re-export it as WAV.', { cause });
  }
  checkV3Abort(signal);
  if (
    audio.duration > (compact ? 900 : 1800) ||
    audio.length * audio.numberOfChannels * 4 > budget
  )
    throw Error('The decoded song exceeds the V3 memory budget on this device.');
  const region = mode && audio.sampleRate === rate && mp3Window(meta, audio);
  // A platform may use a different MP3 priming policy. Do not guess.
  if (mode && !region) return null;
  const result = samples => ({
    samples: samples.buffer,
    sampleRate: rate,
    ...(region ? { region, audioClock: V3_MP3_CLOCK } : {}),
  });
  if (audio.numberOfChannels === 1) return result(audio.getChannelData(0));
  const mixer = new Offline(1, audio.length, audio.sampleRate);
  const source = mixer.createBufferSource();
  source.buffer = audio;
  source.connect(mixer.destination);
  source.start();
  const rendered = await mixer.startRendering();
  checkV3Abort(signal);
  const mono = rendered.getChannelData(0);
  if (audio.numberOfChannels === 2) {
    // An inverted stereo pair can disappear in a speaker downmix. Compare
    // bounded samples across the recording before transferring a channel.
    const left = audio.getChannelData(0), right = audio.getChannelData(1);
    let mixPower = 0, leftPower = 0, rightPower = 0;
    const stride = Math.max(1, Math.floor(mono.length / 8192));
    for (let i = 0; i < mono.length; i += stride) {
      mixPower += mono[i]*mono[i];
      leftPower += left[i]*left[i];
      rightPower += right[i]*right[i];
    }
    if (mixPower < .015*Math.max(leftPower,rightPower))
      return result(leftPower >= rightPower ? left : right);
  }
  return result(mono);
}

export const V3_NATIVE_DECODE_REVISIONS = ['focus-1', 'clarity-1', 'clarity-2', 'clarity-3', 'clarity-4'];

export async function runV3(file, title, opts, signal, onProgress = () => {}, sourceKey = file) {
  checkV3Abort(signal);
  if (typeof Worker === 'undefined') throw Error('V3 requires Web Workers. Choose V1 or V2 in this browser.');
  const compact =
    (globalThis.navigator?.deviceMemory ?? 8) <= 4 || (globalThis.navigator?.hardwareConcurrency ?? 8) <= 4;
  const native = !opts?.compositionRevision || V3_NATIVE_DECODE_REVISIONS.includes(opts.compositionRevision);
  const policy = (native ? V3_MP3_CLOCK : 'legacy') + (compact ? '.compact' : '.standard');
  const key = sourceKey ?? file;
  const worker = makeV3Worker();
  return new Promise((resolve, reject) => {
    let finished = false;
    function finish(value, failed = false) {
      if (finished) return;
      finished = true;
      worker.terminate();
      signal.removeEventListener('abort', abort);
      if (failed) reject(value);
      else resolve(value);
    }
    const abort = () => finish(signal.reason || Error('V3 generation cancelled.'), true);
    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = (event) => finish(Error(event.message || 'The V3 worker could not start.'), true);
    worker.onmessageerror = () => finish(Error('The V3 worker returned unreadable data.'), true);
    worker.onmessage = ({ data }) => {
      if (finished) return;
      if (Number.isFinite(data.progress)) {
        onProgress(data.progress);
        return;
      }
      if (data.error) {
        finish(Error(data.error), true);
        return;
      }
      if (data.analysis) {
        const store = key && typeof key === 'object' ? new WeakMap() : new Map();
        store.set(key, { policy, analysis: data.analysis });
        analysisCache = store;
      }
      finish(data.results);
    };
    (async () => {
      const job = { title, opts: { ...opts, resourceClass: compact ? 'compact' : 'standard' } };
      const cached = analysisCache.get(key);
      if (cached?.policy === policy) job.analysis = cached.analysis;
      else {
        // Native decode cannot be interrupted. Serialize retries and discard a
        // cancelled decode before any features are extracted or results applied.
        const decoded = enqueueDecode(async () => {
          checkV3Abort(signal);
          if (finished) throw Error('V3 worker closed before audio decode.');
          const result = await decodeV3(file, signal, compact, native, onProgress);
          if (result) return result;
          checkV3Abort(signal);
          return decodeV3(file, signal, compact, false, onProgress);
        });
        Object.assign(job, await decoded);
      }
      checkV3Abort(signal);
      if (!finished) worker.postMessage(job, job.samples ? [job.samples] : []);
    })().catch((error) => finish(error, true));
  });
}
