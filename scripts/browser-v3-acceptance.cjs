// Run with the workflow's playwright-core, a served build and the benchmark WAV.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { performance } = require('node:perf_hooks');
const [engine, url, wav, mode] = process.argv.slice(2);
const playwright = require('playwright-core');

async function savedCharts(page, name = 'Signal-Shift.wav') {
  return page.evaluate(async audioName => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('rhythm-forge-usp1');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const projects = await new Promise((resolve, reject) => {
        const request = db.transaction('projects').objectStore('projects').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return projects.find(p => p.audioName === audioName)?.charts;
    } finally { db.close(); }
  }, name);
}

async function run() {
  // A temporary profile exercises disk-backed IndexedDB, including WebKit Blob writes.
  const context = await playwright[engine].launchPersistentContext('', {
    viewport: {width: 1280, height: 800}, reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  const action = name => page.locator('[data-action="' + name + '"]:visible').first();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => {
    if (event.type() === 'error' && event.text().includes('Rhythm Forge startup recovery'))
      console.error(event.text());
  });
  page.setDefaultTimeout(20000);
  async function enter() {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('button', {name:'Skip intro'}).click();
    await page.locator('#rf-splash').waitFor({state:'detached'});
    if (await action('dismiss-winter').isVisible()) await action('dismiss-winter').click();
  }
  async function load(file) {
    await page.locator('[data-action="choose-audio"] input').first().setInputFiles(file);
    await page.locator('.source-details').filter({hasText: file.name || 'Signal-Shift.wav'}).waitFor();
  }
  async function generate() {
    await action('analyze').click();
    await page.locator('.gen-row, .inline-error').first().waitFor();
    const error = page.locator('.inline-error');
    if (await error.count()) throw Error(await error.innerText());
    assert.equal(await page.locator('.gen-row').count(), 4);
  }
  try {
    await enter();
    await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
    assert.equal(await page.locator('[data-engine="v2"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-engine="v3"]').click();
    const audio = readFileSync(resolve(wav));
    const silent = Buffer.from(audio);
    silent.fill(0, silent.indexOf('data') + 8);
    for (const [name, buffer] of [['corrupt.wav', Buffer.from('not audio')], ['silence.wav', silent]]) {
      await load({name, mimeType:'audio/wav', buffer});
      await action('analyze').click();
      await page.locator('.inline-error, .gen-row').first().waitFor();
      console.log(name, await page.locator('.inline-error, .gen-row').allTextContents());
      assert.equal(await page.locator('.gen-row').count(), 0);
      assert.match(await page.locator('.inline-error').innerText(), /audio|decode|silent|attack/i);
    }
    await load(resolve(wav));
    await page.evaluate(() => {
      window.progressSamples = [];
      new MutationObserver(() => {
        const label = document.querySelector('.progress-label strong');
        if (label) window.progressSamples.push(parseInt(label.textContent, 10));
      }).observe(document.body, {childList:true, subtree:true});
    });
    const start = performance.now();
    await generate();
    const original = await savedCharts(page);
    assert.equal(original.length, 4);
    for (const chart of original) {
      assert.equal(chart.generator.engine, 'rf-v3');
      assert.equal(chart.generator.compositionRevision, 'clarity-2');
      assert.equal(chart.generator.generationOptions.densityScale, 1);
      assert.ok(chart.notes.length);
    }
    const progress = await page.evaluate(() => [...new Set(window.progressSamples)]);
    console.log('x1 ms', Math.round(performance.now() - start), 'progress', progress);
    assert.ok(progress.some(p => p > 0 && p < 100));
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const progress = document.querySelector('.progress-label strong');
        if (progress && parseInt(progress.textContent, 10) >= 20) {
          observer.disconnect();
          document.querySelector('[data-action="cancel-analysis"]').click();
          window.cancelledAt = progress.textContent;
        }
      });
      observer.observe(document.body, {childList:true, subtree:true});
      document.querySelector('[data-action="analyze"]').click();
    });
    await page.waitForFunction(() => window.cancelledAt);
    console.log('cancelled at', await page.evaluate(() => window.cancelledAt));
    await page.locator('.gen-row').first().waitFor();
    assert.deepEqual(await savedCharts(page), original);
    if (mode === 'batch') {
      for (const count of [10, 100]) {
        const begin = performance.now();
        for (let i = 0; i < count; i++) {
          await generate();
          const charts = await savedCharts(page);
          assert.deepEqual(charts.map(c => c.notes), original.map(c => c.notes));
        }
        console.log('warm x' + count, Math.round(performance.now() - begin), 'ms');
      }
    }
    await action('gen-adv').click();
    const density = page.locator('[data-field="density"]');
    for (const value of [0.55, 1.45, 1]) {
      await density.fill(String(value));
      assert.equal(await page.locator('#density-value').innerText(), value.toFixed(2) + '×');
      await generate();
      const changed = await savedCharts(page);
      assert.deepEqual(changed.map(c => c.metadata.difficulty), original.map(c => c.metadata.difficulty));
      assert.ok(changed.every(c => c.generator.generationOptions.densityScale === value));
      if (value === 0.55) assert.ok(changed[0].notes.length < original[0].notes.length);
    }
    console.log('PASS density and restoration');
    // Scale the original PCM16 fixture without changing its timing or header.
    const quiet = Buffer.from(audio);
    assert.equal(quiet.readUInt16LE(quiet.indexOf('fmt ') + 22), 16);
    for (let i = quiet.indexOf('data') + 8; i < quiet.length; i += 2)
      quiet.writeInt16LE(Math.round(quiet.readInt16LE(i) / 20), i);
    await load({name:'Low-Level.wav', mimeType:'audio/wav', buffer:quiet});
    await generate();
    const soft = await savedCharts(page, 'Low-Level.wav');
    assert.equal(soft.length, 4);
    assert.ok(soft.every(c => c.generator.analysisGain > 1 && c.notes.length));
    console.log('PASS quiet source switch', soft[0].generator.analysisGain);
    // Test switching to pack content and back without losing either
    // generated project. The separate pack startup gate stays unchanged.
    if (mode === 'with-pack') {
      const { packs, install, openScreen, sample } = require('./browser-v050-packs.cjs');
      await packs(page);
      await install(page, sample, 'Install pack');
      await openScreen(page, 'library');
      await page.locator('.lz-card').filter({ hasText: 'First Signal' }).click();
      await page.getByRole('button', { name: 'Play', exact: true }).first().click();
      await action('loader-start').click();
      await page.locator('#game-canvas').waitFor();
      if (await action('resume-audio').isVisible()) await action('resume-audio').click();
      await page.waitForFunction(() => document.querySelector('#global-audio')?.currentTime > 0.6);
      await action('exit-game').click();
      assert.deepEqual(await savedCharts(page, 'Low-Level.wav'), soft);
      assert.deepEqual(await savedCharts(page), original);
      console.log('PASS First Signal after V3 generation, both projects intact');
    }
    await enter();
    const restored = await savedCharts(page);
    assert.deepEqual(restored.map(c => c.notes), original.map(c => c.notes));
    await page.locator('.lz-top [data-screen="library"]:visible').first().click();
    await page.locator('.lz-card').filter({hasText:'Signal-Shift'}).first().click();
    await page.getByRole('button', {name:'Play',exact:true}).first().click();
    await action('loader-start').click();
    await page.locator('#game-canvas').waitFor();
    if (await action('resume-audio').isVisible()) await action('resume-audio').click();
    if (mode === 'stall') {
      // Keep the real draw and judgement loops running. Freeze only the
      // media position they can read, then seek the player back to it.
      await page.waitForFunction(() => document.querySelector('#global-audio').currentTime > 0.08);
      const sample = await page.evaluate(async () => {
        const media = document.querySelector('#global-audio');
        const position = media.currentTime;
        const verdict = () => document.querySelector('#last-judgement').textContent;
        const before = verdict();
        let reads = 0;
        Object.defineProperty(media, 'currentTime', {
          configurable: true, get() { reads++; return position; }
        });
        try {
          await new Promise(resolve => setTimeout(resolve, 1250));
          return {position, reads, before, after: verdict(), paused: media.paused};
        } finally {
          delete media.currentTime;
          media.currentTime = position;
        }
      });
      console.log('Simulated stalled media clock', sample);
      assert.ok(sample.position < 0.45 && sample.reads >= 5 && !sample.paused);
      assert.equal(sample.before, 'READY');
      assert.equal(sample.after, 'READY');
    }
    await page.waitForFunction(() => document.querySelector('#global-audio').currentTime > 0.60);
    for (const key of ['d','f','j','k']) await page.keyboard.press(key);
    // Compare after the last release before the 3.5–5.1 s rest. At 1 s
    // input can still be in flight and a miss may not yet have been judged.
    const snapshot = async () => {
      await page.waitForFunction(() => document.querySelector('#global-audio').currentTime >= 4.2);
      return page.evaluate(() => ({
        score: document.querySelector('#hud-score').innerText,
        accuracy: document.querySelector('#hud-accuracy').innerText
      }));
    };
    const firstScore = await snapshot();
    assert.ok(Number(firstScore.score.replaceAll(',', '')) > 0);
    await page.getByRole('button', {name:'Watch replay', exact:true}).click({timeout:40000});
    await action('loader-start').click();
    await page.locator('#game-canvas').waitFor();
    await page.locator('#spectator-position').waitFor({state:'attached'});
    if (await action('resume-audio').isVisible()) await action('resume-audio').click();
    assert.deepEqual(await snapshot(), firstScore);
    console.log('Score and accuracy matched in the first rest', firstScore);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, url, 'V2 default, V3 generation, cancel, save, reload, keyboard play and replay');
  } catch (error) {
    console.error(errors, (await page.locator('body').innerText({timeout:1000}).catch(()=>'Page unavailable')).slice(0,750));
    throw error;
  } finally { await context.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
