const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const [browserName, html, galaxy, difficulty = galaxy ? 'expert' : 'hard'] = process.argv.slice(2);
async function check() {
  const context = await require('playwright-core')[browserName].launchPersistentContext('', {
    reducedMotion: 'reduce',
    viewport: { width: 1140, height: 790 },
  });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(pathToFileURL(resolve(html)).href);
    const pick = (id) => page.locator('#ab-' + id);
    const bounds = galaxy ? { start: 200000, end: 220000 } : { start: 20000, end: 44000 };
    const after = bounds.start / 1000 + 0.1;
    await pick('file').setInputFiles(galaxy || 'public/winter/volatile-reaction.mp3');
    await pick('level').selectOption(difficulty);
    await pick('generate').click();
    await page.waitForFunction(
      () =>
        !document.querySelector('#ab-trial').hidden ||
        !document.querySelector('#ab-status').textContent.includes('Đang'),
      null,
      { timeout: 90000 },
    );
    console.log(await pick('status').innerText());
    assert(await pick('trial').isVisible());
    await pick('reveal').click();
    assert(!(await pick('export').isVisible()));
    const seen = [];
    for (const name of ['A', 'B']) {
      await pick(name).click();
      await page.locator('#game-canvas').waitFor({ timeout: 20000 });
      const info = await page.evaluate(() => ({
        generator: game.chart.generator.engine,
        seed: game.chart.generator.seed,
        level: game.chart.metadata.difficulty,
        bounds: practiceBounds(),
        practice: game.settings.practiceMode,
        offset: game.settings.offset + game.chartOffset,
        rate: game.settings.rate,
      }));
      if (info.generator === 'rf-v3') {
        const window = await page.evaluate(() => {
          const { start, end } = practiceBounds();
          const expected = game.sourceChart.notes.filter(n => n.timeMs >= start && n.timeMs < end);
          return {
            kept: expected.length, total: game.sourceChart.notes.length,
            same: expected.length === game.chart.notes.length &&
              expected.every((n, i) => n.id === game.chart.notes[i].id),
            cursor: game.missCursor,
          };
        });
        assert(window.same && window.kept > 0 && window.total > window.kept);
        assert.equal(window.cursor, 0);
        console.log('V3 practice window', window);
      }
      if (process.env.RF_CHECK_SEEK_AUDIO === '1') {
        // Read the actual media element, not the selected MP3 or generator output.
        const loaded = await page.evaluate(async () => {
          const element = document.querySelector('#global-audio');
          const response = await fetch(element.src);
          if (!response.ok) throw Error('Missing practice audio');
          const reader = response.body.getReader();
          const header = new Uint8Array(44);
          let used = 0;
          try {
            while (used < header.length) {
              const {value, done} = await reader.read();
              if (done) throw Error('Short practice audio');
              const chunk = value.subarray(0, header.length - used);
              header.set(chunk, used);
              used += chunk.length;
            }
          } finally { await reader.cancel(); }
          const fields = new DataView(header.buffer);
          const wav = fields.getUint32(0) === 0x52494646 && fields.getUint32(8) === 0x57415645;
          return {
            original: state.audioSrc === element.src,
            wav, sampleRate: wav ? fields.getUint32(24, true) : null,
            channels: wav ? fields.getUint16(22, true) : null,
            playbackMs: Math.round(element.duration * 1000),
            chartMs: game.chart.metadata.audioDurationMs,
          };
        });
        console.log('Practice audio', loaded);
        if (info.generator === 'rf-v3') {
          assert.equal(loaded.original, false);
          assert(loaded.wav && loaded.sampleRate === 44100 && loaded.channels === 2);
          assert(Math.abs(loaded.playbackMs - loaded.chartMs) <= 2);
        } else {
          assert(loaded.original && !loaded.wav);
        }
      }
      console.log(name, info);
      assert.deepEqual(info.bounds, bounds);
      assert.equal(info.level, difficulty);
      assert.equal(info.seed, difficulty === 'hard' ? 17175 : 25094);
      assert(info.practice && info.rate === 1);
      seen.push(info);
      await page.waitForFunction(
        (t) =>
          document.querySelector('#global-audio').currentTime > t ||
          document.querySelector('#initial-audio-banner')?.hidden === false,
        after,
      );
      const resume = page.locator('[data-action="resume-audio"]:visible').first();
      if (await resume.isVisible()) await resume.click();
      await page.waitForFunction((t) => document.querySelector('#global-audio').currentTime > t, after);
      for (const key of ['d', 'f', 'j', 'k']) await page.keyboard.press(key);
      await page.locator('#rf-ab').waitFor({ timeout: 40000 });
      assert.equal(await pick(name).innerText(), 'Chơi lại ' + name);
      for (let i = 0; i < 4; i++) await pick(name + i).selectOption(i === 3 ? 'N/A' : '3');
    }
    assert.equal(seen[0].offset, seen[1].offset);
    assert.deepEqual(seen.map((s) => s.generator).sort(), ['rf-v2', 'rf-v3']);
    await pick('vote').selectOption('Hòa');
    await pick('reveal').click();
    const download = page.waitForEvent('download');
    await pick('export').click();
    const result = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
    assert.equal(result.preferred, 'Hòa');
    assert.equal(result.recording, galaxy ? 'Galaxy Collapse' : 'Volatile Reaction');
    assert.equal(result.difficulty, difficulty);
    assert.equal(result.levelSeed, seen[0].seed);
    assert.deepEqual([result.start, result.end], [bounds.start, bounds.end]);
    assert.deepEqual(
      result.order,
      seen.map((x) => (x.generator === 'rf-v3' ? 'v3' : 'v2')),
    );
    assert.deepEqual(errors, []);
    console.log('PASS automated A/B flow and local export. No human ratings recorded.');
  } catch (e) {
    console.error(
      errors,
      await page
        .locator('#ab-status')
        .textContent({ timeout: 1500 })
        .catch(() => 'Missing panel'),
    );
    throw e;
  } finally {
    await context.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
