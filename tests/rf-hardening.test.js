import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { inspectPack, packDigest, writePackArchive } from '../src/packs/format.js';
import { assertPackCatalogMatches } from '../src/packs/registry.js';
import { resolveSavedPackContent, savedPackContentMessage } from '../src/packs/save-content.js';
import { practicePageMarkup, setlistChart, setlistDifficulties } from '../src/rf-practice.js';

const id = 'qa.hardening-pack';
const originalChart = 'rfpack:' + id + ':normal@' + 'a'.repeat(64);
const newChart = 'rfpack:' + id + ':normal@' + 'b'.repeat(64);

async function packWithRecording(audio, duration = 44_017) {
  const chart = new Blob([JSON.stringify({
    schemaVersion: 1,
    metadata: { audioDurationMs: duration, bpm: 120, offsetMs: 0, difficultyRating: 2 },
    notes: [{ id: 'note-1', lane: 0, timeMs: 500, type: 'tap' }],
  })]);
  const audioPath = 'audio/fixture.mp3', chartPath = 'charts/normal.json';
  return writePackArchive({
    format: '1.0', id, version: '1.0.0', name: 'Hardening fixture',
    description: 'Existing local audio for a parser regression test.', author: 'Fixture',
    type: 'music', capabilities: ['music'], dependencies: [], game: { min: '0.5.0' },
    license: { name: 'QA', notice: 'Local test file', redistribute: false },
    assets: [
      { path: audioPath, size: audio.size, sha256: await packDigest(audio) },
      { path: chartPath, size: chart.size, sha256: await packDigest(chart) },
    ],
    songs: [{ id: 'song', title: 'Fixture', artist: 'Fixture', audio: audioPath,
      charts: [{ id: 'normal', difficulty: 'normal', path: chartPath }] }],
  }, [audio, chart]);
}

test('setlist lists only chart difficulties and exact lookup declines nonexistent entries', () => {
  const normal = { chartId: originalChart, metadata: { difficulty: 'normal' } };
  const project = { id, title: 'First Signal', charts: [normal] };
  assert.deepEqual(setlistDifficulties(project), ['normal']);
  assert.equal(setlistChart(project, 'normal'), normal);
  assert.equal(setlistChart(project, 'expert'), undefined);
  assert.equal(setlistChart(undefined, 'normal'), undefined);
  const fragment = practicePageMarkup({ projects: [project], setlist: [{ id, title: project.title, difficulty: 'expert' }] }, String)
    .split('data-practice-form="setlist"')[1];
  assert.match(fragment, /<select name="difficulty"><option>normal<\/option><\/select>/);
  assert.match(fragment, /expert · Difficulty unavailable/);
});

test('catalog comparison binds the archive to identity, version, asset ranges, hashes and chart inventory', async () => {
  const audio = new Blob([await readFile(new URL('../public/winter/the-ice-giants.mp3', import.meta.url))]);
  const inspected = await inspectPack(await packWithRecording(audio));
  const valid = { id, ...structuredClone(inspected), key: 'storage-key' };
  valid.entries['audio/fixture.mp3'].media = undefined; // Catalog written before MP3 duration validation.
  assert.doesNotThrow(() => assertPackCatalogMatches(valid, inspected));
  for (const mutate of [
    pack => { pack.id = 'qa.other'; },
    pack => { pack.manifest.id = 'qa.other'; },
    pack => { pack.manifest.version = '8.2.0'; },
    pack => { pack.manifest.license.redistribute = true; },
    pack => { pack.entries['audio/fixture.mp3'].offset++; },
    pack => { pack.entries['audio/fixture.mp3'].sha256 = '0'.repeat(64); },
    pack => { delete pack.entries['charts/normal.json']; },
    pack => { pack.songs[0].charts[0].chartId = newChart; },
  ]) {
    const corrupted = structuredClone(valid);
    mutate(corrupted);
    assert.throws(() => assertPackCatalogMatches(corrupted, inspected), { code: 'CATALOG' });
  }
});

test('saved content resolves missing, disabled, matching revisions across versions and archived charts', () => {
  const refs = [{ id, version: '1.0.0' }];
  const play = { contentPackId: id, contentPackVersion: '1.0.0', chartId: originalChart, difficulty: 'normal' };
  const pack = { enabled: true, active: true, readiness: 'ready', manifest: { version: '1.1.0' },
    songs: [{ charts: [{ chartId: originalChart, difficulty: 'normal' }] }] };
  const resolve = (installed, records = [play], results) =>
    resolveSavedPackContent(refs, records, results, new Map(installed ? [[id, installed]] : []));
  assert.equal(resolve(null)[0].status, 'missing');
  assert.equal(resolve({ ...pack, enabled: false, active: false })[0].status, 'disabled');
  assert.equal(resolve({ ...pack, readiness: 'damaged' })[0].status, 'damaged');
  assert.equal(resolve(pack)[0].status, 'compatible-version');
  assert.equal(resolve({ ...pack,songs:[{charts:[{chartId:originalChart,difficulty:'expert'}]}] })[0].status,'changed-revision');
  const partial = resolve(pack, [play, { ...play, chartId: newChart }])[0];
  assert.equal(partial.status, 'changed-revision');
  assert.equal(partial.missingRevisions, 1);
  assert.match(savedPackContentMessage(partial), /1 of 2/);
  assert.equal(resolve(pack, [])[0].status, 'unverified-version');
  assert.equal(resolve(pack, [], [{ result: { chartId: newChart } }])[1].status, 'changed-revision');
});

