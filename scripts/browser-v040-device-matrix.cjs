const assert = require('node:assert/strict');
const { openSeason } = require('./browser-seasonal-navigation.cjs');
const { mkdir, readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const { version } = require('../package.json');
const packageDir = resolve(process.env.RF_VERIFY_ARTIFACT_DIR || 'artifacts/v' + version);
const screenshots = resolve(process.env.RF_VERIFY_EVIDENCE || resolve(packageDir, 'qa', 'device-matrix'));
const basename = process.env.RF_VERIFY_BASENAME || `Rhythm-Forge-v${version}-WINTER-FORGE-2026`;
const edition = process.env.RF_VERIFY_LITE === '1' ? 'Lite' : 'Full';
const standalone = pathToFileURL(resolve(packageDir, `${basename}-${edition}.html`)).href;
const action = name => `[data-action="${name}"]`;
const nav = screen => `.lz-top [data-screen="${screen}"]`;
const viewports = {
  portrait: { width: 390, height: 844 },
  landscape: { width: 844, height: 390 },
};
const pngHeader = '89504e470d0a1a0a';

async function verifyPng(page, button, filename, label, lines) {
  await page.evaluate(() => { window.matrixCardText = []; });
  const [download] = await Promise.all([page.waitForEvent('download'), button.tap()]);
  assert.equal(download.suggestedFilename(), filename);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 8).toString('hex'), pngHeader);
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
  const drawn = await page.evaluate(() => window.matrixCardText);
  assert.ok(lines.every(line => drawn.includes(line)), JSON.stringify(drawn));
  await download.saveAs(resolve(screenshots, label + '-' + filename));
}

async function verifyFits(locator) {
  const dimensions = await locator.evaluate(node => {
    const { left, top, right, bottom } = node.getBoundingClientRect();
    return { left, top, right, bottom, width: innerWidth, height: innerHeight };
  });
  assert.ok(dimensions.left >= -1 && dimensions.top >= -1 &&
    dimensions.right <= dimensions.width + 1 && dimensions.bottom <= dimensions.height + 1,
  JSON.stringify(dimensions));
}

async function capture(page, label, section) {
  await page.screenshot({ path: resolve(screenshots, `${label}-${section}.png`) });
}

async function playDemo(page, label) {
  await page.locator(nav('library')).tap();
  const emptyDemo = page.getByRole('button', { name: 'Quick demo' });
  if (await emptyDemo.count()) await emptyDemo.tap();
  else {
    await page.locator('.lz-card').filter({ hasText: 'NEON CIRCUIT' }).first().tap();
    await page.locator('.lz-foot-bar').getByRole('button', { name: 'Play', exact: true }).tap();
  }
  await capture(page, label, 'loader');
  const launch = page.locator(action('loader-start'));
  if (await launch.isVisible()) await launch.tap();
  await page.locator('#game-canvas').waitFor();
  const allow = page.locator(action('resume-audio'));
  if (await allow.isVisible()) await allow.tap();
  await page.waitForFunction(() => !document.querySelector('#global-audio').paused);
}

async function touchPoints(page, lanes) {
  return page.locator('#game-canvas').evaluate((canvas, lanes) => {
    const field = canvas.getBoundingClientRect();
    const wrap = document.getElementById('game-wrap');
    const x0 = parseFloat(wrap.style.getPropertyValue('--px0'));
    const spacing = parseFloat(wrap.style.getPropertyValue('--psp'));
    return lanes.map((lane, index) => ({ id: index, x: Math.round(field.left + x0 + lane * spacing), y: Math.round(field.bottom - 40) }));
  }, lanes);
}

async function waitForAudioTime(page, at) {
  await page.waitForFunction(target => {
    const media = document.getElementById('global-audio');
    return !media.paused && media.currentTime >= target;
  }, at / 1000);
}

