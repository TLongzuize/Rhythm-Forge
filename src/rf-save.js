import { isAccountId } from './rf-accounts.js';

export const RF_SAVE_FORMAT = 'RF-USP';
export const RF_SAVE_PROTOCOL = '1.0';
export const RF_SAVE_CONTAINER = 1;
export const RF_SAVE_LIMITS = Object.freeze({
  metadata: 16 * 1024,
  stored: 64 * 1024 * 1024,
  decoded: 96 * 1024 * 1024,
  ratio: 512,
  modules: 64,
  depth: 48,
  entries: 4_000_000,
});
const rfSaveMagic = Uint8Array.of(0x52, 0x46, 0x53, 0x50, 0x0d, 0x0a, 0x1a, 0x0a);
const RF_SAVE_HEADER = 24;
const RF_SAVE_GCM = 1;
const RF_SAVE_PBKDF2 = 600_000;
const rfSaveEncoder = new TextEncoder();
const rfSaveDecoder = new TextDecoder('utf-8', { fatal: true });

export class RfSaveError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = 'RfSaveError';
    this.code = code;
  }
}

function rejectRfSave(code, message, cause) {
  throw new RfSaveError(code, message, cause ? { cause } : undefined);
}

export function canonicalRfJson(value) {
  let budget = RF_SAVE_LIMITS.entries;
  function encode(item, depth) {
    if (depth > RF_SAVE_LIMITS.depth || --budget < 0) rejectRfSave('LIMIT', 'The save contains too many nested values.');
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return JSON.stringify(item);
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) rejectRfSave('STRUCTURE', 'A save number is outside the supported range.');
      return JSON.stringify(item);
    }
    if (Array.isArray(item)) {
      const entries = [];
      for (const value of item) entries.push(encode(value, depth + 1));
      return '[' + entries.join(',') + ']';
    }
    if (item && (Object.getPrototypeOf(item) === Object.prototype || Object.getPrototypeOf(item) === null)) {
      const entries = [];
      for (const key of Object.keys(item).sort()) {
        if (key.length > 256 || ['__proto__', 'prototype', 'constructor'].includes(key)) {
          rejectRfSave('STRUCTURE', 'An object in the save has an unsupported property name.');
        }
        entries.push(JSON.stringify(key) + ':' + encode(item[key], depth + 1));
      }
      return '{' + entries.join(',') + '}';
    }
    rejectRfSave('STRUCTURE', 'The save contains a value outside the RF-USP JSON data model.');
  }
  return encode(value, 0);
}

function parseRfJson(bytes) {
  try { return JSON.parse(rfSaveDecoder.decode(bytes)); }
  catch (error) { rejectRfSave('STRUCTURE', 'The save contains invalid UTF-8 or JSON.', error); }
}

export const rfHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
function unhexRf(value, length) {
  if (typeof value !== 'string' || value.length !== 2 * length || !/^[0-9a-f]+$/.test(value)) {
    rejectRfSave('STRUCTURE', 'The save has invalid cryptography metadata.');
  }
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) bytes[i] = Number.parseInt(value.slice(2 * i, 2 * i + 2), 16);
  return bytes;
}

export function rfSaveCapabilities(environment = globalThis) {
  return {
    integrity: !!environment.crypto?.subtle,
    encryption: !!(environment.crypto?.subtle && environment.crypto?.getRandomValues),
    compression: typeof environment.CompressionStream === 'function' && typeof environment.DecompressionStream === 'function',
  };
}

export async function rfSha256(data, secure = globalThis.crypto) {
  if (!secure?.subtle) rejectRfSave('CAPABILITY', 'SHA-256 needs a browser that supports Web Crypto.');
  const bytes = typeof data === 'string' ? rfSaveEncoder.encode(data) : data;
  return rfHex(new Uint8Array(await secure.subtle.digest('SHA-256', bytes)));
}

function concatRfBytes(chunks, length = chunks.reduce((sum, bytes) => sum + bytes.length, 0)) {
  const output = new Uint8Array(length);
  let offset = 0;
  for (const bytes of chunks) { output.set(bytes, offset); offset += bytes.length; }
  return output;
}

