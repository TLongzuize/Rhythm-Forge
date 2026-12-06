const assert = require('node:assert/strict');
const { openSeason } = require('./browser-seasonal-navigation.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const { version } = require('../package.json');
const dir = resolve('artifacts', `v${version}`);
const appUrl = pathToFileURL(resolve(dir, `Rhythm-Forge-v${version}-WINTER-FORGE-2026.html`)).href;
const menu = '.lz-strip-btns';
const screens = {
  library: '.lz-title', generator: '.gen-card', editor: '.editor-toolbar',
  tasks: '.generation-tasks', profile: '.profile-overview', saves: '.save-page',
  settings: '.settings-page', practice: '.account-page', versions: '.account-page', winter: '.winter-hero',
};
const layouts = {
  desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 },
  compact: { width: 320, height: 720 }, landscape: { width: 844, height: 390 },
  '360x640': {width:360,height:640}, '360x800': {width:360,height:800},
  '430x932': {width:430,height:932}, '600x960': {width:600,height:960},
  '1024x768': {width:1024,height:768}, '1280x800': {width:1280,height:800},
  '1920x1080': {width:1920,height:1080}, '2560x1080': {width:2560,height:1080},
};

async function assertHome(page, layout) {
  const order = await page.locator(menu).evaluate(strip => [...strip.children].map(child =>
    child.matches('.lz-logo-gap') ? child.querySelector('.lz-logo').dataset.action : child.querySelector('em').textContent));
  assert.deepEqual(order, ['settings', 'logo', 'play', 'edit', 'generate', 'import']);
  const cards = page.locator(`${menu} > .lz-mb`);
  const vertical = layouts[layout].width <= 820;
  const focus = await page.locator('.lz-strip-btns').evaluate(strip => getComputedStyle(strip).flexDirection);
  assert.equal(focus, vertical ? 'column' : 'row');
  const top = page.locator('.lz-top');
  const practice = top.getByRole('button', { name: 'Practice & setlists', exact: true });
  await practice.click({ trial: true });
  assert.equal(await page.locator('#main-content [data-screen="practice"]').count(), 0);
  const headerFits = await top.evaluate(header => [...header.querySelectorAll('button')].every(button => {
    const box = button.getBoundingClientRect();
    return box.width === 0 || (box.left >= 0 && box.right <= innerWidth + 1);
  }));
  assert.equal(headerFits, true, `${layout} clips the top navigation`);
  for (const card of await cards.all()) {
    await card.evaluate(button=>button.scrollIntoView({block:'center',behavior:'instant'}));
    const hit = await card.evaluate(button => {
      const box = button.getBoundingClientRect();
      const clicked = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return clicked?.closest('.lz-mb') === button;
    });
    assert.equal(hit, true, `${layout} covers ${await card.textContent()}`);
  }
  const banner = page.locator('.winter-spotlight');
  const bannerBox = await banner.boundingBox();
  const logoBox = await page.locator('.lz-logo').boundingBox();
  const lastButton = await cards.last().boundingBox();
  assert.ok(bannerBox.y >= Math.max(logoBox.y + logoBox.height, lastButton.y + lastButton.height), `${layout} banner covers menu`);
  await banner.getByRole('button', { name: 'Hide Winter Forge banner' }).click({ trial: true });
}

async function assertMotion(page, animated) {
  const expected = animated ? ['winter-ornament-sway', 'winter-ribbon', 'winter-bulb-wave', 'winter-snowfall', 'winter-star-sway', 'winter-aurora-drift']
    : ['none', 'none', 'none', 'none', 'none', 'none'];
  const motion = await page.locator('.osu-screen-home').evaluate(home => [
    getComputedStyle(home.querySelector('.winter-bauble')).animationName,
    getComputedStyle(home.querySelector('.winter-wreath-bow')).animationName,
    getComputedStyle(home.querySelector('.winter-festoon i')).animationName,
    getComputedStyle(home.querySelector('.winter-atmosphere'), '::after').animationName,
    getComputedStyle(home.querySelector('.winter-star')).animationName,
    getComputedStyle(home.querySelector('.winter-aurora')).animationName,
  ]);
  assert.deepEqual(motion, expected);
}

