/** One quad a stroke, built in the vertex shader; the fragment cuts the line and its round ends out of it. Units are CSS px. */
export const VERTEX = `#version 300 es
layout(location = 0) in vec4 ends;
layout(location = 1) in vec2 pen;
uniform vec2 view;
out vec2 at;
flat out vec4 line;
flat out vec2 nib;
void main() {
  vec2 head = ends.xy, tail = ends.zw;
  vec2 way = head - tail;
  way = length(way) > 0.001 ? normalize(way) : vec2(0.0, 1.0);
  vec2 side = vec2(-way.y, way.x);
  float room = pen.x * 0.5 + 1.0;
  float along = float(gl_VertexID / 2), across = float(gl_VertexID % 2) * 2.0 - 1.0;
  at = mix(tail - way * room, head + way * room, along) + side * across * room;
  line = ends;
  nib = pen;
  gl_Position = vec4((at / view * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 at;
flat in vec4 line;
flat in vec2 nib;
uniform vec4 ink;
uniform float scale;
out vec4 colour;
void main() {
  vec2 head = line.xy, tail = line.zw;
  vec2 way = head - tail;
  float along = clamp(dot(at - tail, way) / max(dot(way, way), 0.001), 0.0, 1.0);
  float away = distance(at, tail + way * along);
  float covered = clamp((nib.x * 0.5 - away) * scale + 0.5, 0.0, 1.0);
  float alpha = ink.a * nib.y * covered * (along * 0.75 + 0.25);
  colour = vec4(ink.rgb * alpha, alpha);
}`;
