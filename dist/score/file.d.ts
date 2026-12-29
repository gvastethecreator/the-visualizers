/** A score as a small file, so a page does not download and read the song a second time. */
import { type Score } from "./score";
/** Packs a score: how loud each moment is, and then each band as what changes from one to the next. */
export declare function encodeScore({ duration, peak, energy, level, }: Score): Promise<Uint8Array<ArrayBuffer>>;
export declare function decodeScore(file: ArrayBuffer): Promise<Score>;
