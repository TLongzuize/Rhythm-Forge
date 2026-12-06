import { DIFFICULTIES, validateChart } from '../core.js';
import { unifiedDifficulty } from '../rf-points.js';

export const PACK_MIME = 'application/vnd.rhythm-forge.pack';
export const PACK_VERSION = '1.0';
export const PACK_LIMITS = Object.freeze({
  archive: 128 * 1024 * 1024,
  manifest: 512 * 1024,
  entries: 512,
  songs: 100,
  audio: 32 * 1024 * 1024,
  image: 8 * 1024 * 1024,
  chart: 2 * 1024 * 1024,
  notes: 24_000,
  totalNotes: 240_000,
  jsonNodes: 200_000,
});
const magic = new Uint8Array([82, 70, 67, 80, 13, 10, 26, 10]);
const utf8 = new TextDecoder('utf-8', { fatal: true });
const slug = /^[a-z0-9][a-z0-9-]{0,31}$/;
const packId = /^[a-z0-9][a-z0-9-]{0,23}\.[a-z0-9][a-z0-9-]{0,31}$/;
const pathPattern = /^(audio|charts|artwork)\/[a-z0-9][a-z0-9-]{0,63}\.(wav|mp3|png|jpg|json)$/;
const versionPattern = /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/;
const digest = /^[0-9a-f]{64}$/;
const mimeByExtension = {
  wav: 'audio/wav', mp3: 'audio/mpeg', png: 'image/png', jpg: 'image/jpeg', json: 'application/json',
};
const packTypes = ['music', 'campaign', 'theme', 'challenge', 'training', 'expansion'];

export class PackError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PackError';
    this.code = code;
  }
}

function requirePack(condition, code, message) {
  if (!condition) throw new PackError(code, message);
}

function keys(item, allowed, required = allowed) {
  return !!item && Object.getPrototypeOf(item) === Object.prototype &&
    Object.keys(item).every(key => allowed.includes(key)) &&
    required.every(key => Object.hasOwn(item, key));
}

function label(value, max) {
  return typeof value === 'string' && !!value.trim() && value.length <= max &&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);
}
const bounded = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const unique = list => list.length === new Set(list).size;

export function isPackId(value) { return typeof value === 'string' && packId.test(value); }
export function isPackVersion(value) { return typeof value === 'string' && versionPattern.test(value); }

export function comparePackVersions(a, b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

export function matchesPackRange(version, { min, max }) {
  return comparePackVersions(version, min) >= 0 && (!max || comparePackVersions(version, max) < 0);
}

function rangeValid(range) {
  return keys(range, ['min', 'max'], ['min']) && isPackVersion(range.min) &&
    (range.max === undefined || isPackVersion(range.max) && comparePackVersions(range.max, range.min) > 0);
}

function readPackJson(bytes, location) {
  let input;
  try { input = JSON.parse(utf8.decode(bytes)); }
  catch { throw new PackError('JSON', `Invalid JSON in ${location}.`); }
  let count = 0;
  function inspect(value, depth) {
    requirePack(depth <= 12 && ++count <= PACK_LIMITS.jsonNodes, 'LIMIT', `JSON is too complex in ${location}.`);
    if (typeof value === 'number') requirePack(Number.isFinite(value), 'JSON', 'JSON contains a non-finite number.');
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      requirePack(!['__proto__', 'constructor', 'prototype'].includes(key), 'JSON', 'JSON contains a reserved property.');
      inspect(child, depth + 1);
    }
  }
  inspect(input, 0);
  return input;
}

