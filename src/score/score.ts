/**
 * A whole song, read before it starts: what sounds at every moment, how loud it is and where it
 * peaks. Nothing here touches the browser, so it also runs in a worker and in Node.
 */

export const BANDS = 64;
/** Moments in each second of the song. */
export const RATE = 30;
/** What the samples have to come in. Enough for the top band, and light on memory. */
export const SAMPLE_RATE = 22050;

const SIZE = 2048;
const LOWEST = 38;
const HIGHEST = 10500;
/** How much of the energy of a band is left a moment later. */
const FALL = 0.86;

export interface Score {
  /** In seconds. */
  duration: number;
  /** The most intense passage, from and to, in seconds. */
  peak: [from: number, to: number];
  /** Energy of each band in each moment, 0 to 255, low to high: `BANDS` bytes for every moment. */
  energy: Uint8Array;
  /** Loudness of each moment, 0 to 255. */
  level: Uint8Array;
}

/** Reads mono samples at `SAMPLE_RATE`. It yields now and then, for whoever has to do other things. */
export function* reading(samples: Float32Array): Generator<void, Score> {
  const duration = samples.length / SAMPLE_RATE;
  const moments = Math.max(2, Math.ceil(duration * RATE));
  const hann = Float32Array.from(
    { length: SIZE },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE),
  );
  const edges = Array.from(
    { length: BANDS + 1 },
    (_, i) => (LOWEST * (HIGHEST / LOWEST) ** (i / BANDS) * SIZE) / SAMPLE_RATE,
  );
  const decibels = new Float32Array(moments * BANDS);
  const loud = new Float32Array(moments);
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);

  // Two moments share each transform: one goes in the real part and the other in the imaginary one.
  for (let k = 0; k < moments; k += 2) {
    const a = Math.round((k / RATE) * SAMPLE_RATE) - SIZE / 2;
    const b = Math.round(((k + 1) / RATE) * SAMPLE_RATE) - SIZE / 2;
    for (let i = 0; i < SIZE; i++) {
      re[i] = (samples[a + i] ?? 0) * hann[i];
      im[i] = (samples[b + i] ?? 0) * hann[i];
    }
    loud[k] = strength(re);
    if (k + 1 < moments) loud[k + 1] = strength(im);
    transform(re, im);
    for (let band = 0; band < BANDS; band++) {
      const from = Math.floor(edges[band]);
      const to = Math.max(from + 1, Math.ceil(edges[band + 1]));
      let first = 0;
      let second = 0;
      for (let i = from; i < to; i++) {
        const j = SIZE - i;
        first = Math.max(first, (re[i] + re[j]) ** 2 + (im[i] - im[j]) ** 2);
        second = Math.max(second, (im[i] + im[j]) ** 2 + (re[j] - re[i]) ** 2);
      }
      // Music has less in the highs. This evens them out.
      const tilt = (band / BANDS) * 21;
      decibels[k * BANDS + band] = 10 * Math.log10(first + 1e-9) + tilt;
      if (k + 1 < moments) decibels[(k + 1) * BANDS + band] = 10 * Math.log10(second + 1e-9) + tilt;
    }
    if (k % 64 === 0) yield;
  }

  const top = quantile(decibels, 0.997);
  const full = quantile(loud, 0.97) || 1;
  const energy = new Uint8Array(moments * BANDS);
  for (let band = 0; band < BANDS; band++) {
    let held = 0;
    for (let k = 0; k < moments; k++) {
      held = Math.max(clamp((decibels[k * BANDS + band] - top + 46) / 46), held * FALL);
      energy[k * BANDS + band] = Math.round(held * 255);
    }
  }
  const level = Uint8Array.from(loud, (value) => Math.round(clamp(value / full) * 255));
  return { duration, peak: peakOf(duration, energy, level), energy, level };
}

