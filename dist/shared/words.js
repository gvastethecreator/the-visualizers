async function e({ duration: e, peak: t, energy: r, level: i }) {
	let a = i.length, o = new Uint8Array(a * 65);
	o.set(i);
	for (let e = 0, t = a; e < 64; e++) for (let n = 0, i = 0; n < a; n++, t++) {
		let a = Math.round(r[n * 64 + e] / 255 * 31);
		o[t] = a - i & 31, i = a;
	}
	let s = await n(o, new CompressionStream("deflate-raw")), c = new Uint8Array(20 + s.length), l = new DataView(c.buffer);
	return l.setUint32(0, 827545172, !0), l.setUint32(4, a, !0), [e, ...t].forEach((e, t) => l.setFloat32(8 + t * 4, e, !0)), c.set(s, 20), c;
}
async function t(e) {
	let t = new DataView(e);
	if (e.byteLength < 20 || t.getUint32(0, !0) !== 827545172) throw Error("That file is not a score.");
	let r = t.getUint32(4, !0), i = await n(new Uint8Array(e, 20), new DecompressionStream("deflate-raw"));
	if (i.length !== r * 65) throw Error("That score is not complete.");
	let a = new Uint8Array(r * 64);
	for (let e = 0, t = r; e < 64; e++) for (let n = 0, o = 0; n < r; n++, t++) o = o + i[t] & 31, a[n * 64 + e] = Math.round(o / 31 * 255);
	return {
		duration: t.getFloat32(8, !0),
		peak: [t.getFloat32(12, !0), t.getFloat32(16, !0)],
		energy: a,
		level: i.slice(0, r)
	};
}
async function n(e, t) {
	return new Uint8Array(await new Response(new Blob([e]).stream().pipeThrough(t)).arrayBuffer());
}
// src/words.ts
var r = {
	en: {
		position: "Position in the song",
		of: "of"
	},
	es: {
		position: "Posición en el tema",
		of: "de"
	}
};
function i(e) {
	let t = Math.max(0, Math.floor(e)), n = Math.floor(t / 3600), r = Math.floor(t / 60) % 60, i = String(t % 60).padStart(2, "0");
	return n ? `${n}:${String(r).padStart(2, "0")}:${i}` : `${r}:${i}`;
}
export { e as i, i as n, t as r, r as t };
