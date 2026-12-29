export type Language = "en" | "es";
export interface Words {
    /** Name of the control for a screen reader. */
    position: string;
    /** "0:26 of 1:27" */
    of: string;
    /** What is said before, during and after the most intense passage. */
    before: (left: string) => string;
    peak: string;
    after: string;
}
export declare const WORDS: Record<Language, Pick<Words, "position" | "of">>;
/** Minutes and seconds: 1:27, or 1:02:09. */
export declare function clock(seconds: number): string;
