import assert from 'node:assert/strict';
import test from 'node:test';
import { checkGenerationDestination, createGenerationManager } from '../src/generation-manager.js';

const settle = () => new Promise(resolve => setImmediate(resolve));
const pending = () => {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { release, promise };
};
const input = (projectId, accountId = 'one') => ({
  projectId, accountId, projectRevision: 'r1', options: { seed: 1 },
});

test('jobs use captured, account-scoped options and serialize computation', async () => {
  const gate = pending(), started = [], saved = [];
  let id = 0;
  const manager = createGenerationManager({
    createId: () => String(++id),
    execute: async snapshot => {
      started.push(snapshot.projectId);
      if (snapshot.projectId === 'A') await gate.promise;
      return snapshot.options.seed;
    },
    commit: async (snapshot, result) => saved.push([snapshot.accountId, snapshot.projectId, result]),
    onChange() {},
  });
  const source = input('A');
  const a = manager.enqueue(source);
  source.projectId = 'C';
  source.options.seed = 999;
  const b = manager.enqueue(input('B', 'two'));
  assert.deepEqual(started, ['A']);
  assert.equal(b.status, 'queued');
  assert.deepEqual(manager.list('two'), [b]);
  assert.equal(manager.cancel(a.id, 'two'), false);
  gate.release();
  await settle();
  assert.deepEqual(saved, [['one', 'A', 1], ['two', 'B', 1]]);
  assert.equal(a.status, 'completed');
  assert.equal(b.status, 'completed');
});

test('cancelled late results cannot commit and retry preserves the original destination', async () => {
  const gate = pending(), saved = [];
  let id = 0;
  const manager = createGenerationManager({
    createId: () => String(++id),
    execute: () => gate.promise,
    commit: async snapshot => saved.push(snapshot.projectId),
    onChange() {},
  });
  const a = manager.enqueue(input('A'));
  assert.equal(manager.cancel(a.id, 'one'), true);
  gate.release('late result');
  await settle();
  assert.equal(a.status, 'cancelled');
  assert.deepEqual(saved, []);
  assert.equal(manager.retry(a.id, 'two'), null);
  const retry = manager.retry(a.id, 'one');
  await settle();
  assert.equal(retry.status, 'completed');
  assert.deepEqual(saved, ['A']);
});

test('deleted, revised or wrong-owner destinations fail their save guard', () => {
  const snapshot = input('A');
  const project = { id: 'A', accountId: 'one', revision: 'r1' };
  assert.doesNotThrow(() => checkGenerationDestination(project, snapshot));
  for (const changed of [null, { ...project, revision: 'r2' }, { ...project, accountId: 'two' }]) {
    assert.throws(() => checkGenerationDestination(changed, snapshot), /changed or was deleted/);
  }
});
