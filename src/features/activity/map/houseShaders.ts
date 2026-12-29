import { LIGHT } from '@/page/map/houseLight'

// What the ground, the walls and the roofs have in common: the light at a place, at a height above its ground.
const DARK = `
uniform sampler2D u_light;
uniform vec3 u_sun;
uniform float u_shadow;
const float BEYOND = ${LIGHT.beyond};
const float HIGHEST = ${(255 / LIGHT.perMetre).toFixed(2)};
// x: in the shadow of others, y: between others; 0 to 1 each
vec2 darkAt(vec2 place, float height) {
  vec3 metres = texture(u_light, (place + BEYOND) / (1.0 + 2.0 * BEYOND)).rgb * HIGHEST;
  float shadow = smoothstep(0.2, 3.2, metres.r - height);
  float close = clamp((metres.g - height) / 7.0, 0.0, 1.0);
  float around = clamp((metres.b - height) / 9.0, 0.0, 1.0);
  return vec2(shadow, 1.0 - (1.0 - 0.6 * close) * (1.0 - 0.6 * around));
}
// the light of the whole sky, less of it between houses, and that of the sun; 1 is open flat ground
float brightAt(vec2 place, float height, vec3 facing) {
  vec2 dark = darkAt(place, height);
  float sky = 0.6 * (0.74 + 0.26 * facing.z) * (1.0 - 0.6 * dark.y);
  float sun = 0.62 * max(0.0, dot(facing, u_sun)) * (1.0 - dark.x);
  return mix(1.0, (sky + sun) / (0.6 + 0.62 * u_sun.z), u_shadow);
}
// a screen has too few dark tones for a soft shadow: a grain nobody sees hides their steps
float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`

const HEAD = '#version 300 es\nprecision highp float;'

export const HOUSE_VERTEX = `${HEAD}
uniform mat4 u_matrix;
uniform float u_grown;
layout(location = 0) in vec4 a_corner;
layout(location = 1) in vec4 a_facing;
out vec2 v_place;
out float v_height;
out vec3 v_facing;
void main() {
  float ground = a_corner.w;
  v_height = max(0.0, a_corner.z - ground) * u_grown + min(0.0, a_corner.z - ground);
  v_place = a_corner.xy;
  v_facing = a_facing.xyz;
  gl_Position = u_matrix * vec4(a_corner.xy * 8192.0, ground + v_height, 1.0);
}`

export const HOUSE_FRAGMENT = `${HEAD}
${DARK}
uniform vec3 u_house;
uniform vec3 u_ground;
uniform float u_across;
in vec2 v_place;
in float v_height;
in vec3 v_facing;
out vec4 color;
void main() {
  vec3 facing = normalize(v_facing);
  float height = max(0.0, v_height);
  // a wall reads the light a step in front of it, not inside its own house
  vec2 place = v_place + facing.xy * 2.0 / u_across;
  vec3 house = u_house * brightAt(place, height, facing);
  // where a wall meets the ground it is the ground
  vec3 foot = u_ground * brightAt(place, 0.0, vec3(0.0, 0.0, 1.0));
  color = vec4(mix(house, foot, 0.8 * exp(-height / 1.3) * (1.0 - facing.z)) + grain(), 1.0);
}`

export const GROUND_VERTEX = `${HEAD}
// the first corner of the houses' tile inside the one that is drawn, and its size there
uniform vec3 u_part;
out vec2 v_place;
void main() {
  v_place = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 place = u_part.xy + v_place * u_part.z;
  gl_Position = vec4(2.0 * place.x - 1.0, 1.0 - 2.0 * place.y, 0.0, 1.0);
}`

export const GROUND_FRAGMENT = `${HEAD}
${DARK}
uniform float u_grown;
in vec2 v_place;
out vec4 color;
void main() {
  float bright = brightAt(v_place, 0.0, vec3(0.0, 0.0, 1.0));
  color = vec4(0.0, 0.0, 0.0, u_grown * (1.0 - bright) + grain());
}`
