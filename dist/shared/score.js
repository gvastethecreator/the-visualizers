var e = 22050, t = 2048;
function* n(n) {
	let r = n.length / e, i = Math.max(2, Math.ceil(r * 30)), a = Float32Array.from({ length: t }, (e, n) => .5 - .5 * Math.cos(2 * Math.PI * n / t)), o = Array.from({ length: 65 }, (n, r) => 38 * (10500 / 38) ** (r / 64) * t / e), s = new Float32Array(i * 64), c = new Float32Array(i), f = new Float32Array(t), p = new Float32Array(t);
	for (let r = 0; r < i; r += 2) {
		let l = Math.round(r / 30 * e) - t / 2, d = Math.round((r + 1) / 30 * e) - t / 2;
		for (let e = 0; e < t; e++) f[e] = (n[l + e] ?? 0) * a[e], p[e] = (n[d + e] ?? 0) * a[e];
		c[r] = u(f), r + 1 < i && (c[r + 1] = u(p)), m(f, p);
		for (let e = 0; e < 64; e++) {
			let n = Math.floor(o[e]), a = Math.max(n + 1, Math.ceil(o[e + 1])), c = 0, l = 0;
			for (let e = n; e < a; e++) {
				let n = t - e;
				c = Math.max(c, (f[e] + f[n]) ** 2 + (p[e] - p[n]) ** 2), l = Math.max(l, (p[e] + p[n]) ** 2 + (f[n] - f[e]) ** 2);
			}
			let u = e / 64 * 21;
			s[r * 64 + e] = 10 * Math.log10(c + 1e-9) + u, r + 1 < i && (s[(r + 1) * 64 + e] = 10 * Math.log10(l + 1e-9) + u);
		}
		r % 64 == 0 && (yield);
	}
	let h = d(s, .997), g = d(c, .97) || 1, _ = new Uint8Array(i * 64);
	for (let e = 0; e < 64; e++) {
		let t = 0;
		for (let n = 0; n < i; n++) t = Math.max(l((s[n * 64 + e] - h + 46) / 46), t * .86), _[n * 64 + e] = Math.round(t * 255);
	}
	let v = Uint8Array.from(c, (e) => Math.round(l(e / g) * 255));
	return {
		duration: r,
		peak: function(e, t, n) {
			let r = new Float64Array(n.length + 1);
			for (let e = 0; e < n.length; e++) {
				let i = 0, a = 0;
				for (let n = 0; n < 14; n++) i += t[e * 64 + n];
				for (let n = 45; n < 64; n++) a += t[e * 64 + n];
				r[e + 1] = r[e] + (n[e] / 255) ** 2 * (.7 + .5 * a / 4845 + .3 * i / 3570);
			}
			let i = (e, t) => {
				let i = Math.max(0, Math.round(e * 30)), a = Math.min(n.length, Math.round(t * 30));
				return a > i ? (r[a] - r[i]) / (a - i) : 0;
			}, a = Math.max(e * .08, Math.min(e * .28, 26)), o = (e, t, n, r) => {
				let i = -1e400, a = e;
				for (let o = e; o < t; o += n) {
					let e = r(o);
					e > i && ([i, a] = [e, o]);
				}
				return a;
			}, s = o(e * .18, e * .94 - a, .2, (e) => i(e, e + a)), c = Math.min(4, e * .05), l = o(s - c, s + c, 1 / 30, (e) => i(e, e + 1.2) - i(e - 1.2, e)), u = Math.min(e * .95, l + a * 1.25);
			return [l, o(l + a * .7, u, 1 / 30, (e) => i(e - 1.2, e) - i(e, e + 1.2))];
		}(r, _, v),
		energy: _,
		level: v
	};
}
function r(e) {
	let t = n(e);
	for (;;) {
		let e = t.next();
		if (e.done) return e.value;
	}
}
function i({ level: e }, t) {
	let n = Array.from({ length: t }, (n, r) => {
		let i = Math.floor(r / t * e.length), a = Math.max(i + 1, Math.floor((r + 1) / t * e.length)), o = 0;
		for (let t = i; t < a; t++) o += e[t] ** 2;
		return Math.sqrt(o / (a - i));
	}), r = Math.max(...n) || 1, i = Math.min(...n) * .6;
	return n.map((e) => l((e - i) / (r - i || 1)) ** 1.15);
}
function a({ level: e }, t) {
	let n = Math.max(0, Math.min(e.length - 1.001, t * 30)), r = Math.floor(n);
	return (e[r] + (e[r + 1] - e[r]) * (n - r)) / 255;
}
function o({ energy: e, level: t }, n, r) {
	return e[Math.max(0, Math.min(t.length - 1, Math.round(r * 30))) * 64 + Math.round(l(n) * 63)] / 255;
}
function s({ energy: e, level: t }, n) {
	let r = Math.max(0, Math.min(t.length - 1, Math.round(n * 30))), i = 0, a = 0;
	for (let t = 0; t < 64; t++) {
		let n = e[r * 64 + t];
		t < 14 && (i += n), a += c(n, r ? e[(r - 1) * 64 + t] : n) * (t < 14 ? 2.6 : .8);
	}
	return {
		low: i / 3570,
		hit: Math.min(1, a / 64 / 255 * 2.4)
	};
}
var c = (e, t) => Math.min(255, Math.max(0, e - t - 9) * 2.4), l = (e) => Math.max(0, Math.min(1, e));
function u(e) {
	let n = 0;
	for (let r = t / 2 - 400; r < 1424; r++) n += e[r] ** 2;
	return Math.sqrt(n / 800);
}
function d(e, t) {
	let n = Math.ceil(e.length / 6e4), r = e.filter((e, t) => t % n === 0).sort();
	return r[Math.floor((r.length - 1) * t)];
}
var f = Float32Array.from({ length: t / 2 }, (e, n) => Math.cos(2 * Math.PI * n / t)), p = Float32Array.from({ length: t / 2 }, (e, n) => Math.sin(2 * Math.PI * n / t));
function m(e, n) {
	for (let r = 1, i = 0; r < t; r++) {
		let t = 1024;
		for (; i & t; t >>= 1) i ^= t;
		i ^= t, r < i && ([e[r], e[i]] = [e[i], e[r]], [n[r], n[i]] = [n[i], n[r]]);
	}
	for (let r = 2; r <= t; r <<= 1) {
		let i = r >> 1, a = t / r;
		for (let o = 0; o < t; o += r) for (let t = 0; t < i; t++) {
			let r = f[t * a], s = -p[t * a], c = o + t, l = c + i, u = e[l] * r - n[l] * s, d = e[l] * s + n[l] * r;
			e[l] = e[c] - u, n[l] = n[c] - d, e[c] += u, n[c] += d;
		}
	}
}
export { i as a, c, a as i, s as n, r as o, o as r, n as s, e as t };
