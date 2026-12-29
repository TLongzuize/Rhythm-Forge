// Never infer a start offset from leading silence, a file extension, a
// browser name or the media element's duration. A Xing frame count alone
// is not proof that the decoder returned the untrimmed stream.
export const V3_MP3_CLOCK = 'mpeg-gapless-1';

const bitRates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const synthesisDelay = 529;

export function inspectV3Mp3(buffer, indexFrames = false) {
  const data = new Uint8Array(buffer);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const tag = (i, str) => {
    for (let k = 0; k < str.length; k++) if (data[i + k] !== str.charCodeAt(k)) return false;
    return true;
  };
  let start = 0;
  if (tag(0, 'ID3')) {
    if (data.length < 10 || data[3] < 2 || data[3] > 4) return;
    for (let i = 6; i < 10; i++) {
      if (data[i] & 128) return;
      start = start * 128 + data[i];
    }
    start += data[3] === 4 && data[5] & 16 ? 20 : 10;
  }

  // Deliberately narrow support. Other codecs and MP3 variants keep the
  // original Web Audio path. Check every MPEG-1 Layer III frame boundary
  // before using the tag to request a larger native-rate decode.
  if (start + 4 > data.length) return;
  const rateCode = (data[start + 2] >> 2) & 3;
  if (rateCode > 1) return;
  const rate = rateCode ? 48000 : 44100;
  const mono = data[start + 3] >> 6 === 3;
  function frameSize(i) {
    if (i + 4 > data.length || data[i] !== 255 || data[i + 1] !== 251) return 0;
    const b = data[i + 2],
      kbps = bitRates[b >> 4];
    if (!kbps || ((b >> 2) & 3) !== rateCode || (data[i + 3] >> 6 === 3) !== mono) return 0;
    return Math.floor((144000 * kbps) / rate) + ((b >> 1) & 1);
  }
  const first = frameSize(start);
  const xing = start + (mono ? 21 : 36);
  if (!first || start + first > data.length || (!tag(xing, 'Xing') && !tag(xing, 'Info'))) return;
  const flags = view.getUint32(xing + 4);
  if ((flags & 3) !== 3 || flags > 15) return;
  const frames = view.getUint32(xing + 8);
  const end = start + view.getUint32(xing + 12);
  if (!frames || frames * 1152 > 1801 * rate) return;
  if (end !== data.length && !(end + 128 === data.length && tag(end, 'TAG'))) return;
  const encoder = xing + 16 + (flags & 4 ? 100 : 0) + (flags & 8 ? 4 : 0);
  if (encoder + 24 > start + first || !['LAME', 'Lavc', 'Lavf'].some((s) => tag(encoder, s))) return;
  const delay = data[encoder + 21] * 16 + (data[encoder + 22] >> 4);
  const padding = (data[encoder + 22] & 15) * 256 + data[encoder + 23];
  if (!delay || delay === 4095 || padding === 4095) return;
  const offsets = indexFrames && new Uint32Array(frames + 1);
  let at = start + first;
  if (offsets) offsets[0] = at;
  for (let n = 0; n < frames; n++) {
    const size = frameSize(at);
    if (!size || at + size > end) return;
    at += size;
    if (offsets) offsets[n + 1] = at;
  }
  if (at !== end) return;
  const raw = frames * 1152;
  const lead = delay + synthesisDelay;
  const length = raw - lead - Math.max(0, padding - synthesisDelay);
  if (length < 1) return;
  return { rate, channels: mono ? 1 : 2, raw, lead, length, ...(offsets ? { offsets } : {}) };
}

export function mp3Window(info, audio) {
  if (
    !info ||
    info.channels !== audio.numberOfChannels ||
    !Number.isSafeInteger(audio.length) ||
    audio.length <= 0 ||
    ![22050, 44100, 48000].includes(audio.sampleRate)
  )
    return;
  const { rate, raw, lead, length } = info;
  const ratio = audio.sampleRate / rate;
  // At a different rate decoders can round a fractional sample up or down.
  const matches = (n) => Math.abs(audio.length - n * ratio) < (ratio === 1 ? 0.5 : 1.01);
  if (matches(length)) return { start: 0, length: audio.length };
  const skip = matches(raw) ? lead : matches(raw - synthesisDelay) ? lead - synthesisDelay : undefined;
  if (skip === undefined) return;
  const start = Math.round(skip * ratio);
  return { start, length: Math.min(audio.length - start, Math.ceil(length * ratio)) };
}

// Keep a long native stereo import inside the same PCM budget as a
// conventional decode. The worker still filters a single continuous mono
// signal. MP3 granules are never resampled independently at the joins.
const framesPerBlock = 1200,
  preRoll = 32,
  frameSamples = 1152;
export function nativeDecodeMode(meta, compact) {
  if (!meta) return;
  const { raw, rate, channels } = meta;
  const budget = (compact ? 128 : 384) * 1024 * 1024;
  const analysisFrames = Math.ceil((raw * 22050) / rate);
  // Allow for a seek-safe stereo decode at 22.05 kHz if the media
  // element uses the wrong origin. Never raise the playback budget.
  if (analysisFrames * 8 > (compact ? 80 : 160) * 1024 * 1024) return;
  const block = (framesPerBlock + preRoll) * frameSamples;
  if (4 * (raw + analysisFrames) > budget) return;
  if (4 * raw * (channels + 1) <= budget) return 'whole';
  if (4 * (raw + block * channels) <= budget) return 'blocks';
}

export async function decodeMp3Blocks(bytes, info, decoder, signal, progress) {
  const { raw, rate, channels, offsets } = info;
  const mono = new Float32Array(raw);
  let mixPower = 0,
    stereoPower = 0;
  const count = offsets.length - 1;
  for (let at = 0; at < count; at += framesPerBlock) {
    signal.throwIfAborted();
    // Omit the tag frame. Include the bit reservoir and synthesis
    // history, then compare a full frame against the preceding block.
    const first = Math.max(0, at - preRoll);
    const last = Math.min(count, at + framesPerBlock);
    const audio = await decoder.decodeAudioData(bytes.slice(offsets[first], offsets[last]));
    signal.throwIfAborted();
    if (
      audio.sampleRate !== rate ||
      audio.numberOfChannels !== channels ||
      audio.length !== (last - first) * frameSamples
    )
      return;
    const left = audio.getChannelData(0);
    const right = channels === 2 ? audio.getChannelData(1) : left;
    const begin = (at - first) * frameSamples;
    const base = first * frameSamples;
    for (let i = begin - (at ? frameSamples : 0); i < audio.length; i++) {
      const v = (left[i] + right[i]) / 2;
      if (i < begin) {
        // Allow for 16-bit decoder dither, never an inferred sample slip.
        if (Math.abs(mono[base + i] - v) > 2 / 32768) return;
      } else {
        mono[base + i] = v;
        if ((i & 255) === 0) {
          mixPower += v * v;
          stereoPower += left[i] * left[i] + right[i] * right[i];
        }
      }
    }
    progress(Math.floor((11 * last) / count));
  }
  // An inverted pair needs the original single-channel fallback.
  if (mixPower < 0.015 * stereoPower) return;
  return mono;
}
