const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { webkit } = require('playwright-core');

const [candidateRoot, repetitions = '1'] = process.argv.slice(2);
const action = name => `[data-action="${name}"]`;
const nav = screen => `.lz-top [data-screen="${screen}"]`;
const title = 'Seek Resume Test';

async function fixture(root) {
  const { inspectPack, packDigest, slicePackAsset, writePackArchive } = await import('../src/packs/format.js');
  const sample = new Blob([await readFile(resolve(root, 'First-Signal.rfpack'))]);
  const { manifest, entries } = await inspectPack(sample);
  const [song] = manifest.songs;
  const path = song.charts[0].path;
  const chart = new Blob([JSON.stringify({
    schemaVersion: 1, metadata: { audioDurationMs: 24000, bpm: 120, offsetMs: 0, difficultyRating: 2 },
    notes: [
      { id: 'first', lane: 0, timeMs: 8500, type: 'hold', endTimeMs: 10250 },
      { id: 'second', lane: 1, timeMs: 12000, type: 'tap' },
      { id: 'third', lane: 2, timeMs: 16000, type: 'tap' },
    ],
  })]);
  manifest.id = 'forge-qa.seek-resume';
  manifest.name = title;
  song.title = title;
  const chartAsset = manifest.assets.find(asset => asset.path === path);
  chartAsset.size = chart.size;
  chartAsset.sha256 = await packDigest(chart);
  const archive = writePackArchive(manifest, manifest.assets.map(asset =>
    asset.path === path ? chart : slicePackAsset(sample, entries[asset.path])));
  await inspectPack(archive, { gameVersion: '0.5.0' });
  return { name: 'seek-resume.rfpack', mimeType: 'application/vnd.rhythm-forge.pack',
    buffer: Buffer.from(await archive.arrayBuffer()) };
}

async function startRecording(page) {
  await page.locator(action('loader-start')).click();
  await page.locator('#game-canvas').waitFor();
  const unblock = page.locator(action('resume-audio'));
  if (await unblock.isVisible()) await unblock.click();
  await page.waitForFunction(() => {
    const audio = document.getElementById('global-audio');
    return !audio.paused && audio.currentTime > .06;
  });
}