function validateManifest(manifest) {
  const base = ['format', 'id', 'name', 'version', 'description', 'author', 'type', 'capabilities', 'game',
    'dependencies', 'license', 'assets', 'songs'];
  requirePack(keys(manifest, [...base, 'artwork', 'preview', 'theme'], base), 'MANIFEST', 'The manifest has missing or unsupported fields.');
  requirePack(manifest.format === PACK_VERSION, 'FORMAT', 'Unsupported RF Content Pack format.');
  requirePack(isPackId(manifest.id) && !manifest.id.startsWith('rhythm-forge.') &&
    isPackVersion(manifest.version) && rangeValid(manifest.game) &&
    label(manifest.name, 96) && label(manifest.author, 96) && label(manifest.description, 600) &&
    packTypes.includes(manifest.type), 'MANIFEST', 'Pack identity, metadata or game compatibility is invalid.');
  requirePack(Array.isArray(manifest.capabilities) && manifest.capabilities.length > 0 &&
    unique(manifest.capabilities) && manifest.capabilities.every(item => ['music', 'theme'].includes(item)),
  'CAPABILITY', 'This build supports music and theme capabilities in importable packs.');
  const primary = { music: 'music', theme: 'theme', campaign: 'campaign', challenge: 'challenge', training: 'training' };
  requirePack(!primary[manifest.type] || manifest.capabilities.includes(primary[manifest.type]),
    'CAPABILITY', 'The pack type requires an unsupported or missing capability.');
  requirePack(keys(manifest.license, ['name', 'redistribute', 'notice']) &&
    label(manifest.license.name, 100) && typeof manifest.license.redistribute === 'boolean' &&
    label(manifest.license.notice, 1500), 'LICENSE', 'Add a license name, redistribution policy and attribution or rights notice.');
  requirePack(Array.isArray(manifest.dependencies) && manifest.dependencies.length <= 16, 'DEPENDENCY', 'Invalid dependency list.');
  for (const dep of manifest.dependencies) {
    requirePack(keys(dep, ['id', 'range']) && isPackId(dep.id) && rangeValid(dep.range), 'DEPENDENCY', 'Invalid dependency identity or version range.');
    requirePack(dep.id !== manifest.id, 'DEPENDENCY', 'A pack cannot depend on itself.');
  }
  requirePack(unique(manifest.dependencies.map(dep => dep.id)), 'DEPENDENCY', 'Duplicate dependency identity.');
  requirePack(Array.isArray(manifest.assets) && manifest.assets.length <= PACK_LIMITS.entries, 'LIMIT', 'Too many archive entries.');
  const entries = new Map();
  for (const asset of manifest.assets) {
    requirePack(keys(asset, ['path', 'size', 'sha256']) && typeof asset.path === 'string' &&
      pathPattern.test(asset.path) && typeof asset.sha256 === 'string' && digest.test(asset.sha256),
    'ASSET', 'Archive paths and checksums must match the format.');
    const [, folder, ext] = pathPattern.exec(asset.path);
    const limit = { audio: PACK_LIMITS.audio, artwork: PACK_LIMITS.image, charts: PACK_LIMITS.chart }[folder];
    const type = mimeByExtension[ext];
    requirePack((folder === 'audio' && type.startsWith('audio/') || folder === 'artwork' && type.startsWith('image/') ||
      folder === 'charts' && ext === 'json') && Number.isSafeInteger(asset.size) && asset.size > 0 && asset.size <= limit &&
      !entries.has(asset.path), 'ASSET', `Invalid or duplicate asset: ${asset.path}.`);
    entries.set(asset.path, { ...asset, type });
  }
  const referenced = new Set();
  function reference(path, prefix) {
    requirePack(typeof path === 'string' && path.startsWith(prefix + '/') && entries.has(path),
      'MISSING_ASSET', `A referenced ${prefix} asset is missing or has the wrong type.`);
    referenced.add(path);
  }
  if (manifest.artwork !== undefined) reference(manifest.artwork, 'artwork');
  if (manifest.preview !== undefined) reference(manifest.preview, 'audio');
  requirePack(Array.isArray(manifest.songs) && manifest.songs.length <= PACK_LIMITS.songs &&
    manifest.capabilities.includes('music') === (manifest.songs.length > 0), 'MANIFEST', 'Music packs require a valid song inventory.');
  const songIds = new Set(), chartIds = new Set();
  for (const song of manifest.songs) {
    requirePack(keys(song, ['id', 'title', 'artist', 'audio', 'artwork', 'charts'], ['id', 'title', 'artist', 'audio', 'charts']) &&
      typeof song.id === 'string' && slug.test(song.id) && !songIds.has(song.id) && label(song.title, 120) &&
      label(song.artist, 120) && Array.isArray(song.charts) && song.charts.length >= 1 && song.charts.length <= 4,
    'SONG', 'A song has an invalid or duplicate identity, credits or chart inventory.');
    songIds.add(song.id);
    reference(song.audio, 'audio');
    if (song.artwork !== undefined) reference(song.artwork, 'artwork');
    const difficulties = new Set();
    for (const chart of song.charts) {
      requirePack(keys(chart, ['id', 'path', 'difficulty']) && typeof chart.id === 'string' && slug.test(chart.id) &&
        !chartIds.has(chart.id) && DIFFICULTIES.includes(chart.difficulty) && !difficulties.has(chart.difficulty),
      'CHART', 'A chart has an invalid or duplicate identity or difficulty.');
      chartIds.add(chart.id);
      difficulties.add(chart.difficulty);
      reference(chart.path, 'charts');
    }
  }
  requirePack(manifest.capabilities.includes('theme') === (manifest.theme !== undefined),
    'THEME', 'Theme packs require a theme definition.');
  if (manifest.theme) {
    const theme = manifest.theme;
    requirePack(keys(theme, ['id', 'name', 'accent']) && typeof theme.id === 'string' && slug.test(theme.id) &&
      label(theme.name, 72) && typeof theme.accent === 'string' && /^#[0-9a-f]{6}$/.test(theme.accent),
    'THEME', 'Themes accept a name and a six-digit lowercase hex accent.');
  }
  requirePack(entries.size === referenced.size, 'ASSET', 'The archive includes unreferenced assets.');
  return entries;
}

