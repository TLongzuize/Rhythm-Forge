import test from 'node:test';
import { WINTER_CHARTS } from '../src/winter-charts.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { distributionEdition } from '../src/rf-edition.js';

test('edition capabilities keep the campaign enabled only in Web and Full', () => {
  assert.equal(distributionEdition().id, 'web');
  assert.equal(distributionEdition('toString').id, 'web');
  assert.equal(distributionEdition('web').winterCampaign, true);
  assert.equal(distributionEdition('full').winterCampaign, true);
  assert.equal(distributionEdition('lite').winterCampaign, false);
});

test('standalone bundle binds every core dependency and can build a tempo map', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rhythm-forge-bundle-'));
  try {
    const htmlPath = join(dir, 'standalone.html');
    execFileSync('python3', ['scripts/build-artifact.py', htmlPath], { stdio: 'pipe', timeout: 30000 });
    const html = readFileSync(htmlPath, 'utf8');
    const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
    assert.ok(html.includes(`<meta name="application-version" content="${version}" />`));
    assert.ok(html.includes('<meta name="rhythm-forge-edition" content="full" />'));
    assert.doesNotMatch(html, /rf-generator-v[23]\.mp4|rf-intro-dialog|data:video\/mp4;base64/);
    const orbitron = html.match(/@font-face\s*\{[^}]*font-family: 'Orbitron'[^}]*data:font\/woff2;base64,([A-Za-z0-9+/=]+)/);
    assert.ok(orbitron, 'standalone gameplay must load Orbitron offline');
    assert.deepEqual(Buffer.from(orbitron[1], 'base64'), readFileSync('public/fonts/orbitron-latin.woff2'));
    const nunito = html.match(/@font-face\s*\{[^}]*font-family: 'Nunito'[^}]*data:font\/woff2;base64,([A-Za-z0-9+/=]+)/);
    assert.ok(nunito, 'standalone menus must load Nunito offline');
    assert.deepEqual(Buffer.from(nunito[1], 'base64'), readFileSync('public/fonts/nunito.woff2'));
    assert.ok(html.includes(readFileSync('public/fonts/nunito-OFL.txt', 'utf8').trim()));
    assert.ok(html.includes('SIL OPEN FONT LICENSE'), 'the embedded font must include its license');
    const match = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/);
    assert.ok(match, 'classic inline script must exist so standalone works from file://');
    const script = match[1].replace(/<\\\/script/g, '</script');
    assert.match(script, /const \{[^}]*\binferTempo\s*\}=RF;/, 'inferTempo must be injected into flattened modules');
    assert.doesNotMatch(script, /^\s*import\s+.*from\s+/m, 'standalone script must not depend on external module imports');
    assert.doesNotMatch(script, /^\s*export\s+/m, 'standalone script must not contain module exports');
    assert.match(html, /rf-boot-fallback/, 'a visible fallback must be present before application startup');
    assert.match(script, /Paint the application shell immediately/, 'the app must render before waiting for IndexedDB');
    assert.match(script, /file:\/\/ and privacy-restricted contexts may disable localStorage/, 'settings persistence must tolerate blocked localStorage');
    assert.match(script, /data-action="set-gen-mode"/, 'mode cards must use the live selection action');
    assert.match(html, /\.gen-mode-grid\s*\{/, 'mode card styling must be embedded in the standalone HTML');
    assert.match(script, /osu-menu lz-menu open/, 'the home action strip must be visible on first launch');

    const soundtrack = html.match(/<div hidden id="rf-asset-jingle-bells\.mp3" data-mime="audio\/mpeg" data-bytes="([A-Za-z0-9+/=]+)"><\/div>/);
    assert.ok(soundtrack, 'standalone audio must be stored outside executable JavaScript');
    assert.deepEqual(Buffer.from(soundtrack[1], 'base64'), readFileSync('public/winter/jingle-bells.mp3'));
    assert.ok(!script.includes(soundtrack[1]), 'encoded audio must stay outside executable JavaScript');

    const appStart = script.indexOf("const root = document.querySelector('#root');");
    assert.ok(appStart > 0, 'app entrypoint marker must exist');
    const modulePreamble = script.slice(0, appStart);
    const smoke = `
      const features = Array.from({length: 1400}, (_, i) => ({
        timeMs: i * 10,
        onset: i % 50 === 0 ? 1 : (i % 50 === 1 ? .12 : 0),
        rms: i % 50 === 0 ? .3 : .01,
        low: i % 50 === 0 ? .2 : 0,
        mid: .01, high: .01, centroid: .1
      }));
      const map = buildTempoMap({ durationMs: 14000, bpm: 120, bpmConfidence: .8, beatOffsetMs: 0, features });
      if (!map?.segments?.length) throw new Error('Tempo map did not contain any segments');
      globalThis.__rfStandaloneSmoke = map.segments[0].bpm;
    `;
    // Like the standalone browser, use the realm's own Math and typed arrays.
    // Proxying every global lookup through the host is costly in tempo search.
    // Only inject browser APIs that the isolated realm does not provide.
    const context = vm.createContext(vm.constants?.DONT_CONTEXTIFY ?? {});
    Object.assign(context, { console, performance, setTimeout, clearTimeout, Blob, URL, TextEncoder, TextDecoder });
    const data = [...html.matchAll(/<script type="application\/json" class="rf-chart-data">([^<]+)<\/script>/g)];
    context.document = { querySelectorAll(selector) {
      assert.equal(selector, 'script.rf-chart-data');
      return data.map(([, textContent]) => ({ textContent, remove() {} }));
    }};
    vm.runInContext(`${modulePreamble}
globalThis.chartData = JSON.stringify(WINTER_CHARTS);\n${smoke}`, context, { timeout: 20000 });
    assert.deepEqual(JSON.parse(context.chartData), WINTER_CHARTS);
    assert.ok(Math.abs(context.__rfStandaloneSmoke - 120) < 3, `expected 120 BPM, received ${context.__rfStandaloneSmoke}`);

    const worker = script.match(/new Blob\(\[("(?:\\.|[^"\\])*")\],\{type:'text\/javascript'\}\)/);
    assert.ok(worker, 'standalone must embed a classic V3 worker');
    const messages = [];
    const self = { postMessage: message => messages.push(message) };
    const pcm = new Float32Array(22050);
    for (let i = 1000; i < 1500; i++) pcm[i] = Math.sin(i / 7) * 0.5;
    vm.runInNewContext(JSON.parse(worker[1]), { self, performance }, { timeout: 20000 });
    self.onmessage({ data: { samples:pcm.buffer, sampleRate:22050, title:'Embedded worker', opts:{} } });
    const finished = messages.at(-1);
    assert.equal(finished?.error, undefined);
    assert.equal(finished?.results?.length, 4);
    assert.ok(finished.results[0].chart.notes.length);

    const litePath = join(dir, 'lite.html');
    execFileSync('python3', ['scripts/build-artifact.py', litePath, '--edition', 'lite'], { stdio: 'pipe', timeout: 30000 });
    const lite = readFileSync(litePath, 'utf8');
    assert.ok(lite.includes(`<meta name="application-version" content="${version}" />`));
    assert.ok(lite.includes('<meta name="rhythm-forge-edition" content="lite" />'));
    assert.doesNotMatch(lite, /id="rf-asset-|const loadWinterAsset=/);
    assert.match(lite, /const WINTER_CHARTS = Object.freeze\(\{\}\)/);
    assert.doesNotMatch(lite, /"chartId":"winter-2026-/);
    assert.ok(statSync(litePath).size < 20_000_000);
    const liteScript = lite.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];
    assert.equal(liteScript.match(/new Blob\(\[("(?:\\.|[^"\\])*")\],\{type:'text\/javascript'\}\)/)[1], worker[1]);
    const demo = readFileSync('public/audio/forge-demo.wav');
    for (const [page, app] of [[html, script], [lite, liteScript]]) {
      const encoded = page.match(/<div hidden id="rf-demo-audio" data-bytes="([A-Za-z0-9+/=]+)"><\/div>/)[1];
      assert.equal(encoded, demo.toString('base64'));
      assert.ok(!app.includes(encoded), 'the demo WAV must stay outside executable JavaScript');
      // Execute both readers. Removing the node should not invalidate the playable Blob.
      const loader = app.slice(app.indexOf('const DEMO_BLOB='), app.indexOf('const AUDIO_DEMO='));
      for (const native of [true, false]) {
        let removed = 0;
        const document = { getElementById(id) {
          assert.equal(id, 'rf-demo-audio');
          return { dataset: { bytes: encoded }, remove() { removed++; } };
        } };
        class Bytes extends Uint8Array {}
        Bytes.fromBase64 = native ? s => Buffer.from(s, 'base64') : undefined;
        const blob = vm.runInNewContext(loader + '\nDEMO_BLOB', { document, Blob, atob, Uint8Array: Bytes });
        assert.equal(removed, 1);
        assert.equal(blob.type, 'audio/wav');
        assert.deepEqual(Buffer.from(await blob.arrayBuffer()), demo);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
