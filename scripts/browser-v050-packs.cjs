const assert = require('node:assert/strict');
const http = require('node:http');
const { createReadStream } = require('node:fs');
const { mkdir, mkdtemp, readFile, stat, writeFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright-core');

const output = resolve(process.env.RF_QA_ROOT || 'artifacts/v0.5.0');
const evidence = resolve(process.env.RF_QA_EVIDENCE || 'artifacts/v0.5.0/qa/packs');
const basename = process.env.RF_QA_BASENAME || 'Rhythm-Forge-v0.5.0-FORGE-UNIVERSE';
const full = resolve(output, basename + '-Full.html');
const lite = resolve(output, basename + '-Lite.html');
const sample = resolve(output, 'First-Signal.rfpack');
const winter = 'rhythm-forge.winter-2026';
const first = 'forge-sdk.first-signal';
const config = [
  ['small-mobile', 360, 640], ['android', 360, 800], ['iphone', 390, 844], ['large-mobile', 430, 932],
  ['landscape', 844, 390], ['small-tablet', 600, 960], ['tablet-landscape', 1024, 768],
  ['laptop', 1280, 800], ['desktop', 1920, 1080], ['ultrawide', 2560, 1080],
];

function selector(action) { return `[data-action="${action}"]`; }
async function serving() {
  const root = resolve(process.env.RF_QA_WEB_ROOT || 'dist');
  const types = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.mp3':'audio/mpeg', '.wav':'audio/wav',
    '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2' };
  const server = http.createServer(async (req, res) => {
    try {
      const path = resolve(root, '.' + new URL(req.url, 'http://127.0.0.1').pathname);
      const file = path === root ? resolve(root, 'index.html') : path;
      if (!file.startsWith(root + sep)) { res.writeHead(404).end(); return; }
      const { size } = await stat(file);
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
      const headers = { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Accept-Ranges':'bytes' };
      if(range){
        const start = Number(range[1]), end = range[2] ? Math.min(size - 1,Number(range[2])) : size - 1;
        if(start > end){res.writeHead(416).end();return;}
        res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
        createReadStream(file,{start,end}).pipe(res);
      }else{
        res.writeHead(200,{...headers,'Content-Length':size});
        createReadStream(file).pipe(res);
      }
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((yes,no) => { server.once('error',no); server.listen(0,'127.0.0.1',yes); });
  return { base:`http://127.0.0.1:${server.address().port}/`, close:()=>server.close() };
}
async function openScreen(page, screen) {
  const nav = page.locator(`.lz-top [data-screen="${screen}"]:visible, .rf-mobile-menu [data-screen="${screen}"]:visible`).first();
  await nav.click();
}
const winterCard = page => page.locator('.rf-event-card[data-event-id="winter-forge-2026"]');
async function openWinter(page) {
  await openScreen(page,'events');
  await winterCard(page).getByRole('button',{name:'Enter Winter Forge',exact:true}).click();
}
async function clearIntros(page) {
  await page.getByRole('button',{name:'Skip intro'}).click();
  await page.locator('#rf-splash').waitFor({state:'detached'});
  const winterIntro = page.locator(selector('dismiss-winter'));
  if (await winterIntro.isVisible()) await winterIntro.click();
}
async function enter(page, url) {
  await page.goto(url, { waitUntil:'domcontentloaded' });
  await clearIntros(page);
}
async function packs(page) {
  await openScreen(page, 'library');
  await page.getByRole('button',{name:'Content Packs',exact:true}).click();
  await page.getByRole('heading',{name:'Content Packs',exact:true}).waitFor();
}

async function select(page,id) { await page.locator(`${selector('pack-select')}[data-id="${id}"]`).click(); }
async function status(page, expected) {
  try { await page.waitForFunction(text => document.querySelector('.rf-pack-status')?.textContent.includes(text),expected); }
  catch(error){throw new Error(`Expected pack status "${expected}", got "${await page.locator('.rf-pack-status').textContent()}"`,{cause:error});}
}
async function review(page,file) {
  await page.locator('[data-pack-file]').setInputFiles(file);
  try { await page.getByRole('region',{name:'Review pack file'}).waitFor(); }
  catch(error){throw new Error('Pack review did not open: '+await page.locator('.rf-pack-status').textContent(),{cause:error});}
}
async function checkBounds(page, label) {
  const sizes = await page.locator('.rf-pack-layout').evaluate(node => {
    const rect=node.getBoundingClientRect();
    return { left:rect.left, right:rect.right, width:innerWidth, content:node.scrollWidth, client:node.clientWidth };
  });
  assert.ok(sizes.left >= -1 && sizes.right <= sizes.width + 1 && sizes.content <= sizes.client + 1, label + ': ' + JSON.stringify(sizes));
}

async function variants(directory) {
  const { inspectPack, writePackArchive, slicePackAsset, packDigest } = await import('../src/packs/format.js');
  const original = new Blob([await readFile(sample)]), template = await inspectPack(original);
  async function variant(label, changes, changeNotes = false) {
    const manifest = { ...structuredClone(template.manifest), ...changes };
    const entries = Object.values(template.entries);
    const blobs = entries.map(entry=>slicePackAsset(original,entry));
    if(changeNotes){
      const i=entries.findIndex(entry=>entry.type==='application/json');
      const chart=JSON.parse(await blobs[i].text());
      chart.notes[0].timeMs += 9;
      blobs[i]=new Blob([JSON.stringify(chart)]);
      manifest.assets[i]={path:entries[i].path,size:blobs[i].size,sha256:await packDigest(blobs[i])};
    }
    const path=resolve(directory,label+'.rfpack');
    await writeFile(path,new Uint8Array(await writePackArchive(manifest,blobs).arrayBuffer()));
    return path;
  }
  return {
    update:await variant('test-update',{version:'1.1.0'},true),
    future:await variant('test-future',{version:'2.0.0',game:{min:'9.0.0'}}),
    dependent:await variant('test-dependency',{id:'forge-sdk.signal-companion',name:'Companion',dependencies:[{id:first,range:{min:'1.0.0',max:'1.1.0'}}]}),
    metadata:await variant('test-metadata',{version:'1.0.1',description:'Same recording and chart in a revised pack.'}),
    difficulty:await variant('test-difficulty',{version:'1.1.0',songs:template.manifest.songs.map(song=>({
      ...song, charts:song.charts.map(chart=>({...chart,difficulty:'expert'})),
    }))}),
    cycle:await variant('test-cycle',{version:'1.2.0',dependencies:[{id:'forge-sdk.signal-companion',range:{min:'1.0.0'}}]}),
  };
}

async function install(page,file,label) {
  await review(page,file);
  await page.getByRole('button',{name:label,exact:true}).click();
  await status(page,'is installed.');
}

async function testInteractions(browser, url, label, fixtures, edition) {
  const ctx=await browser.newContext({ viewport:{width:1280,height:800},reducedMotion:'reduce',acceptDownloads:true });
  const page=await ctx.newPage(), errors=[], remote=[];
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>errors.push(error.stack||error.message));
  page.on('request',req=>{if(url.startsWith('file:')&&req.url().startsWith('http'))remote.push(req.url());});
  try {
    await enter(page,url);
    await packs(page);
    await select(page,winter);
    const detail=page.getByRole('region',{name:'Pack details'});
    await detail.getByRole('heading',{name:'Winter Forge 2026'}).waitFor();
    if(edition!=='lite'){
      await detail.getByRole('button',{name:'Disable',exact:true}).click();
      await status(page,'Pack disabled');
      await openScreen(page,'events');
      const offer=winterCard(page);
      await offer.getByText('Disabled',{exact:true}).waitFor();
      assert.equal(await offer.getByRole('button',{name:'Enter Winter Forge',exact:true}).count(),0);
      await offer.getByRole('button',{name:'Manage Winter Forge',exact:true}).click();
      await select(page,winter);
      await detail.getByRole('button',{name:'Enable',exact:true}).click();
      await status(page,'Pack enabled');
      await detail.getByRole('button',{name:'Open expedition'}).click();
      await page.getByRole('heading',{name:'The Lost Aurora'}).first().waitFor();
      await packs(page);
    }
    await review(page,fixtures.future);
    assert.equal(await page.getByRole('button',{name:'Install pack',exact:true}).isDisabled(),true);
    await page.getByRole('button',{name:'Cancel review'}).click();
    await install(page,sample,'Install pack');
    await select(page,first);
    assert.equal(await page.getByRole('button',{name:'Validate',exact:true}).isEnabled(),true);
    await page.getByRole('button',{name:'Validate',exact:true}).click();
    await status(page,'passed validation');
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export',exact:true}).click()]);
    assert.equal(download.suggestedFilename(),first+'-1.0.0.rfpack');
    const downloadedPack=await download.path();
    assert.deepEqual(await readFile(downloadedPack),await readFile(sample));
    await status(page,'download started');
    await page.getByRole('button',{name:'Use pack accent'}).click();
    assert.equal(await page.locator('.app-shell').evaluate(el=>el.style.getPropertyValue('--rf-pack-accent')),'#a9e1ad');
    await page.screenshot({path:resolve(evidence,label+'-installed.png')});
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByRole('button',{name:'Play',exact:true}).first().click();
    await page.locator(selector('loader-start')).click();
    await page.locator('#game-canvas').waitFor();
    if(await page.locator(selector('resume-audio')).isVisible()) await page.locator(selector('resume-audio')).click();
    await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime > .25);
    await page.screenshot({path:resolve(evidence,label+'-sample-gameplay.png')});
    await page.locator(selector('exit-game')+':visible').first().click();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Disable',exact:true}).click();
    await status(page,'Pack disabled');
    assert.equal(await page.locator('.app-shell').evaluate(el=>el.style.getPropertyValue('--rf-pack-accent')),'');
    await page.getByRole('button',{name:'Enable',exact:true}).click();
    await status(page,'Pack enabled');
    await install(page,fixtures.dependent,'Install pack');
    await select(page,first);
    await page.getByRole('button',{name:'Disable',exact:true}).click();
    await status(page,'would disable Companion');
    await review(page,fixtures.cycle);
    await page.getByRole('button',{name:'Install update'}).click();
    await status(page,'Circular dependency');
    await page.getByRole('button',{name:'Cancel review'}).click();
    await review(page,fixtures.update);
    await page.getByRole('button',{name:'Install update'}).click();
    await status(page,'would disable Companion');
    await select(page,'forge-sdk.signal-companion');
    await page.getByRole('button',{name:'Uninstall',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Uninstall',exact:true}).click();
    await status(page,'Pack files removed');
    await install(page,fixtures.update,'Install update');
    await page.reload({waitUntil:'domcontentloaded'});
    await clearIntros(page);
    await packs(page);
    await select(page,first);
    assert.match(await detail.innerText(),/v1\.1\.0/);
    await page.getByRole('button',{name:'Roll back',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Roll back',exact:true}).click();
    await status(page,'Previous pack version restored');
    assert.match(await detail.innerText(),/v1\.0\.0/);
    await install(page,sample,'Repair pack');
    await page.getByRole('button',{name:'Uninstall',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Uninstall',exact:true}).click();
    await status(page,'Pack files removed');
    await install(page,downloadedPack,'Install pack');
    assert.deepEqual(errors,[]);
    assert.deepEqual(remote,[]);
    console.log('PASS',label,'pack lifecycle, reload, sample gameplay, ranked theme fallback, dependencies and offline requests');
  } finally { await ctx.close(); }
}

async function testRecovery(browser, url, fixtures) {
  const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const page=await context.newPage();
  try {
    await enter(page,url);
    await packs(page);
    const records=await page.evaluate(async ({original,update,id})=>{
      const {createPackRegistry,openPackDb}=await import('/src/packs/registry.js');
      const first=createPackRegistry({gameVersion:'0.5.0',estimate:()=>undefined});
      const second=createPackRegistry({gameVersion:'0.5.0',estimate:()=>undefined});
      const initial=new Blob([new Uint8Array(original)]), upgrade=new Blob([new Uint8Array(update)]);
      const installed=await first.install(initial,{expectedKey:null});
      const before=(await first.list()).get(id);
      const put=IDBObjectStore.prototype.put;
      const fail=async name=>{
        try { await first.install(upgrade,{expectedKey:before.key}); return 'unexpected success'; }
        catch(error){ return error.code||error.name; }
        finally { IDBObjectStore.prototype.put=put; }
      };
      IDBObjectStore.prototype.put=function(...args){
        if(this.name==='catalog')throw new DOMException('Simulated browser quota failure','QuotaExceededError');
        return put.apply(this,args);
      };
      const quota=await fail();
      IDBObjectStore.prototype.put=function(...args){
        const result=put.apply(this,args);
        if(this.name==='catalog')this.transaction.abort();
        return result;
      };
      const interrupted=await fail();
      const afterFailure=(await first.list()).get(id);
      const race=await Promise.allSettled([
        first.install(upgrade,{expectedKey:before.key}),
        second.install(upgrade,{expectedKey:before.key})
      ]);
      const current=(await first.list()).get(id);
      const db=await openPackDb();
      await new Promise((yes,no)=>{
        const tx=db.transaction('archives','readwrite');
        tx.objectStore('archives').delete(current.key);
        tx.oncomplete=yes;
        tx.onabort=()=>no(tx.error);
      });
      db.close();
      const damaged=(await first.list()).get(id);
      await first.install(upgrade,{expectedKey:damaged.key,repair:true});
      const repaired=(await first.list()).get(id);
      const cleanup=await first.cleanup();
      return { initial:installed.manifest.version, quota, interrupted, priorKeyPreserved:afterFailure.key===before.key,
        race:race.map(item=>item.status==='fulfilled'?'installed':item.reason.code),
        damaged:damaged.readiness,repaired:repaired.readiness,version:repaired.manifest.version,cleanup };
    },{original:[...await readFile(sample)],update:[...await readFile(fixtures.update)],id:first});
    assert.deepEqual(records,{initial:'1.0.0',quota:'QUOTA',interrupted:'INTERRUPTED',priorKeyPreserved:true,
      race:records.race,damaged:'damaged',repaired:'ready',version:'1.1.0',cleanup:0});
    assert.deepEqual(records.race.sort(),['CONFLICT','installed']);
    console.log('PASS Chromium IndexedDB quota failure, interrupted commit, concurrent update, missing archive, repair and cleanup');
  } finally{await context.close();}
}

async function testChunkRanges(browser, url, directory) {
  const { inspectPack, packDigest, slicePackAsset, writePackArchive } = await import('../src/packs/format.js');
  const sampleBytes = await readFile(sample);
  const original = new Blob([sampleBytes]);
  const { manifest, entries, songs: [song] } = await inspectPack(original);
  const largeWav = Buffer.alloc(44 + 96_000 * 4 * 24);
  sampleBytes.copy(largeWav, 0, entries[song.audio].offset, entries[song.audio].offset + 44);
  largeWav.writeUInt32LE(largeWav.length - 8, 4);
  largeWav.writeUInt16LE(2, 22);
  largeWav.writeUInt32LE(96_000, 24);
  largeWav.writeUInt32LE(384_000, 28);
  largeWav.writeUInt16LE(4, 32);
  largeWav.writeUInt32LE(largeWav.length - 44, 40);
  const recording = new Blob([largeWav]);
  const indexed = manifest.assets.find(asset => asset.path === song.audio);
  indexed.size = recording.size;
  indexed.sha256 = await packDigest(recording);
  const archive = writePackArchive(manifest, manifest.assets.map(asset => asset.path === song.audio ?
    recording : slicePackAsset(original, entries[asset.path])));
  const name=resolve(directory,'test-multichunk.rfpack');
  await writeFile(name,new Uint8Array(await archive.arrayBuffer()));
  const context=await browser.newContext({reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage();
  try {
    await enter(page,url);
    await packs(page);
    const started=Date.now();
    await install(page,name,'Install pack');
    const installMs=Date.now()-started;
    const result=await page.evaluate(async id=>{
      const {createPackRegistry}=await import('/src/packs/registry.js');
      const packs=createPackRegistry({gameVersion:'0.5.0'});
      const record=(await packs.list()).get(id);
      const song=await packs.loadSong(record,record.songs[0]);
      const exported=await packs.export(record);
      return {storage:record.storage,audioBytes:song.audioBlob.size,notes:song.charts[0].notes.length,exportBytes:exported.size};
    },first);
    assert.deepEqual(result,{storage:'chunks',audioBytes:recording.size,notes:68,exportBytes:archive.size});
    console.log('PASS WebKit archive range reads across three chunks, chart load and export; UI install and validation',installMs,'ms');
  }finally{await context.close();}
}

async function testSampleSave(browser, url, fixtures) {
  const { inspectPack, readPackChart, slicePackAsset } = await import('../src/packs/format.js');
  const { decodeRfSave, inspectRfSave } = await import('../src/rf-save.js');
  const input = new Blob([await readFile(sample)]), pack = await inspectPack(input);
  const song = pack.songs[0], chartDef = song.charts[0];
  const chart = await readPackChart(slicePackAsset(input,pack.entries[chartDef.path]),
    {...chartDef,title:song.title,artist:song.artist});
  const ctx = await browser.newContext({reducedMotion:'reduce',viewport:{width:1280,height:800},acceptDownloads:true});
  const page = await ctx.newPage();
  const password='First Signal local QA';
  try {
    await enter(page,url);
    await packs(page);
    await install(page,sample,'Install pack');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByRole('button',{name:'Play',exact:true}).first().click();
    await page.locator(selector('loader-start')).click();
    await page.locator('#game-canvas').waitFor();
    if(await page.locator(selector('resume-audio')).isVisible()) await page.locator(selector('resume-audio')).click();
    await page.waitForFunction(()=>!document.querySelector('#global-audio')?.paused);
    await page.evaluate(notes=>new Promise((resolve,reject)=>{
      const audio=document.querySelector('#global-audio'), keys=['d','f','j','k'];
      const events=notes.flatMap(note=>[
        {key:keys[note.lane],type:'keydown',ms:note.timeMs},
        {key:keys[note.lane],type:'keyup',ms:note.endTimeMs ? note.endTimeMs-20 : note.timeMs+40},
      ]).sort((a,b)=>a.ms-b.ms);
      const deadline=setTimeout(()=>reject(Error('The sample did not complete')),35000);
      let cursor=0;
      function tick(){
        while(events[cursor]?.ms<=audio.currentTime*1000){
          const event=events[cursor++];
          const input=new KeyboardEvent(event.type,{key:event.key,bubbles:true});
          document.dispatchEvent(input);
        }
        if(document.querySelector('.osu-results')){clearTimeout(deadline);resolve();}
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }),chart.notes);
    await page.getByText('Community content · Unranked',{exact:true}).waitFor();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.osu-res-row b')).some(el=>el.textContent==='+0'));
    await openScreen(page,'profile');
    await page.getByRole('button',{name:'Save manager',exact:true}).click();
    const form=page.locator('[data-save-form="export"]');
    await form.locator('[name=saveType]').selectOption('full');
    await form.locator('[name=password]').fill(password);
    await form.locator('[name=confirmation]').fill(password);
    const [download]=await Promise.all([page.waitForEvent('download'),form.getByRole('button',{name:'Export save'}).click()]);
    const encrypted=await readFile(await download.path());
    const doc=await decodeRfSave(encrypted,{password});
    const plays=doc.modules.plays.data.filter(play=>play.chartId===chart.chartId);
    assert.equal(plays.length,1);
    const play=plays[0];
    assert.equal((await inspectRfSave(encrypted)).encrypted,true);
    assert.equal(play.ranked,false);
    assert.equal(play.rp,null);
    assert.ok(play.score>0 && play.events.length>0);
    assert.equal(doc.modules.ledger.data.some(award=>award.playId===play.id),false);
    assert.ok(doc.modules.contentPacks.data.some(ref=>ref.id===first && ref.version==='1.0.0'));
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Use pack accent'}).click();
    await openScreen(page,'profile');
    const original=await page.locator('.profile-overview').getAttribute('data-account-id');
    await page.locator('[data-account-form="create"] [name="username"]').fill('Pack QA second player');
    await page.getByRole('button',{name:'Create account',exact:true}).click();
    await page.getByRole('heading',{name:'Pack QA second player',exact:true}).waitFor();
    assert.equal(await page.locator('.app-shell').evaluate(el=>el.style.getPropertyValue('--rf-pack-accent')),'');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByRole('button',{name:'Local rank',exact:true}).click();
    await page.getByText(/No local scores yet/).waitFor();
    await openScreen(page,'profile');
    await page.locator('[data-account-form="switch"] select').selectOption(original);
    await page.getByRole('button',{name:'Switch account',exact:true}).click();
    await page.waitForFunction(owner=>document.querySelector('.profile-overview')?.dataset.accountId===owner,original);
    assert.equal(await page.locator('.app-shell').evaluate(el=>el.style.getPropertyValue('--rf-pack-accent')),'#a9e1ad');
    console.log('PASS Chromium account-specific score and accent with shared content pack');
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Uninstall',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Uninstall',exact:true}).click();
    await status(page,'Pack files removed');
    await openScreen(page,'profile');
    await page.getByRole('button',{name:'Save manager',exact:true}).click();
    await page.getByRole('heading',{name:'Unavailable content'}).waitFor();
    await page.locator('[data-save-file]').setInputFiles({name:'first-signal-qa.rfsave',mimeType:'application/octet-stream',buffer:encrypted});
    await page.locator('[data-save-form="inspect"] [name=password]').fill(password);
    await page.getByRole('button',{name:'Validate and preview'}).click();
    await page.getByText(/Content unavailable: forge-sdk.first-signal/).waitFor();
    await page.getByRole('button',{name:'Merge into local account'}).click();
    await page.getByText('Merge saved to the local account.',{exact:true}).waitFor();
    await packs(page);
    await install(page,sample,'Install pack');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByRole('button',{name:'Local rank',exact:true}).click();
    await page.locator('.lz-rank').waitFor();
    assert.equal(await page.locator('.lz-rank').count(),1);
    await packs(page);
    await install(page,fixtures.metadata,'Install update');
    await openScreen(page,'profile');
    await page.getByRole('button',{name:'Save manager',exact:true}).click();
    await page.getByText(/Compatible chart revision in installed v1.0.1/).waitFor();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Disable',exact:true}).click();
    await status(page,'Pack disabled');
    await openScreen(page,'profile');
    await page.getByRole('button',{name:'Save manager',exact:true}).click();
    await page.getByText(/Pack disabled: forge-sdk.first-signal v1.0.0/).waitFor();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Enable',exact:true}).click();
    await status(page,'Pack enabled');
    await install(page,fixtures.update,'Install update');
    await openScreen(page,'profile');
    await page.getByRole('button',{name:'Save manager',exact:true}).click();
    await page.getByText(/Chart revision unavailable: forge-sdk.first-signal v1.0.0/).waitFor();
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByText(/No local scores yet/).waitFor();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Roll back',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Roll back',exact:true}).click();
    await status(page,'Previous pack version restored');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.locator('.lz-rank').click();
    await page.getByRole('button',{name:'Watch replay',exact:true}).waitFor();
    console.log('PASS Chromium community play, zero RP or awards, encrypted RF-USP, missing-content merge and replay restoration to its original revision');
  }finally{await ctx.close();}
}

async function testPracticeAndSetlist(browser, url, fixtures) {
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1280,height:800}});
  const page=await context.newPage();
  try {
    await enter(page,url);
    await packs(page);
    await install(page,sample,'Install pack');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'First Signal'}).click();
    await page.getByRole('button',{name:'Quick practice',exact:true}).click();
    await page.getByRole('heading',{name:'Practice · First Signal',exact:true}).waitFor();
    await page.locator(selector('loader-start')).click();
    await page.locator('#game-canvas').waitFor();
    if(await page.locator(selector('resume-audio')).isVisible()) await page.locator(selector('resume-audio')).click();
    await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.15);
    await page.locator(selector('exit-game')+':visible').first().click();
    await openScreen(page,'practice');
    await page.locator('[data-practice-form="setlist"] select[name=project]').selectOption('rfpack:'+first+':signal');
    const difficulty=page.locator('[data-practice-form="setlist"] select[name=difficulty]');
    assert.deepEqual(await difficulty.locator('option').allTextContents(),['normal']);
    await difficulty.selectOption('normal');
    await page.getByRole('button',{name:'Add song',exact:true}).click();
    await page.getByRole('button',{name:'Play setlist',exact:true}).click();
    await page.getByRole('heading',{name:'Setlist 1/1 · First Signal',exact:true}).waitFor();
    await page.locator(selector('loader-back')).click();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Disable',exact:true}).click();
    await status(page,'Pack disabled');
    await openScreen(page,'practice');
    await page.getByText(/First Signal · normal · Content unavailable/).waitFor();
    await page.getByRole('button',{name:'Play setlist',exact:true}).click();
    await page.getByText('First Signal · Skipped',{exact:true}).waitFor();
    await packs(page);
    await select(page,first);
    await page.getByRole('button',{name:'Enable',exact:true}).click();
    await status(page,'Pack enabled');
    await install(page,fixtures.difficulty,'Install update');
    await openScreen(page,'practice');
    await page.getByText(/First Signal · normal · Difficulty unavailable/).waitFor();
    await page.getByRole('button',{name:'Play setlist',exact:true}).click();
    await page.getByText('First Signal · Skipped',{exact:true}).waitFor();
    assert.equal(await page.locator('.osu-loader').count(),0);
    const form=page.locator('[data-practice-form="setlist"]');
    await form.locator('select[name=project]').selectOption('rfpack:'+first+':signal');
    assert.deepEqual(await form.locator('select[name=difficulty] option').allTextContents(),['expert']);
    await form.evaluate(el=>{
      const select=el.elements.difficulty;
      select.add(new Option('normal','normal',true,true));
      el.requestSubmit();
    });
    await page.getByText('Choose a difficulty available for this song.',{exact:true}).waitFor();
    assert.equal(await page.locator('.practice-setlist li').count(),1);
    console.log('PASS Chromium community quick practice, setlist playback and unavailable-content skip summary');
  } finally { await context.close(); }
}

async function testHardening(browser, url, fixtures) {
  const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const page=await context.newPage();
  try {
    await enter(page,url);
    await packs(page);
    await install(page,sample,'Install pack');
    await select(page,first);
    await review(page,fixtures.update);
    await page.evaluate(()=>{
      Object.defineProperty(navigator.storage,'estimate',{configurable:true,value:()=>{
        window.updateWaitingForStorage=true;
        return new Promise(()=>{});
      }});
    });
    await page.getByRole('button',{name:'Install update'}).click();
    await page.waitForFunction(()=>window.updateWaitingForStorage===true);
    await page.reload({waitUntil:'domcontentloaded'});
    await clearIntros(page);
    await packs(page);
    await select(page,first);
    assert.match(await page.getByRole('region',{name:'Pack details'}).innerText(), /v1\.0\.0/);

    await page.evaluate(async id=>{
      const {openPackDb}=await import('/src/packs/registry.js');
      const db=await openPackDb();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('catalog','readwrite'), store=tx.objectStore('catalog');
        const request=store.get(id);
        request.onsuccess=()=>{
          const row=request.result;
          row.current.manifest.version='9.0.0';
          Object.values(row.current.entries)[0].sha256='0'.repeat(64);
          store.put(row);
        };
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error);
      });
      db.close();
    },first);
    await page.getByRole('button',{name:'Validate',exact:true}).click();
    await status(page,'differs from the archive');
    await page.getByText(/Needs repair/).first().waitFor();
    await install(page,sample,'Repair pack');
    await page.getByRole('button',{name:'Validate',exact:true}).click();
    await status(page,'passed validation');
    await install(page,fixtures.update,'Install update');
    await page.evaluate(async id=>{
      const {openPackDb}=await import('/src/packs/registry.js');
      const db=await openPackDb();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('catalog','readwrite'), store=tx.objectStore('catalog');
        const request=store.get(id);
        request.onsuccess=()=>{
          const row=request.result;
          Object.values(row.previous.entries)[0].sha256='0'.repeat(64);
          store.put(row);
        };
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error);
      });
      db.close();
    },first);
    await page.getByRole('button',{name:'Roll back',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Roll back',exact:true}).click();
    await status(page,'Stored pack asset inventory differs');
    assert.match(await page.getByRole('region',{name:'Pack details'}).innerText(), /v1\.1\.0/);

    const {inspectPack,writePackArchive,packDigest}=await import('../src/packs/format.js');
    const template=await inspectPack(new Blob([await readFile(sample)]));
    const mp3Bytes=await readFile(resolve(process.env.RF_QA_WEB_ROOT || 'dist','public/winter/the-ice-giants.mp3'));
    const recording=new Blob([mp3Bytes]);
    const chartFile=new Blob([JSON.stringify({schemaVersion:1,
      metadata:{audioDurationMs:44017,bpm:120,offsetMs:0,difficultyRating:2},
      notes:[{id:'one',lane:0,timeMs:1000,type:'tap'}]})]);
    const manifest={...template.manifest,id:'forge-sdk.recording-qa',name:'Recording QA',
      capabilities:['music'],type:'music',theme:undefined,preview:'audio/sample.mp3',
      assets: [
        {path:'audio/sample.mp3',size:recording.size,sha256:await packDigest(recording)},
        {path:'charts/normal.json',size:chartFile.size,sha256:await packDigest(chartFile)}
      ],
      songs:[{id:'mp3',title:'Recording QA',artist:'Fixture',audio:'audio/sample.mp3',
        charts:[{id:'normal',difficulty:'normal',path:'charts/normal.json'}]}],
    };
    const mediaFile={name:'recording-qa.rfpack',mimeType:'application/vnd.rhythm-forge.pack',
      buffer:Buffer.from(await writePackArchive(manifest,[recording,chartFile]).arrayBuffer())};
    await install(page,mediaFile,'Install pack');
    await openScreen(page,'library');
    await page.locator('.lz-card').filter({hasText:'Recording QA'}).click();
    await page.getByRole('button',{name:'Play',exact:true}).first().click();
    await page.locator(selector('loader-start')).click();
    await page.locator('#game-canvas').waitFor();
    if(await page.locator(selector('resume-audio')).isVisible())await page.locator(selector('resume-audio')).click();
    await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.3);
    await page.locator(selector('exit-game')+':visible').first().click();
    console.log('PASS Chromium reload during pending update, corrupted catalog Validate/repair, rejected corrupt rollback and real MP3 decoding');
  } finally { await context.close(); }
}