export async function packDigest(input) {
  requirePack(globalThis.crypto?.subtle, 'CRYPTO', 'Pack checksums require a secure browser context.');
  const bytes = input instanceof Blob ? await input.arrayBuffer() : input;
  const hash = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
}

function signature(bytes, offset, expected) {
  return [...expected].every((char, index) => bytes[offset + index] === char.charCodeAt(0));
}

const mpeg1Layer3Rates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const mpegLowLayer3Rates = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const mpegSampleRates = [44100, 48000, 32000];

function packMp3Info(bytes) {
  let first = 0, end = bytes.length;
  if (signature(bytes, 0, 'ID3')) {
    const version = bytes[3], flags = bytes[5], size = bytes.subarray(6, 10);
    if (bytes.length < 10 || ![2, 3, 4].includes(version) || bytes[4] === 255 ||
      (flags & (version === 2 ? 0x3f : version === 3 ? 0x1f : 0x0f)) ||
      size.some(byte => byte >= 128)) return null;
    first = 10 + size.reduce((total, byte) => total * 128 + byte, 0);
    if (version === 4 && (flags & 0x10)) {
      if (!signature(bytes, first, '3DI') ||
        !bytes.subarray(3, 10).every((byte, index) => bytes[first + 3 + index] === byte)) return null;
      first += 10;
    }
  }
  if (end - first >= 128 && signature(bytes, end - 128, 'TAG')) end -= 128;
  let frames = 0, samples = 0, sampleRate;
  for (let at = first; at < end;) {
    const second = bytes[at + 1], third = bytes[at + 2], fourth = bytes[at + 3];
    const version = (second >> 3) & 3, rateIndex = (third >> 2) & 3;
    const mpeg1 = version === 3, bitrate = (mpeg1 ? mpeg1Layer3Rates : mpegLowLayer3Rates)[third >> 4];
    if (at + 4 > end || bytes[at] !== 255 || (second & 0xe0) !== 0xe0 || version === 1 ||
      (second & 6) !== 2 || !bitrate || rateIndex === 3 || (fourth & 3) === 2) return null;
    const hz = mpegSampleRates[rateIndex] / (mpeg1 ? 1 : version === 2 ? 2 : 4);
    if (sampleRate && hz !== sampleRate) return null;
    sampleRate = hz;
    const frameLength = Math.floor((mpeg1 ? 144000 : 72000) * bitrate / hz) + ((third >> 1) & 1);
    const mono = (fourth >> 6) === 3, sideInfo = mpeg1 ? (mono ? 17 : 32) : (mono ? 9 : 17);
    if (frameLength < 4 + (second & 1 ? 0 : 2) + sideInfo || at + frameLength > end) return null;
    at += frameLength;
    frames++;
    samples += mpeg1 ? 1152 : 576;
  }
  return frames >= 2 ? { durationMs: 1000 * samples / sampleRate } : null;
}

function packWavInfo(bytes) {
  if (bytes.length < 20 || !signature(bytes, 0, 'RIFF') || !signature(bytes, 8, 'WAVE')) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) + 8 !== bytes.length) return null;
  let format, dataLength;
  for (let at = 12; at < bytes.length;) {
    if (at + 8 > bytes.length) return null;
    const length = view.getUint32(at + 4, true), start = at + 8;
    const end = start + length + (length & 1);
    if (end > bytes.length) return null;
    if (signature(bytes, at, 'fmt ')) {
      if (format || length < 16) return null;
      const codec = view.getUint16(start, true), channels = view.getUint16(start + 2, true);
      const sampleRate = view.getUint32(start + 4, true), byteRate = view.getUint32(start + 8, true);
      const align = view.getUint16(start + 12, true), bits = view.getUint16(start + 14, true);
      if (codec !== 1 || ![1, 2].includes(channels) || ![8, 16, 24, 32].includes(bits) ||
        sampleRate < 8000 || sampleRate > 96000 || align !== channels * bits / 8 || byteRate !== sampleRate * align) return null;
      format = { sampleRate, align };
    } else if (signature(bytes, at, 'data')) {
      if (!format || dataLength !== undefined || length % format.align) return null;
      dataLength = length;
    }
    at = end;
  }
  return dataLength ? { durationMs: 1000 * dataLength / format.align / format.sampleRate } : null;
}

