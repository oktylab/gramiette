import { LIGHT } from '@/page/map/houseLight'
import { WRITTEN } from '@/page/map/houseMesh'

const HEAD = '#version 300 es\nprecision highp float;'

// How far a place has come out of the blur, 0 to 1. A new map comes from its middle outwards.
const COMING = `
uniform float u_age;
uniform vec3 u_wave;
float ageAt(vec2 place) { return u_age - min(distance(place, u_wave.xy) * u_wave.z, 0.45); }`

// What the ground, the walls and the roofs have in common: the light at a place, at a height above its ground, on a
// surface that faces some way. All of it is told against open flat ground, which is 1 and keeps the colour of the map.
const LIT = `
uniform sampler2D u_light;
uniform vec3 u_sun;
uniform vec3 u_sky;   // light from above, from below, and back from what the sun hits
uniform vec3 u_key;   // light of the sun, how far it wraps around, and how much an edge catches
uniform float u_clay; // how much light the clay throws back into its own corners
const float BEYOND = ${LIGHT.beyond};
const float HIGHEST = ${(255 / LIGHT.perMetre).toFixed(2)};
const vec3 UP = vec3(0.0, 0.0, 1.0);
vec4 lightAt(vec2 place, float blur) {
  vec4 told = texture(u_light, (place + BEYOND) / (1.0 + 2.0 * BEYOND), blur);
  return told * vec4(HIGHEST, ${LIGHT.unsure}.0, ${LIGHT.inside + LIGHT.outside}.0, HIGHEST)
    - vec4(${LIGHT.below}.0, 0.0, ${LIGHT.inside}.0, 0.0);
}
// 1 in the sun; the edge of a shadow is as wide as the places of the sun disagree
float sunAt(vec4 light, float height) {
  float wide = 1.6 * light.g + 0.5;
  return smoothstep(light.r - wide, light.r + wide, height);
}
// what a long wall beside a place on the ground leaves of the sky
float openAt(vec4 light) {
  float far = max(light.b, 0.0);
  float seen = far / sqrt(far * far + light.a * light.a + 0.01);
  return 1.0 - 0.55 * (1.0 - seen) * (1.0 - smoothstep(3.0, ${LIGHT.outside}.0, far));
}
// light that bounces inside a corner: pale clay never goes black there
float bounced(float open) {
  float p = u_clay;
  return max(open, ((open * (2.0404 * p - 0.3324) - (4.7951 * p - 0.6417)) * open + (2.7552 * p + 0.6903)) * open);
}
float lit(vec3 facing, float sun, float open) {
  float wrap = u_key.y;
  float key = pow(max(0.0, (dot(facing, u_sun) + wrap) / (1.0 + wrap)), 1.0 + wrap);
  float back = max(0.0, -dot(facing.xy, u_sun.xy));
  return mix(u_sky.y, u_sky.x, 0.5 + 0.5 * facing.z) * bounced(open) + u_key.x * key * sun + u_sky.z * back * open;
}
float tone(vec3 facing, float sun, float open) {
  return pow(lit(facing, sun, open) / lit(UP, 1.0, 1.0), 1.0 / 2.2);
}
// a screen has too few dark tones for a soft shadow: a grain nobody sees hides their steps
float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`

export const HOUSE_VERTEX = `${HEAD}
${COMING}
uniform mat4 u_matrix;
uniform float u_base;
layout(location = 0) in vec4 a_corner;
layout(location = 1) in vec4 a_facing;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_height;
out vec3 v_facing;
out float v_there;
const float PLACE = ${WRITTEN.place.toExponential(8)};
const float HEIGHT = ${WRITTEN.height};
void main() {
  vec2 place = 0.5 + a_corner.xy * PLACE;
  vec2 middle = 0.5 + a_middle * PLACE;
  float ground = u_base + a_corner.w * HEIGHT;
  v_height = (a_corner.z - a_corner.w) * HEIGHT;
  float age = ageAt(middle) - a_facing.w * 0.12;
  v_there = smoothstep(0.0, 0.45, age);
  // it settles like something soft that was put down
  float settled = age <= 0.0 ? 0.0 : 1.0 - exp(-9.0 * age) * (cos(10.0 * age) + 0.9 * sin(10.0 * age));
  v_place = middle + (place - middle) * mix(0.86, 1.0, settled);
  v_facing = a_facing.xyz;
  gl_Position = u_matrix * vec4(v_place * 8192.0, ground + v_height * (v_height > 0.0 ? mix(0.8, 1.0, settled) : 1.0), 1.0);
}`

export const HOUSE_FRAGMENT = `${HEAD}
${LIT}
uniform vec3 u_house;
uniform vec3 u_ground;
uniform float u_across;
uniform float u_near;
in vec2 v_place;
in float v_height;
in vec3 v_facing;
in float v_there;
out vec4 color;
// what a house so many metres in front of the wall leaves of the sky
float probe(vec2 aside, float metres, float height) {
  vec4 light = lightAt(v_place + aside * metres / u_across, 0.0);
  float over = max(light.a - height, 0.0);
  return clamp(1.0 - light.b / metres, 0.0, 1.0) * over / sqrt(over * over + metres * metres);
}
void main() {
  vec3 facing = normalize(v_facing);
  float height = max(0.0, v_height);
  float steep = 1.0 - facing.z;
  // a wall reads the light a step in front of it, not inside its own house
  vec4 light = lightAt(v_place + facing.xy * 1.6 / u_across, 0.0);
  float sun = sunAt(light, height);
  float open = 1.0 - steep * (0.34 * exp(-height / 1.4) + 0.2 * exp(-height / 7.0));
  if (u_near > 0.0 && steep > 0.01) open *= (1.0 - 0.45 * steep * probe(facing.xy, 2.6, height)) * (1.0 - 0.4 * steep * probe(facing.xy, 8.0, height));
  float bend = facing.z * facing.z;
  vec3 house = u_house * tone(facing, sun, open) * (1.0 + u_key.z * 4.0 * bend * (1.0 - bend));
  // where a wall meets the ground it is the ground
  float foot = tone(UP, sunAt(light, 0.0), openAt(light));
  house = mix(house, u_ground * foot, 0.7 * exp(-height / 0.9) * steep);
  // out of the blur: first only a soft place in the colour of the ground
  color = vec4(mix(u_ground * mix(1.0, foot, v_there), house, v_there) + grain(), 1.0);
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
${COMING}
${LIT}
in vec2 v_place;
out vec4 color;
void main() {
  float there = smoothstep(-0.05, 0.4, ageAt(v_place));
  vec4 light = lightAt(v_place, 5.0 * (1.0 - there));
  float bright = tone(UP, sunAt(light, 0.0), openAt(light));
  color = vec4(0.0, 0.0, 0.0, there * (1.0 - bright) + grain());
}`
