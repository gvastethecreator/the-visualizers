import type { Language } from "the-visualizers";
import { version } from "../package.json";

/** It is installed from the tag of its version. */
const REPOSITORY = "gvastethecreator/the-visualizers";
const PACKAGE = `github:${REPOSITORY}#v${version}`;
export const COMMAND = `npx ${PACKAGE} score song.mp3`;

export type Place = "full" | "page" | "bar";
export type Song = "tide" | "prelude" | "own";
export type Kind = "react" | "page" | "html";

const en = {
  title: "the-visualizers · A whole song in one scene",
  eclipse: "Eclipse",
  matches: "Matches",
  full: "Full screen",
  page: "Song page",
  bar: "Player bar",
  pieces: "Piece",
  places: "Place",
  songs: "Songs",
  language: "Language",
  play: "Play",
  pause: "Pause",
  soundOn: "Turn sound on",
  soundOff: "Mute",
  add: "Add your song",
  reading: "Listening to the whole song…",
  bad: "That file could not be read.",
  plain: "Without WebGL 2 there is only this plain bar.",
  long: "That song is longer than 15 minutes. It needs a score made beforehand.",
  tide: "Tide",
  tideBy: "Test track",
  prelude: "Prelude in C major",
  preludeBy: "Bach, played by Kimiko Ishizaka",
  ownBy: "Your file, only in this browser",
  dragEclipse: "Drag the moon to move through the song.",
  dragMatches: "Drag along the matches to move through the song.",
  code: "Get the code",
  close: "Close",
  copy: "Copy",
  copied: "Copied",
  tint: "Colour",
  reset: "Its own",
  react: "React",
  anyPage: "Any page",
  html: "HTML",
  score: "To skip the reading, make the score of each song once and pass it as",
};

export const TEXT: Record<Language, typeof en> = {
  en,
  es: {
    title: "the-visualizers · Una canción entera en una escena",
    eclipse: "Eclipse",
    matches: "Fósforos",
    full: "Pantalla completa",
    page: "Página del tema",
    bar: "Barra",
    pieces: "Pieza",
    places: "Lugar",
    songs: "Temas",
    language: "Idioma",
    play: "Reproducir",
    pause: "Pausar",
    soundOn: "Activar sonido",
    soundOff: "Silenciar",
    add: "Sumá tu tema",
    reading: "Escuchando el tema entero…",
    bad: "No se pudo leer ese archivo.",
    plain: "Sin WebGL 2 solo queda esta barra simple.",
    long: "Ese tema dura más de 15 minutos. Necesita un score hecho de antes.",
    tide: "Marea",
    tideBy: "Tema de prueba",
    prelude: "Preludio en do mayor",
    preludeBy: "Bach, por Kimiko Ishizaka",
    ownBy: "Tu archivo, solo en este navegador",
    dragEclipse: "Arrastrá la luna para moverte por el tema.",
    dragMatches: "Pasá el dedo por los fósforos para moverte por el tema.",
    code: "Llevate el código",
    close: "Cerrar",
    copy: "Copiar",
    copied: "Copiado",
    tint: "Color",
    reset: "El suyo",
    react: "React",
    anyPage: "Cualquier página",
    html: "HTML",
    score: "Para no leer el tema en cada visita, hacé su score una vez y pasalo como",
  },
};

/** The code for what is on the screen. */
export function codeFor(
  kind: Kind,
  piece: "eclipse" | "matches",
  bar: boolean,
  tint: string | undefined,
): string {
  const name = piece === "eclipse" ? "Eclipse" : "Matches";
  if (kind === "react") {
    const props = [
      `audio={audio}`,
      bar && `shape="bar"`,
      tint && `tint="${tint}"`,
      bar && `style={{ height: 104 }}`,
    ];
    return `// npm install ${PACKAGE}
import { useRef } from "react";
import { ${name} } from "the-visualizers/react/${piece}";

export function Song() {
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <>
      <${name} ${props.filter(Boolean).join(" ")} />
      <audio ref={audio} src="/song.mp3" controls />
    </>
  );
}`;
  }
  if (kind === "page") {
    const options = ["audio", bar && `shape: "bar"`, tint && `tint: "${tint}"`];
    return `// npm install ${PACKAGE}
import { mount } from "the-visualizers";
import { ${piece} } from "the-visualizers/${piece}";

const audio = document.querySelector("audio");
mount(document.querySelector("#scene"), ${piece}, { ${options.filter(Boolean).join(", ")} });`;
  }
  const own = [`piece="${piece}"`, `audio="song"`, bar && `shape="bar"`, tint && `tint="${tint}"`];
  return `<script type="module" src="https://cdn.jsdelivr.net/gh/${REPOSITORY}@v${version}/dist/element.js"></script>

<the-visualizer ${own.filter(Boolean).join(" ")}></the-visualizer>
<audio id="song" src="/song.mp3" controls></audio>`;
}
