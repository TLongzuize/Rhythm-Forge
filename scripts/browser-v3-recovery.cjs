// Point this at a locally generated Review.html and the owner's matching WAV.
const playwright = require('playwright-core');
const assert = require('node:assert/strict');
const [engine, url, wav, mode, mp3] = process.argv.slice(2);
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
    page.on('crash', () => console.error('Review page crashed'));
    page.on('console', msg => {
      if (msg.type() === 'error') console.error('Review console', msg.text().slice(0, 160));
    });
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && r.url() !== url) external.push(r.url().slice(0, 120));
    });
    page.setDefaultTimeout(20000);
    const complete = process.env.RF_REVIEW_COMPLETE === '1';
    if (complete) await page.addInitScript(() => {
      localStorage.setItem('rf-settings', JSON.stringify({ noFail: true, rate: 1 }));
    });
    await page.goto(url);
    const input = page.locator('#audio');
    await input.setInputFiles({ name: 'wrong.wav', mimeType: 'audio/wav', buffer: Buffer.from('invalid') });
    await page.locator('#state').filter({ hasText: 'không khớp' }).waitFor();
    assert.equal(await page.locator('section button:disabled').count(), 4);
    await input.setInputFiles(wav);
    await page.locator('#state').filter({ hasText: 'Đã xác nhận' }).waitFor();
    if (mp3) {
      await input.setInputFiles(mp3);
      await page.locator('#state').filter({ hasText: 'Đã xác nhận MP3' }).waitFor();
      const probes = await page.evaluate(async (base64) => {
        const read = async bytes => (await new OfflineAudioContext(1,1,22050).decodeAudioData(bytes)).getChannelData(0);
        const reference = await read(Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer);
        const actual = await read(await galaxy.arrayBuffer());
        if (actual.length !== reference.length) throw new Error('Clip length');
        return [1, 11, 20].map(second => {
          let best = -1, lag;
          for (let d = -1200; d <= 1200; d++) {
            let aa = 0, ab = 0, bb = 0;
            for (let i = second*22050; i < second*22050 + 4096; i += 4) {
              const a = reference[i], b = actual[i+d];
              aa += a*a; ab += a*b; bb += b*b;
            }
            const score = ab / Math.sqrt(aa*bb);
            if (score > best) { lag = d; best = score; }
          }
          return { second, lag, best };
        });
      }, require('node:fs').readFileSync(wav).toString('base64'));
      console.log('MP3 vs WAV', engine, JSON.stringify(probes));
      assert(probes.every(p => Math.abs(p.lag) <= 11 && p.best > 0.9));
    }
    const wholeVolatile = await page.evaluate(() => data.candidate === 'reprise-1');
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
      // The product auto-launches after ten seconds. Observe the real
      // loader from its parent before starting each take, including the
      // first srcdoc navigation and any start during a round trip.
      await page.evaluate(() => {
        window.reviewLoader = null;
        window.inspectLoader = () => {
          const doc = document.querySelector('iframe')?.contentDocument;
          const value = doc?.querySelectorAll('.ol-center dd');
          if (!value?.length || window.reviewLoader) return;
          window.reviewLoader = {
            count: Number(value[value.length - 1].textContent.split('·').at(-1)),
            shown: performance.now(),
          };
          clearInterval(window.reviewPoll);
        };
        window.reviewPoll = setInterval(window.inspectLoader, 50);
      });
      const started = Date.now();
      await page
        .locator('section button')
        .nth(i * 2 + side)
        .click();
      const f = page.frameLocator('iframe');
      try {
        await f.locator('[data-action=loader-start], #game-canvas').first().waitFor();
      } catch (error) {
        console.error('Review startup', i + 1, side, errors);
        throw error;
      }
      const frame = page.frames()[1];
      // Use this specific button. A locator would retry a click on a
      // replacement even if the original loader had launched the game.
      await page.evaluate(() => window.inspectLoader());
      const button = await frame.$('[data-action=loader-start]');
      if (button) {
        try {
          await button.click();
        } catch (error) {
          if (!/not attached|detached from the DOM/i.test(error.message) ||
              !(await f.locator('#game-canvas').isVisible())) throw error;
          console.log('Loader disappeared during native click', i + 1, side);
        } finally {
          await button.dispose();
        }
      }
      await f.locator('#game-canvas').waitFor();
      const loader = await page.evaluate(() => {
        const record = window.reviewLoader;
        window.reviewLoader = null;
        return record && { count: record.count, elapsed: Math.round(performance.now() - record.shown) };
      });
      const count = await page.evaluate(([pair, take]) => data.pairs[pair].charts[take].notes.length, [i, side]);
      assert.equal(loader?.count, count, 'stale chart in loader');
      console.log('Validated loader', loader.count, loader.elapsed, 'ms');
      if (await f.locator('[data-action=resume-audio]').isVisible())
        await f.locator('[data-action=resume-audio]').click();
      await frame.waitForFunction(() => document.querySelector('#global-audio')?.currentTime > 0.5);
      const duration = await frame.locator('#global-audio').evaluate((el) => el.duration);
      assert(Math.abs(duration - (i===1 || i===2 ? 22.2 : wholeVolatile && i===0 ? 26.4 : 24)) < 0.01);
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
      if (complete && i === 0 && side === 0) {
        await frame.waitForFunction(() => document.querySelector('#global-audio')?.currentTime > 12);
        await f.locator('.osu-results').waitFor();
        assert(await frame.locator('#global-audio').evaluate(el => el.ended));
        console.log('Finished first take through the results screen');
      }
      console.log('PASS', engine, i + 1, 'AB'[side], duration, Date.now() - started, 'ms');
      await page.locator('#back').click();
      await page.locator('iframe').waitFor({ state: 'hidden' });
      assert.equal(await page.locator('iframe').count(), 1, 'preserve the warm player');
      assert.equal(await f.locator('#game-canvas').count(), 0, 'old game still active');
      assert(await f.locator('audio,video').evaluateAll(nodes => nodes.every(m => m.paused)), 'hidden audio');
    }
    if (mp3 && await page.locator('#feedback').isVisible()) {
      await page.locator('#votes select').nth(1).selectOption('Hòa');
      await page.locator('#notes').fill('Local comment');
      await page.locator('#collect').click();
      const result = await page.locator('#summary').inputValue();
      assert.match(result, /Cặp 2 · Hòa/);
      assert.match(result, /Local comment/);
      assert.equal(result.split('\n').filter(line => / · [AB] · /.test(line)).length, 8);
      assert.equal(await page.locator('#answers').isVisible(), false);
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
