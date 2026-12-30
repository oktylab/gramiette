// Each point becomes one px of the answer, in its order.
export const PROBE_VERTEX = `#version 300 es
layout(location = 0) in vec3 a_point;
uniform float u_side;
flat out vec3 v_point;
void main() {
  float at = float(gl_VertexID);
  vec2 px = vec2(mod(at, u_side), floor(at / u_side)) + 0.5;
  v_point = 0.5 + 0.5 * a_point;
  gl_Position = vec4(2.0 * px / u_side - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`

// What is not on the screen is behind nothing.
export const PROBE_FRAGMENT = `#version 300 es
precision highp float;
uniform highp sampler2D u_depth;
uniform highp sampler2D u_hill;
uniform float u_far;
flat in vec3 v_point;
out vec4 color;
void main() {
  bool isOnScreen = all(greaterThan(v_point.xy, vec2(0.0))) && all(lessThan(v_point.xy, vec2(1.0)));
  float hill = texture(u_hill, v_point.xy).r;
  float nearest = min(texture(u_depth, v_point.xy).r, hill);
  float far = isOnScreen ? v_point.z * u_far : 0.0;
  color = vec4(nearest < far ? 1.0 : 0.0, hill < far ? 1.0 : 0.0, 0.0, 1.0);
}`
