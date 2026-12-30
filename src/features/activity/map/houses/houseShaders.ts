import { FOOT } from '@/page/map/footShade'
import { XRAY } from '@/features/activity/map/xray/xrayShaders'
import { WRITTEN } from '@/page/map/houseMesh'
import { TINTS } from '@/page/map/tints'

const HEAD = '#version 300 es\nprecision highp float;'

// How far a place has come out of the blur, 0 to 1. A new map comes from its middle outwards.
const COMING = `
uniform float u_age;
uniform vec3 u_wave;
const float PLACE = ${WRITTEN.place.toExponential(8)};
float ageAt(vec2 place) { return u_age - min(distance(place, u_wave.xy) * u_wave.z, 0.45); }`

const SHADE = `
uniform vec3 u_foot;  // how dark it is where wall and ground touch, softly around that line, and over a whole wall
// a screen has too few dark tones for a soft shade: a grain nobody sees hides their steps
float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`

export const HOUSE_VERTEX = `${HEAD}
${COMING}
uniform mat4 u_matrix;
uniform float u_base;
uniform float u_relief; // how much steeper the hills are than the heights in the mesh
uniform float u_tall;
uniform vec3 u_inks[${TINTS}];
layout(location = 0) in vec4 a_corner;
layout(location = 1) in vec4 a_facing;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_height;
out vec3 v_facing;
flat out vec3 v_ink;
out float v_there;
const float HEIGHT = ${WRITTEN.height};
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
  // it is put down once, without a bounce
  float settled = age <= 0.0 ? 0.0 : 1.0 - exp(-10.0 * age) * (1.0 + 10.0 * age);
  place = middle + (place - middle) * mix(0.94, 1.0, settled);
  v_place = place;
  v_facing = a_facing.xyz;
  gl_Position = u_matrix * vec4(place * 8192.0, ground + v_height * (v_height > 0.0 ? mix(0.85, 1.0, settled) : 1.0), 1.0);
}`

// The light on a surface that faces some way, told against open flat ground, which is 1 and keeps the colour of the map.
export const HOUSE_FRAGMENT = `${HEAD}
${SHADE}
${XRAY}
uniform float u_xray; // 1 leaves out what stands before the way, and 2 draws only that, as glass
uniform vec3 u_sun;
uniform vec3 u_sky;   // light from above, from below, and back from what the sun hits
uniform vec3 u_key;   // light of the sun, how far it wraps around, and how much an edge catches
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
  // the tile beside it draws what lies there
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  vec3 facing = normalize(v_facing);
  float height = max(0.0, v_height);
  float steep = 1.0 - facing.z;
  float tone = pow(lit(facing) / lit(vec3(0.0, 0.0, 1.0)), 1.0 / 2.2);
  float bend = facing.z * facing.z;
  float edge = 1.0 + u_key.z * 4.0 * bend * (1.0 - bend);
  // the wall gets dark towards the line where it stands, as the ground does from the other side
  float foot = 1.0 - steep * (u_foot.x * exp(-height / 0.35) + u_foot.y * exp(-height / 1.5) + u_foot.z * exp(-height / 7.0));
  // out of the blur: first only a soft place in the colour of the ground
  color = vec4(mix(u_ground, v_ink * tone * edge * max(0.0, foot), v_there) + grain(), 1.0);
  if (u_xray < 0.5) return;
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  vec2 open = texture(u_window, at).rg;
  bool isFront = open.r > 0.01 && isBefore(gl_FragCoord.z, texture(u_way, at).r);
  if (isFront != (u_xray > 1.5)) discard;
  if (isFront) color *= mix(1.0, u_glass.x, open.r);
  if (isBefore(texture(u_hill, at).r, gl_FragCoord.z)) color *= u_glass.y * open.g;
}`

// The band around each house, drawn flat into the picture of the ground. It begins a little inside the wall.
export const FOOT_VERTEX = `${HEAD}
${COMING}
uniform vec3 u_sun;
// the first corner of the houses' tile inside the one that is drawn, and its size there
uniform vec3 u_part;
uniform float u_across;
uniform vec3 u_reach; // metres: of the line, and the least of the soft end; then how wide all of it is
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
  float high = a_wall.w * u_tall * ${FOOT.highest.toFixed(1)};
  // a high house shades more, and more on the side away from the sun
  float away = max(0.0, -dot(a_wall.xy, normalize(u_sun.xy)));
  v_wide = max(u_reach.y, min(1.4 + 0.22 * high, 5.0) * (0.75 + 0.85 * away) * u_reach.z);
  v_off = a_wall.z > 0.5 ? v_wide : -INSIDE;
  v_place = 0.5 + a_place * PLACE + a_wall.xy * v_off / u_across;
  v_there = smoothstep(0.0, 0.45, ageAt(0.5 + a_middle * PLACE));
  vec2 place = u_part.xy + v_place * u_part.z;
  // the nearer to its wall, the further in front
  gl_Position = vec4(2.0 * place.x - 1.0, 1.0 - 2.0 * place.y, max(-1.0, v_off / v_wide), 1.0);
}`

export const FOOT_FRAGMENT = `${HEAD}
${SHADE}
uniform vec3 u_reach;
in vec2 v_place;
in float v_off;
in float v_wide;
in float v_there;
out vec4 color;
void main() {
  // the tile beside it draws what lies there
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  float off = max(0.0, v_off);
  float left = max(0.0, 1.0 - off / v_wide);
  float shade = left * (u_foot.x * exp(-off / u_reach.x) + (u_foot.y + u_foot.z) * left);
  color = vec4(0.0, 0.0, 0.0, max(0.0, v_there * shade + grain()));
}`
