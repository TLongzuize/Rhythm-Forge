const assert = require('node:assert/strict');
const { openSeason } = require('./browser-seasonal-navigation.cjs');
const { readFile } = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium, firefox, webkit } = require('playwright-core');

const artifact = process.argv[2];
const action = name => `[data-action="${name}"]`;
const nav = name => `.lz-top ${action('navigate')}[data-screen="${name}"]`;
const form = (type, mode) => `form[data-${type}-form="${mode}"]`;

async function verifyCampaign(page) {
  const [{ WINTER_EVENT, findWinterStage }, { WINTER_CHARTS }, { decodeRfSave }, { validateRfAccountSave }] = await Promise.all([
    import('../src/rf-winter.js'), import('../src/winter-charts.js'), import('../src/rf-save.js'), import('../src/rf-save-data.js'),
  ]);
  const select = (name, id) => page.locator(`${action(name)}[data-id="${id}"]`);
  const route = ['lantern-trail','village-choir','lantern-chorus','clock-restoration','workshop-wassail','workshop-signal',
    'door-of-echoes','echo-route','crystal-route','voice-in-the-ice','summit-crossing','warden-armor','warden-blizzard',
    'warden-overdrive','aurora-symphony','aurora-medley','survey-lanterns'];
  const checkpoint = route.indexOf(process.env.RF_CAMPAIGN_RESUME || route[0]);
  const lastStage = route.indexOf(process.env.RF_CAMPAIGN_STOP || route.at(-1));
  assert.ok(checkpoint >= 0 && lastStage >= checkpoint, 'Unknown or out-of-order campaign checkpoint');
  if (checkpoint) {
    await page.evaluate(async clearedIds => {
      state.account = await updateRfAccount(await openDb(), accountId(), account => {
        let seasonal = account.seasonal;
        let ledger = [...(account.ledger || [])];
        for (const eventStageId of clearedIds) {
          const play = { accountId: account.id, eventStageId, gameVersion: '0.4.0-dev',
            difficulty: findWinterStage(eventStageId).minimumDifficulty || 'easy',
            completedAt: Date.now(), completed: true, accuracy: 99, maxCombo: 50, score: 950000,
            holdsCompleted: 5, chordHits: 5, bossHp: 0, bossPlayerHp: 1 };
          const earned = winterPlayProgress(play, { ...account, seasonal }, ledger);
          if (!earned.cleared) throw Error('Could not prepare verified prefix stage ' + eventStageId);
          seasonal = earned.seasonal;
          ledger.push(...earned.awards);
        }
        if (!clearedIds.includes('workshop-signal')) return { seasonal, ledger };
        ledger = craftWinterCosmetic({ ...account, seasonal, ledger }, 'forge-snowflake');
        return { seasonal, ledger, winterEquipped: { avatar: 'forge-snowflake' } };
      });
      window.route('winter');
    }, route.slice(0, checkpoint));
    console.log('Resume fixture after verified stages ' + route.slice(0, checkpoint).join(', '));
  }
  for (let index = checkpoint; index <= lastStage; index++) {
    const id = route[index];
    const stage = findWinterStage(id);
    const difficulty = stage.minimumDifficulty || 'easy';
    if (index) {
      const chapter = WINTER_EVENT.chapters.find(item => item.stages.includes(stage)) || WINTER_EVENT.chapters.at(-1);
      if (stage.survey || stage.encore) {
        await select('winter-panel', 'encore').press('Enter');
        if (stage.survey) {
          const archive = page.getByLabel('Archived week');
          await archive.fill('1');
          await archive.press('Tab');
        }
      } else {
        await page.locator('[data-winter-setting="difficulty"]').selectOption(difficulty);
        await select('winter-chapter', chapter.id).press('Enter');
      }
      const start = select('winter-play', id);
      assert.equal(await start.isEnabled(), true, id + ' is unlocked');
      await start.press('Enter');
      if (stage.dialogue) await select('winter-start-stage', id).press('Enter');
      await page.locator(action('loader-start')).press('Enter');
      await page.waitForFunction(() => {
        const audio = document.getElementById('global-audio');
        return !audio.paused || !document.getElementById('initial-audio-banner').hidden;
      }, null, { timeout: 15000 });
      const allow = page.locator(action('resume-audio'));
      if (await allow.isVisible()) await allow.press('Enter');
    }
    const chart = WINTER_CHARTS[stage.track][difficulty];
    const rate = stage.bossRound ? 2 : 6;
    const phases = await page.evaluate(({ notes, duration, rate, realClock }) => new Promise((resolve, reject) => {
      const audio = document.getElementById('global-audio');
      const keys = ['d', 'f', 'j', 'k'];
      const events = notes.flatMap(note => [
        { time: note.timeMs, type: 'keydown', lane: note.lane },
        { time: note.type === 'hold' ? note.endTimeMs : note.timeMs + 40, type: 'keyup', lane: note.lane },
      ]).sort((a, b) => a.time - b.time || (a.type === 'keyup' ? -1 : 1));
      const phases = new Set();
      let cursor = 0;
      if (game.chart.notes.length !== notes.length) throw Error('Campaign fixture selected a different chart.');
      audio.playbackRate = rate;
      const timer = setInterval(() => {
        const phase = document.getElementById('winter-boss-hud')?.dataset.phase;
        if (phase != null) phases.add(Number(phase));
        // This workflow fixture supplies exact input timestamps. Raw input timing
        // is exercised separately by the real-clock boss and playback fixtures.
        const clock = window.songMs;
        const heard = realClock ? audio.currentTime * 1000 - 10 : Math.max(clock(), audio.currentTime * 1000) + 60;
        while (!audio.paused && events[cursor]?.time <= heard) {
          const event = events[cursor++];
          const key = keys[event.lane];
          if (!realClock) window.songMs = () => event.time;
          try {
            document.dispatchEvent(new KeyboardEvent(event.type, { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
          } finally { window.songMs = clock; }
        }
        const victory=document.querySelector('#winter-victory-continue');
        if(victory){
          phases.add(4);
          if(document.querySelector('.osu-results'))reject(Error('Results appeared before victory completed.'));
        }
        if (document.querySelector('.osu-results')) {
          clearInterval(timer);
          clearTimeout(deadline);
          resolve([...phases]);
        }
      }, 4);
      const deadline = setTimeout(() => {
        clearInterval(timer);
        reject(Error('Campaign playback did not reach results. Media time: ' + audio.currentTime));
      }, duration / rate + 15000);
    }), { notes: chart.notes, duration: chart.metadata.audioDurationMs, rate, realClock: !!stage.bossRound });
    const objective = page.getByText(/Expedition objective (cleared|outstanding)/);
    await objective.waitFor({ timeout: 10000 });
    if (await objective.textContent() !== 'Expedition objective cleared') {
      const scores = await page.evaluate(() => ({ expected: game.maxPossibleCombo, counts: game.counts, settings: game.settings.keys,
        firstMiss: game.events.find(event => event.judgement === 'miss')?.expectedTimeMs }));
      assert.fail(id + ' failed: ' + JSON.stringify(scores));
    }
    if (stage.bossRound) assert.deepEqual(phases, stage.bossRound===3?[0,1,2,3,4]:[0,1,2,3]);
    console.log('PASS campaign stage ' + id);
    const transition = page.getByRole('dialog', { name: 'Warden armor cracked' });
    if (await transition.isVisible()) await transition.getByRole('button', { name: 'Skip transition' }).press('Enter');
    if (stage === WINTER_EVENT.finale) {
      const ending = page.getByRole('dialog', { name: 'Aurora Symphony ending' });
      await ending.waitFor();
      await ending.getByRole('heading', { name: 'Two rhythms, one square' }).waitFor();
      await ending.locator(action('winter-postcard')).press('Enter');
      const postcardOptions = page.getByRole('dialog', { name: 'Winter Postcard' });
      await postcardOptions.getByLabel('Character').selectOption('warden');
      await postcardOptions.getByLabel('Scene').selectOption('frost-warden.jpg');
      await postcardOptions.getByLabel('Song').selectOption('aurora-symphony');
      await postcardOptions.getByLabel('Show attempts before first clear').check();
      const [postcard] = await Promise.all([
        page.waitForEvent('download'),
        postcardOptions.getByRole('button', { name: 'Download PNG' }).press('Enter'),
      ]);
      assert.equal((await readFile(await postcard.path())).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    }
    await page.getByRole('button', { name: 'Return to expedition' }).press('Enter');
    if (stage.survey) await select('winter-panel', 'expedition').press('Enter');
    if (id === 'workshop-signal') {
      await select('winter-panel', 'gift').press('Enter');
      await select('winter-craft', 'forge-snowflake').press('Enter');
      await page.getByText('Cosmetic crafted.', { exact: true }).waitFor();
      await select('winter-equip', 'forge-snowflake').press('Enter');
      await page.getByText('Cosmetic equipped.', { exact: true }).waitFor();
      await select('winter-panel', 'expedition').press('Enter');
    }
  }
  if (lastStage < route.length - 1) return;
  await select('winter-panel', 'passport').press('Enter');
  await page.getByText('Expedition complete · Winter 2026', { exact: true }).waitFor();
  await page.locator(nav('profile')).press('Enter');
  const settings = page.locator(form('account', 'update'));
  await settings.locator('[name="achievementTitle"]').selectOption({ label: 'Keeper of the Core' });
  await settings.locator('[name="achievementFrame"]').selectOption({ label: 'Lantern Keeper' });
  await settings.getByRole('button', { name: 'Save profile' }).press('Enter');
  await page.locator('.profile-overview').getByText('Keeper of the Core', { exact: true }).waitFor();
  assert.equal(await page.locator('.profile-avatar').getAttribute('data-frame'), 'achievement-winter-finale');
  await page.locator(action('navigate') + '[data-screen="saves"]').press('Enter');
  await page.locator(form('save', 'export') + ' select').selectOption('full');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(form('save', 'export')).getByRole('button', { name: 'Export save' }).press('Enter'),
  ]);
  const saved = await validateRfAccountSave(await decodeRfSave(await readFile(await download.path())));
  const passport = saved.account.seasonal[WINTER_EVENT.id];
  assert.equal(saved.account.winterEquipped.avatar, 'forge-snowflake');
  assert.equal(saved.account.title, 'Keeper of the Core');
  assert.equal(saved.account.avatarFrame, 'achievement-winter-finale');
  assert.equal(saved.account.ledger.filter(row => row.rewardId === 'winter-finale').length, 1);
  assert.ok(passport.completedAt);
  assert.ok(passport.expedition.surveys[0] > 0);
  assert.deepEqual(Object.keys(passport.stages).sort(), [...route].sort());
  console.log('PASS offline campaign workflow, alternate ending, PNG postcard, medley, archived survey and validated seasonal backup');
}

async function verifySeasonalHistoryReset(page) {
  const [{ WINTER_EVENT }, { decodeRfSave }, { validateRfAccountSave }] = await Promise.all([
    import('../src/rf-winter.js'), import('../src/rf-save.js'), import('../src/rf-save-data.js'),
  ]);
  const best = { hp: .82, score: 2450000 };
  const at = await page.evaluate(async best => {
    const now = Date.now() - 1000;
    const evidence = { cleared: true, date: now, score: 900000, accuracy: 95, campaignRevision: 2 };
    state.account = await updateRfAccount(await openDb(), accountId(), {
      seasonal: { [WINTER_EVENT.id]: {
        stages: Object.fromEntries(WINTER_BOSS_IDS.map(id => [id, evidence])),
        expedition: { gauntletWins: { easy: { ...best, at: now } } },
      } },
    });
    route('settings');
    return now;
  }, best);
  await page.locator(action('reset-data')).press('Enter');
  await page.locator('#rf-delete-modal [data-rf="confirm"]').press('Enter');
  await page.getByText('Scores and play history reset. Time Machine saved a checkpoint.').waitFor();
  await page.evaluate(() => route('saves'));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(form('save', 'export')).getByRole('button', { name: 'Export save' }).press('Enter'),
  ]);
  const saved = await validateRfAccountSave(await decodeRfSave(await readFile(await download.path())));
  assert.equal(saved.records.plays.length, 0);
  assert.deepEqual(saved.account.seasonal[WINTER_EVENT.id].expedition.gauntletWins.easy, { ...best, at });
  console.log('PASS standalone UI reset kept the seasonal Gauntlet best in an independently validated RF-USP backup');
}

