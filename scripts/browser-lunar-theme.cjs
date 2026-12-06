const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const browsers = require('playwright-core');
const { serve } = require('./browser-lunar-forge.cjs');

const [engine='chromium',edition='Full']=process.argv.slice(2);
const { version }=require('../package.json');
const root=resolve(process.env.RF_LUNAR_ARTIFACTS ?? 'artifacts/v'+version);
const pack=resolve(process.env.RF_LUNAR_PACK ?? 'artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack');
const evidence=resolve(process.env.RF_LUNAR_QA ?? 'artifacts/lunar-forge-2027/qa/theme');
const desktop={width:1440,height:900};
const homeViewports={
  home:desktop,
  'home-portrait':{width:390,height:844},
  'home-landscape':{width:844,height:390},
  'home-tablet':{width:768,height:1024},
};
const exact=name=>({name,exact:true});
const action=name=>'[data-action="'+name+'"]';
const go=(page,route)=>page.locator('.lz-top [data-screen="'+route+'"]').click();

async function start(page) {
  await page.getByRole('button',exact('Skip intro')).click();
  await page.locator('#rf-splash').waitFor({state:'hidden'});
  const welcome = page.locator(action('dismiss-winter'));
  if(await welcome.isVisible())await welcome.click();
}

async function packs(page) {
  await go(page,'library');
  await page.getByRole('button',exact('Content Packs')).click();
}

const themed=(page)=>page.locator('body.rf-lunar-theme');
const artReady=(page,id)=>page.waitForFunction(id=>document.body.style.getPropertyValue('--lf-theme-'+id).includes('blob:'),id);
const homeMenu=async(page,viewport)=>{
  await page.mouse.move(0,0);
  await page.setViewportSize(viewport);
  return page.locator('.lz-strip-btns').evaluate(async strip=>{
    // Resizing across the mobile breakpoint can animate the control strip.
    strip.getBoundingClientRect();
    const animations=strip.closest('.app-shell').getAnimations({subtree:true})
      .filter(animation=>Number.isFinite(animation.effect?.getComputedTiming().endTime));
    await Promise.allSettled(animations.map(animation=>animation.finished));
    return {
      markup:strip.outerHTML,
      layout:[...strip.querySelectorAll('.lz-logo,.lz-mb')].map(button=>{
        const {x,y,width,height}=button.getBoundingClientRect();
        return [x,y,width,height].map(Math.round);
      }),
    };
  });
};
const logoAppearance=(page,selector)=>page.locator(selector).evaluate(element=>{
  const style=getComputedStyle(element);
  return {
    markup:element.innerHTML,
    background:style.backgroundImage,
    border:style.border,
    radius:style.borderRadius,
    color:style.color,
    width:style.width,
    height:style.height,
  };
});
const capture=async(page,name)=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await page.screenshot({path:resolve(evidence,engine+'-'+edition+'-'+name+'.png'),animations:'disabled'});
};

