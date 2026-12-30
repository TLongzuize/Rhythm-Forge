// Diagnostic only. The bare copy deliberately lacks assets. Always gate
// startup on the unmodified artifact in browser-v050-packs.cjs.
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, writeFileSync, statSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { webkit } = require('playwright-core');

const order = ['current', 'script', 'bare', 'text', 'comment'];
const asset = /<div hidden id="rf-asset-([^"]+)" data-mime="([^"]+)" data-bytes="([A-Za-z0-9+/=]+)"><\/div>/g;
function mark(label) {
  return (
    "<script>window.ticks=window.ticks||{};ticks['" + label + "']=Math.round(performance.now());</script>"
  );
}
function prepare(source, dir) {
  assert(source.includes('const loadWinterAsset='), 'Supply the unmodified Full HTML');
  let base = source;
  for (const [token, label] of [
    ['<div hidden id="rf-asset-', 'media'],
    ['<script type="application/json"', 'charts'],
    ['<div hidden id="rf-demo-audio"', 'demo'],
  ]) {
    assert(base.includes(token));
    base = base.replace(token, () => mark(label) + token);
  }
  base = base
    .replace('<script>\n', mark('js') + '<script>\nticks.init=Math.round(performance.now());')
    .replace('const WINTER_CHARTS', 'ticks.book=Math.round(performance.now());const WINTER_CHARTS')
    .replace(
      "const root = document.querySelector('#root');",
      "ticks.app=Math.round(performance.now());const root = document.querySelector('#root');",
    );
  for (const label of order) {
    let html = base;
    if (label === 'bare') html = base.replace(asset, '');
    else if (label !== 'current') {
      html = base.replace(asset, (_, file, mime, bytes) => {
        const attrs = 'id="rf-asset-' + file + '" data-mime="' + mime + '"';
        if (label === 'script')
          return '<script type="application/octet-stream" ' + attrs + '>' + bytes + '</script>';
        const text = label === 'comment' ? '<!--' + bytes + '-->' : bytes;
        return '<div hidden ' + attrs + '>' + text + '</div>';
      });
      const at = html.indexOf('const loadWinterAsset=');
      html =
        html.slice(0, at) +
        html
          .slice(at)
          .replace(
            'asset.dataset.bytes',
            label === 'comment' ? 'asset.firstChild.data' : 'asset.textContent',
          );
    }
    writeFileSync(join(dir, label + '.html'), html);
  }
}
function cpu() {
  if (process.platform !== 'linux') return null;
  return readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1, 9).map(Number);
}
function stolen(before) {
  if (!before) return null;
  const delta = cpu().map((n, i) => n - before[i]);
  return Math.round((1000 * delta[7]) / delta.reduce((a, b) => a + b, 0)) / 10;
}
async function measure(browser, dir, file) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const err = [];
  page.on('pageerror', (e) => err.push(e.message.slice(0, 120)));
  const path = join(dir, file + '.html');
  const before = cpu(),
    start = performance.now();
  try {
    await page.goto(pathToFileURL(path).href, { waitUntil: 'domcontentloaded' });
    const wall = Math.round(performance.now() - start);
    const meta = await page.evaluate(() => {
      const e = performance.getEntriesByType('navigation')[0];
      return {
        ...window.ticks,
        resp: Math.round(e.responseEnd),
        dom: Math.round(e.domInteractive),
        dcl: Math.round(e.domContentLoadedEventEnd),
        assets: document.querySelectorAll('[id^="rf-asset-"]').length,
        ui: !!document.querySelector('#rf-splash'),
      };
    });
    console.log(
      JSON.stringify({
        engine: 'webkit',
        file,
        bytes: statSync(path).size,
        wall,
        steal: stolen(before),
        ...meta,
        err,
      }),
    );
  } finally {
    await page.close();
  }
}
async function run(full) {
  const dir = mkdtempSync(join(tmpdir(), 'rf-v3-measure-'));
  try {
    prepare(readFileSync(full, 'utf8'), dir);
    const browser = await webkit.launch();
    try {
      for (const file of [...order, ...order.toReversed()]) await measure(browser, dir, file);
    } finally {
      await browser.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (require.main === module)
  run(process.argv[2]).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { prepare, order };