async function assertFestoon(festoon) {
  const errors = await festoon.evaluate(element => {
    const path = element.querySelector('path');
    const matrix = path.getScreenCTM();
    return [...element.querySelectorAll('.winter-socket')].map(socket => {
      const box = socket.getBoundingClientRect();
      const x = box.left + box.width/2;
      let left=0, right=path.getTotalLength();
      for(let step=0;step<16;step++){
        const middle=(left+right)/2;
        const point=path.getPointAtLength(middle).matrixTransform(matrix);
        if(point.x<x)left=middle;else right=middle;
      }
      const point=path.getPointAtLength((left+right)/2).matrixTransform(matrix);
      return Math.abs(point.y-box.top);
    });
  });
  assert.ok(errors.length >= 15 && errors.every(error=>error<2.2), JSON.stringify(errors));
}

async function verifyIntroAndHover(browser) {
  const page = await browser.newPage({offline:true, viewport:layouts.desktop});
  try {
    await page.goto(appUrl);
    await page.getByText('Click the logo to start').waitFor();
    await page.screenshot({path:resolve(dir,'qa/winter-intro-desktop.png')});
    await page.keyboard.press('Enter');
    const splash = page.locator('#rf-splash');
    const orbit = splash.locator('.rf-intro-orbit');
    await page.locator('#rf-splash.rf-intro-play').waitFor();
    assert.equal(await orbit.evaluate(node => getComputedStyle(node).animationName),'rf-intro-etch');
    await assertFestoon(splash.locator('.winter-festoon'));
    await page.locator('#rf-splash.rf-intro-leaving').waitFor();
    await splash.waitFor({state:'detached'});
    await page.locator('[data-action="dismiss-winter"]').press('Enter');
    const play = page.locator(`${menu} [data-screen="library"]`);
    for (const width of [1440, 1024]) {
      await page.mouse.move(2, 2);
      await page.setViewportSize({width,height:900});
      const base = Math.round(width*.14);
      await page.waitForFunction(base => Math.abs(document.querySelector('.lz-strip-btns [data-screen="library"]').offsetWidth - base) <= 1,base);
      await play.hover();
      await page.waitForFunction(base => document.querySelector('.lz-strip-btns [data-screen="library"]').offsetWidth > base + 15,base);
      const last = await page.locator(`${menu} [data-action="choose-audio"]`).boundingBox();
      assert.ok(last.x + last.width / 2 < width, 'the last control remains reachable');
      await page.mouse.move(2, 2);
      await page.waitForFunction(base => Math.abs(document.querySelector('.lz-strip-btns [data-screen="library"]').offsetWidth - base) <= 1,base);
    }
    for (const during of [false,true]) {
      await page.locator('.lz-top [data-screen="home"]').click();
      if(during){
        await page.locator('#rf-splash-logo').press('Enter');
        await page.locator('#rf-splash.rf-intro-play').waitFor();
      }
      await page.getByRole('button',{name:'Skip intro'}).click();
      await page.locator('#rf-splash.rf-intro-leaving').waitFor();
      assert.equal(await splash.evaluate(node=>getComputedStyle(node).transitionDuration), '0.28s');
      await splash.waitFor({state:'detached'});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    const still = await play.evaluate(button => button.offsetWidth);
    await play.hover();
    assert.equal(await play.evaluate(button => button.offsetWidth),still);
    await page.locator('.lz-top [data-screen="home"]').click();
    await page.locator('#rf-splash-logo').press('Enter');
    assert.equal(await page.locator('#rf-splash.rf-intro-play').count(),0);
    await splash.waitFor({state:'detached'});
    await page.locator('.lz-top [data-screen="library"]').click();
    const dock=page.locator('.rf-library-dock');
    const atBottom=await dock.evaluate(node=>Math.abs(innerHeight-node.getBoundingClientRect().bottom)<1);
    assert.equal(atBottom,true);
    console.log('PASS intro, skip fades before and during animation, reduced motion, curved bulbs, desktop hover and bottom dock');
  } finally { await page.close(); }
}

async function verifyTouchScroll(browser) {
  const page = await browser.newPage({offline:true, hasTouch:true, isMobile:true, viewport:layouts.phone,reducedMotion:'reduce'});
  const cdp = await page.context().newCDPSession(page);
  try {
    await page.goto(appUrl);
    await page.getByText('Click the logo to start').waitFor();
    await page.locator('#rf-splash-logo').tap();
    await page.locator('[data-action="dismiss-winter"]').tap();
    await page.evaluate(() => {
      const charts=createDemoCharts().map(result=>result.chart);
      state.projects=Array.from({length:28},(_,index)=>({
        id:'scroll-fixture-'+index,title:`Scroll song ${index+1}`,audioName:'forge-demo.wav',
        audioDurationMs:24000,createdAt:1,updatedAt:1,charts,
      }));
    });
    await page.locator('.lz-top [data-screen="library"]').tap();
    const cards = page.locator('.lz-card[data-action="select-song"]');
    const selected = await page.locator('.lz-card.active').getAttribute('data-id');
    for (const viewport of [layouts.phone,layouts.compact,layouts.landscape,{width:1024,height:768}]) {
      await page.setViewportSize(viewport);
      assert.equal(await page.locator('.rf-library-dock').evaluate(dock=>Math.abs(innerHeight-dock.getBoundingClientRect().bottom)<1),true);
      const last = cards.last();
      await last.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => scrollY > 400);
      const point = await page.evaluate(() => {
        const top = document.querySelector('.lz-top').getBoundingClientRect().bottom;
        const bottom = document.querySelector('.lz-foot-bar').getBoundingClientRect().top;
        for (let y=top+24;y<bottom-32;y+=10) {
          if(document.elementFromPoint(innerWidth/2,y)?.closest('.lz-card'))return {x:Math.floor(innerWidth/2),y:Math.floor(y)};
        }
      });
      assert.ok(point, `a card is touchable above the footer at ${viewport.width}px`);
      const previous = await page.evaluate(() => scrollY);
      const destination = Math.min(viewport.height-130,point.y+155);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      for (let i=1;i<=8;i++) {
        const y=Math.round(point.y+(destination-point.y)*i/8);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x,y}]});
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(before => scrollY < before-35,previous);
      assert.equal(await page.locator('.lz-card.active').getAttribute('data-id'),selected);
      const panelScroll = await page.locator('.lz-list-scroll').evaluate(list => list.scrollTop);
      assert.equal(panelScroll,0);
    }
    await cards.last().locator('.lz-card-t').tap();
    assert.equal(await page.locator('.lz-card.active').getAttribute('data-id'),'scroll-fixture-27');
    console.log('PASS real touch swipes starting on song cards at phone, landscape and tablet sizes, without accidental selection');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    if(process.env.RF_VERIFY_INTRO_SCROLL_ONLY==='1'){
      await verifyIntroAndHover(browser);
      await verifyTouchScroll(browser);
      return;
    }
    const page = await browser.newPage({ offline: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(appUrl);
    await page.getByText('Click the logo to start').waitFor();
    assert.equal(await page.locator('.rf-splash-ver').textContent(), `v${version}`);
    await page.locator('#rf-splash-logo').press('Enter');
    await page.locator('[data-action="dismiss-winter"]').press('Enter');
    await assertMotion(page, false);
    for (const [name, viewport] of Object.entries(layouts)) {
      await page.setViewportSize(viewport);
      await assertHome(page, name);
      await assertFestoon(page.locator('#main-content .winter-festoon'));
      await page.evaluate(() => scrollTo(0, 0));
      if (name === 'desktop' || name === 'phone') await page.screenshot({path:resolve(dir, `qa/winter-theme-home-${name}.png`), fullPage: true});
    }

    await page.setViewportSize(layouts.phone);
    await page.locator('.lz-top').getByRole('button', { name: 'Practice & setlists', exact: true }).tap();
    await page.locator('.osu-screen-practice').waitFor();
    await page.locator('.lz-top [data-screen="home"]').tap();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await assertMotion(page, true);
    const ornament = page.locator('.winter-bauble').first();
    const start = await ornament.evaluate(item => getComputedStyle(item).transform);
    await page.waitForFunction(previous => getComputedStyle(document.querySelector('.winter-bauble')).transform !== previous, start);
    await page.locator('.lz-top [data-screen="settings"]').tap();
    const setting = page.locator('button[data-setting="reducedMotion"]');
    await setting.tap();
    assert.equal(await setting.getAttribute('aria-checked'), 'true');
    await page.locator('.lz-top [data-screen="home"]').tap();
    await assertMotion(page, false);
    await page.locator('.lz-top [data-screen="settings"]').tap();
    await setting.tap();
    assert.equal(await setting.getAttribute('aria-checked'), 'false');
    await page.locator('.lz-top [data-screen="home"]').tap();
    await assertMotion(page, true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await assertMotion(page, false);

    await page.locator(`${menu} [data-screen="settings"]`).tap();
    await page.locator('.osu-screen-settings').waitFor();
    await page.locator('.lz-top [data-screen="home"]').tap();
    await page.locator(`${menu} [data-screen="library"]`).tap();
    await page.locator('.osu-screen-library').waitFor();
    await page.locator('.lz-top [data-screen="home"]').tap();
    await page.locator(`${menu} .lz-logo`).tap();
    await page.locator('.osu-screen-library').waitFor();
    await page.locator('.lz-top [data-screen="home"]').tap();
    await page.locator(`${menu} [data-screen="generator"]`).tap();
    await page.locator('.gen-card').waitFor();
    await page.locator('.lz-top [data-screen="home"]').tap();
    const picker = page.waitForEvent('filechooser');
    await page.locator(`${menu} [data-action="choose-audio"]`).tap();
    await picker;
    await page.evaluate(() => { state.chart = createDemoCharts()[1].chart; });
    await page.locator(`${menu} [data-screen="editor"]`).tap();
    await page.locator('.editor-toolbar').waitFor();

    for (const [name, viewport] of Object.entries(layouts).filter(([key])=>key!=='compact')) {
      await page.setViewportSize(viewport);
      for (const [screen, anchor] of Object.entries(screens)) {
        await page.evaluate(target => { route(target); scrollTo(0, 0); }, screen);
        const shell = page.locator(`.osu-screen-${screen}.osu-festival`);
        await shell.locator(anchor).waitFor();
        await assertFestoon(shell.locator('.lz-top .winter-festoon'));
        if (screen !== 'editor') await shell.locator('.winter-page-seal').waitFor();
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2);
        assert.equal(fits, true, `${screen} overflows at ${name}`);
        if(['desktop','phone','360x640','landscape','2560x1080'].includes(name))await page.screenshot({path:resolve(dir, `qa/refinement-${screen}-${name}.png`)});
      }
    }

    await page.setViewportSize(layouts.phone);
    await page.evaluate(()=>route('library'));
    const options=page.getByRole('button',{name:'Options',exact:true});
    await options.click();
    const dialog=page.getByRole('dialog',{name:'Song options'});
    await dialog.locator('[data-setting="practiceMode"]').click();
    await dialog.getByText(/Unranked|Select a chart/).waitFor();
    await dialog.locator('[data-setting="practiceMode"]').click();
    await page.screenshot({path:resolve(dir,'qa/refinement-options-phone.png')});
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert.ok(await options.evaluate(node=>document.activeElement===node));
    await page.evaluate(()=>{changeSetting('theme','violet',false);route('home');});
    assert.equal(await page.locator('.osu-screen-home .winter-wreath').count(),0);
    await page.reload();
    await page.locator('#rf-splash-logo').waitFor();
    await page.locator('.rf-splash-skip').click();
    await page.locator('#rf-splash').waitFor({state:'detached'});
    await page.locator('.osu-screen-home').waitFor();
    assert.equal(await page.locator('.osu-screen-home .winter-wreath').count(),0);
    await openSeason(page,'winter');
    await page.locator('.osu-screen-winter.osu-festival').waitFor();
    await page.locator('[data-action="winter-chapter"][data-id="summit"]').click();
    assert.equal(await page.locator('.winter-credits').count(),1);
    await page.locator('[data-action="winter-chapter"][data-id="village"]').click();
    await page.locator('[data-action="winter-play"][data-id="lantern-trail"]').click();
    const round = page.locator('[data-action="winter-start-stage"]');
    if (await round.count()) await round.click();
    await page.locator('.osu-loader.osu-festival .winter-wreath').waitFor();
    await page.locator('[data-action="loader-start"]').click();
    await page.locator('#game-canvas').waitFor();
    assert.equal(await page.locator('#root .osu-festival, #root .winter-atmosphere, #root .winter-wreath').count(), 0);
    await page.evaluate(() => finishGame());
    const result = page.locator('.osu-screen-results.osu-festival');
    await result.locator('.winter-page-seal').waitFor();
    await page.screenshot({path:resolve(dir,'qa/winter-theme-results-phone.png')});
    assert.deepEqual(errors, []);
    console.log(`PASS v${version}, top Practice navigation, original Home order, mandatory viewport checks, actual ornament movement, both Reduced Motion settings, and all themed routes outside gameplay`);
    await page.close();
    await verifyIntroAndHover(browser);
    await verifyTouchScroll(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
