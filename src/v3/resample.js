// One sample grid for gapless MP3 imports. The worker receives mono PCM.
// Playback always uses the unfiltered source. Only analysis runs this filter.
function besselI0(x) {
  let sum = 1,
    term = 1;
  for (let k = 1; k <= 20; k++) {
    term *= (x * x) / (4 * k * k);
    sum += term;
  }
  return sum;
}

function kernel(rate) {
  // Symmetric, centered Kaiser-windowed sinc. 48 kHz -> 22.05 kHz
  // repeats at exactly 147 fractional phases. 44.1 kHz takes just one.
  const phases = rate === 44100 ? 1 : 147;
  const low = 0.97 * (22050 / rate);
  const radius = Math.ceil(16 / low),
    width = 2 * radius;
  const taps = new Float64Array(phases * width);
  for (let phase = 0; phase < phases; phase++) {
    let sum = 0;
    const start = phase * width;
    for (let j = 0; j < width; j++) {
      const d = j - radius + 1 - phase / phases;
      const x = Math.PI * d * low;
      const win = besselI0(9 * Math.sqrt(Math.max(0, 1 - (d * d) / (radius * radius))));
      const value = (x ? Math.sin(x) / x : 1) * win;
      taps[start + j] = value;
      sum += value;
    }
    for (let j = 0; j < width; j++) taps[start + j] *= 1 / sum;
  }
  return { taps, width, radius, phases };
}

export function resampleV3(samples, rate) {
  if (!samples.length || ![44100, 48000].includes(rate)) throw Error('Invalid V3 native audio.');
  const { taps, width, radius, phases } = kernel(rate);
  const n = samples.length;
  const out = new Float32Array(Math.ceil((n * 22050) / rate));
  for (let i = 0; i < out.length; i++) {
    const center = Math.floor((i * rate) / 22050);
    const first = center - radius + 1;
    const index = ((i * (rate / 150)) % phases) * width;
    let sum = 0;
    if (first >= 0 && first + width <= n) {
      for (let j = 0; j < width; j++) sum += samples[first + j] * taps[index + j];
    } else {
      // Mirror the boundary to avoid inventing a start or end transient.
      for (let j = 0; j < width; j++) {
        const k = Math.abs(first + j);
        sum += samples[k < n ? k : Math.max(0, 2 * n - 2 - k)] * taps[index + j];
      }
    }
    out[i] = sum;
  }
  return out;
}

// A sustained bass line can dominate three-band energy yet say little
// about the next strike. Ease only the low end on the analysis copy.
export function analyzeMp3Signal(samples, rate) {
  const out = resampleV3(samples, rate);
  const alpha = 1 - Math.exp((-2 * Math.PI * 140) / 22050);
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    low += alpha * (out[i] - low);
    out[i] -= 0.55 * low;
  }
  return out;
}
