import { useRef, useState } from "react";
import { mount, readScore, type Position, type Score } from "the-visualizers";
import eclipse from "the-visualizers/eclipse";
import { matches } from "the-visualizers/matches";
import Eclipse from "the-visualizers/react/eclipse";
import { Matches } from "the-visualizers/react/matches";
import "the-visualizers/element";

export function App() {
  const audio = useRef<HTMLAudioElement>(null);
  const [position, setPosition] = useState<Position>();
  return (
    <>
      <audio ref={audio} src="/song.mp3" controls />
      <Eclipse audio={audio} className="scene" onPosition={setPosition} />
      <Matches audio={audio} score="/song.score" shape="bar" tint="#c04bff" lang="es" style={{ height: 96 }} />
      <p>{position?.text}</p>
    </>
  );
}

export async function plain(element: HTMLElement, audio: HTMLAudioElement) {
  const score: Score = await readScore(audio.src);
  const visualizer = mount(element, eclipse, { audio, score, peak: [40, 62] });
  visualizer.set({ tint: "white" });
  mount(document.createElement("div"), matches).dispose();
  return document.querySelector("the-visualizer")?.visualizer?.position.peak?.[0];
}
