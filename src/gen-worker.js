import { generateAllDifficulties, generateChart } from './core.js';
import { generateAllSmart, generateSmart } from './smartgen.js';
import { generateAllRfV2, generateRfV2 } from './rfgen-v2.js';

const generators = {
  v1: [generateAllDifficulties, generateChart],
  v2: [generateAllRfV2, generateRfV2],
  smart: [generateAllSmart, generateSmart],
};

self.onmessage = ({ data: job }) => {
  try {
    const [all, one] = generators[job.engine] || generators.smart;
    const result = job.kind === 'all'
      ? all(job.analysis, job.title, job.seed, job.opts)
      : one(job.analysis, job.title, job.opts);
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Generation failed.' });
  }
};
