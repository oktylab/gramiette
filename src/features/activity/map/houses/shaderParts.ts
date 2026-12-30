export const HEAD = '#version 300 es\nprecision highp float;'

export const GRAIN = `
// a screen has too few dark tones for a soft shade: a grain nobody sees hides their steps
float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`
