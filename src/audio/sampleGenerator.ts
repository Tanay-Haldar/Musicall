import type { SamplePreset } from '../types';

const SAMPLE_RATE = 22050;
const cachedUrls = new Map<SamplePreset, string>();

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function generateSamples(preset: SamplePreset, durationSec: number): Float32Array {
  const totalSamples = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  // Musical chord progressions (Hz)
  const chords =
    preset === 'lofi-rhodes'
      ? [
          [220.0, 261.63, 329.63, 392.0], // Am7
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 349.23], // G6
          [164.81, 196.0, 246.94, 293.66], // Em7
        ]
      : preset === 'deep-drift'
        ? [
            [110.0, 164.81, 220.0, 246.94],
            [98.0, 146.83, 196.0, 246.94],
            [87.31, 130.81, 174.61, 220.0],
            [110.0, 164.81, 220.0, 261.63],
          ]
        : [
            [196.0, 246.94, 293.66, 369.99], // Gmaj7
            [164.81, 196.0, 246.94, 293.66], // Em7
            [130.81, 164.81, 196.0, 246.94], // Cmaj7
            [146.83, 220.0, 261.63, 329.63], // D9sus4
          ];

  const barLengthSec = 6;
  let noiseState = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barLengthSec) % chords.length;
    const barTime = t % barLengthSec;
    const chord = chords[barIdx];

    // Smooth crossfade envelope across each bar
    const fadeIn = Math.min(1, barTime / 0.45);
    const fadeOut = Math.min(1, (barLengthSec - barTime) / 0.55);
    const barEnv = fadeIn * fadeOut;

    let sample = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      const shimmer = 1 + 0.0018 * Math.sin(2 * Math.PI * 0.45 * t + n);
      const tone = Math.sin(2 * Math.PI * freq * shimmer * t);
      const harmonic = 0.22 * Math.sin(2 * Math.PI * freq * 2 * t);
      sample += (tone + harmonic) * (0.14 / chord.length);
    }

    if (preset === 'lofi-rhodes') {
      // Gentle rhythmic pulse every 1.5s
      const beatTime = t % 1.5;
      const pluck = Math.exp(-beatTime * 2.4);
      sample *= 0.65 + 0.55 * pluck;
    }

    if (preset === 'midnight-rain') {
      // Soft filtered pink-ish rain texture
      const white = Math.random() * 2 - 1;
      noiseState = noiseState * 0.96 + white * 0.04;
      sample += noiseState * 0.16;
    }

    // Master fade at track boundaries for clean looping
    const masterFade = Math.min(1, t / 0.6, (durationSec - t) / 0.8);
    out[i] = sample * barEnv * masterFade * 0.9;
  }

  return out;
}

export function getSampleTrackUrl(preset: SamplePreset, durationSec: number): string {
  const existing = cachedUrls.get(preset);
  if (existing) return existing;
  const samples = generateSamples(preset, durationSec);
  const blob = encodeWav(samples, SAMPLE_RATE);
  const url = URL.createObjectURL(blob);
  cachedUrls.set(preset, url);
  return url;
}
