import { t } from "./gl.js";
// src/pieces/eclipse.ts
var e = .03, n = [.012, .988];
function r({ score: t, time: r, width: a, height: o, bar: s }) {
	let [c, l] = t.peak;
	if (s) {
		let i = o * .235, s = (e) => a * (n[0] + (n[1] - n[0]) * (e / t.duration)), u = s(r), d = Math.max(s(c) + i * e, Math.min(s(l) - i * e, u));
		return {
			R: i,
			H: o,
			sea: o * .17,
			sun: [d, o * .6],
			moon: [u, o * .6]
		};
	}
	let u = a / o < .9, d = i(a, o), f = o * (u ? .63 : .605), p = (t) => e + 2.0900000000000003 * Math.max(0, t) ** .92, m = r < c ? -p(1 - r / c) : r > l ? p((r - l) / (t.duration - l)) : e * (2 * ((r - c) / (l - c)) - 1);
	return {
		R: d,
		H: u ? a * 1.25 : o,
		sea: o * (u ? .36 : .315),
		sun: [a / 2, f],
		moon: [a / 2 + m * d * .965, f - m * d * .262]
	};
}
var i = (t, e) => Math.min(e * .158, t * (t / e < .9 ? .25 : .2)), a = (t, e, n) => {
	let r = Math.max(0, Math.min(1, (n - t) / (e - t)));
	return r * r * (3 - 2 * r);
}, o = {
	name: "eclipse",
	color: "#ff7a26",
	ground: "#1a0b08",
	words: {
		en: {
			before: (t) => `${t} to totality`,
			peak: "Totality",
			after: "The light comes back"
		},
		es: {
			before: (t) => `${t} para la totalidad`,
			peak: "Totalidad",
			after: "Vuelve la luz"
		}
	},
	painter: () => ({
		paint(e, n, i) {
			let { R: o, H: c, sea: l, sun: u, moon: d } = r(i), f = (d[0] - u[0]) / o, p = (d[1] - u[1]) / o, m = Math.hypot(f, p), h = Math.max(0, Math.min(1, (m + .034) / 2)), g = m < .034 ? 0 : 1 - 2 / Math.PI * (Math.acos(h) - h * Math.sqrt(1 - h * h)), _ = g ** .42 * (.35 + .65 * g), v = m > .0305 ? Math.exp(-(((m - .05) / .055) ** 2)) * a(.0305, .04, m) : 0;
			return e.fill(n, e.program("eclipse", s, t), {
				res: [i.width, i.height],
				sun: u,
				moon: d,
				gemAt: [u[0] - f / (m || 1) * o, u[1] - p / (m || 1) * o],
				R: o,
				H: c,
				sea: l,
				day: _,
				gem: v,
				tot: 1 - a(0, .16, g),
				clock: i.clock,
				level: i.level,
				low: i.low,
				hit: i.hit,
				since: i.calm ? 0 : i.time * 30 % 1 / 30
			}, {
				past: e.past,
				grainy: e.noise
			}), {
				exposure: .62 + .75 * (1 - _),
				bloom: .05 - .008 * (1 - _),
				vignette: i.bar ? 0 : .7
			};
		},
		drop() {}
	}),
	span: () => n,
	travel: (t, e, n) => t ? void 0 : 4.2 * i(e, n)
}, s = "uniform vec2 res, sun, moon, gemAt;\nuniform float R, H, sea, since, clock, day, tot, gem, level, low, hit;\nuniform sampler2D past, grainy;\nout vec4 color;\nfloat n3(vec3 x){ vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f); vec2 uv=p.xy+vec2(37.,239.)*p.z+f.xy; vec2 g=textureLod(grainy,(uv+.5)/256.,0.).yx; return mix(g.x,g.y,f.z); }\nfloat fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(7.1,3.7,1.3); a*=.5; } return s; }\nfloat hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }\n// what sounded at a pitch, some seconds ago\nvec2 heard(float f,float ago){ return texture(past,vec2(f,(254.5+(since-ago)*30.)/256.)).rg; }\nfloat stars(vec2 p,float n){ vec2 h=p*n,k=floor(h); float u=hash(k); vec2 d=fract(h)-.2-.6*vec2(hash(k+.76),hash(k+3.6)); float l=dot(d,d); return step(.955,u)*(.25+hash(k-7.))*(exp(-l*900.)+.05*exp(-l*60.))*(.8+.2*sin(clock*3.+u*900.)); }\n\nvec3 corona(vec2 q,float r,float d,vec2 v){\n  // field lines leave the poles straight and bend towards the equator\n  float s2=2.*v.x*v.y, bend=.34*s2*(1.-exp(-d*1.1));\n  float cb=cos(bend), sb=sin(bend); vec2 w=mat2(cb,-sb,sb,cb)*v;\n  float drift=clock*.035;\n  float lobe=n3(vec3(w*1.55+3.,drift)), lobe2=n3(vec3(w*3.7-5.,drift*1.6));\n  float f=clamp(abs(w.y)*.86+.34*(lobe-.45),.01,.97);\n  // the song leaves the sun: farther out is longer ago\n  float ago=max(0.,d*.62+.10*(lobe2-.5)*min(1.,d*3.));\n  vec2 e=heard(f,ago), wide=heard(clamp(f*.5+.04,0.,1.),ago);\n  float energy=.62*e.x+.38*wide.x, rise=.6*e.y+.6*wide.y;\n  float L=.15+.40*lobe*lobe+.22*lobe2+.85*energy*energy*(.45+lobe);\n  float fil=0.; float warp=n3(vec3(w*6.,d*1.4-clock*.10));\n  float fr=8., a=.62;\n  for(int i=0;i<4;i++){\n    float n=n3(vec3(w*fr+warp*1.7+float(i)*9.,d*(.7+.55*float(i))-clock*(.07+.05*float(i))));\n    float k=1.-abs(2.*n-1.); fil+=a*k*k*k; fr*=2.25; a*=.74;\n  }\n  float body=exp(-d/(L*.62+.02));\n  float I=body*(.16+1.18*fil*fil+.45*fil)*(.5+.9*energy);\n  I+=body*rise*1.5*(.25+fil);\n  I+=.62/(1.+d*30.)/(1.+d*6.)*(.55+.5*level);\n  float far=clamp(d/(L*1.5+.12),0.,1.);\n  vec3 c=mix(vec3(1.,.80,.56),vec3(1.,.36,.085),smoothstep(.02,.55,far));\n  c=mix(c,vec3(.78,.07,.025),smoothstep(.45,1.,far));\n  return c*I*1.95;\n}\n\nvec3 sky(vec2 f){\n  vec2 q=(f-sun)/R; float r=length(q); vec2 v=q/max(r,1e-4); float d=max(r-1.,0.);\n  float e=max(0.,(f.y-sea)/H); vec2 u=(f-vec2(res.x*.5,sea))/H;\n  float night=1.-day;\n  vec3 col=mix(vec3(.17,.034,.022),vec3(1.05,.29,.055),exp(-e*3.6))*day;\n  col+=mix(vec3(.0045,.0022,.0048),vec3(.36,.062,.014),exp(-e*9.5))*(.35+.65*night)*(.8+.45*low*tot);\n  col+=vec3(1.,.42,.11)*1.5*exp(-d*1.05)*day*day + vec3(1.,.62,.27)*2.4*exp(-d*4.6)*day*day;\n  col+=vec3(.42,.055,.018)*exp(-d*1.15)*tot*(.32+.5*level);\n  // thin high cloud, lit from behind\n  float t=clock*.012;\n  float c1=fbm(vec3(u.x*1.25+t,e*6.5+.4*n3(vec3(u*2.,t)),2.+t)), c2=fbm(vec3(u.x*3.2-t*1.5,e*17.+c1*3.,6.));\n  float cl=smoothstep(.40,.64,c1*.62+c2*.42)*smoothstep(.0,.05,e);\n  float lit=day*day*(.18+2.*exp(-d*1.25))+tot*(.035+.30*exp(-d*1.7)*(.5+level))+.25*exp(-e*11.)*night;\n  col=mix(col,col*.52+vec3(1.,.33,.10)*lit*(.35+c2),cl*.72);\n  col+=vec3(1.,.86,.70)*(stars(u,46.)+.6*stars(u+9.,83.))*pow(night,3.)*smoothstep(.05,.4,e)*(1.-.8*cl)*.9;\n\n  if(tot>.001) col+=corona(q,r,d,v)*tot*(1.-.5*cl*smoothstep(.2,1.2,d));\n  if(d<.5&&tot>.001){\n    // loops of hydrogen at the edge, kicked by the beat\n    float where=smoothstep(.56,.74,n3(vec3(v*3.3+11.,clock*.02)));\n    vec2 z=q*9.+2.4*vec2(n3(vec3(q*7.,clock*.22)),n3(vec3(q*7.+5.,clock*.22)));\n    float loopy=1.-abs(2.*n3(vec3(z,clock*.12))-1.); loopy=pow(loopy,5.);\n    float tall=.035+.11*where*(.55+.8*hit);\n    col+=vec3(1.,.10,.075)*tot*(where*(loopy*6.+.7)*exp(-d/tall*1.5)*2.2+5.*exp(-d*75.));\n  }\n  // the disc of the sun and what the moon leaves of it\n  float px=1.4/R, disc=1.-smoothstep(1.-px,1.+px,r);\n  float limb=sqrt(max(0.,1.-r*r*.98));\n  col=mix(col,vec3(1.,.66,.31)*(9.+17.*limb),disc);\n  vec2 m=(f-moon)/R; float mr=length(m); vec2 mv=m/max(mr,1e-4);\n  float edge=mr-1.034+.0035*n3(vec3(mv*17.,2.))+.003*n3(vec3(mv*43.,5.));\n  float in_=1.-smoothstep(-px,px,edge);\n  // earthshine: old seas on the dark side\n  float seas=fbm(vec3(m*1.7+4.,1.)), pits=fbm(vec3(m*7.,3.));\n  vec3 dark=vec3(.0075,.0032,.0032)*(.25+1.3*smoothstep(.35,.62,seas))*(.6+.8*pits)*sqrt(max(0.,1.-mr*mr*.93));\n  dark+=vec3(.105,.026,.012)*day*(.75+.5*pits*seas);\n  dark+=vec3(.5,.06,.015)*.05*exp(min(edge,0.)*26.)*tot;\n  col=mix(col,dark,in_);\n  // the last bead of sun\n  vec2 g=(f-gemAt)/R; float gd=length(g); vec2 ga=abs(g);\n  col+=vec3(1.,.80,.55)*gem*(.014/(gd*gd+.0006)+.8*exp(-ga.y*30.)*exp(-ga.x*1.35)+.35*exp(-ga.x*42.)*exp(-ga.y*2.6));\n\n  for(int j=0;j<2;j++){\n    float i=float(j), x=u.x*(2.1+i*1.7)+i*13.+4.;\n    float ridge=fbm(vec3(x,i*3.,.5))+.10*n3(vec3(x*9.,1.,i))+.035*n3(vec3(x*31.,2.,i));\n    float side=smoothstep(.05,.95,abs(f.x-sun.x)/H-.05*i);\n    float hgt=(.012+.20*side*(.75-.33*i))*ridge+.004;\n    vec3 haze=mix(vec3(.55,.15,.04)*day,vec3(.050,.010,.005)*night,.5)+vec3(.24,.05,.014)*exp(-e*22.)*(.3+.7*day);\n    vec3 rock=mix(vec3(.010,.005,.006),haze,.58-.42*i);\n    col=mix(col,rock,1.-smoothstep(-1.3/H,1.3/H,e-hgt));\n  }\n  return col;\n}\n\nfloat swell(vec2 p){ // sharp-crested waves, each one pushed by the one before\n  float s=0., w=1., total=0., fr=1., ts=1.5, it=0.;\n  for(int i=0;i<15;i++){\n    vec2 dir=vec2(sin(it),cos(it)); float x=dot(dir,p)*fr+clock*ts; float g=exp(sin(x)-1.);\n    p-=dir*g*cos(x)*w*.34; s+=g*w; total+=w; w*=.81; fr*=1.19; ts*=1.06; it+=1232.4;\n  }\n  return s/total;\n}\nvec3 water(vec2 f){\n  float h=(sea-f.y)/H, z=.16/(h+.0022); vec2 p=vec2((f.x-res.x*.5)/H*z*2.1,z)*5.2;\n  float eps=.02+.012*z, a=swell(p); vec2 n=vec2(swell(p+vec2(eps,0.))-a,swell(p+vec2(0.,eps))-a)/eps;\n  // every beat comes ashore as one long wave\n  float ago=h*3.2; float b0=heard(.07,ago).x, b1=heard(.07,ago+.09).x;\n  n.y+=(b0-b1)*1.5*exp(-h*1.5); n*=(.85+.6*low)/(1.+z*.34)*mix(1.,.62,smoothstep(.08,.30,h));\n  // fine wind ripples up close, and a grain of roughness so reflections never look cut out\n  vec2 k=p*vec2(5.,7.)+vec2(clock*.5,-clock*1.1); n+=(vec2(n3(vec3(k,clock*.6)),n3(vec3(k+40.,clock*.6)))-.5)*.42*exp(-z*.45);\n  n+=(vec2(hash(f+fract(clock)*61.),hash(f+9.+fract(clock)*61.))-.5)*.022;\n  // a rough surface answers with a short column of sky, not with one point\n  vec3 c=vec3(0.); float jit=hash(f+fract(clock)*37.)-.5;\n  for(int i=0;i<5;i++){ float k=(float(i)-2.+jit)*.085; vec2 m=n+vec2(k*.35,k);\n    c+=min(sky(vec2(f.x+m.x*H*(.16+h*1.1),sea+H*(h*(1.02+m.x*.4)+sqrt(m.y*m.y+.0004)*(.10+h*1.15)+k*(.05+h*.7)+.0015))),vec3(7.))/5.; }\n  float face=clamp(h*1.15+n.y*.42+.06,0.,1.), fres=.03+.97*pow(1.-face,4.2);\n  return c*fres*vec3(1.05,.74,.54)+vec3(.010,.0045,.005)*(.4+day)+vec3(.10,.017,.006)*exp(-h*22.)*(.4+day);\n}\nvoid main(){ vec2 f=gl_FragCoord.xy; vec3 c=f.y>sea?sky(f):water(f); color=vec4(c,1.); }\n";
export { o as t };
