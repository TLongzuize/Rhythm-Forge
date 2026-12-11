const assert = require('node:assert/strict');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const engines = require('playwright-core');
const { serve } = require('./browser-lunar-forge.cjs');
const { openSeason } = require('./browser-seasonal-navigation.cjs');

const [engine='chromium',edition='Web'] = process.argv.slice(2);
const { version } = require('../package.json');
const root = resolve(process.env.RF_LUNAR_ARTIFACTS ?? 'artifacts/v'+version);
const pack = resolve(process.env.RF_LUNAR_PACK ?? 'artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack');
const evidence = resolve(process.env.RF_LUNAR_QA ?? 'artifacts/lunar-forge-2027/qa/multi-event');
const desktop={width:1280,height:820};
const winter='winter-forge-2026', lunar='lunar-forge-2027';
const winterPack='rhythm-forge.winter-2026', lunarPack='rhythmforge.lunar-forge-2027';
const hasWinter=edition!=='Lite';
const box=name=>({name,exact:true});
const action=name=>'[data-action="'+name+'"]';
const legacyDecoration='.winter-wreath,.winter-atmosphere,.winter-marquee,.winter-festoon';
const password='Seasonal isolation test';

async function starts(page) {
  await page.getByRole('button',box('Skip intro')).click();
  await page.locator('#rf-splash').waitFor({state:'hidden'});
  const welcome = page.locator(action('dismiss-winter'));
  if(await welcome.isVisible())await welcome.click();
}

const go=(page,route)=>page.locator('.lz-top [data-screen="'+route+'"]').click();
const packs=async page=>{
  await go(page,'library');
  await page.getByRole('button',box('Content Packs')).click();
};
const select=(page,id)=>page.locator(action('pack-select')+'[data-id="'+id+'"]').click();
const status=(page,message)=>page.locator('.rf-pack-status').filter({hasText:message}).waitFor();
const card=(page,event)=>page.locator('.rf-event-card[data-event-id="'+event+'"]');
const brand=event=>'[data-event-logo="'+event+'"]';
const capture=async (page,name)=>page.screenshot({path:resolve(evidence,engine+'-'+edition+'-'+name+'.png')});

async function install(page) {
  await page.locator('[data-pack-file]').setInputFiles(pack);
  await page.getByRole('button',box('Install pack')).click({timeout:120_000});
  await status(page,'LUNAR FORGE 2027 v1.0.0 is installed.');
}

async function toggle(page,id,enable) {
  await packs(page);
  await select(page,id);
  await page.getByRole('button',box(enable?'Enable':'Disable')).click();
  await status(page,enable?'Pack enabled.':'Pack disabled.');
}

async function assertHub(page,winterLabel,lunarLabel) {
  await go(page,'events');
  await page.getByRole('heading',box('Event Hub')).waitFor();
  for(const [event,label] of [[winter,winterLabel],[lunar,lunarLabel]]){
    const panel=card(page,event);
    await panel.getByText(label,{exact:true}).waitFor();
    assert.equal(await panel.locator(brand(event)).count(),1);
    assert.equal(await panel.locator('[data-event-logo]').count(),1);
    if(label==='Enabled'){
      await panel.locator('img[src]').evaluate(image=>image.decode());
    }
  }
  assert.equal(await page.locator('.app-shell').getAttribute('data-event-brand'),'');
  assert.equal(await page.locator(legacyDecoration).count(),0);
}

async function assertCampaign(page,event) {
  await card(page,event).getByRole('button',box(event===winter?'Enter Winter Forge':'Enter Lunar Forge')).click();
  await page.locator('.app-shell[data-event-brand="'+event+'"]').waitFor();
  assert.equal(await page.locator(brand(event)).count(),1);
  assert.equal(await page.locator(brand(event===winter?lunar:winter)).count(),0);
  if(event===lunar){
    await page.locator('.lf-hero img[src]').evaluate(image=>image.decode());
    assert.equal(await page.locator(legacyDecoration).count(),0);
    assert.equal(await page.locator('body.rf-winter-theme').count(),0);
    assert.equal(await page.locator(action('lunar-chapter')).count(),4);
  }
}

async function hearStage(page,event) {
  await page.locator(action('loader-start')).click();
  await page.locator('.rhythm-fullscreen-shell[data-event-brand="'+event+'"] #game-canvas').waitFor();
  const permission=page.locator(action('resume-audio'));
  if(await permission.isVisible())await permission.click();
  await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.25);
  await page.locator(action('pause-game')).click();
  await page.locator('.pause-overlay '+action('exit-game')).click();
}

async function saveDialog(page) {
  await go(page,'profile');
  await page.getByRole('button',box('Save manager')).click();
}

