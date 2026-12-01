export const RF_ACCOUNT_DB = 'rhythm-forge-usp1';
export const RF_ACCOUNT_DB_VERSION = 1;

const scopedStores = Object.freeze({
  projects: 'id',
  results: 'key',
  plays: 'id',
  playerProfiles: 'id',
  bgmTracks: 'id',
  backups: 'id',
});
const legacyStores = ['projects', 'results', 'plays', 'playerProfiles', 'bgmTracks'];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function bgmTrackBlob(track) {
  if (track.blob instanceof Blob) return track.blob;
  if (track.audioBytes instanceof ArrayBuffer) return new Blob([track.audioBytes], { type: track.audioType });
  return null;
}

export async function storeBgmTrackMedia(track) {
  // WebKit cannot prepare Blob or File data for IndexedDB from a standalone file URL.
  if (globalThis.location?.protocol !== 'file:' || !(track.blob instanceof Blob)) return track;
  const { blob, ...metadata } = track;
  return { ...metadata, audioBytes: await blob.arrayBuffer(), audioType: blob.type };
}

export function isAccountId(value) {
  return typeof value === 'string' && uuidPattern.test(value);
}

export function accountUuid(secure = globalThis.crypto) {
  if (secure?.randomUUID) return secure.randomUUID();
  if (!secure?.getRandomValues) throw Error('Secure account IDs are unavailable in this browser.');
  const bytes = secure.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export function createAccountRecord(username, { id = accountUuid(), guest = false, settings = {}, now = Date.now() } = {}) {
  const name = normalizeAccountText(username, 32);
  if (!isAccountId(id) || !name) throw Error('Enter a username containing 1 to 32 characters.');
  return {
    id, username: name, displayName: name, biography: '', avatar: '◇', banner: 'default',
    avatarFrame: 'default', title: '', privacy: {}, guest, settings, dataRevision: accountUuid(), createdAt: now, updatedAt: now,
  };
}

export function normalizeAccountText(value, length) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, length);
}

export function openRfAccountDb(factory = globalThis.indexedDB) {
  if (!factory) return Promise.reject(Error('IndexedDB is unavailable.'));
  return new Promise((resolve, reject) => {
    const request = factory.open(RF_ACCOUNT_DB, RF_ACCOUNT_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore('accounts', { keyPath: 'id' });
      db.createObjectStore('meta', { keyPath: 'id' });
      for (const [name, key] of Object.entries(scopedStores)) {
        const store = db.createObjectStore(name, { keyPath: ['accountId', key] });
        store.createIndex('byAccount', 'accountId');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onblocked = () => reject(Error('Close other tabs using a different Rhythm Forge save schema.'));
    request.onerror = () => reject(request.error || Error('The local account database could not open.'));
  });
}

export function rfAccountTransaction(db, names, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    let result, error;
    const fail = cause => { error = cause; try { tx.abort(); } catch {} };
    const timer = setTimeout(() => fail(Error('The local account operation timed out.')), 12000);
    tx.oncomplete = () => { clearTimeout(timer); resolve(result); };
    tx.onabort = () => { clearTimeout(timer); reject(error || tx.error || Error('The local account operation was interrupted.')); };
    try { operation(tx, value => { result = value; }, fail); }
    catch (cause) { fail(cause); }
  });
}

export function readRfStore(db, name, method, value) {
  if (!['accounts', 'meta'].includes(name) || !['get', 'getAll'].includes(method)) {
    return Promise.reject(Error('Invalid device-level read.'));
  }
  return rfAccountTransaction(db, [name], 'readonly', (tx, result) => {
    const request = tx.objectStore(name)[method](value);
    request.onsuccess = () => result(request.result);
  });
}

function removeAccountRecords(store, owner, cleared) {
  const request = store.index('byAccount').openKeyCursor(owner);
  request.onsuccess = () => {
    const cursor = request.result;
    if (cursor) { store.delete(cursor.primaryKey); cursor.continue(); }
    else cleared?.();
  };
}