async function rfTransform(bytes, stream, maximum, signal, maximumRatio = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const abort = () => { void reader.cancel(signal.reason).catch(() => {}); };
  signal?.addEventListener('abort', abort, { once: true });
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      length += value.length;
      if (length > maximum || length > bytes.length * maximumRatio) {
        await reader.cancel();
        rejectRfSave('LIMIT', 'The save exceeds its decompression budget.');
      }
      chunks.push(value);
    }
  } finally {
    signal?.removeEventListener('abort', abort);
    reader.releaseLock();
  }
  return concatRfBytes(chunks, length);
}

function checkRfCompatibility(protocolVersion, minimumReader) {
  const versions = [protocolVersion, minimumReader].map(value => {
    const match = typeof value === 'string' ? /^(\d{1,3})\.(\d{1,3})$/.exec(value) : null;
    if (!match) rejectRfSave('STRUCTURE', 'The save contains an invalid protocol version.');
    return [Number(match[1]), Number(match[2])];
  });
  if (versions[0][0] !== 1 || versions[1][0] !== 1 || versions[1][1] > 0) {
    rejectRfSave('COMPATIBILITY', 'This RF-USP format needs a compatible version of Rhythm Forge.');
  }
}

function rfMetadataShape(metadata, encrypted) {
  if (!metadata || metadata.format !== RF_SAVE_FORMAT || metadata.compression !== 'gzip' ||
      encrypted !== (metadata.encryption != null)) {
    rejectRfSave('STRUCTURE', 'The save metadata does not match the binary header.');
  }
  checkRfCompatibility(metadata.protocolVersion, metadata.minimumReader);
  if (!encrypted) {
    if (!/^[0-9a-f]{64}$/.test(metadata.payloadDigest)) rejectRfSave('STRUCTURE', 'The save lacks a stored-payload digest.');
    return;
  }
  const crypto = metadata.encryption;
  if (crypto.version !== 1 || crypto.algorithm !== 'AES-256-GCM' || crypto.kdf !== 'PBKDF2-SHA-256') {
    rejectRfSave('COMPATIBILITY', 'This encrypted save needs a compatible version of Rhythm Forge.');
  }
  if (!Number.isInteger(crypto.iterations) || crypto.iterations < 250_000 || crypto.iterations > 1_000_000) {
    rejectRfSave('LIMIT', 'The save password-derivation parameters exceed the permitted range.');
  }
  unhexRf(crypto.salt, 16);
  unhexRf(crypto.iv, 12);
}

function rfManifestShape(manifest, modules, metadata) {
  if (!manifest || manifest.format !== RF_SAVE_FORMAT || manifest.container !== RF_SAVE_CONTAINER ||
      !isAccountId(manifest.accountId) || !isAccountId(manifest.saveId) || !isAccountId(manifest.deviceId) ||
      !Array.isArray(manifest.parents) || manifest.parents.length > 16 || manifest.parents.some(id => !isAccountId(id)) ||
      !['account', 'full'].includes(manifest.saveType) ||
      !Number.isSafeInteger(manifest.revision) || manifest.revision < 1 ||
      !Number.isSafeInteger(manifest.createdAt) || manifest.createdAt < 0 ||
      !Number.isSafeInteger(manifest.updatedAt) || manifest.updatedAt < manifest.createdAt ||
      typeof manifest.gameVersion !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}(?:[-+][a-zA-Z0-9.-]{1,32})?$/.test(manifest.gameVersion) ||
      !modules || Array.isArray(modules) || typeof modules !== 'object' || Object.keys(modules).length > RF_SAVE_LIMITS.modules ||
      !manifest.moduleVersions || Array.isArray(manifest.moduleVersions) || typeof manifest.moduleVersions !== 'object' ||
      Object.keys(manifest.moduleVersions).length !== Object.keys(modules).length) {
    rejectRfSave('STRUCTURE', 'The account, manifest or module index is malformed.');
  }
  if (manifest.protocolVersion !== metadata.protocolVersion || manifest.minimumReader !== metadata.minimumReader ||
      manifest.compression !== metadata.compression || canonicalRfJson(manifest.encryption ?? null) !== canonicalRfJson(metadata.encryption)) {
    rejectRfSave('INTEGRITY', 'The manifest and binary metadata disagree.');
  }
  for (const [name, module] of Object.entries(modules)) {
    if (!/^[a-z][a-zA-Z0-9._-]{0,79}$/.test(name) || !module || Array.isArray(module) ||
        !Number.isSafeInteger(module.version) || module.version < 1 || module.version > 65_535 ||
        !Object.hasOwn(module, 'data') || manifest.moduleVersions[name] !== module.version) {
      rejectRfSave('STRUCTURE', 'A save module has an invalid or mismatched version.');
    }
  }
}

