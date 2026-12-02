/**
 * NeerVahak - Lightweight Offline Radix-2 FFT & Spectral Roll Analysis
 * Zero external dependencies; inspired by MARIN RollPeriod methodology.
 */

export interface FFTPeakResult {
  dominantFreqHz: number | null;
  dominantPeriod: number | null;
  peakMagnitude: number;
  confidence: number; // 0-1 spectral peak-to-noise confidence
}

export interface RollPitchSpectrumResult {
  rollPeriod: number | null;
  rollFreqHz: number | null;
  pitchPeriod: number | null;
  pitchFreqHz: number | null;
  confidence: number;
  parametricRollRisk: boolean;
  parametricRollReason: string | null;
}

/**
 * In-place iterative Cooley-Tukey Radix-2 FFT.
 * `real` and `imag` must have equal power-of-2 lengths.
 */
export function radix2FFT(real: Float64Array, imag: Float64Array): void {
  const n = real.length;
  if (n <= 1) return;

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tr = real[i];
      real[i] = real[j];
      real[j] = tr;
      const ti = imag[i];
      imag[i] = imag[j];
      imag[j] = ti;
    }
  }

  // Butterfly stages
  for (let len = 2; len <= n; len <<= 1) {
    const halfLen = len >> 1;
    const angleStep = (-2 * Math.PI) / len;
    const wStepReal = Math.cos(angleStep);
    const wStepImag = Math.sin(angleStep);

    for (let i = 0; i < n; i += len) {
      let wReal = 1;
      let wImag = 0;
      for (let k = 0; k < halfLen; k++) {
        const evenIdx = i + k;
        const oddIdx = evenIdx + halfLen;

        const tReal = wReal * real[oddIdx] - wImag * imag[oddIdx];
        const tImag = wReal * imag[oddIdx] + wImag * real[oddIdx];

        real[oddIdx] = real[evenIdx] - tReal;
        imag[oddIdx] = imag[evenIdx] - tImag;
        real[evenIdx] += tReal;
        imag[evenIdx] += tImag;

        const nextWReal = wReal * wStepReal - wImag * wStepImag;
        wImag = wReal * wStepImag + wImag * wStepReal;
        wReal = nextWReal;
      }
    }
  }
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/**
 * Extract dominant period and spectral peak-to-noise confidence from a time-series buffer.
 */
export function extractDominantPeriodFFT(
  samples: number[],
  sampleRateHz: number = 50,
  minFreqHz: number = 0.1,
  maxFreqHz: number = 1.5
): FFTPeakResult {
  if (samples.length < 32 || sampleRateHz <= 0) {
    return { dominantFreqHz: null, dominantPeriod: null, peakMagnitude: 0, confidence: 0 };
  }

  // 1. Remove DC mean
  const mean = samples.reduce((acc, v) => acc + v, 0) / samples.length;
  const n = samples.length;

  // Zero-pad to at least 2048 for fine frequency resolution (~0.024 Hz at 50 Hz)
  const fftSize = Math.max(2048, nextPowerOf2(n));
  const real = new Float64Array(fftSize);
  const imag = new Float64Array(fftSize);

  // 2. Apply Hann window
  for (let i = 0; i < n; i++) {
    const hann = n > 1 ? 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1))) : 1;
    real[i] = (samples[i] - mean) * hann;
  }

  radix2FFT(real, imag);

  const freqRes = sampleRateHz / fftSize;
  const minBin = Math.max(1, Math.floor(minFreqHz / freqRes));
  const maxBin = Math.min(Math.floor(fftSize / 2) - 1, Math.ceil(maxFreqHz / freqRes));

  if (maxBin <= minBin) {
    return { dominantFreqHz: null, dominantPeriod: null, peakMagnitude: 0, confidence: 0 };
  }

  let peakBin = minBin;
  let peakPower = 0;
  let totalBandPower = 0;

  const powers = new Float64Array(maxBin + 2);
  for (let k = Math.max(1, minBin - 1); k <= Math.min(Math.floor(fftSize / 2) - 1, maxBin + 1); k++) {
    powers[k] = real[k] * real[k] + imag[k] * imag[k];
  }

  for (let k = minBin; k <= maxBin; k++) {
    const p = powers[k];
    totalBandPower += p;
    if (p > peakPower) {
      peakPower = p;
      peakBin = k;
    }
  }

  if (peakPower <= 1e-10 || totalBandPower <= 1e-10) {
    return { dominantFreqHz: null, dominantPeriod: null, peakMagnitude: 0, confidence: 0 };
  }

  // 3. Parabolic interpolation around peak bin for sub-bin accuracy
  let binOffset = 0;
  if (peakBin > minBin && peakBin < maxBin) {
    const alpha = Math.sqrt(powers[peakBin - 1]);
    const beta = Math.sqrt(powers[peakBin]);
    const gamma = Math.sqrt(powers[peakBin + 1]);
    const denom = alpha - 2 * beta + gamma;
    if (Math.abs(denom) > 1e-12) {
      binOffset = (0.5 * (alpha - gamma)) / denom;
      binOffset = Math.max(-0.5, Math.min(0.5, binOffset));
    }
  }

  const dominantFreqHz = (peakBin + binOffset) * freqRes;
  const dominantPeriod = dominantFreqHz > 0 ? 1 / dominantFreqHz : null;

  // 4. Spectral peak-to-noise confidence (cluster energy within ±2 bins vs band energy)
  let clusterPower = 0;
  for (let k = Math.max(minBin, peakBin - 3); k <= Math.min(maxBin, peakBin + 3); k++) {
    clusterPower += powers[k];
  }
  const noiseBins = Math.max(1, maxBin - minBin + 1 - 7);
  const noisePower = Math.max(1e-12, totalBandPower - clusterPower);
  const avgNoisePerBin = noisePower / noiseBins;
  const snr = peakPower / avgNoisePerBin;

  // Energy concentration * SNR score -> [0, 1]
  const concentration = clusterPower / totalBandPower;
  const snrScore = Math.min(1, Math.log10(1 + snr) / 2.2);
  const confidence = Math.max(0, Math.min(1, 0.55 * concentration + 0.45 * snrScore));

  return {
    dominantFreqHz,
    dominantPeriod,
    peakMagnitude: Math.sqrt(peakPower),
    confidence,
  };
}

