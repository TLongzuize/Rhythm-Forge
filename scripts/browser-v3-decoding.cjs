// Use the real Web import and persistence path. Measure the decoder's
// alignment separately, without changing the samples supplied to the game.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, basename } = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const playwright = require('playwright-core');
const [engine, url, root, mode] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f));
const sha = (x) => createHash('sha256').update(x).digest('hex');
const { filename } = read('benchmarks/v3-player-acceptance/exports/results.json').rows.find(
  (r) => r.track === 'galaxy'
);
const ref = read('benchmarks/v3-event-validation/networks.json').rows.find(
  (r) => r.start === 200 && r.agreement.length === 149
);
const first = mode === 'volatile';
const startMs = first ? 20000 : 200000;
const endMs = first ? 44000 : 220000;
const labels = read('benchmarks/v3-pulse/targets.json');
const flux = (first ? labels.volatile : labels.galaxy).map((t) => t + startMs);
const file = first ? 'public/winter/volatile-reaction.mp3' : join(root, filename);
assert.equal(
  sha(readFileSync(file)),
  first ? '8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50' : ref.sourceSha256
);
const pcm = execFileSync(
  'ffmpeg',
  ['-v', 'error', '-i', file, '-ar', '22050', '-ac', '1', '-f', 'f32le', '-'],
  { maxBuffer: 128e6 }
);
const mix = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);

