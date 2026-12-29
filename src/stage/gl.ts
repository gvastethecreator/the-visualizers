/** The few things of WebGL 2 that the pieces need. */

export type GL = WebGL2RenderingContext;
export interface Program {
  program: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}
export interface Target {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  width: number;
  height: number;
}
/** A value for a uniform, by how many numbers it has. */
export type Values = Record<string, number | readonly number[]>;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;

/** Fills the picture. `uv` goes from 0 to 1. */
export const FULL = `out vec2 uv; const vec2 V[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));
void main(){ gl_Position=vec4(V[gl_VertexID],0,1); uv=V[gl_VertexID]*.5+.5; }`;

export function compile(gl: GL, vertex: string, fragment: string): Program {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, HEAD + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "A shader did not compile.");
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "A program did not link.");
  }
  const at: Program["at"] = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(program, i)!;
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

export function texture(
  gl: GL,
  [width, height]: readonly [number, number],
  [inside, format, type]: readonly [number, number, number],
  data: ArrayBufferView | null = null,
  { smooth = true, repeat = false } = {},
): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, inside, width, height, 0, format, type, data);
  const filter = smooth ? gl.LINEAR : gl.NEAREST;
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return made;
}

/** A picture to draw on, with room for light brighter than white. */
export function target(gl: GL, width: number, height: number): Target {
  const size = [Math.max(1, Math.round(width)), Math.max(1, Math.round(height))] as const;
  const made = texture(gl, size, [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT]);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { frame, texture: made, width: size[0], height: size[1] };
}

export function drop(gl: GL, targets: Iterable<Target>): void {
  for (const { frame, texture: made } of targets) {
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(made);
  }
}

/** Sets a program with its values and its pictures. */
export function use(
  gl: GL,
  { program, at }: Program,
  values: Values,
  pictures: Record<string, WebGLTexture> = {},
): void {
  gl.useProgram(program);
  for (const [name, value] of Object.entries(values)) {
    const place = at[name];
    if (!place) continue;
    if (typeof value === "number") gl.uniform1f(place, value);
    else if (value.length === 2) gl.uniform2fv(place, value);
    else if (value.length === 9) gl.uniformMatrix3fv(place, false, value);
  }
  Object.entries(pictures).forEach(([name, picture], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.uniform1i(at[name] ?? null, unit);
  });
}
