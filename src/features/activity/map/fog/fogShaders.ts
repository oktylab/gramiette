import { GRAIN, HEAD } from '@/features/activity/map/houses/shaderParts'

// Openings that are drawn at once: the ones nearest to the middle.
export const MOST_CLEARINGS = 12

// A flat sheet around the middle of the map, measured in squares of a download.
export const FOG_VERTEX = `${HEAD}
uniform mat4 u_matrix;
uniform float u_reach;
uniform float u_ground; // metres
out vec2 v_place;
void main() {
  v_place = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0) * u_reach;
  gl_Position = u_matrix * vec4(v_place * 8192.0, u_ground, 1.0);
}`

// What every fog is made of. Heights go from 0 at the ground to 1.
const CLOUD = `${HEAD}
uniform sampler2D u_picture;
uniform vec3 u_turns[5]; // the waves, and then the heads of cloud in four sizes: how each is turned and scaled, how much it counts
uniform vec3 u_starts[5];
uniform vec3 u_blocks[${MOST_CLEARINGS}]; // the middle of a clearing, and half of its side
uniform vec3 u_opens[${MOST_CLEARINGS}]; // how far it is open, 0 to 1
uniform float u_count;
uniform vec3 u_eye; // over the ground, all in squares
uniform float u_px; // squares for one px in the middle of the map
uniform float u_high; // how much of its height it has, 0 to 1
uniform float u_edge; // px over which the bank rises
uniform float u_waves; // how far they push it, as a share of that
uniform vec3 u_inks[4]; // from a hollow to a crest
uniform float u_shadow; // that it throws on the clear land
in vec2 v_place;
out vec4 color;
const vec2 SUN = vec2(-0.62, -0.78);
float fine; // how much smaller than its picture a sheet of one square would be seen here, in halvings

vec3 cloud(int i, vec2 place, vec2 moved) {
  vec3 turn = u_turns[i];
  vec2 at = mat2(turn.x, turn.y, -turn.y, turn.x) * place + u_starts[i].xy + moved;
  // said outright: beside a rim the chip would guess wrong, and leave dots along it
  return textureLod(u_picture, at, fine + u_starts[i].z).rgb;
}

vec2 sheet(int i, vec2 place) {
  return cloud(i, place, vec2(0.0)).rg;
}

float melted(float a, float b) {
  float near = max(0.2 - abs(a - b), 0.0) / 0.2;
  return min(a, b) - near * near * 0.05;
}

// From 0 in a clearing to 1 deep in the fog. Waves push its edge about, so that nobody sees the square.
float bank(vec2 place, vec2 wave) {
  float push = 0.6 - (wave.x * 0.6 + wave.y * 0.4);
  float deep = 1.0;
  for (int i = 0; i < int(u_count); i++) {
    vec3 block = u_blocks[i];
    float open = u_opens[i].x;
    // no wider than the place allows, or it would hide a small one
    float wide = min(u_edge * u_px, block.z * 1.4);
    float bend = min(block.z * 0.5, 70.0 * u_px);
    vec2 beside = abs(place - block.xy) - block.z + bend;
    float square = length(max(beside, 0.0)) + min(max(beside.x, beside.y), 0.0) - bend;
    // it opens as a round hole
    float off = mix(length(place - block.xy) - block.z, square, pow(open, 8.0));
    off += (1.0 - open) * (block.z + wide);
    deep = melted(deep, off / wide - push * u_waves + 0.4);
  }
  return smoothstep(0.0, 1.0, deep);
}

float heads(vec2 place) {
  float high = 0.0;
  for (int i = 1; i < 5; i++) high += u_turns[i].z * sheet(i, place).r;
  return high;
}

// How high the fog stands over a place; less than 0 where there is none.
float top(vec2 place) {
  vec2 wave = sheet(0, place);
  float deep = bank(place, wave);
  return deep <= 0.0 ? -1.0 : (0.24 + 0.73 * heads(place)) * mix(0.74, 1.0, wave.y) - 0.98 * (1.0 - deep);
}

void look() {
  fine = log2(max(length(dFdx(v_place)), length(dFdy(v_place))) * 256.0);
}

// How far the eye is moved over the ground by so many px of height.
vec2 leaning(float px) {
  return (u_eye.xy - v_place) / u_eye.z * px * u_high * u_px;
}

vec3 ink(float tone) {
  float at = clamp(tone, 0.0, 1.0) * 3.0;
  return at < 1.0 ? mix(u_inks[0], u_inks[1], at) : at < 2.0 ? mix(u_inks[1], u_inks[2], at - 1.0) : mix(u_inks[2], u_inks[3], at - 2.0);
}
${GRAIN}
// The fog itself, and what of its shadow is beside it.
vec4 over(vec3 fog, float much, float shadow) {
  return vec4((fog + grain()) * much, much + shadow * u_shadow * (1.0 - much));
}
`

