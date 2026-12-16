import { FRAGMENT_SHADER, MOST_RINGS, VERTEX_SHADER } from '@/shared/water/poolShader';
import type { PoolRenderer } from '@/shared/water/poolRenderer';

const unit = (rgb: readonly number[]) => [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255] as const;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.warn('The pool shader did not compile:', gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn('The pool shader did not link:', gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

/**
 * The pool drawn on the graphics card, every pixel at the canvas's full size (poolShader.ts). The wave's heights go up as a
 * texture each frame. Null where the browser has no WebGL 2 or the shader won't build: then the processor draws it.
 */
export function createGlPool(canvas: HTMLCanvasElement): PoolRenderer | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = link(gl);
  if (!program) return null;
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const where = {
    cells: at('cells'), side: at('side'), line: at('line'), water: at('water'), sky: at('sky'), deep: at('deep'),
    ringInk: at('ringInk'), moonInk: at('moonInk'), ringShare: at('ringShare'), night: at('night'), rings: at('rings'),
    ringCount: at('ringCount'), heights: at('heights'),
  };

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(where.heights, 0);
  const ringData = new Float32Array(MOST_RINGS * 2);

  return {
    size(side) {
      gl.viewport(0, 0, side, side);
      gl.uniform1f(where.side, side);
    },
    draw(pool, rings, look, line) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, pool.size, pool.size, 0, gl.RED, gl.FLOAT, pool.height);
      gl.uniform1i(where.cells, pool.size);
      gl.uniform1f(where.line, line);
      gl.uniform3fv(where.water, unit(look.water));
      gl.uniform3fv(where.sky, unit(look.sky));
      gl.uniform3fv(where.deep, unit(look.deep));
      gl.uniform3fv(where.ringInk, unit(look.ring));
      gl.uniform3fv(where.moonInk, unit(look.moon ?? look.ring));
      gl.uniform1f(where.ringShare, look.ringShare);
      gl.uniform1i(where.night, look.moon ? 1 : 0);
      // The newest rings first: past MOST_RINGS the oldest, at the wall, are the ones left out. Each keeps its glass's own
      // number as its tremor's seed, so its line keeps its shape as rings are added.
      let count = 0;
      rings.forEach((ring, i) => {
        if (count >= MOST_RINGS || ring.radius <= 0.01) return;
        ringData[count * 2] = ring.radius;
        ringData[count * 2 + 1] = rings.length - i;
        count++;
      });
      gl.uniform2fv(where.rings, ringData);
      gl.uniform1i(where.ringCount, count);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
