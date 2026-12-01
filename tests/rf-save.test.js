import assert from 'node:assert/strict';
import test from 'node:test';
import { accountUuid, createAccountRecord, createLocalPin, isAccountId, verifyLocalPin } from '../src/rf-accounts.js';
import { canonicalRfJson, decodeRfSave, encodeRfSave, inspectRfSave, RF_SAVE_LIMITS } from '../src/rf-save.js';

function documentFixture() {
  const identity = createAccountRecord('Winter player');
  return {
    manifest: {
      protocolVersion: '1.0', minimumReader: '1.0', gameVersion: '0.4.0',
      accountId: identity.id, saveId: accountUuid(), deviceId: accountUuid(), parents: [],
      revision: 1, createdAt: 1, updatedAt: 1, saveType: 'account',
      moduleVersions: { identity: 1 },
    },
    modules: { identity: { version: 1, data: { id: identity.id, username: identity.username, nickname: 'Étoile ❄' } } },
  };
}

test('canonical JSON is order independent and refuses invalid changes', () => {
  assert.equal(canonicalRfJson({ z: 1, a: [null, { y: '雪', n: -0 }] }), '{"a":[null,{"n":0,"y":"雪"}],"z":1}');
  assert.throws(() => canonicalRfJson({ a: NaN }), { code: 'STRUCTURE' });
  assert.throws(() => canonicalRfJson(JSON.parse('{"__proto__":{}}')), { code: 'STRUCTURE' });
  let nested = [];
  for (let i = 0; i <= RF_SAVE_LIMITS.depth; i++) nested = [nested];
  assert.throws(() => canonicalRfJson(nested), { code: 'LIMIT' });
});

test('binary round-trip uses the content header and preserves compatible future modules', async () => {
  const source = documentFixture();
  source.manifest.protocolVersion = '1.2';
  source.manifest.gameVersion = '0.6.0';
  source.manifest.moduleVersions.futureFeatures = 4;
  source.modules.futureFeatures = { version: 4, data: { effect: ['snow', { index: 1 }] }, newField: true };
  const file = await encodeRfSave(source);
  const renamed = new File([file], 'backup.txt', { type: 'text/plain' });
  const header = await inspectRfSave(renamed);
  assert.equal(header.encrypted, false);
  assert.equal(header.metadata.protocolVersion, '1.2');
  const decoded = await decodeRfSave(renamed);
  assert.equal(decoded.manifest.accountId, source.manifest.accountId);
  assert.deepEqual(decoded.modules, source.modules);
  assert.deepEqual((await decodeRfSave(await encodeRfSave(decoded))).modules, source.modules);
});

test('binary header rejects oversized, modified, truncated and unsupported files', async () => {
  const blob = await encodeRfSave(documentFixture());
  const raw = new Uint8Array(await blob.arrayBuffer());
  const changed = raw.slice();
  changed[0] ^= 0xff;
  await assert.rejects(decodeRfSave(changed), { code: 'FORMAT' });
  await assert.rejects(decodeRfSave(raw.subarray(0, raw.length - 1)), { code: 'INTEGRITY' });
  changed.set(raw);
  changed[8] = 9;
  await assert.rejects(decodeRfSave(changed), { code: 'COMPATIBILITY' });
  changed.set(raw);
  new DataView(changed.buffer).setUint32(20, 0xffff_ffff);
  await assert.rejects(decodeRfSave(changed), { code: 'LIMIT' });
  changed.set(raw);
  changed[raw.length - 9] ^= 0x14;
  await assert.rejects(decodeRfSave(changed), { code: 'INTEGRITY' });
});

test('AES-GCM password protection authenticates the complete header and payload', async () => {
  const source = documentFixture(), password = 'Aurora – keep it local';
  const file = await encodeRfSave(source, { password });
  const second = await encodeRfSave(source, { password });
  const header = await inspectRfSave(file), other = await inspectRfSave(second);
  assert.equal(header.encrypted, true);
  assert.notEqual(header.metadata.encryption.salt, other.metadata.encryption.salt);
  assert.notEqual(header.metadata.encryption.iv, other.metadata.encryption.iv);
  assert.deepEqual((await decodeRfSave(file, { password })).modules, source.modules);
  await assert.rejects(decodeRfSave(file), { code: 'PASSWORD' });
  await assert.rejects(decodeRfSave(file, { password: 'wrong password' }), { code: 'AUTHENTICATION' });
  const changed = new Uint8Array(await file.arrayBuffer());
  const flip = header.payloadOffset - 1;
  assert.equal(changed[flip], 125);
  // Increasing the decoded length by one keeps all limits and changes the authenticated prefix.
  new DataView(changed.buffer).setUint32(20, header.decodedLength + 1);
  await assert.rejects(decodeRfSave(changed, { password }), { code: 'AUTHENTICATION' });
  const bytes = new Uint8Array(await file.arrayBuffer());
  bytes[bytes.length - 1] ^= 0xb1;
  await assert.rejects(decodeRfSave(bytes, { password }), { code: 'AUTHENTICATION' });
  await assert.rejects(encodeRfSave(source, { password, environment: { CompressionStream, DecompressionStream } }), { code: 'CAPABILITY' });
});

test('local PIN is account-navigation data and independent from an RF save password', async () => {
  assert.equal(isAccountId(accountUuid()), true);
  assert.equal(isAccountId('guest'), false);
  const pin = await createLocalPin('120318');
  assert.equal(pin.salt.length, 16);
  assert.equal(await verifyLocalPin('120318', pin), true);
  assert.equal(await verifyLocalPin('120319', pin), false);
  assert.equal(await verifyLocalPin('', null), true);
});
