const assert = require('node:assert/strict');
const { mkdir, readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright-core');

const dist = path.resolve(process.env.RF_VERIFY_WEB_ROOT || 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.jpg':'image/jpeg', '.mp3':'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/fixture') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>Migration fixture</title>');
  const file = path.resolve(dist, pathname === '/' ? 'index.html' : '.' + pathname);
  if (!file.startsWith(dist + path.sep)) return res.writeHead(400).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': body.length }).end(body);
  } catch { res.writeHead(404).end(); }
});
const action = name => `[data-action="${name}"]`;
const screen = name => `${action('navigate')}[data-screen="${name}"]`;
const form = name => `form[data-account-form="${name}"]`;

function projectState(page, owner, title, revision, includeCharts = false) {
  return page.evaluate(({ owner, title, revision, includeCharts }) => new Promise((resolve, reject) => {
    const open = indexedDB.open('rhythm-forge-usp1');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('projects', revision ? 'readwrite' : 'readonly');
      const store = tx.objectStore('projects');
      const read = store.index('byAccount').getAll(owner);
      let project;
      read.onsuccess = () => {
        project = read.result.find(row => row.title === title);
        if (project && revision) {
          project.revision = revision;
          store.put(project);
        }
      };
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.oncomplete = () => {
        db.close();
        resolve(project ? { id: project.id, revision: project.revision,
          charts: includeCharts ? project.charts : project.charts.length } : null);
      };
    };
  }), { owner, title, revision, includeCharts });
}

