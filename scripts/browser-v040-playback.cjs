const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium, firefox, webkit } = require('playwright-core');

const artifact = process.argv[2];
const mode = process.argv[3];
const engines = { chromium, firefox, webkit };
const action = name => `[data-action="${name}"]`;

async function run(engine) {
  const browser = await engines[engine].launch();
  try {
    const context = await browser.newContext({ offline: engine !== 'webkit', viewport: { width: 390, height: 844 } });
    if (engine === 'webkit') await context.route(/^https?:/, route => route.abort());
    await context.addInitScript(({ viewportOnly }) => {
      // Headless WebKit can stop delivering keyboard actions while its native
      // fullscreen transition runs. Exercise responsive gameplay in its viewport.
      if (viewportOnly) Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
      localStorage.setItem('rf-settings', JSON.stringify({ rate: 0.5, noFail: true }));
      const contextPrototype = (window.AudioContext || window.webkitAudioContext)?.prototype;
      const createMediaElementSource = contextPrototype?.createMediaElementSource;
      window.gameAudioConnections = 0;
      if (createMediaElementSource) {
        contextPrototype.createMediaElementSource = function (element) {
          if (element.id === 'global-audio') window.gameAudioConnections++;
          return createMediaElementSource.call(this, element);
        };
      }
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.id === 'global-audio' && window.refuseGameAudio) {
          return Promise.reject(new DOMException('Test audio rejection', 'NotAllowedError'));
        }
        return play.call(this);
      };
    }, { viewportOnly: engine === 'webkit' });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(pathToFileURL(artifact).href);
    await page.locator('#rf-splash-logo').click();
    await page.locator('#rf-splash').waitFor({ state: 'hidden' });
    const welcome = page.locator(action('dismiss-winter'));
    if (await welcome.isVisible()) await welcome.click();
    await page.locator('.lz-modes [data-screen="library"]').click();
    await page.getByRole('button', { name: 'Quick demo' }).click();
    await page.locator(action('loader-start')).click();
    await page.locator('#game-canvas').waitFor();
    await page.waitForFunction(() => !document.getElementById('global-audio').paused, null, { timeout: 15000 });
    const canvas = await page.locator('#game-canvas').elementHandle();
    const audio = () => page.locator('#global-audio').evaluate(element => ({
      time: element.currentTime,
      paused: element.paused,
      rate: element.playbackRate,
      src: element.src,
    }));
    const score = () => page.locator('#hud-score').textContent();

    const { createDemoCharts } = await import('../src/core.js');
    const chart = createDemoCharts().find(result => result.chart.metadata.difficulty === 'normal').chart;
    const hold = chart.notes.find(note => note.type === 'hold');
    const laneKey = ['d', 'f', 'j', 'k'][hold.lane];
    // Play into the hold. Setting currentTime here can leave WebKit seeking
    // while the test clicks Pause, which exercises a different interaction.
    await page.waitForFunction(time => {
      const playingAudio = document.getElementById('global-audio');
      return !playingAudio.paused && !playingAudio.seeking && playingAudio.currentTime >= time;
    }, hold.timeMs / 1000, { timeout: 15000 });
    await page.keyboard.down(laneKey);
    await page.waitForFunction(() => Number(document.querySelector('#hud-score').textContent.replaceAll(',', '')) > 0);
    await page.locator(action('pause-game')).click();
    await page.locator('.pause-overlay').waitFor();
    if (mode === 'baseline') {
      assert.equal(await canvas.evaluate(element => element.isConnected), false);
      console.log(`PASS ${engine} baseline reproduced a detached playfield on pause`);
      return;
    }
    const frozen = await audio();
    const frozenScore = await score();
    await page.keyboard.up(laneKey);
    assert.equal(frozen.paused, true);
    assert.ok(frozen.time >= hold.timeMs / 1000 && frozen.time < hold.endTimeMs / 1000,
      `expected the Pause click to freeze inside the hold, got ${frozen.time} s`);
    assert.equal(await page.evaluate(() => window.gameAudioConnections), 0,
      'the menu analyser must leave gameplay recordings on the native media path');
    assert.equal(await canvas.evaluate(element => element.isConnected), true);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => innerWidth > innerHeight);
    assert.equal(await canvas.evaluate(element => element.isConnected), true);
    assert.equal(await page.evaluate(() =>
      document.documentElement.scrollHeight <= innerHeight + 2 &&
      document.documentElement.scrollWidth <= innerWidth + 2), true);

    const count = page.locator('#resume-countdown');
    const activate = locator => engine === 'webkit' ? locator.click() : locator.press('Enter');
    await activate(page.locator('.pause-overlay ' + action('resume-game')));
    assert.equal(await count.textContent(), '3');
    await activate(page.locator(action('pause-game')));
    await page.locator('.pause-overlay').waitFor();
    assert.deepEqual(await audio(), frozen);
    assert.equal(await score(), frozenScore);
    await page.evaluate(() => { window.refuseGameAudio = true; });
    await activate(page.locator('.pause-overlay ' + action('resume-game')));
    await page.locator('#resume-audio-error').waitFor({ timeout: 5000 });
    assert.deepEqual(await audio(), frozen);
    assert.equal(await score(), frozenScore);
    await page.evaluate(() => { window.refuseGameAudio = false; });
    await activate(page.locator('.pause-overlay ' + action('resume-game')));
    await page.waitForFunction(() => document.querySelector('#resume-countdown').textContent === '2');
    await page.keyboard.down(laneKey);
    assert.deepEqual(await audio(), frozen);
    const gesture = page.locator('#resume-audio-gesture');
    await gesture.waitFor({ state: 'visible', timeout: 5000 });
    await activate(gesture);
    await page.waitForFunction(() => document.querySelector('#resume-countdown').textContent === 'GO');
    assert.equal(await canvas.evaluate(element => element.isConnected), true);
    assert.equal((await audio()).rate, 0.5);
    const resumed = await audio();
    assert.equal(resumed.paused, false);
    assert.ok(resumed.time - frozen.time < 0.25, 'audio did not resume at its frozen position');
    await page.waitForFunction(end => {
      const audio = document.getElementById('global-audio');
      return audio.currentTime >= end;
    }, hold.endTimeMs / 1000 - 0.02);
    await page.keyboard.up(laneKey);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.locator('.pause-overlay').waitFor();
    assert.deepEqual(pageErrors, []);
    console.log(`PASS ${engine} offline standalone, pause freeze, stable canvas, mid-hold resize, countdown interruption, audio rejection and recovery, 0.5× re-grab, and blur`);
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const engine of process.argv.slice(4)) await run(engine);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
