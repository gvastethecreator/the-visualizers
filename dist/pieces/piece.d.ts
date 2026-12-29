import type { Score } from "../score/score";
import type { Program, Target, Values, GL } from "../stage/gl";
import type { Words } from "../words";
/** A moment of a song that a piece has to draw. */
export interface Moment {
    score: Score;
    /** Where the song is, in seconds. */
    time: number;
    width: number;
    height: number;
    /** Long and low, to go in a player. */
    bar: boolean;
    /** Runs always, also with the song paused. In seconds. */
    clock: number;
    /** Seconds since the last picture. 0 when it is a single one. */
    passed: number;
    /** Smoothed loudness and low end, 0 to 1. */
    level: number;
    low: number;
    hit: number;
    /** The visitor asked for less movement: nothing follows the sound but where the song is. */
    calm: boolean;
    /** The hand over the picture: where it is, in heights from the lower left corner, and how fast it goes. */
    hand: {
        x: number;
        y: number;
        dx: number;
        dy: number;
    };
}
/** How the picture is developed. */
export interface Look {
    exposure: number;
    bloom: number;
    vignette: number;
}
/** What a piece draws with. The graphics card is one for the whole page. */
export interface Brush {
    gl: GL;
    /** Random values, 256 by 256. Each point also has the one 37, 239 away, so one reading is a volume. */
    noise: WebGLTexture;
    /** What sounded in the last seconds: bands across, and time up. The top is now. */
    past: WebGLTexture;
    /** Compiled once. */
    program(id: string, fragment: string, vertex?: string): Program;
    /** Runs a program over all of `to`. */
    fill(to: Target, program: Program, values: Values, pictures?: Record<string, WebGLTexture>): void;
    /** Halves a picture again and again, and adds it back up. The first of `steps` ends with all the glow. */
    spread(from: Target, steps: readonly Target[], keep: number): void;
}
/** What one picture on the page keeps between a frame and the next. */
export interface Painter {
    paint(brush: Brush, to: Target, moment: Moment): Look;
    drop(gl: GL): void;
}
export interface Piece {
    name: "eclipse" | "matches";
    /** Its own colour, which `tint` replaces, and the one behind it until there is a picture. */
    color: string;
    ground: string;
    words: Record<"en" | "es", Pick<Words, "before" | "peak" | "after">>;
    painter(): Painter;
    /** Where the song starts and ends across the picture, 0 to 1. */
    span(bar: boolean, width: number, height: number): readonly [from: number, to: number];
    /** For what is dragged by itself: how many pixels are the whole song. Without it, the hand points at a moment. */
    travel?(bar: boolean, width: number, height: number): number | undefined;
}
