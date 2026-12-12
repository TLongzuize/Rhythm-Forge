// Verify the frozen comparison, with or without the private audio library.
// Local replay is checked independently against the original note hashes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { validateChart } from '../src/core.js';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';

const [matrix, audio, replay] = process.argv.slice(2);
assert(
  matrix && !!audio === !!replay,
  'Supply matrix directory and optionally audio_file_to_test + replay directory.'
);
const baseline = 'benchmarks/v3-contour',
  reference = 'benchmarks/v3-recovery';
const json = (...parts) => JSON.parse(readFileSync(join(...parts)));
// Only the unquoted numeric/id fields from score-v3-audio and digests.csv.
function table(dir, name) {
  const [header, ...rows] = readFileSync(join(dir, name), 'utf8').trim().split(/\r?\n/);
  const fields = header.split(',');
  return rows.map((line) => {
    const values = line.split(',');
    assert.equal(values.length, fields.length);
    return Object.fromEntries(fields.map((field, i) => [field, values[i]]));
  });
}
const changes = new Map();
function check(id, label, delta) {
  assert(delta >= -0.050001, label + ' ' + id + ' ' + delta);
  if (!changes.has(id)) changes.set(id, []);
  changes.get(id).push(delta);
}
const before = table(baseline, 'recording-scores.csv');
const after = replay ? table(replay, 'scores.csv') : table(reference, 'recording-scores.csv');
assert.equal(before.length, 184);
assert.equal(after.length, before.length);
for (const [i, row] of after.entries()) {
  const old = before[i];
  for (const key of ['id', 'kind', 'start', 'end', 'engine', 'difficulty', 'annotated'])
    assert.equal(row[key], old[key]);
  if (row.engine === 'v2') assert.deepEqual(row, old);
  else check(row.kind + ' ' + row.difficulty, row.id, Number(row.f1) - Number(old.f1));
}
for (const split of ['development', 'holdout']) {
  const prior = json(baseline, split + '.json').tracks;
  const current = json(matrix, split + '.json').tracks;
  assert.equal(current.length, prior.length);
  for (const [index, track] of current.entries()) {
    assert.equal(track.pcm, prior[index].pcm);
    for (const [j, row] of track.scores.candidate.entries()) {
      const old = prior[index].scores.candidate[j];
      assert.equal(old.difficulty, row.difficulty);
      for (const key of ['attacks', 'polyphony']) {
        if (!old[key]?.annotated) continue;
        assert.equal(row[key].annotated, old[key].annotated);
        check([split, key, row.difficulty].join(' '), track.name, row[key].f1 - old[key].f1);
      }
    }
  }
  const { rows } = json(matrix, 'synth-' + split + '.json');
  assert.equal(rows.length, 48);
  for (const row of rows.filter((r) => r.compositionRevision === 'recovery-1')) {
    const old = rows.find(
      (r) => r.kind === row.kind && r.difficulty === row.difficulty && r.compositionRevision === 'contour-1'
    );
    assert.equal(row.annotated, old.annotated);
    if (!old.annotated) assert(row.detected <= old.detected, row.kind);
    else check('synthetic ' + split + ' ' + row.difficulty, row.kind, row.f1 - old.f1);
    if (row.kind === 'legato' && row.difficulty === 'expert') assert(row.matched > old.matched);
  }
}
for (const [id, deltas] of changes) {
  const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
  assert(mean >= -0.020001, id + ' mean F1 change ' + mean);
}
console.log('PASS recording, synthetic and contour regression limits. This does not check the 90% gate.');
if (!audio) {
  console.log('NOT RUN private replay');
} else {
  const hash = (data) => createHash('sha256').update(data).digest('hex');
  const expected = table(reference, 'digests.csv');
  assert.equal(new Set(expected.map((r) => r.hash)).size, 29);
  const files = new Map();
  for (const folder of ['', 'onset-leveau', 'maestro-v3']) {
    for (const name of readdirSync(join(audio, folder))) {
      if (name.startsWith('.') || !name.endsWith(folder ? '.wav' : '.mp3')) continue;
      const path = join(audio, folder, name);
      files.set(hash(readFileSync(path)), path);
    }
  }
  assert.equal(files.size, expected.length);
  for (const ref of expected) {
    const row = json(replay, ref.hash + '.json');
    assert.equal(row.id, ref.id);
    assert.equal(row.pcmHash, ref.pcm);
    assert.equal(row.engines.v2.digest, ref.v2);
    const bytes = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', files.get(ref.hash), '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
      { maxBuffer: 128 * 1024 * 1024 }
    );
    assert.equal(hash(bytes), ref.pcm);
    const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    const analysis = analyzeV3(pcm, 22050);
    for (const compositionRevision of ['contour-1', 'recovery-1']) {
      const results = generateV3Set(analysis, ref.id, {
        mode: 'balanced',
        densityScale: 1,
        seed: 1337,
        minConfidence: 0.1,
        compositionRevision,
        traceEvents: true,
      });
      assert.equal(results.length, 4);
      const digest = hash(JSON.stringify(results.map((r) => r.chart.notes)));
      if (compositionRevision === 'contour-1') assert.equal(digest, ref.contour, ref.id);
      else {
        assert.equal(digest, row.engines.v3.digest, ref.id);
        assert.equal(digest, ref.recovery, ref.id);
        for (const { chart, diagnostics } of results) {
          assert(chart.notes.length && validateChart(chart).valid, ref.id);
          assert(
            !diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts,
            ref.id
          );
        }
      }
    }
    console.log('PASS', ref.id);
  }
}
