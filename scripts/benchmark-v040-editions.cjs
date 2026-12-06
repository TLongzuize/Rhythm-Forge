const assert = require('node:assert/strict');
const { statSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { cpus, platform, release } = require('node:os');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const version = process.env.RF_BENCH_VERSION || require('../package.json').version;
const basename = process.env.RF_BENCH_BASENAME || `Rhythm-Forge-v${version}-WINTER-FORGE-2026`;

const viewport = { width: 360, height: 800 };
const rate = 4;
const artifact = edition => resolve(process.env.RF_BENCH_ARTIFACT_DIR || 'artifacts/v' + version, `${basename}-${edition}.html`);

function rendererRssKiB(processes) {
  const ids = processes.filter(item => item.type === 'renderer').map(item => item.id);
  if (!ids.length) return 0;
  const sizes = execFileSync('ps', ['-o', 'rss=', '-p', ids.join(',')], { encoding: 'utf8' });
  return sizes.trim().split(/\s+/).reduce((sum, size) => sum + Number(size), 0);
}

async function run(edition) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ offline: true, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  if(process.env.RF_BENCH_THEME)await context.addInitScript(theme=>{
    localStorage.setItem('rf-settings',JSON.stringify({theme}));
  },process.env.RF_BENCH_THEME);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const browserCdp = await browser.newBrowserCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let sample = Promise.resolve(), sampling = false;
  let samples = 0, peakRendererRssKiB = 0, peakV8TrackedBytes = 0;
  function measure() {
    sample = Promise.all([browserCdp.send('SystemInfo.getProcessInfo'), cdp.send('Runtime.getHeapUsage')])
      .then(([{ processInfo }, heap]) => {
        samples++;
        peakRendererRssKiB = Math.max(peakRendererRssKiB, rendererRssKiB(processInfo));
        peakV8TrackedBytes = Math.max(peakV8TrackedBytes, heap.usedSize + (heap.embedderHeapUsedSize || 0) + (heap.backingStorageSize || 0));
      });
  }
  const timer = setInterval(() => {
    if (!sampling) {
      sampling = true;
      measure();
      sample.catch(() => {}).finally(() => { sampling = false; });
    }
  }, 200);
  try {
    await page.goto(pathToFileURL(artifact(edition)).href, { waitUntil: 'domcontentloaded' });
    await page.getByText('Click the logo to start').waitFor();
    const readyMs = await page.evaluate(() => Math.round(performance.now()));
    await page.getByRole('button', { name: 'Skip intro', exact: true }).tap();
    await page.locator('#rf-splash').waitFor({ state: 'hidden' });
    const intro = page.locator('[data-action=dismiss-winter]');
    if (await intro.isVisible()) await intro.tap();
    await page.locator('.lz-top [data-screen=library]').tap();
    await page.getByRole('button', { name: 'Quick demo', exact: true }).waitFor();
    const timing = await page.evaluate(() => ({
      interactiveMs: Math.round(performance.now()),
      firstContentfulPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
    }));
    clearInterval(timer);
    await sample;
    assert.ok(samples > 0 && peakRendererRssKiB > 0);
    await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
    await page.locator('[data-action=loader-start]').tap();
    await page.locator('#game-canvas').waitFor();
    const allow = page.locator('[data-action=resume-audio]');
    if (await allow.isVisible()) await allow.tap();
    const gameplay = await page.evaluate(() => new Promise((resolve, reject) => {
      const audio = document.querySelector('#global-audio');
      const times = [];
      const timeout = setTimeout(() => reject(Error('Demo did not reach the benchmark window')), 18000);
      let previous = null;
      function frame(now) {
        if (audio.currentTime >= 2) {
          if (previous !== null) times.push(now - previous);
          previous = now;
        }
        if (audio.currentTime < 8) { requestAnimationFrame(frame); return; }
        clearTimeout(timeout);
        const elapsed = times.reduce((sum, ms) => sum + ms, 0);
        const sorted = [...times].sort((a, b) => a - b);
        resolve({
          frames: times.length, fps: Math.round(times.length / elapsed * 100000) / 100,
          p95FrameMs: Number(sorted[Math.ceil(sorted.length * .95) - 1].toFixed(2)),
        });
      }
      requestAnimationFrame(frame);
    }));
    assert.deepEqual(errors, []);
    return { edition, bytes: statSync(artifact(edition)).size, chromium: browser.version(), readyMs, ...timing,
      memorySamples: samples, peakRendererRssKiB, peakV8TrackedBytes, gameplay };
  } finally {
    clearInterval(timer);
    await sample.catch(() => {});
    await browser.close();
  }
}

(async () => {
  console.log(JSON.stringify({ platform: platform(), os: release(), cpu: cpus()[0].model, viewport,
    cpuThrottle: rate, network: 'offline', reducedMotion: 'reduce', samplingIntervalMs: 200 }));
  for (const edition of (process.env.RF_BENCH_ORDER||'Full,Lite,Lite,Full,Full,Lite').split(',')) {
    console.log(JSON.stringify(await run(edition)));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
