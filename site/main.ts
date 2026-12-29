import "@fontsource/special-gothic-expanded-one/latin-400.css";
import "@fontsource-variable/special-gothic/index.css";
import "./style.css";
import { mount, type Language, type Position, type Visualizer } from "the-visualizers";
import { eclipse } from "the-visualizers/eclipse";
import { matches } from "the-visualizers/matches";
import { codeFor, TEXT, type Kind, type Place, type Song } from "./text";

const PIECES = { eclipse, matches };
type Name = keyof typeof PIECES;
const base = import.meta.env.BASE_URL;
const ask = new URLSearchParams(location.search);

let lang: Language = document.documentElement.lang === "es" ? "es" : "en";
let piece: Name = ask.get("piece") === "matches" ? "matches" : "eclipse";
let place = (["page", "bar"].includes(ask.get("place") ?? "") ? ask.get("place") : "full") as Place;
let song: Song = "tide";
let own = { name: "", address: "" };
/** What was on before the last file, in case that file is no good. */
let before: { song: Song; own: typeof own } | undefined;
let tint: string | undefined;
let kind: Kind = "react";
let failed: "bad" | "long" | "plain" | undefined;
let position: Position | undefined;
let first = true;

const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const ICON = {
  play: icon("M7 4.5v15l12.5-7.5z"),
  pause: icon("M6.5 5h4v14h-4zM13.5 5h4v14h-4z"),
  mute: icon(
    "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15 9.6l1.3-1.3 2 2 2-2 1.3 1.3-2 2 2 2-1.3 1.3-2-2-2 2L15 13.6l2-2z",
  ),
  sound: icon(
    "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM14.4 8.4a5 5 0 0 1 0 7.2l1.2 1.2a6.7 6.7 0 0 0 0-9.6zM17 5.8a8.7 8.7 0 0 1 0 12.4l1.2 1.2a10.4 10.4 0 0 0 0-14.8z",
  ),
  add: icon("M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"),
};

document.body.innerHTML = `
<header>
  <p class="brand">the-visualizers</p>
  <div class="pieces" role="group"><button data-piece="eclipse"></button><button data-piece="matches"></button></div>
  <div class="places" role="group"><button data-place="full"></button><button data-place="page"></button><button data-place="bar"></button></div>
  <div class="lang" role="group"><button data-lang="en" lang="en" aria-label="English">EN</button><button data-lang="es" lang="es" aria-label="Español">ES</button></div>
  <a class="source" href="https://github.com/gvastethecreator/the-visualizers">GitHub</a>
</header>
<main>
  <div class="scene"></div>
  <section class="now"><h1></h1><p class="by"></p></section>
  <p class="status"></p><p class="hint"></p>
  <div class="controls"><button class="play"></button><span class="time"></span><button class="sound"></button><button class="code" popovertarget="code"></button></div>
  <ul class="songs"></ul>
</main>
<aside id="code" popover>
  <div class="kinds" role="group"><button data-kind="react"></button><button data-kind="page"></button><button data-kind="html"></button></div>
  <pre tabindex="0"><code></code></pre>
  <div class="tools"><label><span></span><input type="color"></label><button class="reset"></button><button class="copy"></button></div>
  <p class="score"><span></span> <code>score="/song.score"</code></p>
  <pre class="command"><code>npx the-visualizers score song.mp3</code></pre>
</aside>
<video loop muted playsinline preload="auto" hidden></video>
<input type="file" accept="audio/*" hidden>`;

const $ = <E extends HTMLElement>(query: string) => document.querySelector<E>(query)!;
const all = (query: string) => document.querySelectorAll<HTMLElement>(query);
// Browsers let a silent video start on its own, but never an audio.
const audio = $<HTMLVideoElement>("video");
const file = $<HTMLInputElement>("input[type=file]");
const color = $<HTMLInputElement>("input[type=color]");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
audio.muted = true;

