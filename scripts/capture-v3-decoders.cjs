// Local-only QA. The destination receives decoded private audio. Use a
// disposable directory OUTSIDE the checkout. No data leaves loopback.
const assert = require('node:assert/strict');
const http = require('node:http');
const { readFileSync, writeFileSync, mkdirSync, realpathSync } = require('node:fs');
const { resolve, sep, join } = require('node:path');
const { execFileSync } = require('node:child_process');
const pw = require('playwright-core');
const [folder, directory, ...requested] = process.argv.slice(2);
const blocks = requested.includes('--blocks');
const titles = requested.filter((t) => t !== '--blocks');
assert(
  folder && directory,
  'Usage: node scripts/capture-v3-decoders.cjs owner-or-dash scratch-folder [titles...] [--blocks]',
);
const root = resolve(directory);
mkdirSync(root, { recursive: true, mode: 0o700 });
assert(
  !(realpathSync(root) + sep).startsWith(realpathSync('.') + sep),
  'Keep all recordings outside the repository',
);
const cap = 128 * 1024 * 1024;
let origin, pending;
const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, {
      'Content-Type': 'text/html',
      'Content-Security-Policy': "default-src 'none'; connect-src 'self'; script-src blob:",
    });
    return res.end('<!doctype html><title>Local PCM probe</title><input type=file>');
  }
  if (
    req.url !== '/mono' ||
    req.method !== 'POST' ||
    req.headers.origin !== origin ||
    !pending ||
    !Number.isFinite(+req.headers['content-length']) ||
    +req.headers['content-length'] > cap
  )
    return res.writeHead(404).end();
  const receive = pending;
  pending = undefined;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > cap) return res.writeHead(413).end();
      chunks.push(chunk);
    }
    receive(Buffer.concat(chunks));
    res.writeHead(200).end();
  } catch {
    res.writeHead(500).end();
  }
});

async function capture(browser, path, rate, sliced) {
  const page = await browser.newPage();
  let pcm;
  try {
    await page.goto(origin);
    await page.locator('input').setInputFiles(path);
    pending = (data) => {
      pcm = data;
    };
    const info = await page.evaluate(
      async ({ rate, source }) => {
        const bytes = await document.querySelector('input').files[0].arrayBuffer();
        const ctx = new OfflineAudioContext(1, 1, rate);
        const t = performance.now();
        let mono, channels;
        if (source) {
          const { inspectV3Mp3, decodeMp3Blocks } = await import(
            URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
          );
          const info = inspectV3Mp3(bytes, true);
          channels = info.channels;
          mono = await decodeMp3Blocks(bytes, info, ctx, new AbortController().signal, () => {});
          if (!mono) throw Error('No verified block decode');
        } else {
          const a = await ctx.decodeAudioData(bytes);
          if (a.sampleRate !== rate) throw Error('Unsupported control rate');
          channels = a.numberOfChannels;
          const m = new OfflineAudioContext(1, a.length, rate);
          const node = m.createBufferSource();
          node.buffer = a;
          node.connect(m.destination);
          node.start();
          mono = (await m.startRendering()).getChannelData(0);
          if (channels === 2) {
            // This experiment uses stereo speaker mixing. Do not silently
            // substitute that for the application's phase-cancellation path.
            const left = a.getChannelData(0),
              right = a.getChannelData(1);
            let p = 0,
              l = 0,
              r = 0;
            for (let i = 0; i < mono.length; i += Math.max(1, Math.floor(mono.length / 8192))) {
              p += mono[i] ** 2;
              l += left[i] ** 2;
              r += right[i] ** 2;
            }
            if (p < 0.015 * Math.max(l, r)) throw Error('Needs single-channel control');
          }
        }
        const ms = Math.round(performance.now() - t);
        const response = await fetch('/mono', { method: 'POST', body: mono });
        if (!response.ok) throw Error('Local transfer failed');
        return { channels, length: mono.length, ms };
      },
      { rate, source: sliced ? readFileSync('src/v3/mp3.js', 'utf8') : null },
    );
    assert.equal(pcm?.length, info.length * 4);
    return { pcm, info };
  } finally {
    pending = undefined;
    await page.close();
  }
}

async function run() {
  const { engines, study, transfer, recordings, references, hash } = await import('./v3-audio-set.mjs');
  const getPath = recordings(folder === '-' ? undefined : folder);
  const targets = titles.length ? titles : [...study, ...transfer];
  assert(targets.every((s) => [...study, ...transfer].includes(s)));
  await new Promise((yes, no) => {
    server.once('error', no);
    server.listen(0, '127.0.0.1', yes);
  });
  origin = 'http://127.0.0.1:' + server.address().port;
  for (const engine of blocks ? engines : ['ff', ...engines]) {
    const browser = engine === 'ff' ? null : await pw[engine].launch();
    try {
      for (const song of targets) {
        const path = getPath(song),
          ref = references(song);
        const rate = Number(
          execFileSync('ffprobe', [
            '-v',
            'error',
            '-show_entries',
            'stream=sample_rate',
            '-of',
            'csv=p=0',
            '-select_streams',
            'a:0',
            path,
          ]),
        );
        assert([44100, 48000].includes(rate), song);
        for (const sr of blocks ? [rate] : [22050, rate]) {
          let pcm, info;
          if (!browser) {
            pcm = execFileSync(
              'ffmpeg',
              ['-v', 'error', '-i', path, '-ar', String(sr), '-ac', '1', '-f', 'f32le', '-'],
              { maxBuffer: cap },
            );
            if (sr === 22050) assert.equal(hash(pcm), ref.pcm, song);
            info = { length: pcm.length / 4 };
          } else ({ pcm, info } = await capture(browser, path, sr, blocks));
          const id = [song, engine, sr].join('-') + (blocks ? '-blocks' : '');
          writeFileSync(join(root, id + '.f32'), pcm, { mode: 0o600, flag: 'wx' });
          const row = { song, engine, sr, source: ref.source, blocks, ...info, digest: hash(pcm) };
          writeFileSync(join(root, id + '.json'), JSON.stringify(row), { flag: 'wx' });
          console.log(JSON.stringify(row));
        }
      }
    } finally {
      await browser?.close();
    }
  }
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
