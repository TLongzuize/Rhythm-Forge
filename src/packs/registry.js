import { canonicalRfJson } from '../rf-save.js';
import { comparePackVersions, inspectPack, isPackId, isPackVersion, matchesPackRange, packDigest, PACK_LIMITS, PACK_MIME, PackError, readPackChart, slicePackAsset } from './format.js';

const databaseName = 'rhythm-forge-content-packs';
const maxInstalledPacks = 64;
const chunkBytes = 4 * 1024 * 1024;

function archiveKeysFor(record) {
  if (!record?.key) return [];
  const keys = [record.key];
  if (record.storage === 'chunks' && Number.isSafeInteger(record.size) && record.size > 0 && record.size <= PACK_LIMITS.archive) {
    const count = Math.ceil(record.size / chunkBytes);
    for (let index = 0; index < count; index++) keys.push(record.key + ':' + index);
  }
  return keys;
}

function archiveIsPresent(record, keys) {
  return typeof record?.key === 'string' && Number.isSafeInteger(record.size) && record.size >= 14 &&
    record.size <= PACK_LIMITS.archive && (record.storage === undefined || record.storage === 'chunks') &&
    archiveKeysFor(record).every(key => keys.has(key));
}

function removeArchive(store, record) {
  for (const key of archiveKeysFor(record)) store.delete(key);
}

export function openPackDb(factory = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new PackError('STORAGE', 'This browser context does not support persistent pack storage.'));
      return;
    }
    const request = factory.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('catalog', { keyPath: 'id' });
      request.result.createObjectStore('archives');
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new PackError('STORAGE', 'Close older Rhythm Forge tabs and reopen Content Packs.'));
  });
}

function storageError(error) {
  if (error instanceof PackError || error?.name === 'AbortError') return error;
  if (error?.name === 'UnknownError' && /blob|file/i.test(error.message)) {
    return new PackError('BLOB_STORAGE', 'This browser requires byte storage for this archive.');
  }
  if (error?.name === 'QuotaExceededError') {
    return new PackError('QUOTA', 'Browser storage is full. Free space or remove a pack, then retry.');
  }
  return new PackError('STORAGE', 'Pack storage is unavailable. Try the Web edition or reopen this game in a browser with persistent storage.');
}

function packTransaction(db, mode, work) {
  return new Promise((resolve, reject) => {
    let tx, result, failure;
    try { tx = db.transaction(['catalog', 'archives'], mode); }
    catch (error) { reject(storageError(error)); return; }
    const catalog = tx.objectStore('catalog'), archives = tx.objectStore('archives');
    const records = catalog.getAll(), keys = archives.getAllKeys();
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(storageError(failure || tx.error || new PackError('INTERRUPTED', 'Pack storage was interrupted before it could commit. Try again.')));
    keys.onsuccess = () => {
      try { result = work(catalog, archives, records.result, new Set(keys.result)); }
      catch (error) {
        failure = error;
        tx.abort();
      }
    };
  });
}

function packReadiness(row, archiveKeys, gameVersion) {
  const current = row.current, manifest = current?.manifest;
  const validRange = range => isPackVersion(range?.min) && (!range.max || isPackVersion(range.max));
  const songsUsable = Array.isArray(current?.songs) && current.songs.length <= PACK_LIMITS.songs &&
    current.songs.every(song => typeof song?.id === 'string' && typeof song.title === 'string' &&
      typeof song.audio === 'string' && Array.isArray(song.charts) && song.charts.length > 0 && song.charts.length <= 4 &&
      song.charts.every(chart => typeof chart?.chartId === 'string' && typeof chart.path === 'string' &&
        typeof chart.metadata?.difficulty === 'string' && Number.isFinite(chart.metadata.audioDurationMs)));
  if (row.damaged || !manifest || manifest.id !== row.id || !isPackVersion(manifest.version) ||
    !validRange(manifest.game) || !Array.isArray(manifest.dependencies) ||
    !manifest.dependencies.every(dep => isPackId(dep?.id) && validRange(dep.range)) ||
    !Array.isArray(manifest.capabilities) || !songsUsable || !current.entries ||
    !manifest.license || typeof manifest.name !== 'string' || !archiveIsPresent(current, archiveKeys)) return 'damaged';
  return matchesPackRange(gameVersion, manifest.game) ? 'ready' : 'incompatible';
}