async function testWinterInProgress(browser, url) {
  const { decodeRfSave, encodeRfSave }=await import('../src/rf-save.js');
  const { WINTER_EVENT }=await import('../src/rf-winter.js');
  for(const route of ['echo-route','crystal-route']){
    // Slice the archived v0.4.0 fixture at the branch checkpoint, retaining real
    // play rows from its common path and the selected branch.
    const partial=await decodeRfSave(await readFile('tests/fixtures/v040-winter-completed.rfsave'));
    const passport=partial.modules.seasonal.data[WINTER_EVENT.id];
    const allowed=new Set([...WINTER_EVENT.chapters.slice(0,2).flatMap(chapter=>chapter.stages.map(stage=>stage.id)), 'door-of-echoes',route]);
    passport.stages=Object.fromEntries(Object.entries(passport.stages).filter(([id])=>allowed.has(id)));
    delete passport.completedAt;
    delete passport.expedition;
    partial.modules.profile.data.winterEquipped={};
    const plays=partial.modules.plays.data.filter(play=>allowed.has(play.eventStageId));
    partial.modules.plays.data=plays;
    partial.modules.ledger.data=partial.modules.ledger.data.filter(entry=>{
      const stage=/^winter-forge-2026:(?:stage|mastery):([^:]+)(?::|$)/.exec(entry.sourceId)?.[1];
      return stage && allowed.has(stage) && (!entry.playId || plays.some(play=>play.id===entry.playId));
    });
    const fixture=Buffer.from(await (await encodeRfSave(partial)).arrayBuffer());
    const context=await browser.newContext({reducedMotion:'reduce',acceptDownloads:true,viewport:{width:1280,height:800}});
    const page=await context.newPage();
    try {
      await enter(page,url);
      const openSaves=async ()=>{
        await openScreen(page,'profile');
        await page.getByRole('button',{name:'Save manager',exact:true}).click();
      };
      await openSaves();
      for(const [submit,result] of [['Import account','Account imported and saved locally.'],['Merge into local account','Merge saved to the local account.']]){
        await page.locator('[data-save-file]').setInputFiles({name:route+'.rfsave',mimeType:'application/octet-stream',buffer:fixture});
        await page.getByRole('button',{name:'Validate and preview'}).click();
        await page.getByRole('button',{name:submit,exact:true}).click();
        await page.getByText(result,{exact:true}).waitFor();
      }
      await openWinter(page);
      await page.locator('[data-action="winter-chapter"][data-id="cavern"]').click();
      await page.locator('[data-winter-setting="difficulty"]').selectOption('normal');
      const next=page.locator('[data-action="winter-play"][data-id="voice-in-the-ice"]');
      await next.waitFor();
      assert.ok(await next.isEnabled());
      const selected=page.locator('[data-action="winter-play"][data-id="'+route+'"]');
      assert.match(await selected.textContent(),/Play again/i);
      await openSaves();
      const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export save',exact:true}).click()]);
      const saved=await decodeRfSave(await readFile(await file.path()));
      assert.deepEqual(saved.modules.seasonal.data[WINTER_EVENT.id].stages,passport.stages);
      assert.deepEqual(saved.modules.plays.data.map(play=>play.id).sort(),plays.map(play=>play.id).sort());
      console.log('PASS Chromium partial Winter v0.4.0 migration, repeat merge and unlocked continuation',route);
    } finally { await context.close(); }
  }
}