async function verifyFeaturedVocals(page) {
  const select = (name, id) => page.locator(`${action(name)}[data-id="${id}"]`);
  const player = page.locator('[data-winter-setting="track"]');
  await select('winter-panel', 'music').press('Enter');
  const featured = player.locator('optgroup[label="Featured vocals"] option');
  assert.deepEqual(await featured.allTextContents(), [
    'Mary Christmas · Afrobeat · R&B', 'O Little Town of Bethlehem · Acoustic pop',
  ]);
  await player.selectOption({ label: 'Mary Christmas · Afrobeat · R&B' });
  const heard = async (id, start = 0) => page.waitForFunction(({id, start}) => {
    const audio = id === 'menu' ? winterAudio : document.getElementById(id);
    return audio?.src.startsWith('blob:') && !audio.paused && audio.currentTime > start;
  }, { id, start });
  await page.locator(action('toggle-winter-music')).press('Enter');
  await heard('menu');
  await page.locator(action('winter-track') + '[data-step="1"]').press('Enter');
  assert.match(await player.locator('option:checked').textContent(), /O Little Town/);
  await heard('menu');
  await page.locator(action('toggle-winter-music')).press('Enter');
  await select('winter-panel', 'expedition').press('Enter');
  await select('winter-chapter', 'workshop').press('Enter');
  await select('winter-preview', 'mary-christmas').press('Enter');
  await heard('song-preview-audio', 27);
  await select('winter-preview', 'mary-christmas').press('Enter');
  await select('winter-chapter', 'summit').press('Enter');
  await select('winter-preview', 'mega-hyper-ultrastorm').press('Enter');
  await heard('song-preview-audio', 30);
  await select('winter-preview', 'mega-hyper-ultrastorm').press('Enter');
  await select('winter-chapter', 'village').press('Enter');
  console.log('PASS featured vocal order and both new offline song previews');
}

