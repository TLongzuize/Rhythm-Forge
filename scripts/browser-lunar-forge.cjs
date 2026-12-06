const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createReadStream } = require('node:fs');
const { createHash } = require('node:crypto');
const { mkdir, readFile, stat, writeFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const engines = require('playwright-core');
const { openSeason } = require('./browser-seasonal-navigation.cjs');

const [engine='chromium',edition='Web',naturalStage] = process.argv.slice(2);
const { version } = require('../package.json');
const artifactRoot = resolve(process.env.RF_LUNAR_ARTIFACTS ?? 'artifacts/v' + version);
const output = resolve(process.env.RF_LUNAR_QA ?? 'artifacts/lunar-forge-2027/qa');
const pack = resolve(process.env.RF_LUNAR_PACK ?? 'artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack');
const basename = 'Rhythm-Forge-v' + version + '-FORGE-UNIVERSE';
const action = name => '[data-action="'+name+'"]';
const nav = screen => '.lz-top [data-screen="'+screen+'"]';
const box = name => ({name,exact:true});

async function serve() {
  const root = resolve(process.env.RF_LUNAR_WEB_ROOT ?? 'dist');
  const mime = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.mp3':'audio/mpeg','.wav':'audio/wav',
    '.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
  const server = createServer(async(req,res)=>{
    try{
      const pathname = new URL(req.url,'http://localhost').pathname;
      const file = resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
      if(!file.startsWith(root+sep))throw Error('Invalid asset');
      const size = (await stat(file)).size;
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
      const headers = {'Content-Type':mime[extname(file)] ?? 'application/octet-stream','Accept-Ranges':'bytes'};
      if(range){
        const start=Number(range[1]), end=range[2]?Math.min(size-1,Number(range[2])):size-1;
        if(start>end){res.writeHead(416).end();return;}
        res.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+size});
        createReadStream(file,{start,end}).pipe(res);
      }else{
        res.writeHead(200,{...headers,'Content-Length':size});
        req.method==='HEAD'?res.end():createReadStream(file).pipe(res);
      }
    }catch{res.writeHead(404).end();}
  });
  await new Promise((done,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',done);});
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()};
}

async function seedChapter(page, stage) {
  const { decodeRfSave, encodeRfSave } = await import('../src/rf-save.js');
  const { LUNAR_EVENT_ID, LUNAR_STAGES } = await import('../src/lunar/story.js');
  const save = await decodeRfSave(await readFile('tests/fixtures/v040-winter-completed.rfsave'));
  const prefix=LUNAR_STAGES.slice(0,LUNAR_STAGES.findIndex(item=>item.id===stage));
  save.modules.seasonal.data[LUNAR_EVENT_ID]={
    stages:Object.fromEntries(prefix.map(item=>[item.id,{easy:{score:850_000,accuracy:95,grade:'S',date:1795996800000,mastered:false}}])),
    seals:{},equipped:{},
  };
  const encoded=Buffer.from(await (await encodeRfSave(save)).arrayBuffer());
  await page.locator(nav('profile')).click();
  await page.getByRole('button',box('Save manager')).click();
  await page.locator('[data-save-file]').setInputFiles({name:'lunar-scripted-checkpoint.rfsave',mimeType:'application/octet-stream',buffer:encoded});
  await page.getByRole('button',box('Validate and preview')).click();
  await page.getByRole('button',box('Import account')).click();
  await page.getByText('Account imported and saved locally.',{exact:true}).waitFor();
}

