import { HOUSE_LOOK } from '@/frontend/config/houses/houseLook'
import { HOUSE_FOOT, HOUSE_TINTS, HOUSE_WRITTEN } from '@/frontend/config/houses/houseMesh'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const COMING = `
uniform float u_age;
uniform vec3 u_wave;
const float PLACE = ${HOUSE_WRITTEN.place.toExponential(8)};
float ageAt(vec2 place) { return u_age - min(distance(place, u_wave.xy) * u_wave.z, 0.45); }`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SHADE = `
uniform vec3 u_foot;

float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MAP_HOUSE_VERTEX = `#version 300 es
precision highp float;
${COMING}
uniform mat4 u_matrix;
uniform float u_base;
uniform float u_relief;
uniform float u_tall;
uniform vec3 u_inks[${HOUSE_TINTS.count}];
layout(location = 0) in vec4 a_corner;
layout(location = 1) in vec4 a_facing;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_height;
out vec3 v_facing;
flat out vec3 v_ink;
out float v_there;
const float HEIGHT = ${HOUSE_WRITTEN.heightM};
void main() {
  vec2 place = 0.5 + a_corner.xy * PLACE;
  vec2 middle = 0.5 + a_middle * PLACE;
  float ground = (u_base + a_corner.w * HEIGHT) * u_relief;
  v_height = (a_corner.z - a_corner.w) * HEIGHT;
  v_height *= v_height > 0.0 ? u_tall : 1.0;
  int tint = int(a_facing.w * 127.0 + 0.5);
  v_ink = u_inks[tint];
  float age = ageAt(middle) - 0.12 * fract(float(tint) * 0.618);
  v_there = smoothstep(0.0, 0.45, age);
  float settled = age <= 0.0 ? 0.0 : 1.0 - exp(-10.0 * age) * (1.0 + 10.0 * age);
  place = middle + (place - middle) * mix(0.94, 1.0, settled);
  v_place = place;
  v_facing = a_facing.xyz;
  gl_Position = u_matrix * vec4(place * ${HOUSE_LOOK.extent}.0, ground + v_height * (v_height > 0.0 ? mix(0.85, 1.0, settled) : 1.0), 1.0);
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MAP_HOUSE_FRAGMENT = `#version 300 es
precision highp float;
${SHADE}
uniform vec3 u_sun;
uniform vec3 u_sky;
uniform vec3 u_key;
uniform vec3 u_ground;
in vec2 v_place;
in float v_height;
in vec3 v_facing;
flat in vec3 v_ink;
in float v_there;
out vec4 color;
float lit(vec3 facing) {
  float wrap = u_key.y;
  float key = pow(max(0.0, (dot(facing, u_sun) + wrap) / (1.0 + wrap)), 1.0 + wrap);
  float back = max(0.0, -dot(facing.xy, u_sun.xy));
  return mix(u_sky.y, u_sky.x, 0.5 + 0.5 * facing.z) + u_key.x * key + u_sky.z * back;
}
void main() {
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  vec3 facing = normalize(v_facing);
  float height = max(0.0, v_height);
  float steep = 1.0 - facing.z;
  float tone = pow(lit(facing) / lit(vec3(0.0, 0.0, 1.0)), 1.0 / 2.2);
  float bend = facing.z * facing.z;
  float edge = 1.0 + u_key.z * 4.0 * bend * (1.0 - bend);
  float foot = 1.0 - steep * (u_foot.x * exp(-height / 0.35) + u_foot.y * exp(-height / 1.5) + u_foot.z * exp(-height / 7.0));
  color = vec4(mix(u_ground, v_ink * tone * edge * max(0.0, foot), v_there) + grain(), 1.0);
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MAP_FOOT_VERTEX = `#version 300 es
precision highp float;
${COMING}
uniform vec3 u_sun;
uniform vec3 u_part;
uniform float u_across;
uniform vec3 u_reach;
uniform float u_tall;
layout(location = 0) in vec2 a_place;
layout(location = 1) in vec4 a_wall;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_off;
out float v_wide;
out float v_there;
const float INSIDE = 0.6;
void main() {
  float high = a_wall.w * u_tall * ${HOUSE_FOOT.highestM};
  float away = max(0.0, -dot(a_wall.xy, normalize(u_sun.xy)));
  v_wide = max(u_reach.y, min(1.4 + 0.22 * high, 5.0) * (0.75 + 0.85 * away) * u_reach.z);
  v_off = a_wall.z > 0.5 ? v_wide : -INSIDE;
  v_place = 0.5 + a_place * PLACE + a_wall.xy * v_off / u_across;
  v_there = smoothstep(0.0, 0.45, ageAt(0.5 + a_middle * PLACE));
  vec2 place = u_part.xy + v_place * u_part.z;
  gl_Position = vec4(2.0 * place.x - 1.0, 1.0 - 2.0 * place.y, max(-1.0, v_off / v_wide), 1.0);
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MAP_FOOT_FRAGMENT = `#version 300 es
precision highp float;
${SHADE}
uniform vec3 u_reach;
in vec2 v_place;
in float v_off;
in float v_wide;
in float v_there;
out vec4 color;
void main() {
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  float off = max(0.0, v_off);
  float left = max(0.0, 1.0 - off / v_wide);
  float shade = left * (u_foot.x * exp(-off / u_reach.x) + (u_foot.y + u_foot.z) * left);
  color = vec4(0.0, 0.0, 0.0, max(0.0, v_there * shade + grain()));
}`
