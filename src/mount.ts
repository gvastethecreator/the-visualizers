import type { Moment, Painter, Piece } from "./pieces/piece";
import { LONGEST, scoreOf } from "./score/load";
import { beatAt, levelAt, passages, type Score } from "./score/score";
import { Stage } from "./stage/stage";
import { PLAIN, tintOf } from "./stage/tint";
import { clock, WORDS, type Language, type Words } from "./words";

/** Where a song is, and what there is to say about it. */
export interface Position {
  /** In seconds. While it is dragged, where the hand is. */
  time: number;
  /** 0 until it is known. */
  duration: number;
  /** The most intense passage, in seconds. Nothing until the song was read. */
  peak: readonly [from: number, to: number] | undefined;
  /** "0:19 to totality". Empty until the song was read. */
  text: string;
  dragging: boolean;
}

export interface Options {
  /** The one that sounds. The piece follows it and moves it, and never plays or stops it. */
  audio?: HTMLMediaElement | null | undefined;
  /** A score, or the address of one made with `the-visualizers score`. Without it, the piece reads the song. */
  score?: Score | string | undefined;
  /** `bar` is long and low, for a player. By itself it is a bar when it is five times wider than tall. */
  shape?: "auto" | "scene" | "bar" | undefined;
  /** Any CSS colour, for the light. */
  tint?: string | undefined;
  /** Where the most intense passage is, when the piece chooses another one. In seconds. */
  peak?: readonly [from: number, to: number] | undefined;
  /** The language of the page by default, if it is one of these. */
  lang?: Language | undefined;
  words?: Partial<Words> | undefined;
  /** Stops the movement. The place in the song is still right. */
  paused?: boolean | undefined;
  /** 60 by default. */
  maxFps?: number | undefined;
  /** 2.3 million by default. */
  maxPixels?: number | undefined;
  onPosition?: ((position: Position) => void) | undefined;
  /** It could not read the song or draw. A plain bar takes the place of the piece, and still works. */
  onError?: ((error: Error) => void) | undefined;
}

export interface Visualizer {
  /** Changes some options and leaves the rest. */
  set(options: Options): void;
  readonly position: Position;
  dispose(): void;
}

/** A new element has a size. Any style of the page goes over it. */
export const SHEET =
  ":where([data-visualizer]){position:relative;display:block;height:20rem;overflow:hidden}";
const SHEET_ID = "the-visualizers";

/** The graphics card is shared and there is one loop for all. */
let stage: Stage | undefined;
let losses = 0;
/** Goes down on a card that cannot keep up. */
let quality = 1;
let slow = 0;
const all = new Set<Player>();
/** The last one played or touched. */
let star: Player | undefined;
let turn = 0;

function loop(now: number) {
  turn = 0;
  for (const player of all) player.frame(now);
  if (all.size) turn = requestAnimationFrame(loop);
}