// A bank with a body: the eye is followed down until it meets a cloud, which has a lit and a shaded side.
const bodied = (tones: string, rim: string): string => `${CLOUD}
const float HIGH = 60.0;
// how strongly the light tells a slope
const float STEEP = 125.0;
const float STEPS = 8.0;
void main() {
  look();
  vec2 lean = leaning(HIGH);
  float high = 1.0;
  float gap = 1.0 - top(v_place + lean);
  for (float i = 1.0; i <= STEPS && gap > 0.0; i++) {
    float next = 1.0 - i / STEPS;
    float under = next - top(v_place + lean * next);
    if (under <= 0.0) next = mix(next, high, under / (under - gap));
    high = next;
    gap = under;
  }
  vec2 place = v_place + lean * high;
  float here = top(place);
  float side = 6.0 * u_px;
  vec2 slope = vec2(top(place + vec2(side, 0.0)), top(place + vec2(0.0, side)))
    - vec2(top(place - vec2(side, 0.0)), top(place - vec2(0.0, side)));
  vec3 up = normalize(vec3(-slope * STEEP / 12.0, 1.0));
  float lit = clamp(dot(up, normalize(vec3(SUN, 0.7))), 0.0, 1.0);
  float shade = max(top(place + SUN * 14.0 * u_px) - 0.08, top(place + SUN * 34.0 * u_px) - 0.2) - here;
  lit *= 1.0 - 0.8 * smoothstep(0.0, 0.26, shade);
  float tone = lit * 0.8 + smoothstep(0.12, 0.8, here) * 0.34 - 0.06;
  float shadow = smoothstep(0.0, 0.4, top(v_place + SUN * 32.0 * u_px));
  color = over(${tones}, ${rim}, shadow);
}`

export const FOG_FRAGMENTS = {
  clouds: bodied('ink(tone * 1.02)', 'smoothstep(0.0, 0.17, here)'),
  // the same light in broad strokes of four tones, with a little of the soft one left in them
  paint: bodied(
    `mix(mix(mix(mix(u_inks[0], u_inks[1], smoothstep(0.17, 0.21, tone)), u_inks[2], smoothstep(0.40, 0.44, tone)),
      u_inks[3], smoothstep(0.66, 0.70, tone)), ink(tone * 1.1), 0.4)`,
    'smoothstep(0.0, 0.07, here)',
  ),
  // four sheets of paper, cut along clouds of their own, each with its shadow on the ones below
  paper: `${CLOUD}
// the lowest lies everywhere, and each next one leaves out the clouds of one height more
const vec4 CUTS = vec4(0.05, 0.24, 0.43, 0.7);
// How far a place is inside the edge of a sheet; less than 0 is beside it.
float inside(vec2 place, int i) {
  vec2 own = vec2(0.37, 0.61) * float(i);
  // from farther away larger puffs take over, and nearly all the way both sizes are there
  float large = cloud(1, place, own).b - max(1.0 - 6.0 * u_turns[1].z, 0.0);
  float small = cloud(2, place, own).b - max(1.0 - 6.0 * u_turns[2].z, 0.0);
  return max(large, small) - (1.0 - bank(place, sheet(0, place))) - CUTS[i];
}
void main() {
  look();
  color = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    float level = float(i);
    vec2 place = v_place + leaning(8.0 + 18.0 * level);
    float here = inside(place, i);
    // towards the light: with paper there it lies in shadow, and a sheet that ends there has a bright edge
    float before = inside(place + SUN * (14.0 + 4.0 * level) * u_px, i);
    float shade = smoothstep(-0.12, 0.2, before) * u_shadow;
    color = vec4(color.rgb * (1.0 - shade), shade + color.a * (1.0 - shade));
    float soft = fwidth(here) * 0.8 + 0.001;
    float much = smoothstep(-soft, soft, here);
    float lit = smoothstep(0.3, -0.15, before) * 0.2 + smoothstep(0.08, 0.0, here) * 0.08;
    color = vec4((ink(0.14 + 0.24 * level + lit) + grain()) * much, much) + color * (1.0 - much);
  }
}`,
  // light that finds its way through mist
  mist: `${CLOUD}
const float STEPS = 14.0;
float dense(vec2 place, float high) {
  return smoothstep(-0.02, 0.28, top(place) - high * 0.72);
}
void main() {
  look();
  vec2 lean = leaning(78.0);
  float clear = 1.0;
  vec3 sum = vec3(0.0);
  float shaken = 0.5 + grain() * 255.0;
  for (float i = 0.0; i < STEPS; i++) {
    float high = 1.0 - (i + shaken) / STEPS;
    vec2 place = v_place + lean * high;
    float here = dense(place, high);
    if (here < 0.01) continue;
    float above = dense(place + SUN * 24.0 * u_px, high + 0.2);
    float much = 1.0 - exp(-here * 1.7);
    sum += clear * much * ink(exp(-1.65 * above) * mix(0.5, 1.25, high));
    clear *= 1.0 - much;
  }
  float shadow = smoothstep(0.0, 0.5, top(v_place + SUN * 30.0 * u_px));
  color = over(sum / max(1.0 - clear, 0.001), 1.0 - clear, shadow);
}`,
}

export const SHEET_VERTEX = `${HEAD}
out vec2 v_at;
void main() {
  v_at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(v_at * 2.0 - 1.0, 0.0, 1.0);
}`

export const SHEET_FRAGMENT = `${HEAD}
uniform sampler2D u_sheet;
uniform float u_much;
in vec2 v_at;
out vec4 color;
void main() {
  color = texture(u_sheet, v_at) * u_much;
}`
