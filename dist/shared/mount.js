import { n as e, r as t, t as n } from "./words.js";
import { a as r, c as i, i as a, n as o, s, t as c } from "./score.js";
import { a as l, i as u, n as d, o as f, r as p, t as m } from "./gl.js";
// src/score/worker.ts?worker&inline
var h = "(function(){let e=22050,t=2048;function*n(n){let r=n.length/e,c=Math.max(2,Math.ceil(r*30)),l=Float32Array.from({length:t},(e,n)=>.5-.5*Math.cos(2*Math.PI*n/t)),d=Array.from({length:65},(n,r)=>38*(10500/38)**(r/64)*t/e),f=new Float32Array(c*64),p=new Float32Array(c),m=new Float32Array(t),h=new Float32Array(t);for(let r=0;r<c;r+=2){let i=Math.round(r/30*e)-t/2,a=Math.round((r+1)/30*e)-t/2;for(let e=0;e<t;e++)m[e]=(n[i+e]??0)*l[e],h[e]=(n[a+e]??0)*l[e];p[r]=o(m),r+1<c&&(p[r+1]=o(h)),u(m,h);for(let e=0;e<64;e++){let n=Math.floor(d[e]),i=Math.max(n+1,Math.ceil(d[e+1])),a=0,o=0;for(let e=n;e<i;e++){let n=t-e;a=Math.max(a,(m[e]+m[n])**2+(h[e]-h[n])**2),o=Math.max(o,(h[e]+h[n])**2+(m[n]-m[e])**2)}let s=e/64*21;f[r*64+e]=10*Math.log10(a+1e-9)+s,r+1<c&&(f[(r+1)*64+e]=10*Math.log10(o+1e-9)+s)}r%64==0&&(yield)}let g=s(f,.997),_=s(p,.97)||1,v=new Uint8Array(c*64);for(let e=0;e<64;e++){let t=0;for(let n=0;n<c;n++)t=Math.max(a((f[n*64+e]-g+46)/46),t*.86),v[n*64+e]=Math.round(t*255)}let y=Uint8Array.from(p,e=>Math.round(a(e/_)*255));return{duration:r,peak:i(r,v,y),energy:v,level:y}}function r(e){let t=n(e);for(;;){let e=t.next();if(e.done)return e.value}}function i(e,t,n){let r=new Float64Array(n.length+1);for(let e=0;e<n.length;e++){let i=0,a=0;for(let n=0;n<14;n++)i+=t[e*64+n];for(let n=45;n<64;n++)a+=t[e*64+n];r[e+1]=r[e]+(n[e]/255)**2*(.7+.5*a/4845+.3*i/3570)}let i=(e,t)=>{let i=Math.max(0,Math.round(e*30)),a=Math.min(n.length,Math.round(t*30));return a>i?(r[a]-r[i])/(a-i):0},a=Math.max(e*.08,Math.min(e*.28,26)),o=(e,t,n,r)=>{let i=-1/0,a=e;for(let o=e;o<t;o+=n){let e=r(o);e>i&&([i,a]=[e,o])}return a},s=o(e*.18,e*.94-a,.2,e=>i(e,e+a)),c=Math.min(4,e*.05),l=o(s-c,s+c,1/30,e=>i(e,e+1.2)-i(e-1.2,e)),u=Math.min(e*.95,l+a*1.25);return[l,o(l+a*.7,u,1/30,e=>i(e-1.2,e)-i(e,e+1.2))]}let a=e=>Math.max(0,Math.min(1,e));function o(e){let n=0;for(let r=t/2-400;r<1424;r++)n+=e[r]**2;return Math.sqrt(n/800)}function s(e,t){let n=Math.ceil(e.length/6e4),r=e.filter((e,t)=>t%n===0).sort();return r[Math.floor((r.length-1)*t)]}let c=Float32Array.from({length:t/2},(e,n)=>Math.cos(2*Math.PI*n/t)),l=Float32Array.from({length:t/2},(e,n)=>Math.sin(2*Math.PI*n/t));function u(e,n){for(let r=1,i=0;r<t;r++){let t=1024;for(;i&t;t>>=1)i^=t;i^=t,r<i&&([e[r],e[i]]=[e[i],e[r]],[n[r],n[i]]=[n[i],n[r]])}for(let r=2;r<=t;r<<=1){let i=r>>1,a=t/r;for(let o=0;o<t;o+=r)for(let t=0;t<i;t++){let r=c[t*a],s=-l[t*a],u=o+t,d=u+i,f=e[d]*r-n[d]*s,p=e[d]*s+n[d]*r;e[d]=e[u]-f,n[d]=n[u]-p,e[u]+=f,n[u]+=p}}}self.onmessage=({data:e})=>{let t=r(e);self.postMessage(t,{transfer:[t.energy.buffer,t.level.buffer]})}})();", g = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", h], { type: "text/javascript;charset=utf-8" });
function _(e) {
	let t;
	try {
		if (!(t = g && (self.URL || self.webkitURL).createObjectURL(g))) throw "";
		let n = new Worker(t, { name: e?.name });
		return n.addEventListener("error", () => {
			(self.URL || self.webkitURL).revokeObjectURL(t);
		}), n;
	} catch {
		return new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(h), { name: e?.name });
	}
}
// src/score/load.ts
async function v(e) {
	typeof e == "string" && (e = await b(e)), e instanceof Blob && (e = await e.arrayBuffer());
	let t = e instanceof ArrayBuffer ? await new OfflineAudioContext(1, 1, c).decodeAudioData(e) : await x(e), n = new Float32Array(t.length);
	for (let e = 0; e < t.numberOfChannels; e++) {
		let r = t.getChannelData(e);
		for (let e = 0; e < n.length; e++) n[e] += r[e] / t.numberOfChannels;
	}
	return await function(e) {
		return new Promise((t) => {
			let n, r = (e) => {
				n?.terminate(), t(e);
			};
			try {
				n = new _(), n.onmessage = ({ data: e }) => r(e), n.onerror = () => r(), n.postMessage(e);
			} catch {
				r();
			}
		});
	}(n) ?? S(n);
}
var y = /* @__PURE__ */ new Map();
async function b(e) {
	let t = await fetch(e);
	if (!t.ok) throw Error(`${e} answered ${t.status}.`);
	return t.arrayBuffer();
}
async function x(e) {
	if (e.sampleRate === 22050) return e;
	let t = new OfflineAudioContext(1, Math.ceil(e.duration * c), c), n = new AudioBufferSourceNode(t, { buffer: e });
	return n.connect(t.destination), n.start(), t.startRendering();
}
async function S(e) {
	let t = s(e);
	for (let e = performance.now();;) {
		let n = t.next();
		if (n.done) return n.value;
		performance.now() - e > 12 && (await new Promise((e) => setTimeout(e)), e = performance.now());
	}
}
// src/stage/stage.ts
var C = 256, w = "uniform sampler2D from; uniform vec2 cell; in vec2 uv; out vec4 color;\nvoid main(){ vec4 s=texture(from,uv)*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; s+=texture(from,uv+d*cell); s+=texture(from,uv+d*cell*2.)*.5; } color=min(s/10.,vec4(60.)); }", T = "uniform sampler2D from; uniform vec2 cell; uniform float keep; in vec2 uv; out vec4 color;\nvoid main(){ vec4 s=texture(from,uv)*4.; s+=2.*(texture(from,uv+vec2(cell.x,0))+texture(from,uv-vec2(cell.x,0))+texture(from,uv+vec2(0,cell.y))+texture(from,uv-vec2(0,cell.y)));\n  s+=texture(from,uv+cell)+texture(from,uv-cell)+texture(from,uv+cell*vec2(1,-1))+texture(from,uv+cell*vec2(-1,1)); color=vec4(s.rgb/16.*keep,1.); }", E = "uniform sampler2D from, glow; uniform mat3 tint; uniform float exposure, bloom, clock, vignette; in vec2 uv; out vec4 color;\nfloat hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }\nvoid main(){ vec3 c=max(tint*mix(texture(from,uv).rgb,texture(glow,uv).rgb,bloom),0.)*exposure; vec2 d=uv-.5; c*=1.-vignette*dot(d,d);\n  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);\n  c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;\n  c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(hash(gl_FragCoord.xy+fract(clock)*91.)-.5)*(.030*(1.-c.g*.6)); color=vec4(c,1.); }", D = class {
	gl;
	#e = document.createElement("canvas");
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = new Uint8Array(C * 64 * 2);
	#i;
	lost = !1;
	constructor() {
		let e = this.#e.getContext("webgl2", {
			alpha: !1,
			antialias: !1,
			powerPreference: "high-performance"
		});
		if (!e || !(e.getExtension("EXT_color_buffer_float") || e.getExtension("EXT_color_buffer_half_float"))) throw Error("This browser does not have the WebGL 2 that the piece needs.");
		this.gl = e, this.#e.addEventListener("webglcontextlost", () => this.lost = !0), this.#i = {
			gl: e,
			noise: function(e) {
				let t = 7, n = Uint8Array.from({ length: 65536 }, () => (t = t * 0x41c64e6d + 12345 & 0x7fffffff) >> 16), r = /* @__PURE__ */ new Uint8Array(131072);
				for (let e = 0; e < 256; e++) for (let t = 0; t < 256; t++) r[(e * 256 + t) * 2] = n[e * 256 + t], r[(e * 256 + t) * 2 + 1] = n[(e - 239 + 256) % 256 * 256 + (t - 37 + 256) % 256];
				return l(e, [256, 256], [
					e.RG8,
					e.RG,
					e.UNSIGNED_BYTE
				], r, { repeat: !0 });
			}(e),
			past: l(e, [64, C], [
				e.RG8,
				e.RG,
				e.UNSIGNED_BYTE
			]),
			program: (e, t, n = m) => this.#o(e, t, n),
			fill: (e, t, n, r) => this.#s(e, t, n, r),
			spread: (e, t, n) => this.#c(e, t, n)
		};
	}
	draw(e, t, n, r) {
		let { gl: i } = this, { width: a, height: o } = t;
		this.#e.width < a && (this.#e.width = a), this.#e.height < o && (this.#e.height = o);
		let { scene: s, glow: c } = this.#l(a, o);
		i.disable(i.BLEND), this.#a(t.score, t.calm ? t.score.peak[0] + 2 : t.time);
		let l = e.paint(this.#i, s, t);
		this.#c(s, c, .92), i.bindFramebuffer(i.FRAMEBUFFER, null), i.viewport(0, 0, a, o), f(i, this.#o("film", E, m), {
			tint: n,
			clock: t.clock,
			exposure: l.exposure,
			bloom: l.bloom,
			vignette: l.vignette
		}, {
			from: s.texture,
			glow: c[0].texture
		}), i.drawArrays(i.TRIANGLES, 0, 3), r.drawImage(this.#e, 0, this.#e.height - o, a, o, 0, 0, a, o);
	}
	#a({ energy: e, level: t }, n) {
		let r = Math.floor(n * 30) + 1;
		this.#r.fill(0);
		for (let n = 0; n < C; n++) {
			let a = r - 255 + n;
			if (!(a < 0 || a >= t.length)) for (let t = 0; t < 64; t++) {
				let r = e[a * 64 + t];
				this.#r[(n * 64 + t) * 2] = r, this.#r[(n * 64 + t) * 2 + 1] = a ? i(r, e[(a - 1) * 64 + t]) : 0;
			}
		}
		let { gl: a } = this;
		a.bindTexture(a.TEXTURE_2D, this.#i.past), a.pixelStorei(a.UNPACK_ALIGNMENT, 1), a.texSubImage2D(a.TEXTURE_2D, 0, 0, 0, 64, C, a.RG, a.UNSIGNED_BYTE, this.#r);
	}
	#o(e, t, n) {
		let r = this.#t.get(e);
		return r || this.#t.set(e, r = d(this.gl, n, t)), r;
	}
	#s(e, t, n, r) {
		let { gl: i } = this;
		i.bindFramebuffer(i.FRAMEBUFFER, e.frame), i.viewport(0, 0, e.width, e.height), f(i, t, n, r), i.drawArrays(i.TRIANGLES, 0, 3);
	}
	#c(e, t, n) {
		let { gl: r } = this, i = ({ width: e, height: t }) => [1 / e, 1 / t], a = e;
		for (let e of t) this.#s(e, this.#o("down", w, m), { cell: i(a) }, { from: a.texture }), a = e;
		r.enable(r.BLEND), r.blendFunc(r.ONE, r.ONE);
		for (let e = t.length - 1; e > 0; e--) this.#s(t[e - 1], this.#o("up", T, m), {
			cell: i(t[e]),
			keep: n
		}, { from: t[e].texture });
		r.disable(r.BLEND);
	}
	#l(e, t) {
		let n = `${e} ${t}`, r = this.#n.get(n);
		if (r) this.#n.delete(n);
		else {
			let n = [];
			for (let r = e >> 1, i = t >> 1; n.length < 7 && (Math.min(r, i) > 3 || !n.length); r >>= 1, i >>= 1) n.push(u(this.gl, r, i));
			r = {
				scene: u(this.gl, e, t),
				glow: n
			};
		}
		if (this.#n.set(n, r), this.#n.size > 3) {
			let [e, { scene: t, glow: n }] = this.#n.entries().next().value;
			p(this.gl, [t, ...n]), this.#n.delete(e);
		}
		return r;
	}
}, 
// src/stage/tint.ts
O = [
	1,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	1
];
function k(e) {
	let t = document.createElement("canvas").getContext("2d", { willReadFrequently: !0 });
	t.canvas.width = t.canvas.height = 1, t.fillStyle = e, t.fillRect(0, 0, 1, 1);
	let [n, r, i] = [...t.getImageData(0, 0, 1, 1).data].map((e) => (e / 255) ** 2.2), a = n - (r + i) / 2, o = (r - i) * Math.sqrt(3) / 2;
	return {
		angle: Math.atan2(o, a),
		amount: Math.hypot(a, o) / (Math.max(n, r, i) || 1)
	};
}
// src/mount.ts
var A = ":where([data-visualizer]){position:relative;display:block;height:20rem;overflow:hidden}", j = "the-visualizers", M, N = 0, P = 1, F = 0, I = /* @__PURE__ */ new Set(), L, R = 0;
function z(e) {
	R = 0;
	for (let t of I) t.frame(e);
	I.size && (R = requestAnimationFrame(z));
}
var B = class {
	#e;
	#t;
	#n = document.createElement("div");
	#r = document.createElement("canvas");
	#i = this.#r.getContext("2d");
	#a;
	#o = matchMedia("(prefers-reduced-motion: reduce)");
	#s = performance.now();
	#c = new AbortController();
	#l = new ResizeObserver(() => this.#U());
	#u = new IntersectionObserver(([e]) => {
		this.#v = e.isIntersecting, this.#H();
	});
	#d = {};
	#f;
	#p;
	#m;
	#h;
	#g = !1;
	#_ = O;
	#v = !1;
	#y = !1;
	#b = !0;
	#x;
	#S = 0;
	#C = 0;
	#w = 0;
	#T;
	#E;
	#D = {
		x: -9,
		y: -9,
		dx: 0,
		dy: 0,
		at: 0,
		left: 0,
		top: 0
	};
	#O = {
		time: 0,
		at: 0
	};
	#k = "";
	constructor(e, t, n) {
		this.#e = e, this.#t = t, this.#a = t.painter(), function(e) {
			let t = e.getRootNode(), n = t instanceof ShadowRoot ? t : document.head;
			if (n.querySelector(`#${j}`)) return;
			let r = document.createElement("style");
			r.id = j, r.textContent = A, n.prepend(r);
		}(e), e.dataset.visualizer = t.name, Object.assign(this.#n.style, {
			position: "absolute",
			inset: "0",
			cursor: "grab",
			touchAction: "pan-y",
			userSelect: "none",
			outlineOffset: "-4px",
			borderRadius: "inherit",
			background: t.ground
		}), this.#r.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit", this.#r.ariaHidden = "true", Object.assign(this.#n, {
			role: "slider",
			tabIndex: 0,
			ariaOrientation: "horizontal",
			ariaValueMin: "0"
		}), this.#n.append(this.#r), e.append(this.#n), this.#R(), this.#l.observe(this.#n), this.#u.observe(this.#n), this.set(n), I.add(this), R ||= requestAnimationFrame(z);
	}
	set(e) {
		this.#d = {
			...this.#d,
			...e
		}, this.#_ = function(e, t) {
			if (!t) return O;
			let [n, r] = [k(e), k(t)], i = r.angle - n.angle, a = Math.min(1.15, r.amount / n.amount), o = Math.cos(i) * a, s = Math.sin(i) * a / Math.sqrt(3), c = (1 - o) / 3;
			return [
				o + c,
				c + s,
				c - s,
				c - s,
				o + c,
				c + s,
				c + s,
				c - s,
				o + c
			];
		}(this.#t.color, this.#d.tint), this.#f !== (this.#d.audio ?? void 0) && this.#M(this.#d.audio ?? void 0), this.#U(), this.#P();
	}
	dispose() {
		I.delete(this), L === this && (L = void 0), this.#c.abort(), this.#p?.abort(), this.#l.disconnect(), this.#u.disconnect(), this.#x && this.#a.drop(this.#x.gl), this.#n.remove(), delete this.#e.dataset.visualizer;
	}
	get position() {
		let t = this.#N(), { peak: n } = this, r = this.#j(), i = n ? t < n[0] ? r.before(e(Math.ceil(n[0] - t))) : t < n[1] ? r.peak : r.after : "";
		return {
			time: t,
			duration: this.#A,
			peak: n,
			text: i,
			dragging: !!this.#E?.moved
		};
	}
	get peak() {
		return this.#m && (this.#d.peak ?? this.#m.peak);
	}
	get #A() {
		let e = this.#f?.duration ?? NaN;
		return this.#m?.duration ?? (Number.isFinite(e) ? e : 0);
	}
	#j() {
		let e = (this.#d.lang ?? this.#e.closest("[lang]")?.getAttribute("lang")?.slice(0, 2)) === "es" ? "es" : "en";
		return {
			...n[e],
			...this.#t.words[e],
			...this.#d.words
		};
	}
	#M(e) {
		if (this.#p?.abort(), this.#f = e, this.#T = void 0, this.#O = {
			time: e?.currentTime ?? 0,
			at: performance.now()
		}, !e) return;
		let { signal: t } = this.#p = new AbortController(), n = (n, r) => {
			for (let i of n.split(" ")) e.addEventListener(i, r, { signal: t });
		};
		n("loadedmetadata durationchange emptied", () => this.#P()), n("play pause ended timeupdate seeking", () => this.#H()), n("seeked emptied", () => {
			this.#O = {
				time: e.currentTime,
				at: performance.now()
			}, this.#E || (this.#T = void 0), this.#H();
		});
	}
	#N() {
		if (this.#T !== void 0) return this.#T;
		let e = this.#f;
		if (!e) return 0;
		let t = performance.now(), n = e.currentTime;
		if (!e.paused && !e.seeking) {
			let r = this.#O.time + (t - this.#O.at) / 1e3 * e.playbackRate;
			n = Math.abs(n - r) > .12 ? n : r + (n - r) * .1;
		}
		return this.#O = {
			time: n,
			at: t
		}, Math.max(0, Math.min(this.#A || n, n));
	}
	#P() {
		let { score: e } = this.#d, n = this.#f, r = !!n?.currentSrc && !Number.isNaN(n.duration), i = e ?? (r ? n.currentSrc : void 0);
		if (i !== this.#h && this.#F(), this.#v && i !== void 0 && i !== this.#h) {
			if (this.#h = i, typeof i != "string") return this.#I(i);
			if (e === void 0 && !(n.duration <= 900)) {
				let e = Number.isFinite(n.duration) ? "It is longer than 15 minutes" : "It has no end";
				return this.#L(/* @__PURE__ */ Error(`${e}. Pass a score made beforehand.`));
			}
			this.#n.ariaBusy = "true", function(e, n) {
				let r = y.get(e);
				if (r) return r;
				let i = n ? b(e).then(t) : v(e);
				return y.set(e, i), i.catch(() => y.delete(e)), y.size > 24 && y.delete(y.keys().next().value), i;
			}(i, e !== void 0).then((e) => i === this.#h && this.#I(e), (e) => i === this.#h && this.#L(e));
		}
	}
	#F() {
		this.#m = this.#h = void 0, this.#g = !1, this.#b = !0;
	}
	#I(e) {
		this.#m = e, this.#n.ariaBusy = null, this.#H();
	}
	#L(e) {
		this.#g = !0, this.#n.ariaBusy = null, this.#H();
		let t = e instanceof Error ? e : Error(String(e));
		this.#d.onError ? this.#d.onError(t) : console.warn(t);
	}
	#R() {
		let e = (e, t) => this.#n.addEventListener(e, t, { signal: this.#c.signal });
		e("pointerdown", (e) => {
			!e.button && this.#A && (this.#n.setPointerCapture(e.pointerId), this.#E = {
				x: e.clientX,
				time: this.#N(),
				moved: !1
			}, this.#n.style.cursor = "grabbing", this.#z(e));
		}), e("pointermove", (e) => {
			this.#V(e), this.#E && this.#z(e);
		});
		for (let t of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) e(t, () => {
			let e = this.#E;
			this.#E = void 0, this.#n.style.cursor = "grab", t === "pointercancel" ? this.#T = void 0 : e?.moved && this.#T !== void 0 && this.#B(this.#T), this.#H();
		});
		e("keydown", (e) => {
			if (e.ctrlKey || e.metaKey || e.altKey || !this.#A) return;
			let t = {
				ArrowRight: 5,
				ArrowUp: 5,
				ArrowLeft: -5,
				ArrowDown: -5
			}, n = this.#A / 10;
			Object.assign(t, {
				PageUp: n,
				PageDown: -n,
				Home: -1e400,
				End: 1e400
			});
			let r = t[e.key];
			r !== void 0 && (e.preventDefault(), this.#B(Math.max(0, Math.min(this.#A - .25, this.#N() + r))));
		}), this.#o.addEventListener("change", () => this.#H(), { signal: this.#c.signal });
	}
	#z(e) {
		let t = this.#E, { left: n, width: r, height: i } = this.#n.getBoundingClientRect(), a = this.#g ? void 0 : this.#t.travel?.(this.#y, r, i);
		if (a === void 0) {
			let [a, o] = this.#g ? [0, 1] : this.#t.span(this.#y, r, i);
			t.moved = !0, this.#T = ((e.clientX - n) / r - a) / (o - a) * this.#A;
		} else Math.abs(e.clientX - t.x) > 3 && (t.moved = !0), t.moved && (this.#T = t.time + (e.clientX - t.x) / a * this.#A);
		this.#T !== void 0 && (this.#T = Math.max(0, Math.min(this.#A - .05, this.#T))), this.#H();
	}
	#B(e) {
		let t = this.#f;
		t && (this.#T = e, t.currentTime = e, this.#O = {
			time: e,
			at: performance.now()
		}, t.readyState || (this.#T = void 0), this.#H());
	}
	#V({ clientX: e, clientY: t, timeStamp: n }) {
		let { left: r, top: i, height: a } = this.#n.getBoundingClientRect(), o = this.#D, s = Math.max(8, n - o.at) / 1e3;
		if (s < .12) {
			let n = (e) => Math.max(-3, Math.min(3, e / a / s));
			o.x = (e - r) / a, o.y = 1 - (t - i) / a, o.dx = n(e - o.left), o.dy = -n(t - o.top);
		}
		Object.assign(o, {
			at: n,
			left: e,
			top: t
		}), L = this;
	}
	#H() {
		this.#b = !0, this.#v && this.#P();
	}
	#U() {
		let { width: e, height: t } = this.#n.getBoundingClientRect();
		if (e < 2 || t < 2) return;
		let { shape: n = "auto", maxPixels: r = 23e5 } = this.#d;
		this.#y = n === "auto" ? e / t > 5 : n === "bar";
		let i = Math.min(devicePixelRatio, 2) * P, a = i * Math.min(1, Math.sqrt(r / (e * t * i * i))), [o, s] = [Math.max(8, Math.round(e * a)), Math.max(8, Math.round(t * a))];
		(this.#r.width !== o || this.#r.height !== s) && (this.#r.width = o, this.#r.height = s), this.#b = !0;
	}
	frame(e) {
		let t = !!(this.#f && !this.#f.paused && !this.#f.ended);
		if (t && (L = this), this.#q(), !this.#v) return;
		let n = this.#o.matches || !!this.#d.paused, r = !n && !this.#g && !!this.#m && (!this.#y || L === this), i = (e - this.#S) / 1e3;
		if (r) {
			if (i < 1 / (this.#d.maxFps ?? 60) - .004) return;
			this.#W(i);
		} else if (!this.#b && !(t && i > 1) || t && !this.#E && i < .9 && this.#S && this.#m) return;
		this.#S = e, this.#b = !1, this.#G(e, r ? Math.min(.05, i) : 0, n);
	}
	#W(e) {
		if (!(this.#d.maxFps && this.#d.maxFps < 45) && !((F = e > .026 && e < .2 ? F + 1 : Math.max(0, F - .5)) < 45 || P < .5)) {
			P *= .8, F = 0;
			for (let e of I) e.#U();
		}
	}
	#G(e, t, n) {
		let r = this.#m;
		if (!r || this.#g) return this.#K();
		let i = this.#N(), s = t ? 1 - Math.exp(-t * 9) : 1, { low: c, hit: l } = o(r, i);
		this.#C += (a(r, i) - this.#C) * s, this.#w += (c - this.#w) * s;
		let { width: u, height: d } = this.#r, f = {
			time: i,
			width: u,
			height: d,
			passed: t,
			calm: n,
			hit: n ? 0 : l,
			score: this.#d.peak ? {
				...r,
				peak: [...this.#d.peak]
			} : r,
			bar: this.#y,
			clock: n ? 8 : (e - this.#s) / 1e3 % 7200,
			level: n ? .6 : this.#C,
			low: n ? .4 : this.#w,
			hand: this.#D
		};
		try {
			if (M?.lost && (M = void 0, ++N > 3)) throw Error("The graphics card went away too many times.");
			M ??= new D(), this.#x && this.#x !== M && this.#a.drop(this.#x.gl), this.#x = M, M.draw(this.#a, f, this.#_, this.#i), !t && !n && this.#a.drop(M.gl);
		} catch (e) {
			this.#L(e);
		}
		this.#D.dx *= .8, this.#D.dy *= .8;
	}
	#K() {
		let e = this.#i, { width: t, height: n } = this.#r;
		if (!this.#g) return;
		e.clearRect(0, 0, t, n);
		let i = this.#A ? this.#N() / this.#A : 0, a = Math.max(8, Math.round(t / Math.max(6, n / 14))), o = this.#m ? r(this.#m, a) : void 0, s = t / a;
		for (let t = 0; t < a; t++) {
			let r = o ? n * (.08 + .6 * o[t]) : Math.max(3, n * .04);
			e.fillStyle = this.#d.tint ?? this.#t.color, e.globalAlpha = t / a < i ? 1 : .32, e.fillRect(t * s, (n - r) / 2, o ? s * .55 : s + .5, r);
		}
		e.globalAlpha = 1;
	}
	#q() {
		let t = this.position, n = this.#j(), r = `${e(t.time)} ${n.of} ${e(t.duration)}`, i = `${n.position} ${r} ${t.text} ${t.dragging}`;
		i !== this.#k && (this.#k = i, this.#n.ariaLabel = n.position, this.#n.ariaValueMax = String(Math.round(t.duration)), this.#n.ariaValueNow = String(Math.round(t.time)), this.#n.ariaValueText = t.text ? `${r}. ${t.text}` : r, this.#d.onPosition?.(t));
	}
};
function V(e, t, n = {}) {
	return new B(e, t, n);
}
export { v as n, V as t };
