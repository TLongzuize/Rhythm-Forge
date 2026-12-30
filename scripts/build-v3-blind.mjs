// Create a test-only companion from an already verified Lite build.
// Keep the base game, workers and media intact. No recording is embedded.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { hash, read, references } from './v3-audio-set.mjs';

const [lite, proof, out] = process.argv.slice(2);
assert(out, 'Supply Lite.html, verify-release-artifact.py JSON and a new HTML path');
const html = readFileSync(lite, 'utf8');
const digest = hash(html);
assert.match(basename(lite), /-Lite\.html$/);
assert.equal(read(proof).standalone[basename(lite)], digest);
for (const name of ['executeGeneration', 'loadProjectChart', 'startGame', 'launchLoader']) {
  assert(html.includes('function ' + name + '('), name + ' unavailable in Lite');
}
const panel = readFileSync(new URL('./v3-blind-panel.html', import.meta.url), 'utf8')
  .replace('LITE_DIGEST', digest)
  .replace('GALAXY_DIGEST', references('galaxy').source)
  .replace('VOLATILE_DIGEST', references('volatile-reaction').source);
const index = html.lastIndexOf('</body>');
assert(index > 0);
writeFileSync(out, html.slice(0, index) + panel + html.slice(index), { flag: 'wx' });
console.log('Offline A/B practice ready for Lite', digest);