async function lifecycle(page) {
  const {inspectPack,slicePackAsset,writePackArchive} = await import('../src/packs/format.js');
  const packContents=await readFile(pack);
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
  const original=new Blob([packContents]);
  const inspected=await inspectPack(original);
  const update=writePackArchive({...inspected.manifest,version:'1.0.1'},
    inspected.manifest.assets.map(asset=>slicePackAsset(original,inspected.entries[asset.path])));
  const fixture=resolve(output,'lifecycle-update-fixture.rfpack');
  await writeFile(fixture,new Uint8Array(await update.arrayBuffer()));
  const status=text=>page.locator('.rf-pack-status').filter({hasText:text}).waitFor({timeout:120_000});
  const selected=page.locator(action('pack-select')+'[data-id="rhythmforge.lunar-forge-2027"]');
  const manager=async()=>{
    await page.locator(nav('library')).click();
    await page.getByRole('button',box('Content Packs')).click();
    await selected.click();
  };
  await manager();
  await page.getByRole('button',box('Validate')).click();
  await status('All installed assets passed validation.');
  const [download]=await Promise.all([
    page.waitForEvent('download',{timeout:120_000}),
    page.getByRole('button',box('Export')).click(),
  ]);
  assert.equal(sha(await readFile(await download.path())),sha(packContents));
  await page.getByRole('button',box('Disable')).click();
  await status('Pack disabled.');
  assert.equal(await page.locator(nav('lunar')).count(),0);
  assert.equal(await page.getByRole('button',box('Open Lunar Forge')).count(),0);
  await page.getByRole('button',box('Enable')).click();
  await status('Pack enabled.');
  await page.getByRole('button',box('Open Lunar Forge')).waitFor();
  await page.locator('[data-pack-file]').setInputFiles(fixture);
  await page.getByRole('button',box('Install update')).waitFor({timeout:120_000});
  await page.getByRole('button',box('Install update')).click();
  await status('v1.0.1 is installed.');
  assert.equal(await page.locator(nav('lunar')).count(),0);
  assert.equal(await page.getByRole('button',box('Open Lunar Forge')).count(),0);
  await page.getByRole('button',box('Roll back')).click();
  await page.getByRole('dialog').getByRole('button',box('Roll back')).click();
  await status('Previous pack version restored.');
  await openSeason(page,'lunar');
  await page.locator('.lf-hero img').waitFor();
  await manager();
  await page.locator('[data-pack-file]').setInputFiles(pack);
  await page.getByRole('button',box('Repair pack')).waitFor({timeout:120_000});
  await page.getByRole('button',box('Repair pack')).click();
  await status('v1.0.0 is installed.');
  await page.getByRole('button',box('Uninstall')).click();
  await page.getByRole('dialog').getByRole('button',box('Uninstall')).click();
  await status('Pack files removed.');
  assert.equal(await page.locator(nav('lunar')).count(),0);
  assert.equal(await selected.count(),0);
  await page.locator('[data-pack-file]').setInputFiles(pack);
  await page.getByRole('button',box('Install pack')).waitFor({timeout:120_000});
  await page.getByRole('button',box('Install pack')).click();
  await status('v1.0.0 is installed.');
  await openSeason(page,'lunar');
  await page.locator('.lf-hero img').waitFor();
  console.log('PASS lifecycle, byte-identical export, trust rejected for unapproved update, rollback, repair and reinstall');
}

