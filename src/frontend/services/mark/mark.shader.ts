import { MARK_DIAL } from '@/frontend/config/mark/markMotion'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MARK_VERTEX = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = vec2(${MARK_DIAL.middle.x}., ${MARK_DIAL.middle.y}.) + corner * vec2(${MARK_DIAL.aroundPx}., -${MARK_DIAL.aroundPx}.);
  gl_Position = vec4(corner, 0, 1);
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MARK_FRAGMENT = `#version 300 es
precision highp float;
uniform vec4 ends[${MARK_DIAL.mostLines}];
uniform vec3 look[${MARK_DIAL.mostLines}];
uniform float pixel;
uniform float goo;
uniform vec3 ink;
in vec2 at;
out vec4 color;

float farFrom(vec2 point, vec4 line, float top, float low) {
  vec2 along = line.zw - line.xy;
  float far = length(along);
  point -= line.xy;
  if (far <= abs(top - low) + .5) return length(point) - max(top, low);
  along /= far;
  point = vec2(abs(point.x * along.y - point.y * along.x), dot(point, along));
  float lean = (top - low) / far;
  float up = sqrt(1. - lean * lean);
  float down = dot(point, vec2(-lean, up));
  if (down < 0.) return length(point) - top;
  if (down > up * far) return length(point - vec2(0., far)) - low;
  return dot(point, vec2(up, lean)) - top;
}

void main() {
  float far = 1e3, all = 0., strong = 0.;
  for (int i = 0; i < ${MARK_DIAL.mostLines}; i++) {
    if (look[i].z < .004) continue;
    float next = farFrom(at, ends[i], look[i].x, look[i].y);
    float near = max(goo - abs(far - next), 0.) / goo;
    far = min(far, next) - near * near * goo * .25;
    float share = exp(-max(next, -6.) / 3.);
    all += share;
    strong += share * look[i].z;
  }
  float cover = clamp(.5 - far / pixel, 0., 1.) * (all > 0. ? strong / all : 0.);
  color = vec4(ink * cover, cover);
}`
