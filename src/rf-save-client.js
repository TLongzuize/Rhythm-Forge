import { decodeRfSave, encodeRfSave, RfSaveError } from './rf-save.js';
import { buildRfAccountSave, validateRfAccountSave } from './rf-save-data.js';

export async function runRfSaveTask(action, input, options, signal) {
  signal?.throwIfAborted();
  const runLocally = async () => {
    const local = { ...options, signal };
    return action === 'export'
      ? encodeRfSave(await buildRfAccountSave(input, local), local)
      : validateRfAccountSave(await decodeRfSave(input, local), local);
  };
  let worker;
  try { worker = new Worker(new URL('./rf-save-worker.js', import.meta.url), { type: 'module' }); } catch {}
  if (!worker) return runLocally();

  return new Promise((resolve, reject) => {
    let started = false, finished = false;
    const cleanup = () => {
      if (finished) return false;
      finished = true;
      clearTimeout(startupTimer);
      worker.terminate();
      signal?.removeEventListener('abort', abort);
      return true;
    };
    const finish = (error, value) => {
      if (!cleanup()) return;
      if (error) reject(error);
      else resolve(value);
    };
    const failedWorker = () => {
      // Some file:// browsers construct a blob Worker and refuse to run it
      // asynchronously. Retry the same bounded cryptographic operation locally.
      if (started) finish(Error('The save worker stopped during processing.'));
      else if (cleanup()) runLocally().then(resolve, reject);
    };
    const startupTimer = setTimeout(failedWorker, 4000);
    const abort = () => finish(signal.reason || Error('The save operation was cancelled.'));
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        clearTimeout(startupTimer);
        try { worker.postMessage({ action, input, options }); started = true; }
        catch { failedWorker(); }
        return;
      }
      finish(data.error ? new RfSaveError(data.code, data.error) : null, data.value);
    };
    worker.onerror = event => { event.preventDefault?.(); failedWorker(); };
    worker.onmessageerror = () => finish(Error('The save worker returned unreadable data.'));
  });
}