async function openChart(page, html, sample) {
  await page.goto(pathToFileURL(html).href, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Skip intro', exact: true }).click();
  await page.locator('#rf-splash').waitFor({ state: 'hidden' });
  await page.locator(nav('library')).click();
  await page.getByRole('button', { name: 'Content Packs', exact: true }).click();
  await page.locator('[data-pack-file]').setInputFiles(sample);
  await page.getByRole('region', { name: 'Review pack file' }).waitFor();
  await page.getByRole('button', { name: 'Install pack', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.rf-pack-status')?.textContent.includes('is installed.'));
  await page.locator(nav('library')).click();
  await page.locator('#song-source-filter').selectOption('forge-qa.seek-resume');
  const card = page.locator('.lz-card.active').filter({ hasText: title });
  await card.waitFor();
  const project = await card.getAttribute('data-id');
  await page.locator('.lz-foot-bar ' + action('play-project') + `[data-id="${project}"]`).press('Enter');
  await startRecording(page);
}

async function openRecordedReplay(page) {
  await page.waitForFunction(() => document.getElementById('global-audio').currentTime >= 8.5);
  await page.keyboard.down('d');
  await page.waitForFunction(() => Number(document.getElementById('hud-score').textContent.replaceAll(',', '')) > 0);
  await page.waitForFunction(() => document.getElementById('global-audio').currentTime >= 10.24);
  await page.keyboard.up('d');
  await page.locator('.osu-results').waitFor({ timeout: 26000 });
  await page.getByRole('button', { name: 'Watch replay', exact: true }).press('Enter');
  await startRecording(page);
}

async function state(page) {
  return page.evaluate(() => {
    const audio = document.getElementById('global-audio');
    return {
      time: audio.currentTime, paused: audio.paused, seeking: audio.seeking,
      score: document.getElementById('hud-score')?.textContent,
      phase: document.getElementById('rhythm-game')?.dataset.playback,
      events: window.seekResumeEvents,
    };
  });
}

async function exercise(browser, html, sample, scenario) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    await context.route(/^https?:/, route => route.abort());
    await context.addInitScript(() => {
      // The Playwright viewport covers the same playback controls without the
      // native fullscreen transition capturing pointer commands.
      Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
      localStorage.setItem('rf-settings', JSON.stringify({ noFail: true }));
      const events = window.seekResumeEvents = [];
      const capture = (name, audio) => events.push({ name, time: audio.currentTime, seeking: audio.seeking });
      addEventListener('click', event => {
        if (event.target.closest?.('[data-action="pause-game"]')) {
          capture('pause-click', document.getElementById('global-audio'));
        }
      }, true);
      for (const name of ['seeking', 'seeked', 'pause', 'playing']) {
        addEventListener(name, event => {
          if (event.target.id === 'global-audio') capture(name, event.target);
        }, true);
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await openChart(page, html, sample);
    if (scenario === 'replay slider') await openRecordedReplay(page);
    const seek = page.locator(scenario === 'replay slider' ? '#spectator-position' : '#osu-skip.show');
    const pause = page.locator(action('pause-game'));
    const scrubBox = await seek.boundingBox();
    const pauseBox = await pause.boundingBox();
    assert.ok(scrubBox && pauseBox, 'seek and Pause controls must be visible');
    await page.evaluate(() => { window.seekResumeEvents.length = 0; });
    await page.mouse.click(scrubBox.x + scrubBox.width * .45, scrubBox.y + scrubBox.height / 2);
    await page.mouse.click(pauseBox.x + pauseBox.width / 2, pauseBox.y + pauseBox.height / 2);
    const overlay = page.locator('.pause-overlay');
    await overlay.waitFor();
    const suspended = await state(page);
    const atClick = suspended.events.find(event => event.name === 'pause-click');
    assert.ok(atClick, 'the Pause click must reach the page');
    if (!atClick.seeking) return false;
    assert.equal(suspended.phase, 'paused');

    await page.waitForFunction(() => {
      const audio = document.getElementById('global-audio');
      return audio.paused && !audio.seeking && window.seekResumeEvents.some(event => event.name === 'pause');
    });
    // WebKit may briefly report an interpolated position during the native
    // pause event before settling to the decoded seek position.
    await page.waitForTimeout(250);
    const frozen = await state(page);
    const nativePause = frozen.events.findIndex(event => event.name === 'pause');
    const seeked = frozen.events.findIndex(event => event.name === 'seeked');
    assert.ok(seeked >= 0 && nativePause > seeked, JSON.stringify(frozen.events));
    assert.equal(frozen.events[nativePause].seeking, false);
    assert.ok(Math.abs(frozen.time - atClick.time) < .15, 'the native pause must preserve the seek destination');
    await page.waitForTimeout(180);
    const still = await state(page);
    assert.equal(still.paused, true);
    assert.equal(still.time, frozen.time);
    assert.equal(still.score, suspended.score);
    await overlay.locator(action('resume-game')).click();
    await page.waitForFunction(position => {
      const audio = document.getElementById('global-audio');
      return !audio.paused && audio.currentTime > position + .055;
    }, frozen.time, { timeout: 7500 });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ outcome: 'PASS', scenario, edition: 'Lite', engine: `WebKit ${browser.version()}`,
      pausedDuringSeek: atClick.seeking, frozenPosition: frozen.time, resumedPosition: (await state(page)).time }));
    return true;
  } finally {
    await context.close();
  }
}

(async () => {
  assert.ok(candidateRoot, 'Usage: node scripts/browser-v050-seek-resume.cjs <extracted candidate directory> [repetitions]');
  const count = Number(repetitions);
  assert.ok(Number.isSafeInteger(count) && count > 0 && count <= 10, 'repetitions must be between 1 and 10');
  const html = resolve(candidateRoot, 'Rhythm-Forge-v0.5.0-FORGE-UNIVERSE-Lite.html');
  console.log(JSON.stringify({ edition: 'Lite', sha256: createHash('sha256').update(await readFile(html)).digest('hex') }));
  const sample = await fixture(candidateRoot);
  for (const scenario of ['intro Skip', 'replay slider']) {
    let checked = 0;
    for (let attempt = 1; checked < count && attempt <= count + 3; attempt++) {
      const browser = await webkit.launch();
      try {
        if (await exercise(browser, html, sample, scenario)) checked++;
        else console.log(`RETRY ${scenario}: seek settled before the Pause click`);
      } finally {
        await browser.close();
      }
    }
    assert.equal(checked, count, scenario + ': count only pauses that overlapped the seek');
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
