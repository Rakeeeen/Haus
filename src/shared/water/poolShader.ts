import {
  BITE_DX, BITE_DY, BITE_R, GLINT, HALF, LIGHT, MOON_GLOW, MOON_GLOW_SHARE, MOON_R, MOON_SEED, MOON_SHARE, REFRACT, RIM_SHARE,
  SHADE, SKY_SHARE, TILT, TREMOR, WALL, WALL_SHADE,
} from '@/shared/water/poolOptics';

/** The most rings drawn: past this many glasses the oldest are left out (they lie at the wall by then). */
export const MOST_RINGS = 48;

const f = (n: number) => n.toFixed(6);
const v3 = ([x, y, z]: readonly number[]) => `vec3(${f(x)}, ${f(y)}, ${f(z)})`;

/** One triangle that covers the whole canvas. */
export const VERTEX_SHADER = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/**
 * Every pixel of the pool, worked out on its own at the screen's full sharpness: the water's surface is read between the cells
 * of the wave as a smooth curve (a cubic B-spline, with its slope), then lit as paintPool.ts lights it; the rings, the moon and
 * the rim are measured as distances from the pixel, so each edge is exactly a pixel soft at any size.
 */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D heights;
uniform int cells;
uniform float side, line;
uniform vec3 water, sky, deep, ringInk, moonInk;
uniform float ringShare;
uniform bool night;
uniform vec2 rings[${MOST_RINGS}];
uniform int ringCount;
out vec4 colour;

float tremor(float seed, float angle) {
  return 1.0 + ${f(TREMOR[0])} * sin(3.0 * angle + seed * 2.1) + ${f(TREMOR[1])} * sin(7.0 * angle + seed * 5.3);
}

float cell(int x, int y) {
  return texelFetch(heights, ivec2(clamp(x, 0, cells - 1), clamp(y, 0, cells - 1)), 0).r;
}

// The surface's slope at uv, in heights per cell, from the 4x4 cells around it.
vec2 slopeAt(vec2 uv) {
  vec2 s = uv * float(cells - 1);
  ivec2 i = ivec2(floor(s));
  vec2 t = fract(s), u = 1.0 - t;
  vec4 wx = vec4(u.x * u.x * u.x, 3.0 * t.x * t.x * t.x - 6.0 * t.x * t.x + 4.0, -3.0 * t.x * t.x * t.x + 3.0 * t.x * t.x + 3.0 * t.x + 1.0, t.x * t.x * t.x) / 6.0;
  vec4 wy = vec4(u.y * u.y * u.y, 3.0 * t.y * t.y * t.y - 6.0 * t.y * t.y + 4.0, -3.0 * t.y * t.y * t.y + 3.0 * t.y * t.y + 3.0 * t.y + 1.0, t.y * t.y * t.y) / 6.0;
  vec4 dx = vec4(-u.x * u.x, 3.0 * t.x * t.x - 4.0 * t.x, -3.0 * t.x * t.x + 2.0 * t.x + 1.0, t.x * t.x) / 2.0;
  vec4 dy = vec4(-u.y * u.y, 3.0 * t.y * t.y - 4.0 * t.y, -3.0 * t.y * t.y + 2.0 * t.y + 1.0, t.y * t.y) / 2.0;
  vec2 slope = vec2(0.0);
  for (int b = 0; b < 4; b++) {
    for (int a = 0; a < 4; a++) {
      float h = cell(i.x + a - 1, i.y + b - 1);
      slope += h * vec2(dx[a] * wy[b], wx[a] * dy[b]);
    }
  }
  return slope;
}

// How much of a line of this width covers a pixel whose middle is this far from the line's middle (both in pixels).
float cover(float distance, float width) {
  return clamp(width / 2.0 - distance + 0.5, 0.0, 1.0);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, side - gl_FragCoord.y) / side;
  float pixel = 2.0 / side; // one pixel, as a share of the radius
  float out_ = length(uv - 0.5) * 2.0;
  float edge = clamp((1.0 - out_) / pixel + 0.5, 0.0, 1.0);
  if (edge <= 0.0) { colour = vec4(0.0); return; }

  vec2 slope = slopeAt(uv);
  vec2 floorAt = uv + slope * ${f(REFRACT)}; // the floor this pixel sees through the water
  vec2 p = (floorAt - 0.5) * 2.0;
  float r = length(p);
  float angle = atan(p.y, p.x);

  vec3 c = water;
  float lit = clamp(1.0 - (floorAt.x + floorAt.y), 0.0, 1.0);
  c = mix(c, sky, lit * lit * ${f(SKY_SHARE)});
  float wall = clamp((r - 1.0 + ${f(WALL)}) / ${f(WALL)}, 0.0, 1.0);
  c = mix(c, deep, wall * wall * ${f(WALL_SHADE)});
  if (night) {
    float near = max(0.0, 1.0 - length(floorAt - 0.5) / ${f(MOON_GLOW)});
    c = mix(c, moonInk, near * near * near * ${f(MOON_GLOW_SHARE)});
  }
  vec3 normal = normalize(vec3(-slope * ${f(TILT)}, 1.0));
  float turn = (dot(normal, ${v3(LIGHT)}) - ${f(LIGHT[2])}) * ${f(SHADE)};
  float shine = pow(max(0.0, dot(normal, ${v3(HALF)})), 64.0);
  c = c + turn + (sky - c) * shine * ${f(GLINT)};

  for (int k = 0; k < ${MOST_RINGS}; k++) {
    if (k >= ringCount) break;
    vec2 ring = rings[k]; // its radius, and its tremor's seed
    float distance = abs(r - ring.x * tremor(ring.y, angle)) / pixel;
    c = mix(c, ringInk, cover(distance, line) * ringShare);
  }
  if (night) {
    float disc = r - ${f(MOON_R)} * tremor(${f(MOON_SEED)}, angle);
    vec2 q = p - vec2(${f(BITE_DX)}, ${f(BITE_DY)});
    float bite = length(q) - ${f(BITE_R)} * tremor(${f(MOON_SEED)}, atan(q.y, q.x) + 1.0);
    float moon = max(disc, -bite) / pixel;
    c = mix(c, moonInk, clamp(0.5 - moon, 0.0, 1.0) * ${f(MOON_SHARE)});
  }
  float rim = abs(out_ - (1.0 - line * pixel)) / pixel;
  c = mix(c, ringInk, cover(rim, line * 0.8) * ${f(RIM_SHARE)});

  // Up to a shade either way per pixel, fixed: dark water's few shades would otherwise show as steps.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
  c += grain / 255.0;
  colour = vec4(clamp(c, 0.0, 1.0) * edge, edge);
}`;
