/**
 * The graphics card, one for the whole page. Browsers give out few WebGL contexts and a list of
 * songs would use them all. Each picture is drawn here and copied to its own canvas.
 */
import type { Moment, Painter } from "../pieces/piece";
import { type GL } from "./gl";
export declare class Stage {
    #private;
    readonly gl: GL;
    lost: boolean;
    constructor();
    /** Draws a moment with a piece and copies it. The canvas has to have the size of the moment. */
    draw(painter: Painter, moment: Moment, tint: readonly number[], onto: CanvasRenderingContext2D): void;
}
