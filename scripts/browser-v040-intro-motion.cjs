const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright-core');
const { jpegjs } = require('playwright-core/lib/utilsBundle');
const { version } = require('../package.json');

const packages = resolve('artifacts', 'v' + version);
const frames = resolve(packages, 'qa', 'welcome-motion');
const selectors = {
  splash: '#rf-splash',
  logo: '#rf-splash-logo',
  art: '.rf-splash-art',
  home: '.lz-top [data-screen=home]',
  dismiss: '[data-action=dismiss-winter]',
};
const fixture = edition => pathToFileURL(resolve(packages,
  `Rhythm-Forge-v${version}-WINTER-FORGE-2026-${edition}.html`)).href;

function observeFade(button) {
  return button.evaluate(button => new Promise((resolve, reject) => {
    const welcome = button.closest('#rf-splash');
    const observer = new MutationObserver(() => {
      if (!welcome.classList.contains('rf-intro-leaving')) return;
      clearTimeout(timeout);
      observer.disconnect();
      resolve({
        duration: getComputedStyle(welcome).transitionDuration,
        animatedIntro: welcome.classList.contains('rf-intro-play'),
      });
    });
    const timeout = setTimeout(() => {
      observer.disconnect();
      reject(Error('Welcome did not begin its exit fade'));
    }, 4000);
    observer.observe(welcome, { attributes: true, attributeFilter: ['class'] });
    button.click();
  }));
}

// Sample painted pixels as well as DOM state, including the handoff to Home.
async function verifyReplay(page, splash, logo) {
  const home = page.locator('.lz-menu');
  const originalHome = await home.elementHandle();
  await page.locator(selectors.home).click();
  await splash.getByText('Click the logo to start', { exact: true }).waitFor();
  assert.equal(await home.evaluate(node => getComputedStyle(node.querySelector('.winter-bauble')).animationPlayState), 'paused');
  const box = await logo.boundingBox();
  await logo.click();
  await page.locator('#rf-splash.rf-intro-play').waitFor();
  let samples = 0;
  let afterExit = 0;
  const deadline = Date.now() + 10000;
  while (afterExit < 3 && Date.now() < deadline) {
    const playing = await page.locator('#rf-splash.rf-intro-play:not(.rf-intro-leaving)').count();
    const shot = jpegjs.decode(await page.screenshot({ type: 'jpeg', quality: 50 }), { useTArray: true });
    let visiblePixels = 0;
    let logoPixels = 0;
    for (let y = 0; y < shot.height; y += 6) {
      for (let x = 0; x < shot.width; x += 6) {
        const i = 4 * (y * shot.width + x);
        const light = Math.max(shot.data[i], shot.data[i + 1], shot.data[i + 2]);
        if (light > 60) visiblePixels++;
        if (x > box.x + box.width * .25 && x < box.x + box.width * .75 &&
            y > box.y + box.height * .25 && y < box.y + box.height * .75 && light > 80) logoPixels++;
      }
    }
    assert.ok(visiblePixels > shot.width * shot.height / 36 * .025, 'Nearly black replay or Home frame');
    if (playing && await splash.count() && !await page.locator('#rf-splash.rf-intro-leaving').count()) {
      assert.ok(logoPixels > box.width * box.height / 144 * .25, 'Black logo during replay');
      samples++;
    }
    if (!await splash.count()) afterExit++;
  }
  assert.ok(samples >= 1 && afterExit === 3, `Too few painted replay frames: ${samples} playing, ${afterExit} returned`);
  assert.equal(await originalHome.evaluate(node => node.isConnected), true);
  assert.equal(await page.locator('#root').evaluate(node => node.inert || node.classList.contains('rf-behind-welcome')), false);
  await originalHome.dispose();
  return samples;
}

