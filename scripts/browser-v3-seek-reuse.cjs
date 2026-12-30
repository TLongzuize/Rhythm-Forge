// Integration probe on the checked A/B companion, using its real generators.
// Launch a second loader programmatically, without adding a player rating.
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { firefox } = require('playwright-core');

async function check() {
  const browser = await firefox.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1140, height: 790 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(resolve(process.argv[2])).href);
    await page.locator('#ab-file').setInputFiles('public/winter/volatile-reaction.mp3');
    await page.locator('#ab-level').selectOption('hard');
    await page.locator('#ab-generate').click();
    await page.locator('#ab-trial').waitFor({ timeout: 90000 });
    for (const slot of ['A', 'B']) {
      await page.locator('#ab-' + slot).click();
      await page.locator('#game-canvas').waitFor({ timeout: 20000 });
      await page.waitForFunction(() => !audio.paused && audio.currentTime > 20.1);
      const v3 = await page.evaluate(() => game.chart.generator.engine === 'rf-v3');
      await page.locator('[data-action="pause-game"]').click();
      await page.locator('.pause-overlay [data-action="exit-game"]').click();
      await page.locator('#rf-ab').waitFor();
      if (!v3) continue;
      const result = await page.evaluate(async () => {
        const previous = audio.currentSrc, original = state.audioSrc;
        const chart = state.chart, project = state.project;
        const start = () => startGame(chart, true, null, { focusBounds: { start: 20000, end: 44000 } });
        const temporary = previous !== original && previous === correctedV3Url;
        start();
        const reused = !state.loader.preparing && audio.src === previous;
        clearLoader();
        loadProjectChart(project, chart);
        const expired = !correctedV3Url && !correctedV3Source &&
          await fetch(previous).then(() => false, () => true);
        start();
        const controller = state.loader.preparing;
        clearLoader();
        await new Promise(resolve => setTimeout(resolve, 50));
        const cancelled = controller?.signal.aborted && !correctedV3Url && audio.src === state.audioSrc;
        return { temporary, reused, expired, cancelled };
      });
      console.log(result);
      assert.deepEqual(result, { temporary: true, reused: true, expired: true, cancelled: true });
      assert.deepEqual(errors, []);
      console.log('PASS Firefox Linux V3 source reuse, replacement and cancellation');
      return;
    }
    assert.fail('Missing V3 trial');
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
