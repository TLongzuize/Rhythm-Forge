import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [file, ...dirs] = process.argv.slice(2);
if (!file || dirs.length < 2 || !global.gc)
  throw Error(
    'Use node --expose-gc scripts/profile-v3-revisions.mjs audio baseline-checkout candidate-checkout [other-checkout]'
  );
const buf = execFileSync(
  'ffmpeg',
  ['-v', 'error', '-i', file, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
  { maxBuffer: 128e6 }
);
const pcm = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const variants = await Promise.all(
  dirs.map(async (dir) => {
    const get = (m) => import(pathToFileURL(resolve(dir, 'src/v3/' + m + '.js')));
    return { dir, ...(await get('timeline')), ...(await get('engine')) };
  })
);
const measure = ({ dir, generateV3Set, analyzeV3 }, pcm) => {
  global.gc();
  const start = performance.now(),
    a = analyzeV3(pcm, 22050),
    middle = performance.now();
  const charts = generateV3Set(a, 'profile', {
    mode: 'balanced',
    densityScale: 1,
    seed: 1337,
    minConfidence: 0.1,
  }).map((r) => r.chart.notes);
  const end = performance.now();
  return [
    dir,
    Math.round(middle - start),
    Math.round(end - middle),
    Math.round(end - start),
    process.resourceUsage().maxRSS,
    sha(JSON.stringify(charts)),
  ];
};
// Rotate run order after a 22 s warm-up. maxRSS is a process-wide high-water mark.
console.log('checkout analysisMs composeMs totalMs processMaxRSSKiB notesSha256');
for (const v of variants) measure(v, pcm.subarray(0, 22050 * 22));
for (let i = 0; i < 3; i++) {
  for (const v of variants) console.log(...measure(v, pcm));
  variants.push(variants.shift());
}