async function importSave(page, bytes, merge=false) {
  await page.locator('[data-save-file]').setInputFiles({name:'seasonal-test.rfsave',mimeType:'application/octet-stream',buffer:bytes});
  await page.locator('[data-save-form="inspect"] [name=password]').fill(password);
  await page.getByRole('button',box('Validate and preview')).click();
  await page.getByRole('button',box(merge?'Merge into local account':'Import account')).click();
  await page.getByText(merge?'Merge saved to the local account.':'Account imported and saved locally.',{exact:true}).waitFor();
}

async function exportSave(page,decodeRfSave) {
  const form=page.locator('[data-save-form="export"]');
  await form.locator('[name=password]').fill(password);
  await form.locator('[name=confirmation]').fill(password);
  const [file]=await Promise.all([page.waitForEvent('download'),form.getByRole('button',box('Export save')).click()]);
  return decodeRfSave(await readFile(await file.path()),{password});
}

async function mixedPassport(page) {
  const { decodeRfSave,encodeRfSave }=await import('../src/rf-save.js');
  const { LUNAR_STAGES }=await import('../src/lunar/story.js');
  const seed=await decodeRfSave(await readFile('tests/fixtures/v040-winter-completed.rfsave'));
  seed.modules.seasonal.data[lunar]={
    stages:Object.fromEntries(LUNAR_STAGES.slice(0,3).map(({id})=>[id,{
      normal:{accuracy:92,score:920_000,date:1795996800000,grade:'A',mastered:false},
    }])),
    seals:{},equipped:{},
  };
  const bytes=Buffer.from(await (await encodeRfSave(seed,{password})).arrayBuffer());
  await saveDialog(page);
  await importSave(page,bytes);
  await importSave(page,bytes,true);
  const initial=await exportSave(page,decodeRfSave);
  assert.deepEqual(initial.modules.seasonal.data[lunar],seed.modules.seasonal.data[lunar]);
  assert.deepEqual(initial.modules.seasonal.data[winter],seed.modules.seasonal.data[winter]);
  const checkpoint=page.locator('[data-save-form="checkpoint"]');
  await checkpoint.locator('[name=label]').fill('Both events');
  await checkpoint.getByRole('button',box('Create checkpoint')).click();
  const checkpointEntry=page.locator('.save-checkpoints li').filter({hasText:'Both events'});
  await checkpointEntry.waitFor();

  await openSeason(page,'lunar');
  await page.locator('.lf-stats').getByText('3/15',{exact:false}).waitFor();
  await page.getByRole('button',box('Lantern Seals')).click();
  await page.locator('.lf-seal').filter({hasText:'Clue available'}).first().locator('summary').click();
  await page.getByRole('button',box('Inspect the lantern')).filter({visible:true}).first().click();
  await page.getByText(/Discovered/).first().waitFor();
  await page.getByRole('button',box('Achievements and rewards')).click();
  const reward=page.locator('.lf-stage').filter({hasText:'Mộc Dương'});
  await reward.getByRole('button',box('Equip')).click();
  await reward.getByRole('button',box('Unequip')).waitFor();
  await saveDialog(page);
  const changed=await exportSave(page,decodeRfSave);
  assert.deepEqual(changed.modules.seasonal.data[winter],initial.modules.seasonal.data[winter]);
  assert.deepEqual(changed.modules.profile.data.winterEquipped,initial.modules.profile.data.winterEquipped);
  assert.deepEqual(changed.modules.ledger.data,initial.modules.ledger.data);
  assert.equal(changed.modules.seasonal.data[lunar].equipped.avatar,'moc-duong');
  assert.equal(Object.keys(changed.modules.seasonal.data[lunar].seals).length,1);

  await go(page,'profile');
  const owner=await page.locator('.profile-overview').getAttribute('data-account-id');
  await page.locator('[data-account-form="create"] [name="username"]').fill('New seasonal player');
  await page.getByRole('button',box('Create account')).click();
  await page.getByRole('heading',box('New seasonal player')).waitFor();
  await assertHub(page,hasWinter?'Enabled':'Web and Full editions','Enabled');
  await card(page,lunar).getByText('0 / 15 stages',{exact:true}).waitFor();
  await go(page,'profile');
  await page.locator('[data-account-form="switch"] select').selectOption(owner);
  await page.getByRole('button',box('Switch account')).click();
  await page.waitForFunction(id=>document.querySelector('.profile-overview')?.dataset.accountId===id,owner);

  await toggle(page,lunarPack,false);
  await saveDialog(page);
  const disabled=await exportSave(page,decodeRfSave);
  assert.deepEqual(disabled.modules.seasonal.data,changed.modules.seasonal.data);
  await checkpointEntry.getByRole('button',box('Restore')).click();
  await page.getByRole('dialog').getByRole('button',box('Restore checkpoint')).click();
  await page.getByText(/Checkpoint restored/).first().waitFor();
  const restored=await exportSave(page,decodeRfSave);
  assert.deepEqual(restored.modules.seasonal.data,initial.modules.seasonal.data);
  await toggle(page,lunarPack,true);
}