class Player implements Visualizer {
  readonly #host: HTMLElement;
  readonly #piece: Piece;
  readonly #track = document.createElement("div");
  readonly #canvas = document.createElement("canvas");
  readonly #ink = this.#canvas.getContext("2d")!;
  readonly #painter: Painter;
  readonly #calm = matchMedia("(prefers-reduced-motion: reduce)");
  readonly #born = performance.now();
  readonly #end = new AbortController();
  readonly #size = new ResizeObserver(() => this.#measure());
  readonly #seen = new IntersectionObserver(([entry]) => {
    this.#visible = entry.isIntersecting;
    this.#touch();
  });
  #options: Options = {};
  #audio?: HTMLMediaElement | undefined;
  #listening?: AbortController | undefined;
  #score?: Score | undefined;
  /** What it was read from. Another one means to read again. */
  #source: unknown;
  #plain = false;
  #tint: readonly number[] = PLAIN;
  #visible = false;
  #bar = false;
  #dirty = true;
  /** Where it drew last. What it keeps there is lost with it. */
  #stage?: Stage | undefined;
  #last = 0;
  #level = 0;
  #low = 0;
  /** Where the hand took the song, until the audio gets there. */
  #held?: number | undefined;
  #grab?: { x: number; time: number; moved: boolean } | undefined;
  #hand = { x: -9, y: -9, dx: 0, dy: 0, at: 0, left: 0, top: 0 };
  /** The clock of an audio goes in steps. This one goes along with it, smoothly. */
  #beat = { time: 0, at: 0 };
  #told = "";

  constructor(host: HTMLElement, piece: Piece, options: Options) {
    this.#host = host;
    this.#piece = piece;
    this.#painter = piece.painter();
    dress(host);
    host.dataset["visualizer"] = piece.name;
    Object.assign(this.#track.style, {
      position: "absolute",
      inset: "0",
      cursor: "grab",
      // A finger can still scroll the page up and down.
      touchAction: "pan-y",
      userSelect: "none",
      outlineOffset: "-4px",
      borderRadius: "inherit",
      background: piece.ground,
    });
    this.#canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit";
    this.#canvas.ariaHidden = "true";
    Object.assign(this.#track, {
      role: "slider",
      tabIndex: 0,
      ariaOrientation: "horizontal",
      ariaValueMin: "0",
    });
    this.#track.append(this.#canvas);
    host.append(this.#track);
    this.#listen();
    this.#size.observe(this.#track);
    this.#seen.observe(this.#track);
    this.set(options);
    all.add(this);
    turn ||= requestAnimationFrame(loop);
  }

  set(options: Options) {
    this.#options = { ...this.#options, ...options };
    this.#tint = tintOf(this.#piece.color, this.#options.tint);
    if (this.#audio !== (this.#options.audio ?? undefined))
      this.#follow(this.#options.audio ?? undefined);
    this.#measure();
    this.#read();
  }

  dispose() {
    all.delete(this);
    if (star === this) star = undefined;
    this.#end.abort();
    this.#listening?.abort();
    this.#size.disconnect();
    this.#seen.disconnect();
    if (this.#stage) this.#painter.drop(this.#stage.gl);
    this.#track.remove();
    delete this.#host.dataset["visualizer"];
  }

  get position(): Position {
    const time = this.#time();
    const { peak } = this;
    const words = this.#words();
    const text = !peak
      ? ""
      : time < peak[0]
        ? words.before(clock(Math.ceil(peak[0] - time)))
        : time < peak[1]
          ? words.peak
          : words.after;
    return { time, duration: this.#duration, peak, text, dragging: Boolean(this.#grab?.moved) };
  }

  get peak() {
    return this.#score && (this.#options.peak ?? this.#score.peak);
  }

  get #duration() {
    const own = this.#audio?.duration ?? NaN;
    return this.#score?.duration ?? (Number.isFinite(own) ? own : 0);
  }

  #words(): Words {
    const own =
      this.#options.lang ?? this.#host.closest("[lang]")?.getAttribute("lang")?.slice(0, 2);
    const lang = own === "es" ? "es" : "en";
    return { ...WORDS[lang], ...this.#piece.words[lang], ...this.#options.words };
  }

  // The song

  #follow(audio: HTMLMediaElement | undefined) {
    this.#listening?.abort();
    this.#audio = audio;
    this.#held = undefined;
    this.#beat = { time: audio?.currentTime ?? 0, at: performance.now() };
    if (!audio) return;
    const { signal } = (this.#listening = new AbortController());
    const on = (names: string, run: () => void) => {
      for (const name of names.split(" ")) audio.addEventListener(name, run, { signal });
    };
    on("loadedmetadata durationchange emptied", () => this.#read());
    on("play pause ended timeupdate seeking", () => this.#touch());
    on("seeked emptied", () => {
      this.#beat = { time: audio.currentTime, at: performance.now() };
      if (!this.#grab) this.#held = undefined;
      this.#touch();
    });
  }

  #time() {
    if (this.#held !== undefined) return this.#held;
    const audio = this.#audio;
    if (!audio) return 0;
    const now = performance.now();
    let time = audio.currentTime;
    if (!audio.paused && !audio.seeking) {
      const guess = this.#beat.time + ((now - this.#beat.at) / 1000) * audio.playbackRate;
      time = Math.abs(time - guess) > 0.12 ? time : guess + (time - guess) * 0.1;
    }
    this.#beat = { time, at: now };
    return Math.max(0, Math.min(this.#duration || time, time));
  }

  /** Gets the score once the piece is in sight and there is a song. An audio with `preload="none"` waits to be played. */
  #read() {
    const { score } = this.#options;
    const audio = this.#audio;
    const known = Boolean(audio?.currentSrc) && !Number.isNaN(audio!.duration);
    const source = score ?? (known ? audio!.currentSrc : undefined);
    // Another song, or the last one is gone: what is known is not of this one.
    if (source !== this.#source) this.#forget();
    if (!this.#visible || source === undefined || source === this.#source) return;
    this.#source = source;
    if (typeof source !== "string") return this.#ready(source);
    if (score === undefined && !(audio!.duration <= LONGEST)) {
      const why = Number.isFinite(audio!.duration)
        ? "It is longer than 15 minutes"
        : "It has no end";
      return this.#fail(new Error(`${why}. Pass a score made beforehand.`));
    }
    this.#track.ariaBusy = "true";
    scoreOf(source, score !== undefined).then(
      (made) => source === this.#source && this.#ready(made),
      (error: unknown) => source === this.#source && this.#fail(error),
    );
  }

  #forget() {
    this.#score = this.#source = undefined;
    this.#plain = false;
    this.#dirty = true;
  }

  #ready(score: Score) {
    this.#score = score;
    this.#track.ariaBusy = null;
    this.#touch();
  }

  #fail(error: unknown) {
    this.#plain = true;
    this.#track.ariaBusy = null;
    this.#touch();
    const known = error instanceof Error ? error : new Error(String(error));
    if (this.#options.onError) this.#options.onError(known);
    else console.warn(known);
  }

  // The hand

  #listen() {
    const on = <K extends keyof HTMLElementEventMap>(
      name: K,
      run: (event: HTMLElementEventMap[K]) => void,
    ) => this.#track.addEventListener(name, run, { signal: this.#end.signal });
    on("pointerdown", (event) => {
      if (event.button || !this.#duration) return;
      this.#track.setPointerCapture(event.pointerId);
      this.#grab = { x: event.clientX, time: this.#time(), moved: false };
      this.#track.style.cursor = "grabbing";
      this.#drag(event);
    });
    on("pointermove", (event) => {
      this.#blow(event);
      if (this.#grab) this.#drag(event);
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      on(name, () => {
        const grab = this.#grab;
        this.#grab = undefined;
        this.#track.style.cursor = "grab";
        // Scrolling the page with a finger is not moving the song.
        if (name === "pointercancel") this.#held = undefined;
        else if (grab?.moved && this.#held !== undefined) this.#seek(this.#held);
        this.#touch();
      });
    }
    on("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !this.#duration) return;
      const steps: Record<string, number> = {
        ArrowRight: 5,
        ArrowUp: 5,
        ArrowLeft: -5,
        ArrowDown: -5,
      };
      const wide = this.#duration / 10;
      Object.assign(steps, { PageUp: wide, PageDown: -wide, Home: -Infinity, End: Infinity });
      const step = steps[event.key];
      if (step === undefined) return;
      event.preventDefault();
      // Not to the very end, which would finish the song.
      this.#seek(Math.max(0, Math.min(this.#duration - 0.25, this.#time() + step)));
    });
    this.#calm.addEventListener("change", () => this.#touch(), { signal: this.#end.signal });
  }

  #drag(event: PointerEvent) {
    const grab = this.#grab!;
    const { left, width, height } = this.#track.getBoundingClientRect();
    const travel = this.#plain ? undefined : this.#piece.travel?.(this.#bar, width, height);
    if (travel === undefined) {
      const [from, to] = this.#plain ? [0, 1] : this.#piece.span(this.#bar, width, height);
      grab.moved = true;
      this.#held = (((event.clientX - left) / width - from) / (to - from)) * this.#duration;
    } else {
      if (Math.abs(event.clientX - grab.x) > 3) grab.moved = true;
      if (grab.moved) this.#held = grab.time + ((event.clientX - grab.x) / travel) * this.#duration;
    }
    if (this.#held !== undefined)
      this.#held = Math.max(0, Math.min(this.#duration - 0.05, this.#held));
    this.#touch();
  }

  #seek(time: number) {
    const audio = this.#audio;
    if (!audio) return;
    this.#held = time;
    audio.currentTime = time;
    this.#beat = { time, at: performance.now() };
    // Without a song loaded yet there is no "seeked" to wait for.
    if (!audio.readyState) this.#held = undefined;
    this.#touch();
  }

  #blow({ clientX, clientY, timeStamp }: PointerEvent) {
    const { left, top, height } = this.#track.getBoundingClientRect();
    const hand = this.#hand;
    const passed = Math.max(8, timeStamp - hand.at) / 1000;
    if (passed < 0.12) {
      const speed = (pixels: number) => Math.max(-3, Math.min(3, pixels / height / passed));
      hand.x = (clientX - left) / height;
      hand.y = 1 - (clientY - top) / height;
      hand.dx = speed(clientX - hand.left);
      hand.dy = -speed(clientY - hand.top);
    }
    Object.assign(hand, { at: timeStamp, left: clientX, top: clientY });
    // oxlint-disable-next-line typescript/no-this-alias
    star = this;
  }

  // The picture

  #touch() {
    this.#dirty = true;
    if (this.#visible) this.#read();
  }

  #measure() {
    const { width, height } = this.#track.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    const { shape = "auto", maxPixels = 2.3e6 } = this.#options;
    this.#bar = shape === "auto" ? width / height > 5 : shape === "bar";
    const dense = Math.min(devicePixelRatio, 2) * quality;
    const fit = dense * Math.min(1, Math.sqrt(maxPixels / (width * height * dense * dense)));
    const [w, h] = [Math.max(8, Math.round(width * fit)), Math.max(8, Math.round(height * fit))];
    if (this.#canvas.width !== w || this.#canvas.height !== h) {
      this.#canvas.width = w;
      this.#canvas.height = h;
    }
    this.#dirty = true;
  }

  frame(now: number) {
    const playing = Boolean(this.#audio && !this.#audio.paused && !this.#audio.ended);
    // oxlint-disable-next-line typescript/no-this-alias
    if (playing) star = this;
    this.#tell();
    if (!this.#visible) return;
    const calm = this.#calm.matches || Boolean(this.#options.paused);
    // A scene is always alive. A bar only once it was played or touched: a list of them stays still.
    const alive = !calm && !this.#plain && Boolean(this.#score) && (!this.#bar || star === this);
    const passed = (now - this.#last) / 1000;
    if (alive) {
      if (passed < 1 / (this.#options.maxFps ?? 60) - 0.004) return;
      this.#adapt(passed);
    } else {
      // Once a second is enough to see the song go by.
      if (!this.#dirty && !(playing && passed > 1)) return;
      if (playing && !this.#grab && passed < 0.9 && this.#last && this.#score) return;
    }
    this.#last = now;
    this.#dirty = false;
    this.#draw(now, alive ? Math.min(0.05, passed) : 0, calm);
  }

  /** Fewer pixels for everybody after most of a second below 38 frames. */
  #adapt(passed: number) {
    if (this.#options.maxFps && this.#options.maxFps < 45) return;
    slow = passed > 0.026 && passed < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 45 || quality < 0.5) return;
    quality *= 0.8;
    slow = 0;
    for (const player of all) player.#measure();
  }

  #draw(now: number, passed: number, calm: boolean) {
    const score = this.#score;
    if (!score || this.#plain) return this.#sketch();
    const time = this.#time();
    const follow = passed ? 1 - Math.exp(-passed * 9) : 1;
    const { low, hit } = beatAt(score, time);
    this.#level += (levelAt(score, time) - this.#level) * follow;
    this.#low += (low - this.#low) * follow;
    const { width, height } = this.#canvas;
    const moment: Moment = {
      time,
      width,
      height,
      passed,
      calm,
      hit: calm ? 0 : hit,
      score: this.#options.peak ? { ...score, peak: [...this.#options.peak] } : score,
      bar: this.#bar,
      clock: calm ? 8 : ((now - this.#born) / 1000) % 7200,
      level: calm ? 0.6 : this.#level,
      low: calm ? 0.4 : this.#low,
      hand: this.#hand,
    };
    try {
      if (stage?.lost) {
        stage = undefined;
        if (++losses > 3) throw new Error("The graphics card went away too many times.");
      }
      stage ??= new Stage();
      if (this.#stage && this.#stage !== stage) this.#painter.drop(this.#stage.gl);
      this.#stage = stage;
      stage.draw(this.#painter, moment, this.#tint, this.#ink);
      // A still one gives back what it used. There may be a whole list.
      if (!passed && !calm) this.#painter.drop(stage.gl);
    } catch (error) {
      this.#fail(error);
    }
    this.#hand.dx *= 0.8;
    this.#hand.dy *= 0.8;
  }

  /** Without a graphics card, or without a song that can be read: the bar of always. */
  #sketch() {
    const ink = this.#ink;
    const { width, height } = this.#canvas;
    // The next song is on its way. Until then, the last picture stays.
    if (!this.#plain) return;
    ink.clearRect(0, 0, width, height);
    const share = this.#duration ? this.#time() / this.#duration : 0;
    const count = Math.max(8, Math.round(width / Math.max(6, height / 14)));
    const tall = this.#score ? passages(this.#score, count) : undefined;
    const step = width / count;
    for (let i = 0; i < count; i++) {
      const high = tall ? height * (0.08 + 0.6 * tall[i]) : Math.max(3, height * 0.04);
      ink.fillStyle = this.#options.tint ?? this.#piece.color;
      ink.globalAlpha = i / count < share ? 1 : 0.32;
      ink.fillRect(i * step, (height - high) / 2, tall ? step * 0.55 : step + 0.5, high);
    }
    ink.globalAlpha = 1;
  }

  /** To a screen reader and to the page, only when something they show has changed. */
  #tell() {
    const position = this.position;
    const words = this.#words();
    const spoken = `${clock(position.time)} ${words.of} ${clock(position.duration)}`;
    const told = `${words.position} ${spoken} ${position.text} ${position.dragging}`;
    if (told === this.#told) return;
    this.#told = told;
    this.#track.ariaLabel = words.position;
    this.#track.ariaValueMax = String(Math.round(position.duration));
    this.#track.ariaValueNow = String(Math.round(position.time));
    this.#track.ariaValueText = position.text ? `${spoken}. ${position.text}` : spoken;
    this.#options.onPosition?.(position);
  }
}

function dress(host: HTMLElement) {
  const root = host.getRootNode();
  const place = root instanceof ShadowRoot ? root : document.head;
  if (place.querySelector(`#${SHEET_ID}`)) return;
  const sheet = document.createElement("style");
  sheet.id = SHEET_ID;
  sheet.textContent = SHEET;
  place.prepend(sheet);
}

/** Puts a piece in an element, for as long as the element is on the page or until `dispose`. */
export function mount(element: HTMLElement, piece: Piece, options: Options = {}): Visualizer {
  return new Player(element, piece, options);
}
