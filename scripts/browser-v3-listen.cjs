// Inspect the actual two-second buffer passed to Web Audio. The hook calls
// native start unchanged. Only small counts and timings are logged.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const [engine, file, mp3, wav] = process.argv.slice(2);
async function run() {
  const browser = await require('playwright-core')[engine].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('Network');
    });
    await page.addInitScript(() => {
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.length === 44100 && this.buffer.sampleRate === 22050) {
          const samples = this.buffer.getChannelData(0);
          const choice = document.querySelector('#mix').value;
          if (choice === 'none') window.dry = samples.slice();
          else if (window.dry) {
            const starts = [];
            for (let i = 0; i < samples.length; i++)
              if (Math.abs(samples[i] - window.dry[i]) > 0.02) {
                starts.push(i - 1);
                i += 700;
              }
            window.starts = starts;
          }
          window.lastPlayer = this;
        }
        return play.apply(this, args);
      };
    });
    await page.goto(pathToFileURL(file).href);
    page.setDefaultTimeout(20000);
    const pick = (id, index) => page.locator('#' + id).selectOption({ index });
    const reprise = await page.locator('p').filter({ hasText: 'reprise-1' }).count();
    assert.equal(await page.locator('#song option').count(), reprise ? 4 : 5);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.locator('#loop').check();
    async function listen() {
      if (reprise && await page.locator('#song').evaluate(el => el.selectedIndex === 2)) {
        // Expert already covered every paired Galaxy attack in strike-2.
        assert.equal(await page.locator('#changes button').count(), 0);
        await page.locator('#next').click();
      } else await page.locator('#changes button').first().click();
      await pick('mix', 4);
      await page.locator('#listen').click();
      await page.locator('#listenstate').filter({ hasText: 'Nhạc gốc' }).waitFor();
      for (const index of [0, 1, 2, 3]) {
        await pick('mix', index);
        await page.waitForFunction(
          (i) =>
            document
              .querySelector('#listenstate')
              .textContent.includes(document.querySelector('#mix').options[i].textContent),
          index,
        );
        const [expected, actual] = await page.evaluate((i) => {
          const data =
            cuts[document.querySelector('#song').selectedIndex].measurements[
              document.querySelector('#kind').selectedIndex
            ];
          const beats =
            i === 3
              ? data.ref
              : [...data.scores[i].times.filter((t) => t !== null), ...data.scores[i].others];
          const sample = beats
            .filter((t) => t >= from && t < from + 2000)
            .sort((a, b) => a - b)
            .map((t) => Math.round((t - from) * 22.05));
          return [sample, window.starts];
        }, [2, 1, 0, 3][index]);
        assert.deepEqual(actual, expected);
      }
      await pick('speed', 2);
      await page.waitForFunction(
        () => window.lastPlayer.playbackRate.value === 0.5 && window.lastPlayer.loop,
      );
      await page.locator('#next').click();
      assert(await page.locator('#stop').isDisabled());
      await pick('speed', 0);
      console.log(
        'PASS',
        engine,
        await page.locator('#song option:checked').textContent(),
        'four overlay clocks at sample resolution',
      );
    }
    // Exercise the first wide gap and verify the global timestamp is
    // converted to the correct two-second window of the current file.
    const bounded = await page.locator('p').filter({ hasText: 'strike-2' }).count();
    async function seekGap(expected) {
      const gaps = page.locator('#gaps button');
      const total = await gaps.count();
      if (bounded) assert.equal(total, expected);
      if (!total) return;
      await gaps.first().click();
      const clock = await page.evaluate(() => {
        const cut = cuts[document.querySelector('#song').selectedIndex];
        return [from, Math.max(0, Math.min(cut.duration * 1000 - 2000, Math.round(cut.gaps[0].t) - 1000))];
      });
      assert.equal(clock[0], clock[1]);
      console.log('PASS omission review', total, clock[0]);
    }
    await seekGap(reprise ? 6 : 4);
    await listen();
    await pick('song', 1);
    assert(await page.locator('#listen').isDisabled());
    const input = page.locator('#local');
    await input.setInputFiles({ name: 'wrong.wav', mimeType: 'audio/wav', buffer: Buffer.from('invalid') });
    await page.locator('#listenstate').filter({ hasText: 'không khớp' }).waitFor();
    assert(await page.locator('#listen').isDisabled());
    if (mp3) {
      await input.setInputFiles(mp3);
      await page.locator('#listenstate').filter({ hasText: 'Đã căn' }).waitFor();
      await seekGap(reprise ? 0 : 1);
      await listen();
      await pick('song', 2);
      await seekGap(0);
      if (wav) await input.setInputFiles(wav);
      await page.locator('#listenstate').filter({ hasText: 'Đã căn' }).waitFor();
      await pick('kind', 1);
      await listen();
    }
    for (const i of (reprise ? [3] : [3, 4])) {
      await pick('song', i);
      await seekGap(reprise ? 4 : i === 3 ? 7 : 6);
      await listen();
    }
    await page.locator('#loop').uncheck();
    await page.locator('#listen').click();
    await page.locator('#listenstate').filter({ hasText: 'Đang nghe' }).waitFor();
    await page.locator('#stop:disabled').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
