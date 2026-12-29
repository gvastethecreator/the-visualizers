/**
 * The song as a row of matches, each as tall as its passage is loud. The song lights them. The
 * fire is a fluid of its own: it rises, it curls and the hand can blow it.
 */
import { energyAt, passages, type Score } from "../score/score";
import { drop, target, texture, type GL, type Target, type Values } from "../stage/gl";
import type { Brush, Moment, Painter, Piece } from "./piece";

/** The most that fit in a row. */
const MOST = 160;
/** Enough steps for a fire that has just been drawn to look like it was already burning. */
const WARM = 70;

interface Fire {
  columns: number;
  rows: number;
  /** Where each of these comes from is first, and where it goes is second. */
  wind: Target[];
  heat: Target[];
  press: Target[];
  spare: Target;
  lamp: Target[];
}
interface Spark {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  size: number;
}

const span: Piece["span"] = (bar, width, height) =>
  bar ? [0.012, 0.988] : width / height < 0.9 ? [0.06, 0.94] : [0.075, 0.925];

/** Everything is measured in heights of the picture. */
function rowOf({ bar, width, height }: Pick<Moment, "bar" | "width" | "height">) {
  const aspect = width / height;
  const narrow = aspect < 0.9;
  const [from, to] = span(bar, width, height);
  const count = bar
    ? Math.max(40, Math.min(MOST - 10, Math.round(aspect * 11)))
    : narrow
      ? 30
      : Math.round(Math.min(76, aspect * 42));
  return {
    aspect,
    count,
    left: from * aspect,
    pitch: ((to - from) * aspect) / count,
    base: bar ? 0.1 : narrow ? 0.36 : 0.315,
    tall: bar ? 1.35 : narrow ? 0.62 : 1,
    most: bar ? 0.46 : narrow ? 0.2 : 0.3,
    rows: bar ? 128 : narrow ? 400 : 300,
  };
}
type Row = ReturnType<typeof rowOf>;

class Matches implements Painter {
  #fire?: Fire;
  #table?: WebGLTexture;
  #points?: { buffer: WebGLBuffer; array: WebGLVertexArrayObject };
  #sparks: Spark[] = [];
  #struck = 0;
  #heights: number[] = [];
  #of?: Score;
  /** Height, heat, how burnt and how bent, for each match. */
  #matches = new Float32Array(MOST * 4);

