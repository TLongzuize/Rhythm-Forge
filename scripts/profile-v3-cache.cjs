// Diagnostic for a served Web build. Isolate the actual V3 worker from the
// persistent project and the player's active file. Only numbers leave the page.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function run(url, path, verify) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const client = await page.context().newCDPSession(page);
    await page.goto(new URL('src/v3/client.js', url).href);
    await page.evaluate(async () => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      window.runV3 = (await import('/src/v3/client.js')).runV3;
      document.body.innerHTML = '<input type="file">';
    });
    async function snapshot() {
      await client.send('HeapProfiler.collectGarbage');
      await client.send('HeapProfiler.collectGarbage');
      const { usedSize, backingStorageSize } = await client.send('Runtime.getHeapUsage');
      const alive = await page.evaluate(() => !!window.sourceRef?.deref());
      return { usedSize, backingStorageSize, alive };
    }
    const before = await snapshot();
    await page.locator('input').setInputFiles(path);
    const sourceBytes = await page.evaluate(() => {
      const input = document.querySelector('input');
      // A separate wrapper keeps the picker itself out of the reachability test.
      const raw = input.files[0];
      window.source = new File([raw], 'recording.mp3', { type: 'audio/mpeg' });
      input.value = '';
      window.sourceRef = new WeakRef(window.source);
      return window.source.size;
    });
    const generate = () =>
      page.evaluate(async () => {
        const progress = [],
          t = performance.now();
        const result = await window.runV3(
          window.source,
          'Probe',
          { seed: 1337, difficulty: 'hard' },
          new AbortController().signal,
          (x) => progress.push(x),
        );
        const { chart } = result[0];
        const ms = Math.round(performance.now() - t);
        const raw = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(JSON.stringify(chart.notes)),
        );
        return {
          ms,
          first: progress[0],
          notes: chart.notes.length,
          hash: [...new Uint8Array(raw)].map((x) => x.toString(16).padStart(2, '0')).join(''),
        };
      });
    const cold = await generate(),
      live = await snapshot(),
      warm = await generate();
    await page.evaluate(() => {
      delete window.source;
    });
    const dropped = await snapshot();
    console.log(JSON.stringify({ sourceBytes, before, cold, live, warm, dropped }, null, 2));
    assert(live.alive && cold.first < 78);
    assert.equal(warm.first, 78, 'Live file should reuse analysis');
    assert.equal(cold.hash, warm.hash);
    if (verify) assert(!dropped.alive, 'Cache retained a discarded source after GC');
  } finally {
    await browser.close();
  }
}
run(process.argv[2], process.argv[3], process.argv.includes('--verify')).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
