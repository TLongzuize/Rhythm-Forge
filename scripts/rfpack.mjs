#!/usr/bin/env node
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { Blob } from 'node:buffer';
import { inspectPack, packDigest, PACK_LIMITS, readPackChart, writePackArchive } from '../src/packs/format.js';

const { version: gameVersion } = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));

async function boundedBlob(path, limit) {
  const info = await lstat(path);
  if (!info.isFile() || info.size < 1 || info.size > limit) throw Error(`Unsupported file size or type: ${path}`);
  return new Blob([await readFile(path)]);
}

export async function buildRfPack(root) {
  const folder = await realpath(root);
  const metadata = await boundedBlob(join(folder, 'manifest.json'), PACK_LIMITS.manifest);
  const manifest = JSON.parse(await metadata.text());
  if (!Array.isArray(manifest.assets) || manifest.assets.length > PACK_LIMITS.entries) throw Error('Invalid asset index.');
  const files = [];
  let size = 12 + metadata.size;
  for (const path of manifest.assets) {
    if (typeof path !== 'string' || !/^(audio|charts|artwork)\/[a-z0-9][a-z0-9-]{0,63}\.(wav|mp3|png|jpg|json)$/.test(path)) {
      throw Error('Use an asset path under audio/, charts/ or artwork/.');
    }
    const asset = join(folder, path);
    if (!(await realpath(asset)).startsWith(folder + sep)) throw Error(`Asset must be within the pack source: ${path}`);
    const limit = { audio: PACK_LIMITS.audio, charts: PACK_LIMITS.chart, artwork: PACK_LIMITS.image }[path.split('/')[0]];
    const blob = await boundedBlob(asset, limit);
    size += blob.size;
    if (size > PACK_LIMITS.archive) throw Error('Archive exceeds 128 MiB.');
    files.push({ index: { path, size: blob.size, sha256: await packDigest(blob) }, blob });
  }
  const archive = writePackArchive({ ...manifest, assets: files.map(file => file.index) }, files.map(file => file.blob));
  return { archive, result: await inspectPack(archive, { gameVersion }) };
}

async function main() {
  const [command, input, output] = process.argv.slice(2);
  if (command === 'build' && input && output) {
    const { archive, result } = await buildRfPack(input);
    await mkdir(dirname(resolve(output)), { recursive: true });
    await writeFile(output, new Uint8Array(await archive.arrayBuffer()));
    console.log(`${result.manifest.id} v${result.manifest.version} · ${archive.size} bytes · ${output}`);
    return;
  }
  if (['validate', 'inspect'].includes(command) && input) {
    const archive = await boundedBlob(input, PACK_LIMITS.archive);
    const result = await inspectPack(archive, { gameVersion });
    if (command === 'inspect') console.log(JSON.stringify({
      ...result.manifest, compatible: result.compatible, archiveSize: result.size,
      chartRevisions: result.songs.flatMap(song => song.charts.map(chart => ({ id: chart.id, revision: chart.revision }))),
    }, null, 2));
    else console.log(`Valid RF Content Pack · ${result.manifest.id} v${result.manifest.version} · ${result.compatible ? 'compatible' : 'incompatible with this game version'}`);
    if (!result.compatible) process.exitCode = 2;
    return;
  }
  if (command === 'migrate-chart' && input && output) {
    const imported = JSON.parse(await (await boundedBlob(input, PACK_LIMITS.chart)).text());
    const meta = imported.metadata ?? {};
    if (imported.schemaVersion !== 1 || !Array.isArray(imported.notes)) throw Error('Choose a Rhythm Forge schemaVersion 1 chart.');
    const chart = { schemaVersion: 1, metadata: {
      audioDurationMs: meta.audioDurationMs, bpm: meta.bpm, offsetMs: meta.offsetMs, difficultyRating: meta.difficultyRating ?? 0,
    }, notes: imported.notes.map(({id,timeMs,lane,type,endTimeMs})=>({id,timeMs,lane,type,endTimeMs}))
      .sort((a,b)=>a.timeMs-b.timeMs||a.lane-b.lane) };
    const json = JSON.stringify(chart, null, 2) + '\n';
    await readPackChart(new Blob([json]), {
      chartId: 'sdk-migration-check', title: meta.title || 'Migrated chart', artist: meta.artist || '',
      difficulty: meta.difficulty,
    });
    await mkdir(dirname(resolve(output)), { recursive: true });
    await writeFile(output, json);
    console.log(`Created pack chart source · ${output}`);
    return;
  }
  console.log('Usage: node scripts/rfpack.mjs build <folder> <output.rfpack> | validate <file.rfpack> | inspect <file.rfpack> | migrate-chart <chart.json> <output.json>');
  process.exitCode = 1;
}

if (process.argv[1] && await realpath(process.argv[1]).catch(() => '') === await realpath(new URL(import.meta.url))) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
