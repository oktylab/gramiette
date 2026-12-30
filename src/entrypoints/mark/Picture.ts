import { type Line, MIDDLE } from './drawing'

const NONE: Line = { ends: [0, 0, 0, 0], top: 0, low: 0, alpha: 0 }

const AROUND = 256

const MOST = 9

const CORNERS = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = vec2(${MIDDLE.x}., ${MIDDLE.y}.) + corner * vec2(${AROUND}., -${AROUND}.);
  gl_Position = vec4(corner, 0, 1);
}`

const LINES = `#version 300 es
precision highp float;
uniform vec4 ends[${MOST}];
uniform vec3 look[${MOST}];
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
  for (int i = 0; i < ${MOST}; i++) {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class Picture {
  private readonly gl: WebGL2RenderingContext
  private readonly uniforms: Record<'ends' | 'look' | 'goo', WebGLUniformLocation | null>

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: OffscreenCanvas, ink: number[]) {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
    if (!gl) throw new Error('no WebGL')
    this.gl = gl
    const program = programOf(gl)
    const corner = gl.getAttribLocation(program, 'corner')
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(program)
    gl.uniform1f(gl.getUniformLocation(program, 'pixel'), (2 * AROUND) / canvas.width)
    gl.uniform3fv(gl.getUniformLocation(program, 'ink'), ink)
    this.uniforms = {
      ends: gl.getUniformLocation(program, 'ends'),
      look: gl.getUniformLocation(program, 'look'),
      goo: gl.getUniformLocation(program, 'goo'),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(lines: Line[], goo: number): void {
    const { gl, uniforms } = this
    const shown = Array.from({ length: MOST }, (_, i) => lines[i] ?? NONE)
    gl.uniform4fv(
      uniforms.ends,
      shown.flatMap(({ ends }) => ends),
    )
    gl.uniform3fv(
      uniforms.look,
      shown.flatMap(({ top, low, alpha }) => [top, low, alpha]),
    )
    gl.uniform1f(uniforms.goo, goo)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function programOf(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, LINES],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('no shader')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'no program')
  return program
}
