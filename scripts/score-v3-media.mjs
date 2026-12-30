// Score the frozen two-song Linux loopback protocol, without music or browsers.
// Each pair of clock readings comes from the SAME HTMLAudioElement playback.
// The 45 ms count is a warning, not a count of misses or a release decision.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const prefix = process.argv[2];
assert(prefix && process.argv.length === 3, 'Pass the path prefix, e.g. benchmarks/v3-consistency/verification/sync/e450f4d');

function summary(samples, field) {
  const signed = samples.map(s => s[field]);
  const errors = signed.map(Math.abs).sort((a, b) => a - b);
  const n = errors.length;
  if (!n) return null;
  return {
    medianAbsoluteMs: +((errors[(n - 1) >> 1] + errors[n >> 1]) / 2).toFixed(3),
    p95AbsoluteMs: errors[Math.ceil(.95 * n) - 1],
    signedRangeMs: [Math.min(...signed), Math.max(...signed)],
    over45: errors.filter(v => v > 45).length,
  };
}

function score(source, samples) {
  const valid = samples.filter(s => Number.isFinite(s.correlation) && s.correlation >= .95 &&
    Number.isFinite(s.clockMinusSignalMs) && Number.isFinite(s.legacyMinusSignalMs) && Number.isFinite(s.v3MinusSignalMs));
  const legacy = summary(valid, 'legacyMinusSignalMs');
  const v3 = summary(valid, 'v3MinusSignalMs');
  const worse = valid.filter(s => Math.abs(s.v3MinusSignalMs) > Math.abs(s.legacyMinusSignalMs)).length;
  console.log(JSON.stringify({ source, windows: samples.length, matched: valid.length, legacy, v3, worse }));
  if (valid.length !== samples.length || valid.some(s =>
    Math.abs(s.clockMinusSignalMs) > 100 || Math.abs(s.v3MinusSignalMs) > 100)) process.exitCode = 1;
}

const all = [];
for (const engine of ['chromium', 'firefox', 'webkit']) {
  for (const [track, seeks] of [['galaxy', [200, 216, 330]], ['volatile', [20, 40, 80]]]) {
    const file = prefix + '-' + engine + '-' + track + '.jsonl';
    const rows = readFileSync(file, 'utf8').trim().split(/\r?\n/).map(line => JSON.parse(line));
    assert.deepEqual(rows.map(row => row.seek), seeks, file);
    const samples = rows.flatMap(row => {
      if (row.error) return [{}, {}, {}]; // Keep every missing window in the denominator.
      assert(row.enabled === true && row.gapless === true && row.samples?.length === 3, file);
      if (!(Math.abs(row.duration - row.expected) <= .003)) process.exitCode = 1;
      return row.samples;
    });
    score(basename(file), samples);
    all.push(...samples);
  }
}
score(basename(prefix), all);
