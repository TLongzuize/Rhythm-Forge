// A late resolution or rejection of the splash audio unlock must not reset
// the selected source. Delay only this promise. Gameplay uses native audio.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { basename, resolve } = require('node:path');
const [url, file] = process.argv.slice(2);
async function run() {
  const browser = await chromium.launch();
  try {
    for (const reject of [false, true]) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          if (this.id !== 'global-audio' || window.settlePrime) return play.call(this);
          window.primeSource = this.src;
          return new Promise((resolve, reject) => {
            window.settlePrime = (failed) =>
              failed ? reject(new DOMException('Not allowed', 'NotAllowedError')) : resolve();
          });
        };
      });
      await page.goto(url);
      await page.getByRole('button', { name: 'Skip intro' }).click();
      await page.locator('#rf-splash').waitFor({ state: 'detached' });
      await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
      await page.locator('[data-engine="v3"]').click();
      await page.locator('[data-action="choose-audio"] input').first().setInputFiles(resolve(file));
      await page
        .locator('.source-details')
        .filter({ hasText: basename(file) })
        .waitFor();
      await page.locator('[data-action="analyze"]').click();
      await page.locator('.gen-row').nth(3).waitFor();
      await page.locator('[data-action="open-project"]').click();
      await page.locator('[data-action="preview-chart"]').click();
      await page.locator('[data-action="loader-start"]').click();
      await page.locator('#game-canvas').waitFor();
      await page.waitForFunction(() => document.querySelector('#global-audio').currentTime > 0.5);
      const observed = await page.evaluate(async (failed) => {
        const a = document.querySelector('#global-audio');
        const src = a.src,
          before = a.currentTime;
        window.settlePrime(failed);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        return {
          same: a.src === src,
          different: src !== window.primeSource,
          playing: !a.paused && !a.muted,
          before,
        };
      }, reject);
      assert(observed.different && observed.same && observed.playing, JSON.stringify(observed));
      await page.waitForFunction(
        (t) => document.querySelector('#global-audio').currentTime > t + 0.25,
        observed.before
      );
      assert.deepEqual(errors, []);
      console.log('PASS gameplay after late unlock', reject ? 'rejection' : 'resolution');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
