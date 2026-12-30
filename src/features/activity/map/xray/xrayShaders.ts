// What stands before the way becomes glass around it. Three pictures say where: how far the window is open in each px, how far
// away the way is there, and how far away the ground was before anything was taken out of it.
export const XRAY = `
uniform highp sampler2D u_window; // around all that is hidden, and around what a hill hides
uniform highp sampler2D u_way;
uniform highp sampler2D u_hill;
uniform vec3 u_screen; // px
uniform vec3 u_lens;   // the nearest and the farthest that is drawn, and which share of the depths the map uses
uniform vec3 u_glass;  // how much is left of a house, and how much of the slope behind it is seen through a hill
uniform float u_gap;   // what is nearer to the way than this does not stand before it
float farAt(float depth) {
  return u_lens.x * u_lens.y / (u_lens.y - depth / u_lens.z * (u_lens.y - u_lens.x));
}
bool isBefore(float depth, float other) {
  return farAt(depth) + u_gap < farAt(other);
}`

const HEAD = '#version 300 es\nprecision highp float;'

export const SCREEN_VERTEX = `${HEAD}
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(2.0 * corner - 1.0, 0.0, 1.0);
}`

// One piece of the way with everything around it that is seen through.
export const WINDOW_VERTEX = `${HEAD}
layout(location = 0) in vec4 a_ends; // px
layout(location = 1) in vec4 a_far;  // how deep both are in the screen, and how far they are open
layout(location = 2) in vec4 a_corner; // px, and how far both are open because of a hill
uniform vec3 u_screen;
out vec2 v_px;
flat out vec4 v_ends;
flat out vec4 v_far;
flat out vec2 v_hill;
void main() {
  v_px = a_corner.xy;
  v_hill = a_corner.zw;
  v_ends = a_ends;
  v_far = a_far;
  gl_Position = vec4(2.0 * a_corner.xy / u_screen.xy - 1.0, 0.0, 1.0);
}`

export const WINDOW_FRAGMENT = `${HEAD}
uniform vec3 u_lens;
uniform vec3 u_reach; // px: all glass up to here, and none from there on
in vec2 v_px;
flat in vec4 v_ends;
flat in vec4 v_far;
flat in vec2 v_hill;
out vec4 color;
void main() {
  vec2 along = v_ends.zw - v_ends.xy;
  float share = clamp(dot(v_px - v_ends.xy, along) / max(0.001, dot(along, along)), 0.0, 1.0);
  float off = distance(v_px, v_ends.xy + along * share);
  vec2 open = vec2(mix(v_far.z, v_far.w, share), mix(v_hill.x, v_hill.y, share));
  open *= 1.0 - smoothstep(u_reach.x, u_reach.y, off);
  if (open.x < 0.004) discard;
  color = vec4(open, 0.0, 1.0);
  gl_FragDepth = mix(v_far.x, v_far.y, share) * u_lens.z;
}`

// The hill before the way is taken out of the depths, so that what lies behind it can be drawn.
export const OPEN_FRAGMENT = `${HEAD}
${XRAY}
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  if (texture(u_window, at).g < 0.01 || !isBefore(texture(u_hill, at).r, texture(u_way, at).r)) discard;
  gl_FragDepth = u_lens.z;
}`

// The ground of a tile once more, as the library draws it.
export const SLOPE_VERTEX = `${HEAD}
layout(location = 0) in vec2 a_place;
uniform mat4 u_matrix;
uniform highp sampler2D u_heights;
uniform mat4 u_heights_matrix;
uniform vec3 u_unpack;
uniform vec3 u_size; // points along a side of the heights, what is taken off each, and how much steeper it is drawn
out vec2 v_place;
invariant gl_Position;
float heightAt(ivec2 at) {
  return dot(texelFetch(u_heights, clamp(at, ivec2(0), textureSize(u_heights, 0) - 1), 0).rgb * 255.0, u_unpack) - u_size.y;
}
void main() {
  vec2 at = (u_heights_matrix * vec4(a_place * 8192.0, 0.0, 1.0)).xy * u_size.x + 1.5;
  ivec2 first = ivec2(floor(at));
  vec2 share = fract(at);
  float height = mix(
    mix(heightAt(first), heightAt(first + ivec2(1, 0)), share.x),
    mix(heightAt(first + ivec2(0, 1)), heightAt(first + ivec2(1, 1)), share.x),
    share.y
  );
  v_place = a_place;
  gl_Position = u_matrix * vec4(a_place * 8192.0, height * u_size.z, 1.0);
}`