function validImageSize(width, height) {
  return width > 0 && height > 0 && width <= 4096 && height <= 4096 && width * height <= 12_000_000;
}

const pngCrcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});

function checkPackPng(bytes) {
  if (bytes.length < 45 || bytes[0] !== 0x89 || !signature(bytes, 1, 'PNG\r\n\x1a\n')) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let imageBytes = 0;
  for (let at = 8; at + 12 <= bytes.length;) {
    const length = view.getUint32(at), end = at + 8 + length;
    if (end + 4 > bytes.length) return false;
    // PNG CRC covers the chunk type and data.
    let crc = 0xffffffff;
    for (let cursor = at + 4; cursor < end; cursor++) crc = (crc >>> 8) ^ pngCrcTable[(crc ^ bytes[cursor]) & 255];
    if (((crc ^ 0xffffffff) >>> 0) !== view.getUint32(end)) return false;
    if (at === 8) {
      if (length !== 13 || !signature(bytes, 12, 'IHDR') || !validImageSize(view.getUint32(16), view.getUint32(20)) ||
        bytes[26] !== 0 || bytes[27] !== 0 || bytes[28] > 1) return false;
    } else if (signature(bytes, at + 4, 'IDAT')) imageBytes += length;
    else if (signature(bytes, at + 4, 'IEND')) return length === 0 && imageBytes > 0 && end + 4 === bytes.length;
    else if (signature(bytes, at + 4, 'IHDR')) return false;
    at = end + 4;
  }
  return false;
}

function checkPackJpeg(bytes) {
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let frame = false;
  for (let at = 2; at + 4 <= bytes.length;) {
    if (bytes[at++] !== 255) return false;
    while (bytes[at] === 255) at++;
    const marker = bytes[at++];
    if (at + 2 > bytes.length || marker === 0xd9) return false;
    const length = view.getUint16(at);
    if (length < 2 || at + length > bytes.length) return false;
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (frame || length < 8 || bytes[at + 2] !== 8 ||
        !validImageSize(view.getUint16(at + 5), view.getUint16(at + 3))) return false;
      frame = true;
    }
    if (marker === 0xda) return frame && length >= 6 && at + length < bytes.length - 2;
    at += length;
  }
  return false;
}

function checkMedia(bytes, asset) {
  const type = asset.type;
  const info = type === 'audio/wav' ? packWavInfo(bytes) : type === 'audio/mpeg' ? packMp3Info(bytes) : undefined;
  const valid = info || (type === 'image/png' ? checkPackPng(bytes) : type === 'image/jpeg' && checkPackJpeg(bytes));
  requirePack(valid, 'MEDIA', `Asset data does not match its supported media format: ${asset.path}.`);
  return info;
}

export async function readPackChart(input, source) {
  const bytes = input instanceof Blob ? new Uint8Array(await input.arrayBuffer()) : input;
  const raw = readPackJson(bytes, 'chart');
  requirePack(keys(raw, ['schemaVersion', 'metadata', 'notes']) && raw.schemaVersion === 1 &&
    keys(raw.metadata, ['audioDurationMs', 'bpm', 'offsetMs', 'difficultyRating']) &&
    Number.isSafeInteger(raw.metadata.audioDurationMs) && bounded(raw.metadata.audioDurationMs, 1000, 1_200_000) &&
    bounded(raw.metadata.bpm, 30, 300) && bounded(raw.metadata.offsetMs, -2000, 20_000) &&
    bounded(raw.metadata.difficultyRating, 0, 15) && Array.isArray(raw.notes) && raw.notes.length > 0 &&
    raw.notes.length <= PACK_LIMITS.notes, 'CHART', 'Chart metadata or note count is invalid.');
  const duration = raw.metadata.audioDurationMs;
  const laneEnds = [-1, -1, -1, -1];
  let previous = -1;
  for (const note of raw.notes) {
    requirePack(keys(note, ['id', 'timeMs', 'lane', 'type', 'endTimeMs'], ['id', 'timeMs', 'lane', 'type']) &&
      label(note.id, 64) && Number.isInteger(note.lane) && bounded(note.lane, 0, 3) &&
      Number.isSafeInteger(note.timeMs) && bounded(note.timeMs, 0, duration) &&
      note.timeMs >= previous && note.timeMs > laneEnds[note.lane] &&
      (note.type === 'tap' && note.endTimeMs === undefined || note.type === 'hold' &&
        Number.isSafeInteger(note.endTimeMs) && bounded(note.endTimeMs, note.timeMs + 30, duration)),
    'CHART', 'Notes must be sorted, in range and free of same-lane overlaps.');
    previous = note.timeMs;
    laneEnds[note.lane] = note.endTimeMs ?? note.timeMs;
  }
  const chart = {
    schemaVersion: 1, chartId: source.chartId,
    metadata: { ...raw.metadata, title: source.title, artist: source.artist, difficulty: source.difficulty },
    notes: raw.notes,
  };
  requirePack(validateChart(chart).valid, 'CHART', 'The chart failed Rhythm Forge validation.');
  return chart;
}

