/** A score as a small file, so a page does not download and read the song a second time. */
import { BANDS, type Score } from "./score";

const MAGIC = 0x31535654; // "TVS1"
const HEAD = 20;
/** Steps of energy that are kept. The eye does not miss the rest. */
const STEPS = 31;

/** Packs a score: how loud each moment is, and then each band as what changes from one to the next. */
export async function encodeScore({
  duration,
  peak,
  energy,
  level,
}: Score): Promise<Uint8Array<ArrayBuffer>> {
  const moments = level.length;
  const body = new Uint8Array(moments * (BANDS + 1));
  body.set(level);
  for (let band = 0, at = moments; band < BANDS; band++) {
    for (let k = 0, before = 0; k < moments; k++, at++) {
      const step = Math.round((energy[k * BANDS + band] / 255) * STEPS);
      body[at] = (step - before) & STEPS;
      before = step;
    }
  }
  const packed = await through(body, new CompressionStream("deflate-raw"));
  const file = new Uint8Array(HEAD + packed.length);
  const head = new DataView(file.buffer);
  head.setUint32(0, MAGIC, true);
  head.setUint32(4, moments, true);
  [duration, ...peak].forEach((value, i) => head.setFloat32(8 + i * 4, value, true));
  file.set(packed, HEAD);
  return file;
}

export async function decodeScore(file: ArrayBuffer): Promise<Score> {
  const head = new DataView(file);
  if (file.byteLength < HEAD || head.getUint32(0, true) !== MAGIC)
    throw new Error("That file is not a score.");
  const moments = head.getUint32(4, true);
  const body = await through(new Uint8Array(file, HEAD), new DecompressionStream("deflate-raw"));
  if (body.length !== moments * (BANDS + 1)) throw new Error("That score is not complete.");
  const energy = new Uint8Array(moments * BANDS);
  for (let band = 0, at = moments; band < BANDS; band++) {
    for (let k = 0, step = 0; k < moments; k++, at++) {
      step = (step + body[at]) & STEPS;
      energy[k * BANDS + band] = Math.round((step / STEPS) * 255);
    }
  }
  return {
    duration: head.getFloat32(8, true),
    peak: [head.getFloat32(12, true), head.getFloat32(16, true)],
    energy,
    level: body.slice(0, moments),
  };
}

async function through(bytes: Uint8Array<ArrayBuffer>, change: GenericTransformStream) {
  return new Uint8Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(change)).arrayBuffer(),
  );
}
