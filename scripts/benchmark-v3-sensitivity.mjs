// New renderings of known audio, defined after freezing recovery-1.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { compareAttacks } from './onset-matching.mjs';

const dir = join(process.argv[2], 'onset-leveau');
const settings = { seed: 1337, mode: 'balanced', densityScale: 1, minConfidence: 0.1 };
const hash = (b) => createHash('sha256').update(b).digest('hex');
const [prior, candidate] = process.argv.includes('--strike') ? ['accent-1','strike-2'] : process.argv.includes('--accent') ? ['groove-1', 'accent-1'] : process.argv.includes('--groove')
  ? ['intonation-1', 'groove-1'] : process.argv.includes('--intonation')
  ? ['pulse-1', 'intonation-1'] : process.argv.includes('--pulse')
  ? ['recovery-1', 'pulse-1'] : ['contour-1', 'recovery-1'];
const sr = 22050;
function decode(path) {
  const bytes = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', path, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'],
    { maxBuffer: 16 * 1024 * 1024 }
  );
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
}
function transcode(pcm) {
  const temp = mkdtempSync(join(tmpdir(), 'rf-transcode-'));
  try {
    // Write a seekable file so the encoder can record the gapless trim.
    const path = join(temp, 'control.mp3');
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-f',
        'f32le',
        '-ar',
        String(sr),
        '-ac',
        '1',
        '-i',
        '-',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '96k',
        path,
      ],
      { input: pcm }
    );
    const decoded = decode(path);
    assert.equal(decoded.length, pcm.length);
    return decoded;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
const rows = [];
for (const split of ['development', 'holdout']) {
  const { report } = JSON.parse(readFileSync('benchmarks/v3-event-validation/annotated-' + split + '.json'));
  for (const { track, audioSha256, consensusSha256 } of report) {
    const wav = join(dir, track + '.wav'),
      labels = readFileSync(join(dir, track + '.goodlabels.json'));
    assert.equal(hash(readFileSync(wav)), audioSha256);
    assert.equal(hash(labels), consensusSha256);
    const targets = JSON.parse(labels)
      .labels_time.map((t) => t * 1000)
      .sort((a, b) => a - b);
    const pcm = decode(wav);
    const echo = (i, ms) => pcm[i - Math.round((sr * ms) / 1000)] ?? 0;
    const variants = {
      quiet: pcm.map((x) => 0.05 * x),
      room: pcm.map((x, i) => (x + 0.26 * echo(i, 31) + 0.13 * echo(i, 67)) / 1.39),
      mp3: transcode(pcm),
    };
    for (const [variant, signal] of Object.entries(variants)) {
      const pcmHash = hash(signal);
      const analysis = analyzeV3(signal, sr);
      for (const revision of ['v2', prior, candidate]) {
        const charts =
          revision === 'v2'
            ? generateAllRfV2(analyzeSamples(signal, sr), track, settings.seed, settings)
            : generateV3Set(analysis, track, { ...settings, compositionRevision: revision });
        for (const { chart } of charts) {
          if (chart.notes.length) assert(validateChart(chart).valid);
          const times = [...new Set(chart.notes.map((n) => n.timeMs))].sort((a, b) => a - b);
          rows.push({
            track,
            split,
            variant,
            pcmHash,
            revision,
            difficulty: chart.metadata.difficulty,
            ...compareAttacks(times, targets, 25),
          });
        }
      }
    }
  }
}
const groups = Map.groupBy(
  rows.filter((r) => r.revision === candidate),
  (r) => [r.variant, r.split, r.difficulty].join('/')
);
const flags = [];
for (const [key, items] of groups) {
  const deltas = items.map((r) => {
    const old = rows.find(
      (x) =>
        x.track === r.track &&
        x.variant === r.variant &&
        x.difficulty === r.difficulty &&
        x.revision === prior
    );
    if (!r.detected) flags.push({ key, track: r.track, empty: true });
    const delta = r.f1 - old.f1;
    if (delta < -0.050001) flags.push({ key, track: r.track, delta });
    return delta;
  });
  const mean = deltas.reduce((a, b) => a + b) / items.length;
  if (mean < -0.020001) flags.push({ key, mean });
}
console.log(JSON.stringify({ settings, rows, flags }, null, 2));
console.error(rows.length, 'charts', flags);
if (flags.length) process.exitCode = 1;
