// Secondary diagnostic. Keep the reference assignments independent, including
// competition from attacks which are present on only one of the two clocks.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { sharedAttacks } from './shared-attacks.mjs';

const root = 'benchmarks/v3-bound';
const read = (p) => JSON.parse(readFileSync('benchmarks/' + p + '.json'));
const counts = ['hit', 'disputed', 'early', 'late', 'gap'];
// Tests include an unpaired competing attack, a one-sided match, a tie
// at 16 ms, a near miss and a sustained gap. Empty inputs must stay empty.
assert.deepEqual(sharedAttacks([100, 300], [100, 200, 300], [102, 198, 304]).pulses, [{ t: 199, kind: 'gap' }]);
assert.deepEqual(sharedAttacks([100, 300], [100, 200, 300], [117, 198, 304]).pulses, []);
assert.equal(sharedAttacks([125], [100, 125], [110]).events[0].kind, 'disputed');
assert.equal(sharedAttacks([75], [100], [116]).events[0].kind, 'disputed');
assert.equal(sharedAttacks([60], [100], [100]).events[0].kind, 'early');
assert.equal(sharedAttacks([160], [100], [100]).events[0].kind, 'late');
assert.equal(sharedAttacks([], [100], [100]).events[0].kind, 'gap');
assert.deepEqual(sharedAttacks([], [], []), { events: [], pulses: [] });

function summarize({ song, charts }, scope, windows) {
  for (const revision of ['v2', 'accent-1', 'strike-2']) {
    const rows = ['hard', 'expert'].map((difficulty) => {
      const { heads } = charts.find((r) => r.revision === revision && r.difficulty === difficulty);
      const tally = Object.fromEntries(counts.map((c) => [c, 0]));
      const pulses = [];
      let targets = 0;
      for (const { start, end, flux, network } of windows) {
        const local = heads.filter((t) => t >= start && t < end).map((t) => t - start);
        const result = sharedAttacks(local, flux, network);
        targets += result.events.length;
        for (const e of result.events) tally[e.kind]++;
        for (const { t } of result.pulses) pulses.push(Math.round(t + start));
      }
      assert.equal(
        targets,
        Object.values(tally).reduce((a, b) => a + b, 0),
      );
      return { scope, song, revision, difficulty, targets, ...tally, pulses };
    });
    const joint = rows[0].pulses.filter((t) => rows[1].pulses.includes(t));
    for (const { pulses, ...row } of rows)
      console.log(
        [...Object.values(row), pulses.length, joint.length, pulses.join(' '), joint.join(' ')].join(','),
      );
  }
}

console.log(
  [
    'scope',
    'song',
    'revision',
    'difficulty',
    'targets',
    ...counts,
    'pulses',
    'both',
    'pulseMs',
    'bothMs',
  ].join(','),
);
for (const file of readdirSync(root + '/outputs')
  .sort()
  .filter((f) => f.endsWith('.json'))) {
  const recording = JSON.parse(readFileSync(root + '/outputs/' + file));
  const { song, source, pcm } = recording;
  const group = ['v3-bound', 'v3-lock', 'v3-accents'].find((p) =>
    readdirSync('benchmarks/' + p + '/references').includes(song + '.flux.json'),
  );
  const [f, n] = ['flux', 'network'].map((kind) => read(group + '/references/' + song + '.' + kind));
  for (const ref of [f, n]) {
    assert.equal(ref.source, source);
  }
  // Network analysis uses s16 at 44.1 kHz. Only flux and generator share f32 at 22.05 kHz.
  assert.equal(f.pcm, pcm);
  assert.equal(f.cuts.length, n.cuts.length);
  summarize(
    recording,
    'whole',
    f.cuts.map((flux, i) => ({ start: i * 24000, end: (i + 1) * 24000, flux, network: n.cuts[i] })),
  );
  const galaxy = song === 'galaxy';
  if (!galaxy && song !== 'volatile-reaction') continue;
  const start = galaxy ? 200000 : 20000;
  const flux = read('v3-pulse/targets')[galaxy ? 'galaxy' : 'volatile'];
  const pair = read((galaxy ? 'v3-event-validation' : 'v3-groove') + '/networks').rows.find(
    (r) => r.track === song && r.start * 1000 === start,
  );
  const network = pair.agreement.map((t) => t - start);
  summarize(recording, 'review', [{ start, end: galaxy ? 220000 : 44000, flux, network }]);
}
