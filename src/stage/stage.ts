/**
 * The graphics card, one for the whole page. Browsers give out few WebGL contexts and a list of
 * songs would use them all. Each picture is drawn here and copied to its own canvas.
 */
import type { Brush, Look, Moment, Painter } from "../pieces/piece";
import { BANDS, RATE, rise, type Score } from "../score/score";
import {
  compile,
  drop,
  FULL,
  target,
  texture,
  use,
  type GL,
  type Program,
  type Target,
} from "./gl";

const PAST = 256;

const DOWN = `uniform sampler2D from; uniform vec2 cell; in vec2 uv; out vec4 color;
void main(){ vec4 s=texture(from,uv)*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; s+=texture(from,uv+d*cell); s+=texture(from,uv+d*cell*2.)*.5; } color=min(s/10.,vec4(60.)); }`;
const UP = `uniform sampler2D from; uniform vec2 cell; uniform float keep; in vec2 uv; out vec4 color;
void main(){ vec4 s=texture(from,uv)*4.; s+=2.*(texture(from,uv+vec2(cell.x,0))+texture(from,uv-vec2(cell.x,0))+texture(from,uv+vec2(0,cell.y))+texture(from,uv-vec2(0,cell.y)));
  s+=texture(from,uv+cell)+texture(from,uv-cell)+texture(from,uv+cell*vec2(1,-1))+texture(from,uv+cell*vec2(-1,1)); color=vec4(s.rgb/16.*keep,1.); }`;
/** Glow, tint and exposure, and from there to what a screen can show, with a little grain. */
const FILM = `uniform sampler2D from, glow; uniform mat3 tint; uniform float exposure, bloom, clock, vignette; in vec2 uv; out vec4 color;
float hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){ vec3 c=max(tint*mix(texture(from,uv).rgb,texture(glow,uv).rgb,bloom),0.)*exposure; vec2 d=uv-.5; c*=1.-vignette*dot(d,d);
  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;
  c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(hash(gl_FragCoord.xy+fract(clock)*91.)-.5)*(.030*(1.-c.g*.6)); color=vec4(c,1.); }`;

interface Film {
  scene: Target;
  glow: Target[];
}

export class Stage {
  readonly gl: GL;
  readonly #canvas = document.createElement("canvas");
  readonly #programs = new Map<string, Program>();
  /** By size, the last one used at the end: the bars of a list are all alike. */
  readonly #films = new Map<string, Film>();
  readonly #past = new Uint8Array(PAST * BANDS * 2);
  readonly #brush: Brush;
  lost = false;

  constructor() {
    const gl = this.#canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (
      !gl ||
      !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))
    ) {
      throw new Error("This browser does not have the WebGL 2 that the piece needs.");
    }
    this.gl = gl;
    this.#canvas.addEventListener("webglcontextlost", () => (this.lost = true));
    this.#brush = {
      gl,
      noise: noise(gl),
      past: texture(gl, [BANDS, PAST], [gl.RG8, gl.RG, gl.UNSIGNED_BYTE]),
      program: (id, fragment, vertex = FULL) => this.#program(id, fragment, vertex),
      fill: (to, program, values, pictures) => this.#fill(to, program, values, pictures),
      spread: (from, steps, keep) => this.#spread(from, steps, keep),
    };
  }

  /** Draws a moment with a piece and copies it. The canvas has to have the size of the moment. */
  draw(
    painter: Painter,
    moment: Moment,
    tint: readonly number[],
    onto: CanvasRenderingContext2D,
  ): void {
    const { gl } = this;
    const { width, height } = moment;
    // It only grows. A smaller picture takes its lower left corner.
    if (this.#canvas.width < width) this.#canvas.width = width;
    if (this.#canvas.height < height) this.#canvas.height = height;
    const { scene, glow } = this.#film(width, height);
    gl.disable(gl.BLEND);
    this.#remember(moment.score, moment.calm ? moment.score.peak[0] + 2 : moment.time);
    const look: Look = painter.paint(this.#brush, scene, moment);
    this.#spread(scene, glow, 0.92);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    use(
      gl,
      this.#program("film", FILM, FULL),
      {
        tint,
        clock: moment.clock,
        exposure: look.exposure,
        bloom: look.bloom,
        vignette: look.vignette,
      },
      { from: scene.texture, glow: glow[0].texture },
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    onto.drawImage(
      this.#canvas,
      0,
      this.#canvas.height - height,
      width,
      height,
      0,
      0,
      width,
      height,
    );
  }

  /** The last seconds of the song, for the pieces that show them. */
  #remember({ energy, level }: Score, time: number) {
    const now = Math.floor(time * RATE) + 1;
    this.#past.fill(0);
    for (let row = 0; row < PAST; row++) {
      const k = now - (PAST - 1) + row;
      if (k < 0 || k >= level.length) continue;
      for (let band = 0; band < BANDS; band++) {
        const value = energy[k * BANDS + band];
        this.#past[(row * BANDS + band) * 2] = value;
        this.#past[(row * BANDS + band) * 2 + 1] = k
          ? rise(value, energy[(k - 1) * BANDS + band])
          : 0;
      }
    }
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.#brush.past);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BANDS, PAST, gl.RG, gl.UNSIGNED_BYTE, this.#past);
  }

  #program(id: string, fragment: string, vertex: string) {
    let made = this.#programs.get(id);
    if (!made) this.#programs.set(id, (made = compile(this.gl, vertex, fragment)));
    return made;
  }

  #fill(
    to: Target,
    program: Program,
    values: Parameters<typeof use>[2],
    pictures?: Record<string, WebGLTexture>,
  ) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.viewport(0, 0, to.width, to.height);
    use(gl, program, values, pictures);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  #spread(from: Target, steps: readonly Target[], keep: number) {
    const { gl } = this;
    const cell = ({ width, height }: Target) => [1 / width, 1 / height];
    let last = from;
    for (const step of steps) {
      this.#fill(
        step,
        this.#program("down", DOWN, FULL),
        { cell: cell(last) },
        { from: last.texture },
      );
      last = step;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = steps.length - 1; i > 0; i--) {
      this.#fill(
        steps[i - 1],
        this.#program("up", UP, FULL),
        { cell: cell(steps[i]), keep },
        { from: steps[i].texture },
      );
    }
    gl.disable(gl.BLEND);
  }

  #film(width: number, height: number) {
    const key = `${width} ${height}`;
    let film = this.#films.get(key);
    if (film) this.#films.delete(key);
    else {
      const glow: Target[] = [];
      for (
        let w = width >> 1, h = height >> 1;
        glow.length < 7 && (Math.min(w, h) > 3 || !glow.length);
        w >>= 1, h >>= 1
      ) {
        glow.push(target(this.gl, w, h));
      }
      film = { scene: target(this.gl, width, height), glow };
    }
    this.#films.set(key, film);
    if (this.#films.size > 3) {
      const [oldest, { scene, glow }] = this.#films.entries().next().value!;
      drop(this.gl, [scene, ...glow]);
      this.#films.delete(oldest);
    }
    return film;
  }
}

/** Always the same noise. The second value of a point is the first one of the point 37, 239 away. */
function noise(gl: GL) {
  const size = 256;
  let seed = 7;
  const values = Uint8Array.from({ length: size * size }, () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed >> 16;
  });
  const data = new Uint8Array(size * size * 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      data[(y * size + x) * 2] = values[y * size + x];
      data[(y * size + x) * 2 + 1] =
        values[((y - 239 + size) % size) * size + ((x - 37 + size) % size)];
    }
  }
  return texture(gl, [size, size], [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], data, { repeat: true });
}