async function updateAndLiveIsolation(page,url) {
  const { decodeRfSave }=await import('../src/rf-save.js');
  const { inspectPack,slicePackAsset,writePackArchive }=await import('../src/packs/format.js');
  await saveDialog(page);
  const before=await exportSave(page,decodeRfSave);
  const actor=await page.context().newPage();
  try{
    await actor.goto(url,{waitUntil:'domcontentloaded'});
    await starts(actor);
    await openSeason(page,'lunar');
    await toggle(actor,winterPack,false);
    await page.bringToFront();
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await page.locator('.lf-hero '+brand(lunar)).waitFor();
    await assertHub(page,'Disabled','Enabled');
    await toggle(actor,winterPack,true);
    await page.bringToFront();
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await assertHub(page,'Enabled','Enabled');
    await assertCampaign(page,winter);
    await toggle(actor,lunarPack,false);
    await page.bringToFront();
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await page.locator('.winter-hero '+brand(winter)).waitFor();
    await assertHub(page,'Enabled','Disabled');
    await toggle(actor,lunarPack,true);
    await page.bringToFront();
  }finally{await actor.close();}
  const original=new Blob([await readFile(pack)]);
  const inspected=await inspectPack(original);
  const substitute=writePackArchive({...inspected.manifest,version:'1.0.1'},
    inspected.manifest.assets.map(asset=>slicePackAsset(original,inspected.entries[asset.path])));
  const fixture=resolve(evidence,'test-update.rfpack');
  await writeFile(fixture,new Uint8Array(await substitute.arrayBuffer()));
  await packs(page);
  // Settle the catalog refresh from opening Content Packs after the second tab closes.
  await page.locator('.rf-pack-storage > summary').click();
  await page.getByRole('button',box('Refresh storage')).click();
  await status(page,'Storage refreshed.');
  await select(page,lunarPack);
  await page.getByRole('button',box('Open Lunar Forge')).waitFor();
  await page.locator('[data-pack-file]').setInputFiles(fixture);
  try{
    await page.getByRole('button',box('Install update')).click({timeout:120_000});
  }catch(error){
    const message=await page.locator('.rf-pack-status').textContent();
    throw new Error(`Lunar update review: ${message}`,{cause:error});
  }
  await status(page,'v1.0.1 is installed.');
  await assertHub(page,'Enabled','Verified archive required');
  await saveDialog(page);
  assert.deepEqual((await exportSave(page,decodeRfSave)).modules.seasonal.data,before.modules.seasonal.data);
  await packs(page);
  await select(page,lunarPack);
  await page.getByRole('button',box('Roll back')).click();
  await page.getByRole('dialog').getByRole('button',box('Roll back')).click();
  await status(page,'Previous pack version restored.');
  await assertHub(page,'Enabled','Enabled');
  await saveDialog(page);
  assert.deepEqual((await exportSave(page,decodeRfSave)).modules.seasonal.data,before.modules.seasonal.data);
  console.log('PASS live independent toggles, unapproved Lunar update, rollback, and both passports preserved');
}

