import { generateAllDifficulties, generateChart } from './core.js';
import { generateAllSmart, generateSmart } from './smartgen.js';
import { generateAllRfV2, generateRfV2 } from './rfgen-v2.js';

let current = null;
export const cancelGeneration = () => current?.(Object.assign(Error('Generation cancelled.'), { cancelled: true }));

function viaWorker(job, signal) {
  cancelGeneration();
  return new Promise((resolve, reject) => {
    let worker;
    const done = (error, result) => {
      signal?.removeEventListener('abort', abort);
      worker?.terminate();
      if (current === done) current = null;
      if (error) reject(error);
      else resolve(result);
    };
    const abort = () => done(signal.reason || Error('Generation cancelled.'));
    try {
      worker = new Worker(new URL('./gen-worker.js', import.meta.url), { type: 'module' });
      current = done;
      signal?.addEventListener('abort', abort, { once: true });
      worker.onmessage = ({ data }) => done(data.error ? Error(data.error) : null, data.result);
      worker.onerror = event => done(Object.assign(Error(event.message || 'Worker failed.'), { noWorker: true }));
      worker.onmessageerror = () => done(Error('The generation worker returned unreadable data.'));
      worker.postMessage(job);
    } catch (error) {
      done(Object.assign(error, { noWorker: true }));
    }
  });
}

async function run(job, local, { signal, beforeMainThread } = {}) {
  signal?.throwIfAborted();
  if (typeof Worker !== 'undefined') {
    try { return await viaWorker(job, signal); }
    catch (error) { if (!error.noWorker) throw error; }
  }
  if (beforeMainThread) await beforeMainThread();
  signal?.throwIfAborted();
  return local();
}

export const generateAllSmartAsync = (analysis, title, seed, opts = {}) => run(
  { kind: 'all', analysis, title, seed, opts }, () => generateAllSmart(analysis, title, seed, opts),
);
export const generateSmartAsync = (analysis, title, opts = {}) => run(
  { kind: 'one', analysis, title, opts }, () => generateSmart(analysis, title, opts),
);
export const generateAllRfV2Async = (analysis, title, seed, opts = {}, execution) => run(
  { kind: 'all', analysis, title, seed, opts, engine: 'v2' }, () => generateAllRfV2(analysis, title, seed, opts), execution,
);
export const generateRfV2Async = (analysis, title, opts = {}, execution) => run(
  { kind: 'one', analysis, title, opts, engine: 'v2' }, () => generateRfV2(analysis, title, opts), execution,
);
export const generateV1Async = (analysis, title, opts, execution) => {
  const kind = opts.difficulty ? 'one' : 'all';
  return run(
    { kind, analysis, title, seed: opts.seed, opts, engine: 'v1' },
    () => kind === 'one' ? generateChart(analysis, title, opts) : generateAllDifficulties(analysis, title, opts.seed, opts),
    execution,
  );
};
