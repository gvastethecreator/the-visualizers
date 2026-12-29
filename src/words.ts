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

export const WORDS: Record<Language, Pick<Words, "position" | "of">> = {
  en: { position: "Position in the song", of: "of" },
  es: { position: "Posición en el tema", of: "de" },
};

/** Minutes and seconds: 1:27, or 1:02:09. */
export function clock(seconds: number): string {
  const all = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(all / 3600);
  const minutes = Math.floor(all / 60) % 60;
  const rest = String(all % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
