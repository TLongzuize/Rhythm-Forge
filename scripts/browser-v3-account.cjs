// Hold just one completion callback after a real IndexedDB transaction.
// Neither the database operations nor the game's timeouts are replaced.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function run(url) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(() => {
      const proto = IDBTransaction.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'oncomplete');
      Object.defineProperty(proto,'oncomplete',{
        ...descriptor,
        set(handler) {
          if (this.db.name !== 'rhythm-forge-usp1' || !this.objectStoreNames.contains('meta'))
            return descriptor.set.call(this, handler);
          Object.defineProperty(proto, 'oncomplete', descriptor);
          descriptor.set.call(this, function(event) {
            window.resumeAccount = () => handler.call(this,event);
          });
        }
      });
    });
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await page.getByRole('button', {name:'Skip intro'}).click();
    await page.locator('#rf-splash').waitFor({ state:'detached' });
    const dismiss = page.locator('[data-action="dismiss-winter"]:visible').first();
    if (await dismiss.isVisible()) await dismiss.click();
    await page.waitForFunction(() => typeof window.resumeAccount === 'function');
    await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
    const button = page.locator('[data-action="analyze"]');
    assert.equal(await button.count(),0,'Generation exposed before account activation');
    assert.equal(await page.locator('[data-action="choose-audio"]').count(),0);
    assert(await page.locator('[data-generator-loading]').isVisible());
    await page.evaluate(() => window.resumeAccount());
    await button.waitFor();
    assert.equal(await page.locator('[data-engine="v2"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-engine="v3"]').click();
    assert.equal(await page.locator('[data-engine="v3"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);
    console.log('PASS Generator waits for local account activation and restores V2 default');
  } finally {
    await browser.close();
  }
}
run(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});
