const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { cpus, loadavg, platform, release } = require('node:os');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const [beforeDir, afterDir, beforeReceipt, afterReceipt, roundCount = '4', start = '1'] = process.argv.slice(2);
const variants = {
  A: { root: beforeDir, receipt: beforeReceipt, label: 'qualified v0.5.0 baseline' },
  B: { root: afterDir, receipt: afterReceipt, label: 'Lunar Forge v0.5.0 candidate' },
};
const editions = ['Full', 'Lite'];
const viewport = { width: 360, height: 800 };
const cpuThrottle = 4;
const plans = [
  ['A', 'A', 'B', 'B'],
  ['B', 'B', 'A', 'A'],
  ['A', 'B', 'B', 'A'],
  ['B', 'A', 'A', 'B'],
];

function output(data) {
  console.log(JSON.stringify(data));
}

function verifiedArtifacts() {
  for (const variant of Object.values(variants)) {
    const { candidate } = JSON.parse(readFileSync(variant.receipt, 'utf8'));
    variant.zipSha256 = candidate.sha256;
    variant.files = {};
    for (const edition of editions) {
      const basename = candidate.archive.replace(/\.zip$/, '');
      const name = basename + '-' + edition + '.html';
      const file = resolve(variant.root, name);
      const bytes = readFileSync(file);
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      assert.equal(sha256, candidate.standalone[name], file);
      variant.files[edition] = { file, sha256, bytes: bytes.length };
    }
  }
}

async function measure(variantKey, edition, round, position) {
  const artifact = variants[variantKey].files[edition];
  const hostLoadBefore = loadavg();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      offline: true, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    });
    await context.addInitScript(() => {
      localStorage.setItem('rf-settings', JSON.stringify({ theme: 'violet' }));
      window.rfBenchmarkGameAudioPlays = 0;
      addEventListener('play', event => {
        if (event.target.id === 'global-audio') window.rfBenchmarkGameAudioPlays++;
      }, true);
    });
    const page = await context.newPage();
    page.setDefaultTimeout(45_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuThrottle });
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Performance.enable');
    await page.goto(pathToFileURL(artifact.file).href, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await page.getByText('Click the logo to start').waitFor();
    const readyMs = await page.evaluate(() => Math.round(performance.now()));
    await page.getByRole('button', { name: 'Skip intro', exact: true }).tap();
    await page.locator('#rf-splash').waitFor({ state: 'hidden' });
    const intro = page.locator('[data-action=dismiss-winter]');
    if (await intro.isVisible()) await intro.tap();
    const splashDismissedMs = await page.evaluate(() => Math.round(performance.now()));
    await page.locator('.lz-top [data-screen=library]').tap();
    await page.getByRole('button', { name: 'Quick demo', exact: true }).waitFor();
    const timing = await page.evaluate(() => {
      const interactiveMs = Math.round(performance.now());
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        interactiveMs,
        responseEndMs: Math.round(nav.responseEnd),
        domInteractiveMs: Math.round(nav.domInteractive),
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
        firstContentfulPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
        gameAudioPlays: window.rfBenchmarkGameAudioPlays,
      };
    });
    assert.deepEqual(errors, []);
    const { metrics } = await cdp.send('Performance.getMetrics');
    const browserMs = Object.fromEntries(metrics
      .filter(({ name }) => ['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'TaskDuration'].includes(name))
      .map(({ name, value }) => [name, Math.round(value * 1000)]));
    output({
      type: 'sample', round, position, variant: variantKey, edition, chromium: browser.version(),
      sha256: artifact.sha256, bytes: artifact.bytes, readyMs, splashDismissedMs, ...timing, browserMs,
      hostLoadBefore, hostLoadAfter: loadavg(),
    });
  } finally {
    await browser.close();
  }
}

(async () => {
  verifiedArtifacts();
  const firstRound = Number(start);
  const numberOfRounds = Number(roundCount);
  const schedule = Array.from({ length: numberOfRounds }, (_, index) => {
    const round = firstRound + index;
    return plans[(round - 1) % plans.length].map((variant, position) => ({
      round, position: position + 1, variant, edition: editions[position % editions.length],
    }));
  });
  output({
    type: 'config', startedUtc: new Date().toISOString(), platform: platform(), os: release(), cpu: cpus()[0].model,
    viewport, cpuThrottle, cache: 'new browser per run; Chromium HTTP cache disabled; OS cache not flushed',
    network: 'offline', theme: 'Classic', reducedMotion: 'reduce',
    primaryMetric: 'elapsed time from navigation to visible Quick demo in Song Select',
    threshold: 'paired median B-A >= 250 ms and >= 5% of median A, with B slower in at least 7 of 8 pairs',
    variants, schedule,
  });
  for (const group of schedule) {
    for (const sample of group) await measure(sample.variant, sample.edition, sample.round, sample.position);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
