/** The moon takes the whole song to cross the sun. The most intense passage is the night in the middle. */
import { FULL } from "../stage/gl";
import type { Moment, Painter, Piece } from "./piece";

/** How far the moon wanders, in suns, while the sun stays hidden. */
const HIDDEN = 0.03;
/** Where it starts and ends, in suns: just before it touches. */
const FAR = 2.12;

const across = [0.012, 0.988] as const;

/** Sun, moon and sea in a moment, in pixels from the lower left corner. */
function skyOf({
  score,
  time,
  width,
  height,
  bar,
}: Pick<Moment, "score" | "time" | "width" | "height" | "bar">) {
  const [from, to] = score.peak;
  if (bar) {
    // The sun waits where the song peaks, goes along with the moon and stays where the peak ends.
    const R = height * 0.235;
    const x = (at: number) => width * (across[0] + (across[1] - across[0]) * (at / score.duration));
    const moon = x(time);
    const sun = Math.max(x(from) + R * HIDDEN, Math.min(x(to) - R * HIDDEN, moon));
    return {
      R,
      H: height,
      sea: height * 0.17,
      sun: [sun, height * 0.6],
      moon: [moon, height * 0.6],
    };
  }
  const tall = width / height < 0.9;
  const R = radius(width, height);
  const y = height * (tall ? 0.63 : 0.605);
  const way = (share: number) => HIDDEN + (FAR - HIDDEN) * Math.max(0, share) ** 0.92;
  const at =
    time < from
      ? -way(1 - time / from)
      : time > to
        ? way((time - to) / (score.duration - to))
        : HIDDEN * (2 * ((time - from) / (to - from)) - 1);
  return {
    R,
    H: tall ? width * 1.25 : height,
    sea: height * (tall ? 0.36 : 0.315),
    sun: [width / 2, y],
    moon: [width / 2 + at * R * 0.965, y - at * R * 0.262],
  };
}

const radius = (width: number, height: number) =>
  Math.min(height * 0.158, width * (width / height < 0.9 ? 0.25 : 0.2));