async function visualMatrix(browser, url) {
  for (const [label,width,height] of config) {
    const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,reducedMotion:'reduce'});
    const page=await context.newPage();
    page.setDefaultTimeout(9000);
    try {
      await enter(page,url);
      await packs(page);
      await select(page,winter);
      await checkBounds(page,label+' classic');
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:resolve(evidence,label+'-classic-manager.png')});
      await openWinter(page);
      await page.locator(selector('winter-theme')).click();
      await packs(page);
      await select(page,winter);
      await checkBounds(page,label+' winter');
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:resolve(evidence,label+'-winter-manager.png')});
      await review(page,sample);
      await checkBounds(page,label+' review');
      await page.getByRole('button',{name:'Install pack',exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:resolve(evidence,label+'-winter-review.png')});
      console.log('PASS viewport',label,width,height);
    } finally{await context.close();}
  }
}

async function testExistingScreens(browser, url) {
  const viewports=[
    ['desktop',1440,900],['portrait',390,844],['landscape',844,390],['tablet',768,1024],
  ];
  const root=resolve(evidence,'screen-sweep');
  await mkdir(root,{recursive:true});
  const failures=[];
  for(const [label,width,height] of viewports){
    const context=await browser.newContext({
      viewport:{width,height},hasTouch:label!=='desktop',reducedMotion:'reduce',
    });
    await context.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
    const page=await context.newPage();
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    async function capture(name,selectorText) {
      const target=page.locator(selectorText).first();
      await target.waitFor({state:'visible'});
      const layout=await target.evaluate(node=>{
        node.scrollIntoView({block:'nearest',inline:'nearest'});
        const box=node.getBoundingClientRect();
        return { width:innerWidth, scrollWidth:document.documentElement.scrollWidth, left:box.left, right:box.right };
      });
      assert.ok(layout.scrollWidth<=layout.width+2 && layout.left>=-2 && layout.right<=layout.width+2,
        `${label}/${name} ${JSON.stringify(layout)}`);
      await page.screenshot({path:resolve(root,`${label}-${name}.png`)});
      console.log('PASS visual',label,name);
    }
    const screen=async (name, element)=>{
      await openScreen(page,name);
      await capture(name,element);
    };
    const check=async (name, fn)=>{
      try{await fn();}
      catch(error){
        failures.push(`${label}/${name}: ${error.message.split('\n')[0]}`);
        await page.screenshot({path:resolve(root,`${label}-failed-${name}.png`)}).catch(()=>{});
        await enter(page,url).catch(()=>{});
      }
    };
    try {
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await capture('welcome','#rf-splash');
      await clearIntros(page);
      await capture('home','.osu-screen-home');
      for(const [name, element] of [
        ['library','.lz-list'],['practice','[data-practice-form="trainer"]'],['generator','.generator-page'],
        ['tasks','.generation-tasks'],['settings','.settings-page'],['profile','.profile-overview'],
      ]) await check(name,()=>screen(name,element));
      await check('account-saves',async()=>{
        await openScreen(page,'profile');
        await capture('achievements','.rf-achievements');
        await page.getByRole('button',{name:'Save manager',exact:true}).click();
        await capture('save-manager','[data-save-form="export"]');
        await page.locator('[data-save-file]').setInputFiles(resolve('tests/fixtures/v040-winter-completed.rfsave'));
        await page.getByRole('button',{name:'Validate and preview',exact:true}).click();
        await capture('save-preview','[data-save-form="commit"]');
        await page.getByRole('button',{name:'Import account',exact:true}).click();
        await page.getByText('Account imported and saved locally.',{exact:true}).waitFor();
        await openScreen(page,'profile');
        await page.getByRole('button',{name:'Versions',exact:true}).click();
        await capture('versions','.account-page');
      });
      await check('pack-manager',async()=>{
        await packs(page);
        await capture('pack-manager','.rf-pack-page-heading');
        await review(page,sample);
        await capture('pack-preview','.rf-pack-dossier');
        await page.getByRole('button',{name:'Install pack',exact:true}).click();
        await status(page,'is installed.');
        await page.getByRole('button',{name:'Uninstall',exact:true}).click();
        await capture('pack-uninstall','[role="dialog"] .rf-modal');
        await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
      });
      await check('winter',async()=>{
        await openWinter(page);
        await capture('winter','.winter-hero');
      });
      await check('game-journey',async()=>{
        await openScreen(page,'library');
        await page.getByRole('button',{name:'Options',exact:true}).click();
        await capture('song-options','#rf-song-options .rf-modal');
        await page.locator(selector('close-song-options')).click();
        await page.getByRole('button',{name:'Quick demo',exact:true}).click();
        await capture('loader','.osu-loader');
        await page.locator(selector('loader-start')).click();
        await page.locator('#game-canvas').waitFor();
        if(await page.locator(selector('resume-audio')).isVisible())await page.locator(selector('resume-audio')).click();
        await page.waitForFunction(()=>document.querySelector('#global-audio')?.currentTime>.18);
        await capture('gameplay','#game-canvas');
        await page.locator(selector('pause-game')+':visible').first().click();
        await capture('pause','#game-pause-overlay');
        await page.locator(selector('resume-game')+':visible').last().click();
        await page.waitForFunction(()=>!document.querySelector('#global-audio')?.paused);
        // Check visual rendering of actual end-of-song and replay routes. The
        // separate playback harness verifies timing without this seek.
        await page.locator('#global-audio').evaluate(audio=>{audio.currentTime=audio.duration-.7;});
        await capture('results','.osu-results');
        await page.getByRole('button',{name:'Watch replay',exact:true}).click();
        await page.locator(selector('loader-start')).click();
        await capture('replay','#game-canvas');
        await page.locator(selector('exit-game')+':visible').first().click();
        await page.locator(selector('open-editor')).click();
        await capture('editor','.editor-page');
      });
      assert.deepEqual(errors,[]);
    } catch(error) {
      failures.push(`${label}: ${error.message.split('\n')[0]}`);
    } finally { await context.close(); }
  }
  if(failures.length) throw Error(failures.join('\n'));
}