/**
 * Analyze roll & pitch buffers together for dominant periods and parametric/synchronous roll risk.
 */
export function analyzeRollAndPitchSpectrum(
  rollSamples: number[],
  pitchSamples: number[] = [],
  sampleRateHz: number = 50,
  waveEncounterPeriod?: number
): RollPitchSpectrumResult {
  const roll = extractDominantPeriodFFT(rollSamples, sampleRateHz, 0.1, 1.5);
  const pitch =
    pitchSamples.length >= 32
      ? extractDominantPeriodFFT(pitchSamples, sampleRateHz, 0.15, 2.0)
      : { dominantFreqHz: null, dominantPeriod: null, peakMagnitude: 0, confidence: 0 };

  let parametricRollRisk = false;
  let parametricRollReason: string | null = null;

  if (roll.dominantPeriod && roll.confidence > 0.35) {
    // Check T_roll ≈ 2 * T_pitch (classical 2:1 parametric roll resonance)
    if (pitch.dominantPeriod && pitch.confidence > 0.35) {
      const ratio = roll.dominantPeriod / pitch.dominantPeriod;
      if (ratio >= 1.75 && ratio <= 2.25) {
        parametricRollRisk = true;
        parametricRollReason = `Parametric roll risk: T_roll (${roll.dominantPeriod.toFixed(2)}s) ≈ 2 × T_pitch (${pitch.dominantPeriod.toFixed(2)}s)`;
      } else if (Math.abs(roll.dominantPeriod - pitch.dominantPeriod) / pitch.dominantPeriod <= 0.12) {
        parametricRollRisk = true;
        parametricRollReason = `Synchronous roll-pitch coupling: T_roll (${roll.dominantPeriod.toFixed(2)}s) ≈ T_pitch (${pitch.dominantPeriod.toFixed(2)}s)`;
      }
    }

    // Check against wave encounter period if known
    if (!parametricRollRisk && waveEncounterPeriod && waveEncounterPeriod > 0) {
      if (Math.abs(roll.dominantPeriod - waveEncounterPeriod) / waveEncounterPeriod <= 0.15) {
        parametricRollRisk = true;
        parametricRollReason = `Synchronous roll risk: T_roll (${roll.dominantPeriod.toFixed(2)}s) matches wave encounter period (${waveEncounterPeriod.toFixed(2)}s)`;
      } else if (Math.abs(roll.dominantPeriod - 2 * waveEncounterPeriod) / (2 * waveEncounterPeriod) <= 0.15) {
        parametricRollRisk = true;
        parametricRollReason = `Parametric roll risk: T_roll (${roll.dominantPeriod.toFixed(2)}s) ≈ 2 × wave encounter period (${waveEncounterPeriod.toFixed(2)}s)`;
      }
    }
  }

  return {
    rollPeriod: roll.dominantPeriod,
    rollFreqHz: roll.dominantFreqHz,
    pitchPeriod: pitch.confidence > 0.25 ? pitch.dominantPeriod : null,
    pitchFreqHz: pitch.confidence > 0.25 ? pitch.dominantFreqHz : null,
    confidence: roll.confidence,
    parametricRollRisk,
    parametricRollReason,
  };
}