(async()=>{
  await mkdir(evidence,{recursive:true});
  const web=edition==='Web'?await serve():null;
  const browser=await engines[engine].launch();
  try{
    const context=await browser.newContext({viewport:desktop,reducedMotion:'reduce',acceptDownloads:true,offline:edition!=='Web'&&engine!=='webkit'});
    if(engine==='webkit'&&edition!=='Web')await context.route(/^https?:/,route=>route.abort());
    if(engine==='webkit')await context.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
    const page=await context.newPage();
    page.setDefaultTimeout(45_000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const url=web?.url??pathToFileURL(resolve(root,'Rhythm-Forge-v'+version+'-FORGE-UNIVERSE-'+edition+'.html')).href;
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await starts(page);
    const winterState=hasWinter?'Enabled':'Web and Full editions';
    await assertHub(page,winterState,'Optional Content Pack');
    if(hasWinter){
      await go(page,'settings');
      await page.locator('select[data-setting="theme"]').selectOption('winter-forge');
      // Full covers Lunar activation first. Web covers Winter already active before installation.
      if(edition==='Full')await toggle(page,winterPack,false);
    }
    await packs(page);
    await install(page);
    if(edition==='Full'){
      await assertHub(page,'Disabled','Enabled');
      await toggle(page,winterPack,true);
    }
    await assertHub(page,winterState,'Enabled');
    await capture(page,'hub-desktop');
    if(hasWinter){
      await assertCampaign(page,winter);
      await capture(page,'winter-desktop');
      await page.locator(action('winter-chapter')+'[data-id="village"]').click();
      await page.locator(action('winter-play')+'[data-id="lantern-trail"]').click();
      const introduction=page.locator(action('winter-start-stage'));
      if(await introduction.isVisible())await introduction.click();
      await page.locator('.osu-loader[data-event-brand="'+winter+'"] '+brand(winter)).waitFor();
      assert.equal(await page.locator(brand(lunar)).count(),0);
      await hearStage(page,winter);
      await assertHub(page,winterState,'Enabled');
    }
    await assertCampaign(page,lunar);
    await capture(page,'lunar-desktop');
    await page.locator(action('lunar-chapter')+'[data-id="forge"]').click();
    assert.ok(await page.locator(action('lunar-scene')+'[data-id="the-first-dawn"]').isDisabled());
    await page.locator(action('lunar-chapter')+'[data-id="market"]').click();
    await page.locator(action('lunar-scene')+'[data-id="market-at-559"]').click();
    assert.equal(await page.locator('#lf-dialog '+brand(lunar)).count(),1);
    await page.getByRole('button',box('Skip to stage')).click();
    await page.locator('.osu-loader[data-event-brand="'+lunar+'"] '+brand(lunar)).waitFor();
    assert.equal(await page.locator(legacyDecoration).count(),0);
    await capture(page,'lunar-loader');
    await hearStage(page,lunar);
    await go(page,'library');
    await page.locator('#song-source-filter').selectOption(lunarPack);
    await page.locator('.lz-card').filter({hasText:/MARKET AT 5:59/i}).click();
    await page.locator('[data-cover-brand="'+lunar+'"] img[src]').evaluate(image=>image.decode());
    if(hasWinter){
      await page.locator('#song-source-filter').selectOption(winterPack);
      await page.locator('[data-cover-brand="'+winter+'"] img[src]').evaluate(image=>image.decode());
    }
    await go(page,'practice');
    const form=page.locator('[data-practice-form="setlist"]');
    await form.locator('select[name=project]').selectOption('rfpack:'+lunarPack+':market-at-559');
    await form.locator('select[name=difficulty]').selectOption('normal');
    await form.getByRole('button',box('Add song')).click();
    await toggle(page,lunarPack,false);
    await assertHub(page,winterState,'Disabled');
    await go(page,'practice');
    await page.getByText(/MARKET AT 5:59 · normal · Content unavailable/i).waitFor();
    if(hasWinter){
      await toggle(page,winterPack,false);
      await assertHub(page,'Disabled','Disabled');
    }
    await toggle(page,lunarPack,true);
    if(hasWinter)await toggle(page,winterPack,true);
    await page.reload({waitUntil:'domcontentloaded'});
    await starts(page);
    await assertHub(page,winterState,'Enabled');
    for(const [name,width,height] of [['portrait',390,844],['landscape',844,390],['tablet',768,1024]]){
      await page.setViewportSize({width,height});
      await capture(page,'hub-'+name);
      const lunarCard=card(page,lunar);
      if(await page.locator('.rf-mobile-menu').isVisible()){
        await lunarCard.getByRole('button',box('Enter Lunar Forge')).click();
        await page.locator('.rf-mobile-menu [data-screen="events"]').click();
      }
      await lunarCard.getByRole('button',box('Enter Lunar Forge')).click();
      await page.locator('.lf-hero img[src]').evaluate(image=>image.decode());
      assert.equal(await page.locator(brand(winter)).count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      await capture(page,'lunar-'+name);
      await page.setViewportSize(desktop);
      await go(page,'events');
    }
    await mixedPassport(page);
    if(process.env.RF_SEASONAL_EXTENDED==='1'&&engine==='chromium'&&edition==='Web')await updateAndLiveIsolation(page,url);
    await packs(page);
    await select(page,lunarPack);
    await page.getByRole('button',box('Uninstall')).click();
    await page.getByRole('dialog').getByRole('button',box('Uninstall')).click();
    await status(page,'Pack files removed.');
    await assertHub(page,winterState,'Optional Content Pack');
    await card(page,lunar).getByText('3 / 15 stages',{exact:true}).waitFor();
    await packs(page);
    await install(page);
    await assertHub(page,winterState,'Enabled');
    await card(page,lunar).getByText('3 / 15 stages',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,browser.version(),edition,'event activation, loader and song artwork, responsive branding, account and encrypted save isolation, checkpoint restore, uninstall and reinstall');
  }finally{
    await browser.close();
    web?.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
