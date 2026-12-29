import type { Piece } from "./pieces/piece";
import { type Score } from "./score/score";
import { type Language, type Words } from "./words";
/** Where a song is, and what there is to say about it. */
export interface Position {
    /** In seconds. While it is dragged, where the hand is. */
    time: number;
    /** 0 until it is known. */
    duration: number;
    /** The most intense passage, in seconds. Nothing until the song was read. */
    peak: readonly [from: number, to: number] | undefined;
    /** "0:19 to totality". Empty until the song was read. */
    text: string;
    dragging: boolean;
}
export interface Options {
    /** The one that sounds. The piece follows it and moves it, and never plays or stops it. */
    audio?: HTMLMediaElement | null | undefined;
    /** A score, or the address of one made with `the-visualizers score`. Without it, the piece reads the song. */
    score?: Score | string | undefined;
    /** `bar` is long and low, for a player. By itself it is a bar when it is five times wider than tall. */
    shape?: "auto" | "scene" | "bar" | undefined;
    /** Any CSS colour, for the light. */
    tint?: string | undefined;
    /** Where the most intense passage is, when the piece chooses another one. In seconds. */
    peak?: readonly [from: number, to: number] | undefined;
    /** The language of the page by default, if it is one of these. */
    lang?: Language | undefined;
    words?: Partial<Words> | undefined;
    /** Stops the movement. The place in the song is still right. */
    paused?: boolean | undefined;
    /** 60 by default. */
    maxFps?: number | undefined;
    /** 2.3 million by default. */
    maxPixels?: number | undefined;
    onPosition?: ((position: Position) => void) | undefined;
    /** It could not read the song or draw. A plain bar takes the place of the piece, and still works. */
    onError?: ((error: Error) => void) | undefined;
}
export interface Visualizer {
    /** Changes some options and leaves the rest. */
    set(options: Options): void;
    readonly position: Position;
    dispose(): void;
}
/** A new element has a size. Any style of the page goes over it. */
export declare const SHEET = ":where([data-visualizer]){position:relative;display:block;height:20rem;overflow:hidden}";
/** Puts a piece in an element, for as long as the element is on the page or until `dispose`. */
export declare function mount(element: HTMLElement, piece: Piece, options?: Options): Visualizer;
