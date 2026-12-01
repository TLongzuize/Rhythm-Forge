const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright-core');
const { version } = require('../package.json');

const packages = resolve('artifacts', 'v' + version);
const qa = resolve(packages, 'qa');
const portrait = { width: 390, height: 844 };
const landscape = { width: 844, height: 390 };
const nav = name => `.lz-top [data-screen="${name}"]`;
const action = name => `[data-action="${name}"]`;

async function verify(browser, backend, edition) {
  const hostedLite = edition === 'Hosted-Lite';
  const context = await browser.newContext({
    viewport: portrait, hasTouch: true, isMobile: backend !== 'firefox', reducedMotion: 'reduce',
    offline: !hostedLite && edition !== 'Web' && backend !== 'webkit',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.addInitScript(viewportOnly => {
    window.rfOrientationRequests = [];
    window.rfFullscreenRequests = 0;
    window.rfUnlockRequests = 0;
    Object.defineProperty(screen.orientation, 'unlock', { configurable: true, value: () => { window.rfUnlockRequests++; } });
    const nativeFullscreen = Element.prototype.requestFullscreen;
    if (nativeFullscreen) Element.prototype.requestFullscreen = function (...args) {
      window.rfFullscreenRequests++;
      return nativeFullscreen.apply(this, args);
    };
    Object.defineProperty(screen.orientation, 'lock', {
      configurable: true, value: orientation => {
        window.rfOrientationRequests.push(orientation);
        return window.rfRefuseOrientation ? Promise.reject(new Error('Orientation unavailable')) : Promise.resolve();
      },
    });
    // These headless engines exercise responsive input without using native fullscreen.
    if (viewportOnly) Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: undefined });
  }, backend !== 'chromium');
  if (!hostedLite && edition !== 'Web') await context.route(/^https?:/, route => route.abort());
  const cdp = backend === 'chromium' ? await context.newCDPSession(page) : null;

  async function rotate(size, type, angle) {
    await page.setViewportSize(size);
    if (cdp) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        ...size, deviceScaleFactor: 1, mobile: true, screenOrientation: { type, angle },
      });
      await page.waitForFunction(expected => screen.orientation.angle === expected, angle);
    }
    await page.waitForFunction(expected => matchMedia('(orientation: landscape)').matches === expected, size === landscape);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  }
  const upright = () => rotate(portrait, 'portraitPrimary', 0);
  const sideways = () => rotate(landscape, 'landscapePrimary', 90);
  const splash = page.locator('#rf-splash');
  const home = page.locator('.osu-screen-home');
  const canvas = page.locator('#game-canvas');
  const pause = page.locator('.pause-overlay');
  const audio = page.locator('#global-audio');
  const ready = () => splash.getByText('Click the logo to start', { exact: true }).waitFor();
  const skip = async () => {
    await splash.getByRole('button', { name: 'Skip intro' }).tap();
    await splash.waitFor({ state: 'hidden' });
    const intro = page.locator(action('dismiss-winter'));
    if (await intro.isVisible()) await intro.tap();
  };
  const url = hostedLite ? process.env.RF_VERIFY_LITE_URL : edition === 'Web' ? process.env.RF_VERIFY_WEB_URL :
    pathToFileURL(resolve(packages, `Rhythm-Forge-v${version}-WINTER-FORGE-2026-${edition}.html`)).href;

  async function verifyWelcomeTheme(festival) {
    await ready();
    assert.equal(await splash.evaluate(node => node.classList.contains('osu-festival')), festival);
    assert.equal(await splash.locator('.winter-wreath').isVisible(), festival);
    assert.equal(await splash.getByText('Winter Forge 2026', { exact: true }).isVisible(), festival);
  }

  async function assertWelcomeFits() {
    const layout = await splash.evaluate(node => {
      const box = selector => node.querySelector(selector).getBoundingClientRect();
      return { compact: matchMedia('(max-height: 440px)').matches, viewport: [innerWidth, innerHeight], layout: [document.documentElement.clientWidth, document.documentElement.clientHeight], padding: getComputedStyle(node).paddingBottom, logoTop: box('.rf-splash-logo').top, caption: box('.rf-splash-caption').bottom,
        footer: box('.rf-splash-footer').top };
    });
    assert.ok(layout.logoTop >= 0 && layout.caption <= layout.footer - 4, JSON.stringify(layout));
    await splash.getByRole('button', { name: 'Skip intro' }).click({ trial: true });
  }

  async function assertField(landscapeExpected, originalCanvas) {
    await page.waitForFunction(landscapeExpected => {
      const field = document.querySelector('#game-canvas');
      const rect = field.getBoundingClientRect();
      const bitmapMatchesLayout = Math.abs(field.width - rect.width * Math.min(devicePixelRatio, 2)) < 2 &&
        Math.abs(field.height - rect.height * Math.min(devicePixelRatio, 2)) < 2;
      const pads = [...document.querySelectorAll('.touch-pad')].map(node => node.getBoundingClientRect());
      const lanesFit = pads.length === 4 && pads.every(box =>
        box.width > 0 && box.height > 0 && box.left >= -1 && box.top >= -1 &&
        box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1);
      return (rect.width > rect.height) === landscapeExpected && bitmapMatchesLayout && lanesFit;
    }, landscapeExpected);
    assert.equal(await originalCanvas.evaluate(node => node === document.querySelector('#game-canvas')), true);
    const pads = await page.locator('.touch-pad').evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
    }));
    const viewport = page.viewportSize();
    assert.equal(pads.length, 4);
    assert.ok(pads.every(pad => pad.width > 0 && pad.height > 0 && pad.left >= -1 && pad.top >= -1 &&
      pad.right <= viewport.width + 1 && pad.bottom <= viewport.height + 1), JSON.stringify(pads));
  }

  async function saveTheme(theme) {
    await page.locator(nav('settings')).tap();
    await page.locator('select[data-setting="theme"]').selectOption(theme);
    await page.waitForFunction(theme => new Promise((resolve, reject) => {
      const request = indexedDB.open('rhythm-forge-usp1');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const read = db.transaction('accounts').objectStore('accounts').getAll();
        read.onerror = () => { db.close(); reject(read.error); };
        read.onsuccess = () => {
          resolve(read.result.some(account => account.guest && account.settings?.theme === theme));
          db.close();
        };
      };
    }), theme);
  }

  try {
    await upright();
    await page.goto(url);
    await verifyWelcomeTheme(true);
    if (hostedLite) {
      assert.equal(await page.locator('meta[name="rhythm-forge-edition"]').getAttribute('content'), 'lite');
      assert.equal(await splash.getByText('Lite Edition', { exact: true }).isVisible(), true);
    }
    await assertWelcomeFits();
    await sideways();
    await assertWelcomeFits();
    if (backend === 'chromium') await page.screenshot({ path: resolve(qa, `welcome-${edition.toLowerCase()}-landscape.png`) });
    await upright();
    await skip();
    assert.ok(await home.evaluate(node => node.classList.contains('osu-festival')));

    await saveTheme('violet');
    await page.reload();
    await verifyWelcomeTheme(false);
    await skip();
    assert.ok(await home.evaluate(node => node.classList.contains('theme-violet')));
    await page.evaluate(() => localStorage.setItem('rf-settings', JSON.stringify({ theme: 'violet' })));
    await saveTheme('winter-forge');
    await page.reload();
    await verifyWelcomeTheme(true);
    await skip();
    await page.locator(nav('library')).tap();
    await sideways();
    await page.locator('.rf-library-dock').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    await page.locator(action('song-options')).tap();
    const options = page.getByRole('dialog', { name: 'Song options' });
    const orientation = options.locator('[data-setting="orientation"]');
    assert.equal(await orientation.inputValue(), 'auto');
    await orientation.selectOption('landscape');
    await options.locator(action('close-song-options')).tap();
    await page.locator(action('song-options')).tap();
    assert.equal(await orientation.inputValue(), 'landscape');
    if (cdp) {
      await options.locator(action('close-song-options')).tap();
      await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
      await page.waitForFunction(() => window.rfOrientationRequests.includes('landscape') && !!document.fullscreenElement);
      await page.locator(action('loader-back')).tap();
      await page.waitForFunction(() => !document.fullscreenElement);
      await page.locator(action('song-options')).tap();
      assert.ok(await page.evaluate(() => window.rfUnlockRequests > 0));
      await orientation.selectOption('portrait');
      await options.locator(action('close-song-options')).tap();
      await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
      await page.waitForFunction(() => window.rfOrientationRequests.includes('portrait') && !!document.fullscreenElement);
      await page.locator(action('loader-back')).tap();
      await page.waitForFunction(() => !document.fullscreenElement);
      await page.locator(action('song-options')).tap();
      await page.evaluate(() => { window.rfOrientationRequests = []; });
      await options.locator(action('close-song-options')).tap();
      await page.evaluate(() => { window.rfRefuseOrientation = true; });
      await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
      await page.waitForFunction(() => window.rfOrientationRequests.includes('portrait') && !document.fullscreenElement);
      await page.locator(action('loader-back')).tap();
      await page.locator(action('song-options')).tap();
      assert.equal(await orientation.inputValue(), 'portrait');
      const beforeUnsupported = await page.evaluate(() => {
        Object.defineProperty(screen.orientation, 'lock', { configurable: true, value: undefined });
        return window.rfFullscreenRequests;
      });
      await options.locator(action('close-song-options')).tap();
      await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
      await page.locator(action('loader-back')).tap();
      assert.equal(await page.evaluate(() => window.rfFullscreenRequests), beforeUnsupported);
      await page.locator(action('song-options')).tap();
      await page.evaluate(() => {
        Object.defineProperty(screen.orientation, 'lock', { configurable: true, value: direction => {
          window.rfOrientationRequests.push(direction);
          return Promise.resolve();
        } });
        window.rfRefuseOrientation = false;
        window.rfOrientationRequests = [];
        window.rfFullscreenRequests = 0;
      });
    }
    await orientation.selectOption('auto');
    await options.locator(action('close-song-options')).tap();
    await page.getByRole('button', { name: 'Quick demo', exact: true }).tap();
    const loader = page.locator(action('loader-start'));
    await loader.waitFor();
    await upright();
    await loader.tap();
    await canvas.waitFor();
    const resumeAudio = page.locator(action('resume-audio'));
    if (await resumeAudio.isVisible()) await resumeAudio.tap();
    await page.waitForFunction(() => {
      const media = document.querySelector('#global-audio');
      return media && !media.paused && media.currentTime > .05;
    });
    const original = await canvas.elementHandle();
    await assertField(false, original);
    const before = await audio.evaluate(node => node.currentTime);
    await sideways();
    await assertField(true, original);
    await page.waitForFunction(before => document.querySelector('#global-audio').currentTime > before + .1, before);
    if (cdp) {
      await rotate(landscape, 'landscapeSecondary', 270);
      await assertField(true, original);
    }
    await page.locator('#game-pause-control').tap();
    await pause.waitFor();
    const frozen = await audio.evaluate(node => node.currentTime);
    await upright();
    await assertField(false, original);
    assert.equal(await audio.evaluate(node => node.currentTime), frozen);
    await pause.locator(action('resume-game')).tap();
    await page.waitForFunction(frozen => document.querySelector('#global-audio').currentTime > frozen + .1, frozen);
    if (cdp) {
      const pad = page.locator('.touch-pad').first();
      const box = await pad.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }],
      });
      assert.ok(await pad.evaluate(node => node.classList.contains('down')));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.equal(await pad.evaluate(node => node.classList.contains('down')), false);
    }
    assert.deepEqual(await page.evaluate(() => window.rfOrientationRequests), []);
    assert.deepEqual(errors, []);
    assert.equal(await page.evaluate(() => window.rfFullscreenRequests), 0);
    console.log(`PASS ${backend} ${edition}: fresh Winter Welcome, both saved themes after reload, landscape Welcome/Song Select, live gameplay rotation and paused rotation/resume, Automatic issued no lock${cdp ? ', CDP orientation and touch' : ''}`);
  } finally {
    await context.close();
  }
}

(async () => {
  const targets = process.argv.slice(2);
  if (!targets.length) throw Error('Specify chromium, firefox or webkit.');
  for (const backend of targets) {
    const browser = await playwright[backend].launch();
    try {
      const editions = process.env.RF_VERIFY_LITE_URL ? ['Hosted-Lite'] : process.env.RF_VERIFY_WEB_URL ? ['Web', 'Lite', 'Full'] : ['Lite', 'Full'];
      for (const edition of editions) await verify(browser, backend, edition);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