(async()=>{
  await mkdir(evidence,{recursive:true});
  const web=edition==='Web'?await serve():null;
  const browser=await browsers[engine].launch();
  try{
    const page=await browser.newPage({viewport:desktop,reducedMotion:'reduce',offline:edition!=='Web'&&engine!=='webkit'});
    if(engine==='webkit'&&edition!=='Web')await page.context().route(/^https?:/,route=>route.abort());
    await page.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const url=web?.url??pathToFileURL(resolve(root,'Rhythm-Forge-v'+version+'-FORGE-UNIVERSE-'+edition+'.html')).href;
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.getByText('Click the logo to start',{exact:true}).waitFor();
    const welcomeLogo=await logoAppearance(page,'#rf-splash-logo');
    await start(page);
    assert.equal(await themed(page).count(),0);
    await packs(page);
    await page.locator('[data-pack-file]').setInputFiles(pack);
    await page.getByRole('button',exact('Install pack')).click({timeout:120000});
    await page.getByText(/LUNAR FORGE 2027 v1.0.0 is installed/).waitFor({timeout:120_000});
    assert.equal(await themed(page).count(),0);
    await go(page,'home');
    const classicMenus=new Map();
    for(const [name,viewport] of Object.entries(homeViewports)){
      classicMenus.set(name,await homeMenu(page,viewport));
    }
    await page.setViewportSize(desktop);
    await go(page,'library');
    const songLogo=await logoAppearance(page,'.lz-corner');
    const cardLogo=await logoAppearance(page,'.lz-card.active .lz-card-icon');
    await packs(page);
    await page.getByRole('button',exact('Use Lunar Forge theme')).click();
    await themed(page).waitFor();
    await go(page,'home');
    await artReady(page,'home');
    await page.locator('.osu-screen-home > .lf-theme-lanterns').waitFor();
    for(const [name,viewport] of Object.entries(homeViewports)){
      const classic=classicMenus.get(name);
      const lunar=await homeMenu(page,viewport);
      assert.equal(lunar.markup,classic.markup,name+' changed the Classic Home controls');
      assert.deepEqual(lunar.layout,classic.layout,name+' changed the Classic Home layout');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2), name+' home overflows');
      await capture(page,name);
    }
    await page.setViewportSize(desktop);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#rf-splash.lf-theme-welcome').waitFor();
    await artReady(page,'welcome');
    await page.getByText('Click the logo to start',{exact:true}).waitFor();
    assert.deepEqual(await logoAppearance(page,'#rf-splash-logo'),welcomeLogo);
    await capture(page,'welcome');
    await page.getByRole('button',exact('Start Rhythm Forge')).click();
    await page.locator('#rf-splash').waitFor({state:'hidden'});
    await page.getByRole('button',exact('Rhythm Forge menu')).click();
    await page.locator('.osu-screen-library').waitFor();
    if(edition!=='Lite'){
      await go(page,'winter');
      await page.locator('.winter-hero').waitFor();
      assert.equal(await themed(page).count(),0);
    }
    await go(page,'settings');
    await themed(page).waitFor();
    const choice=page.locator('select[data-setting="theme"]');
    assert.equal(await choice.inputValue(),'lunar-forge');
    await capture(page,'settings');
    await choice.selectOption('violet');
    await themed(page).waitFor({state:'detached'});
    await choice.selectOption('lunar-forge');
    await themed(page).waitFor();
    await go(page,'library');
    await page.getByRole('button',exact('Quick demo')).waitFor();
    assert.deepEqual(await logoAppearance(page,'.lz-corner'),songLogo);
    assert.deepEqual(await logoAppearance(page,'.lz-card.active .lz-card-icon'),cardLogo);
    await capture(page,'song-select');
    await page.getByRole('button',exact('Quick demo')).click();
    await themed(page).locator('.osu-loader .ol-logo .rf-brand-mark').waitFor();
    await capture(page,'loader');
    await page.locator(action('loader-start')).click();
    await themed(page).locator('#game-canvas').waitFor();
    const permission=page.locator(action('resume-audio'));
    if(await permission.isVisible())await permission.click();
    await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.25);
    await capture(page,'gameplay');
    await page.locator(action('pause-game')).click();
    await page.locator('.pause-overlay').waitFor();
    await capture(page,'pause');
    await page.locator('.pause-overlay '+action('exit-game')).click();
    if(process.env.RF_LUNAR_THEME_RESULTS==='1'&&engine==='chromium'&&edition==='Full'){
      await go(page,'library');
      await page.locator('.lz-card[data-id="project-rhythm-forge-demo"]').click();
      await page.locator(action('autoplay-project')+'[data-mode="perfect"]').click();
      await page.locator(action('loader-start')).click();
      const blocked=page.locator(action('resume-audio'));
      if(await blocked.isVisible())await blocked.click();
      await themed(page).locator('.osu-screen-results').waitFor({timeout:60_000});
      await capture(page,'results');
      console.log('PASS actual demo results use the Lunar theme');
    }
    await packs(page);
    await page.locator(action('pack-select')+'[data-id="rhythmforge.lunar-forge-2027"]').click();
    await page.getByRole('button',exact('Disable')).click();
    await page.getByText('Pack disabled.',{exact:true}).waitFor();
    await themed(page).waitFor({state:'detached'});
    await go(page,'home');
    await page.locator('.lz-strip-btns').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,browser.version(),edition,'Classic Home layout and original Welcome and Song Select logos, Lunar art, theme persistence, Winter identity, Settings, loader, gameplay, pause and disabled fallback');
  } finally { await browser.close(); web?.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