export function scopedRfRequest(db, owner, name, mode, method, value) {
  if (!isAccountId(owner) || !Object.hasOwn(scopedStores, name)) return Promise.reject(Error('An active account is required.'));
  const stores = mode === 'readonly' ? [name] : [name, 'accounts'];
  return rfAccountTransaction(db, stores, mode, (tx, result, fail) => {
    const store = tx.objectStore(name);
    let accountEpoch=0;
    const run = () => {
      let request;
      switch (method) {
        case 'getAll': request = store.index('byAccount').getAll(owner); break;
        case 'get': request = store.get([owner, value]); break;
        case 'put': request = store.put({ ...value, accountId: owner, ...(name==='playerProfiles'?{epoch:accountEpoch}:{}) }); break;
        case 'delete': request = store.delete([owner, value]); break;
        case 'clear': removeAccountRecords(store, owner); return;
        default: fail(Error('Unknown local storage operation.')); return;
      }
      request.onsuccess = () => result(request.result);
    };
    if (mode === 'readonly') run();
    else {
      const account = tx.objectStore('accounts').get(owner);
      account.onsuccess = () => {
        if (!account.result) fail(Error('The destination account has been deleted.'));
        else {
          try {
            accountEpoch=account.result.resetEpoch||0;
            tx.objectStore('accounts').put({ ...account.result, dataRevision: accountUuid() });
            run();
          } catch (error) { fail(error); }
        }
      };
    }
  });
}

function openLegacyRfDb(factory) {
  return new Promise((resolve, reject) => {
    const request = factory.open('rhythm-forge-db');
    let missing = false;
    request.onupgradeneeded = () => { missing = true; request.transaction.abort(); };
    request.onsuccess = () => resolve(request.result);
    request.onblocked = () => reject(Error('The legacy data is currently locked by another tab.'));
    request.onerror = () => missing ? resolve(null) : reject(request.error);
  });
}

export async function readLegacyRfRecords(factory = globalThis.indexedDB) {
  const db = await openLegacyRfDb(factory);
  if (!db) return {};
  try {
    const names = legacyStores.filter(name => db.objectStoreNames.contains(name));
    if (!names.length) return {};
    return await rfAccountTransaction(db, names, 'readonly', (tx, setResult) => {
      const records = {};
      setResult(records);
      for (const name of names) {
        const request = tx.objectStore(name).getAll();
        request.onsuccess = () => { records[name] = request.result; };
      }
    });
  } finally { db.close(); }
}

export async function migrateLegacyRfAccount(db, readRecords, settings = {}) {
  const migrated = await readRfStore(db, 'meta', 'get', 'legacyMigration');
  if (migrated) return migrated.accountId;
  const records = await readRecords();
  const account = createAccountRecord('Guest', { guest: true, settings });
  return rfAccountTransaction(db, ['accounts', 'meta', 'backups', ...legacyStores], 'readwrite', (tx, result, fail) => {
    const meta = tx.objectStore('meta'), request = meta.get('legacyMigration');
    request.onsuccess = () => {
      if (request.result) { result(request.result.accountId); return; }
      try {
        tx.objectStore('accounts').add(account);
        for (const name of legacyStores) {
          const store = tx.objectStore(name);
          for (const item of records[name] || []) store.add({ ...item, accountId: account.id });
        }
        if (legacyStores.some(name => records[name]?.length)) {
          tx.objectStore('backups').add({
            id: accountUuid(), accountId: account.id, kind: 'pre-migration', createdAt: Date.now(),
            account, records,
          });
        }
        meta.add({ id: 'legacyMigration', accountId: account.id, completedAt: Date.now() });
        meta.add({ id: 'guest', accountId: account.id });
        result(account.id);
      } catch (error) { fail(error); }
    };
  });
}

export function insertRfAccount(db, account) {
  return rfAccountTransaction(db, ['accounts'], 'readwrite', (tx, result) => {
    tx.objectStore('accounts').add(account);
    result(account);
  });
}

export function updateRfAccount(db, id, patch) {
  return rfAccountTransaction(db, ['accounts'], 'readwrite', (tx, result, fail) => {
    const store = tx.objectStore('accounts'), request = store.get(id);
    request.onsuccess = () => {
      if (!request.result) { fail(Error('The local account no longer exists.')); return; }
      try {
        const changes = typeof patch === 'function' ? patch(request.result) : patch;
        const updated = { ...request.result, ...changes, settings: { ...request.result.settings, ...changes.settings }, id, createdAt: request.result.createdAt, updatedAt: Date.now(), dataRevision: accountUuid() };
        store.put(updated);
        result(updated);
      } catch (error) { fail(error); }
    };
  });
}