async function playNatural(page,stage) {
  const chart=JSON.parse(await readFile(resolve('content/lunar-forge-2027/charts',stage+'-easy.json'),'utf8'));
  const result=await page.evaluate(async chart=>{
    const audio=document.querySelector('#global-audio');
    const keys=['d','f','j','k'];
    const keyEvents=chart.notes.flatMap(note=>[
      {ms:note.timeMs,lane:note.lane,type:'keydown'},
      {ms:note.endTimeMs??note.timeMs+25,lane:note.lane,type:'keyup'},
    ]).sort((a,b)=>a.ms-b.ms || (a.type==='keyup'?-1:1));
    let cursor=0, last=0;
    return await new Promise((done,fail)=>{
      const start=performance.now();
      const timer=setInterval(()=>{
        last=Math.max(last,audio.currentTime);
        if(audio.playbackRate!==1){clearInterval(timer);fail(Error('unexpected playback rate'));return;}
        const wall=performance.now()-start;
        if(wall>chart.metadata.audioDurationMs+40_000){clearInterval(timer);fail(Error('natural playback timeout at '+last));return;}
        if(!audio.paused){
          const time=audio.currentTime*1000;
          while(keyEvents[cursor]?.ms<=time){
            const event=keyEvents[cursor++],key=keys[event.lane];
            document.dispatchEvent(new KeyboardEvent(event.type,{key,code:'Key'+key.toUpperCase(),bubbles:true}));
          }
        }
        const meter=document.querySelector('#lf-boss-hud meter');
        if((audio.ended||!document.querySelector('#game-canvas'))&&wall>5000&&document.querySelector('#lf-dialog,.osu-results')){
          clearInterval(timer);
          done({duration:audio.duration,progress:last,eventsSent:cursor,totalEvents:keyEvents.length,
            playbackRate:audio.playbackRate,bossHealth:meter?.value??null});
        }
      },5);
    });
  },chart);
  assert.ok(result.progress >= result.duration-1,JSON.stringify(result));
  assert.ok(result.eventsSent >= result.totalEvents-1,JSON.stringify(result));
  console.log('NATURAL',JSON.stringify(result));
  await page.locator('.lf-result').getByText(/^(Stage cleared|Chapter complete)$/).waitFor({timeout:20_000});
  await page.locator('.lf-result').getByText(/Boss HP 0%/).waitFor();
  const aftermath=page.locator('#lf-dialog');
  await aftermath.waitFor({state:'visible'});
  await page.screenshot({path:resolve(output,engine+'-'+edition+'-'+stage+'-aftermath.png')});
  await aftermath.getByRole('button',box('Close scene')).click();
  await aftermath.waitFor({state:'hidden'});
  assert.equal(await page.locator('.lf-result [data-event-logo="lunar-forge-2027"]').count(),1);
  assert.equal(await page.locator('.osu-screen-results .winter-atmosphere').count(),0);
  await page.screenshot({path:resolve(output,engine+'-'+edition+'-'+stage+'-results.png')});
  if(stage==='the-first-dawn'){
    await page.getByRole('button',box('Open epilogue')).click();
    await page.getByRole('heading',box('Expedition complete')).waitFor();
    await page.screenshot({path:resolve(output,engine+'-'+edition+'-'+stage+'-completion.png')});
    await page.getByRole('button',box('Watch epilogue')).click();
    await page.locator('#lf-dialog.lf-dialog-finale [data-event-logo="lunar-forge-2027"]').waitFor();
    await page.getByRole('button',box('Close scene')).click();
  }
}

module.exports = { serve };

