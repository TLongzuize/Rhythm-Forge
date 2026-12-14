// Exercise startup with a held migration callback, then with an unavailable
// account store. Use the real IndexedDB implementation for every recovery.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function run(url, mode) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log(msg.text());
    });
    if (mode === 'failure') {
      await page.addInitScript(() => {
        const open = IDBFactory.prototype.open;
        window.storageBlocked = true;
        IDBFactory.prototype.open = function (name, ...rest) {
          if (window.storageBlocked && name === 'rhythm-forge-usp1')
            throw new DOMException('Test account store unavailable', 'SecurityError');
          return open.call(this, name, ...rest);
        };
      });
    } else {
      await page.addInitScript(() => {
        const proto = IDBTransaction.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'oncomplete');
        Object.defineProperty(proto, 'oncomplete', {
          ...descriptor,
          set(handler) {
            if (this.db.name !== 'rhythm-forge-usp1' || !this.objectStoreNames.contains('meta'))
              return descriptor.set.call(this, handler);
            Object.defineProperty(proto, 'oncomplete', descriptor);
            descriptor.set.call(this, function (event) {
              window.resumeAccount = () => handler.call(this, event);
            });
          },
        });
      });
    }
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Skip intro' }).click();
    const splash = page.locator('#rf-splash');
    if (mode === 'pending') {
      await page.waitForFunction(() => typeof window.resumeAccount === 'function');
      assert(await splash.isVisible(), 'Skip must wait for the account');
      assert.equal(await page.locator('[data-action="analyze"]').count(), 0);
      await page.evaluate(() => window.resumeAccount());
    }
    await splash.waitFor({ state: 'detached' });
    const dismiss = page.locator('[data-action="dismiss-winter"]:visible').first();
    if (await dismiss.isVisible()) await dismiss.click();
    await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
    const button = page.locator('[data-action="analyze"]');
    if (mode === 'failure') {
      assert.equal(await button.count(), 0, 'Generation exposed without a writable account');
      assert.equal(await page.locator('[data-action="choose-audio"]').count(), 0);
      const retry = page.getByRole('button', { name: 'Retry local storage' });
      await retry.click();
      await page.locator('.inline-error').filter({ hasText: 'Test account store unavailable' }).waitFor();
      assert.equal(await button.count(), 0);
      await page.evaluate(() => {
        window.storageBlocked = false;
      });
      await retry.click();
    }
    await button.waitFor();
    assert.equal(await page.locator('[data-engine="v2"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-engine="v3"]').click();
    assert.equal(await page.locator('[data-engine="v3"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(errors, []);
    console.log('PASS', mode, 'local account, V2 default, V3 selectable');
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const mode of process.argv[3] ? [process.argv[3]] : ['failure', 'pending']) {
    assert(['failure', 'pending'].includes(mode));
    await run(process.argv[2], mode);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