const ease = (from: number, to: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

const painter = (): Painter => ({
  paint(brush, to, moment) {
    const { R, H, sea, sun, moon } = skyOf(moment);
    const dx = (moon[0] - sun[0]) / R;
    const dy = (moon[1] - sun[1]) / R;
    const apart = Math.hypot(dx, dy);
    // How much of the sun is still in the open.
    const c = Math.max(0, Math.min(1, (apart + 0.034) / 2));
    const open = apart < 0.034 ? 0 : 1 - (2 / Math.PI) * (Math.acos(c) - c * Math.sqrt(1 - c * c));
    const day = open ** 0.42 * (0.35 + 0.65 * open);
    // The last bead of sun, a moment before and a moment after.
    const gem =
      apart > 0.0305 ? Math.exp(-(((apart - 0.05) / 0.055) ** 2)) * ease(0.0305, 0.04, apart) : 0;
    brush.fill(
      to,
      brush.program("eclipse", SHADER, FULL),
      {
        res: [moment.width, moment.height],
        sun,
        moon,
        gemAt: [sun[0] - (dx / (apart || 1)) * R, sun[1] - (dy / (apart || 1)) * R],
        R,
        H,
        sea,
        day,
        gem,
        tot: 1 - ease(0, 0.16, open),
        clock: moment.clock,
        level: moment.level,
        low: moment.low,
        hit: moment.hit,
        since: moment.calm ? 0 : ((moment.time * 30) % 1) / 30,
      },
      { past: brush.past, grainy: brush.noise },
    );
    return {
      exposure: 0.62 + 0.75 * (1 - day),
      bloom: 0.05 - 0.008 * (1 - day),
      vignette: moment.bar ? 0 : 0.7,
    };
  },
  drop() {},
});

export const eclipse: Piece = {
  name: "eclipse",
  color: "#ff7a26",
  ground: "#1a0b08",
  words: {
    en: {
      before: (left) => `${left} to totality`,
      peak: "Totality",
      after: "The light comes back",
    },
    es: {
      before: (left) => `${left} para la totalidad`,
      peak: "Totalidad",
      after: "Vuelve la luz",
    },
  },
  painter,
  span: () => across,
  travel: (bar, width, height) => (bar ? undefined : 4.2 * radius(width, height)),
};

export default eclipse;

const SHADER = `uniform vec2 res, sun, moon, gemAt;
uniform float R, H, sea, since, clock, day, tot, gem, level, low, hit;
uniform sampler2D past, grainy;
out vec4 color;
float n3(vec3 x){ vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f); vec2 uv=p.xy+vec2(37.,239.)*p.z+f.xy; vec2 g=textureLod(grainy,(uv+.5)/256.,0.).yx; return mix(g.x,g.y,f.z); }
float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(7.1,3.7,1.3); a*=.5; } return s; }
float hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
// what sounded at a pitch, some seconds ago
vec2 heard(float f,float ago){ return texture(past,vec2(f,(254.5+(since-ago)*30.)/256.)).rg; }
float stars(vec2 p,float n){ vec2 h=p*n,k=floor(h); float u=hash(k); vec2 d=fract(h)-.2-.6*vec2(hash(k+.76),hash(k+3.6)); float l=dot(d,d); return step(.955,u)*(.25+hash(k-7.))*(exp(-l*900.)+.05*exp(-l*60.))*(.8+.2*sin(clock*3.+u*900.)); }

vec3 corona(vec2 q,float r,float d,vec2 v){
  // field lines leave the poles straight and bend towards the equator
  float s2=2.*v.x*v.y, bend=.34*s2*(1.-exp(-d*1.1));
  float cb=cos(bend), sb=sin(bend); vec2 w=mat2(cb,-sb,sb,cb)*v;
  float drift=clock*.035;
  float lobe=n3(vec3(w*1.55+3.,drift)), lobe2=n3(vec3(w*3.7-5.,drift*1.6));
  float f=clamp(abs(w.y)*.86+.34*(lobe-.45),.01,.97);
  // the song leaves the sun: farther out is longer ago
  float ago=max(0.,d*.62+.10*(lobe2-.5)*min(1.,d*3.));
  vec2 e=heard(f,ago), wide=heard(clamp(f*.5+.04,0.,1.),ago);
  float energy=.62*e.x+.38*wide.x, rise=.6*e.y+.6*wide.y;
  float L=.15+.40*lobe*lobe+.22*lobe2+.85*energy*energy*(.45+lobe);
  float fil=0.; float warp=n3(vec3(w*6.,d*1.4-clock*.10));
  float fr=8., a=.62;
  for(int i=0;i<4;i++){
    float n=n3(vec3(w*fr+warp*1.7+float(i)*9.,d*(.7+.55*float(i))-clock*(.07+.05*float(i))));
    float k=1.-abs(2.*n-1.); fil+=a*k*k*k; fr*=2.25; a*=.74;
  }
  float body=exp(-d/(L*.62+.02));
  float I=body*(.16+1.18*fil*fil+.45*fil)*(.5+.9*energy);
  I+=body*rise*1.5*(.25+fil);
  I+=.62/(1.+d*30.)/(1.+d*6.)*(.55+.5*level);
  float far=clamp(d/(L*1.5+.12),0.,1.);
  vec3 c=mix(vec3(1.,.80,.56),vec3(1.,.36,.085),smoothstep(.02,.55,far));
  c=mix(c,vec3(.78,.07,.025),smoothstep(.45,1.,far));
  return c*I*1.95;
}

vec3 sky(vec2 f){
  vec2 q=(f-sun)/R; float r=length(q); vec2 v=q/max(r,1e-4); float d=max(r-1.,0.);
  float e=max(0.,(f.y-sea)/H); vec2 u=(f-vec2(res.x*.5,sea))/H;
  float night=1.-day;
  vec3 col=mix(vec3(.17,.034,.022),vec3(1.05,.29,.055),exp(-e*3.6))*day;
  col+=mix(vec3(.0045,.0022,.0048),vec3(.36,.062,.014),exp(-e*9.5))*(.35+.65*night)*(.8+.45*low*tot);
  col+=vec3(1.,.42,.11)*1.5*exp(-d*1.05)*day*day + vec3(1.,.62,.27)*2.4*exp(-d*4.6)*day*day;
  col+=vec3(.42,.055,.018)*exp(-d*1.15)*tot*(.32+.5*level);
  // thin high cloud, lit from behind
  float t=clock*.012;
  float c1=fbm(vec3(u.x*1.25+t,e*6.5+.4*n3(vec3(u*2.,t)),2.+t)), c2=fbm(vec3(u.x*3.2-t*1.5,e*17.+c1*3.,6.));
  float cl=smoothstep(.40,.64,c1*.62+c2*.42)*smoothstep(.0,.05,e);
  float lit=day*day*(.18+2.*exp(-d*1.25))+tot*(.035+.30*exp(-d*1.7)*(.5+level))+.25*exp(-e*11.)*night;
  col=mix(col,col*.52+vec3(1.,.33,.10)*lit*(.35+c2),cl*.72);
  col+=vec3(1.,.86,.70)*(stars(u,46.)+.6*stars(u+9.,83.))*pow(night,3.)*smoothstep(.05,.4,e)*(1.-.8*cl)*.9;

  if(tot>.001) col+=corona(q,r,d,v)*tot*(1.-.5*cl*smoothstep(.2,1.2,d));
  if(d<.5&&tot>.001){
    // loops of hydrogen at the edge, kicked by the beat
    float where=smoothstep(.56,.74,n3(vec3(v*3.3+11.,clock*.02)));
    vec2 z=q*9.+2.4*vec2(n3(vec3(q*7.,clock*.22)),n3(vec3(q*7.+5.,clock*.22)));
    float loopy=1.-abs(2.*n3(vec3(z,clock*.12))-1.); loopy=pow(loopy,5.);
    float tall=.035+.11*where*(.55+.8*hit);
    col+=vec3(1.,.10,.075)*tot*(where*(loopy*6.+.7)*exp(-d/tall*1.5)*2.2+5.*exp(-d*75.));
  }
  // the disc of the sun and what the moon leaves of it
  float px=1.4/R, disc=1.-smoothstep(1.-px,1.+px,r);
  float limb=sqrt(max(0.,1.-r*r*.98));
  col=mix(col,vec3(1.,.66,.31)*(9.+17.*limb),disc);
  vec2 m=(f-moon)/R; float mr=length(m); vec2 mv=m/max(mr,1e-4);
  float edge=mr-1.034+.0035*n3(vec3(mv*17.,2.))+.003*n3(vec3(mv*43.,5.));
  float in_=1.-smoothstep(-px,px,edge);
  // earthshine: old seas on the dark side
  float seas=fbm(vec3(m*1.7+4.,1.)), pits=fbm(vec3(m*7.,3.));
  vec3 dark=vec3(.0075,.0032,.0032)*(.25+1.3*smoothstep(.35,.62,seas))*(.6+.8*pits)*sqrt(max(0.,1.-mr*mr*.93));
  dark+=vec3(.105,.026,.012)*day*(.75+.5*pits*seas);
  dark+=vec3(.5,.06,.015)*.05*exp(min(edge,0.)*26.)*tot;
  col=mix(col,dark,in_);
  // the last bead of sun
  vec2 g=(f-gemAt)/R; float gd=length(g); vec2 ga=abs(g);
  col+=vec3(1.,.80,.55)*gem*(.014/(gd*gd+.0006)+.8*exp(-ga.y*30.)*exp(-ga.x*1.35)+.35*exp(-ga.x*42.)*exp(-ga.y*2.6));

  for(int j=0;j<2;j++){
    float i=float(j), x=u.x*(2.1+i*1.7)+i*13.+4.;
    float ridge=fbm(vec3(x,i*3.,.5))+.10*n3(vec3(x*9.,1.,i))+.035*n3(vec3(x*31.,2.,i));
    float side=smoothstep(.05,.95,abs(f.x-sun.x)/H-.05*i);
    float hgt=(.012+.20*side*(.75-.33*i))*ridge+.004;
    vec3 haze=mix(vec3(.55,.15,.04)*day,vec3(.050,.010,.005)*night,.5)+vec3(.24,.05,.014)*exp(-e*22.)*(.3+.7*day);
    vec3 rock=mix(vec3(.010,.005,.006),haze,.58-.42*i);
    col=mix(col,rock,1.-smoothstep(-1.3/H,1.3/H,e-hgt));
  }
  return col;
}

float swell(vec2 p){ // sharp-crested waves, each one pushed by the one before
  float s=0., w=1., total=0., fr=1., ts=1.5, it=0.;
  for(int i=0;i<15;i++){
    vec2 dir=vec2(sin(it),cos(it)); float x=dot(dir,p)*fr+clock*ts; float g=exp(sin(x)-1.);
    p-=dir*g*cos(x)*w*.34; s+=g*w; total+=w; w*=.81; fr*=1.19; ts*=1.06; it+=1232.4;
  }
  return s/total;
}
vec3 water(vec2 f){
  float h=(sea-f.y)/H, z=.16/(h+.0022); vec2 p=vec2((f.x-res.x*.5)/H*z*2.1,z)*5.2;
  float eps=.02+.012*z, a=swell(p); vec2 n=vec2(swell(p+vec2(eps,0.))-a,swell(p+vec2(0.,eps))-a)/eps;
  // every beat comes ashore as one long wave
  float ago=h*3.2; float b0=heard(.07,ago).x, b1=heard(.07,ago+.09).x;
  n.y+=(b0-b1)*1.5*exp(-h*1.5); n*=(.85+.6*low)/(1.+z*.34)*mix(1.,.62,smoothstep(.08,.30,h));
  // fine wind ripples up close, and a grain of roughness so reflections never look cut out
  vec2 k=p*vec2(5.,7.)+vec2(clock*.5,-clock*1.1); n+=(vec2(n3(vec3(k,clock*.6)),n3(vec3(k+40.,clock*.6)))-.5)*.42*exp(-z*.45);
  n+=(vec2(hash(f+fract(clock)*61.),hash(f+9.+fract(clock)*61.))-.5)*.022;
  // a rough surface answers with a short column of sky, not with one point
  vec3 c=vec3(0.); float jit=hash(f+fract(clock)*37.)-.5;
  for(int i=0;i<5;i++){ float k=(float(i)-2.+jit)*.085; vec2 m=n+vec2(k*.35,k);
    c+=min(sky(vec2(f.x+m.x*H*(.16+h*1.1),sea+H*(h*(1.02+m.x*.4)+sqrt(m.y*m.y+.0004)*(.10+h*1.15)+k*(.05+h*.7)+.0015))),vec3(7.))/5.; }
  float face=clamp(h*1.15+n.y*.42+.06,0.,1.), fres=.03+.97*pow(1.-face,4.2);
  return c*fres*vec3(1.05,.74,.54)+vec3(.010,.0045,.005)*(.4+day)+vec3(.10,.017,.006)*exp(-h*22.)*(.4+day);
}
void main(){ vec2 f=gl_FragCoord.xy; vec3 c=f.y>sea?sky(f):water(f); color=vec4(c,1.); }
`;