export function getRfGuest(db) {
  return rfAccountTransaction(db, ['accounts', 'meta'], 'readwrite', (tx, result, fail) => {
    const accounts = tx.objectStore('accounts'), meta = tx.objectStore('meta');
    const request = meta.get('guest');
    const create = () => {
      try {
        const account = createAccountRecord('Guest', { guest: true });
        accounts.add(account);
        meta.put({ id: 'guest', accountId: account.id });
        result(account);
      } catch (error) { fail(error); }
    };
    request.onsuccess = () => {
      if (!request.result) { create(); return; }
      const get = accounts.get(request.result.accountId);
      get.onsuccess = () => get.result?.guest ? result(get.result) : create();
    };
  });
}

export function deleteRfAccount(db, owner) {
  if (!isAccountId(owner)) return Promise.reject(Error('Invalid account ID.'));
  return rfAccountTransaction(db, ['accounts', ...Object.keys(scopedStores)], 'readwrite', tx => {
    tx.objectStore('accounts').delete(owner);
    for (const name of Object.keys(scopedStores)) removeAccountRecords(tx.objectStore(name), owner);
  });
}

export function duplicateRfAccount(db, source, account) {
  return rfAccountTransaction(db, ['accounts', ...legacyStores], 'readwrite', (tx, result, fail) => {
    const identities = tx.objectStore('accounts');
    const request = identities.get(source);
    request.onsuccess = () => {
      if (!request.result) { fail(Error('The source account no longer exists.')); return; }
      const base=request.result;
      const copy={
        ...account, biography:base.biography, avatar:base.avatar, avatarFrame:base.avatarFrame,
        banner:base.banner,title:base.title,privacy:base.privacy,settings:base.settings,goals:base.goals,
        seasonal:base.seasonal,deletions:base.deletions,resetEpoch:base.resetEpoch,winterEquipped:base.winterEquipped,
        ledger:(base.ledger||[]).map(row=>({...row,accountId:account.id})),
      };
      identities.add(copy);
      for (const name of legacyStores) {
        const store = tx.objectStore(name), rows = store.index('byAccount').getAll(source);
        rows.onsuccess = () => {
          for (const item of rows.result) store.add({ ...item, accountId: copy.id });
        };
      }
      result(copy);
    };
  });
}

async function pinDigest(pin, salt, secure) {
  if (!secure?.subtle) throw Error('Local PIN support requires Web Crypto.');
  const source = await secure.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const digest = await secure.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 210000 }, source, 256);
  return new Uint8Array(digest);
}

export async function createLocalPin(pin, secure = globalThis.crypto) {
  if (!/^\d{4,12}$/.test(pin)) throw Error('Use 4 to 12 digits for a local PIN.');
  if (!secure?.getRandomValues) throw Error('Local PIN support requires Web Crypto.');
  const salt = secure.getRandomValues(new Uint8Array(16));
  return { version: 1, salt, digest: await pinDigest(pin, salt, secure) };
}

export async function verifyLocalPin(pin, auth, secure = globalThis.crypto) {
  if (!auth) return true;
  if (!/^\d{4,12}$/.test(pin) || auth.version !== 1 || auth.salt?.length !== 16 || auth.digest?.length !== 32) return false;
  const digest = await pinDigest(pin, new Uint8Array(auth.salt), secure);
  let mismatch = 0;
  for (let i = 0; i < digest.length; i++) mismatch |= digest[i] ^ auth.digest[i];
  return mismatch === 0;
}

export function saveRfBestResult(db, owner, key, result) {
  return rfAccountTransaction(db, ['accounts', 'results'], 'readwrite', (tx, done, fail) => {
    const account = tx.objectStore('accounts').get(owner), store = tx.objectStore('results');
    account.onsuccess = () => {
      if (!account.result) { fail(Error('The destination account has been deleted.')); return; }
      const request = store.get([owner, key]);
      request.onsuccess = () => {
        const previous = request.result?.result;
        if (!previous || previous.score < result.score) {
          store.put({ accountId: owner, key, result, epoch:account.result.resetEpoch||0 });
          tx.objectStore('accounts').put({ ...account.result, dataRevision: accountUuid() });
          done(result);
        } else done(previous);
      };
    };
  });
}

export function readRfAccountSnapshot(db, owner) {
  return rfAccountTransaction(db, ['accounts', ...legacyStores], 'readonly', (tx, result, fail) => {
    const snapshot = { account: null, records: {} };
    result(snapshot);
    const account = tx.objectStore('accounts').get(owner);
    account.onsuccess = () => {
      if (!account.result) fail(Error('The selected account does not exist.'));
      else snapshot.account = account.result;
    };
    for (const name of legacyStores) {
      const request = tx.objectStore(name).index('byAccount').getAll(owner);
      request.onsuccess = () => { snapshot.records[name] = request.result; };
    }
  });
}

