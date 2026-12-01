import { decodeRfSave, encodeRfSave } from './rf-save.js';
import { buildRfAccountSave, validateRfAccountSave } from './rf-save-data.js';

self.onmessage = async ({ data }) => {
  try {
    const { action, input, options } = data;
    const value = action === 'export'
      ? await encodeRfSave(await buildRfAccountSave(input, options), options)
      : await validateRfAccountSave(await decodeRfSave(input, options));
    self.postMessage({ value });
  } catch (error) {
    self.postMessage({ error: error.message || 'The save operation failed.', code: error.code });
  }
};

self.postMessage({ ready: true });
