// Point this at a locally generated Review.html and the owner's matching WAV.
const playwright = require('playwright-core');
const assert = require('node:assert/strict');
const [engine, url, wav, mode] = process.argv.slice(2);
async function run() {
  const browser = await playwright[engine].launch();
  const phone = mode === 'mobile';
  try {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      reducedMotion: 'reduce',
    });
    const errors = [],
      external = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && r.url() !== url) external.push(r.url().slice(0, 120));
    });
    page.setDefaultTimeout(20000);
    await page.goto(url);
    const input = page.locator('#audio');
    await input.setInputFiles({ name: 'wrong.wav', mimeType: 'audio/wav', buffer: Buffer.from('invalid') });
    await page.locator('#state').filter({ hasText: 'không khớp' }).waitFor();
    assert.equal(await page.locator('section button:disabled').count(), 4);
    await input.setInputFiles(wav);
    await page.locator('#state').filter({ hasText: 'Đã xác nhận' }).waitFor();
    const extra = await page.locator('section button').count() === 8;
    for (const [i, side] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
      [2, 0],
      [2, 1],
      ...(extra ? [[3,1],[3,0]] : []),
    ]) {
      await page
        .locator('section button')
        .nth(i * 2 + side)
        .click();
      const f = page.frameLocator('iframe');
      await f.locator('[data-action=loader-start], #game-canvas').first().waitFor();
      if (await f.locator('[data-action=loader-start]').isVisible())
        await f.locator('[data-action=loader-start]').click();
      await f.locator('#game-canvas').waitFor();
      if (await f.locator('[data-action=resume-audio]').isVisible())
        await f.locator('[data-action=resume-audio]').click();
      const frame = page.frames()[1];
      await frame.waitForFunction(() => document.querySelector('#global-audio')?.currentTime > 0.5);
      const duration = await frame.locator('#global-audio').evaluate((el) => el.duration);
      assert(Math.abs(duration - (i===1 || i===2 ? 22.2 : 24)) < 0.01);
      if (await page.locator('#mark').count()) {
        const markers = page.locator('#marks');
        const before = await markers.textContent();
        if (side) await page.locator('#mark').click();
        else await page.keyboard.press('m');
        await page.locator('#mark').filter({hasText:'✓'}).waitFor();
        const mark = (await markers.textContent()).slice(before.length);
        assert(mark.startsWith('Cặp ' + (i + 1) + ' · ' + 'AB'[side] + ' · ' + (i===1 || i===2 ? '3:' : '0:')), mark);
        assert.match(mark, /[0-5]\d\.\d{2}\n$/);
      }
      console.log('PASS', engine, i + 1, 'AB'[side], duration);
      await page.locator('#back').click();
      await page.locator('iframe').waitFor({ state: 'detached' });
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
