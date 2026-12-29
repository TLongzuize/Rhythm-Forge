// Use existing madmom and flux references or regenerate with reference-v3-accents.py.
// Only timings, geometry and hashes are written. V2 cache is optional.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeV3 } from '../src/v3/timeline.js';
import { generateV3Set } from '../src/v3/engine.js';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { measure } from './v3-geometry.mjs';

const lunarOnly = process.argv.includes('--lunar-only');
const reprise = lunarOnly || process.argv.includes('--reprise');
const strike = reprise || process.argv.includes('--strike');
const [old, current] = reprise
  ? ['strike-2', 'reprise-1']
  : strike
    ? ['accent-1', 'strike-2']
    : ['groove-1', 'accent-1'];
const [out, audio, cache] = process.argv
  .slice(2)
  .filter((s) => s !== '--lunar-only' && s !== '--strike' && s !== '--reprise');
assert(out, 'Supply output directory, optional private audio folder and optional V2 replay cache');
const read = (p) => JSON.parse(readFileSync(p));
const hash = (data) => createHash('sha256').update(data).digest('hex');
const src = 'benchmarks/v3-accents/references';
const settings = { seed: 1337, densityScale: 1, mode: 'balanced', minConfidence: 0.1 };
const pub = 'public/winter';
const files = [
  pub,
  ...(reprise ? ['content/lunar-forge-2027/audio'] : []),
  ...(audio ? [audio] : []),
].flatMap((root) =>
  readdirSync(root)
    .filter((f) => f.endsWith('.mp3'))
    .map((f) => join(root, f)),
);
const paths = new Map(files.map((f) => [hash(readFileSync(f)), f]));
const reserve = 'benchmarks/v3-lock/references';
const challenge = 'benchmarks/v3-bound/references';
const lunar = 'benchmarks/v3-reprise/references';
const songs = [
  ...readdirSync(src),
  ...(reprise && existsSync(lunar) ? readdirSync(lunar) : []),
  ...(strike ? [...readdirSync(reserve), ...readdirSync(challenge)] : []),
]
  .filter((s) => s.endsWith('.flux.json'))
  .map((s) => s.split('.')[0])
  .sort();
