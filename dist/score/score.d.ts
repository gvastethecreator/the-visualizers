/**
 * A whole song, read before it starts: what sounds at every moment, how loud it is and where it
 * peaks. Nothing here touches the browser, so it also runs in a worker and in Node.
 */
export declare const BANDS = 64;
/** Moments in each second of the song. */
export declare const RATE = 30;
/** What the samples have to come in. Enough for the top band, and light on memory. */
export declare const SAMPLE_RATE = 22050;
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
export declare function reading(samples: Float32Array): Generator<void, Score>;
/** All of it at once. */
export declare function read(samples: Float32Array): Score;
/** Loudness of `count` equal passages, 0 to 1, with the difference between them opened up. */
export declare function passages({ level }: Score, count: number): number[];
/** Loudness, 0 to 1, between two moments. */
export declare function levelAt({ level }: Score, time: number): number;
/** Energy at a pitch, 0 to 1, from the lowest (0) to the highest (1). */
export declare function energyAt({ energy, level }: Score, pitch: number, time: number): number;
/** The low end, 0 to 1, and how hard a beat has just struck. */
export declare function beatAt({ energy, level }: Score, time: number): {
    low: number;
    hit: number;
};
/** How much a band has just gone up, 0 to 255. Small steps are rounding, not music. */
export declare const rise: (now: number, before: number) => number;
