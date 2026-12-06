const assert=require('node:assert/strict');
const { createHash }=require('node:crypto');
const { readFile }=require('node:fs/promises');
const { pathToFileURL }=require('node:url');
const { chromium }=require('playwright-core');

(async()=>{
  const [file,pack]=process.argv.slice(2);
  assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),
    '7ec88476abe32d970ad80d378562c06a29c2db9c82a7a7a9a30395c996c7a5f8');
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext({offline:true,viewport:{width:1024,height:768},reducedMotion:'reduce'});
    const page=await context.newPage();
    page.setDefaultTimeout(35_000);
    await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Skip intro',exact:true}).click();
    await page.locator('#rf-splash').waitFor({state:'hidden'});
    await page.locator('.lz-top [data-screen="library"]').click();
    await page.getByRole('button',{name:'Content Packs',exact:true}).click();
    await page.locator('[data-pack-file]').setInputFiles(pack);
    await page.getByRole('button',{name:'Install pack',exact:true}).waitFor({timeout:120_000});
    await page.getByRole('button',{name:'Install pack',exact:true}).click();
    await page.getByText(/LUNAR FORGE 2027 v1.0.0 is installed/).waitFor({timeout:120_000});
    await page.locator('.lz-top [data-screen="library"]').click();
    await page.locator('.lz-card').filter({hasText:'MARKET AT 5:59'}).click();
    await page.getByRole('button',{name:'Play',exact:true}).first().click();
    await page.locator('[data-action="loader-start"]').click();
    await page.locator('#game-canvas').waitFor();
    await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.6);
    assert.equal(await page.locator('.lz-top [data-screen="lunar"]').count(),0);
    console.log('PASS original v0.5.0 Lite HTML: install, song selection and local Lunar audio');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