export const SLOPE_FRAGMENT = `${HEAD}
${XRAY}
uniform sampler2D u_picture;
in vec2 v_place;
out vec4 color;
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  float open = texture(u_window, at).g;
  if (open < 0.01 || !isBefore(texture(u_hill, at).r, gl_FragCoord.z)) discard;
  float seen = u_glass.y * open;
  color = vec4(texture(u_picture, vec2(v_place.x, 1.0 - v_place.y)).rgb * seen, seen);
}`

// The way, drawn as a picture as large as the screen. Under a hill it lies a little deeper.
export const PICTURE_FRAGMENT = `${HEAD}
${XRAY}
uniform sampler2D u_picture;
uniform float u_much;
out vec4 color;
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  color = u_much * texture(u_picture, vec2(at.x, 1.0 - at.y));
  color *= 1.0 - 0.15 * texture(u_window, at).g;
}`

// Where glass bends or ends there is a line, or one would not see that it is there. How deep a flat wall is changes evenly from
// px to px, so whatever does not is an edge.
export const OUTLINE_FRAGMENT = `${HEAD}
${XRAY}
uniform highp sampler2D u_depth;
uniform vec3 u_ink;
uniform float u_much;
out vec4 color;
float depthAt(vec2 off) {
  return texture(u_depth, (gl_FragCoord.xy + off) / u_screen.xy).r;
}
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  // the ground behind an opened hill bends too, and is no glass
  vec2 windows = texture(u_window, at).rg;
  float open = windows.r * (1.0 - smoothstep(0.0, 0.1, windows.g));
  float depth = depthAt(vec2(0.0));
  if (open < 0.01 || !isBefore(depth, texture(u_way, at).r)) discard;
  float beside = abs(depthAt(vec2(1.0, 0.0)) + depthAt(vec2(-1.0, 0.0)) - 2.0 * depth);
  float above = abs(depthAt(vec2(0.0, 1.0)) + depthAt(vec2(0.0, -1.0)) - 2.0 * depth);
  float far = farAt(depth);
  float bend = max(beside, above) / u_lens.z * far * far * (u_lens.y - u_lens.x) / (u_lens.x * u_lens.y);
  float seen = u_much * open * smoothstep(0.5, 2.5, bend);
  color = vec4(u_ink * seen, seen);
}`

// Colours whatever stands on some ground, hills and houses alike: each px knows how deep it is, and so where on the ground.
export const GROUND_FRAGMENT = `${HEAD}
${XRAY}
uniform highp sampler2D u_depth;
uniform sampler2D u_field; // how far each place is from the edge, more than a half is inside; then how high its ground is
uniform mat4 u_back;       // from the screen to metres on the ground
uniform vec3 u_net;        // the first corner of the field in metres, and metres for each of its points
uniform vec3 u_high;       // metres: the lowest ground there, and how much higher the highest is
uniform vec3 u_ink;
uniform float u_much;
uniform float u_xray;
const vec2 TOWER = vec2(18.0, 48.0); // metres over which the colour ends on what is high
out vec4 color;
float inkAt(vec2 at, float depth) {
  vec4 place = u_back * vec4(2.0 * vec3(at, depth / u_lens.z) - 1.0, 1.0);
  vec2 cell = ((place.xy / place.w - u_net.xy) / u_net.z + 0.5) / vec2(textureSize(u_field, 0));
  vec2 field = texture(u_field, cell).rg;
  // a px of the map covers more of the slope the flatter it is looked at
  float soft = clamp(0.7 * length(vec2(dFdx(field.r), dFdy(field.r))), 0.004, 0.2);
  float high = place.z / place.w - u_high.x - field.g * u_high.y;
  bool isOnIt = depth < u_lens.z && min(cell.x, cell.y) > 0.0 && max(cell.x, cell.y) < 1.0;
  float inside = isOnIt ? smoothstep(0.5 - soft, 0.5 + soft, field.r) : 0.0;
  return inside * (1.0 - smoothstep(TOWER.x, TOWER.y, high));
}
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  float depth = texture(u_depth, at).r;
  float seen = inkAt(at, depth);
  float hill = texture(u_hill, at).r;
  float open = u_glass.y * texture(u_window, at).g;
  float before = inkAt(at, hill);
  if (u_xray > 0.5 && isBefore(hill, depth)) seen = max(before, seen * open);
  if (seen < 0.002) discard;
  color = vec4(u_ink * seen, seen) * u_much;
}`
