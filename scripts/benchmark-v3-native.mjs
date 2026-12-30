// Read the private PCM capture and independently measured offsets made by
// capture-v3-decoders.cjs and measure-v3-decoders.py. Write only numeric
// chart evidence. No reference alignment is fed back into generation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { inspectV3Mp3, mp3Window, nativeDecodeMode } from '../src/v3/mp3.js';
import { analyzeMp3Signal } from '../src/v3/resample.js';
import {
  engines,
  hash,
  read,
  recordings,
  references,
  saveNumeric,
  settings,
  snapshot,
  study,
  transfer,
} from './v3-audio-set.mjs';

const [folder, directory, out, ...songs] = process.argv.slice(2);
assert(out && songs.length, 'Supply the MP3 folder (or -), private capture, output and explicit song names');
const getPath = recordings(folder === '-' ? undefined : folder);
const offsets = read(join(directory, 'offsets.json'));

function load(song, engine, rate) {
  const file = join(directory, [song, engine, rate].join('-') + '.f32');
  const bytes = readFileSync(file);
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}

for (const song of songs) {
  assert([...study, ...transfer].includes(song));
  const { source, pcm } = references(song);
  const file = readFileSync(getPath(song));
  assert.equal(hash(file), source);
  const ref = load(song, 'ff', 22050);
  assert.equal(hash(ref), pcm);
  const meta = inspectV3Mp3(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), true);
  const predicted = nativeDecodeMode(meta, false);
  assert.notEqual(predicted, 'blocks', 'Capture a separate block-mode arm for this long track');
  const cache = new Map();
  function run(input, revisions) {
    const digest = hash(input);
    const cached = cache.get(digest);
    if (cached && revisions.every((rev) => cached[rev])) return { digest, reused: true, charts: cached };
    const t = performance.now();
    const analysis = analyzeV3(input, 22050);
    const analysisMs = Math.round(performance.now() - t);
    const charts = {},
      layoutMs = {};
    for (const compositionRevision of revisions) {
      const start = performance.now();
      const set = generateV3Set(analysis, song, { ...settings, compositionRevision });
      layoutMs[compositionRevision] = Math.round(performance.now() - start);
      charts[compositionRevision] = snapshot(set, compositionRevision, song);
    }
    assert.equal(hash(input), digest);
    cache.set(digest, charts);
    return { digest, reused: false, charts, analysisMs, layoutMs };
  }
  for (const engine of engines) {
    const legacy = load(song, engine, 22050);
    const base = offsets[[song, engine, 22050].join('-')];
    assert.equal(legacy.length, base.frames);
    let input = legacy,
      shift = base.shift,
      region,
      rawLag,
      nativeDigest;
    if (predicted) {
      const native = load(song, engine, meta.rate);
      rawLag = offsets[[song, engine, meta.rate].join('-')];
      assert.equal(native.length, rawLag.frames);
      nativeDigest = hash(native);
      const capture = read(join(directory, [song, engine, meta.rate].join('-') + '.json'));
      assert.equal(capture.digest, nativeDigest);
      assert.equal(capture.sr, meta.rate);
      assert.equal(capture.length, native.length);
      assert([1, 2].includes(capture.channels));
      region = mp3Window(meta, {
        length: native.length,
        sampleRate: capture.sr,
        numberOfChannels: capture.channels,
      });
      if (region) {
        input = analyzeMp3Signal(native.subarray(region.start, region.start + region.length), meta.rate);
        shift = ((rawLag.shift - region.start) * 22050) / meta.rate;
      }
    }
    const old = run(legacy, ['reprise-1', 'focus-1']);
    const next = run(input, ['focus-1', 'clarity-1']);
    const sets = {
      legacy: old.charts['reprise-1'],
      oldFocus: old.charts['focus-1'],
      nativeFocus: next.charts['focus-1'],
      clarity: next.charts['clarity-1'],
    };
    const summary = ({ charts, ...stats }) => stats;
    const record = {
      song,
      source,
      pcm,
      engine,
      settings,
      base,
      rawLag,
      region,
      nativeDigest,
      shift,
      frames: input.length,
      old: summary(old),
      next: summary(next),
      sets,
    };
    saveNumeric(join(out, engine), record);
    console.log(
      JSON.stringify({
        song,
        engine,
        raw: rawLag?.shift,
        shift,
        trim: region?.start,
        layoutMs: next.layoutMs,
        reused: next.reused,
        highWaterKiB: process.resourceUsage().maxRSS,
      }),
    );
  }
}
