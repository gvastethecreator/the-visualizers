import { type CSSProperties, type ReactElement, type RefObject } from "react";
import { type Options } from "../mount";
import type { Piece } from "../pieces/piece";
export interface VisualProps extends Omit<Options, "audio"> {
    /** The `<audio>` or `<video>` of the page, or a ref to it. */
    audio?: HTMLMediaElement | RefObject<HTMLMediaElement | null> | null | undefined;
    /** It is 20rem tall until a class or a style says something else. */
    className?: string | undefined;
    style?: CSSProperties | undefined;
}
/** Those of the component that the piece does not have to know about. */
export declare function Visual({ piece, className, style, audio, ...rest }: VisualProps & {
    piece: Piece;
}): ReactElement;
