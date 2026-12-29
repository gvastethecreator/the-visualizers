#!/usr/bin/env node
import { spawn as e } from "node:child_process";
import { writeFile as a } from "node:fs/promises";
import { extname as r } from "node:path";
import { i, n } from "./shared/words.js";
import { o, t } from "./shared/score.js";
// src/cli.ts
var [s, ...c] = process.argv.slice(2);
s === "score" && c.length || (console.log("Usage: the-visualizers score <song> [more songs]\nWrites <song>.score next to each one. It needs ffmpeg."), process.exit(+!!s));
for (let e of c) try {
	let t = o(await l(e)), s = `${e.slice(0, e.length - r(e).length)}.score`, c = await i(t);
	await a(s, c);
	let [u, d] = t.peak.map((e) => n(e + .5));
	console.log(`${s}  ${Math.round(c.length / 1024)} KB, peak from ${u} to ${d}`);
} catch (a) {
	console.error(`${e}: ${a instanceof Error ? a.message : String(a)}`), process.exitCode = 1;
}
function l(a) {
	return new Promise((r, i) => {
		let n = e("ffmpeg", [
			"-v",
			"error",
			"-i",
			a,
			"-vn",
			"-ac",
			"1",
			"-ar",
			String(t),
			"-f",
			"f32le",
			"-"
		], {
			stdio: [
				"ignore",
				"pipe",
				"pipe"
			],
			windowsHide: !0
		}), o = [], s = "";
		n.stdout.on("data", (e) => o.push(e)), n.stderr.on("data", (e) => s += e.toString()), n.on("error", () => i(/* @__PURE__ */ Error("ffmpeg is not installed or not in the PATH."))), n.on("close", (e) => {
			let a = Buffer.concat(o);
			if (e || a.length < 4) return i(Error(s.trim() || "It has no sound."));
			r(new Float32Array(a.buffer.slice(a.byteOffset, a.byteOffset + (a.length & -4))));
		});
	});
}