/** All of it at once. */
export function read(samples: Float32Array): Score {
  const steps = reading(samples);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** The loudest and fullest passage, away from both ends. It starts where the song opens up. */
function peakOf(duration: number, energy: Uint8Array, level: Uint8Array): [number, number] {
  const sums = new Float64Array(level.length + 1);
  for (let k = 0; k < level.length; k++) {
    let low = 0;
    let high = 0;
    for (let band = 0; band < 14; band++) low += energy[k * BANDS + band];
    for (let band = 45; band < BANDS; band++) high += energy[k * BANDS + band];
    sums[k + 1] =
      sums[k] + (level[k] / 255) ** 2 * (0.7 + (0.5 * high) / 4845 + (0.3 * low) / 3570);
  }
  const mean = (from: number, to: number) => {
    const a = Math.max(0, Math.round(from * RATE));
    const b = Math.min(level.length, Math.round(to * RATE));
    return b > a ? (sums[b] - sums[a]) / (b - a) : 0;
  };
  const long = Math.max(duration * 0.08, Math.min(duration * 0.28, 26));
  const best = (from: number, to: number, step: number, score: (at: number) => number) => {
    let most = -Infinity;
    let place = from;
    for (let at = from; at < to; at += step) {
      const value = score(at);
      if (value > most) [most, place] = [value, at];
    }
    return place;
  };
  const about = best(duration * 0.18, duration * 0.94 - long, 0.2, (at) => mean(at, at + long));
  const near = Math.min(4, duration * 0.05);
  const from = best(
    about - near,
    about + near,
    1 / RATE,
    (at) => mean(at, at + 1.2) - mean(at - 1.2, at),
  );
  const end = Math.min(duration * 0.95, from + long * 1.25);
  const to = best(
    from + long * 0.7,
    end,
    1 / RATE,
    (at) => mean(at - 1.2, at) - mean(at, at + 1.2),
  );
  return [from, to];
}

/** Loudness of `count` equal passages, 0 to 1, with the difference between them opened up. */
export function passages({ level }: Score, count: number): number[] {
  const all = Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i / count) * level.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / count) * level.length));
    let sum = 0;
    for (let k = from; k < to; k++) sum += level[k] ** 2;
    return Math.sqrt(sum / (to - from));
  });
  const most = Math.max(...all) || 1;
  const least = Math.min(...all) * 0.6;
  return all.map((value) => clamp((value - least) / (most - least || 1)) ** 1.15);
}

/** Loudness, 0 to 1, between two moments. */
export function levelAt({ level }: Score, time: number): number {
  const at = Math.max(0, Math.min(level.length - 1.001, time * RATE));
  const k = Math.floor(at);
  return (level[k] + (level[k + 1] - level[k]) * (at - k)) / 255;
}

/** Energy at a pitch, 0 to 1, from the lowest (0) to the highest (1). */
export function energyAt({ energy, level }: Score, pitch: number, time: number): number {
  const k = Math.max(0, Math.min(level.length - 1, Math.round(time * RATE)));
  return energy[k * BANDS + Math.round(clamp(pitch) * (BANDS - 1))] / 255;
}

/** The low end, 0 to 1, and how hard a beat has just struck. */
export function beatAt({ energy, level }: Score, time: number): { low: number; hit: number } {
  const k = Math.max(0, Math.min(level.length - 1, Math.round(time * RATE)));
  let low = 0;
  let hit = 0;
  for (let band = 0; band < BANDS; band++) {
    const now = energy[k * BANDS + band];
    if (band < 14) low += now;
    hit += rise(now, k ? energy[(k - 1) * BANDS + band] : now) * (band < 14 ? 2.6 : 0.8);
  }
  return { low: low / 3570, hit: Math.min(1, (hit / BANDS / 255) * 2.4) };
}

/** How much a band has just gone up, 0 to 255. Small steps are rounding, not music. */
export const rise = (now: number, before: number): number =>
  Math.min(255, Math.max(0, now - before - 9) * 2.4);

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function strength(part: Float32Array) {
  let sum = 0;
  for (let i = SIZE / 2 - 400; i < SIZE / 2 + 400; i++) sum += part[i] ** 2;
  return Math.sqrt(sum / 800);
}

function quantile(values: Float32Array, share: number) {
  const step = Math.ceil(values.length / 60000);
  const some = values.filter((_, i) => i % step === 0).sort();
  return some[Math.floor((some.length - 1) * share)];
}

const cosines = Float32Array.from({ length: SIZE / 2 }, (_, i) =>
  Math.cos((2 * Math.PI * i) / SIZE),
);
const sines = Float32Array.from({ length: SIZE / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / SIZE));

/** Fast Fourier transform, in place. */
function transform(re: Float32Array, im: Float32Array) {
  for (let i = 1, j = 0; i < SIZE; i++) {
    let bit = SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let length = 2; length <= SIZE; length <<= 1) {
    const half = length >> 1;
    const step = SIZE / length;
    for (let i = 0; i < SIZE; i += length) {
      for (let k = 0; k < half; k++) {
        const c = cosines[k * step];
        const s = -sines[k * step];
        const a = i + k;
        const b = a + half;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}
