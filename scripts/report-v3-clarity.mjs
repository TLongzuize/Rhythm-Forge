// Render the archived measurements without reading audio or loading the game.
// Run from the root with Node 22. The HTML file can be opened offline.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const folder = 'benchmarks/v3-consistency/verification/clarity/';
const fields = [
  'song',
  'backend',
  'level',
  'version',
  'heads',
  'unsupported',
  'hit',
  'joint',
  'early',
  'late',
  'gap',
  'disputed',
  ...['flux', 'network'].flatMap((name) => ['', '25', 'F1', 'Median', 'P95'].map((s) => name + s)),
];
const groups = {};
const gates = {};
for (const key of ['controls', 'reserve', 'development', 'transfer']) {
  const summary = JSON.parse(readFileSync(folder + key + '.json', 'utf8'));
  assert.equal(summary.group, key);
  const { checks, added, totals } = summary;
  gates[key] = { flags: checks.length, added, networkHits: totals['clarity-1']?.networkAddedHits };
  const scores = JSON.parse(gunzipSync(readFileSync(folder + key + '.json.gz')));
  const group = (groups[key] = []);
  for (const type of ['snippets', 'rows', 'windows']) {
    for (const row of scores[type]) {
      const span = type === 'snippets' ? 'owner' : type === 'rows' ? 'all' : row.start / 1000;
      group.push([
        span,
        ...fields.map((field) => {
          assert(Object.hasOwn(row, field), key + ' ' + field);
          return row[field];
        }),
      ]);
    }
  }
}
const payload = JSON.stringify({ fields: ['span', ...fields], groups, gates }).replaceAll('<', '\\u003c');
const html = readFileSync(new URL('v3-clarity-report.html', import.meta.url), 'utf8');
assert.equal(html.split('%%SCORES%%').length, 2);
writeFileSync(
  process.argv[2],
  html.replace('%%SCORES%%', () => payload),
  { flag: 'wx' },
);
