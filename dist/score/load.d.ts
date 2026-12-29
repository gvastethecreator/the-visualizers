import { type Score } from "./score";
/** Songs longer than this need a score made beforehand: unpacked, they do not fit in memory. */
export declare const LONGEST: number;
/** Listens to a whole song. */
export declare function readScore(source: string | Blob | ArrayBuffer | AudioBuffer): Promise<Score>;
export declare function scoreOf(address: string, made: boolean): Promise<Score>;
