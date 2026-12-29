/** `<audio id="song" src="song.mp3" controls></audio> <the-visualizer piece="eclipse" audio="song"></the-visualizer>` */
import { mount, type Options, type Visualizer } from "./mount";
import { eclipse } from "./pieces/eclipse";
import { matches } from "./pieces/matches";

export interface TheVisualizerElement extends HTMLElement {
  readonly visualizer: Visualizer | undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    "the-visualizer": TheVisualizerElement;
  }
}

const TAG = "the-visualizer";
const PIECES = { eclipse, matches };

// A server also imports this file.
if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
  customElements.define(
    TAG,
    class extends HTMLElement implements TheVisualizerElement {
      static readonly observedAttributes = [
        "piece",
        "audio",
        "score",
        "shape",
        "tint",
        "lang",
        "paused",
      ];
      visualizer: Visualizer | undefined;

      connectedCallback() {
        // The audio may come after it in the page.
        queueMicrotask(() => this.#start());
      }

      disconnectedCallback() {
        this.visualizer?.dispose();
        this.visualizer = undefined;
      }

      attributeChangedCallback(name: string) {
        if (!this.visualizer) return;
        if (name !== "piece") return this.visualizer.set(this.#options());
        this.disconnectedCallback();
        this.#start();
      }

      #start() {
        if (!this.isConnected || this.visualizer) return;
        const piece = PIECES[(this.getAttribute("piece") ?? "eclipse") as keyof typeof PIECES];
        if (!piece) throw new Error(`There is no piece called "${this.getAttribute("piece")}".`);
        this.visualizer = mount(this, piece, this.#options());
        if (document.readyState === "loading") {
          document.addEventListener(
            "DOMContentLoaded",
            () => this.visualizer?.set(this.#options()),
            { once: true },
          );
        }
      }

      #options(): Options {
        const text = (name: string) => this.getAttribute(name) ?? undefined;
        const audio = document.getElementById(text("audio") ?? "");
        const lang = text("lang");
        return {
          audio: audio instanceof HTMLMediaElement ? audio : undefined,
          score: text("score"),
          shape: text("shape") as Options["shape"],
          tint: text("tint"),
          paused: this.hasAttribute("paused"),
          lang: lang === "es" || lang === "en" ? lang : undefined,
        };
      }
    },
  );
}