  paint(brush: Brush, to: Target, moment: Moment) {
    const { gl } = brush;
    const row = rowOf(moment);
    if (this.#of !== moment.score || this.#heights.length !== row.count) {
      this.#of = moment.score;
      this.#heights = passages(moment.score, row.count);
    }
    const head = (moment.time / moment.score.duration) * row.count;
    const lit = this.#light(moment, row, head);
    this.#table ??= texture(gl, [MOST, 1], [gl.RGBA32F, gl.RGBA, gl.FLOAT], null, {
      smooth: false,
    });
    gl.bindTexture(gl.TEXTURE_2D, this.#table);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MOST, 1, gl.RGBA, gl.FLOAT, this.#matches);

    const columns = Math.round(row.rows * row.aspect);
    const fresh = !this.#fire || this.#fire.columns !== columns || this.#fire.rows !== row.rows;
    if (fresh || (moment.calm && this.#fire)) {
      this.#quench(gl);
      this.#fire = kindle(gl, columns, row.rows);
      if (lit) for (let i = 0; i < WARM; i++) this.#burn(brush, moment, row, 1 / 60);
    }
    if (!moment.calm) {
      const steps = moment.passed ? Math.min(3, Math.max(1, Math.round(moment.passed * 60))) : 0;
      for (let i = 0; i < steps; i++)
        this.#burn(brush, moment, row, Math.min(1 / 50, moment.passed / steps));
    }

    const { heat, lamp } = this.#fire!;
    brush.fill(lamp[0], brush.program("lamp", FIELD + PASS.lamp), {}, { heat: heat[0].texture });
    brush.spread(lamp[0], lamp.slice(1), 1);
    brush.fill(
      to,
      brush.program("row", ROW),
      {
        ...shapeOf(row),
        res: [moment.width, moment.height],
        clock: moment.clock,
        rest: moment.bar ? 3.4 : 1.5,
      },
      { heat: heat[0].texture, sticks: this.#table, glow: lamp[1].texture, grainy: brush.noise },
    );
    if (!moment.calm) this.#fly(brush, moment, row, head);
    return { exposure: 0.95, bloom: 0.07, vignette: moment.bar ? 0 : 0.55 };
  }

  drop(gl: GL) {
    this.#quench(gl);
    if (this.#table) gl.deleteTexture(this.#table);
    if (this.#points) {
      gl.deleteBuffer(this.#points.buffer);
      gl.deleteVertexArray(this.#points.array);
    }
    this.#table = this.#points = undefined;
    this.#sparks = [];
  }

  #quench(gl: GL) {
    const fire = this.#fire;
    if (fire) drop(gl, [...fire.wind, ...fire.heat, ...fire.press, ...fire.lamp, fire.spare]);
    this.#fire = undefined;
  }

  /** How each match is right now. Says whether any is burning. */
  #light({ score, time, level, hit, calm }: Moment, { count, most }: Row, head: number) {
    const burning = Math.max(10, head);
    for (let i = 0; i < count; i++) {
      const age = ((head - i - 0.35) / count) * score.duration;
      const on = age > 0;
      const back = (head - i) / burning;
      // From the hand back, the low notes and then the high ones.
      const sound = calm
        ? this.#heights[i] * 0.8
        : on
          ? energyAt(score, 0.03 + back * 0.9, time)
          : 0;
      const loud = calm ? 0.6 : level;
      const heat =
        0.2 +
        0.85 * sound ** 2 * (0.35 + 0.65 * loud) +
        0.28 * loud +
        (calm ? 0 : Math.exp(-age / 0.7) * 0.8 + hit * 0.35 * Math.exp(-back * 5));
      const bend = (Math.abs(Math.sin(i * 91.7) * 43758.5) % 1) - 0.5;
      this.#matches.set(
        [
          most * (0.24 + 0.76 * this.#heights[i]),
          on ? Math.min(1.35, heat) * Math.min(1, age / 0.09) : 0,
          on ? 0.12 + 0.88 * (1 - Math.exp(-age / 16)) : 0,
          on ? bend * 0.75 * (1 - Math.exp(-age / 9)) : 0,
        ],
        i * 4,
      );
    }
    return head > 0.35;
  }

  /** One step of the fluid. */
  #burn(brush: Brush, { clock, hand }: Moment, row: Row, passed: number) {
    const fire = this.#fire!;
    const { wind, heat, press, spare } = fire;
    const values: Values = {
      ...shapeOf(row),
      cell: [1 / fire.columns, 1 / fire.rows],
      dt: passed,
      clock,
      wind: [hand.x, hand.y],
      windTo: [hand.dx, hand.dy],
    };
    const run = (id: keyof typeof PASS, to: Target, warm: Target = heat[0]) =>
      brush.fill(to, brush.program(id, FIELD + PASS[id]), values, {
        vel: wind[0].texture,
        heat: warm.texture,
        press: press[0].texture,
        sticks: this.#table!,
      });
    run("carry", wind[1]);
    wind.reverse();
    run("curl", spare);
    run("twist", wind[1], spare);
    wind.reverse();
    run("split", spare);
    for (let i = 0; i < 18; i++) {
      run("relax", press[1], spare);
      press.reverse();
    }
    run("settle", wind[1]);
    wind.reverse();
    run("burn", heat[1]);
    heat.reverse();
  }

  #fly(
    { gl, program }: Brush,
    { passed, hit, level, clock, height }: Moment,
    row: Row,
    head: number,
  ) {
    const last = Math.floor(head - 0.5);
    const strike = (i: number, wide: number, up: number, life: number, size: number) =>
      this.#sparks.push({
        x: row.left + (i + 0.5) * row.pitch,
        y: row.base + this.#matches[Math.max(0, Math.min(row.count - 1, i)) * 4],
        dx: (Math.random() - 0.5) * wide,
        dy: up + Math.random() * up * 1.6,
        life,
        size: size + Math.random() * size,
      });
    if (passed && last >= 0) {
      if (hit > 0.3 && this.#struck <= 0.3)
        for (let i = 0; i < 9 * hit; i++) strike(last, 0.34, 0.25, 1, 0.004);
      if (Math.random() < 0.1 + 0.4 * level * Math.min(1, head / 40)) {
        strike(Math.floor(Math.random() * (last + 1)), 0.1, 0.18, 0.9, 0.003);
      }
    }
    this.#struck = hit;
    for (const spark of this.#sparks) {
      spark.dx +=
        (Math.sin(spark.y * 19 + clock * 3 + spark.size * 9000) * 0.5 - spark.dx * 0.9) * passed;
      spark.dy += (0.26 * row.tall - spark.dy) * passed * 1.2;
      spark.x += spark.dx * passed;
      spark.y += spark.dy * passed;
      spark.life -= passed * (0.45 + spark.size * 40);
    }
    this.#sparks = this.#sparks.filter(({ life }) => life > 0).slice(-220);
    if (!this.#sparks.length) return;
    if (!this.#points) {
      this.#points = { buffer: gl.createBuffer(), array: gl.createVertexArray() };
      gl.bindVertexArray(this.#points.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#points.buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    }
    const { program: made, at } = program("sparks", SPARKS.fs, SPARKS.vs);
    const size = Math.min(2.4, row.tall * 1.1);
    gl.useProgram(made);
    gl.uniform1f(at["high"], height);
    gl.uniform1f(at["aspect"], row.aspect);
    gl.bindVertexArray(this.#points.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#points.buffer);
    const data = this.#sparks.flatMap(({ x, y, life, size: own }) => [
      x,
      y,
      Math.min(1, life * 1.6),
      own * size,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, this.#sparks.length);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}

const shapeOf = ({ aspect, count, left, pitch, base, tall }: Row) => ({
  aspect,
  count,
  left,
  pitch,
  base,
  tall,
});

function kindle(gl: GL, columns: number, rows: number): Fire {
  const pair = (size: number) => [0, 1].map(() => target(gl, columns * size, rows * size));
  return {
    columns,
    rows,
    wind: pair(1),
    heat: pair(2),
    press: pair(1),
    spare: target(gl, columns, rows),
    lamp: [2, 4, 8, 16, 32].map((part) => target(gl, columns / part, rows / part)),
  };
}

export const matches: Piece = {
  name: "matches",
  color: "#ff7a26",
  ground: "#0b0807",
  words: {
    en: {
      before: (left) => `${left} to the loudest part`,
      peak: "The loudest part",
      after: "Burning to the end",
    },
    es: {
      before: (left) => `${left} para lo más fuerte`,
      peak: "Lo más fuerte",
      after: "Arde hasta el final",
    },
  },
  painter: () => new Matches(),
  span,
};

export default matches;

const FIELD = `
uniform sampler2D vel, heat, press, sticks;
uniform vec2 cell; uniform float dt, aspect, clock, count, left, pitch, base, tall;
uniform vec2 wind, windTo;
in vec2 uv; out vec4 color;
float hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
`;
const PASS = {
  // velocity is in scene heights per second
  carry: `void main(){
    vec2 v=texture(vel,uv).xy; vec2 c=texture(vel,uv-dt*v/vec2(aspect,1.)).xy*exp(-dt*.9);
    float T=texture(heat,uv).r; vec2 p=uv*vec2(aspect,1.);
    c.y+=dt*T*5.2*tall;
    float s=7./tall; float a=noise(vec2(p.x*s,p.y*s-clock*3.4)), b=noise(vec2(p.x*s*2.3+9.,p.y*s*2.3-clock*5.2));
    c.x+=dt*T*((a-.5)*9.+(b-.5)*8.)*tall;
    vec2 d=p-wind.xy; c+=windTo*exp(-dot(d,d)/(.006*tall+.0008))*dt*60.;
    color=vec4(c*smoothstep(0.,.01,min(uv.x,1.-uv.x)),0,1); }`,
  curl: `void main(){ color=vec4(texture(vel,uv+vec2(cell.x,0)).y-texture(vel,uv-vec2(cell.x,0)).y-texture(vel,uv+vec2(0,cell.y)).x+texture(vel,uv-vec2(0,cell.y)).x,0,0,1); }`,
  twist: `void main(){ // heat holds the curl here
    float l=abs(texture(heat,uv-vec2(cell.x,0)).r),r=abs(texture(heat,uv+vec2(cell.x,0)).r),b=abs(texture(heat,uv-vec2(0,cell.y)).r),t=abs(texture(heat,uv+vec2(0,cell.y)).r);
    vec2 g=vec2(t-b,l-r); g/=length(g)+1e-3; color=vec4(texture(vel,uv).xy+g*texture(heat,uv).r*dt*6.5,0,1); }`,
  split: `void main(){ color=vec4(.5*(texture(vel,uv+vec2(cell.x,0)).x-texture(vel,uv-vec2(cell.x,0)).x+texture(vel,uv+vec2(0,cell.y)).y-texture(vel,uv-vec2(0,cell.y)).y),0,0,1); }`,
  relax: `void main(){ color=vec4(.25*(texture(press,uv-vec2(cell.x,0)).r+texture(press,uv+vec2(cell.x,0)).r+texture(press,uv-vec2(0,cell.y)).r+texture(press,uv+vec2(0,cell.y)).r-texture(heat,uv).r),0,0,1); }`,
  lamp: `void main(){ float T=texture(heat,uv).r; color=vec4(vec3(1.,.34,.07)*(smoothstep(.05,.9,T)*1.6+smoothstep(.6,1.2,T)*2.),1.); }`,
  settle: `void main(){ color=vec4(texture(vel,uv).xy-.5*vec2(texture(press,uv+vec2(cell.x,0)).r-texture(press,uv-vec2(cell.x,0)).r,texture(press,uv+vec2(0,cell.y)).r-texture(press,uv-vec2(0,cell.y)).r),0,1); }`,
  burn: `void main(){
    vec2 v=texture(vel,uv).xy, p=uv*vec2(aspect,1.); float T=texture(heat,uv-dt*v/vec2(aspect,1.)).r;
    T=max(0.,T-dt*(1.25+2.1*T)/sqrt(tall));
    float i=floor((p.x-left)/pitch);
    if(i>=0.&&i<count){ vec4 s=texelFetch(sticks,ivec2(int(i),0),0);
      if(s.y>0.){ vec2 d=p-vec2(left+(i+.5)*pitch+s.w*pitch,base+s.x);
        d.x/=pitch*.62; d.y=(d.y-.008*tall)/((.016+.055*s.y)*tall);
        float n=.72+.5*noise(vec2(i*3.7,clock*9.)); T=max(T,s.y*n*1.25*smoothstep(1.,.25,length(d))); } }
    color=vec4(T,0,0,1); }`,
};

const ROW = `
uniform sampler2D heat, sticks, glow, grainy;
uniform vec2 res; uniform float aspect, clock, count, left, pitch, base, tall, rest;
out vec4 color;
float hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float noise(vec2 p){ return textureLod(grainy,p/256.,0.).r; }
vec3 flame(float T){
  return vec3(1.,.155,.018)*smoothstep(.035,.42,T)*.75+vec3(1.,.40,.065)*pow(smoothstep(.18,.90,T),1.5)*2.1+vec3(1.,.70,.30)*pow(smoothstep(.68,1.3,T),1.6)*3.6;
}
vec4 stick(vec2 p,vec3 light,float slope){
  vec4 best=vec4(0.); float px=1.2/res.y;
  float at=floor((p.x-left)/pitch);
  for(float k=-1.;k<2.;k++){
    float i=at+k; if(i<0.||i>=count)continue;
    vec4 s=texelFetch(sticks,ivec2(int(i),0),0);
    float y=(p.y-base)/s.x; if(y<-.02||y>1.25)continue;
    float h1=hash(vec2(i,3.)), w=pitch*.15;
    float lean=s.w*pitch*y*y+(h1-.5)*pitch*.10*y;
    float x=p.x-(left+(i+.5)*pitch+lean);
    float body=max(abs(x)-w,p.y-base-s.x); body=max(body,base-p.y);
    vec2 hd=vec2(x,(p.y-base-s.x)*.60); float head=length(hd)-pitch*.27*(1.-.28*s.z);
    float cov=1.-smoothstep(-px,px,min(body,head)); if(cov<=0.)continue;
    float isHead=1.-smoothstep(-px,px,head), nx=clamp(x/(isHead>.5?pitch*.27:w),-1.,1.), round=sqrt(max(0.,1.-nx*nx));
    float grain=noise(vec2(x/pitch*60.+i*17.,p.y*46.))*.6+noise(vec2(x/pitch*160.,p.y*18.+i*5.))*.4;
    vec3 wood=mix(vec3(.50,.27,.115),vec3(.78,.50,.26),grain);
    // charcoal eats the stick from the head down, with a live edge
    float line=1.-s.z*.62, rough=(noise(vec2(x/pitch*50.+i*7.,p.y*150.))-.5)*.07, burnt=smoothstep(line-.02,line+.02,y+rough);
    float cr=noise(vec2(x*900.+i*31.,p.y*420.));
    vec3 m=mix(wood,vec3(.020,.014,.012)*(.5+1.3*cr),burnt*step(.001,s.z));
    vec3 cap=mix(vec3(.50,.028,.018)*(.65+.7*noise(p*900.)),vec3(.018,.012,.011),smoothstep(0.,.05,s.z));
    m=mix(m,cap,isHead);
    vec3 c=m*(light*(.42+.85*round+nx*slope*.8)+rest*vec3(.21,.165,.135)*(.25+.9*round*(.6-.55*nx)));
    float edge=exp(-pow((y+rough-line)/.022,2.))*step(.001,s.z)*(1.-s.z*.25);
    c+=vec3(1.,.16,.02)*edge*(1.5+2.2*noise(vec2(i*9.+x*300.,clock*22.)))*(.5+.8*s.y);
    c+=vec3(1.,.13,.015)*burnt*step(.001,s.z)*pow(noise(vec2(x*700.+i*13.,p.y*300.-clock*3.)),4.)*(1.1*s.y);
    best=mix(best,vec4(c,1.),cov);
  }
  return best;
}
void main(){
  vec2 p=gl_FragCoord.xy/res.y; float under=step(p.y,base);
  vec2 q=vec2(p.x,mix(p.y,2.*base-p.y,under)); float deep=max(0.,base-p.y);
  if(under>.5) q.x+=(noise(p*vec2(90.,420.))-.5)*.05*deep;
  vec2 uv=q/vec2(aspect,1.);
  vec3 light=textureLod(glow,vec2(p.x/aspect,mix(p.y,base+.02,under)),0.).rgb;
  float slope=clamp((textureLod(glow,uv+vec2(.03/aspect,0.),0.).r-textureLod(glow,uv-vec2(.03/aspect,0.),0.).r)*4./(light.r*8.+.02),-1.,1.);
  // the room: dark plaster behind, dark varnish below
  float wall=noise(p*vec2(130.,150.))*.35+noise(p*39.)*.4+noise(p*460.)*.25;
  vec3 c=vec3(.0072,.0062,.0058)+light*vec3(.36,.27,.22)*(.075+.15*wall);
  vec4 s=stick(q,light*2.6,slope);
  // one texture lookup is soft, the licks get their edge from the noise that rides with them
  float T; 
  if(under<.5){ float n=noise(vec2(q.x*150./tall,q.y*85./tall-clock*85.))-.5, m=noise(vec2(q.x*420./tall,q.y*200./tall-clock*190.))-.5;
    T=textureLod(heat,uv+vec2(n*.006*tall/aspect,0.),0.).r; T*=1.+.55*n+.28*m; }
  else { T=0.; for(float k=-2.;k<3.;k++) T+=textureLod(heat,uv+vec2(k*deep*.035/aspect,abs(k)*deep*.10),0.).r/5.; }
  if(under<.5){ c=mix(c,s.rgb,s.a); c+=flame(T); }
  else { float f=.30*exp(-deep*5.5/tall)+.02; vec3 floor_=vec3(.0065,.0052,.0048)+light*vec3(.34,.22,.15)*(.05+.10*noise(vec2(p.x*26.,p.y*640.)));
    c=floor_+(s.rgb*s.a*1.0+flame(T)*.8)*f; c*=1.-.6*smoothstep(0.,.004*tall,.004*tall-deep)*s.a; }
  color=vec4(c,1.);
}
`;

const SPARKS = {
  vs: `layout(location=0) in vec4 a; uniform float high, aspect; out float heat; void main(){ gl_Position=vec4(a.x/aspect*2.-1.,a.y*2.-1.,0,1); gl_PointSize=max(2.,high*a.w); heat=a.z; }`,
  fs: `in float heat; out vec4 color; void main(){ vec2 d=gl_PointCoord-.5; float l=exp(-dot(d,d)*22.)*smoothstep(.5,.3,length(d)); color=vec4(vec3(1.,.30,.05)*l*heat*9.+vec3(1.,.7,.35)*l*l*heat*heat*12.,1.); }`,
};