mkdirSync(out, { recursive: true });
for (const song of songs) {
  const saved = join(reprise ? 'benchmarks/v3-bound/outputs' : 'benchmarks/v3-lock/outputs', song + '.json');
  const known = strike && existsSync(saved) ? read(saved) : null;
  const folder = [src, reserve, challenge, lunar].find((d) => existsSync(join(d, song + '.flux.json')));
  if (lunarOnly && folder !== lunar) continue;
  const ref = read(join(folder, song + '.flux.json'));
  if (!paths.has(ref.source) && !audio) continue;
  const file = paths.get(ref.source);
  assert(file, song + ' mismatch');
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 },
  );
  assert.equal(hash(buf), ref.pcm);
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const analysis = analyzeV3(pcm, 22050);
  const result = { song, settings, source: ref.source, pcm: ref.pcm, charts: [] };
  const generate = (compositionRevision, opts = {}) =>
    generateV3Set(analysis, song, { ...settings, compositionRevision, ...opts });
  const prior = generate(old);
  const now = generate(current);
  const traced = generate(current, { traceEvents: true });
  assert.deepEqual(
    traced.map((x) => x.chart),
    now.map((x) => x.chart),
  );
  const v2path = cache && join(cache, ref.source + '.json');
  let baseline;
  if (known) {
    assert.equal(known.pcm, ref.pcm);
    assert.equal(known.source, ref.source);
    assert.deepEqual(known.settings, settings);
    result.charts.push(...known.charts.filter((c) => c.revision === 'v2'));
  } else if (v2path && existsSync(v2path)) {
    const cached = read(v2path);
    assert.equal(cached.pcmHash, ref.pcm);
    assert.equal(cached.hash, ref.source);
    const { charts, digest } = cached.engines.v2;
    assert.equal(hash(JSON.stringify(charts.map((c) => c.notes))), digest);
    baseline = charts.map((chart) => ({ chart }));
  } else baseline = generateAllRfV2(analyzeSamples(pcm, 22050), song, settings.seed, settings);
  for (const [revision, set] of [...(known ? [] : [['v2', baseline]]), [old, prior], [current, now]]) {
    assert.equal(set.length, 4);
    for (const [i, { chart, diagnostics }] of set.entries()) {
      const { difficulty } = chart.metadata;
      assert.equal(difficulty, ['easy', 'normal', 'hard', 'expert'][i]);
      const notes = chart.notes;
      assert(validateChart(chart).valid && notes.length, song + ' ' + revision + ' ' + difficulty);
      if (revision !== 'v2') {
        assert.equal(chart.generator.compositionRevision, revision);
        assert(!diagnostics.report.counts.collisions && !diagnostics.report.counts.releaseConflicts);
      }
      if (revision === current) {
        const base = prior[i].chart.notes;
        if (i < 2) assert.deepEqual(notes, base);
        const holds = (ns) => ns.filter((n) => n.type === 'hold');
        assert.deepEqual(holds(notes), holds(base));
        const entries = new Set(base.map((n) => n.timeMs));
        const extra = [...new Set(notes.filter((n) => !entries.has(n.timeMs)).map((n) => n.timeMs))];
        const trace = traced[i].diagnostics.lineage.filter((e) =>
          reprise ? e.id.startsWith('reprise-') : strike ? e.id.startsWith('strike-') : e.replacedTimes,
        );
        assert.deepEqual(
          trace.map((e) => e.finalMs),
          extra,
        );
        if (reprise) {
          assert.deepEqual(
            notes.filter((n) => entries.has(n.timeMs)),
            base,
          );
          assert.equal(notes.length - base.length, extra.length);
          assert.equal(new Set(notes.map((n) => n.id)).size, notes.length);
          for (const n of notes) {
            if (entries.has(n.timeMs)) continue;
            assert.equal(n.type, 'tap');
            const other = notes.filter((m) => m !== n);
            assert(other.every((m) => Math.abs(m.timeMs - n.timeMs) >= (i === 2 ? 80 : 65)));
            assert(
              other
                .filter((m) => m.lane === n.lane)
                .every((m) =>
                  m.timeMs > n.timeMs
                    ? m.timeMs - n.timeMs > 200
                    : n.timeMs - (m.endTimeMs ?? m.timeMs) > 200,
                ),
            );
            for (const spans of [analysis.quietRanges, analysis.lines?.sustained])
              assert(!spans?.some((s) => s.startMs <= n.timeMs && n.timeMs <= s.endMs));
          }
          for (let j = 18; j < notes.length; j++)
            assert(notes[j].timeMs - notes[j - 18].timeMs > 1000, song + ' burst');
        } else if (strike) {
          assert.equal(base.length, notes.length);
          for (const [j, n] of notes.entries()) {
            assert(Math.abs(n.timeMs - base[j].timeMs) <= 12);
            assert.deepEqual({ ...n, timeMs: base[j].timeMs }, base[j]);
            if (j) assert.equal(n.timeMs === notes[j - 1].timeMs, base[j].timeMs === base[j - 1].timeMs);
          }
          for (const e of trace)
            assert(e.final.length === e.plannedWidth && e.replacedTimes.every((t) => t === e.sourceMs));
        }
      }
      result.charts.push({
        revision,
        difficulty,
        geometry: measure(notes),
        notesHash: hash(JSON.stringify(notes)),
        heads: [...new Set(notes.map((n) => n.timeMs))].sort((a, b) => a - b),
      });
    }
  }
  if (known)
    assert.deepEqual(
      result.charts.slice(4, 8),
      known.charts.filter((c) => c.revision === old),
    );
  assert.equal(hash(buf), ref.pcm);
  writeFileSync(join(out, song + '.json'), JSON.stringify(result) + '\n');
  console.log(song, 'OK');
}
