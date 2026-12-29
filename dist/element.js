import { t } from "./shared/mount.js";
import { t as e } from "./shared/eclipse.js";
import { t as n } from "./shared/matches.js";
// src/element.ts
var r = "the-visualizer", i = {
	eclipse: e,
	matches: n
};
typeof customElements < "u" && !customElements.get(r) && customElements.define(r, class extends HTMLElement {
	static observedAttributes = [
		"piece",
		"audio",
		"score",
		"shape",
		"tint",
		"lang",
		"paused"
	];
	visualizer;
	connectedCallback() {
		queueMicrotask(() => this.#e());
	}
	disconnectedCallback() {
		this.visualizer?.dispose(), this.visualizer = void 0;
	}
	attributeChangedCallback(t) {
		if (this.visualizer) {
			if (t !== "piece") return this.visualizer.set(this.#t());
			this.disconnectedCallback(), this.#e();
		}
	}
	#e() {
		if (!this.isConnected || this.visualizer) return;
		let e = i[this.getAttribute("piece") ?? "eclipse"];
		if (!e) throw Error(`There is no piece called "${this.getAttribute("piece")}".`);
		this.visualizer = t(this, e, this.#t()), document.readyState === "loading" && document.addEventListener("DOMContentLoaded", () => this.visualizer?.set(this.#t()), { once: !0 });
	}
	#t() {
		let t = (t) => this.getAttribute(t) ?? void 0, e = document.getElementById(t("audio") ?? ""), n = t("lang");
		return {
			audio: e instanceof HTMLMediaElement ? e : void 0,
			score: t("score"),
			shape: t("shape"),
			tint: t("tint"),
			paused: this.hasAttribute("paused"),
			lang: n === "es" || n === "en" ? n : void 0
		};
	}
});
