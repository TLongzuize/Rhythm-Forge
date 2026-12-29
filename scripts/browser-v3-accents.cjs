// Hit exactly the restored Galaxy Hard heads through normal keyboard events.
// An isolated temporary profile uses No Fail, leaving every other note alone.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const [file, source] = process.argv.slice(2);
async function run() {
  const reprise = process.argv.includes('--reprise');
  const strike = process.argv.includes('--strike');
  const hard = reprise
    ? JSON.parse(readFileSync('benchmarks/v3-reprise/outputs/galaxy.json')).charts
      .filter(c => c.revision !== 'v2' && c.difficulty === 'hard')
      .map(c => ({revision:c.revision, heads:c.heads.filter(t => t>=200000 && t<220000).map(t=>t-200000)}))
    : JSON.parse(readFileSync(strike ? 'benchmarks/v3-bound/timing.json' : 'benchmarks/v3-accents/timing.json')).filter(
    (r) => r.id === 'galaxy' && r.difficulty === 'hard' && r.kind === 'flux'
  );
  const extra = hard[1].heads.filter((t) => !hard[0].heads.includes(t));
  assert.equal(hard[1].revision, reprise ? 'reprise-1' : strike ? 'strike-2' : 'accent-1');
  if (reprise) assert.deepEqual(extra, [16772]);
  else assert(extra.length >= 2);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('Network');
    });
    await page.addInitScript(() => {
      localStorage.setItem('rf-settings', JSON.stringify({ noFail: true, rate: 1 }));
      window.AudioContext = new Proxy(window.AudioContext, {
        construct(target, args, sub) {
          const ctx = Reflect.construct(target, args, sub);
          if (args[0]?.latencyHint === 'interactive') window.output = ctx;
          return ctx;
        },
      });
      window.presses = [];
      window.chartTime = () =>
        1000 *
        (document.getElementById('global-audio').currentTime -
          Math.min(0.25, (window.output?.baseLatency || 0) + (window.output?.outputLatency || 0)));
    });
    await page.goto(pathToFileURL(file).href);
    await page.locator('#audio').setInputFiles(source);
    await page.locator('#state').filter({ hasText: 'Đã xác nhận' }).waitFor();
    const { side, notes } = await page.evaluate((times) => {
      const pair = data.pairs[1],
        side = Number(pair.first !== data.candidate);
      const notes = pair.charts[side].notes.filter((n) => times.includes(n.timeMs - 1200));
      return { side, notes };
    }, extra);
    assert.deepEqual(
      notes.map((n) => n.timeMs - 1200),
      extra
    );
    await page
      .locator('section button')
      .nth(2 + side)
      .click();
    const f = page.frameLocator('iframe');
    const launch = async () => {
      await f.locator('[data-action=loader-start]').click();
      await f.locator('#game-canvas').waitFor();
      if (await f.locator('[data-action=resume-audio]').isVisible())
        await f.locator('[data-action=resume-audio]').click();
      return page.frames()[1];
    };
    const frame = await launch();
    // Install on the final document, after srcdoc and the loader have settled.
    await frame.evaluate(() => {
      document.addEventListener(
        'keydown',
        (e) => {
          if (['KeyD', 'KeyF', 'KeyJ', 'KeyK'].includes(e.code))
            window.presses.push({ key: e.key, trusted: e.isTrusted, ms: window.chartTime() });
        },
        true
      );
    });
    const snapshot = async () => {
      await frame.waitForFunction(() => chartTime() >= 21650);
      return frame.evaluate(() => ({
        score: document.getElementById('hud-score').innerText,
        accuracy: document.getElementById('hud-accuracy').innerText,
      }));
    };
    for (const note of notes) {
      await frame.waitForFunction((t) => chartTime() >= t, note.timeMs, { polling: 4 });
      await page.keyboard.press('dfjk'[note.lane]);
    }
    const live = await snapshot();
    const presses = await frame.evaluate(() => window.presses);
    console.log(JSON.stringify({ presses, live }));
    assert.equal(presses.length, notes.length);
    assert(presses.every((e) => e.trusted));
    await f.locator('.osu-results').waitFor();
    const saved = await frame.waitForFunction(
      async () => {
        const read = (req) =>
          new Promise((resolve, reject) => {
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
        const db = await read(indexedDB.open('rhythm-forge-usp1'));
        try {
          const records = await read(db.transaction('plays').objectStore('plays').getAll());
          const record = records.find((r) => r.difficulty === 'hard');
          return (
            record && {
              noFail: record.noFail,
              autoplay: record.autoplay,
              completed: record.completed,
              total: record.events.length,
              hits: record.events
                .filter((e) => e.judgement !== 'miss')
                .map(({ expectedTimeMs, hitErrorMs, lane, judgement }) => ({
                  expectedTimeMs,
                  hitErrorMs,
                  lane,
                  judgement,
                })),
            }
          );
        } finally {
          db.close();
        }
      },
      null,
      { polling: 100 }
    );
    const row = await saved.jsonValue();
    console.log(JSON.stringify(row));
    assert(row.noFail && !row.autoplay && row.completed);
    assert.deepEqual(
      row.hits.map((n) => [n.expectedTimeMs, n.lane]),
      notes.map((n) => [n.timeMs, n.lane])
    );
    assert(row.hits.every((n) => Math.abs(n.hitErrorMs) <= 25));
    await f.getByRole('button', { name: 'Watch replay', exact: true }).click();
    await launch();
    await f.locator('#spectator-position').waitFor({ state: 'attached' });
    const replay = await snapshot();
    assert.deepEqual(replay, live);
    assert.deepEqual(errors, []);
    console.log('PASS recovered attacks, stored judgements and replay', replay);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
