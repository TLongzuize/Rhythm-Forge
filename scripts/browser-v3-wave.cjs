// Exercise repeated starts with identical, valid offline PCM. No proxy retries.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { webkit } = require('playwright-core');
const handoff = process.argv.includes('--handoff');

// page.evaluate has no default deadline. A native media stall can prevent
// all renderer timers from firing, including the polling loop below.
// Bound each take from Node and name the failing arm before closing it.
async function take(page, variant, index) {
  let timer;
  try {
    return await Promise.race([
      page.evaluate(([v,n]) => window.openTake(v,n), [variant, index]),
      new Promise((_, reject) => {
        // 4 metadata waits of 1.8 s, 6 s polling and time to open the source.
        timer = setTimeout(() => reject(new Error(
          'WebKit media evaluation stalled for 20 s at ' + variant + ' take ' + index
        )), 20000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function run() {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<input type="file">');
    await page.locator('input').setInputFiles('public/winter/volatile-reaction.mp3');
    await page.evaluate(async source => {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      const { playbackWave, installPlaybackWave } = await import(url);
      URL.revokeObjectURL(url);
      const mp3 = document.querySelector('input').files[0];
      const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await mp3.arrayBuffer());
      const wave = await playbackWave(audio, new AbortController().signal);
      window.openTake = async (variant, i) => {
        const a = document.body.appendChild(document.createElement('audio'));
        a.preload = 'auto';
        let attempts = 0;
        const replace = blob => {
          const old = a.src;
          a.src = URL.createObjectURL(blob);
          if (old) URL.revokeObjectURL(old);
          attempts++;
          return a.src;
        };
        try {
          if (variant !== 'waveOnly' && i % 3 !== 0) {
            a.src = URL.createObjectURL(mp3);
            await new Promise(r => setTimeout(r, 120));
          }
          if (variant === 'fixed' || variant === 'waveOnly') {
            await installPlaybackWave(a, wave, new AbortController().signal, replace);
          } else {
            replace(wave);
            if (i % 3 === 2) a.load();
          }
          for (let j = 0; j < 240; j++) {
            if (a.currentSrc === a.src && (a.error || (a.duration > 0 && a.readyState))) break;
            await new Promise(r => setTimeout(r, 25));
          }
          return { variant, i, attempts, error: a.error?.code,
            ready: a.currentSrc === a.src && a.readyState >= 1 && Math.abs(a.duration - audio.duration) < .05 };
        } catch (e) {
          return { variant, i, attempts, ready: false, reason: e.message };
        } finally {
          const last = a.src;
          a.pause();
          a.removeAttribute('src');
          a.load();
          a.remove();
          URL.revokeObjectURL(last);
        }
      };
    }, readFileSync('src/v3/playback.js', 'utf8').replace(
      /^import .* from '\.\/mp3\.js';/m, () => readFileSync('src/v3/mp3.js', 'utf8')
    ));
    const rows = [];
    // Isolate source handoff using exactly the same installer on both arms.
    // Every third control skips MP3 too, as in the original stress case.
    const other = handoff ? 'waveOnly' : 'direct';
    for (let i = 0; i < 24; i++) {
      for (const variant of i % 2 ? [other, 'fixed'] : ['fixed', other]) {
        const row = await take(page, variant, i);
        console.log(JSON.stringify(row));
        rows.push(row);
      }
    }
    if (handoff) {
      const waveOnly = rows.filter(r => r.variant === 'waveOnly');
      assert.equal(waveOnly.length, 24);
      assert(waveOnly.every(r => r.ready && r.attempts <= 4), 'WAV without MP3 preload');
    }
    const actual = rows.filter(r => r.variant === 'fixed');
    assert.equal(actual.length, 24);
    assert(actual.every(r => r.ready && r.attempts <= 4), 'Corrected WAV startup');
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
