const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');
const { openSeason } = require('./browser-seasonal-navigation.cjs');

const { version } = require('../package.json');
const artifactRoot=resolve(process.env.RF_LUNAR_ARTIFACTS);
const pack=resolve(process.env.RF_LUNAR_PACK ?? 'artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack');
const password='Lunar QA only · red thread';
const box=name=>({name,exact:true});
const nav=name=>'.lz-top [data-screen="'+name+'"]';
const inspectForm='[data-save-form="inspect"]';
const exportForm='[data-save-form="export"]';

(async()=>{
  const {encodeRfSave,decodeRfSave,inspectRfSave}=await import('../src/rf-save.js');
  const {LUNAR_EVENT_ID,LUNAR_ID,LUNAR_STAGES,LUNAR_SEALS}=await import('../src/lunar/story.js');
  const seed=await decodeRfSave(await readFile('tests/fixtures/v040-winter-completed.rfsave'));
  seed.modules.seasonal.data[LUNAR_EVENT_ID]={
    stages:Object.fromEntries(LUNAR_STAGES.slice(0,4).map(stage=>[stage.id,{
      normal:{accuracy:90,score:900_000,date:1795996800000,grade:'A',mastered:false},
    }])),
    seals:{[LUNAR_SEALS[0][0]]:1795996800000},
    equipped:{avatar:'moc-duong'},
  };
  seed.modules.contentPacks={version:1,data:[{id:LUNAR_ID,version:'1.0.0'}]};
  seed.manifest.moduleVersions.contentPacks=1;
  const bytes=Buffer.from(await (await encodeRfSave(seed,{password})).arrayBuffer());
  const browser=await chromium.launch();
  try{
    const open=async edition=>{
      const context=await browser.newContext({acceptDownloads:true,offline:true,reducedMotion:'reduce'});
      const page=await context.newPage();
      page.setDefaultTimeout(35_000);
      await page.goto(pathToFileURL(resolve(artifactRoot,'Rhythm-Forge-v'+version+'-FORGE-UNIVERSE-'+edition+'.html')).href);
      await page.getByRole('button',box('Skip intro')).click();
      await page.locator('#rf-splash').waitFor({state:'hidden'});
      if(await page.locator('[data-action="dismiss-winter"]').isVisible())await page.locator('[data-action="dismiss-winter"]').click();
      await page.locator(nav('profile')).click();
      await page.getByRole('button',box('Save manager')).click();
      return {context,page};
    };
    const importSave=async(page,buffer,merge=false)=>{
      await page.locator('[data-save-file]').setInputFiles({name:'lunar-encrypted-progress.rfsave',mimeType:'application/octet-stream',buffer});
      await page.locator(inspectForm+' [name=password]').fill(password);
      await page.getByRole('button',box('Validate and preview')).click();
      await page.getByRole('button',box(merge?'Merge into local account':'Import account')).click();
      await page.getByText(merge?'Merge saved to the local account.':'Account imported and saved locally.',{exact:true}).waitFor();
    };
    const exportSave=async page=>{
      await page.locator(exportForm+' [name=password]').fill(password);
      await page.locator(exportForm+' [name=confirmation]').fill(password);
      const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',box('Export save')).click()]);
      const binary=await readFile(await download.path());
      assert.equal((await inspectRfSave(binary)).encrypted,true);
      return binary;
    };
    const full=await open('Full');
    await importSave(full.page,bytes);
    assert.equal(await full.page.locator(nav('lunar')).count(),0);
    await full.page.locator(nav('library')).click();
    await full.page.getByRole('button',box('Content Packs')).click();
    await full.page.locator('[data-pack-file]').setInputFiles(pack);
    await full.page.getByRole('button',box('Install pack')).waitFor({timeout:120_000});
    await full.page.getByRole('button',box('Install pack')).click();
    await full.page.getByText(/LUNAR FORGE 2027 v1.0.0 is installed/).waitFor({timeout:120_000});
    await full.page.getByRole('button',box('Open Lunar Forge')).click();
    await full.page.locator('.lf-stats').getByText('4/15',{exact:false}).waitFor();
    await full.page.locator(nav('profile')).click();
    const switcher=full.page.locator('[data-account-form="switch"] select');
    const original=await full.page.locator('.profile-overview').getAttribute('data-account-id');
    await full.page.locator('[data-account-form="create"] [name="username"]').fill('Lunar QA second player');
    await full.page.getByRole('button',box('Create account')).click();
    await full.page.getByRole('heading',box('Lunar QA second player')).waitFor();
    await openSeason(full.page,'lunar');
    await full.page.waitForFunction(()=>document.querySelector('.lf-hero img')?.naturalWidth>0);
    await full.page.locator('.lf-stats').getByText('0/15',{exact:false}).waitFor();
    await full.page.locator(nav('profile')).click();
    await switcher.selectOption(original);
    await full.page.getByRole('button',box('Switch account')).click();
    await full.page.waitForFunction(owner=>document.querySelector('.profile-overview')?.dataset.accountId===owner,original);
    await openSeason(full.page,'lunar');
    await full.page.locator('.lf-stats').getByText('4/15',{exact:false}).waitFor();
    await full.page.locator(nav('profile')).click();
    await full.page.getByRole('button',box('Save manager')).click();
    const fullExport=await exportSave(full.page);
    const fullDecoded=await decodeRfSave(fullExport,{password});
    assert.equal(fullDecoded.manifest.gameVersion,version);
    assert.deepEqual(fullDecoded.modules.seasonal.data[LUNAR_EVENT_ID],seed.modules.seasonal.data[LUNAR_EVENT_ID]);
    assert.ok(fullDecoded.modules.contentPacks.data.some(({id})=>id===LUNAR_ID));
    await full.context.close();

    const lite=await open('Lite');
    await importSave(lite.page,fullExport);
    const checkpoint=lite.page.locator('[data-save-form="checkpoint"]');
    await checkpoint.locator('[name=label]').fill('Lunar before the river');
    await checkpoint.getByRole('button',box('Create checkpoint')).click();
    const entry=lite.page.locator('.save-checkpoints li').filter({hasText:'Lunar before the river'});
    await entry.waitFor();
    const branch=structuredClone(seed);
    branch.manifest.saveId=crypto.randomUUID();
    branch.manifest.revision++;
    branch.modules.seasonal.data[LUNAR_EVENT_ID].stages[LUNAR_STAGES[4].id]={
      hard:{accuracy:89,score:889_000,date:1795996801000,grade:'B',mastered:false},
    };
    branch.modules.seasonal.data[LUNAR_EVENT_ID].seals[LUNAR_SEALS[1][0]]=1795996801000;
    const other=Buffer.from(await (await encodeRfSave(branch,{password})).arrayBuffer());
    await importSave(lite.page,other,true);
    await importSave(lite.page,other,true);
    const liteExport=await exportSave(lite.page);
    const final=await decodeRfSave(liteExport,{password});
    assert.equal(final.manifest.gameVersion,version);
    const progress=final.modules.seasonal.data[LUNAR_EVENT_ID];
    assert.equal(Object.keys(progress.stages).length,5);
    assert.equal(progress.stages[LUNAR_STAGES[4].id].hard.score,889_000);
    assert.equal(Object.keys(progress.seals).length,2);
    assert.equal(progress.equipped.avatar,'moc-duong');
    assert.ok(final.modules.contentPacks.data.some(({id})=>id===LUNAR_ID));
    await entry.getByRole('button',box('Restore')).click();
    await lite.page.getByRole('dialog').getByRole('button',box('Restore checkpoint')).click();
    await lite.page.getByText(/Checkpoint restored/).first().waitFor();
    const restored=await decodeRfSave(await exportSave(lite.page),{password});
    assert.deepEqual(restored.modules.seasonal.data[LUNAR_EVENT_ID],seed.modules.seasonal.data[LUNAR_EVENT_ID]);
    await lite.context.close();
    console.log('PASS encrypted Full → Lite RF-USP, shared pack account isolation, repeated Smart Merge and Time Machine with missing pack');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
