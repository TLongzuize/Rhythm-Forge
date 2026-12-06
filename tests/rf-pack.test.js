import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectPack, packDigest, readPackChart, slicePackAsset, writePackArchive } from '../src/packs/format.js';
import { officialPackProviders, WINTER_PACK_ID } from '../src/packs/official.js';
import { distributionEdition } from '../src/rf-edition.js';
import { decodeRfSave, encodeRfSave } from '../src/rf-save.js';
import { buildRfAccountSave, validateRfAccountSave } from '../src/rf-save-data.js';
import { mergeRfAccountSnapshots } from '../src/rf-save-merge.js';
import { rankedPlayEligibility, unifiedDifficulty } from '../src/rf-points.js';
import { awardsForForgePlay } from '../src/rf-progression.js';
import { readFile } from 'node:fs/promises';

async function fixturePack({
  manifestPatch = {}, chartPatch = {}, media, assetPaths, changePayload, notes,
} = {}) {
  const wav = new Uint8Array(44 + 24000 * 2 * 24);
  const header = new DataView(wav.buffer);
  wav.set(new TextEncoder().encode('RIFF'));
  header.setUint32(4, wav.length - 8, true);
  wav.set(new TextEncoder().encode('WAVEfmt '), 8);
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, 24000, true);
  header.setUint32(28, 48000, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  wav.set(new TextEncoder().encode('data'), 36);
  header.setUint32(40, wav.length - 44, true);
  const payload = media ?? new Blob([wav]);
  const chart = new Blob([JSON.stringify({
    schemaVersion: 1,
    metadata: { audioDurationMs: 24000, bpm: 120, offsetMs: 0, difficultyRating: 2 },
    notes: notes ?? [{ id: 'one', lane: 0, timeMs: 100, type: 'tap' }],
    ...chartPatch,
  })]);
  const [audioPath, chartPath] = assetPaths ?? ['audio/track.wav', 'charts/normal.json'];
  const manifest = {
    format: '1.0', id: 'test.music', name: 'Local test music', version: '1.0.0',
    description: 'Generated fixture data.', author: 'Rhythm Forge tests', type: 'music',
    game: { min: '0.5.0' }, capabilities: ['music'], dependencies: [],
    license: { name: 'MIT', notice: 'Local fixture', redistribute: true },
    assets: [
      { path: audioPath, size: payload.size, sha256: await packDigest(payload) },
      { path: chartPath, size: chart.size, sha256: await packDigest(chart) },
    ],
    songs: [{ id: 'track', title: 'Track', artist: 'Test', audio: audioPath,
      charts: [{ id: 'normal', path: chartPath, difficulty: 'normal' }] }],
    ...manifestPatch,
  };
  return writePackArchive(manifest, [changePayload ?? payload, chart]);
}

test('validates the pack, lazily restores chart bytes, and fingerprints chart and recording together', async () => {
  const archive = await fixturePack(), pack = await inspectPack(archive, { gameVersion: '0.5.0' });
  const { songs: [{ charts: [source] }] } = pack;
  assert.equal(pack.compatible, true);
  assert.match(source.chartId, /^rfpack:test\.music:normal@[a-f0-9]{64}$/);
  const restored = await readPackChart(slicePackAsset(archive, pack.entries[source.path]), {
    ...source, title: 'Track', artist: 'Test',
  });
  assert.equal(restored.notes[0].timeMs, 100);
  assert.equal(source.rating, unifiedDifficulty(restored).rating);
  const metadataUpdate = await inspectPack(await fixturePack({ manifestPatch: { version: '1.1.0', name: 'New title' } }));
  assert.equal(metadataUpdate.songs[0].charts[0].chartId, source.chartId);
  const newChart = await inspectPack(await fixturePack({ notes: [{ id: 'one', lane: 1, timeMs: 100, type: 'tap' }] }));
  assert.notEqual(newChart.songs[0].charts[0].chartId, source.chartId);
});

test('rejects damaged, oversized, unsupported and malformed containers', async () => {
  const archive = await fixturePack();
  const good = await inspectPack(archive);
  const first = good.entries['audio/track.wav'];
  const damaged = new Blob([archive.slice(0, first.offset), new Uint8Array(first.size), archive.slice(first.offset + first.size)]);
  await assert.rejects(inspectPack(damaged), { code: 'INTEGRITY' });
  await assert.rejects(inspectPack(archive.slice(0, -1)), { code: 'INTEGRITY' });
  await assert.rejects(inspectPack(new Blob([archive, 'bytes'])), { code: 'INTEGRITY' });
  await assert.rejects(inspectPack(new Blob(['Unsupported archive header'])), { code: 'FORMAT' });
  await assert.rejects(inspectPack(await fixturePack({ manifestPatch: { format: '2.0' } })), { code: 'FORMAT' });
  assert.equal((await inspectPack(archive, { gameVersion: '0.4.0' })).compatible, false);
});

