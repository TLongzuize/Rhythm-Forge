import { execFileSync } from 'node:child_process';
import { access, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeSamples, validateChart } from '../src/core.js';
import { generateAllRfV2 } from '../src/rfgen-v2.js';
import { WINTER_EVENT, WINTER_TRACKS, WINTER_MUSIC_GUIDE, winterEncoreStages } from '../src/rf-winter.js';

const base = fileURLToPath(new URL('../public/winter/', import.meta.url));
const used = new Set([...WINTER_EVENT.chapters.flatMap(chapter => chapter.stages), WINTER_EVENT.finale, ...winterEncoreStages].map(stage => stage.track));
const requested = new Set(process.argv.slice(2));
const tracks = WINTER_TRACKS.filter(track => !track.archived && (requested.size ? requested.has(track.id) : used.has(track.id)));
if (requested.size && requested.size !== tracks.length) throw Error('Unknown winter track ID.');
const chartbook = { ...(await import('../src/winter-charts.js')).WINTER_CHARTS };
const trackModes = {
  'jingle-bells': 'beat', 'deck-the-halls': 'beat', 'oh-holy-night': 'melodic',
  'sugar-plum': 'technical', 'tuba-plum': 'beat', 'we-wish-you': 'melodic',
  'carol-of-the-bells': 'melodic', 'silent-night-rock': 'technical',
  'silent-night-swing': 'beat', 'aurora-medley': 'balanced',
};
// The Whiteout backbeat accents every other detected 180 BPM pulse.
const trackTempo = { 'not-a-christmas-song': 90 };
for (const track of tracks) {
  const audio = resolve(base, track.file);
  await access(audio);
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', audio, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 40 * 1024 * 1024 });
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const analysis = analyzeSamples(pcm, 22050);
  const focus = WINTER_MUSIC_GUIDE[track.id];
  const mode = focus?.chartMode || trackModes[track.id] || 'melodic';
  const results = generateAllRfV2(analysis, track.title, 2026, {
    mode, densityScale: track.vocal ? .82 : .9, bpmOverride: trackTempo[track.id],
  });
  chartbook[track.id] = Object.fromEntries(results.map(item => {
    const chart = item.chart, { difficulty } = chart.metadata;
    if (!validateChart(chart).valid || chart.notes.length < 12) throw Error('Invalid winter chart: ' + track.id + '-' + difficulty);
    chart.chartId = 'winter-2026-' + track.id + '-' + difficulty;
    chart.metadata.artist = track.artist || 'Kevin MacLeod';
    if (focus?.motif) chart.metadata.winterMotif = focus.motif;
    chart.generator = { ...chart.generator, sourceFingerprint: track.isrc || 'winter-2026:' + track.id };
    return [difficulty, chart];
  }));
  console.log(track.id, analysis.durationMs.toFixed(0) + ' ms', Object.fromEntries(results.map(item => [item.chart.metadata.difficulty, item.chart.notes.length])));
}
const file = fileURLToPath(new URL('../src/winter-charts.js', import.meta.url));
await writeFile(file, '// Campaign charts compiled from the bundled recordings by scripts/prepare-winter-charts.mjs.\nexport const WINTER_CHARTS = ' + JSON.stringify(chartbook) + ';\n');