const options = () => ({
  audio,
  score: song === "own" ? undefined : `${base}songs/${song}.score`,
  shape: place === "bar" ? ("bar" as const) : ("scene" as const),
  tint,
  lang,
  onPosition,
  onError,
});
let visualizer: Visualizer | undefined;
function show() {
  visualizer?.dispose();
  visualizer = mount($(".scene"), PIECES[piece], options());
}

function onPosition(now: Position) {
  position = now;
  if (now.peak) {
    document.body.classList.add("ready");
    // The new file is good. The one before is not needed any more.
    if (song === "own" && before) {
      if (before.own.address) URL.revokeObjectURL(before.own.address);
      before = undefined;
    }
    begin();
  }
  tell();
}

/** The first visit opens a few seconds before the best part. The song and its score come in any order. */
function begin() {
  const peak = position?.peak;
  if (!first || !peak || !audio.readyState) return;
  first = false;
  audio.currentTime = calm.matches ? peak[0] + 1.5 : Math.max(0, peak[0] - 9);
  if (!calm.matches) audio.play().catch(() => {});
}

function onError(error: Error) {
  if (song === "own") return refuse(/15 minutes/.test(error.message) ? "long" : "bad");
  console.warn(error);
  failed = "plain";
  tell();
}

/** Says why, and goes back to the song before. */
function refuse(why: "bad" | "long") {
  if (song !== "own" || !before) return;
  URL.revokeObjectURL(own.address);
  own = before.own;
  choose(before.song);
  before = undefined;
  failed = why;
  tell();
}

function choose(next: Song) {
  song = next;
  failed = undefined;
  audio.removeAttribute("src");
  audio.load();
  visualizer?.set(options());
  paint();
  void addressOf(next).then((address) => {
    if (song !== next) return;
    audio.src = address;
    if (!first) audio.play().catch(() => {});
  });
}

const kept = new Map<Song, string>();