test('MP3 validation reads to the final frame and checks recording duration', async () => {
  const bytes = await readFile(new URL('../public/winter/the-ice-giants.mp3', import.meta.url));
  const valid = await inspectPack(await packWithRecording(new Blob([bytes])));
  const duration = valid.entries['audio/fixture.mp3'].media.durationMs;
  assert.ok(duration > 43_900 && duration < 44_100);
  const truncated = new Blob([bytes.subarray(0, -20)]);
  await assert.rejects(inspectPack(await packWithRecording(truncated)), { code: 'MEDIA' });
  const corrupt = Buffer.from(bytes);
  const offset = 10 + corrupt.subarray(6, 10).reduce((size, byte) => size * 128 + byte, 0);
  const header = corrupt.subarray(offset, offset + 4);
  assert.equal(header[0], 255);
  // Break a later frame while retaining a valid first header and correct asset SHA-256.
  const rates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  assert.equal((header[1] >> 3) & 3, 3);
  const secondSync = offset + Math.floor(144000 * rates[header[2] >> 4] / 44100) + ((header[2] >> 1) & 1);
  assert.equal(corrupt[secondSync], 255);
  corrupt[secondSync] = 0;
  await assert.rejects(inspectPack(await packWithRecording(new Blob([corrupt]))), { code: 'MEDIA' });
  await assert.rejects(inspectPack(await packWithRecording(new Blob([bytes]), 38_000)), { code: 'MEDIA' });
});

test('release verifier binds external HTML, Web tree, sample and approved ZIP checksum', () => {
  const command = [
    'from pathlib import Path',
    'from tempfile import TemporaryDirectory',
    'from zipfile import ZipFile',
    'import runpy',
    'verify = runpy.run_path("scripts/verify-release-artifact.py")["verify_release"]',
    'with TemporaryDirectory() as work:',
    '    root = Path(work)',
    '    files = ("RF-Full.html", "RF-Lite.html", "First-Signal.rfpack", "Web/index.html", "Web/src/app.js", "Web/rf-offline.js", "Web/offline-manifest.js", "RELEASE-NOTES.md", "SDK/scripts/rfpack.mjs")',
    '    bundle = root / "RF.zip"',
    '    with ZipFile(bundle, "w") as package:',
    '        for name in files:',
    '            package.writestr(name, name.encode())',
    '            entry = root / name',
    '            entry.parent.mkdir(parents=True, exist_ok=True)',
    '            entry.write_bytes(name.encode())',
    '    summary = verify(bundle, web=root / "Web")',
    '    verify(bundle, summary["sha256"])',
    '    for approved, changed in [("0" * 64, None), (None, "RF-Lite.html"), (None, "Web/src/app.js"), (None, "First-Signal.rfpack")]:',
    '        if changed is not None: (root / changed).write_bytes(b"modified")',
    '        try: verify(bundle, approved, root / "Web")',
    '        except ValueError: pass',
    '        else: raise AssertionError((approved, changed))',
    '        if changed is not None: (root / changed).write_bytes(changed.encode())',
  ].join('\n');
  const result = spawnSync('python3', ['-c', command], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});

test('WAV and artwork checks accept bundled media and reject damage beyond the signature', async () => {
  async function inspectMedia(path, bytes, target) {
    const asset = new Blob([bytes]);
    const archive = writePackArchive({
      format: '1.0', id, name: 'Media fixture', version: '1.0.0', description: 'Runtime fixture',
      author: 'Fixture', type: 'theme', capabilities: ['theme'], dependencies: [], game: { min: '0.5.0' },
      license: { name: 'Fixture', notice: 'Local test', redistribute: false },
      assets: [{ path, size: asset.size, sha256: await packDigest(asset) }], songs: [],
      theme: { id: 'accent', name: 'Accent', accent: '#a9e1ad' },
      [target]: path,
    }, [asset]);
    return inspectPack(archive);
  }
  const png = await readFile(new URL('../public/icon-512.png', import.meta.url));
  await inspectMedia('artwork/fixture.png', png, 'artwork');
  const badPng = Buffer.from(png);
  badPng[20] ^= 1;
  await assert.rejects(inspectMedia('artwork/fixture.png', badPng, 'artwork'), { code: 'MEDIA' });
  const jpeg = await readFile(new URL('../public/winter/expedition.jpg', import.meta.url));
  await inspectMedia('artwork/fixture.jpg', jpeg, 'artwork');
  await assert.rejects(inspectMedia('artwork/fixture.jpg', jpeg.subarray(0,-3), 'artwork'), { code: 'MEDIA' });
  const wav = await readFile(new URL('../public/audio/forge-demo.wav', import.meta.url));
  await inspectMedia('audio/fixture.wav', wav, 'preview');
  const badWav = Buffer.concat([wav, Buffer.from('data')]);
  badWav.writeUInt32LE(badWav.length - 8, 4);
  await assert.rejects(inspectMedia('audio/fixture.wav', badWav, 'preview'), { code: 'MEDIA' });
});