async function deriveRfSaveKey(password, params, secure) {
  if (!secure?.subtle) rejectRfSave('CAPABILITY', 'Save encryption needs a browser that supports Web Crypto.');
  if (typeof password !== 'string' || password.length < 1 || password.length > 1024) {
    rejectRfSave('PASSWORD', 'Enter the save password.');
  }
  const base = await secure.subtle.importKey('raw', rfSaveEncoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return secure.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: params.iterations, salt: unhexRf(params.salt, 16) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

function rfPrefix(cryptoParams, metaBytes, stored, decoded) {
  const header = new Uint8Array(RF_SAVE_HEADER);
  header.set(rfSaveMagic);
  const view = new DataView(header.buffer);
  view.setUint8(8, RF_SAVE_CONTAINER);
  view.setUint8(9, cryptoParams ? RF_SAVE_GCM : 0);
  view.setUint32(12, metaBytes.length);
  view.setUint32(16, stored);
  view.setUint32(20, decoded);
  return concatRfBytes([header, metaBytes]);
}

export async function encodeRfSave(doc, { password, signal, environment = globalThis } = {}) {
  signal?.throwIfAborted();
  const caps = rfSaveCapabilities(environment);
  if (!caps.integrity || !caps.compression || (password !== undefined && !caps.encryption)) {
    rejectRfSave('CAPABILITY', 'The selected save needs browser compression and cryptography support.');
  }
  const secure = environment.crypto;
  const encryption = password === undefined ? null : {
    version: 1, algorithm: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iterations: RF_SAVE_PBKDF2,
    salt: rfHex(secure.getRandomValues(new Uint8Array(16))), iv: rfHex(secure.getRandomValues(new Uint8Array(12))),
  };
  const metadata = {
    format: RF_SAVE_FORMAT, protocolVersion: doc.manifest.protocolVersion, minimumReader: doc.manifest.minimumReader,
    compression: 'gzip', encryption,
  };
  const manifest = { ...doc.manifest, format: RF_SAVE_FORMAT, container: RF_SAVE_CONTAINER, compression: 'gzip', encryption };
  delete manifest.checksum;
  rfManifestShape(manifest, doc.modules, metadata);
  const core = { manifest, modules: doc.modules };
  const checksum = await rfSha256(canonicalRfJson(core), secure);
  signal?.throwIfAborted();
  const payload = rfSaveEncoder.encode(canonicalRfJson({ manifest: { ...manifest, checksum }, modules: doc.modules }));
  if (payload.length > RF_SAVE_LIMITS.decoded) rejectRfSave('LIMIT', 'The save exceeds the decoded payload limit.');
  let stored = await rfTransform(payload, new environment.CompressionStream('gzip'), RF_SAVE_LIMITS.stored, signal);
  if (payload.length > stored.length * RF_SAVE_LIMITS.ratio) rejectRfSave('LIMIT', 'The save exceeds the permitted compression ratio.');
  const length = stored.length + (encryption ? 16 : 0);
  if (length > RF_SAVE_LIMITS.stored) rejectRfSave('LIMIT', 'The save exceeds the stored payload limit.');
  if (!encryption) metadata.payloadDigest = await rfSha256(stored, secure);
  rfMetadataShape(metadata, !!encryption);
  const prefix = rfPrefix(encryption, rfSaveEncoder.encode(canonicalRfJson(metadata)), length, payload.length);
  if (encryption) {
    const key = await deriveRfSaveKey(password, encryption, secure);
    signal?.throwIfAborted();
    stored = new Uint8Array(await secure.subtle.encrypt(
      { name: 'AES-GCM', iv: unhexRf(encryption.iv, 12), additionalData: prefix, tagLength: 128 },
      key, stored,
    ));
  }
  signal?.throwIfAborted();
  return new Blob([prefix, stored], { type: 'application/vnd.rhythm-forge.save' });
}

export async function inspectRfSave(input) {
  const size = input?.size ?? input?.byteLength;
  if (!Number.isSafeInteger(size) || size < RF_SAVE_HEADER ||
      size > RF_SAVE_HEADER + RF_SAVE_LIMITS.metadata + RF_SAVE_LIMITS.stored) {
    rejectRfSave('LIMIT', 'The file size is outside the RF-USP bounds.');
  }
  const read = async (start, end) => input instanceof Blob
    ? new Uint8Array(await input.slice(start, end).arrayBuffer())
    : new Uint8Array(input.buffer ?? input, (input.byteOffset ?? 0) + start, end - start);
  const header = await read(0, RF_SAVE_HEADER);
  if (rfSaveMagic.some((byte, index) => header[index] !== byte)) rejectRfSave('FORMAT', 'This file is not an RF binary save.');
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
  const flags = view.getUint8(9);
  if (view.getUint8(8) !== RF_SAVE_CONTAINER || flags & ~RF_SAVE_GCM || view.getUint16(10) !== 0) {
    rejectRfSave('COMPATIBILITY', 'This RF binary container needs a compatible version of Rhythm Forge.');
  }
  const metadataLength = view.getUint32(12), storedLength = view.getUint32(16), decodedLength = view.getUint32(20);
  const encrypted = !!(flags & RF_SAVE_GCM);
  if (!metadataLength || metadataLength > RF_SAVE_LIMITS.metadata || !decodedLength || decodedLength > RF_SAVE_LIMITS.decoded ||
      storedLength < (encrypted ? 36 : 20) || storedLength > RF_SAVE_LIMITS.stored ||
      decodedLength > (storedLength - (encrypted ? 16 : 0)) * RF_SAVE_LIMITS.ratio) {
    rejectRfSave('LIMIT', 'The save header contains lengths outside the permitted resource limits.');
  }
  const payloadOffset = RF_SAVE_HEADER + metadataLength;
  if (payloadOffset + storedLength !== size) rejectRfSave('INTEGRITY', 'The save is truncated or contains trailing bytes.');
  const prefix = await read(0, payloadOffset);
  const metadata = parseRfJson(prefix.subarray(RF_SAVE_HEADER));
  rfMetadataShape(metadata, encrypted);
  return { encrypted, metadata, prefix, payloadOffset, storedLength, decodedLength, read };
}

export async function decodeRfSave(input, { password, signal, environment = globalThis } = {}) {
  signal?.throwIfAborted();
  const header = await inspectRfSave(input);
  const caps = rfSaveCapabilities(environment);
  if (!caps.integrity || !caps.compression || (header.encrypted && !caps.encryption)) {
    rejectRfSave('CAPABILITY', 'This save needs browser compression and cryptography support.');
  }
  if (header.encrypted && !password) rejectRfSave('PASSWORD', 'Enter the password to authenticate this save.');
  const secure = environment.crypto;
  let packed = await header.read(header.payloadOffset, header.payloadOffset + header.storedLength);
  signal?.throwIfAborted();
  if (header.encrypted) {
    const params = header.metadata.encryption;
    const key = await deriveRfSaveKey(password, params, secure);
    signal?.throwIfAborted();
    try {
      packed = new Uint8Array(await secure.subtle.decrypt(
        { name: 'AES-GCM', iv: unhexRf(params.iv, 12), additionalData: header.prefix, tagLength: 128 },
        key, packed,
      ));
    } catch (error) { rejectRfSave('AUTHENTICATION', 'The password or encrypted file authentication does not match.', error); }
  }
  else if (await rfSha256(packed, secure) !== header.metadata.payloadDigest) {
    rejectRfSave('INTEGRITY', 'The stored payload failed integrity checks.');
  }
  let extracted;
  try {
    extracted = await rfTransform(
      packed, new environment.DecompressionStream('gzip'), header.decodedLength, signal, RF_SAVE_LIMITS.ratio,
    );
  } catch (error) {
    if (signal?.aborted || error instanceof RfSaveError) throw error;
    rejectRfSave('INTEGRITY', 'The compressed payload failed integrity checks.', error);
  }
  if (extracted.length !== header.decodedLength) rejectRfSave('INTEGRITY', 'The decoded payload length does not match the header.');
  const document = parseRfJson(extracted);
  if (!document?.manifest?.checksum || !/^[0-9a-f]{64}$/.test(document.manifest.checksum) || !document.modules) {
    rejectRfSave('STRUCTURE', 'The save lacks the required checksum or module index.');
  }
  const { checksum, ...manifest } = document.manifest;
  const computed = await rfSha256(canonicalRfJson({ manifest, modules: document.modules }), secure);
  if (computed !== checksum) rejectRfSave('INTEGRITY', 'The save checksum failed. The account data was left untouched.');
  rfManifestShape(manifest, document.modules, header.metadata);
  return document;
}