async function verifyMenuContinuity(page) {
  const menu = page.locator('#menu-bgm-audio');
  const navigate = (screen) => page.locator(nav(screen)).press('Enter');
  const read = (winter = false) => page.evaluate(winter => {
    const active = winter ? winterAudio : document.getElementById('menu-bgm-audio');
    const inactive = winter ? document.getElementById('menu-bgm-audio') : winterAudio;
    return { src: active.src, time: active.currentTime, paused: active.paused, otherPaused: inactive.paused };
  }, winter);
  const progress = (previous, winter = false) => page.waitForFunction(({previous,winter}) => {
    const player = winter ? winterAudio : document.getElementById('menu-bgm-audio');
    return !player.paused && player.currentTime > (previous?.time ?? 0) + .06;
  }, {previous,winter});
  async function checkRoutes(routes, winter = false) {
    await progress(null, winter);
    const first = await read(winter);
    let last = first;
    for (const route of routes) {
      await navigate(route);
      const after = await read(winter);
      assert.equal(after.src, first.src, `${route} changed the menu track`);
      assert.ok(after.time >= last.time - .04, `${route} restarted the menu track`);
      assert.equal(after.paused, false, `${route} paused the menu track`);
      assert.equal(after.otherPaused, true, `${route} also played another menu track`);
      await progress(last, winter);
      last = await read(winter);
    }
  }

  await navigate('home');
  await checkRoutes(['library','practice','generator','tasks','winter','home']);
  const original = await read();
  await navigate('winter');
  await page.locator(action('winter-theme')).press('Enter');
  await page.locator(action('winter-panel') + '[data-id="music"]').press('Enter');
  await page.locator(action('toggle-winter-music')).press('Enter');
  await page.locator('[data-winter-setting="track"]').selectOption({label: 'Mary Christmas · Afrobeat · R&B'});
  await checkRoutes(['home','library','practice','generator','tasks','profile','settings'], true);
  const atSettings = await read(true);
  const bgm = page.locator('[data-setting="bgmEnabled"]');
  await bgm.press('Enter');
  assert.equal((await read(true)).paused, true);
  assert.equal(await menu.evaluate(audio => audio.paused), true);
  await bgm.press('Enter');
  await progress(atSettings, true);
  await navigate('winter');
  await page.locator(action('winter-panel') + '[data-id="expedition"]').press('Enter');
  const preview = page.locator(action('winter-preview') + '[data-id="jingle-bells"]').first();
  const beforePreview = await read(true);
  await preview.press('Enter');
  await page.waitForFunction(() => !document.getElementById('song-preview-audio').paused);
  assert.equal((await read(true)).paused, true);
  await preview.press('Enter');
  await progress(beforePreview, true);
  const beforeLoader = await read(true);
  await page.locator(action('winter-play') + '[data-id="lantern-trail"]').press('Enter');
  const startStage = page.locator(action('winter-start-stage'));
  if (await startStage.count()) await startStage.press('Enter');
  const back = page.locator(action('loader-back'));
  await back.waitFor();
  assert.equal((await read(true)).paused, true);
  await back.press('Enter');
  await page.locator('.osu-screen-library').waitFor();
  await progress(beforeLoader, true);
  await navigate('winter');
  await page.locator(action('winter-panel') + '[data-id="music"]').press('Enter');
  await page.locator(action('toggle-winter-music')).press('Enter');
  await progress(original);
  assert.equal((await read()).src, original.src);
  assert.equal((await read()).otherPaused, true);
  await page.locator(action('winter-panel') + '[data-id="expedition"]').press('Enter');
  console.log('PASS same source and advancing playback across menus, return from preview and loader, and global menu audio toggle');
}