function buildCatalog(builtins, rows, archiveKeys, gameVersion) {
  const records = new Map();
  for (const builtin of builtins) {
    const state = rows.find(row => row.id === builtin.manifest.id);
    records.set(builtin.manifest.id, {
      ...builtin, id: builtin.manifest.id, source: 'built-in', enabled: state?.enabled ?? true,
      readiness: builtin.available ? 'ready' : 'unavailable',
    });
  }
  for (const row of rows) {
    if (!isPackId(row.id) || row.id.startsWith('rhythm-forge.')) continue;
    const readiness = packReadiness(row, archiveKeys, gameVersion);
    const current = row.current;
    const retained = archiveIsPresent(row.previous, archiveKeys) && isPackVersion(row.previous.manifest?.version);
    records.set(row.id, {
      ...current, id: row.id, source: 'installed', enabled: row.enabled !== false, readiness,
      installedAt: row.installedAt, previousSize: row.previous?.size, previousVersion: retained ? row.previous.manifest.version : null,
      manifest: readiness === 'damaged' ? {
        id: row.id, version: '0.0.0', name: row.id, author: '', description: '',
        type: '', capabilities: [], dependencies: [], license: { name: '', notice: '', redistribute: false },
      } : current.manifest,
      songs: readiness === 'damaged' ? [] : current.songs,
      damagedVersion: readiness === 'damaged' ? current?.manifest?.version : undefined,
    });
  }
  const marks = new Set();
  function resolve(item) {
    if (item.issues) return item.issues;
    if (marks.has(item.id)) return ['Circular dependency'];
    marks.add(item.id);
    item.issues = dependencyProblems(item.manifest, records, resolve);
    marks.delete(item.id);
    return item.issues;
  }
  for (const item of records.values()) {
    resolve(item);
    item.active = item.enabled && item.readiness === 'ready' && item.issues.length === 0;
  }
  return records;
}

function dependencyProblems(manifest, records, resolve = dep => dep.issues || []) {
  const issues = [];
  for (const requirement of manifest.dependencies) {
    const dependency = records.get(requirement.id);
    if (!dependency) issues.push(`${requirement.id} is missing`);
    else if (!dependency.enabled || dependency.readiness !== 'ready') issues.push(`${requirement.id} is unavailable`);
    else if (!matchesPackRange(dependency.manifest.version, requirement.range)) issues.push(`${requirement.id} has an incompatible version`);
    else {
      const problems = resolve(dependency);
      if (problems.includes('Circular dependency')) issues.push('Circular dependency');
      else if (problems.length) issues.push(`${requirement.id} has unresolved dependencies`);
    }
  }
  return issues;
}

function hasDependencyCycle(manifest, records, visiting = new Set(), seen = new Set()) {
  if (visiting.has(manifest.id)) return true;
  if (seen.has(manifest.id)) return false;
  visiting.add(manifest.id);
  for (const { id } of manifest.dependencies) {
    const dependency = records.get(id);
    if (dependency && hasDependencyCycle(dependency.manifest, records, visiting, seen)) return true;
  }
  visiting.delete(manifest.id);
  seen.add(manifest.id);
  return false;
}

function ensureTransition(before, after, id, { requireActive = false } = {}) {
  const target = after.get(id);
  if (requireActive && !target?.active) {
    throw new PackError('DEPENDENCY', target?.issues.join('. ') || 'The content pack cannot be enabled.');
  }
  for (const [otherId, other] of before) {
    if (otherId !== id && other.active && !after.get(otherId)?.active) {
      throw new PackError('DEPENDENCY', `This change would disable ${other.manifest.name}. Resolve its dependency first.`);
    }
  }
  if (target?.issues.some(issue => issue.includes('Circular dependency'))) {
    throw new PackError('DEPENDENCY', 'The proposed change introduces a circular dependency.');
  }
}

function archiveEntries(db, keys) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archives', 'readonly');
    const store = tx.objectStore('archives');
    const requests = keys.map(key => store.get(key));
    tx.oncomplete = () => resolve(requests.map(request => request.result));
    tx.onabort = () => reject(storageError(tx.error));
  });
}

async function readChunkRange(db, record, start, end) {
  const first = Math.floor(start / chunkBytes), last = Math.floor((end - 1) / chunkBytes);
  const keys = [record.key];
  for (let index = first; index <= last; index++) keys.push(record.key + ':' + index);
  const [marker, ...chunks] = await archiveEntries(db, keys);
  if (marker?.size !== record.size || chunks.some((chunk, index) => !(chunk instanceof ArrayBuffer) ||
    chunk.byteLength !== Math.min(chunkBytes, record.size - (index + first) * chunkBytes))) {
    throw new PackError('MISSING_ASSET', 'Part of this pack archive is missing. Repair with the original file.');
  }
  const bytes = new Uint8Array(end - start);
  let written = 0;
  chunks.forEach((chunk, index) => {
    const base = (index + first) * chunkBytes;
    const slice = new Uint8Array(chunk).subarray(Math.max(0, start - base), Math.min(chunk.byteLength, end - base));
    bytes.set(slice, written);
    written += slice.length;
  });
  return bytes;
}

