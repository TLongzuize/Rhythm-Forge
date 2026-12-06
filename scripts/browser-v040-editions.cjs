const assert = require('node:assert/strict');
const { openSeason } = require('./browser-seasonal-navigation.cjs');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright-core');
const { version } = require('../package.json');

const packages = resolve(process.env.RF_VERIFY_ARTIFACT_DIR || 'artifacts/v' + version);
const basename = process.env.RF_VERIFY_BASENAME || `Rhythm-Forge-v${version}-WINTER-FORGE-2026`;
const password = 'Edition round trip 2026';
const nav = name => `.lz-top [data-screen="${name}"]`;
const action = name => `[data-action="${name}"]`;
const saveForm = name => `[data-save-form="${name}"]`;
const web = process.env.RF_VERIFY_WEB_URL || 'http://127.0.0.1:8765/';
const launcher = caption => ({ name: caption, exact: true });

function artifact(edition) {
  return pathToFileURL(resolve(packages, `${basename}-${edition}.html`)).href;
}

async function open(browser, backend, edition) {
  const context = await browser.newContext({
    locale: 'en-US', hasTouch: true, viewport: { width: 390, height: 844 },
    acceptDownloads: true, reducedMotion: 'reduce', offline: edition !== 'Web' && backend !== 'webkit',
  });
  const errors = [], requests = [];
  if (edition !== 'Web') {
    await context.route(/^https?:/, route => {
      requests.push(route.request().url());
      return route.abort();
    });
  }
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(edition === 'Web' ? web : artifact(edition), { waitUntil: 'domcontentloaded' });
  await page.getByText('Click the logo to start').waitFor();
  await page.getByRole('button', launcher('Skip intro')).click();
  await page.locator('#rf-splash').waitFor({ state: 'hidden' });
  if (await page.locator(action('dismiss-winter')).isVisible()) await page.locator(action('dismiss-winter')).click();
  assert.equal(await page.locator('meta[name="rhythm-forge-edition"]').getAttribute('content'), edition.toLowerCase());
  await openSeason(page,'winter');
  if (edition === 'Lite') {
    await page.getByText(/You're playing Rhythm Forge Lite Edition/).waitFor();
    assert.equal(await page.locator('.winter-map, [data-action="winter-play"], script[id^="rf-asset-"]').count(), 0);
  } else {
    await page.locator('.winter-map').waitFor();
    await page.locator('.winter-map').evaluate(async node => {
      const asset = getComputedStyle(node).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
      if (!asset) throw Error('Campaign artwork is missing');
      const image = new Image();
      image.src = asset;
      await image.decode();
    });
  }
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  return { context, page, errors, requests, edition };
}

async function saves(page) {
  await page.locator(nav('profile')).click();
  await page.getByRole('button', launcher('Save manager')).click();
}

async function importSave(page, data, mode, encrypted = true) {
  await page.locator('[data-save-file]').setInputFiles({
    name: 'edition-test.rfsave', mimeType: 'application/octet-stream', buffer: data,
  });
  if (encrypted) await page.locator(saveForm('inspect') + ' [name=password]').fill(password);
  await page.getByRole('button', launcher('Validate and preview')).click();
  await page.getByRole('heading', launcher('Import preview and integrity report')).waitFor();
  await page.getByRole('button', launcher(mode === 'merge' ? 'Merge into local account' : 'Import account')).click();
  await page.getByText(mode === 'merge' ? 'Merge saved to the local account.' : 'Account imported and saved locally.', { exact: true }).waitFor();
}

async function exportSave(page, includeMedia = false) {
  const form = page.locator(saveForm('export'));
  await form.locator('[name=saveType]').selectOption('full');
  if (includeMedia) await form.locator('[name=includeMedia]').check();
  await form.locator('[name=password]').fill(password);
  await form.locator('[name=confirmation]').fill(password);
  const [download] = await Promise.all([
    page.waitForEvent('download'), form.getByRole('button', launcher('Export save')).click(),
  ]);
  return readFile(await download.path());
}

async function timeMachine(page) {
  const checkpoint = page.locator(saveForm('checkpoint'));
  await checkpoint.locator('[name=label]').fill('Lite seasonal checkpoint');
  await checkpoint.getByRole('button', launcher('Create checkpoint')).click();
  const entry = page.locator('.save-checkpoints li').filter({ hasText: 'Lite seasonal checkpoint' });
  await entry.waitFor();
  await page.locator(nav('profile')).click();
  const update = page.locator('[data-account-form=update]');
  await update.locator('[name=displayName]').fill('Edited in Lite');
  await update.getByRole('button', launcher('Save profile')).click();
  await page.getByRole('heading', launcher('Edited in Lite')).waitFor();
  await page.getByRole('button', launcher('Save manager')).click();
  await entry.getByRole('button', launcher('Restore')).click();
  await page.getByRole('dialog').getByRole('button', launcher('Restore checkpoint')).click();
  await page.getByText('Checkpoint restored.', { exact: true }).waitFor();
}

async function intro(page) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator(nav('settings')).click();
  await page.locator('select[data-setting="theme"]').selectOption('winter-forge');
  await page.locator(nav('home')).click();
  await page.locator(nav('home')).click();
  const splash = page.locator('#rf-splash');
  await page.locator('#rf-splash-logo').press('Enter');
  await splash.locator('.rf-intro-orbit').evaluate(orbit => {
    if (getComputedStyle(orbit).animationName !== 'rf-intro-etch') throw Error('Intro animation did not start');
  });
  const skip = page.getByRole('button', launcher('Skip intro'));
  await skip.click();
  await page.locator('#rf-splash.rf-intro-leaving').waitFor();
  assert.equal(await splash.evaluate(node => getComputedStyle(node).transitionDuration), '0.28s');
  await splash.waitFor({ state: 'detached' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator(nav('home')).click();
  await page.locator('#rf-splash-logo').press('Enter');
  assert.equal(await page.locator('#rf-splash.rf-intro-play').count(), 0);
  await splash.waitFor({ state: 'detached' });
}

async function generators(page) {
  const audio = await readFile(resolve('public/audio/forge-demo.wav'));
  for (const engine of ['v1', 'v2', 'v3']) {
    const title = `Edition fixture ${engine}`;
    const picker = page.waitForEvent('filechooser');
    await page.locator('.lz-strip [data-action=choose-audio]').click();
    await (await picker).setFiles({ name: title + '.wav', mimeType: 'audio/wav', buffer: audio });
    await page.locator(`[data-engine=${engine}]`).click();
    await page.locator(action('analyze')).click();
    await page.locator('.generator-page [data-screen=tasks]').click();
    const job = page.locator('.generation-task').filter({ hasText: title });
    await job.locator('strong').filter({ hasText: /completed|failed/ }).waitFor({ timeout: 90000 });
    assert.equal(await job.getAttribute('data-stage'), 'completed', await job.textContent());
    await job.getByRole('button', launcher('Open song')).click();
    await page.locator(nav('home')).click();
  }
}

async function gameplay(page, chart, share) {
  await page.locator(nav('library')).click();
  await page.getByRole('button', launcher('Quick demo')).click();
  await page.locator(action('loader-start')).click();
  await page.locator('#game-canvas').waitFor();
  const allow = page.locator(action('resume-audio'));
  if (await allow.isVisible()) await allow.click();
  await page.waitForFunction(() => {
    const audio = document.querySelector('#global-audio');
    return audio && !audio.paused && audio.currentTime > .1;
  });
  if (!share) {
    await page.locator('.play-topline').locator(action('pause-game')).click();
    await page.locator('.pause-overlay').locator(action('exit-game')).click();
    return;
  }
  await page.evaluate(notes => new Promise((resolve, reject) => {
    const keys = ['d', 'f', 'j', 'k'];
    const audio = document.querySelector('#global-audio');
    const events = notes.flatMap(note => [
      { key: keys[note.lane], type: 'keydown', ms: note.timeMs },
      { key: keys[note.lane], type: 'keyup', ms: note.endTimeMs ? note.endTimeMs - 30 : note.timeMs + 20 },
    ]).sort((a, b) => a.ms - b.ms);
    const deadline = setTimeout(() => reject(Error('Demo did not reach Results')), 35000);
    let cursor = 0;
    function step() {
      while (events[cursor]?.ms <= audio.currentTime * 1000) {
        const { key, type } = events[cursor++];
        document.dispatchEvent(new KeyboardEvent(type, { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
      }
      if (document.querySelector('.osu-results')) {
        clearTimeout(deadline);
        resolve();
      } else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }), chart.notes);
  assert.ok(Number((await page.locator('.osu-res-score strong').textContent()).replace(/\D/g, '')) > 0);
  await page.getByRole('heading', launcher('Post-play insights')).waitFor();
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', launcher('Share performance')).click(),
  ]);
  assert.equal(download.suggestedFilename(), 'rhythm-forge-performance.png');
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 630]);
  await page.locator('.results-actions').getByRole('button', launcher('Song select')).click();
}

async function verifyOfflineWeb(instance) {
  const { context, page } = instance;
  await page.locator(nav('profile')).click();
  await page.getByRole('button', launcher('Versions')).click();
  await page.getByRole('button', launcher('Store this Web build offline')).click();
  await page.getByText('This Web build is available offline in this browser.', { exact: true }).waitFor({ timeout: 60000 });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', launcher('Skip intro')).click();
    await page.locator('#rf-splash').waitFor({ state: 'hidden' });
    const welcome = page.locator(action('dismiss-winter'));
    if (await welcome.isVisible()) await welcome.click();
    await openSeason(page,'winter');
    await page.locator('.winter-map').waitFor();
    assert.ok(await page.evaluate(async () => {
      const response = await fetch('./public/winter/jingle-bells.mp3', { headers: { Range: 'bytes=0-31' } });
      return response.status === 206 && (await response.arrayBuffer()).byteLength === 32;
    }));
  } finally {
    await context.setOffline(false);
  }
}

function verifyPreservation(baseline, backup) {
  const before = baseline.modules, after = backup.modules;
  assert.deepEqual(after.seasonal, before.seasonal);
  assert.deepEqual(after.profile.data.winterEquipped, before.profile.data.winterEquipped);
  assert.equal(after.profile.data.displayName, before.profile.data.displayName);
  for (const module of ['ledger', 'plays']) {
    const saved = new Map(after[module].data.map(item => [item.id, item]));
    for (const original of before[module].data) assert.deepEqual(saved.get(original.id), original, original.id);
  }
}

async function verify(backend, demo, decode, inspect, chart) {
  const browser = await playwright[backend].launch();
  try {
    const full = await open(browser, backend, 'Full');
    await gameplay(full.page, chart, false);
    await saves(full.page);
    await importSave(full.page, demo, 'import', false);
    const original = await exportSave(full.page);
    const baseline = await decode(original, { password });
    assert.equal((await inspect(original)).encrypted, true);
    assert.ok(baseline.modules.seasonal.data['winter-forge-2026'].completedAt);
    assert.ok(baseline.modules.ledger.data.some(row => row.resource === 'aurora-shards'));
    assert.ok(baseline.modules.ledger.data.some(row => row.resource === 'winter-xp'));
    assert.ok(baseline.modules.ledger.data.some(row => row.type === 'unlock' && row.sourceId === 'achievement:winter-finale'));
    assert.ok(Object.keys(baseline.modules.profile.data.winterEquipped).length);
    const lite = await open(browser, backend, 'Lite');
    await gameplay(lite.page, chart, backend === 'chromium');
    await saves(lite.page);
    await importSave(lite.page, original, 'import');
    await importSave(lite.page, original, 'merge');
    await timeMachine(lite.page);
    const carried = await exportSave(lite.page);
    assert.equal((await inspect(carried)).encrypted, true);
    verifyPreservation(baseline, await decode(carried, { password }));
    await importSave(full.page, carried, 'merge');
    verifyPreservation(baseline, await decode(await exportSave(full.page), { password }));
    const webEdition = await open(browser, backend, 'Web');
    await gameplay(webEdition.page, chart, false);
    await saves(webEdition.page);
    await importSave(webEdition.page, carried, 'import');
    verifyPreservation(baseline, await decode(await exportSave(webEdition.page), { password }));
    if (backend === 'chromium' && process.env.RF_VERIFY_WEB_OFFLINE === '1') {
      await verifyOfflineWeb(webEdition);
      console.log('PASS Chromium Web opt-in offline cache, reload and partial soundtrack read at ' + web);
    }
    for (const instance of [full, lite, webEdition]) {
      assert.deepEqual(instance.errors, [], instance.edition);
      assert.deepEqual(instance.requests, [], instance.edition);
    }
    console.log(`PASS ${backend} ${browser.version()} Web/Full/Lite mobile layout, demo and campaign availability; encrypted Full → Lite → Full → Web transfer, merge and Lite Time Machine; no standalone HTTP requests`);
    if (backend === 'chromium') {
      console.log('PASS Chromium Lite Share Performance: real demo playback and 1200×630 offline PNG');
      await intro(lite.page);
      await generators(lite.page);
      await saves(lite.page);
      const mediaBackup = await exportSave(lite.page, true);
      const media = await decode(mediaBackup, { password });
      const generated = media.modules.projects.data.filter(project => project.title.startsWith('Edition fixture v'));
      assert.equal(generated.length, 3);
      assert.ok(generated.every(project => project.charts.length === 4 && project.audioAsset?.sha256));
      await importSave(full.page, mediaBackup, 'merge');
      const restored = await decode(await exportSave(full.page, true), { password });
      verifyPreservation(baseline, restored);
      for (const project of generated) assert.deepEqual(restored.modules.projects.data.find(item => item.id === project.id), project);
      assert.deepEqual(lite.requests, []);
      assert.deepEqual(lite.errors, []);
      console.log('PASS Chromium Lite: animated and reduced-motion intro, local WAV generated with V1/V2/V3, and encrypted projects with media restored to Full');
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  const { createDemoCharts } = await import('../src/core.js');
  const { decodeRfSave, encodeRfSave, inspectRfSave } = await import('../src/rf-save.js');
  const fixture = await decodeRfSave(await readFile(resolve(__dirname, '../tests/fixtures/v040-winter-completed.rfsave')));
  const passport = fixture.modules.seasonal.data['winter-forge-2026'];
  assert.ok(passport.stages['aurora-symphony'].cleared);
  fixture.modules.ledger.data.push({
    id: 'unlock:achievement:winter-finale', sourceId: 'achievement:winter-finale', rewardId: 'winter-finale',
    accountId: fixture.modules.identity.data.id, resource: 'unlock', type: 'unlock',
    amount: 1, epoch: 0, version: 'forge-xp-1', timestamp: passport.completedAt,
  });
  const demo = Buffer.from(await (await encodeRfSave(fixture)).arrayBuffer());
  const chart = createDemoCharts().find(entry => entry.chart.metadata.difficulty === 'normal').chart;
  for (const backend of process.argv.slice(2)) await verify(backend, demo, decodeRfSave, inspectRfSave, chart);
})().catch(error => { console.error(error); process.exitCode = 1; });
