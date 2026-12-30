// Exercise the shipped Web keyboard, pointer, scoring and event-recording paths.
// Replace only the media position with a known linear clock. A busy capture
// listener delays dispatch. This is a simulation, not an acoustic latency test.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const [engine, url, fixtures, flag] = process.argv.slice(2);
const probe = `
window.inputProbe={
  start(chart,file){
    state.audioSrc=URL.createObjectURL(file);
    startGameNow(chart,true,null,state.audioSrc,{focusBounds:{start:0,end:8000}});
  },
  ready(){return !lead.on&&!audio.paused&&audio.readyState>=3},
  begin(){
    const zero=performance.now();
    const elapsed=()=>performance.now()-zero;
    Object.defineProperty(audio,'currentTime',{configurable:true,get:()=>elapsed()/1000});
    resetClock();
    const log=[];
    const capture=event=>{
      if(event.type==='keyup'&&event.key!=='f'||event.type==='pointerup'&&log.length===4)return;
      const delay=[0,38,27,46,36,28][log.length];
      if(delay==null)return;
      const start=performance.now();
      while(performance.now()-start<delay){}
      log.push({type:event.type,trusted:event.isTrusted,at:event.timeStamp-zero,delay,lag:performance.now()-event.timeStamp});
    };
    for(const key of ['keydown','keyup','pointerdown','pointerup'])window.addEventListener(key,capture,true);
    this.elapsed=elapsed;
    this.read=()=>({log,events:game.events});
    const rect=document.querySelector('#game-canvas').getBoundingClientRect();
    return {x:rect.left+game.geo.x0,sp:game.geo.sp,y:rect.top+rect.height*.65};
  }
};
`;
async function run() {
  const browser = await require('playwright-core')[engine].launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/src/app.js', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()) + '\n' + probe });
    });
    await page.goto(url);
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await page.locator('#rf-splash').waitFor({ state: 'detached' });
    const dismiss = page.locator('[data-action="dismiss-winter"]:visible').first();
    if (await dismiss.isVisible()) await dismiss.click();
    const chart = JSON.parse(readFileSync(join(fixtures, 'Signal Shift-V3-hard.json'), 'utf8'));
    assert.equal(chart.generator.engine, 'rf-v3');
    chart.notes = [
      { id: 'k', type: 'tap', lane: 0, timeMs: 650 },
      { id: 'kl', type: 'hold', lane: 1, timeMs: 1300, endTimeMs: 1950 },
      { id: 'p', type: 'tap', lane: 2, timeMs: 2600 },
      { id: 'pl', type: 'hold', lane: 3, timeMs: 3250, endTimeMs: 3900 },
    ];
    await page.evaluate(() => {
      const file = document.createElement('input');
      file.type = 'file';
      file.hidden = true;
      file.id = 'probe-file';
      document.body.append(file);
    });
    await page.locator('#probe-file').setInputFiles(join(fixtures, 'Signal-Shift.wav'));
    await page.evaluate(
      (chart) => window.inputProbe.start(chart, document.querySelector('#probe-file').files[0]),
      chart,
    );
    await page.waitForFunction(() => window.inputProbe.ready());
    const { x, y, sp } = await page.evaluate(() => window.inputProbe.begin());
    const at = (ms) => page.waitForFunction((t) => window.inputProbe.elapsed() >= t, ms);
    await at(650);
    await page.keyboard.press('d');
    await at(1300);
    await page.keyboard.down('f');
    await at(1840);
    await page.keyboard.up('f');
    await page.mouse.move(x + 2 * sp, y);
    await at(2600);
    await page.mouse.click(x + 2 * sp, y);
    await page.mouse.move(x + 3 * sp, y);
    await at(3250);
    await page.mouse.down();
    await at(3790);
    await page.mouse.up();
    await at(4200);
    const { log, events } = await page.evaluate(() => window.inputProbe.read());
    assert.deepEqual(errors, []);
    assert.equal(log.length, 6);
    assert.deepEqual(
      events.map((e) => e.noteId),
      ['k', 'kl', 'kl', 'p', 'pl', 'pl'],
    );
    const rows = log.map((entry, i) => {
      const e = events[i];
      return {
        ...entry,
        id: e.noteId,
        part: e.noteType,
        judged: e.expectedTimeMs + e.hitErrorMs,
        recorded: e.actualTimeMs,
        dispatchError: e.expectedTimeMs + e.hitErrorMs - entry.at,
        recordError: e.actualTimeMs - entry.at,
      };
    });
    console.log(JSON.stringify({ engine, rows }));
    for (const r of rows) {
      assert(r.trusted && Number.isFinite(r.recorded));
      if (flag === '--verify') {
        assert(Math.abs(r.dispatchError) <= 3, 'judgement uses dispatch instead of event time');
        assert(Math.abs(r.recordError) <= 3, 'record timestamp disagrees with event time');
      }
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