async function verifyTouchGameplay(page, label, chart) {
  await playDemo(page, label);
  const cdp = await page.context().newCDPSession(page);
  const chord = chart.notes.find((note, index) =>
    note.type === 'tap' && chart.notes[index + 1]?.type === 'tap' && chart.notes[index + 1].timeMs === note.timeMs);
  assert.ok(chord);
  const lanes = chart.notes.filter(note => note.timeMs === chord.timeMs).map(note => note.lane);
  await page.locator('#touch-pads').evaluate(node => {
    window.matrixPointers = [];
    window.matrixHits = 0;
    node.addEventListener('pointerdown', event => window.matrixPointers.push([event.pointerType, event.pointerId]));
    const field = document.getElementById('game-wrap');
    new MutationObserver(records => {
      records.forEach((record, index) => {
        const value = index + 1 < records.length ? records[index + 1].oldValue : field.dataset.judgement;
        if (value && value !== 'miss') window.matrixHits++;
      });
    }).observe(field, { attributes: true, attributeFilter: ['data-judgement'], attributeOldValue: true });
  });
  const points = await touchPoints(page, lanes);
  await waitForAudioTime(page, chord.timeMs);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
  const pointers = await page.evaluate(() => window.matrixPointers);
  assert.equal(new Set(pointers.map(([, id]) => id)).size, lanes.length);
  assert.ok(pointers.every(([type]) => type === 'touch'));
  await page.waitForFunction(count => window.matrixHits === count, lanes.length);
  assert.equal(await page.locator('.touch-pad.down').count(), lanes.length);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.locator('.touch-pad.down').count(), 0);
  await capture(page, label, 'gameplay');

  const hold = chart.notes.find(note => note.type === 'hold' && note.timeMs > chord.timeMs + 500 && note.endTimeMs - note.timeMs > 650);
  assert.ok(hold);
  const holdPoints = await touchPoints(page, [hold.lane]);
  await waitForAudioTime(page, hold.timeMs);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: holdPoints });
  await page.waitForFunction(count => window.matrixHits === count, lanes.length + 1);
  await waitForAudioTime(page, hold.endTimeMs - 35);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(count => window.matrixHits === count, lanes.length + 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: holdPoints });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  const overlay = page.locator('.pause-overlay');
  await overlay.waitFor();
  assert.equal(await page.locator('.touch-pad.down').count(), 0);
  assert.equal(await page.locator('#global-audio').evaluate(media => media.paused), true);
  await capture(page, label, 'pause');
  await overlay.locator(action('resume-game')).tap();
  await page.waitForFunction(() => !document.querySelector('#global-audio').paused);
  await page.locator('.play-topline').locator(action('restart-game')).tap();
  await page.waitForFunction(() => !document.querySelector('#global-audio').paused &&
    Number(document.getElementById('hud-score').textContent.replaceAll(',', '')) === 0);
  await page.locator('.play-topline').locator(action('pause-game')).tap();
  await overlay.locator(action('exit-game')).tap();
  await page.locator('.osu-screen-home').waitFor();
}

async function verifyTheme(page, theme) {
  await page.locator(nav('settings')).tap();
  await page.locator('select[data-setting="theme"]').selectOption(theme);
  await page.locator(nav('home')).tap();
  await page.locator(`.osu-screen-home.theme-${theme}`).waitFor();
  assert.equal(await page.locator('.osu-screen-home .winter-wreath').count(), theme === 'violet' ? 0 : 1);
}

async function verifyPracticeAndOptions(page, label) {
  await page.locator(nav('library')).tap();
  const options = page.getByRole('button', { name: 'Options', exact: true });
  const selected = await page.locator('.lz-card.active').getAttribute('data-id');
  await options.tap();
  const dialog = page.getByRole('dialog', { name: 'Song options' });
  await verifyFits(dialog);
  await capture(page, label, 'options');
  const practice = dialog.locator('[data-setting="practiceMode"]');
  await practice.tap();
  assert.equal(await practice.getAttribute('aria-checked'), 'true');
  await dialog.getByText(/Unranked/).waitFor();
  await practice.tap();
  assert.equal(await practice.getAttribute('aria-checked'), 'false');
  await dialog.getByRole('button', { name: 'Done' }).tap();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.lz-card.active').getAttribute('data-id'), selected);
  await page.locator(nav('practice')).tap();
  const trainer = page.getByRole('heading', { name: 'Pattern trainer' });
  await trainer.scrollIntoViewIfNeeded();
  await capture(page, label, 'trainer');
  const setlistForm = page.locator('[data-practice-form="setlist"]');
  await setlistForm.getByRole('button', { name: 'Add song' }).tap();
  const song = page.locator('.practice-setlist li');
  assert.equal(await song.count(), 1);
  await song.getByRole('button', { name: 'Remove song' }).tap();
  assert.equal(await song.count(), 0);
}

