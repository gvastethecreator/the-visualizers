/** The matrix that takes the light of a piece from its own colour to another one. */
export declare const PLAIN: readonly [1, 0, 0, 0, 1, 0, 0, 0, 1];
export declare function tintOf(own: string, wanted: string | undefined): readonly number[];
