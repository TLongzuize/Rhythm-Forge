// Profile the same user-visible regeneration action on short and long recordings.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const {basename} = require('node:path');
const [url, ...paths] = process.argv.slice(2);
async function profile() {
  const browser = await chromium.launch();
  try {
    const compact = process.env.RF_V3_COMPACT === '1';
    const endurance = process.env.RF_V3_SESSION === '1';
    const runs = endurance ? 101 : 4;
    const page = await browser.newPage({reducedMotion:'reduce', isMobile:compact, hasTouch:compact,
      viewport:compact ? {width:390,height:844} : {width:1280,height:800}});
    const session = compact || endurance ? await page.context().newCDPSession(page) : null;
    if (compact) {
      await session.send('Emulation.setCPUThrottlingRate', {rate:4});
      await page.addInitScript(() => Object.defineProperty(navigator,'hardwareConcurrency',{value:4}));
    }
    await page.addInitScript(() => {
      window.work = {jobs:[], terminated:0, maxDelay:0};
      const post = Worker.prototype.postMessage;
      const stop = Worker.prototype.terminate;
      Worker.prototype.postMessage = function(input,...transfer) {
        if (input && input.opts && (input.samples || input.analysis)) {
          window.work.resourceClass = input.opts.resourceClass;
          window.work.jobs.push(input.analysis ? 'cached' : 'decoded');
          this.generation = true;
        }
        return post.call(this,input,...transfer);
      };
      Worker.prototype.terminate = function() {
        if (this.generation) window.work.terminated++;
        return stop.call(this);
      };
      let last = performance.now();
      setInterval(() => {
        const now = performance.now();
        window.work.maxDelay = Math.max(window.work.maxDelay, now - last - 50);
        last = now;
      },50);
    });
    await page.goto(url);
    await page.getByRole('button',{name:'Skip intro'}).click();
    await page.locator('#rf-splash').waitFor({state:'detached'});
    await page.locator('.lz-top [data-screen="generator"]:visible, .rf-mobile-menu [data-screen="generator"]:visible').first().click();
    await page.locator('[data-engine="v3"]').click();
    for (const file of paths) {
      await page.locator('[data-action="choose-audio"] input').first().setInputFiles(file);
      await page.locator('.source-details').filter({hasText:basename(file)}).waitFor();
      await page.evaluate(()=>{window.work = {jobs:[], terminated:0, maxDelay:0};});
      const times = [], retained = [];
      for(let i=0;i<runs;i++) {
        const start = performance.now();
        await page.locator('[data-action="analyze"]').click();
        await page.locator('.gen-row').nth(3).waitFor();
        times.push(Math.round(performance.now()-start));
        // Collect outside the timed action. This measures retained renderer
        // heap at checkpoints, not peak memory or decoder/worker allocations.
        if (endurance && (i===0 || i===10 || i%25===0)) {
          await session.send('HeapProfiler.collectGarbage');
          const {usedSize,backingStorageSize} = await session.send('Runtime.getHeapUsage');
          const {nodes,documents,jsEventListeners} = await session.send('Memory.getDOMCounters');
          retained.push({warmRuns:i,usedSize,backingStorageSize,nodes,documents,jsEventListeners});
        }
      }
      const work = await page.evaluate(()=>window.work);
      console.log(JSON.stringify({file:basename(file),times,...work,...(endurance ? {retained} : {})}));
      if (compact) assert.equal(work.resourceClass, 'compact');
      assert.equal(work.terminated,runs);
      assert.deepEqual(work.jobs, ['decoded',...Array(runs-1).fill('cached')]);
    }
  } finally {await browser.close();}
}
profile().catch(error=>{console.error(error);process.exitCode=1;});
