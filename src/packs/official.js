import { createDemoCharts } from '../core.js';
import { WINTER_TRACKS, WINTER_EVENT, winterAsset } from '../rf-winter.js';
import { WINTER_CHARTS } from '../winter-charts.js';

export const WINTER_PACK_ID = 'rhythm-forge.winter-2026';
export const DEMO_PACK_ID = 'rhythm-forge.neon-circuit';
const demoProjectId = 'project-rhythm-forge-demo';

function bundledManifest(id, name, description, type, capabilities, license) {
  return { id, name, description, author: 'Rhythm Forge', version: '1.0.0', type, capabilities, license, dependencies: [] };
}

const winterSongs = WINTER_TRACKS.filter(track => !track.archived);
const winterChartCount = winterSongs.reduce((count, track) => count + Object.keys(WINTER_CHARTS[track.id] ?? {}).length, 0);

export function officialPackProviders(edition, demoAudio) {
  return [
    {
      manifest: bundledManifest(WINTER_PACK_ID, WINTER_EVENT.name, 'Restore the Aurora Core, face the Frost Warden and unlock the Aurora Symphony.',
        'expansion', ['music', 'campaign', 'theme'], {
          name: 'Multiple licenses', notice: 'See the Winter Forge recording credits. Redistribution as a pack is unavailable.', redistribute: false,
        }),
      available: edition.winterCampaign, delivery: edition.id === 'full' ? 'Bundled offline' : edition.id === 'web' ? 'Web assets' : 'Web and Full editions',
      artworkUrl: () => winterAsset('expedition.jpg'), previewUrl: () => winterAsset(winterSongs[0].file),
      inventory: { songs: winterSongs.length, charts: edition.winterCampaign ? winterChartCount : null, chapters: WINTER_EVENT.chapters.length },
    },
    {
      manifest: bundledManifest(DEMO_PACK_ID, 'NEON CIRCUIT', 'The original Rhythm Forge demo. Play the same circuit on four difficulties.',
        'music', ['music'], {
          name: 'Rhythm Forge source distribution', notice: 'The demo is available in every edition.', redistribute: false,
        }),
      available: true, delivery: 'Bundled offline', core: true, previewUrl: () => demoAudio,
      inventory: { songs: 1, charts: 4 },
    },
  ];
}

let demoProject;
export function officialDemoProject() {
  demoProject ??= {
    id: demoProjectId, packId: DEMO_PACK_ID, packOrigin: 'official',
    title: 'NEON CIRCUIT', artist: 'Rhythm Forge Original Demo', audioName: 'forge-demo.wav',
    audioDurationMs: 24_000, charts: createDemoCharts().map(item => item.chart),
  };
  return demoProject;
}

export function officialWinterProject(track) {
  const charts = Object.values(WINTER_CHARTS[track.id] ?? {});
  if (!charts.length) return null;
  return {
    id: 'rf-official-winter:' + track.id, packId: WINTER_PACK_ID, packOrigin: 'official',
    title: track.title, artist: track.artist ?? '', audioName: track.file, sourceUrl: winterAsset,
    artworkUrl: winterAsset('stage-' + track.id + '.jpg'),
    audioDurationMs: charts[0].metadata.audioDurationMs, charts,
  };
}
