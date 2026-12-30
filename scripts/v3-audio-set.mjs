// Research inputs and a numeric, audio-free interchange for the timing audits.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { validateChart } from '../src/core.js';

export const root = 'benchmarks/v3-consistency';
const baseline = 'benchmarks/v3-reprise';
export const settings = { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1 };
export const levels = ['easy', 'normal', 'hard', 'expert'];
export const engines = ['chromium', 'firefox', 'webkit'];
// The unflagged short benchmark is archival. Name later revisions explicitly.
export const clarityRuns = [
  { key: 'short', revision: 'clarity-2', prior: 'clarity-1', folder: 'reference' },
  { key: 'refine', revision: 'clarity-3', prior: 'clarity-2', folder: 'short' },
  { key: 'subdivide', revision: 'clarity-4', prior: 'clarity-3', folder: 'refine' },
];
export function clarityRun(args) {
  const explicit = args[0]?.startsWith('--');
  const run = explicit ? clarityRuns.find(r => '--' + r.key === args[0]) : clarityRuns[0];
  assert(run, 'Unknown V3 comparison ' + args[0]);
  const [directory, ...songs] = args.slice(explicit ? 1 : 0);
  return { ...run, directory, songs };
}
export const owners = ['volatile-reaction', 'galaxy'];
export const study = [...owners, 'deck-the-halls', 'the-machine-thinks', 'little-town', 'mutilator'];
export const transfer = ['the-ice-giants', 'unity', 'mirror-current', 'hollow-lan', 'we-wish-you'];
export const reserve = [
  'mega-hyper-ultrastorm',
  'reawakening',
  'sugar-plum',
  'eight-beats-to-midnight',
  'the-unstruck-bell',
  'river-of-lanterns',
];
export const controls = readdirSync(join(baseline, 'outputs'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5))
  .sort();
assert.equal(controls.length, 30);

export const read = (path) => JSON.parse(readFileSync(path));
export const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const historical = (song) =>
  controls.includes(song) ? read(join(baseline, 'outputs', song + '.json')) : null;

export function references(song) {
  assert(controls.includes(song) || reserve.includes(song));
  const dir = [root, baseline, 'benchmarks/v3-bound', 'benchmarks/v3-lock', 'benchmarks/v3-accents'].find(
    (path) => existsSync(join(path, 'references', song + '.flux.json')),
  );
  assert(dir, 'Prepare references for ' + song);
  const [a, b] = ['flux', 'network'].map((kind) =>
    read(join(dir, 'references', song + '.' + kind + '.json')),
  );
  assert.equal(a.source, b.source);
  assert.equal(a.cuts.length, b.cuts.length);
  const windows = a.cuts.map((flux, i) => ({
    start: i * 24000,
    end: (i + 1) * 24000,
    flux,
    network: b.cuts[i],
  }));
  let excerpt;
  if (owners.includes(song)) {
    const galaxy = song === 'galaxy',
      start = galaxy ? 200000 : 20000;
    const flux = read('benchmarks/v3-pulse/targets.json')[galaxy ? 'galaxy' : 'volatile'];
    const row = read(
      'benchmarks/' + (galaxy ? 'v3-event-validation' : 'v3-groove') + '/networks.json',
    ).rows.find((r) => r.track === song && r.start * 1000 === start);
    excerpt = { start, end: galaxy ? 220000 : 44000, flux, network: row.agreement.map((t) => t - start) };
  }
  return { source: a.source, pcm: a.pcm, windows, excerpt };
}

export function recordings(folder) {
  const paths = new Map();
  for (const dir of ['public/winter', 'content/lunar-forge-2027/audio', ...(folder ? [folder] : [])]) {
    for (const file of readdirSync(dir).filter((f) => /\.mp3$/i.test(f))) {
      const path = join(dir, file);
      paths.set(hash(readFileSync(path)), path);
    }
  }
  return (song) => {
    const source = historical(song)?.source ?? references(song).source;
    const path = paths.get(source);
    assert(path, 'Missing authorized local MP3 with recorded digest for ' + song);
    return path;
  };
}

export function snapshot(set, revision, song) {
  assert.equal(set.length, 4);
  return set.map(({ chart, diagnostics }, i) => {
    const label = [song, revision, levels[i]].join(' ');
    assert.equal(chart.metadata.difficulty, levels[i], label);
    assert(chart.notes.length && validateChart(chart).valid, label);
    if (chart.generator?.engine === 'rf-v3') {
      assert.equal(chart.generator.compositionRevision, revision, label);
      const counts = diagnostics.report.counts;
      assert(!counts.collisions && !counts.releaseConflicts, label);
    }
    return {
      notesHash: hash(JSON.stringify(chart.notes)),
      keys: chart.notes.map((n) => [n.timeMs, n.lane, n.endTimeMs ?? 0]),
    };
  });
}

export function saveNumeric(directory, record) {
  mkdirSync(directory, { recursive: true });
  const data = Buffer.from(JSON.stringify(record));
  writeFileSync(join(directory, record.song + '.json.gz'), gzipSync(data, { level: 9 }));
}

export function numeric(directory, song) {
  const record = JSON.parse(gunzipSync(readFileSync(join(directory, song + '.json.gz'))));
  const refs = references(song);
  assert.equal(record.song, song);
  assert.equal(record.source, refs.source);
  assert.equal(record.pcm, refs.pcm);
  assert.deepEqual(record.settings, settings);
  return record;
}