async function prepareArchiveChunks(archive, { signal, progress } = {}) {
  const chunks = [], total = Math.ceil(archive.size / chunkBytes);
  for (let offset = 0; offset < archive.size; offset += chunkBytes) {
    signal?.throwIfAborted();
    chunks.push(await archive.slice(offset, offset + chunkBytes).arrayBuffer());
    progress?.({ phase: 'storage', completed: chunks.length, total });
  }
  return chunks;
}

export function assertPackCatalogMatches(record, scanned) {
  const entries = value => Object.entries(value ?? {}).map(([path, asset]) => [path, {
    path: asset?.path, offset: asset?.offset, size: asset?.size, sha256: asset?.sha256, type: asset?.type,
  }]);
  const comparable = value => canonicalRfJson(JSON.parse(JSON.stringify(value)));
  const fields = [
    ['manifest', record.manifest, scanned.manifest],
    ['asset inventory', Object.fromEntries(entries(record.entries)), Object.fromEntries(entries(scanned.entries))],
    ['song and chart inventory', record.songs, scanned.songs],
  ];
  if (record.id !== scanned.manifest.id || record.size !== scanned.size) {
    throw new PackError('CATALOG', 'Stored pack identity or size differs from the archive. Repair with the original pack file.');
  }
  for (const [field, stored, actual] of fields) {
    let matches = false;
    try { matches = stored !== undefined && comparable(stored) === comparable(actual); }
    catch { /* Invalid catalog values are reported as a mismatch. */ }
    if (!matches) throw new PackError('CATALOG', `Stored pack ${field} differs from the archive. Repair with the original pack file.`);
  }
}

export function canMarkPackDamaged(error) {
  return error instanceof PackError && !['CONFLICT', 'LICENSE', 'STORAGE', 'CRYPTO',
    'QUOTA', 'INTERRUPTED', 'BLOB_STORAGE'].includes(error.code);
}