async function verifySeasonalOverlays(page, label, lite) {
  await page.locator(nav('profile')).tap();
  assert.deepEqual(await page.locator('.rf-rank-totals .lz-grade').allTextContents(), ['SS', 'S', 'A']);
  const player = await page.locator('.profile-overview h2').textContent();
  const achievements = page.getByRole('heading', { name: 'Achievements', exact: true });
  await achievements.scrollIntoViewIfNeeded();
  await capture(page, label, 'achievements');
  await verifyPng(page, page.getByRole('button', { name: 'Share profile', exact: true }),
    'rhythm-forge-profile.png', label, ['RHYTHM FORGE PROFILE', player]);
  await page.getByRole('button', { name: 'Save manager' }).tap();
  await page.locator('[data-save-file]').setInputFiles(resolve(__dirname, '../tests/fixtures/v040-winter-completed.rfsave'));
  await page.getByRole('button', { name: 'Validate and preview' }).tap();
  await page.getByRole('heading', { name: 'Import preview and integrity report' }).scrollIntoViewIfNeeded();
  await capture(page, label, 'save-preview');
  await page.getByRole('button', { name: 'Import account' }).tap();
  await page.getByText('Account imported and saved locally.').waitFor();
  await openSeason(page,'winter','tap');
  const seasonal = page.locator('.osu-screen-winter.osu-festival');
  await seasonal.waitFor();
  if (lite) {
    await seasonal.getByText(/You're playing Rhythm Forge Lite Edition/).waitFor();
    assert.equal(await seasonal.locator('.winter-map, [data-action="winter-play"]').count(), 0);
  } else {
    for (const [tab, heading] of [
      ['Winter Journey', 'Winter Journey'], ['Gift Forge', 'Gift Forge'], ['Collection', 'Seasonal collection'],
      ['Music', 'Winter music player'], ['Passport', 'Seasonal Passport'], ['Journal', 'Frost Ledger'], ['Encore', 'Encore and snow surveys'],
    ]) {
      await page.getByRole('navigation', { name: 'Winter Forge' }).getByRole('button', { name: tab, exact: true }).tap();
      const content = seasonal.getByRole('heading', { name: heading, exact: true });
      await content.scrollIntoViewIfNeeded();
      await capture(page, label, tab.toLowerCase().replaceAll(' ', '-'));
    }
    await page.getByRole('navigation', { name: 'Winter Forge' }).getByRole('button', { name: 'Passport', exact: true }).tap();
  }
  await page.getByRole('button', { name: 'Save Winter Postcard' }).tap();
  const postcard = page.getByRole('dialog', { name: 'Winter Postcard' });
  await verifyFits(postcard.locator('form'));
  await postcard.getByLabel('Character').selectOption('warden');
  await capture(page, label, 'postcard');
  await verifyPng(page, postcard.getByRole('button', { name: 'Download PNG' }),
    'winter-postcard.png', label, ['WINTER FORGE 2026', 'The Lost Aurora', 'Frost Warden']);
  await postcard.waitFor({ state: 'hidden' });
  if (lite) return;
  await page.getByRole('navigation', { name: 'Winter Forge' }).getByRole('button', { name: 'Expedition', exact: true }).tap();
  await page.getByRole('button', { name: 'Read chapter dialogue' }).tap();
  const story = page.getByRole('dialog').filter({ has: page.locator('.winter-dialogue') });
  await verifyFits(story.locator('.winter-dialogue'));
  await capture(page, label, 'dialogue');
  await story.getByRole('button', { name: 'Back to chapter' }).tap();
  await story.waitFor({ state: 'hidden' });
}

async function run(browser, build, url, chart) {
  for (const [orientation, viewport] of Object.entries(viewports)) {
    const theme = orientation === 'portrait' ? 'winter-forge' : 'violet';
    const label = `${build}-${orientation}-${theme}`;
    const context = await browser.newContext({ offline: build !== 'web', hasTouch: true, isMobile: true,
      viewport, reducedMotion: 'reduce', acceptDownloads: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(url);
      await page.getByText('Click the logo to start').waitFor();
      await page.evaluate(() => {
        const fill = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
          if (!this.canvas.isConnected && this.canvas.width === 1200 && this.canvas.height === 630) window.matrixCardText?.push(text);
          return fill.call(this, text, ...args);
        };
      });
      await capture(page, label, 'welcome');
      await page.getByRole('button', { name: 'Skip intro', exact: true }).tap();
      await page.locator('#rf-splash').waitFor({ state: 'hidden' });
      const dismiss = page.locator(action('dismiss-winter'));
      if (await dismiss.isVisible()) await dismiss.tap();
      await verifyTheme(page, theme);
      await capture(page, label, 'home');
      await verifyTouchGameplay(page, label, chart);
      await verifyPracticeAndOptions(page, label);
      await verifySeasonalOverlays(page, label, build === 'lite');
      assert.deepEqual(errors, []);
      console.log(`PASS Chromium ${label} ${viewport.width}×${viewport.height}, chord and hold, touch cancel, resume and retry, Options, Practice, ${build === 'lite' ? 'Lite notice' : 'seven event tabs and dialogue'}, RF-USP import, Profile and Postcard PNG`);
    } finally {
      await context.close();
    }
  }
}

async function verifyColdStart(browser, build, url) {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce', offline: build !== 'web',
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByText('Click the logo to start').waitFor();
    const metrics = await page.evaluate(() => ({
      readyMs: Math.round(performance.now()),
      firstContentfulPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
    }));
    await page.getByRole('button', { name: 'Skip intro' }).tap();
    await page.locator('#rf-splash').waitFor({ state: 'hidden' });
    if (build !== 'lite') await page.locator(action('dismiss-winter')).tap();
    await page.locator('.osu-screen-home').waitFor();
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ build, browser: browser.version(), viewport: '360x800', cpuThrottle: 4, ...metrics }));
  } finally {
    await context.close();
  }
}

(async () => {
  const { createDemoCharts } = await import('../src/core.js');
  const chart = createDemoCharts().find(entry => entry.chart.metadata.difficulty === 'normal').chart;
  await mkdir(screenshots, { recursive: true });
  const browser = await chromium.launch();
  try {
    const build = edition === 'Lite' ? 'lite' : 'standalone';
    const builds = process.argv[2] ? { web: process.argv[2], [build]: standalone } : { [build]: standalone };
    for (const [build, url] of Object.entries(builds)) {
      if (process.env.RF_VERIFY_STARTUP === '1') await verifyColdStart(browser, build, url);
      else await run(browser, build, url, chart);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
