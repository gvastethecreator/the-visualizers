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
/** Fills the picture. `uv` goes from 0 to 1. */
export declare const FULL = "out vec2 uv; const vec2 V[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));\nvoid main(){ gl_Position=vec4(V[gl_VertexID],0,1); uv=V[gl_VertexID]*.5+.5; }";
export declare function compile(gl: GL, vertex: string, fragment: string): Program;
export declare function texture(gl: GL, [width, height]: readonly [number, number], [inside, format, type]: readonly [number, number, number], data?: ArrayBufferView | null, { smooth, repeat }?: {
    repeat?: boolean | undefined;
    smooth?: boolean | undefined;
}): WebGLTexture;
/** A picture to draw on, with room for light brighter than white. */
export declare function target(gl: GL, width: number, height: number): Target;
export declare function drop(gl: GL, targets: Iterable<Target>): void;
/** Sets a program with its values and its pictures. */
export declare function use(gl: GL, { program, at }: Program, values: Values, pictures?: Record<string, WebGLTexture>): void;