async function verifyBossWin(page, openStage, gauntlet = false) {
  const [{ findWinterStage }, { WINTER_CHARTS }] = await Promise.all([import('../src/rf-winter.js'), import('../src/winter-charts.js')]);
  let expectedHp = 1;
  for (const id of ['warden-armor', 'warden-blizzard', 'warden-overdrive']) {
    const stage = findWinterStage(id);
    const chart = WINTER_CHARTS[stage.track].easy;
    await openStage(id);
    if (gauntlet) {
      await page.waitForFunction(() => Number.isFinite(document.querySelector('#game-canvas')?.drawnPlayerHp));
      const hp = await page.locator('#game-canvas').evaluate(canvas => canvas.drawnPlayerHp);
      assert.ok(Math.abs(hp - expectedHp) <= .011);
    }
    const outcome = await page.evaluate(({ notes, duration, omit }) => new Promise((resolve, reject) => {
      const audio = document.getElementById('global-audio'), keys = ['d', 'f', 'j', 'k'];
      const events = notes.filter(note => note.id !== omit).flatMap(note => [
        { at: note.timeMs, type: 'keydown', lane: note.lane },
        { at: note.type === 'hold' ? note.endTimeMs : note.timeMs + 35, type: 'keyup', lane: note.lane },
      ]).sort((a, b) => a.at - b.at || (a.type === 'keyup' ? -1 : 1));
      const pressures = new Set(), phases = new Set();
      let cursor = 0;
      let hp = 1;
      audio.playbackRate = 2;
      const loop = setInterval(() => {
        const hud = document.getElementById('winter-boss-hud');
        if (hud?.dataset.pressure) pressures.add(hud.dataset.pressure);
        if (hud?.dataset.phase != null) phases.add(Number(hud.dataset.phase));
        const drawnHp = document.getElementById('game-canvas')?.drawnPlayerHp;
        if (Number.isFinite(drawnHp)) hp = drawnHp;
        const clock = audio.currentTime * 1000 - 10;
        while (!audio.paused && events[cursor]?.at <= clock) {
          const { type, lane } = events[cursor++], key = keys[lane];
          document.dispatchEvent(new KeyboardEvent(type, { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
        }
        if (document.querySelector('.osu-results')) {
          clearInterval(loop);
          clearTimeout(deadline);
          resolve({ pressures: [...pressures].sort(), phases: [...phases].sort(), hp });
        }
      }, 6);
      const deadline = setTimeout(() => { clearInterval(loop); reject(Error('Boss fixture did not reach results.')); }, duration / 2 + 15000);
    }), { notes: chart.notes, duration: chart.metadata.audioDurationMs,
      omit: gauntlet && stage.bossRound === 1 ?
        chart.notes.findLast(note => note.type === 'tap' && note.timeMs < chart.metadata.audioDurationMs - 600)?.id : undefined });
    const result = page.locator('.winter-boss-result');
    const objective = result.getByRole('heading', { name: /Expedition objective (cleared|outstanding)/ });
    await objective.waitFor({ timeout: 10000 });
    assert.equal(await objective.textContent(), 'Expedition objective cleared', await result.innerText());
    assert.deepEqual(outcome.pressures, ['attack', 'quiet', 'warning']);
    assert.deepEqual(outcome.phases, [0, 1, 2]);
    const transition = page.getByRole('dialog', { name: 'Warden armor cracked' });
    if (await transition.isVisible()) await transition.getByRole('button', { name: 'Skip transition' }).press('Enter');
    if (stage.bossRound < 3) {
      assert.equal(await result.locator(action('winter-advance')).count(), 1);
      if (gauntlet) {
        if (stage.bossRound === 1) {
          assert.ok(outcome.hp < .88 && outcome.hp > .6, 'Gauntlet logged the deliberate miss');
          await result.getByText('HP loss by attack', { exact: true }).waitFor();
        }
        expectedHp = Math.min(1, outcome.hp + .12);
      }
    }
    console.log(`PASS ${stage.title} via automated keys at 2×, including attack telegraphs`);
    if (!gauntlet || stage.bossRound === 3) await page.getByRole('button', { name: 'Return to expedition' }).press('Enter');
  }
  assert.equal(await page.locator(action('winter-play') + '[data-id="aurora-symphony"]').isEnabled(), true);
  console.log('PASS three-song Frost Warden arc unlocked the final concert');
  if (gauntlet) {
    await page.locator(action('winter-panel') + '[data-id="journal"]').press('Enter');
    await page.getByText(/easy · [\d,]+ points · .*% HP/).waitFor();
    console.log('PASS Gauntlet carried surviving HP plus 12% and persisted all three rounds to the Frost Ledger');
  }
}

async function verifyGenerationRaces(page, owner, otherOwner) {
  const wave = await readFile(path.join(dist, 'public/audio/forge-demo.wav'));
  const navigate = name => page.locator((name === 'profile' ? '.lz-top ' : '.lz-modes ') + screen(name)).click();
  const task = (title, stage) => page.locator(`.generation-task[data-stage="${stage}"]`).filter({ hasText: title });
  const release = () => page.evaluate(() => window.releaseCompositionReplies());
  const queue = async title => {
    await navigate('generator');
    await page.locator('.audio-source-card input').setInputFiles({ name: title + '.wav', mimeType: 'audio/wav', buffer: wave });
    await page.locator('.audio-source-card').getByText(title, { exact: true }).waitFor();
    await page.evaluate(() => { window.holdComposition = true; });
    await page.locator(action('analyze')).click();
    await page.waitForFunction(() => window.pendingCompositionReplies.length === 1, null, { timeout: 30000 });
    const before = await projectState(page, owner, title);
    assert.equal(before?.charts, 0);
    return before;
  };
  const switchTo = async id => {
    await page.locator(form('switch') + ' select').selectOption(id);
    await page.locator(form('switch') + ' button').click();
    await page.locator(`.profile-overview[data-account-id="${id}"]`).waitFor();
  };

  if (process.env.RF_VERIFY_BOSS === '1') {
    await page.evaluate(async ({ ownerId, gauntlet }) => {
      const { openRfAccountDb, updateRfAccount } = await import('/src/rf-accounts.js');
      const { winterPlayProgress } = await import('/src/rf-winter.js');
      const db = await openRfAccountDb();
      try {
        await updateRfAccount(db, ownerId, account => {
          let seasonal = account.seasonal;
          const ledger = [...(account.ledger || [])];
          const prepare = ['lantern-trail','village-choir','lantern-chorus','clock-restoration','workshop-wassail',
            'workshop-signal','door-of-echoes','echo-route','voice-in-the-ice','summit-crossing'];
          if (gauntlet) prepare.push('warden-armor','warden-blizzard','warden-overdrive');
          for (const eventStageId of prepare) {
            const play = { accountId: ownerId, eventStageId, gameVersion: '0.4.0-dev', difficulty: 'easy',
              completedAt: Date.now(), completed: true, accuracy: 93, maxCombo: 30, score: 850000,
              holdsCompleted: 0, chordHits: 0, bossHp: 0, bossPlayerHp: 1 };
            const state = winterPlayProgress(play, { ...account, seasonal }, ledger);
            if (!state.cleared) throw Error('The boss preparation fixture could not clear ' + eventStageId);
            seasonal = state.seasonal;
            ledger.push(...state.awards);
          }
          return { seasonal, ledger };
        });
      } finally { db.close(); }
    }, { ownerId: owner, gauntlet: process.env.RF_VERIFY_GAUNTLET === '1' });
    await navigate('profile');
    await switchTo(otherOwner);
    await switchTo(owner);
    const title = 'Completion during Frost Warden';
    await queue(title);
    await navigate('winter');
    await page.locator(action('winter-chapter') + '[data-id="summit"]').press('Enter');
    const openStage = async id => {
      await page.locator(action('winter-play') + `[data-id="${id}"]`).press('Enter');
      await page.getByRole('dialog').locator(action('winter-start-stage')).press('Enter');
      await page.locator(action('loader-start')).press('Enter');
      await page.waitForFunction(() => !document.getElementById('global-audio').paused, null, { timeout: 14000 });
    };
    await page.locator(action('winter-chapter-story')).press('Enter');
    await page.getByRole('dialog', { name: 'Aurora Summit' }).getByText('Mira', { exact: true }).waitFor();
    await page.locator(action('close-winter-dialogue')).press('Enter');
    await openStage('warden-armor');
    const canvas = await page.locator('#game-canvas').elementHandle();
    const armor = page.locator('#winter-boss-health');
    const before = await armor.evaluate(progress => progress.value);
    const audio = page.locator('#global-audio');
    const source = await audio.evaluate(media => media.src);
    await release();
    await expectProjectCharts(page, owner, title, 4);
    assert.equal(await canvas.evaluate(element => element.isConnected), true);
    assert.equal(await armor.evaluate(progress => progress.value), before);
    assert.equal(await audio.evaluate((media, expectedSource) => !media.paused && media.src === expectedSource, source), true);
    await page.locator(action('pause-game')).press('Enter');
    await page.locator('.pause-overlay ' + action('exit-game')).press('Enter');
    console.log('PASS V2 commit during Frost Warden retained the active canvas, boss armor and audio');
    if (process.env.RF_VERIFY_BOSS_SURVIVAL === '1') {
      await navigate('winter');
      await page.locator('[data-winter-setting="difficulty"]').selectOption('hard');
      await openStage('warden-armor');
      for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
        await page.setViewportSize(viewport);
        const bar = await armor.boundingBox();
        const field = await page.locator('#game-canvas').boundingBox();
        const controls = await page.locator('.play-topline').boundingBox();
        assert.ok(bar && field && controls);
        assert.ok(Math.abs(bar.x + bar.width / 2 - viewport.width / 2) <= 2);
        assert.ok(bar.width >= viewport.width * .48 && bar.height >= 12);
        assert.ok(bar.y + bar.height < field.y);
        assert.equal(await page.locator('#winter-player-health').count(), 0);
        const phaseFits = await page.locator('#winter-phase').evaluate(label => {
          const bounds = label.getBoundingClientRect(), frame = label.closest('.winter-boss-hud').getBoundingClientRect();
          return bounds.top >= frame.top && bounds.bottom <= frame.bottom - 2 && label.scrollHeight <= label.clientHeight;
        });
        assert.equal(phaseFits, true, 'phase label is fully inside the boss frame');
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.waitForFunction(() => {
        const hp = document.querySelector('#game-canvas')?.drawnPlayerHp;
        return hp > .5 && hp < 1 && !document.getElementById('global-audio').paused;
      }, null, { timeout: 12000 });
      await page.getByText('The Warden depleted your HP.', { exact: false }).waitFor({ timeout: 12000 });
      await page.getByText('Expedition objective outstanding', { exact: true }).waitFor();
      assert.ok(Number(await page.locator('.result-judgement.miss strong').textContent()) > 1);
      assert.equal(await page.getByRole('button', { name: 'Continue to round 2' }).count(), 0);
      console.log('PASS centered boss HP on desktop, portrait and landscape. Hard survived the first miss on the normal player HP bar and failed after HP ran out');
    }
    if (process.env.RF_VERIFY_BOSS_WIN === '1') {
      if (process.env.RF_VERIFY_BOSS_SURVIVAL === '1') await page.getByRole('button', { name: 'Return to expedition' }).press('Enter');
      else await navigate('winter');
      await page.locator('[data-winter-setting="difficulty"]').selectOption('easy');
      await verifyBossWin(page, openStage);
    }
    if (process.env.RF_VERIFY_GAUNTLET === '1') {
      if (process.env.RF_VERIFY_BOSS_SURVIVAL === '1') await page.getByRole('button', { name: 'Return to expedition' }).press('Enter');
      else await navigate('winter');
      const select = (name, id) => page.locator(action(name) + `[data-id="${id}"]`);
      await select('winter-chapter', 'village').press('Enter');
      await select('winter-rescue', 'choir').press('Enter');
      await page.getByText('Rescue the choir', { exact: true }).waitFor();
      await select('winter-clue', 'tuning').press('Enter');
      await select('winter-chapter', 'cavern').press('Enter');
      await select('winter-clue', 'cylinder').press('Enter');
      await page.getByText(/cylinder has one track marked/).waitFor();
      await select('winter-panel', 'encore').press('Enter');
      assert.equal(await select('winter-play', 'first-voice').isEnabled(), true);
      await select('winter-preview', 'first-voice').press('Enter');
      await page.waitForFunction(() => [...document.querySelectorAll('audio')].some(media =>
        !media.paused && media.src.endsWith('first-voice.mp3') && media.currentTime >= 8));
      await select('winter-preview', 'first-voice').press('Enter');
      console.log('PASS rescue, two chapter props, recovered track unlock and timed song preview');
      await select('winter-panel', 'expedition').press('Enter');
      await select('winter-chapter', 'summit').press('Enter');
      await select('winter-rehearse', 'warden-blizzard').press('Enter');
      await page.locator(action('loader-start')).press('Enter');
      await page.waitForFunction(() => [...document.querySelectorAll('audio')].some(media => !media.paused && media.playbackRate === .7));
      await page.locator(action('pause-game')).press('Enter');
      await page.locator('.pause-overlay ' + action('exit-game')).press('Enter');
      console.log('PASS Whiteout rehearsal opened the original audio at 0.7×');
      await navigate('winter');
      await page.locator('[data-winter-setting="difficulty"]').selectOption('easy');
      await verifyBossWin(page, async id => {
        const start = id === 'warden-armor' ? action('winter-gauntlet') : action('winter-advance');
        await page.locator(start).press('Enter');
        await page.locator(action('loader-start')).press('Enter');
        await page.waitForFunction(() => !document.getElementById('global-audio').paused, null, { timeout: 14000 });
      }, true);
    }
    return;
  }

  if (process.env.RF_VERIFY_LIVE_PHASES === '1') {
    for (const phase of ['playing', 'countdown']) {
      const title = 'Completion during ' + phase;
      await queue(title);
      await navigate('library');
      await page.locator('.lz-card').getByText('Original library song', { exact: true }).click();
      await page.locator('.lz-foot-bar ' + action('play-project')).click();
      await page.locator(action('loader-start')).press('Enter');
      await page.waitForFunction(() => !document.getElementById('global-audio').paused, null, { timeout: 14000 });
      const canvas = await page.locator('#game-canvas').elementHandle();
      if (phase === 'countdown') {
        await page.locator(action('pause-game')).press('Enter');
        await page.locator('.pause-overlay').waitFor({ state: 'visible' });
        await page.locator('.pause-overlay ' + action('resume-game')).press('Enter');
      }
      const game = page.locator('#rhythm-game');
      const audio = () => page.locator('#global-audio').evaluate(media => ({ src: media.src, time: media.currentTime, paused: media.paused }));
      const before = await audio();
      assert.equal(await game.getAttribute('data-playback'), phase);
      await release();
      await expectProjectCharts(page, owner, title, 4);
      assert.equal(await canvas.evaluate(element => element.isConnected), true);
      const after = await audio();
      assert.equal(await game.getAttribute('data-playback'), phase);
      assert.equal(after.src, before.src);
      if (phase === 'countdown') assert.deepEqual(after, before);
      else assert.ok(!after.paused && after.time >= before.time);
      await page.locator(action('pause-game')).press('Enter');
      await page.locator('.pause-overlay ' + action('exit-game')).press('Enter');
      await navigate('tasks');
      await task(title, 'completed').waitFor();
    }
    console.log('PASS V2 jobs committed during active play and resume countdown without remounting or moving the audio');
  }

  const cancelled = 'Cancelled destination';
  const pending = await queue(cancelled);
  await navigate('tasks');
  await task(cancelled, 'composing').locator(action('cancel-job')).click();
  await task(cancelled, 'cancelled').waitFor();
  await release();
  assert.deepEqual(await projectState(page, owner, cancelled), pending);

  const modified = 'Modified destination';
  await queue(modified);
  const changed = await projectState(page, owner, modified, 'changed-in-second-connection');
  await navigate('tasks');
  await release();
  await task(modified, 'failed').getByText('The destination song changed or was deleted.', { exact: false }).waitFor();
  assert.deepEqual(await projectState(page, owner, modified), changed);

  const deleted = 'Deleted destination';
  const row = await queue(deleted);
  await navigate('library');
  await page.locator(`.lz-card ${action('delete-project')}[data-id="${row.id}"]`).click();
  await page.getByRole('button', { name: 'Delete song', exact: true }).click();
  await page.getByText('Song removed. Time Machine saved a checkpoint.').waitFor();
  await navigate('tasks');
  await release();
  await task(deleted, 'failed').getByText('The destination song changed or was deleted.', { exact: false }).waitFor();
  assert.equal(await projectState(page, owner, deleted), null);

  const switched = 'Owner isolation destination';
  await queue(switched);
  await navigate('profile');
  await switchTo(otherOwner);
  await navigate('tasks');
  await release();
  await expectProjectCharts(page, owner, switched, 4);
  assert.equal(await projectState(page, otherOwner, switched), null);
  assert.equal(await page.locator('.generation-task').getByText(switched, { exact: true }).count(), 0);
  await navigate('profile');
  await switchTo(owner);
  await navigate('tasks');
  await task(switched, 'completed').waitFor();
  console.log('PASS late generation cancellation, changed and deleted destinations, and owner switch during composition');
}

async function expectProjectCharts(page, owner, title, charts) {
  // Wait for the actual transaction result. Playwright considers an async
  // waitForFunction predicate a truthy Promise even when it resolves to false.
  const deadline = performance.now() + 15000;
  while (performance.now() < deadline) {
    const project = await projectState(page, owner, title);
    if (project?.charts === charts) return;
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  assert.fail(`The ${title} project did not persist ${charts} charts.`);
}

async function verifyRankedPlay(page, title, chart) {
  await page.locator('.lz-modes ' + screen('library')).click();
  await page.locator('.lz-card').getByText(title, { exact: true }).click();
  const play = page.locator('.lz-foot-bar ' + action('play-project'));
  const selected = page.locator('.lz-card.active');
  assert.equal(await selected.getByText(title, { exact: true }).count(), 1);
  await play.click();
  const loader = page.locator(action('loader-start'));
  const canvas = page.locator('#game-canvas');
  await loader.or(canvas).waitFor({ timeout: 12000 }).catch(async error => {
    const visible = await page.locator('.toast, .page-heading h1, .lz-detail h2').allTextContents();
    throw Error('The generated song did not open the playfield: ' + visible.join(' / '), { cause: error });
  });
  if (await loader.isVisible()) await loader.click();
  await page.waitForFunction(() => !document.querySelector('#global-audio').paused, null, { timeout: 14000 });
  const pacing = await page.evaluate(notes => new Promise((resolve, reject) => {
    const audio = document.querySelector('#global-audio');
    const keys = ['d', 'f', 'j', 'k'];
    const events = notes.flatMap(note => [
      { time: note.timeMs, type: 'keydown', lane: note.lane },
      { time: note.type === 'hold' ? note.endTimeMs : note.timeMs + 40, type: 'keyup', lane: note.lane },
    ]).sort((a,b) => a.time-b.time || (a.type === 'keyup' ? -1 : 1));
    const frames = [];
    let cursor = 0, previous = performance.now();
    const deadline = setTimeout(() => reject(Error('The ranked fixture did not reach results. Media time: ' + audio.currentTime)), 35000);
    const step = now => {
      frames.push(now - previous);
      previous = now;
      const timestamp = audio.currentTime * 1000 - 12;
      while (events[cursor]?.time <= timestamp) {
        const event = events[cursor++];
        const key = keys[event.lane];
        document.dispatchEvent(new KeyboardEvent(event.type, { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
      }
      if (document.querySelector('.osu-results')) {
        clearTimeout(deadline);
        const sorted = frames.slice(1).sort((a,b)=>a-b);
        resolve({ frames: sorted.length, p95: sorted[Math.floor(sorted.length * .95)], max: sorted.at(-1) });
      } else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), chart.notes);
  const results = page.locator('.osu-results');
  const rpGain = results.locator('.osu-res-row > div').filter({ hasText: 'TOTAL RP GAIN' });
  const xpGain = results.locator('.osu-res-row > div').filter({ hasText: 'FORGE XP' });
  await page.waitForFunction(() => [...document.querySelectorAll('.osu-res-row > div')].some(
    element => element.textContent.includes('TOTAL RP GAIN') && Number(element.querySelector('b')?.textContent) > 0));
  assert.ok(Number((await rpGain.locator('b').textContent()).replace('+','')) > 0);
  assert.ok(Number((await xpGain.locator('b').textContent()).replace('+','')) > 0);
  assert.equal(await results.getByText('PROVISIONAL RP',{exact:true}).count(),0);
  await results.getByRole('heading',{name:'Post-play insights'}).waitFor();
  const expectedCard = await results.evaluate(node => [
    node.querySelector('.osu-res-title h2').textContent,
    node.querySelector('.osu-res-score strong').textContent,
    ...Array.from(node.querySelectorAll('.osu-res-row b')).slice(0, 4).map(item => item.textContent),
  ]);
  await page.evaluate(() => {
    const fill = CanvasRenderingContext2D.prototype.fillText;
    window.performanceCardText = [];
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (!this.canvas.isConnected && this.canvas.width === 1200 && this.canvas.height === 630) window.performanceCardText.push(text);
      return fill.call(this, text, ...args);
    };
  });
  const download=page.waitForEvent('download');
  await results.getByRole('button',{name:'Share performance'}).click();
  const png=await download;
  assert.equal(png.suggestedFilename(),'rhythm-forge-performance.png');
  const bytes=await readFile(await png.path());
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),630);
  const drawn = await page.evaluate(() => window.performanceCardText);
  assert.ok(drawn.includes('RHYTHM FORGE  /  PERFORMANCE'));
  assert.ok(expectedCard.every(value => drawn.includes(value)), JSON.stringify({ expectedCard, drawn }));
  const scored = expectedCard[1];
  const grade = expectedCard[4];
  const expectedName = title === 'New player source' ? 'New Forge player' : 'Local player';
  await results.getByRole('button', { name: 'Song select' }).click();
  await page.locator('.lz-card').getByText(title, { exact: true }).click();
  await page.locator('[data-action="lz-tab"]').filter({ hasText: /local rank/i }).click();
  const rank = page.getByRole('button', { name: new RegExp('View result, rank \\d+, score ' + scored + '$') });
  await rank.waitFor();
  assert.equal(await rank.locator('.lz-rank-who b').textContent(), expectedName);
  assert.equal(await rank.locator('.g-' + grade.toLowerCase()).textContent(), grade);
  await rank.click();
  assert.equal(await page.locator('.osu-res-score strong').textContent(), scored);
  assert.equal(await results.locator('.osu-res-row > div').filter({ hasText: 'PLAY RP' }).locator('b').textContent(), expectedCard[5]);
  console.log('PASS real audio with automated manual-key input awarded ranked RP and Forge XP', JSON.stringify(pacing));
}

async function seedLegacy(page, host) {
  await page.goto(host + '/fixture');
  const { createDemoCharts } = await import('../src/core.js');
  const charts = createDemoCharts().map(item => item.chart);
  await page.evaluate(charts => new Promise((resolve, reject) => {
    const open = indexedDB.open('rhythm-forge-db', 2);
    open.onupgradeneeded = () => {
      const db = open.result;
      db.createObjectStore('projects', { keyPath: 'id' });
      db.createObjectStore('results', { keyPath: 'key' });
      db.createObjectStore('plays', { keyPath: 'id' });
      db.createObjectStore('playerProfiles', { keyPath: 'id' });
      db.createObjectStore('bgmTracks', { keyPath: 'id' });
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction(['projects', 'results'], 'readwrite');
      tx.objectStore('projects').put({
        id: 'fixture-song-b', title: 'Original library song', charts, audioName: 'forge-demo.wav',
        audioDurationMs: 24000, createdAt: 1, updatedAt: 1,
      });
      tx.objectStore('results').put({
        key: `${charts[1].chartId}:normal`, result: {
          chartId: charts[1].chartId, difficulty: 'normal', score: 620000, accuracy: 84, maxCombo: 45, grade: 'B',
        },
      });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), charts);
}

async function verifyInterruptedWrites(page) {
  const evidence = await page.evaluate(async () => {
    const { openRfAccountDb, migrateLegacyRfAccount, readLegacyRfRecords, readRfStore,
      readRfAccountSnapshot, scopedRfRequest, commitRfAccountSnapshot, updateRfAccount } = await import('/src/rf-accounts.js');
    const db = await openRfAccountDb();
    const failAfterProjectWrite = async action => {
      const original = IDBObjectStore.prototype.add;
      let interrupted = false;
      IDBObjectStore.prototype.add = function (...args) {
        const request = original.apply(this, args);
        if (this.name === 'projects') {
          request.addEventListener('success', () => {
            if (!interrupted) { interrupted = true; this.transaction.abort(); }
          }, { once: true });
        }
        return request;
      };
      let rejected = false;
      try {
        await action();
      } catch (error) {
        if (!interrupted) throw error;
        rejected = true;
      } finally {
        IDBObjectStore.prototype.add = original;
      }
      if (!interrupted || !rejected) throw Error('The injected storage interruption failed to abort the transaction.');
    };
    try {
      await failAfterProjectWrite(() => migrateLegacyRfAccount(db, readLegacyRfRecords));
      const retainedLegacy = await readLegacyRfRecords();
      const migrationRolledBack = !(await readRfStore(db, 'meta', 'get', 'legacyMigration')) &&
        (await readRfStore(db, 'accounts', 'getAll')).length === 0 && retainedLegacy.projects.length === 1 && retainedLegacy.results.length === 1;
      const owner = await migrateLegacyRfAccount(db, readLegacyRfRecords);
      const stale = await readRfAccountSnapshot(db, owner);
      const concurrent = await openRfAccountDb();
      try { await updateRfAccount(concurrent, owner, { displayName: 'Updated in another connection' }); }
      finally { concurrent.close(); }
      let staleRejected = false;
      try { await commitRfAccountSnapshot(db, stale, stale, 'pre-import'); }
      catch (error) { staleRejected = /changed after preview/.test(error.message); }
      const before = await readRfAccountSnapshot(db, owner);
      const checkpoints = () => scopedRfRequest(db, owner, 'backups', 'readonly', 'getAll');
      const checkpointCount = (await checkpoints()).length;
      const incoming = { account: { ...before.account, displayName: 'Imported after rollback' }, records: {
        ...before.records, projects: before.records.projects.map(row => ({ ...row, title: 'Imported library song' })),
      } };
      await failAfterProjectWrite(() => commitRfAccountSnapshot(db, incoming, before, 'pre-import'));
      const after = await readRfAccountSnapshot(db, owner);
      const importRolledBack = after.account.dataRevision === before.account.dataRevision &&
        after.account.displayName === before.account.displayName && after.records.projects[0].title === before.records.projects[0].title &&
        after.records.results.length === before.records.results.length && (await checkpoints()).length === checkpointCount;
      await commitRfAccountSnapshot(db, incoming, after, 'pre-import');
      const retried = await readRfAccountSnapshot(db, owner);
      const retrySucceeded = retried.account.displayName === 'Imported after rollback' &&
        retried.records.projects[0].title === 'Imported library song' && (await checkpoints()).length === checkpointCount + 1;
      return { migrationRolledBack, staleRejected, importRolledBack, retrySucceeded };
    } finally { db.close(); }
  });
  assert.deepEqual(evidence, { migrationRolledBack: true, staleRejected: true, importRolledBack: true, retrySucceeded: true });
  console.log('PASS interrupted migration and import rolled back, stale preview rejected after another connection, and import retry preserved a checkpoint');
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const host = 'http://127.0.0.1:' + server.address().port;
  const backend = process.argv[2] || 'chromium';
  const browser = await ({chromium, firefox, webkit})[backend].launch(
    backend === 'chromium' && process.env.RF_CHROME_PATH ? { executablePath: process.env.RF_CHROME_PATH } : {},
  );
  try {
    const page = await browser.newPage({ locale:'en-US', viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await seedLegacy(page, host);
    if (process.env.RF_VERIFY_IDB_FAILURES === '1') {
      await verifyInterruptedWrites(page);
      assert.deepEqual(errors, []);
      return;
    }
    await page.addInitScript(() => {
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
        const hp = /^HP (\d+)%$/.exec(String(value));
        if (hp && this.canvas.id === 'game-canvas') this.canvas.drawnPlayerHp = Number(hp[1]) / 100;
        return fillText.call(this, value, ...args);
      };
      const NativeWorker = Worker;
      window.pendingCompositionReplies = [];
      window.releaseCompositionReplies = () => {
        window.holdComposition = false;
        for (const reply of window.pendingCompositionReplies.splice(0)) reply();
      };
      window.Worker = class ControlledWorker extends NativeWorker {
        constructor(url, options) {
          super(url, options);
          if (!String(url).endsWith('/src/gen-worker.js')) return;
          Object.defineProperty(this, 'onmessage', { set(callback) {
            this.addEventListener('message', event => {
              const reply = () => callback(event);
              if (window.holdComposition) window.pendingCompositionReplies.push(reply);
              else reply();
            });
          } });
        }
      };
    });
    await page.goto(host, { waitUntil: 'domcontentloaded' });
    await page.getByText('Click the logo to start').waitFor();
    await page.locator('#rf-splash-logo').click();
    if (await page.locator('.winter-spotlight').count()) {
      await page.locator('[data-action="dismiss-winter"]').click();
    }
    await page.locator('.lz-top ' + screen('profile')).click();
    await page.getByText('Guest profile', { exact: false }).waitFor();
    const activeId = () => page.locator('.profile-overview').getAttribute('data-account-id');
    const originalAccount = await activeId();
    assert.match(originalAccount, /^[0-9a-f-]{36}$/);
    await page.getByText('620,000 · 84.00%', { exact: true }).waitFor();
    await page.locator(form('convert') + ' input').fill('Local player');
    await page.locator(form('convert') + ' button').click();
    await page.locator(form('pin')).waitFor();
    assert.equal(await activeId(), originalAccount);
    await page.locator(form('create') + ' input').fill('Local player');
    await page.locator(form('create') + ' button').click();
    await page.waitForFunction(id => document.querySelector('.profile-overview')?.dataset.accountId !== id, originalAccount);
    const otherAccount = await activeId();
    assert.equal(await page.getByText('620,000 · 84.00%', { exact: true }).count(), 0);
    if (process.env.RF_VERIFY_NEW_PLAYER === '1') {
      const update = page.locator(form('update'));
      await update.locator('input[name="displayName"]').fill('New Forge player');
      await update.getByRole('button', { name: 'Save profile' }).click();
      await page.locator('.profile-overview h2').getByText('New Forge player').waitFor();
      await page.locator('.lz-modes ' + screen('generator')).click();
      const title = 'New player source';
      await page.locator('.audio-source-card input').setInputFiles({ name: title + '.wav', mimeType: 'audio/wav',
        buffer: await readFile(path.join(dist, 'public/audio/forge-demo.wav')) });
      await page.locator('.audio-source-card').getByText(title, { exact: true }).waitFor();
      await page.locator(action('analyze')).click();
      await expectProjectCharts(page, otherAccount, title, 4);
      const project = await projectState(page, otherAccount, title, null, true);
      assert.deepEqual(project.charts.map(chart => chart.metadata.difficulty).sort(), ['easy', 'expert', 'hard', 'normal']);
      const normal = project.charts.find(chart => chart.metadata.difficulty === 'normal');
      await verifyRankedPlay(page, title, normal);
      await page.locator('.lz-top ' + screen('profile')).click();
      await page.locator(screen('saves')).click();
      const exportForm = page.locator('[data-save-form="export"]');
      await exportForm.locator('select[name="saveType"]').selectOption('full');
      const [download] = await Promise.all([page.waitForEvent('download'), exportForm.getByRole('button', { name: 'Export save' }).click()]);
      const { decodeRfSave } = await import('../src/rf-save.js');
      const { validateRfAccountSave } = await import('../src/rf-save-data.js');
      const snapshot = await validateRfAccountSave(await decodeRfSave(await readFile(await download.path())));
      assert.equal(snapshot.account.displayName, 'New Forge player');
      assert.equal(snapshot.account.id, otherAccount);
      assert.ok(snapshot.account.ledger.some(row => row.rewardId === 'first-clear'));
      assert.ok(snapshot.statistics.totalRp > 0 && snapshot.statistics.forgeXp > 0);
      assert.equal(snapshot.records.plays.length, 1);
      await page.locator('main ' + screen('profile')).click();
      console.log('PASS new account, profile customization, imported audio, generated chart, achievement and valid full backup');
    }
    await page.locator(form('switch') + ' select').selectOption(originalAccount);
    await page.locator(form('switch') + ' button').click();
    await page.getByText('620,000 · 84.00%', { exact: true }).waitFor();

    await page.locator('.lz-modes ' + screen('generator')).click();
    await page.locator('.audio-source-card input').setInputFiles({
      name: 'Background task source.wav', mimeType: 'audio/wav', buffer: await readFile(path.join(dist, 'public/audio/forge-demo.wav')),
    });
    await page.locator('.audio-source-card').getByText('Background task source', { exact: true }).waitFor();
    await page.evaluate(() => { window.holdComposition = true; });
    await page.locator(action('analyze')).click();
    await page.waitForFunction(() => window.pendingCompositionReplies.length === 1, null, { timeout: 30000 });
    await page.locator('.lz-modes ' + screen('library')).click();
    await page.locator('.lz-card').getByText('Original library song', { exact: true }).click();
    await page.locator('.lz-corner' + action('play-project')).press('Enter');
    await page.locator(action('loader-start')).click();
    const canvas = await page.locator('#game-canvas').elementHandle();
    await page.locator(action('pause-game')).click();
    await page.locator('.pause-overlay').waitFor();
    const before = await page.locator('#global-audio').evaluate(audio => [audio.src, audio.currentTime, audio.paused]);
    await page.evaluate(() => window.releaseCompositionReplies());
    await expectProjectCharts(page, originalAccount, 'Background task source', 4);
    assert.equal(await canvas.evaluate(element => element.isConnected), true);
    assert.deepEqual(await page.locator('#global-audio').evaluate(audio => [audio.src, audio.currentTime, audio.paused]), before);
    await page.locator('.pause-overlay ' + action('exit-game')).click();
    await page.locator('.lz-modes ' + screen('tasks')).click();
    await page.locator('.generation-task[data-stage="completed"]').getByText('Background task source').waitFor();
    if (process.env.RF_VERIFY_RACES === '1' || process.env.RF_VERIFY_BOSS === '1') await verifyGenerationRaces(page, originalAccount, otherAccount);
    if (process.env.RF_VERIFY_PLAY === '1') {
      const { createDemoCharts } = await import('../src/core.js');
      const normal = createDemoCharts().find(result => result.chart.metadata.difficulty === 'normal').chart;
      await verifyRankedPlay(page, 'Original library song', normal);
    }

    await page.locator('.lz-top ' + screen('profile')).click();
    await page.locator(screen('saves')).click();
    const saveForm = command => page.locator(`[data-save-form="${command}"]`);
    const exportForm = saveForm('export');
    await exportForm.locator('select[name="saveType"]').selectOption('full');
    await exportForm.locator('input[name="password"]').fill('Offline browser fixture');
    await exportForm.locator('input[name="confirmation"]').fill('Offline browser fixture');
    const exportSave = async () => {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        exportForm.getByRole('button', { name: 'Export save' }).click(),
      ]).catch(async error => {
        throw Error('RF-USP export did not download: ' + await page.locator('#save-operation-status').textContent(), { cause: error });
      });
      assert.match(download.suggestedFilename(), /\.rfsave$/);
      return readFile(await download.path());
    };
    const save = await exportSave();
    await page.locator('input[data-save-file]').setInputFiles({ name: 'renamed.txt', mimeType: 'text/plain', buffer: save });
    const inspect = saveForm('inspect');
    await inspect.locator('input[name="password"]').fill('wrong browser fixture');
    await inspect.getByRole('button', { name: 'Validate and preview' }).click();
    await page.getByText('The password or encrypted file authentication does not match.').waitFor();
    await inspect.locator('input[name="password"]').fill('Offline browser fixture');
    await inspect.getByRole('button', { name: 'Validate and preview' }).click();
    await page.getByRole('heading', { name: 'Import preview and integrity report' }).waitFor({ timeout: 10000 }).catch(async error => {
      throw Error('RF-USP import preview failed: ' + await page.locator('#save-operation-status').textContent(), { cause: error });
    });
    await saveForm('commit').getByRole('button', { name: 'Merge into local account' }).click();
    await page.getByText('Merge saved to the local account.', { exact: true }).waitFor();
    await page.locator('.save-checkpoints').getByText('pre-merge', { exact: true }).waitFor();
    if (process.env.RF_VERIFY_RECOVERY === '1') {
      await page.locator('input[data-save-file]').setInputFiles({ name: 'same-backup.rfsave', mimeType: 'application/octet-stream', buffer: save });
      await inspect.locator('input[name="password"]').fill('Offline browser fixture');
      await inspect.getByRole('button', { name: 'Validate and preview' }).click();
      await saveForm('commit').getByRole('button', { name: 'Merge into local account' }).click();
      await page.getByText('Merge saved to the local account.', { exact: true }).waitFor();

      const checkpoint = saveForm('checkpoint');
      await checkpoint.locator('input[name="label"]').fill('Before recovery fixture');
      await checkpoint.getByRole('button', { name: 'Create checkpoint' }).click();
      const backup = page.locator('.save-checkpoints li').filter({ hasText: 'Before recovery fixture' });
      await backup.waitFor();
      const damaged = await exportSave();
      damaged[damaged.length - 1] ^= 1;
      await page.locator('[data-save-file]').setInputFiles({ name: 'damaged.rfsave', mimeType: 'application/octet-stream', buffer: damaged });
      await inspect.getByRole('button', { name: 'Validate and preview' }).click();
      await page.getByText('The stored payload failed integrity checks.', { exact: true }).waitFor();
      assert.equal(await saveForm('commit').count(), 0);
      assert.equal((await projectState(page, originalAccount, 'Background task source'))?.charts, 4);
      await page.locator('main ' + screen('profile')).click();
      const beforeRecovery=await page.locator('.rf-player-profile .account-panel').filter({has:page.getByRole('heading',{name:'Best scores'})}).locator('li').allTextContents();
      assert.ok(beforeRecovery.length);
      const update = page.locator(form('update'));
      await update.locator('input[name="displayName"]').fill('Recovery fixture changed');
      await update.getByRole('button', { name: 'Save profile' }).click();
      await page.locator('.profile-overview').getByRole('heading', { name: 'Recovery fixture changed' }).waitFor();
      await page.locator(screen('saves')).click();
      await backup.getByRole('button', { name: 'Restore' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Restore checkpoint' }).click();
      await page.getByText('Checkpoint restored.', { exact: true }).waitFor();
      await page.locator('.save-checkpoints').getByText('pre-recovery', { exact: true }).waitFor();
      await page.locator('main ' + screen('profile')).click();
      await page.locator('.profile-overview').getByRole('heading', { name: 'Local player' }).waitFor();
      assert.deepEqual(await page.locator('.rf-player-profile .account-panel').filter({has:page.getByRole('heading',{name:'Best scores'})}).locator('li').allTextContents(),beforeRecovery);
      assert.equal(await activeId(), originalAccount);
      console.log('PASS repeated encrypted import, corrupted payload rejection without mutation, and Time Machine restore');
    }
    await page.locator('.lz-modes ' + screen('winter')).click();
    await page.getByRole('heading', { name: 'The Lost Aurora' }).waitFor();
    await page.locator('[data-action="winter-panel"][data-id="journey"]').click();
    assert.equal(await page.locator('.winter-reward').count(), 30);
    await page.locator('[data-action="winter-panel"][data-id="expedition"]').click();
    const screenshotDir = process.env.RF_SCREENSHOT_DIR;
    await page.locator('.winter-map').evaluate(async map => {
      const background = getComputedStyle(map).backgroundImage;
      const url = background.match(/url\(["']?([^"')]+)/)?.[1];
      if (!url) throw Error('The expedition map image was not applied.');
      const image = new Image();
      image.src = url;
      await image.decode();
    });
    if (screenshotDir) {
      await mkdir(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, backend + '-expedition-desktop.png') });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: path.join(screenshotDir, backend + '-expedition-portrait.png') });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    if (backend === 'chromium') {
      await page.locator('.lz-top ' + screen('profile')).click();
      await page.locator(screen('versions')).click();
      await page.locator(action('prepare-offline-web')).click();
      await page.getByText('This Web build is available offline in this browser.').waitFor({ timeout: 50000 });
      await page.context().setOffline(true);
      await page.reload();
      await page.getByText('Click the logo to start').waitFor();
      await page.locator('#rf-splash-logo').click();
      await page.locator('.lz-modes ' + screen('winter')).click();
      await page.getByRole('heading', { name: 'The Lost Aurora' }).waitFor();
    }

    assert.deepEqual(errors, []);
    console.log('PASS ' + backend + ' production Web, v0.3.0 migration, guest conversion, equal usernames stay independent, account switching, V2 completion during another song\'s pause, encrypted backup import and merge, Winter Forge hub');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
