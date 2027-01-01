import { STROKE, strokeCount, writeStrokes } from '@/ui/rain/rainStrokes';
import { FRAGMENT, VERTEX } from '@/ui/rain/rainShaders';
import type { Scene } from '@/ui/rain/rainScene';

/** A colour as the shader takes it: red, green, blue and alpha, each 0 to 1. */
export type Ink = [number, number, number, number];

export interface View { width: number; height: number; scale: number }

function program(gl: WebGL2RenderingContext): WebGLProgram {
  const built = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(built, shader);
  }
  gl.linkProgram(built);
  return built;
}

/** What is built on a canvas once (and again if the graphics card takes it away): one draw call for the whole sky. */
export function newPainter(gl: WebGL2RenderingContext) {
  const built = program(gl);
  const buffer = gl.createBuffer();
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [at, size, offset] of [[0, 4, 0], [1, 2, 4]]) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, STROKE * 4, offset * 4);
    gl.vertexAttribDivisor(at, 1);
  }
  gl.useProgram(built);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uniform = (name: string) => gl.getUniformLocation(built, name);
  const [view, ink, scale] = [uniform('view'), uniform('ink'), uniform('scale')];
  let strokes = new Float32Array(STROKE * 2048);
  return (scene: Scene, colour: Ink, size: View): void => {
    const most = strokeCount(scene) * STROKE;
    if (most > strokes.length) strokes = new Float32Array(most * 2);
    const count = writeStrokes(scene, strokes);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(view, size.width, size.height);
    gl.uniform4f(ink, ...colour);
    gl.uniform1f(scale, size.scale);
    gl.bufferData(gl.ARRAY_BUFFER, strokes.subarray(0, count * STROKE), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };
}
