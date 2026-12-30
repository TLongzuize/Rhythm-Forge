// Exercise the shipped Web keyboard, pointer, scoring and event-recording paths.
// --verify uses a known linear media clock. --media keeps actual WAV playback
// and samples the game clock before and after the busy capture listener.
// Neither diagnostic measures acoustic latency or physical input hardware.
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
  begin({live,touch}){
    const zero=performance.now();
    const elapsed=live?()=>audio.currentTime*1000:()=>performance.now()-zero;
    if(!live){
      Object.defineProperty(audio,'currentTime',{configurable:true,get:()=>elapsed()/1000});
      resetClock();
    }
    let pending=null;
    const log=[];
    const capture=event=>{
      if(event.type==='keyup'&&event.key!=='f')return;
      if(event.type==='pointerup'&&(touch||log.length===4))return;
      const delay=[0,38,27,46,36,28][log.length];
      if(delay==null)return;
      const start=performance.now();
      let at=event.timeStamp-zero;
      if(live){
        // A call to songMs() here would change coasting and input history.
        const copy={...clk,inputSamples:clk.inputSamples?.slice()};
        advanceV3Clock(copy,audio,audio.currentTime*1000,start);
        at=copy.est+playOffsetMs();
      }
      pending=event;
      while(performance.now()-start<delay){}
      log.push({type:event.type,trusted:event.isTrusted,at,delay,lag:performance.now()-event.timeStamp,
        ...(live?{beforeCapture:start-event.timeStamp}:{}),
        ...(event.pointerType==='touch'?{touch:true,pad:event.target.matches('.touch-pad')}:{} )});
    };
    for(const key of ['keydown','keyup','pointerdown','pointerup']){
      window.addEventListener(key,capture,true);
      if(live)window.addEventListener(key,event=>{
        // Read the clock that the handler just sampled, without advancing it.
        if(event===pending)log.at(-1).atDispatch=clk.est+playOffsetMs();
      });
    }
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
    const touch = process.argv.includes('--touch');
    const page = await browser.newPage({
      hasTouch: touch,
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
    // Firefox touch emulation delivers touch pointers but mouse buttons
    // only emit mouse events there. Keep the mouse hold in its own run.
    if (touch) chart.notes[3] = { id: 'touch', type: 'tap', lane: 3, timeMs: 3250 };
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
    const live = flag === '--media';
    const { x, y, sp } = await page.evaluate((options) => window.inputProbe.begin(options), { live, touch });
    const at = (ms) => page.waitForFunction((t) => window.inputProbe.elapsed() >= t, ms);
    await at(650);
    await page.keyboard.press('d');
    await at(1300);
    await page.keyboard.down('f');
    await at(1840);
    await page.keyboard.up('f');
    await page.mouse.move(x + 2 * sp, y);
    await at(2600);
    if (touch) await page.touchscreen.tap(x + 2 * sp, y);
    else await page.mouse.click(x + 2 * sp, y);
    await page.mouse.move(x + 3 * sp, y);
    await at(3250);
    if (touch) await page.touchscreen.tap(x + 3 * sp, y);
    else {
      await page.mouse.down();
      await at(3790);
      await page.mouse.up();
    }
    await at(4200);
    const { log, events } = await page.evaluate(() => window.inputProbe.read());
    assert.deepEqual(errors, []);
    const ids = touch ? ['k', 'kl', 'kl', 'p', 'touch'] : ['k', 'kl', 'kl', 'p', 'pl', 'pl'];
    if (log.length !== ids.length)
      console.error(JSON.stringify({ log, events: events.map((e) => [e.noteId, e.noteType, e.hitErrorMs]) }));
    assert.equal(log.length, ids.length);
    assert.deepEqual(
      events.map((e) => e.noteId),
      ids,
    );
    const rows = log.map((entry, i) => {
      const e = events[i];
      // A missed note has no timestamp. Preserve it as a miss instead of
      // coercing null to zero and reporting a fictitious timing error.
      const judged = Number.isFinite(e.hitErrorMs) ? e.expectedTimeMs + e.hitErrorMs : null;
      return {
        ...entry,
        id: e.noteId,
        part: e.noteType,
        judged,
        recorded: e.actualTimeMs,
        dispatchError: judged == null ? null : judged - entry.at,
        recordError: Number.isFinite(e.actualTimeMs) ? e.actualTimeMs - entry.at : null,
      };
    });
    console.log(JSON.stringify({ engine, ...(live ? { reference: 'game clock at capture' } : {}), rows }));
    if (touch)
      assert(
        rows.slice(3).every((r) => r.touch && r.pad),
        'touch must reach both dedicated pads',
      );
    if (live)
      assert(
        rows.every((row) => Number.isFinite(row.atDispatch)),
        'missing game clock after input',
      );
    for (const r of rows) {
      assert(
        r.trusted && Number.isFinite(r.recorded) && Number.isFinite(r.judged),
        'expected a timed input for ' + r.id,
      );
      if (live) assert(Math.abs(r.recorded - r.judged) < 0.001, 'replay time must match judgement');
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
