import { a as e, r as t } from "./score.js";
import { a as n, i as r, r as i } from "./gl.js";
// src/pieces/matches.ts
var a = 160, o = 70, s = (e, t, n) => e ? [.012, .988] : t / n < .9 ? [.06, .94] : [.075, .925];
function c({ bar: e, width: t, height: n }) {
	let r = t / n, i = r < .9, [a, o] = s(e, t, n), c = e ? Math.max(40, Math.min(150, Math.round(r * 11))) : i ? 30 : Math.round(Math.min(76, r * 42));
	return {
		aspect: r,
		count: c,
		left: a * r,
		pitch: (o - a) * r / c,
		base: e ? .1 : i ? .36 : .315,
		tall: e ? 1.35 : i ? .62 : 1,
		most: e ? .46 : i ? .2 : .3,
		rows: e ? 128 : i ? 400 : 300
	};
}
var l = class {
	#e;
	#t;
	#n;
	#r = [];
	#i = 0;
	#a = [];
	#o;
	#s = /* @__PURE__ */ new Float32Array(640);
	paint(t, i, s) {
		let { gl: l } = t, d = c(s);
		(this.#o !== s.score || this.#a.length !== d.count) && (this.#o = s.score, this.#a = e(s.score, d.count));
		let h = s.time / s.score.duration * d.count, g = this.#l(s, d, h);
		this.#t ??= n(l, [a, 1], [
			l.RGBA32F,
			l.RGBA,
			l.FLOAT
		], null, { smooth: !1 }), l.bindTexture(l.TEXTURE_2D, this.#t), l.texSubImage2D(l.TEXTURE_2D, 0, 0, 0, a, 1, l.RGBA, l.FLOAT, this.#s);
		let _ = Math.round(d.rows * d.aspect);
		if ((!this.#e || this.#e.columns !== _ || this.#e.rows !== d.rows || s.calm && this.#e) && (this.#c(l), this.#e = function(e, t, n) {
			let i = (i) => [0, 1].map(() => r(e, t * i, n * i));
			return {
				columns: t,
				rows: n,
				wind: i(1),
				heat: i(2),
				press: i(1),
				spare: r(e, t, n),
				lamp: [
					2,
					4,
					8,
					16,
					32
				].map((i) => r(e, t / i, n / i))
			};
		}(l, _, d.rows), g)) for (let e = 0; e < o; e++) this.#u(t, s, d, 1 / 60);
		if (!s.calm) {
			let e = s.passed ? Math.min(3, Math.max(1, Math.round(s.passed * 60))) : 0;
			for (let n = 0; n < e; n++) this.#u(t, s, d, Math.min(.02, s.passed / e));
		}
		let { heat: v, lamp: y } = this.#e;
		return t.fill(y[0], t.program("lamp", f + p.lamp), {}, { heat: v[0].texture }), t.spread(y[0], y.slice(1), 1), t.fill(i, t.program("row", m), {
			...u(d),
			res: [s.width, s.height],
			clock: s.clock,
			rest: s.bar ? 3.4 : 1.5
		}, {
			heat: v[0].texture,
			sticks: this.#t,
			glow: y[1].texture,
			grainy: t.noise
		}), s.calm || this.#d(t, s, d, h), {
			exposure: .95,
			bloom: .07,
			vignette: s.bar ? 0 : .55
		};
	}
	drop(e) {
		this.#c(e), this.#t && e.deleteTexture(this.#t), this.#n && (e.deleteBuffer(this.#n.buffer), e.deleteVertexArray(this.#n.array)), this.#t = this.#n = void 0, this.#r = [];
	}
	#c(e) {
		let t = this.#e;
		t && i(e, [
			...t.wind,
			...t.heat,
			...t.press,
			...t.lamp,
			t.spare
		]), this.#e = void 0;
	}
	#l({ score: e, time: n, level: r, hit: i, calm: a }, { count: o, most: s }, c) {
		let l = Math.max(10, c);
		for (let u = 0; u < o; u++) {
			let d = (c - u - .35) / o * e.duration, f = d > 0, p = (c - u) / l, m = a ? this.#a[u] * .8 : f ? t(e, .03 + p * .9, n) : 0, h = a ? .6 : r, g = .2 + .85 * m ** 2 * (.35 + .65 * h) + .28 * h + (a ? 0 : Math.exp(-d / .7) * .8 + i * .35 * Math.exp(-p * 5)), _ = Math.abs(Math.sin(u * 91.7) * 43758.5) % 1 - .5;
			this.#s.set([
				s * (.24 + .76 * this.#a[u]),
				f ? Math.min(1.35, g) * Math.min(1, d / .09) : 0,
				f ? .12 + .88 * (1 - Math.exp(-d / 16)) : 0,
				f ? _ * .75 * (1 - Math.exp(-d / 9)) : 0
			], u * 4);
		}
		return c > .35;
	}
	#u(e, { clock: t, hand: n }, r, i) {
		let a = this.#e, { wind: o, heat: s, press: c, spare: l } = a, d = {
			...u(r),
			cell: [1 / a.columns, 1 / a.rows],
			dt: i,
			clock: t,
			wind: [n.x, n.y],
			windTo: [n.dx, n.dy]
		}, m = (t, n, r = s[0]) => e.fill(n, e.program(t, f + p[t]), d, {
			vel: o[0].texture,
			heat: r.texture,
			press: c[0].texture,
			sticks: this.#t
		});
		m("carry", o[1]), o.reverse(), m("curl", l), m("twist", o[1], l), o.reverse(), m("split", l);
		for (let e = 0; e < 18; e++) m("relax", c[1], l), c.reverse();
		m("settle", o[1]), o.reverse(), m("burn", s[1]), s.reverse();
	}
	#d({ gl: e, program: t }, { passed: n, hit: r, level: i, clock: a, height: o }, s, c) {
		let l = Math.floor(c - .5), u = (e, t, n, r, i) => this.#r.push({
			x: s.left + (e + .5) * s.pitch,
			y: s.base + this.#s[Math.max(0, Math.min(s.count - 1, e)) * 4],
			dx: (Math.random() - .5) * t,
			dy: n + Math.random() * n * 1.6,
			life: r,
			size: i + Math.random() * i
		});
		if (n && l >= 0) {
			if (r > .3 && this.#i <= .3) for (let e = 0; e < 9 * r; e++) u(l, .34, .25, 1, .004);
			Math.random() < .1 + .4 * i * Math.min(1, c / 40) && u(Math.floor(Math.random() * (l + 1)), .1, .18, .9, .003);
		}
		this.#i = r;
		for (let e of this.#r) e.dx += (Math.sin(e.y * 19 + a * 3 + e.size * 9e3) * .5 - e.dx * .9) * n, e.dy += (.26 * s.tall - e.dy) * n * 1.2, e.x += e.dx * n, e.y += e.dy * n, e.life -= n * (.45 + e.size * 40);
		if (this.#r = this.#r.filter(({ life: e }) => e > 0).slice(-220), !this.#r.length) return;
		this.#n || (this.#n = {
			buffer: e.createBuffer(),
			array: e.createVertexArray()
		}, e.bindVertexArray(this.#n.array), e.bindBuffer(e.ARRAY_BUFFER, this.#n.buffer), e.enableVertexAttribArray(0), e.vertexAttribPointer(0, 4, e.FLOAT, !1, 0, 0));
		let { program: d, at: f } = t("sparks", h.fs, h.vs), p = Math.min(2.4, s.tall * 1.1);
		e.useProgram(d), e.uniform1f(f.high, o), e.uniform1f(f.aspect, s.aspect), e.bindVertexArray(this.#n.array), e.bindBuffer(e.ARRAY_BUFFER, this.#n.buffer);
		let m = this.#r.flatMap(({ x: e, y: t, life: n, size: r }) => [
			e,
			t,
			Math.min(1, n * 1.6),
			r * p
		]);
		e.bufferData(e.ARRAY_BUFFER, new Float32Array(m), e.DYNAMIC_DRAW), e.enable(e.BLEND), e.blendFunc(e.ONE, e.ONE), e.drawArrays(e.POINTS, 0, this.#r.length), e.disable(e.BLEND), e.bindVertexArray(null);
	}
}, u = ({ aspect: e, count: t, left: n, pitch: r, base: i, tall: a }) => ({
	aspect: e,
	count: t,
	left: n,
	pitch: r,
	base: i,
	tall: a
}), d = {
	name: "matches",
	color: "#ff7a26",
	ground: "#0b0807",
	words: {
		en: {
			before: (e) => `${e} to the loudest part`,
			peak: "The loudest part",
			after: "Burning to the end"
		},
		es: {
			before: (e) => `${e} para lo más fuerte`,
			peak: "Lo más fuerte",
			after: "Arde hasta el final"
		}
	},
	painter: () => new l(),
	span: s
}, f = "\nuniform sampler2D vel, heat, press, sticks;\nuniform vec2 cell; uniform float dt, aspect, clock, count, left, pitch, base, tall;\nuniform vec2 wind, windTo;\nin vec2 uv; out vec4 color;\nfloat hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }\nfloat noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }\n", p = {
	carry: "void main(){\n    vec2 v=texture(vel,uv).xy; vec2 c=texture(vel,uv-dt*v/vec2(aspect,1.)).xy*exp(-dt*.9);\n    float T=texture(heat,uv).r; vec2 p=uv*vec2(aspect,1.);\n    c.y+=dt*T*5.2*tall;\n    float s=7./tall; float a=noise(vec2(p.x*s,p.y*s-clock*3.4)), b=noise(vec2(p.x*s*2.3+9.,p.y*s*2.3-clock*5.2));\n    c.x+=dt*T*((a-.5)*9.+(b-.5)*8.)*tall;\n    vec2 d=p-wind.xy; c+=windTo*exp(-dot(d,d)/(.006*tall+.0008))*dt*60.;\n    color=vec4(c*smoothstep(0.,.01,min(uv.x,1.-uv.x)),0,1); }",
	curl: "void main(){ color=vec4(texture(vel,uv+vec2(cell.x,0)).y-texture(vel,uv-vec2(cell.x,0)).y-texture(vel,uv+vec2(0,cell.y)).x+texture(vel,uv-vec2(0,cell.y)).x,0,0,1); }",
	twist: "void main(){ // heat holds the curl here\n    float l=abs(texture(heat,uv-vec2(cell.x,0)).r),r=abs(texture(heat,uv+vec2(cell.x,0)).r),b=abs(texture(heat,uv-vec2(0,cell.y)).r),t=abs(texture(heat,uv+vec2(0,cell.y)).r);\n    vec2 g=vec2(t-b,l-r); g/=length(g)+1e-3; color=vec4(texture(vel,uv).xy+g*texture(heat,uv).r*dt*6.5,0,1); }",
	split: "void main(){ color=vec4(.5*(texture(vel,uv+vec2(cell.x,0)).x-texture(vel,uv-vec2(cell.x,0)).x+texture(vel,uv+vec2(0,cell.y)).y-texture(vel,uv-vec2(0,cell.y)).y),0,0,1); }",
	relax: "void main(){ color=vec4(.25*(texture(press,uv-vec2(cell.x,0)).r+texture(press,uv+vec2(cell.x,0)).r+texture(press,uv-vec2(0,cell.y)).r+texture(press,uv+vec2(0,cell.y)).r-texture(heat,uv).r),0,0,1); }",
	lamp: "void main(){ float T=texture(heat,uv).r; color=vec4(vec3(1.,.34,.07)*(smoothstep(.05,.9,T)*1.6+smoothstep(.6,1.2,T)*2.),1.); }",
	settle: "void main(){ color=vec4(texture(vel,uv).xy-.5*vec2(texture(press,uv+vec2(cell.x,0)).r-texture(press,uv-vec2(cell.x,0)).r,texture(press,uv+vec2(0,cell.y)).r-texture(press,uv-vec2(0,cell.y)).r),0,1); }",
	burn: "void main(){\n    vec2 v=texture(vel,uv).xy, p=uv*vec2(aspect,1.); float T=texture(heat,uv-dt*v/vec2(aspect,1.)).r;\n    T=max(0.,T-dt*(1.25+2.1*T)/sqrt(tall));\n    float i=floor((p.x-left)/pitch);\n    if(i>=0.&&i<count){ vec4 s=texelFetch(sticks,ivec2(int(i),0),0);\n      if(s.y>0.){ vec2 d=p-vec2(left+(i+.5)*pitch+s.w*pitch,base+s.x);\n        d.x/=pitch*.62; d.y=(d.y-.008*tall)/((.016+.055*s.y)*tall);\n        float n=.72+.5*noise(vec2(i*3.7,clock*9.)); T=max(T,s.y*n*1.25*smoothstep(1.,.25,length(d))); } }\n    color=vec4(T,0,0,1); }"
}, m = "\nuniform sampler2D heat, sticks, glow, grainy;\nuniform vec2 res; uniform float aspect, clock, count, left, pitch, base, tall, rest;\nout vec4 color;\nfloat hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }\nfloat noise(vec2 p){ return textureLod(grainy,p/256.,0.).r; }\nvec3 flame(float T){\n  return vec3(1.,.155,.018)*smoothstep(.035,.42,T)*.75+vec3(1.,.40,.065)*pow(smoothstep(.18,.90,T),1.5)*2.1+vec3(1.,.70,.30)*pow(smoothstep(.68,1.3,T),1.6)*3.6;\n}\nvec4 stick(vec2 p,vec3 light,float slope){\n  vec4 best=vec4(0.); float px=1.2/res.y;\n  float at=floor((p.x-left)/pitch);\n  for(float k=-1.;k<2.;k++){\n    float i=at+k; if(i<0.||i>=count)continue;\n    vec4 s=texelFetch(sticks,ivec2(int(i),0),0);\n    float y=(p.y-base)/s.x; if(y<-.02||y>1.25)continue;\n    float h1=hash(vec2(i,3.)), w=pitch*.15;\n    float lean=s.w*pitch*y*y+(h1-.5)*pitch*.10*y;\n    float x=p.x-(left+(i+.5)*pitch+lean);\n    float body=max(abs(x)-w,p.y-base-s.x); body=max(body,base-p.y);\n    vec2 hd=vec2(x,(p.y-base-s.x)*.60); float head=length(hd)-pitch*.27*(1.-.28*s.z);\n    float cov=1.-smoothstep(-px,px,min(body,head)); if(cov<=0.)continue;\n    float isHead=1.-smoothstep(-px,px,head), nx=clamp(x/(isHead>.5?pitch*.27:w),-1.,1.), round=sqrt(max(0.,1.-nx*nx));\n    float grain=noise(vec2(x/pitch*60.+i*17.,p.y*46.))*.6+noise(vec2(x/pitch*160.,p.y*18.+i*5.))*.4;\n    vec3 wood=mix(vec3(.50,.27,.115),vec3(.78,.50,.26),grain);\n    // charcoal eats the stick from the head down, with a live edge\n    float line=1.-s.z*.62, rough=(noise(vec2(x/pitch*50.+i*7.,p.y*150.))-.5)*.07, burnt=smoothstep(line-.02,line+.02,y+rough);\n    float cr=noise(vec2(x*900.+i*31.,p.y*420.));\n    vec3 m=mix(wood,vec3(.020,.014,.012)*(.5+1.3*cr),burnt*step(.001,s.z));\n    vec3 cap=mix(vec3(.50,.028,.018)*(.65+.7*noise(p*900.)),vec3(.018,.012,.011),smoothstep(0.,.05,s.z));\n    m=mix(m,cap,isHead);\n    vec3 c=m*(light*(.42+.85*round+nx*slope*.8)+rest*vec3(.21,.165,.135)*(.25+.9*round*(.6-.55*nx)));\n    float edge=exp(-pow((y+rough-line)/.022,2.))*step(.001,s.z)*(1.-s.z*.25);\n    c+=vec3(1.,.16,.02)*edge*(1.5+2.2*noise(vec2(i*9.+x*300.,clock*22.)))*(.5+.8*s.y);\n    c+=vec3(1.,.13,.015)*burnt*step(.001,s.z)*pow(noise(vec2(x*700.+i*13.,p.y*300.-clock*3.)),4.)*(1.1*s.y);\n    best=mix(best,vec4(c,1.),cov);\n  }\n  return best;\n}\nvoid main(){\n  vec2 p=gl_FragCoord.xy/res.y; float under=step(p.y,base);\n  vec2 q=vec2(p.x,mix(p.y,2.*base-p.y,under)); float deep=max(0.,base-p.y);\n  if(under>.5) q.x+=(noise(p*vec2(90.,420.))-.5)*.05*deep;\n  vec2 uv=q/vec2(aspect,1.);\n  vec3 light=textureLod(glow,vec2(p.x/aspect,mix(p.y,base+.02,under)),0.).rgb;\n  float slope=clamp((textureLod(glow,uv+vec2(.03/aspect,0.),0.).r-textureLod(glow,uv-vec2(.03/aspect,0.),0.).r)*4./(light.r*8.+.02),-1.,1.);\n  // the room: dark plaster behind, dark varnish below\n  float wall=noise(p*vec2(130.,150.))*.35+noise(p*39.)*.4+noise(p*460.)*.25;\n  vec3 c=vec3(.0072,.0062,.0058)+light*vec3(.36,.27,.22)*(.075+.15*wall);\n  vec4 s=stick(q,light*2.6,slope);\n  // one texture lookup is soft, the licks get their edge from the noise that rides with them\n  float T; \n  if(under<.5){ float n=noise(vec2(q.x*150./tall,q.y*85./tall-clock*85.))-.5, m=noise(vec2(q.x*420./tall,q.y*200./tall-clock*190.))-.5;\n    T=textureLod(heat,uv+vec2(n*.006*tall/aspect,0.),0.).r; T*=1.+.55*n+.28*m; }\n  else { T=0.; for(float k=-2.;k<3.;k++) T+=textureLod(heat,uv+vec2(k*deep*.035/aspect,abs(k)*deep*.10),0.).r/5.; }\n  if(under<.5){ c=mix(c,s.rgb,s.a); c+=flame(T); }\n  else { float f=.30*exp(-deep*5.5/tall)+.02; vec3 floor_=vec3(.0065,.0052,.0048)+light*vec3(.34,.22,.15)*(.05+.10*noise(vec2(p.x*26.,p.y*640.)));\n    c=floor_+(s.rgb*s.a*1.0+flame(T)*.8)*f; c*=1.-.6*smoothstep(0.,.004*tall,.004*tall-deep)*s.a; }\n  color=vec4(c,1.);\n}\n", h = {
	vs: "layout(location=0) in vec4 a; uniform float high, aspect; out float heat; void main(){ gl_Position=vec4(a.x/aspect*2.-1.,a.y*2.-1.,0,1); gl_PointSize=max(2.,high*a.w); heat=a.z; }",
	fs: "in float heat; out vec4 color; void main(){ vec2 d=gl_PointCoord-.5; float l=exp(-dot(d,d)*22.)*smoothstep(.5,.3,length(d)); color=vec4(vec3(1.,.30,.05)*l*heat*9.+vec3(1.,.7,.35)*l*l*heat*heat*12.,1.); }"
};
export { d as t };