export async function commitRfAccountSnapshot(db, incoming, previous, kind = 'pre-import') {
  const owner = incoming.account.id;
  let music = incoming.records.bgmTracks;
  if (globalThis.location?.protocol === 'file:' && music?.some(track => track.blob instanceof Blob)) {
    const stored = [];
    for (const track of music) stored.push(await storeBgmTrackMedia(track));
    music = stored;
  }
  return rfAccountTransaction(db, ['accounts', 'backups', ...legacyStores], 'readwrite', (tx, result, fail) => {
    const accounts = tx.objectStore('accounts'), request = accounts.get(owner);
    request.onsuccess = () => {
      if (!!request.result !== !!previous || (previous && request.result.dataRevision !== previous.account.dataRevision)) {
        fail(Error('The local account changed after preview. Review the import again.'));
        return;
      }
      try {
        if (previous) tx.objectStore('backups').add({
          id: accountUuid(), accountId: owner, kind, createdAt: Date.now(), ...previous,
        });
        const account={...incoming.account,pin:request.result?.pin??null,
          quickSaveFile:request.result?.quickSaveFile??null,dataRevision:accountUuid()};
        accounts.put(account);
        for (const name of legacyStores) {
          const store = tx.objectStore(name);
          removeAccountRecords(store, owner, () => {
            try { for (const row of (name === 'bgmTracks' ? music : incoming.records[name]) || []) store.add({ ...row, accountId: owner }); }
            catch (error) { fail(error); }
          });
        }
        result(account);
      } catch (error) { fail(error); }
    };
  });
}

export function saveRfCheckpoint(db, snapshot, kind, label = '') {
  const accountId = snapshot.account.id;
  return rfAccountTransaction(db, ['accounts', 'backups'], 'readwrite', (tx, result, fail) => {
    const request = tx.objectStore('accounts').get(accountId);
    request.onsuccess = () => {
      if (!request.result) { fail(Error('The selected account does not exist.')); return; }
      const checkpoint = { ...snapshot, id: accountUuid(), accountId, kind, label, createdAt: Date.now() };
      tx.objectStore('backups').add(checkpoint);
      result(checkpoint);
    };
  });
}

export function commitRfPlayRecord(db, owner, record, award) {
  return rfAccountTransaction(db, ['accounts', 'plays', 'projects'], 'readwrite', (tx, result, fail) => {
    const identities = tx.objectStore('accounts'), accounts = identities.get(owner);
    const plays = tx.objectStore('plays'), history = plays.index('byAccount').getAll(owner);
    const library = tx.objectStore('projects').index('byAccount').count(owner);
    library.onsuccess = () => {
      try {
        const account = accounts.result;
        if (!account) { fail(Error('The destination account has been deleted.')); return; }
        const prior = history.result;
        if (prior.some(play => play.id === record.id)) { fail(Error('This play is already saved.')); return; }
        const next = { ...record, accountId: owner, epoch: account.resetEpoch || 0 };
        const {awards,seasonal,cleared} = award(next, prior, account.ledger || [], library.result, account);
        const updated = { ...account, seasonal, ledger: [...(account.ledger || []), ...awards], dataRevision: accountUuid() };
        plays.add(next);
        identities.put(updated);
        result({ record: next, account: updated, prior, awards, cleared });
      } catch (error) { fail(error); }
    };
  });
}

export function writeRfProject(db, owner, project, expectedRevision) {
  return rfAccountTransaction(db, ['accounts','projects'], 'readwrite', (tx, result, fail) => {
    const accounts = tx.objectStore('accounts'), account = accounts.get(owner);
    const projects = tx.objectStore('projects'), request = projects.get([owner, project.id]);
    request.onsuccess = () => {
      const old = request.result;
      const currentRevision = old?.revision ?? old?.updatedAt ?? null;
      if (!account.result || currentRevision !== expectedRevision) {
        fail(Error('The song changed in another tab or was removed. Reload the song before saving.'));
        return;
      }
      try {
        const saved = { ...project, accountId: owner };
        projects.put(saved);
        accounts.put({ ...account.result, dataRevision: accountUuid() });
        result(saved);
      } catch (error) { fail(error); }
    };
  });
}