async function verifyWinterPolish(page) {
  const profile = () => page.locator(nav('profile')).first().click();
  const home = () => page.locator(nav('home')).first().click();
  const visibleAccount = () => page.locator('.profile-overview').getAttribute('data-account-id');
  await profile();
  const original = await visibleAccount();
  await home();
  const banner = page.locator('.winter-spotlight');
  await banner.waitFor();
  const hide = page.getByRole('button', { name: 'Hide Winter Forge banner' });
  for (const viewport of [{width:1440,height:900},{width:320,height:720},{width:390,height:844},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    const box = await hide.evaluate(button => [button.offsetWidth, button.offsetHeight]);
    assert.ok(box.every(size => size >= 44), JSON.stringify({ viewport, box }));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true);
  }
  await hide.click();
  await banner.waitFor({ state: 'detached' });
  await page.locator(nav('settings')).first().click();
  const bgm = page.locator('#set-6');
  assert.equal(await bgm.locator('.bgm-built-in').count(), 22);
  assert.equal(await bgm.getByText(/Neon Circuit/i).count(), 0);
  const bgmPicker = page.waitForEvent('filechooser');
  await bgm.getByRole('button',{name:'Add music files'}).click();
  await page.evaluate(() => {
    window.bgmTestChanges=[];
    document.addEventListener('change',event => {
      if(event.target.id==='menu-bgm-file')window.bgmTestChanges.push([...event.target.files].map(file=>[file.name,file.type,file.size]));
    },true);
    new MutationObserver(()=> {
      const message=document.querySelector('.toast')?.textContent;
      if(message&&!window.bgmTestChanges.includes(message))window.bgmTestChanges.push(message);
    }).observe(document.body,{childList:true,subtree:true});
  });
  await (await bgmPicker).setFiles({
    name: 'forge-demo.wav', mimeType: 'audio/wav', buffer: await readFile(resolve('public/audio/forge-demo.wav')),
  });
  const localTrack = bgm.getByRole('button',{name:'Remove forge-demo.wav'});
  await localTrack.waitFor({timeout:8000}).catch(async error=>{
    throw Error('BGM file selection did not add a local track: '+JSON.stringify(await page.evaluate(()=>window.bgmTestChanges)), {cause:error});
  });
  await page.evaluate(() => {
    const previous = Math.random;
    Math.random = () => .9999;
    try {
      document.getElementById('menu-bgm-audio').dispatchEvent(new Event('ended'));
    } finally {
      Math.random = previous;
    }
  });
  await page.waitForFunction(() => {
    const player = document.getElementById('menu-bgm-audio');
    return player?.src.startsWith('blob:') && !player.paused && player.currentTime > .1;
  });
  await home();
  await banner.waitFor({ state: 'detached' });

  await page.setViewportSize({ width: 390, height: 844 });
  await profile();
  await page.locator(action('navigate') + '[data-screen="saves"]').click();
  const exportForm = page.locator(form('save', 'export'));
  await exportForm.locator('[name="saveType"]').selectOption('full');
  await exportForm.locator('[name="includeMedia"]').check();
  const download = page.waitForEvent('download');
  await exportForm.getByRole('button', { name: 'Export save' }).click();
  const bytes = await readFile(await (await download).path());
  const { decodeRfSave } = await import('../src/rf-save.js');
  const backup = await decodeRfSave(bytes);
  assert.deepEqual(backup.modules.music.data.map(track => track.name), ['forge-demo.wav']);
  await page.locator('[data-save-file]').setInputFiles({ name: 'winter.rfsave', mimeType: 'application/octet-stream', buffer: bytes });
  await page.locator(form('save', 'inspect')).getByRole('button', { name: 'Validate and preview' }).click();
  await page.getByRole('heading', { name: 'Import preview and integrity report' }).waitFor();
  await page.locator(form('save', 'commit')).getByRole('button', { name: 'Merge into local account' }).click();
  await page.getByText('Merge saved to the local account.').waitFor();
  await profile();
  const pin = page.locator(form('account','pin'));
  await page.locator('[data-account-remember]').check();
  await pin.locator('[name="pin"]').fill('2580');
  await pin.getByRole('button',{name:'Update PIN'}).click();
  await pin.locator('[name="previousPin"]').waitFor();
  assert.equal(await page.locator('[data-account-remember]').count(), 0);
  await page.reload();
  await page.getByText('Click the logo to start').waitFor();
  await page.locator('#rf-splash-logo').press('Enter');
  await profile();
  assert.notEqual(await visibleAccount(), original);
  await page.locator(nav('settings')).first().click();
  assert.equal(await localTrack.count(), 0);
  await profile();
  const switchForm = page.locator(form('account','switch'));
  await switchForm.locator('select').selectOption(original);
  await switchForm.locator('[name="pin"]').fill('0000');
  await switchForm.getByRole('button',{name:'Switch account'}).click();
  await page.getByText('The account or local PIN does not match.', {exact:true}).waitFor();
  assert.notEqual(await visibleAccount(), original);
  await switchForm.locator('select').selectOption(original);
  await switchForm.locator('[name="pin"]').fill('2580');
  await switchForm.getByRole('button',{name:'Switch account'}).click();
  await page.locator(`.profile-overview[data-account-id="${original}"]`).waitFor();
  await home();
  await banner.waitFor({state:'detached'});
  await page.locator(nav('settings')).first().click();
  await localTrack.waitFor();
  await page.getByRole('button',{name:'Show banner', exact:true}).click();
  await home();
  await banner.waitFor();
  await profile();
  const duplicate = page.locator(form('account','duplicate'));
  await duplicate.locator('[name="username"]').fill('Winter copy fixture');
  await duplicate.getByRole('button',{name:'Duplicate account'}).click();
  await page.getByRole('heading',{name:'Winter copy fixture'}).waitFor();
  const copied = await visibleAccount();
  assert.notEqual(copied, original);
  await page.locator(nav('settings')).first().click();
  await localTrack.waitFor();
  await profile();
  await page.getByRole('button',{name:'Delete account'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Delete account'}).click();
  await page.getByText('Guest profile', {exact:false}).waitFor();
  assert.equal(await switchForm.locator(`option[value="${copied}"]`).count(), 0);
  assert.equal(await switchForm.locator(`option[value="${original}"]`).count(), 1);
  console.log('PASS 22 bundled BGM tracks, custom music and media backup, banner hide/restore, desktop and phone layout, PIN after reload, wrong/right PIN, duplicate account and isolated deletion');
}

async function verify(engine) {
  const options = engine === 'chromium' && process.env.RF_CHROME_PATH ? { executablePath: process.env.RF_CHROME_PATH } : {};
  const browser = await ({ chromium, firefox, webkit })[engine].launch(options);
  try {
    const context = await browser.newContext({ locale: 'en-US', offline: engine !== 'webkit', acceptDownloads: true });
    const external = [];
    await context.route(/^https?:/, route => { external.push(route.request().url()); return route.abort(); });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(artifact).href, { waitUntil: 'domcontentloaded' });
    await page.getByText('Click the logo to start').waitFor();
    await page.locator('#rf-splash-logo').press('Enter');
    await page.locator(action('dismiss-winter')).press('Enter');
    await page.locator(nav('profile')).press('Enter');
    await page.locator(form('account', 'create') + ' input').fill('Offline player');
    await page.locator(form('account', 'create')).getByRole('button', { name: 'Create account' }).press('Enter');
    await page.locator('.profile-overview h2').getByText('Offline player').waitFor();
    const profileExport=page.waitForEvent('download');
    await page.getByRole('button',{name:'Share profile',exact:true}).press('Enter');
    const png=await profileExport;
    assert.equal(png.suggestedFilename(),'rhythm-forge-profile.png');
    const card=await readFile(await png.path());
    assert.equal(card.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(card.readUInt32BE(16),1200);assert.equal(card.readUInt32BE(20),630);
    await page.locator(action('navigate') + '[data-screen="saves"]').press('Enter');
    const exportForm = page.locator(form('save', 'export'));
    await exportForm.locator('input[name="password"]').fill('Standalone test fixture');
    await exportForm.locator('input[name="confirmation"]').fill('Standalone test fixture');
    const pending = page.waitForEvent('download', { timeout: 15000 });
    await exportForm.getByRole('button', { name: 'Export save' }).press('Enter');
    const download = await pending.catch(async error => {
      throw Error('Standalone RF-USP export: ' + await page.locator('#save-operation-status').textContent(), { cause: error });
    });
    const bytes = await readFile(await download.path());
    await page.locator('[data-save-file]').setInputFiles({ name: 'offline.rfsave', mimeType: 'application/octet-stream', buffer: bytes });
    const importForm = page.locator(form('save', 'inspect'));
    await importForm.locator('input[name="password"]').fill('Standalone test fixture');
    await importForm.getByRole('button', { name: 'Validate and preview' }).press('Enter');
    await page.getByRole('heading', { name: 'Import preview and integrity report' }).waitFor();
    await page.locator(form('save', 'commit')).getByRole('button', { name: 'Merge into local account' }).press('Enter');
    await page.getByText('Merge saved to the local account.').waitFor();
    if (process.env.RF_VERIFY_MENU_CONTINUITY === '1') await verifyMenuContinuity(page);
    if (process.env.RF_VERIFY_WINTER_POLISH === '1') {
      await verifyWinterPolish(page);
      assert.deepEqual(external, []);
      assert.deepEqual(errors, []);
      console.log(`PASS ${engine} offline encrypted backup export and merge with Winter Festival account and menu checks`);
      return;
    }
    if (process.env.RF_VERIFY_WINTER_RESET === '1') await verifySeasonalHistoryReset(page);

    await openSeason(page,'winter','keyboard');
    await page.locator('.winter-map').evaluate(async map => {
      const url = getComputedStyle(map).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
      const image = new Image();
      image.src = url;
      await image.decode();
    });
    if (process.env.RF_VERIFY_FEATURED_VOCALS === '1') await verifyFeaturedVocals(page);
    await page.locator(action('winter-play') + '[data-id="lantern-trail"]').press('Enter');
    const startStage = page.locator(action('winter-start-stage'));
    if (await startStage.count()) await startStage.press('Enter');
    await page.locator(action('loader-start')).press('Enter');
    await page.locator('#game-canvas').waitFor();
    await page.waitForFunction(() => {
      const audio = document.getElementById('global-audio');
      return audio.src.startsWith('blob:') && !audio.paused && audio.currentTime > .1;
    }, null, { timeout: 15000 });
    assert.equal(await page.evaluate(() => bgmAudio.paused && winterAudio.paused), true);
    assert.deepEqual(external, []);
    if (process.env.RF_VERIFY_CAMPAIGN === '1') await verifyCampaign(page);
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    console.log(`PASS ${engine} offline account, encrypted standalone import/export, expedition artwork and bundled campaign audio`);
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const engine of process.argv.slice(3)) await verify(engine);
})().catch(error => { console.error(error); process.exitCode = 1; });