/** The host of the site does not send a part of a file, and without that nobody can jump inside a song. So it is downloaded whole. */
async function addressOf(id: Song) {
  if (id === "own") return own.address;
  const address = `${base}songs/${id}.mp3`;
  try {
    if (!kept.has(id)) kept.set(id, URL.createObjectURL(await (await fetch(address)).blob()));
    return kept.get(id)!;
  } catch {
    return address;
  }
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const titleOf = (id: Song) => (id === "own" ? own.name : TEXT[lang][id]);

function paint() {
  const text = TEXT[lang];
  const bar = place === "bar";
  document.documentElement.lang = lang;
  document.title = text.title;
  Object.assign(document.body.dataset, { place, piece });
  const press = (names: string, on: string, words: Record<string, string>) =>
    all(`button[data-${names}]`).forEach((button) => {
      const id = button.dataset[names]!;
      if (words[id]) button.textContent = words[id];
      button.ariaPressed = String(id === on);
    });
  press("piece", piece, text);
  press("place", place, text);
  press("lang", lang, {});
  press("kind", kind, { react: text.react, page: text.anyPage, html: text.html });
  $(".pieces").ariaLabel = text.pieces;
  $(".places").ariaLabel = text.places;
  $(".lang").ariaLabel = text.language;
  $(".songs").ariaLabel = text.songs;
  $("h1").textContent = titleOf(song);
  $(".by").textContent = text[`${song}By`];
  $(".hint").textContent = piece === "eclipse" ? text.dragEclipse : text.dragMatches;

  const focused = (document.activeElement as HTMLElement | null)?.dataset["song"];
  const lengths: Record<Song, string> = { tide: "1:27", prelude: "2:42", own: "" };
  const songs: Song[] = own.name ? ["tide", "prelude", "own"] : ["tide", "prelude"];
  $(".songs").innerHTML =
    songs
      .map(
        (id) =>
          `<li><button data-song="${id}" aria-pressed="${id === song}"><b></b><span></span><i>${lengths[id]}</i></button></li>`,
      )
      .join("") +
    `<li><button class="add" data-song="add">${ICON.add}<b>${text.add}</b></button></li>`;
  for (const id of songs) {
    $(`[data-song=${id}] b`).textContent = titleOf(id);
    $(`[data-song=${id}] span`).textContent = text[`${id}By`];
  }
  if (focused) $(`[data-song="${focused}"]`)?.focus();

  const play = $(".play");
  play.innerHTML = audio.paused ? ICON.play : ICON.pause;
  play.ariaLabel = audio.paused ? text.play : text.pause;
  const sound = $(".sound");
  sound.innerHTML = `${audio.muted ? ICON.mute : ICON.sound}<span>${audio.muted ? text.soundOn : text.soundOff}</span>`;
  sound.ariaLabel = audio.muted ? text.soundOn : text.soundOff;

  $("button.code").textContent = text.code;
  $("#code").ariaLabel = text.code;
  $("#code pre code").textContent = codeFor(kind, piece, bar, tint);
  $(".tools label span").textContent = text.tint;
  $(".reset").textContent = text.reset;
  $(".reset").toggleAttribute("disabled", !tint);
  $(".copy").textContent = text.copy;
  $(".score span").textContent = text.score;
  color.value = tint ?? PIECES[piece].color;
  tell();
}

function tell() {
  const text = TEXT[lang];
  const status = failed ? text[failed] : position?.text || text.reading;
  // The countdown changes every second. Only a problem is worth interrupting a screen reader.
  $(".status").ariaLive = failed ? "assertive" : "off";
  if ($(".status").textContent !== status) $(".status").textContent = status;
  const time = position?.duration ? `${clock(position.time)} / ${clock(position.duration)}` : "";
  if ($(".time").textContent !== time) $(".time").textContent = time;
}

const toggle = () => void (audio.paused ? audio.play().catch(() => {}) : audio.pause());
function sound() {
  audio.muted = !audio.muted;
  if (!audio.muted) audio.play().catch(() => {});
  paint();
}

document.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest("button");
  if (!button) return;
  const {
    piece: nextPiece,
    place: nextPlace,
    lang: nextLang,
    song: nextSong,
    kind: nextKind,
  } = button.dataset;
  if (nextPiece) {
    piece = nextPiece as Name;
    show();
  } else if (nextPlace) {
    place = nextPlace as Place;
    visualizer?.set(options());
  } else if (nextLang) {
    lang = nextLang as Language;
    try {
      history.replaceState(null, "", `${base}${lang === "es" ? "es/" : ""}${location.search}`);
      localStorage.setItem("visualizers-lang", lang);
    } catch {
      // Inside another page neither may be allowed.
    }
    visualizer?.set(options());
  } else if (nextKind) kind = nextKind as Kind;
  else if (nextSong === "add") return file.click();
  else if (nextSong) return choose(nextSong as Song);
  else if (button.matches(".play")) return toggle();
  else if (button.matches(".sound")) return sound();
  else if (button.matches(".reset")) {
    tint = undefined;
    visualizer?.set(options());
  } else if (button.matches(".copy")) {
    void navigator.clipboard.writeText(codeFor(kind, piece, place === "bar", tint)).then(() => {
      button.textContent = TEXT[lang].copied;
      setTimeout(paint, 1600);
    });
    return;
  } else return;
  paint();
});
color.addEventListener("input", () => {
  tint = color.value;
  visualizer?.set(options());
  paint();
});
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const { target } = event;
  if (event.key === " " && !(target as HTMLElement).closest("button, input, pre")) {
    event.preventDefault();
    toggle();
  }
  if (event.key.toLowerCase() === "m") sound();
});
file.addEventListener("change", () => {
  const chosen = file.files?.[0];
  file.value = "";
  if (!chosen) return;
  before = { song, own };
  own = { name: chosen.name.replace(/\.[^.]+$/, ""), address: URL.createObjectURL(chosen) };
  choose("own");
});
audio.addEventListener("loadedmetadata", begin);
audio.addEventListener("play", paint);
audio.addEventListener("pause", paint);
audio.addEventListener("error", () => refuse("bad"));

Object.assign(window, {
  site: { audio, position: () => position, state: () => ({ piece, place, song, lang, tint }) },
});
paint();
show();
choose("tide");
