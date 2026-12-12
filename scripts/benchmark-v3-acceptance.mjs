// Frozen v0.6 comparison. Run from the repo root with an output directory.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { V3_PROFILES } from '../src/v3/composer.js';

const output = process.argv[2];
assert.ok(output, 'Supply an output directory');
mkdirSync(output, { recursive: true });
const sr = 22050;
const settings = { seed: 1337, mode: 'balanced', densityScale: 1, minConfidence: 0.1 };
const samples = new Float32Array(24 * sr);
const sections = ['pulse', 'rush', 'quiet'].map((name, index) => ({
  name, start: index * 8000, end: (index + 1) * 8000, accents: [], detail: []
}));

function tone(start, frequency, amplitude, duration, decay) {
  const first = Math.round(start * sr / 1000);
  for (let i = 0; i < duration * sr / 1000 && first + i < samples.length; i++) {
    const time = i / sr;
    const fade = Math.min(1, (duration / 1000 - time) * 100);
    samples[first + i] += amplitude * Math.sin(2 * Math.PI * frequency * time) * Math.exp(-decay * time) * fade;
  }
}

function hit(section, time, accent, index, gain = 1) {
  section[accent ? 'accents' : 'detail'].push(time);
  if (accent) {
    tone(time, 81, 0.42 * gain, 160, 18);
    tone(time, 880, 0.25 * gain, 90, 33);
  } else tone(time, index % 2 ? 2400 : 540, 0.16 * gain, 64, 45);
}

// 637 ms pickup, alternating sustained bass voices and a full break.
for (let i = 0; i < 28; i++) {
  if (i >= 12 && i < 18) continue;
  const time = 637 + 250 * i;
  hit(sections[0], time, i % 2 === 0, i);
  if ([0, 8, 18, 24].includes(i)) tone(time, i % 8 ? 329 : 220, 0.25, 820, 0.55);
}
// Percussive sixteenths, tempo change from 150 to 187.5 BPM.
for (let i = 0; i < 88; i++) {
  const time = i < 40 ? 8040 + 100 * i : 12040 + 80 * (i - 40);
  hit(sections[1], time, i % 4 === 0, i);
}
// Weak asymmetric 3+2+2 figure, final accent 100 ms before EOF.
for (let bar = 0; bar < 5; bar++) {
  for (let i = 0; i < 7; i++) hit(sections[2], 16200 + bar * 1500 + i * 210, [0, 3, 5].includes(i), i, 0.035);
}
hit(sections[2], 23900, true, 0, 0.035);

const wav = join(output, 'Signal-Shift.wav');
execFileSync('ffmpeg', ['-v','error','-y','-f','f32le','-ar',String(sr),'-ac','1','-i','pipe:0',wav],
  { input: Buffer.from(samples.buffer) });
// Held out. Mappings come from scripts/generate_demo.py, including the delayed stabs.
const demo = { name: 'neon', start: 0, end: 24000, accents: [], detail: [] };
for (let beat = 0; beat < 48; beat++) {
  demo.accents.push(beat * 500);
  demo.detail.push(beat * 500 + 250);
  if (beat % 4 === 0) demo.detail.push(beat * 500 + 30);
}

function measure(chart, section) {
  const notes = chart.notes.filter(n => n.timeMs >= section.start && n.timeMs < section.end);
  const groups = Map.groupBy(notes, n => n.timeMs);
  const heads = [...groups.keys()];
  const remaining = new Set(heads);
  const errors = [], missed = [];
  // Mandatory first. Within each tier the windows are disjoint.
  for (const marks of [section.accents, section.detail]) {
    for (const mark of marks) {
      const closest = [...remaining].sort((a, b) => Math.abs(a - mark) - Math.abs(b - mark))[0];
      if (Math.abs(closest - mark) <= 25) {
        remaining.delete(closest);
        if (marks === section.accents) errors.push(Math.abs(closest - mark));
      } else if (marks === section.accents) missed.push(mark);
    }
  }
  errors.sort((a, b) => a - b);
  const median = errors.length ? (errors[Math.floor((errors.length - 1) / 2)] + errors[Math.floor(errors.length / 2)]) / 2 : null;
  const p95 = errors[Math.ceil(errors.length * 0.95) - 1] ?? null;
  let jacks = 0, switches = 0, streams = 0, handstreams = 0, rests = 0;
  for (let i = 1; i < heads.length; i++) {
    const previous = groups.get(heads[i - 1]), current = groups.get(heads[i]);
    const gap = heads[i] - heads[i - 1];
    if (gap >= 600) rests++;
    if (gap <= 200 && current.some(n => previous.some(p => p.lane === n.lane))) jacks++;
    if (previous.length === 1 && current.length === 1 && (previous[0].lane < 2) !== (current[0].lane < 2)) switches++;
    const run = heads.slice(i - 3, i + 1);
    if (i < 3 || run.some((time, j) => j && time - run[j - 1] > 180)) continue;
    if (run.every(time => groups.get(time).length === 1)) streams++;
    if (run.some(time => groups.get(time).length >= 3)) handstreams++;
  }
  return { section: section.name, difficulty: chart.metadata.difficulty, median, p95,
    missed, outside: [...remaining], heads: heads.length, keys: notes.length,
    chords: heads.filter(t => groups.get(t).length > 1).length,
    holds: notes.filter(n => n.type === 'hold').length, jacks, streams, handstreams, switches, rests };
}

function checkLayout(chart) {
  const profile = V3_PROFILES[chart.metadata.difficulty];
  const free = [0, 0, 0, 0], releases = [0, 0, 0, 0];
  assert.ok(chart.notes.length && validateChart(chart).valid);
  for (const note of chart.notes) {
    assert.ok(note.timeMs >= free[note.lane], JSON.stringify(note));
    free[note.lane] = note.timeMs + profile.laneGap;
    if (note.type === 'hold') {
      releases[note.lane] = note.endTimeMs;
      free[note.lane] = Math.max(free[note.lane], note.endTimeMs + 45);
    }
    assert.ok(releases.filter(t => t > note.timeMs).length <= profile.holds);
    assert.ok((note.endTimeMs ?? note.timeMs) <= chart.metadata.audioDurationMs);
  }
}

const rows = [];
for (const [title, path, cuts] of [['Signal Shift', wav, sections], ['Neon Circuit', 'public/audio/forge-demo.wav', [demo]]]) {
  const bytes = execFileSync('ffmpeg', ['-v','error','-i',path,'-ar',String(sr),'-ac','1','-f','f32le','-'], {maxBuffer: 4000000});
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const hash = createHash('sha256').update(bytes).digest('hex');
  for (const engine of ['V2','V3']) {
    const generate = () => (engine === 'V3' ? generateV3Set(analyzeV3(pcm, sr), title, settings)
      : generateAllRfV2(analyzeSamples(pcm, sr), title, settings.seed, settings)).map(r => r.chart);
    const charts = generate();
    assert.deepEqual(generate().map(c => c.notes), charts.map(c => c.notes));
    for (const chart of charts) {
      if (engine === 'V3') checkLayout(chart);
      writeFileSync(join(output, title + '-' + engine + '-' + chart.metadata.difficulty + '.json'), JSON.stringify(chart));
      for (const section of cuts) rows.push({ engine, hash, ...measure(chart, section) });
    }
  }
}
writeFileSync(join(output, 'scores.json'), JSON.stringify({ settings, sections: [...sections,demo], rows }, null, 2));
console.table(rows.map(({hash, missed, outside, ...row}) => ({ ...row, missed: missed.length, outside: outside.length })));
