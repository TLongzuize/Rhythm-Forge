// Compare startup costs, not a packaging test. Only the "full" variant
// here is playable. Create diagnostic copies in a disposable directory.
const { webkit } = require('playwright-core');
const { mkdtempSync, readFileSync, writeFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function main() {
  const full = process.argv[2];
  assert(full, 'Supply the Full standalone HTML');
  const dir = mkdtempSync(join(tmpdir(), 'rf-startup-'));
  const browser = await webkit.launch();
  try {
    const html = readFileSync(full, 'utf8');
    const parse = html.replace('<script>\nconst DEMO_B64=', '<script type="text/plain">\nconst DEMO_B64=');
    assert(parse !== html);
    const bare = parse.replace(/data-bytes="[A-Za-z0-9+/=]+"/g, 'data-bytes=""');
    assert(bare.length < parse.length / 2);
    const files = { full, parse: join(dir, 'parse.html'), bare: join(dir, 'bare.html') };
    writeFileSync(files.parse, parse);
    writeFileSync(files.bare, bare);
    const labels = Object.keys(files);
    for (let i = 0; i < labels.length; i++) {
      for (const variant of labels) {
        const page = await browser.newPage({ reducedMotion: 'reduce' });
        const start = performance.now();
        await page.goto(pathToFileURL(files[variant]).href, { waitUntil: 'domcontentloaded' });
        const wall = Math.round(performance.now() - start);
        const metrics = await page.evaluate(() => {
          const entry = performance.getEntriesByType('navigation')[0];
          return entry ? {
            responseMs: Math.round(entry.responseEnd),
            interactiveMs: Math.round(entry.domInteractive)
          } : {};
        });
        console.log(JSON.stringify({ i, variant, wall, ...metrics }));
        await page.close();
      }
      labels.push(labels.shift());
    }
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