async function run() {
  const { inspectV3Mp3, mp3Window, V3_MP3_CLOCK } = await import('../src/v3/mp3.js');
  const { compareAttacks, matchAttacks } = await import('./onset-matching.mjs');
  const browser = await playwright[engine].launchPersistentContext('', {
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce'
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (x) => errors.push(x.message));
    if (mode === 'throttled') {
      assert.equal(engine, 'chromium');
      const cdp = await browser.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 });
    }
    if (mode === 'throttled' || mode === 'compact') {
      await page.addInitScript(() =>
        Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 })
      );
    }
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await page.locator('#rf-splash').waitFor({ state: 'detached' });
    const action = (name) => page.locator('[data-action="' + name + '"]:visible').first();
    if (await action('dismiss-winter').isVisible()) await action('dismiss-winter').click();
    await page.locator('.lz-top [data-screen="generator"]:visible').first().click();
    assert.equal(await page.locator('[data-engine="v2"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-engine="v3"]').click();
    const input = page.locator('[data-action="choose-audio"] input').first();
    await page.evaluate(() =>
      document.addEventListener(
        'change',
        (e) => {
          if (e.target.files?.length) window.testInput = e.target.files[0];
        },
        true
      )
    );
    await input.setInputFiles(file);
    await page
      .locator('.source-details')
      .filter({ hasText: basename(file) })
      .waitFor();
    await page.evaluate(() => {
      window.progressLog = [];
      new MutationObserver(() => {
        const label = document.querySelector('.progress-label strong');
        const n = parseInt(label?.textContent);
        if (Number.isFinite(n) && n !== window.progressLog.at(-1)) window.progressLog.push(n);
      }).observe(document.body, { subtree: true, childList: true });
    });
    const start = performance.now();
    await action('analyze').click();
    // Complete 400+ second input, including IndexedDB storage, on the shared host.
    await page.locator('.gen-row, .inline-error').first().waitFor({ timeout: 90000 });
    const elapsedMs = Math.round(performance.now() - start);
    assert.equal(
      await page.locator('.gen-row').count(),
      4,
      JSON.stringify(await page.locator('.inline-error').allTextContents())
    );
    const { charts, progress } = await page.evaluate(async (name) => {
      const load = (req) =>
        new Promise((resolve, reject) => {
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      const db = await load(indexedDB.open('rhythm-forge-usp1'));
      try {
        const projects = await load(db.transaction('projects').objectStore('projects').getAll());
        return { charts: projects.find((p) => p.audioName === name)?.charts, progress: window.progressLog };
      } finally {
        db.close();
      }
    }, basename(file));
    assert.equal(charts.length, 4);
    assert(progress.some((n) => n > 0 && n < 100));
    const compact = charts[0].generator.resourceClass === 'compact';
    if (mode === 'throttled' || mode === 'compact') assert(compact);
    assert(progress.includes(12), 'Native analysis never started');
    if (!first && compact) assert(progress.some(p => p > 0 && p < 12), 'Expected bounded decode');

    const saved = charts.map(({ generator, metadata, notes }) => {
      assert.equal(generator.audioClock, V3_MP3_CLOCK);
      assert(Math.abs(metadata.audioDurationMs - mix.length / 22.05) <= 1);
      return {
        difficulty: metadata.difficulty,
        durationMs: metadata.audioDurationMs,
        clock: generator.audioClock || 'decoder',
        seed: generator.seed,
        notesHash: sha(JSON.stringify(notes))
      };
    });
    const results = [];
    for (const chart of charts.slice(2)) {
      assert.equal(chart.generator.compositionRevision, 'clarity-3');
      const heads = [...new Set(chart.notes.map((n) => n.timeMs).filter((t) => t >= startMs && t < endMs))];
      for (const [source, targets] of [...(first ? [] : [['network', ref.agreement]]), ['flux', flux]]) {
        results.push({
          difficulty: chart.metadata.difficulty,
          resourceClass: chart.generator.resourceClass,
          source,
          ...compareAttacks(heads, targets, 25),
          strict: matchAttacks(heads, targets, 10).length,
          heads
        });
      }
    }
    // Compare two channels downmixed by the same Web Audio graph as the client.
    const reference = (first ? [20, 32, 44, 80] : [40, 200, 216, 300]).map((t) => ({
      t,
      ref: Array.from(mix.subarray(t * 22050, t * 22050 + 4096))
    }));
    const alignment = await page.evaluate(async (reference) => {
      const file = window.testInput;
      const decoder = new OfflineAudioContext(1, 1, 22050);
      const audio = await decoder.decodeAudioData(await file.arrayBuffer());
      const mixer = new OfflineAudioContext(1, audio.length, 22050);
      const source = mixer.createBufferSource();
      source.buffer = audio;
      source.connect(mixer.destination);
      source.start(0);
      const rendered = await mixer.startRendering();
      const mono = rendered.getChannelData(0);
      return {
        duration: audio.duration,
        length: audio.length,
        numberOfChannels: audio.numberOfChannels,
        sampleRate: audio.sampleRate,
        points: reference.map(({ t, ref }) => {
          let best = -1,
            lag;
          for (let offset = -2205; offset <= 2205; offset++) {
            let aa = 0,
              bb = 0,
              ab = 0;
            for (let i = 0; i < ref.length; i += 4) {
              const a = ref[i],
                b = mono[t * 22050 + i + offset];
              aa += a * a;
              bb += b * b;
              ab += a * b;
            }
            const c = ab / Math.sqrt(aa * bb);
            if (c > best) {
              best = c;
              lag = offset;
            }
          }
          return { t, lagSamples: lag, correlation: best };
        })
      };
    }, reference);
    const delays = alignment.points.map((p) => p.lagSamples);
    assert(alignment.points.every((p) => p.correlation > 0.8));
    assert(Math.max(...delays) - Math.min(...delays) <= 2);
    // Diagnostic only. No fitted offset, no change to the raw scores.
    alignment.rawLagMs = (delays[0] * 1000) / 22050;
    const region = mp3Window(inspectV3Mp3(readFileSync(file)), alignment);
    assert(region, 'Unrecognized control decode length');
    // Raw Web Audio can include priming samples. Check the measured lag
    // against the file header before computing the residual diagnostic.
    assert(delays.every(n => Math.abs(n - region.start) <= 2));
    alignment.trimmedSamples = region.start;
    const lagMs = (delays[0] - region.start) / 22.05;
    for (const row of results) {
      const chart = charts.find((c) => c.metadata.difficulty === row.difficulty);
      const heads = [
        ...new Set(chart.notes.map((n) => n.timeMs - lagMs).filter((t) => t >= startMs && t < endMs))
      ];
      const targets = row.source === 'flux' ? flux : ref.agreement;
      row.inDecodedClock = {
        ...compareAttacks(heads, targets, 25),
        strict: matchAttacks(heads, targets, 10).length
      };
    }
    await page.locator('.lz-top [data-screen="library"]:visible').first().click();
    await page.evaluate(() => {
      window.mediaTrace = [];
      const a = document.querySelector('#global-audio');
      for (const event of [
        'loadstart',
        'error',
        'canplay',
        'loadedmetadata',
        'durationchange',
        'pause',
        'playing',
        'waiting',
        'ended',
        'seeked'
      ]) {
        a.addEventListener(event, () =>
          window.mediaTrace.push([event, Date.now(), a.duration, a.currentTime, a.error?.code])
        );
      }
    });
    const track = page
      .locator('.lz-card')
      .filter({ hasText: first ? 'volatile-reaction' : 'Galaxy_Collapse' })
      .first();
    const select = async () => {
      await track.click();
      await page.getByRole('button', { name: 'Play', exact: true }).first().click();
    };
    await select();
    await action('loader-back').click();
    const startPlay = performance.now();
    await select();
    await action('loader-start').click();
    await page.locator('#game-canvas').waitFor();
    // Autoplay restrictions become visible after the countdown ends.
    let gesture = false;
    try {
      await page.waitForFunction(
        () =>
          document.querySelector('#global-audio').currentTime > 0.6 ||
          document.querySelector('#initial-audio-banner')?.hidden === false
      );
      if (await action('resume-audio').isVisible()) {
        gesture = true;
        await action('resume-audio').click();
      }
      await page.waitForFunction(() => document.querySelector('#global-audio').currentTime > 0.6);
    } catch (error) {
      console.error(
        await page.evaluate(() => {
          const a = document.querySelector('#global-audio');
          return {
            trace: window.mediaTrace,
            t: a.currentTime,
            ready: a.readyState,
            paused: a.paused,
            error: a.error?.message,
            screen: document.body.innerText.slice(-400)
          };
        })
      );
      throw error;
    }
    const playback = await page.evaluate(async () => {
      const a = document.querySelector('#global-audio');
      // Re-materializing this URL as another Blob can fail on Chromium
      // with large WAVs even when playback and raw reads succeed. Consume
      // every byte once and verify the PCM header without duplicating it.
      const response = await fetch(a.currentSrc);
      if (!response.ok) throw Error('Failed to read playback media ' + response.status);
      const reader = response.body.getReader();
      const header = new Uint8Array(44);
      let bytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (bytes < header.length) header.set(value.subarray(0, header.length - bytes), bytes);
        bytes += value.byteLength;
      }
      const mediaType = response.headers.get('content-type')?.split(';')[0];
      const length = response.headers.get('content-length');
      if (length !== null && bytes !== Number(length)) throw Error('Incomplete playback media');
      if (mediaType === 'audio/wav') {
        const h = new DataView(header.buffer);
        if (
          h.getUint32(0) !== 0x52494646 ||
          h.getUint32(8) !== 0x57415645 ||
          h.getUint32(36) !== 0x64617461 ||
          h.getUint32(4, true) + 8 !== bytes ||
          h.getUint32(40, true) + 44 !== bytes
        ) throw Error('Invalid playback WAV header or length');
      }
      return {
        duration: a.duration,
        mediaType,
        bytes,
        originalSize: window.testInput.size
      };
    });
    playback.gesture = gesture;
    playback.events = await page.evaluate(() =>
      window.mediaTrace.map(([event, , duration, , code]) => [event, duration, code])
    );
    playback.startMs = Math.round(performance.now() - startPlay);
    const expected = mix.length / 22050;
    assert(Math.abs(playback.duration - expected) < 0.003, JSON.stringify(playback));
    if (engine === 'webkit' && process.platform === 'linux')
      assert.equal(playback.mediaType, 'audio/wav', 'V3 MP3 seek-safe playback');
    if (playback.mediaType !== 'audio/wav') assert.equal(playback.bytes, playback.originalSize);
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify(
        { engine, mode: mode || 'standard', elapsedMs, progress, alignment, saved, playback, results },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
