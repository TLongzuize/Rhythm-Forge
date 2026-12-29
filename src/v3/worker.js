import { analyzeMp3Signal } from './resample.js';
import { analyzeV3 } from './timeline.js';
import { validateChart } from '../core.js';
import { generateV3Set } from './engine.js';

self.onmessage = ({ data }) => {
  try {
    const progress = (value) => self.postMessage({ progress: value });
    let analysis = data.analysis;
    if (!analysis) {
      let samples = new Float32Array(data.samples), rate = data.sampleRate;
      if (data.region) {
        progress(12);
        const { start, length } = data.region;
        samples = analyzeMp3Signal(samples.subarray(start, start + length), rate);
        rate = 22050;
      }
      analysis = analyzeV3(samples, rate, fraction => progress(20 + 55 * fraction), undefined, { ownsSamples:true });
      if (data.region) analysis.audioClock = data.audioClock;
    }
    progress(78);
    const opts = { ...data.opts };
    // Older clients may send an effort preference. The application worker
    // always uses the current automatic policy.
    delete opts.effort;
    const results = generateV3Set(analysis, data.title, opts, (fraction) =>
      progress(78 + 21 * fraction)
    );
    for (const { chart, diagnostics } of results) {
      if (analysis.audioClock) chart.generator.audioClock = analysis.audioClock;
      if (!chart.notes.length) {
        throw Error(`V3 detected no playable notes for ${chart.metadata.difficulty}. Check for silent audio or choose a song with clearer attacks. Existing charts are preserved.`);
      }
      const validation = validateChart(chart);
      if (!validation.valid) throw Error(validation.errors[0].message);
      if (diagnostics.report.counts.collisions) throw Error('V3 produced a lane collision.');
      if (diagnostics.report.counts.releaseConflicts) throw Error('V3 produced a press too close to a hold release.');
    }
    self.postMessage({ results, analysis: data.analysis ? undefined : analysis });
  } catch (error) {
    self.postMessage({ error: error.message || 'V3 generation failed.' });
  }
};
