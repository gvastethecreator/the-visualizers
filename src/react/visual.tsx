import { type CSSProperties, type ReactElement, type RefObject, useEffect, useRef } from "react";
import { mount, type Options, type Visualizer } from "../mount";
import type { Piece } from "../pieces/piece";

export interface VisualProps extends Omit<Options, "audio"> {
  /** The `<audio>` or `<video>` of the page, or a ref to it. */
  audio?: HTMLMediaElement | RefObject<HTMLMediaElement | null> | null | undefined;
  /** It is 20rem tall until a class or a style says something else. */
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

/** Those of the component that the piece does not have to know about. */
export function Visual({
  piece,
  className,
  style,
  audio,
  ...rest
}: VisualProps & { piece: Piece }): ReactElement {
  const element = useRef<HTMLDivElement>(null);
  const player = useRef<Visualizer>(undefined);
  const latest = useRef<Options>({});
  const { score, shape, tint, peak, lang, words, paused, maxFps, maxPixels, onPosition, onError } =
    rest;

  // First, so the piece is mounted with what this render says.
  useEffect(() => {
    latest.current = {
      score,
      shape,
      tint,
      peak,
      lang,
      words,
      paused,
      maxFps,
      maxPixels,
      onPosition,
      onError,
      audio: audio && "current" in audio ? audio.current : audio,
    };
    player.current?.set(latest.current);
  });

  useEffect(() => {
    const own = (player.current = mount(element.current!, piece, latest.current));
    return () => {
      player.current = undefined;
      own.dispose();
    };
  }, [piece]);

  return <div ref={element} className={className} style={style} data-visualizer={piece.name} />;
}
