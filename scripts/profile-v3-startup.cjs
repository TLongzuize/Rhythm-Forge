const { webkit } = require('playwright-core'),
  assert = require('node:assert/strict');
const { readFileSync, writeFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
// Compare the unmodified Full player, an equivalent media representation
// and a deliberately incomplete negative control. This is a profiler.
// Only browser-v050-packs.cjs can qualify the nine-second pack gate.
const [full, site] = process.argv.slice(2);
assert(full && site, 'Supply a Full HTML and a scratch directory.');
const stat = () =>
  readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1, 9).map(Number);
const measure = (before) => {
  const d = stat().map((n, i) => n - before[i]);
  return Math.round((1e3 * d[7]) / d.reduce((x, y) => x + y, 0)) / 10;
};
const html = readFileSync(full, 'utf8');
const match = /<div hidden id="rf-asset-([^"]+)" data-mime="([^"]+)" data-bytes="([A-Za-z0-9+/=]+)"><\/div>/g;
let chunks = html
  .replace(
    match,
    (_, name, mime, encoded) =>
      '<div hidden id="rf-asset-' +
      name +
      '" data-mime="' +
      mime +
      '">' +
      encoded
        .match(/.{1,32768}/g)
        .map((s) => '<!--' + s + '-->')
        .join('') +
      '</div>',
  )
  .replace(
    'const encoded=asset.dataset.bytes;',
    "const encoded=Array.from(asset.childNodes,n=>n.data).join('');",
  );
let checked = chunks
  .replace(
    /<div hidden id="rf-asset-([^"]+)" data-mime="([^"]+)">((?:<!--[A-Za-z0-9+/=]+-->)+)<\/div>/g,
    (_, name, mime, str) =>
      '<div hidden id="rf-asset-' +
      name +
      '" data-mime="' +
      mime +
      '" data-bytes="' +
      str.replaceAll('<!--', '').replaceAll('-->', '') +
      '"></div>',
  )
  .replace(
    "const encoded=Array.from(asset.childNodes,n=>n.data).join('');",
    'const encoded=asset.dataset.bytes;',
  );
assert(checked === html && chunks !== html);
writeFileSync(site + '/chunks.html', chunks, { flag: 'wx' });
writeFileSync(site + '/noassets.html', html.replace(match, ''), { flag: 'wx' });
const files = { full, chunks: site + '/chunks.html', noassets: site + '/noassets.html' };
(async () => {
  const browser = await webkit.launch();
  try {
    for (const variant of ['full', 'chunks', 'noassets', 'chunks', 'full']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
      const before = stat(),
        start = performance.now();
      try {
        await page.goto(pathToFileURL(files[variant]).href, { waitUntil: 'domcontentloaded' });
        const wall = Math.round(performance.now() - start);
        const nav = await page.evaluate(() => {
          const e = performance.getEntriesByType('navigation')[0];
          return {
            responseMs: Math.round(e.responseEnd),
            interactiveMs: Math.round(e.domInteractive),
            assets: document.querySelectorAll('[id^="rf-asset-"]').length,
            ui: !!document.querySelector('#rf-splash'),
          };
        });
        console.log(JSON.stringify({ variant, wall, stealPct: measure(before), ...nav }));
      } catch (error) {
        console.log(
          JSON.stringify({ variant, message: error.message.split('\n')[0], stealPct: measure(before) }),
        );
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})();