if(require.main===module)(async()=>{
  const web=edition==='Web'?await serve():null;
  const url=web?.url ?? pathToFileURL(resolve(artifactRoot,basename+'-'+edition+'.html')).href;
  const browser=await engines[engine].launch();
  const errors=[], automaticPackRequests=[];
  try{
    await mkdir(output,{recursive:true});
    const viewport=naturalStage?{width:1440,height:900}:{width:390,height:844};
    const context=await browser.newContext({viewport,hasTouch:!naturalStage,acceptDownloads:true,reducedMotion:'reduce'});
    await context.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
    const page=await context.newPage();
    page.setDefaultTimeout(25_000);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(/\.rfpack(?:[?#]|$)/i.test(request.url()))automaticPackRequests.push(request.url());});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('meta[name="application-version"]').getAttribute('content'), version);
    assert.equal(await page.locator('meta[name="rhythm-forge-edition"]').getAttribute('content'), edition.toLowerCase());
    await page.getByRole('button',box('Skip intro')).click();
    await page.locator('#rf-splash').waitFor({state:'hidden'});
    if(await page.locator(action('dismiss-winter')).isVisible())await page.locator(action('dismiss-winter')).click();
    assert.equal(await page.locator(nav('lunar')).count(),0);
    await page.locator(nav('library')).click();
    assert.ok(await page.getByRole('button',box('Quick demo')).isEnabled());
    await page.getByRole('button',box('Content Packs')).click();
    assert.equal(await page.locator(action('pack-select')+'[data-id="rhythmforge.lunar-forge-2027"]').count(),0);
    assert.equal(await page.getByRole('button',box('Open Lunar Forge')).count(),0);
    await page.locator('[data-pack-file]').setInputFiles(pack);
    await page.getByRole('button',box('Install pack')).waitFor({timeout:120_000});
    await page.getByRole('button',box('Install pack')).click();
    await page.getByText(/LUNAR FORGE 2027 v1.0.0 is installed/).waitFor({timeout:120_000});
    await page.getByRole('button',box('Open Lunar Forge')).waitFor();
    if(naturalStage&&naturalStage!=='market-at-559'){
      await seedChapter(page,naturalStage);
      await openSeason(page,'lunar');
    }else await page.getByRole('button',box('Open Lunar Forge')).click();
    await page.waitForFunction(()=>document.querySelector('.lf-hero img')?.naturalWidth>0);
    await page.waitForFunction(()=>document.querySelector('.lf-hero')?.getBoundingClientRect().top<innerHeight);
    await page.locator('[data-lunar-difficulty]').selectOption('easy');
    if(!naturalStage){
      for(const [label,width,height] of [
        ['small-mobile',360,640],['standard-mobile',390,844],['large-mobile',430,932],
        ['mobile-landscape',844,390],['small-tablet',600,960],['tablet',768,1024],
        ['tablet-landscape',1024,768],['laptop',1280,800],['full-hd',1920,1080],['ultrawide',2560,1080],
      ]){
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),label+' overflow');
        if(['standard-mobile','mobile-landscape','tablet','laptop'].includes(label))
          await page.screenshot({path:resolve(output,engine+'-'+edition+'-hub-'+label+'.png')});
      }
      await page.setViewportSize(viewport);
      await page.getByRole('button',box('Achievements and rewards')).click();
      await page.screenshot({path:resolve(output,engine+'-'+edition+'-achievements.png')});
      assert.equal(await page.locator('.lf-achievements article').count(),18);
      await page.getByRole('button',box('Lantern Seals')).click();
      await page.screenshot({path:resolve(output,engine+'-'+edition+'-seals.png')});
      assert.equal(await page.locator('.lf-seal').count(),12);
      await page.getByRole('button',box('Credits')).click();
      assert.equal(await page.locator('.lf-credits li').count(),15);
      await page.getByRole('button',box('Expedition')).click();
    }
    if(edition==='Web'){
      if(engine==='webkit'){
        await context.route(/^https?:/,route=>route.abort());
        const blocked=await page.evaluate(async()=>await fetch('./index.html?lunar-offline-probe=1',{cache:'no-store'}).then(()=>false,()=>true));
        assert.equal(blocked,true);
      }else await context.setOffline(true);
    }
    const stage=naturalStage ?? 'market-at-559';
    const control=page.locator(action('lunar-scene')+'[data-id="'+stage+'"]');
    await control.click();
    await page.locator('#lf-dialog').waitFor();
    await page.getByRole('button',box('Next')).click();
    await page.locator('.lf-portrait').evaluate(async image=>await image.decode());
    await page.screenshot({path:resolve(output,engine+'-'+edition+'-'+stage+'-dialog.png')});
    await page.getByRole('button',box('Skip to stage')).click();
    await page.getByRole('button',box('Start now')).waitFor({timeout:45_000});
    await page.getByRole('button',box('Start now')).click();
    await page.locator('#game-canvas').waitFor();
    if(await page.locator(action('resume-audio')).isVisible())await page.locator(action('resume-audio')).click();
    if(naturalStage)await playNatural(page,naturalStage);
    else{
      await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.25);
      await page.getByRole('button',box('Pause game')).click();
      await page.locator('#game-pause-overlay').waitFor();
      await page.getByRole('button',box('Continue')).click();
      await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>1);
    }
    if(process.env.RF_LUNAR_LIFECYCLE==='1'){
      await context.setOffline(false);
      await page.locator(action('exit-game')+':visible').first().click();
      await lifecycle(page);
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(automaticPackRequests,[]);
    console.log('PASS',engine,browser.version(),edition,stage,naturalStage?'natural 1× playback and scripted input':'base without Lunar, separate pack install and hub, 10 layouts, dialogue, local audio and Pause');
  }finally{await browser.close();web?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