async function motion(browser, engine, edition) {
  const context = await browser.newContext({
    ...(process.env.RF_REPLAY_VIDEO_DIR ? { recordVideo: { dir: process.env.RF_REPLAY_VIDEO_DIR } } : {}),
    viewport: edition === 'Lite' ? { width: 844, height: 390 } : { width: 1000, height: 700 },
    reducedMotion: 'no-preference', offline: edition !== 'Web' && engine !== 'webkit',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const splash = page.locator(selectors.splash);
  const logo = splash.locator(selectors.logo);
  const skip = splash.getByRole('button', { name: 'Skip intro' });
  const ready = () => splash.getByText('Click the logo to start', { exact: true }).waitFor();
  const loadingWebArt = edition === 'Web';
  if (loadingWebArt) {
    await page.addInitScript(() => {
      const decode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = function () {
        if (!this.classList.contains('rf-splash-art')) return decode.call(this);
        const release = new Promise(resolve => { window.releaseWelcomeArtwork = resolve; });
        return Promise.all([decode.call(this), release]).then(() => { window.welcomeArtworkDecoded = true; });
      };
    });
  }

  try {
    await page.goto(loadingWebArt ? process.env.RF_VERIFY_WEB_URL : fixture(edition));
    await ready();
    const artwork = splash.locator(selectors.art);
    if (edition === 'Full') await page.locator('#rf-splash.rf-splash-art-ready').waitFor();
    else assert.equal(await artwork.count(), loadingWebArt ? 1 : 0);
    const background = splash.locator('.rf-splash-bg');
    const before = await background.evaluate(node => getComputedStyle(node).backgroundImage);
    assert.match(before, /gradient/);
    assert.doesNotMatch(before, /url\(/);
    const name = engine + '-' + edition.toLowerCase();
    await page.screenshot({ path: resolve(frames, name + '-idle.png') });
    const frameSamples = page.evaluate(() => new Promise(resolve => {
      const splash = document.getElementById('rf-splash');
      const background = splash.querySelector('.rf-splash-bg');
      const art = splash.querySelector('.rf-splash-art');
      const properties = new Set();
      const begin = performance.now();
      let runningFrames = 0;
      function sample(now) {
        if (!splash.isConnected || now - begin > 6000) {
          resolve({ runningFrames, properties: [...properties] });
          return;
        }
        if (splash.classList.contains('rf-intro-play') && !splash.classList.contains('rf-intro-leaving')) {
          runningFrames++;
          const scene = getComputedStyle(background);
          properties.add([scene.backgroundImage, scene.filter, splash.classList.contains('rf-splash-art-ready'),
            !art || splash.querySelector('.rf-splash-art') === art,
            getComputedStyle(splash.querySelector('#rf-splash-logo')).opacity].join('|'));
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }));
    await logo.press('Enter');
    await page.locator('#rf-splash.rf-intro-play').waitFor();
    if (loadingWebArt) {
      await page.evaluate(() => window.releaseWelcomeArtwork());
      await page.waitForFunction(() => window.welcomeArtworkDecoded === true);
      assert.equal(await artwork.evaluate(node => getComputedStyle(node).opacity), '0');
    }
    // Sample animation frames without forcing synchronous screenshots in the same
    // measurement. The replay below separately samples actual rendered pixels.
    await splash.waitFor({ state: 'detached' });
    const sampled = await frameSamples;
    assert.deepEqual(sampled.properties, [`${before}|none|${edition === 'Full'}|true|1`]);
    const intro = page.locator(selectors.dismiss);
    if (await intro.isVisible()) await intro.click();

    const replayFrames = await verifyReplay(page, splash, logo);
    await page.locator(selectors.home).click();
    await ready();
    await logo.press('Enter');
    await page.locator('#rf-splash.rf-intro-play').waitFor();
    assert.deepEqual(await observeFade(skip), { duration: '0.28s', animatedIntro: true });
    await splash.waitFor({ state: 'detached' });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator(selectors.home).click();
    await ready();
    assert.deepEqual(await observeFade(logo), { duration: '0.14s', animatedIntro: false });
    await splash.waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    if (sampled.runningFrames <= 5) {
      console.error(`FAIL ${engine} ${edition}: only ${sampled.runningFrames} initial animation frames sampled (minimum 6); replay and fade checks passed`);
      process.exitCode = 1;
      return;
    }
    console.log(`PASS ${engine} ${edition}: ${replayFrames} replay logo samples and 3 returned Home frames, stable scene across ${sampled.runningFrames} intro frames, Skip and Reduce Motion${loadingWebArt ? ', deliberately delayed artwork stayed hidden' : ''}`);
  } finally {
    await context.close();
  }
}

(async () => {
  await mkdir(frames, { recursive: true });
  const targets = process.argv.slice(2);
  if (!targets.length) throw Error('Specify chromium, firefox or webkit.');
  for (const engine of targets) {
    const browser = await playwright[engine].launch(process.env.RF_BROWSER_PATH ? { executablePath: process.env.RF_BROWSER_PATH } : {});
    try {
      for (const edition of process.env.RF_VERIFY_WEB_URL ? ['Web', 'Full', 'Lite'] : ['Full', 'Lite']) {
        await motion(browser, process.env.RF_BROWSER_NAME || engine, edition);
      }
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