export async function inspectPack(archive, { gameVersion, signal, progress } = {}) {
  requirePack(archive instanceof Blob && archive.size >= 14 && archive.size <= PACK_LIMITS.archive,
    'LIMIT', 'The pack is empty or exceeds the 128 MiB archive limit.');
  signal?.throwIfAborted();
  const header = new Uint8Array(await archive.slice(0, 12).arrayBuffer());
  requirePack(magic.every((byte, index) => header[index] === byte), 'FORMAT', 'This file is not an RF Content Pack.');
  const length = new DataView(header.buffer).getUint32(8);
  requirePack(length >= 2 && length <= PACK_LIMITS.manifest && length + 12 <= archive.size, 'LIMIT', 'Invalid manifest size.');
  const manifest = readPackJson(new Uint8Array(await archive.slice(12, 12 + length).arrayBuffer()), 'manifest');
  const entries = validateManifest(manifest);
  const compatible = gameVersion === undefined || matchesPackRange(gameVersion, manifest.game);
  let offset = 12 + length;
  for (const asset of entries.values()) {
    asset.offset = offset;
    offset += asset.size;
  }
  requirePack(offset === archive.size, 'INTEGRITY', 'The archive has truncated or unexpected bytes.');
  let completed = 0;
  for (const asset of entries.values()) {
    signal?.throwIfAborted();
    const blob = slicePackAsset(archive, asset);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    requirePack(await packDigest(bytes) === asset.sha256, 'INTEGRITY', `Checksum mismatch: ${asset.path}.`);
    if (asset.type !== 'application/json') asset.media = checkMedia(bytes, asset);
    progress?.({ phase: 'assets', completed: ++completed, total: entries.size });
  }
  let totalNotes = 0;
  const songs = [];
  for (const song of manifest.songs) {
    const charts = [];
    for (const def of song.charts) {
      signal?.throwIfAborted();
      const entry = entries.get(def.path);
      const audio = entries.get(song.audio);
      const recording = audio.sha256;
      const revision = await packDigest(new Blob([entry.sha256, recording]));
      const chartId = `rfpack:${manifest.id}:${def.id}@${revision}`;
      const chart = await readPackChart(slicePackAsset(archive, entry), { ...song, ...def, chartId });
      requirePack(!audio.media || Math.abs(audio.media.durationMs - chart.metadata.audioDurationMs) <= 150,
        'MEDIA', 'The chart duration does not match its recording.');
      totalNotes += chart.notes.length;
      requirePack(totalNotes <= PACK_LIMITS.totalNotes, 'LIMIT', 'The pack exceeds the total chart note limit.');
      charts.push({
        ...def, chartId, metadata: chart.metadata, revision, recording,
        rating: unifiedDifficulty(chart).rating, noteCount: chart.notes.length, holdCount: chart.notes.filter(note => note.type === 'hold').length,
      });
    }
    requirePack(charts.every(chart => chart.metadata.audioDurationMs === charts[0].metadata.audioDurationMs),
      'CHART', 'Charts for one recording must agree on its duration.');
    songs.push({ ...song, charts });
  }
  signal?.throwIfAborted();
  return { manifest, compatible, entries: Object.fromEntries(entries), songs, size: archive.size };
}

export function slicePackAsset(archive, asset) {
  if (!(archive instanceof Blob) || !asset || asset.offset + asset.size > archive.size) {
    throw new PackError('MISSING_ASSET', 'Pack data is unavailable. Validate the pack or repair it from its original file.');
  }
  return archive.slice(asset.offset, asset.offset + asset.size, asset.type);
}

export function writePackArchive(manifest, assets) {
  const json = new TextEncoder().encode(JSON.stringify(manifest));
  const header = new Uint8Array(12);
  header.set(magic);
  new DataView(header.buffer).setUint32(8, json.byteLength);
  return new Blob([header, json, ...assets], { type: PACK_MIME });
}
