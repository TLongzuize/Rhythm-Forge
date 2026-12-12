// Reuse a disk-backed profile to check welcome, audio unlock and navigation
// on initial load and seven more page loads, without skipping real gestures.
const playwright = require('playwright-core');
const assert = require('node:assert/strict');
const [engine, url] = process.argv.slice(2);
async function run() {
  const context = await playwright[engine].launchPersistentContext('', {
    viewport: {width:1280,height:800}, reducedMotion:'reduce'
  });
  try {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(20000);
    for (let run = 1; run <= 8; run++) {
      const start = Date.now();
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.getByRole('button',{name:'Skip intro'}).click();
      const click = Date.now();
      await page.locator('#rf-splash').waitFor({state:'detached'});
      const home = Date.now();
      await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
      await page.waitForFunction(() => {
        const audio = document.querySelector('#global-audio');
        return audio && audio.paused && !audio.muted;
      });
      assert.deepEqual(errors,[]);
      console.log('PASS',engine,run,'load and click ms',click-start,'to home ms',home-click);
    }
  } finally { await context.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