test('rejects reserved namespaces, unsafe paths, executable entries, duplicate IDs and false media types', async () => {
  for (const options of [
    { manifestPatch: { id: WINTER_PACK_ID } },
    { manifestPatch: { capabilities: ['music', 'campaign'] } },
    { manifestPatch: { theme: { id: 'accent', name: 'Accent', accent: 'red' } } },
    { manifestPatch: { extra: true } },
    { manifestPatch: JSON.parse('{"__proto__":{}}') },
    { manifestPatch: { dependencies: [{ id: 'test.music', range: { min: '1.0.0' } }] } },
    { assetPaths: ['audio/../track.wav', 'charts/normal.json'] },
    { assetPaths: ['/audio/track.wav', 'charts/normal.json'] },
    { assetPaths: ['artwork/cover.svg', 'charts/normal.json'] },
    { assetPaths: ['audio/track.wav', 'charts/normal.js'] },
    { assetPaths: ['audio/track.wav', 'audio/track.wav'] },
    { media: new Blob(['This is plain text with an audio extension.']) },
  ]) await assert.rejects(inspectPack(await fixturePack(options)));
  const installed = await inspectPack(await fixturePack());
  await assert.rejects(inspectPack(await fixturePack({ manifestPatch: { songs: [...installed.manifest.songs, ...installed.manifest.songs] } })), { code: 'SONG' });
});

test('rejects an absent asset, hold beyond duration, overlap and nonfinite chart metadata', async () => {
  const pack = await inspectPack(await fixturePack());
  pack.manifest.songs[0].audio = 'audio/missing.wav';
  await assert.rejects(inspectPack(await fixturePack({ manifestPatch: { songs: pack.manifest.songs } })), { code: 'MISSING_ASSET' });
  for (const notes of [
    [{ id: 'a', lane: 0, timeMs: -100, type: 'tap' }],
    [{ id: 'a', lane: 0, timeMs: 23900, type: 'hold', endTimeMs: 30000 }],
    [{ id: 'a', lane: 0, timeMs: 100, type: 'hold', endTimeMs: 400 }, { id: 'b', lane: 0, timeMs: 300, type: 'tap' }],
    [{ id: 'a', lane: 0, timeMs: 100, type: 'tap' }, { id: 'a', lane: 1, timeMs: 200, type: 'tap' }],
  ]) await assert.rejects(inspectPack(await fixturePack({ notes })), { code: 'CHART' });
  await assert.rejects(inspectPack(await fixturePack({
    chartPatch: { metadata: { audioDurationMs: 24000, bpm: Infinity, offsetMs: 0, difficultyRating: 2 } },
  })), { code: 'CHART' });
});

test('cancellation during validation leaves no validated output', async () => {
  const controller = new AbortController();
  const archive = await fixturePack();
  await assert.rejects(inspectPack(archive, { signal: controller.signal, progress: () => controller.abort() }), { name: 'AbortError' });
});

test('official providers preserve the measured Winter inventory and Lite keeps its core demo', () => {
  const full = officialPackProviders(distributionEdition('full'), 'demo');
  assert.deepEqual(full[0].inventory, { songs: 23, charts: 88, chapters: 4 });
  assert.equal(officialPackProviders(distributionEdition('lite'), 'demo')[0].available, false);
  assert.equal(officialPackProviders(distributionEdition('lite'), 'demo')[1].core, true);
});

test('community charts cannot receive RP or Forge awards even with ranked-looking play evidence', async () => {
  const pack = await inspectPack(await fixturePack());
  const chartId = pack.songs[0].charts[0].chartId;
  const difficulty = { durationMs: 60000, rating: 10, objects: 320 };
  const play = { chartId, ranked: true, completed: true, accuracy: 100, durationMs: 60000, songGroup: 'pack:one' };
  assert.equal(rankedPlayEligibility({ ...play, difficulty }).eligible, false);
  assert.deepEqual(awardsForForgePlay(play, [], [], 3), []);
  assert.equal(rankedPlayEligibility({ ...play, chartId: 'legacy-demo', difficulty }).eligible, true);
});

test('optional pack references survive encrypted v1 save round-trip and merging without changing legacy Winter data', async () => {
  const baseline = await readFile(new URL('./fixtures/v040-winter-completed.rfsave', import.meta.url));
  const original = await validateRfAccountSave(await decodeRfSave(baseline));
  const contentPacks = [{ id: 'test.music', version: '1.0.0' }];
  const options = { gameVersion: '0.5.0', deviceId: original.doc.manifest.deviceId, saveType: 'full', password: 'test fixture' };
  const bytes = await encodeRfSave(await buildRfAccountSave({ ...original, contentPacks }, options), options);
  const next = await validateRfAccountSave(await decodeRfSave(bytes, options));
  assert.deepEqual(next.account.contentPacks, contentPacks);
  assert.deepEqual(next.account.seasonal, original.account.seasonal);
  assert.deepEqual(next.account.winterEquipped, original.account.winterEquipped);
  assert.equal(next.records.plays.length, original.records.plays.length);
  const merged = mergeRfAccountSnapshots(next, next);
  assert.deepEqual(merged.snapshot.account.contentPacks, contentPacks);
  assert.equal(merged.snapshot.records.plays.length, next.records.plays.length);
});
