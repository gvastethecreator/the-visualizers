/** Gets the score of a song in the browser: from its file, or by listening to all of it. */
import Listener from "./worker?worker&inline";
import { decodeScore } from "./file";
import { reading, SAMPLE_RATE, type Score } from "./score";

/** Songs longer than this need a score made beforehand: unpacked, they do not fit in memory. */
export const LONGEST = 15 * 60;

/** Listens to a whole song. */
export async function readScore(source: string | Blob | ArrayBuffer | AudioBuffer): Promise<Score> {
  if (typeof source === "string") source = await download(source);
  if (source instanceof Blob) source = await source.arrayBuffer();
  const buffer =
    source instanceof ArrayBuffer
      ? await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(source)
      : await resampled(source);
  const samples = new Float32Array(buffer.length);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const part = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] += part[i] / buffer.numberOfChannels;
  }
  return (await inWorker(samples)) ?? inSlices(samples);
}

/** One at a time for each address, and kept: a list of songs does not listen twice to any. */
const kept = new Map<string, Promise<Score>>();

export function scoreOf(address: string, made: boolean): Promise<Score> {
  const known = kept.get(address);
  if (known) return known;
  const score = made ? download(address).then(decodeScore) : readScore(address);
  kept.set(address, score);
  score.catch(() => kept.delete(address));
  if (kept.size > 24) kept.delete(kept.keys().next().value!);
  return score;
}

async function download(address: string) {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address} answered ${response.status}.`);
  return response.arrayBuffer();
}

async function resampled(buffer: AudioBuffer) {
  if (buffer.sampleRate === SAMPLE_RATE) return buffer;
  const context = new OfflineAudioContext(1, Math.ceil(buffer.duration * SAMPLE_RATE), SAMPLE_RATE);
  const source = new AudioBufferSourceNode(context, { buffer });
  source.connect(context.destination);
  source.start();
  return context.startRendering();
}

/** Nothing when the page does not allow workers. */
function inWorker(samples: Float32Array) {
  return new Promise<Score | undefined>((resolve) => {
    let worker: Worker | undefined;
    const end = (score?: Score) => {
      worker?.terminate();
      resolve(score);
    };
    try {
      worker = new Listener();
      worker.onmessage = ({ data }: MessageEvent<Score>) => end(data);
      worker.onerror = () => end();
      worker.postMessage(samples);
    } catch {
      end();
    }
  });
}

/** Here, a little at a time, so the page keeps answering. */
async function inSlices(samples: Float32Array) {
  const steps = reading(samples);
  for (let since = performance.now(); ;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (performance.now() - since > 12) {
      await new Promise((resolve) => setTimeout(resolve));
      since = performance.now();
    }
  }
}
