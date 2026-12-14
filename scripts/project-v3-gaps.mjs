// Counterfactual upper-level timing only. Never write these provisional
// insertions to a chart. They have no fingering or burst clearance.
// Usage: node scripts/project-v3-gaps.mjs [--timbre | --audio /path/to/owner/folder]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { analyzeV3 } from '../src/v3/timeline.js';
import { matchAttacks } from './onset-matching.mjs';
import { sharedAttacks } from './shared-attacks.mjs';

const root = 'benchmarks/v3-bound';
const read = (path) => JSON.parse(readFileSync(path));
const hash = (buf) => createHash('sha256').update(buf).digest('hex');
const timbre = process.argv[2] === '--timbre';
const [mode, folder] = timbre ? [] : process.argv.slice(2);
assert(!mode || (mode === '--audio' && folder), 'Use --audio FOLDER to regenerate proposals');
const sources = new Map();
if (mode === '--audio')
  for (const dir of ['public/winter', folder]) {
    for (const name of readdirSync(dir).filter((name) => name.endsWith('.mp3'))) {
      const path = join(dir, name);
      sources.set(hash(readFileSync(path)), path);
    }
  }

function features({ source, pcm }) {
  assert.equal(mode, '--audio');
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', sources.get(source), '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
    { maxBuffer: 128e6 },
  );
  assert.equal(hash(raw), pcm);
  const timeline = analyzeV3(new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), 22050);
  return { ...timeline, sustained: timeline.lines?.sustained };
}

function propose(heads, difficulty, a) {
  const result = { midpoint: [], transient: [], supported: [] };
  const gap = difficulty === 'hard' ? 80 : 65;
  for (let i = 1; i < heads.length; i++) {
    const left = heads[i - 1],
      right = heads[i],
      half = (right - left) / 2;
    if (half < 85 || half >= 300) continue;
    const similar = (t) => t >= 85 && t <= 400 && Math.abs(half - t) <= Math.max(20, 0.075 * (half + t));
    if (!similar(left - heads[i - 2]) && !similar(heads[i + 1] - right)) continue;
    if (
      [a.quietRanges, a.sustained].some((ranges) =>
        ranges?.some((r) => r.startMs <= right && r.endMs >= left),
      )
    )
      continue;
    const mid = left + half;
    result.midpoint.push(Math.round(mid));
    const p = a.transients.find((r) => r.height >= 1.65 && Math.abs(r.timeMs - mid) <= 20);
    if (!p) continue;
    const t = Math.round(p.timeMs);
    if (Math.min(t - left, right - t) < gap) continue;
    result.transient.push(t);
    const pulse = a.pulseCues.some((c) => Math.abs(c.targetMs - t) <= 12 && c.level >= 1.55);
    const impact = p.height >= 2 && a.events.some((c) => Math.abs(c.timeMs - t) <= 8 && c.confidence >= 0.2);
    if (pulse || impact) result.supported.push(t);
  }
  return result;
}

function evaluate(heads, proposed, f, n) {
  const all = [...heads, ...proposed].sort((a, b) => a - b);
  assert.equal(new Set(all).size, all.length);
  const pulses = new Set();
  const result = { added: proposed.length };
  for (const [kind, cuts] of [
    ['flux', f],
    ['network', n],
  ]) {
    let old = 0,
      changed = 0,
      targets = 0;
    for (const [i, ref] of cuts.entries()) {
      const offset = 24000 * i;
      const local = (h) => h.filter((t) => t >= offset && t < offset + 24000).map((t) => t - offset);
      const before = local(heads),
        after = local(all);
      old += matchAttacks(before, ref, 25).length;
      targets += ref.length;
      changed += matchAttacks(after, ref, 25).length;
      if (kind === 'flux') {
        const prior = sharedAttacks(before, ref, n[i]);
        const next = sharedAttacks(after, ref, n[i]);
        const recovered = new Set(next.events.filter((r) => r.kind === 'hit').map((r) => r.t));
        for (const { t } of prior.pulses) if (recovered.has(t)) pulses.add(t + offset);
      }
    }
    result[kind + 'Gain'] = changed - old;
    result[kind + 'DeltaPP'] = +(
      200 *
      (changed / (targets + all.length) - old / (targets + heads.length))
    ).toFixed(6);
  }
  return { pulses, result };
}

const proposals = mode ? {} : read(root + (timbre ? '/timbre.json' : '/proposals.json'));
const report = [
  'song,arm,difficulty,added,fluxGain,fluxDeltaPP,networkGain,networkDeltaPP,recoveredPulses,both',
];
for (const file of readdirSync(root + '/outputs')
  .sort()
  .filter((s) => s.endsWith('.json'))) {
  const recording = read(join(root, 'outputs', file));
  const { song, source, pcm, charts } = recording;
  const rows = charts.filter((c) => c.revision === 'strike-2' && ['hard', 'expert'].includes(c.difficulty));
  assert.deepEqual(
    rows.map((c) => c.difficulty),
    ['hard', 'expert'],
  );
  if (mode) {
    const a = features(recording);
    proposals[song] = { source, pcm, arms: rows.map((c) => propose(c.heads, c.difficulty, a)) };
    continue;
  }
  const group = ['v3-bound', 'v3-lock', 'v3-accents'].find((d) =>
    readdirSync('benchmarks/' + d + '/references').includes(song + '.flux.json'),
  );
  const [f, n] = ['flux', 'network'].map((k) =>
    read('benchmarks/' + group + '/references/' + song + '.' + k + '.json'),
  );
  const { arms } = proposals[song];
  for (const obj of [proposals[song], f, n]) assert.equal(source, obj.source);
  assert.equal(pcm, proposals[song].pcm);
  assert.equal(pcm, f.pcm);
  assert.equal(f.cuts.length, n.cuts.length);
  for (const arm of timbre ? ['either', 'bilateral'] : ['midpoint', 'transient', 'supported']) {
    const scores = rows.map(({ heads }, i) => evaluate(heads, arms[i][arm], f.cuts, n.cuts));
    const both = [...scores[0].pulses].filter((t) => scores[1].pulses.has(t)).length;
    scores.forEach(({ result, pulses }, i) =>
      report.push([song, arm, rows[i].difficulty, ...Object.values(result), pulses.size, both].join(',')),
    );
  }
}
console.log(mode ? JSON.stringify(proposals) : report.join('\n'));
