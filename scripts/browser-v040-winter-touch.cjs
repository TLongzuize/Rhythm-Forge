const assert = require('node:assert/strict');
const { openSeason } = require('./browser-seasonal-navigation.cjs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');
const { version } = require('../package.json');
const dir = resolve(process.env.RF_VERIFY_ARTIFACT_DIR || `artifacts/v${version}`);
const basename = process.env.RF_VERIFY_BASENAME || `Rhythm-Forge-v${version}-WINTER-FORGE-2026`;
(async()=>{
  const browser=await chromium.launch();
  const context=await browser.newContext({offline:true, hasTouch:true, viewport:{width:390,height:844}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const action=(name,id)=>page.locator(`[data-action="${name}"]${id?'[data-id="'+id+'"]':''}`);
  try {
    await context.addInitScript(()=>localStorage.setItem('rf-settings',JSON.stringify({theme:'winter-forge'})));
    await page.goto(pathToFileURL(resolve(dir,`${basename}${process.env.RF_VERIFY_ARTIFACT_DIR ? '-Full' : ''}.html`)).href);
    await page.getByText('Click the logo to start').waitFor();
    await page.locator('#rf-splash-logo').tap();
    await action('dismiss-winter').tap();
    const homeButtons=page.locator('.lz-strip-btns > .lz-mb');
    await homeButtons.first().waitFor();
    assert.deepEqual(await homeButtons.allTextContents(),['settings','play','edit','generate','import']);
    await page.screenshot({path:resolve(dir,'qa/winter-polish-home-390.png')});
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:resolve(dir,'qa/winter-polish-home-1440.png')});
    await page.locator('header [data-screen="profile"]').click();
    await page.locator('[data-action="navigate"][data-screen="saves"]').click();
    await page.locator('[data-save-file]').setInputFiles(resolve(__dirname,'../tests/fixtures/v040-winter-completed.rfsave'));
    await page.getByRole('button',{name:'Validate and preview'}).click();
    await page.getByRole('button',{name:'Import account'}).click();
    await page.getByText('Account imported and saved locally.').waitFor();
    for(const [round,id] of ['warden-armor','warden-blizzard','warden-overdrive'].entries()){
      await page.setViewportSize({width:390,height:844});
      await openSeason(page,'winter');
      await action('winter-chapter','summit').tap();
      await page.locator('[data-winter-setting="difficulty"]').selectOption('expert');
      await page.getByText('Thanks for playing Rhythm Forge v0.4.0!').waitFor();
      await action('winter-play',id).tap();
      await action('winter-start-stage').tap();
      await action('loader-start').tap();
      await page.waitForFunction(()=>game?.eventBoss?.round && !audio.paused);
      assert.equal(await page.locator('#root .osu-festival, #root .winter-wreath').count(),0);
      {
        const tap=await page.evaluate(()=>{
          const chart=game.chart;
          const boss=game.eventBoss;
          const control=boss.control[0];
          const note=chart.notes.find(note=>note.type==='tap'&&(control?
            note.timeMs>control.start+600&&note.timeMs<control.end-250&&wardenVisualLane(note.lane,note.timeMs)!==note.lane:
            note.timeMs>boss.start+14*boss.beat&&winterBossPhase(boss,note.timeMs).pressure==='attack'));
          game.missCursor=chart.notes.findIndex(item=>item.timeMs>=note.timeMs-200);
          audio.currentTime=(note.timeMs+outputLatencyMs()-playOffsetMs()-80)/1000;
          resetClock();
          const point=game.geo;
          return {x:point.x0+point.sp*wardenVisualLane(note.lane,note.timeMs), y:game.canvas.getBoundingClientRect().bottom-30, noteId:note.id};
        });
        await page.touchscreen.tap(tap.x,tap.y);
        const played=await page.evaluate(id=>game.events.some(event=>event.noteId===id&&event.judgement!=='miss'),tap.noteId);
        assert.equal(played,true,'touch receptor routed the tap to the correct lane');
      }
      await page.evaluate(()=>{
        pauseGame();
        const boss=game.eventBoss;
        const firstAttack=boss.start+(boss.round===1?14:boss.round===2?10:6)*boss.beat;
        game.playback.frozenTime=firstAttack;
        const ctx=game.canvas.getContext('2d');
        const orig=ctx.setLineDash.bind(ctx);
        ctx.setLineDash=pattern=>{if(pattern[0]===5)game.canvas.testEcho=true;if(pattern[0]===3)game.canvas.testAnchor=true;orig(pattern);};
        const draw=window.drawNoteShape;
        window.drawNoteShape=function(ctx,x,...args){
          if(ctx.globalAlpha<.85)game.canvas.testDimming=true;
          const lane=(x-game.geo.x0)/game.geo.sp;
          if(Math.abs(lane-Math.round(lane))>.035)game.canvas.testDrift=true;
          return draw(ctx,x,...args);
        };
        const receptor=window.drawReceptorShape;
        window.drawReceptorShape=function(ctx,x,...args){
          const lane=(x-game.geo.x0)/game.geo.sp;
          if(Math.abs(lane-Math.round(lane))>.05)game.canvas.testReceptor=true;
          return receptor(ctx,x,...args);
        };
        game.drawLoop(performance.now());
        window.drawNoteShape=draw;
        window.drawReceptorShape=receptor;
      });
      const effects=await page.locator('#game-canvas').evaluate(canvas=>({echo:canvas.testEcho, anchor:canvas.testAnchor, dim:canvas.testDimming, drift:canvas.testDrift, receptor:canvas.testReceptor}));
      assert.equal(effects.anchor&&effects.receptor,true,JSON.stringify(effects));
      if(round===1)assert.equal(effects.dim&&effects.drift,true,JSON.stringify(effects));
      if(round===2)assert.equal(effects.echo,true,JSON.stringify(effects));
      const layout=await page.locator('#winter-phase').evaluate(node=>{
        const phase=node.getBoundingClientRect(), hud=node.closest('#winter-boss-hud').getBoundingClientRect();
        return [node.textContent, phase.bottom<hud.bottom-2, node.scrollHeight<=node.clientHeight];
      });
      assert.equal(layout[1]&&layout[2],true,layout[0]);
      await page.locator('.pause-overlay').evaluate(el=>el.style.setProperty('display','none','important'));
      await page.screenshot({path:resolve(dir,'qa/winter-polish-boss-'+(round+1)+'-390.png')});
      await page.locator('.pause-overlay').evaluate(el=>el.style.removeProperty('display'));
      await page.locator('.pause-overlay [data-action="exit-game"]').tap();
      await page.waitForFunction(()=>state.screen!=='game');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS completed demo import, Expert touch through fixed and remapped lanes, visible phase captions, moving receptors with anchors, veiled/drifting notes and dashed echoes.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