export function createPackRegistry({ gameVersion, builtins = [], open = openPackDb,
  estimate = () => globalThis.navigator?.storage?.estimate?.() } = {}) {
  let connection, chunkStorage = false;
  const verified = new WeakMap();
  const getDb = () => connection ??= Promise.resolve().then(open).catch(error => {
    connection = undefined;
    throw storageError(error);
  });
  const makeCatalog = (rows = [], keys = new Set()) => buildCatalog(builtins, rows, keys, gameVersion);
  const withStorage = async (mode, operation) => packTransaction(await getDb(), mode, operation);
  const readCatalog = () => withStorage('readonly', (_, __, rows, keys) => {
    chunkStorage ||= rows.some(row => row.current?.storage === 'chunks');
    return makeCatalog(rows, keys);
  });
  async function inspect(archive, options) {
    const scanned = await inspectPack(archive, { gameVersion, ...options });
    verified.set(archive, scanned);
    return structuredClone(scanned);
  }
  async function archiveFor(record) {
    const db = await getDb();
    if (record.storage === 'chunks') {
      const bytes = await readChunkRange(db, record, 0, record.size);
      return new Blob([bytes], { type: PACK_MIME });
    }
    const [archive] = await archiveEntries(db, [record.key]);
    if (!(archive instanceof Blob) || archive.size !== record.size) {
      throw new PackError('MISSING_ASSET', 'Stored pack bytes are missing or damaged. Repair with the original pack file.');
    }
    return archive;
  }
  function liveArchiveRecord(selection) {
    return withStorage('readonly', (_, __, rows, keys) => {
      const row = rows.find(item => item.id === selection.id);
      if (!row || row.current?.key !== selection.key) {
        throw new PackError('CONFLICT', 'The selected pack changed. Refresh its details and retry.');
      }
      if (!archiveIsPresent(row.current, keys)) throw new PackError('MISSING_ASSET', 'Stored pack bytes are missing or damaged. Repair with the original pack file.');
      return { ...row.current, id: row.id, damaged: row.damaged === true, enabled: row.enabled !== false };
    });
  }
  async function scanStored(record, options) {
    const archive = await archiveFor(record);
    const scanned = await inspectPack(archive, { gameVersion, ...options });
    assertPackCatalogMatches(record, scanned);
    return { archive, scanned };
  }
  async function verifyInstalled(selection, options) {
    const record = await liveArchiveRecord(selection);
    const { archive, scanned } = await scanStored(record, options);
    const live = await liveArchiveRecord(selection);
    assertPackCatalogMatches(live, scanned);
    if (live.damaged) throw new PackError('CATALOG', 'This installed pack is marked damaged. Repair with the original pack file.');
    return { archive, scanned };
  }
  async function readAsset(record, path, verify) {
    const asset = Object.hasOwn(record.entries ?? {}, path) ? record.entries[path] : null;
    if (!asset || !Number.isSafeInteger(asset.offset) || asset.offset < 14 || !Number.isSafeInteger(asset.size) ||
      asset.size < 1 || asset.offset + asset.size > record.size) {
      throw new PackError('MISSING_ASSET', 'The referenced asset is missing or its stored range is invalid. Repair with the original file.');
    }
    const payload = record.storage === 'chunks' ? await readChunkRange(await getDb(), record, asset.offset, asset.offset + asset.size) :
      slicePackAsset(await archiveFor(record), asset);
    if (verify && await packDigest(payload) !== asset.sha256) {
      throw new PackError('INTEGRITY', 'The stored asset has changed. Repair the pack before using this content.');
    }
    return { payload, type: asset.type };
  }
  async function assetFor(record, path, { verify = false } = {}) {
    const { payload, type } = await readAsset(record, path, verify);
    return payload instanceof Blob ? payload : new Blob([payload], { type });
  }
  return {
    builtins: () => makeCatalog(),
    list: readCatalog,
    inspect,
    async estimate() {
      try { return await estimate(); }
      catch { return undefined; }
    },
    async install(archive, { signal, progress, expectedKey, repair = false, id: expectedId } = {}) {
      signal?.throwIfAborted();
      const scanned = verified.get(archive) ?? await inspectPack(archive, { gameVersion, signal, progress });
      const { id, version } = scanned.manifest;
      if (expectedId && id !== expectedId) throw new PackError('IDENTITY', 'Choose a file with the selected pack identity.');
      if (!scanned.compatible) throw new PackError('COMPATIBILITY', 'This pack requires a different version of Rhythm Forge.');
      const space = await this.estimate();
      if (Number.isFinite(space?.quota) && Number.isFinite(space.usage) && archive.size > space.quota - space.usage) {
        throw new PackError('QUOTA', 'The pack exceeds the browser’s available storage estimate.');
      }
      signal?.throwIfAborted();
      const key = globalThis.crypto.randomUUID();
      const commit = chunks => withStorage('readwrite', (catalog, assets, rows, keys) => {
        signal?.throwIfAborted();
        const old = rows.find(row => row.id === id);
        if (expectedKey !== undefined && (old?.current?.key ?? null) !== expectedKey) {
          throw new PackError('CONFLICT', 'Another tab changed this pack. Refresh its details and retry.');
        }
        if (old && !(repair && packReadiness(old, keys, gameVersion) === 'damaged') && isPackVersion(old.current?.manifest?.version)) {
          const order = comparePackVersions(version, old.current.manifest.version);
          if (order < 0 || (!repair && order === 0)) {
            throw new PackError('VERSION', order < 0 ? 'Use Roll back to restore the retained version.' : 'This version is already installed. Use Repair to replace it.');
          }
          if (repair && order !== 0) throw new PackError('VERSION', 'Repair requires the same pack version.');
        }
        if (!old && rows.filter(row => row.current).length >= maxInstalledPacks) throw new PackError('LIMIT', 'At most 64 packs can be installed.');
        const before = makeCatalog(rows, keys);
        const previous = archiveIsPresent(old?.current, keys) && !repair ? old.current : old?.previous;
        const current = { ...scanned, key, ...(chunks ? { storage: 'chunks' } : {}) };
        const next = { id, enabled: old?.enabled ?? true, installedAt: old?.installedAt ?? Date.now(), current, previous };
        const nextKeys = new Set([...keys, ...archiveKeysFor(current)]);
        const after = makeCatalog([...rows.filter(row => row.id !== id), next], nextKeys);
        const item = after.get(id);
        if (hasDependencyCycle(item.manifest, after)) throw new PackError('DEPENDENCY', 'Circular dependency in this pack update.');
        if (item.issues.length) throw new PackError('DEPENDENCY', item.issues.join('. '));
        ensureTransition(before, after, id, { requireActive: next.enabled });
        if (old?.previous && old.previous.key !== previous?.key) removeArchive(assets, old.previous);
        if (old?.current && old.current.key !== previous?.key) removeArchive(assets, old.current);
        if (chunks) {
          assets.put({ size: archive.size }, key);
          chunks.forEach((chunk, index) => assets.put(chunk, key + ':' + index));
        } else assets.put(archive, key);
        catalog.put(next);
        return item;
      });
      if (!chunkStorage) {
        try { return await commit(null); }
        catch (error) {
          if (error.code !== 'BLOB_STORAGE') throw error;
          chunkStorage = true;
        }
      }
      return commit(await prepareArchiveChunks(archive, { signal, progress }));
    },
    async change(id, action, { expectedKey } = {}) {
      let rollback;
      if (action === 'rollback') {
        const selected = await withStorage('readonly', (_, __, rows, keys) => {
          const row = rows.find(item => item.id === id);
          if (!row || (expectedKey !== undefined && row.current?.key !== expectedKey)) {
            throw new PackError('CONFLICT', 'The selected pack changed. Refresh its details and retry.');
          }
          if (!archiveIsPresent(row.previous, keys)) throw new PackError('VERSION', 'No retained pack version is available.');
          return { currentKey: row.current?.key, previous: { ...row.previous, id } };
        });
        const { scanned } = await scanStored(selected.previous);
        rollback = { ...selected, scanned };
      }
      return withStorage('readwrite', (catalog, assets, rows, keys) => {
        const before = makeCatalog(rows, keys), item = before.get(id);
        if (!item) throw new PackError('IDENTITY', 'The selected pack is no longer installed.');
        const old = rows.find(row => row.id === id);
        if (expectedKey !== undefined && (old?.current?.key ?? null) !== expectedKey) {
          throw new PackError('CONFLICT', 'The selected pack changed. Refresh its details and retry.');
        }
        let next;
        if (item.core) throw new PackError('IMMUTABLE', 'The core demo is always available.');
        if (action === 'enable' || action === 'disable') next = { ...old, id, enabled: action === 'enable' };
        else if (item.source === 'built-in') throw new PackError('IMMUTABLE', 'Bundled pack bytes are part of this game edition.');
        else if (action === 'rollback' && item.previousVersion) {
          if (old.current?.key !== rollback.currentKey || old.previous?.key !== rollback.previous.key) {
            throw new PackError('CONFLICT', 'The retained pack changed. Refresh its details and retry.');
          }
          assertPackCatalogMatches({ ...old.previous, id }, rollback.scanned);
          next = { ...old, current: old.previous, previous: undefined, damaged: false };
          removeArchive(assets, old.current);
        } else if (action === 'uninstall') {
          removeArchive(assets, old.current);
          removeArchive(assets, old.previous);
        } else throw new PackError('VERSION', 'No retained pack version is available.');
        const after = makeCatalog([...rows.filter(row => row.id !== id), ...(next ? [next] : [])], keys);
        ensureTransition(before, after, id, { requireActive: action === 'enable' || action === 'rollback' && next.enabled });
        if (next) catalog.put(next);
        else catalog.delete(id);
        return after.get(id);
      });
    },
    async markDamaged(record) {
      return withStorage('readwrite', (catalog, _, rows) => {
        const row = rows.find(item => item.id === record.id);
        if (row?.current?.key === record.key) catalog.put({ ...row, damaged: true });
      });
    },
    async validate(record, options) {
      return (await verifyInstalled(record, options)).scanned;
    },
    async export(record, options) {
      const { archive, scanned } = await verifyInstalled(record, options);
      if (!scanned.manifest.license.redistribute) throw new PackError('LICENSE', 'The pack does not permit redistribution.');
      return archive;
    },
    asset: assetFor,
    async loadSong(record, song) {
      if (!record.active) throw new PackError('CONFLICT', 'This pack must be enabled before playing its songs.');
      const live = await liveArchiveRecord(record);
      if (!live.enabled || live.damaged) throw new PackError('CONFLICT', 'This pack changed. Refresh the song library and try again.');
      const audioBlob = await assetFor(record, song.audio, { verify: true });
      const charts = [];
      for (const descriptor of song.charts) {
        const { payload } = await readAsset(record, descriptor.path, true);
        charts.push(await readPackChart(payload, { ...descriptor, title: song.title, artist: song.artist }));
      }
      return { audioBlob, charts };
    },
    async cleanup() {
      return withStorage('readwrite', (_, assets, rows, keys) => {
        const referenced = new Set(rows.flatMap(row => [...archiveKeysFor(row.current), ...archiveKeysFor(row.previous)]));
        let removed = 0;
        for (const key of keys) {
          if (!referenced.has(key)) { assets.delete(key); removed++; }
        }
        return removed;
      });
    },
  };
}