// The V3 browser matrix needs the same HTTP byte ranges as the pack tests.
module.exports = { serving, packs, install, openScreen, sample };
if (require.main === module) (async()=>{
  await mkdir(evidence,{recursive:true});
  // Concurrent browsers may share the screenshot directory. Rewriting even
  // identical bytes invalidates a File already selected by another process.
  const directory=await mkdtemp(resolve(evidence,'pack-fixtures-'));
  const fixtures=await variants(directory);
  const server=await serving();
  let failed=false;
  try{
    for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox','webkit']){
      const browser=await playwright[engine].launch().catch(error=>{console.error('BLOCKED launch',engine,error.message);failed=true;});
      if(!browser)continue;
      try{
        for(const [edition,url] of [['web',server.base],['lite',pathToFileURL(lite).href],['full',pathToFileURL(full).href]]){
          if(process.env.RF_QA_RECOVERY_ONLY==='1'||process.env.RF_QA_EDITION&&process.env.RF_QA_EDITION!==edition)continue;
          try{await testInteractions(browser,url,engine+'-'+edition,fixtures,edition);}
          catch(error){failed=true;console.error('FAIL',engine,edition,error);}
        }
        if(engine==='chromium'&&process.env.RF_QA_MATRIX==='1'){
          try{await visualMatrix(browser,server.base);}
          catch(error){failed=true;console.error('FAIL pack visual matrix',error);}
        }
        if(engine==='chromium'&&process.env.RF_QA_SCREENS==='1'){
          try{await testExistingScreens(browser,server.base);}
          catch(error){failed=true;console.error('FAIL screen sweep',error);}
        }
        if(engine==='webkit'&&process.env.RF_QA_MULTICHUNK==='1'){
          try{await testChunkRanges(browser,server.base,directory);}
          catch(error){failed=true;console.error('FAIL WebKit range reads',error);}
        }
        if(engine==='chromium'&&process.env.RF_QA_PRACTICE==='1'){
          try{await testPracticeAndSetlist(browser,server.base,fixtures);}
          catch(error){failed=true;console.error('FAIL community practice and setlist',error);}
        }
        if(engine==='chromium'&&process.env.RF_QA_SAVE==='1'){
          try{await testSampleSave(browser,server.base,fixtures);}
          catch(error){failed=true;console.error('FAIL community save',error);}
        }
        if(engine==='chromium'&&process.env.RF_QA_HARDENING==='1'){
          for(const [name, test] of [['catalog and media',testHardening],['partial Winter migration',testWinterInProgress]]){
            try{await test(browser,server.base,fixtures);}
            catch(error){failed=true;console.error('FAIL',name,error);}
          }
        }
        if(engine==='chromium'&&process.env.RF_QA_RECOVERY==='1'){
          try{await testRecovery(browser,server.base,fixtures);}
          catch(error){failed=true;console.error('FAIL IndexedDB recovery',error);}
        }
      }finally{await browser.close();}
    }
  }finally{server.close();}
  if(failed)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
