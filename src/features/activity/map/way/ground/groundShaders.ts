import { HEAD } from '@/features/activity/map/houses/shaderParts'

export const SCREEN_VERTEX = `${HEAD}
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(2.0 * corner - 1.0, 0.0, 1.0);
}`

// Colours whatever stands on some ground, hills and houses alike: each px knows how deep it is, and so where on the ground.
export const GROUND_FRAGMENT = `${HEAD}
uniform highp sampler2D u_depth;
uniform sampler2D u_field; // how far each place is from the edge, more than a half is inside; then how high its ground is
uniform vec3 u_screen;     // px
uniform float u_range;     // which share of the depths the map uses
uniform mat4 u_back;       // from the screen to metres on the ground
uniform vec3 u_net;        // the first corner of the field in metres, and metres for each of its points
uniform vec3 u_high;       // metres: the lowest ground there, and how much higher the highest is
uniform vec3 u_ink;
uniform float u_much;
const vec2 TOWER = vec2(18.0, 48.0); // metres over which the colour ends on what is high
out vec4 color;
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  float depth = texture(u_depth, at).r;
  vec4 place = u_back * vec4(2.0 * vec3(at, depth / u_range) - 1.0, 1.0);
  vec2 cell = ((place.xy / place.w - u_net.xy) / u_net.z + 0.5) / vec2(textureSize(u_field, 0));
  vec2 field = texture(u_field, cell).rg;
  // a px of the map covers more of the slope the flatter it is looked at
  float soft = clamp(0.7 * length(vec2(dFdx(field.r), dFdy(field.r))), 0.004, 0.2);
  float high = place.z / place.w - u_high.x - field.g * u_high.y;
  bool isOnIt = depth < u_range && min(cell.x, cell.y) > 0.0 && max(cell.x, cell.y) < 1.0;
  float inside = isOnIt ? smoothstep(0.5 - soft, 0.5 + soft, field.r) : 0.0;
  float seen = inside * (1.0 - smoothstep(TOWER.x, TOWER.y, high));
  if (seen < 0.002) discard;
  color = vec4(u_ink * seen, seen) * u_much;
}`
