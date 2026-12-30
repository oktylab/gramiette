import { WRITTEN } from '@/map/houses/mesh/written'

export const COMING = `
uniform float u_age;
uniform vec3 u_wave;
const float PLACE = ${WRITTEN.place.toExponential(8)};
float ageAt(vec2 place) { return u_age - min(distance(place, u_wave.xy) * u_wave.z, 0.45); }`

const GRAIN = `
float grain() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`

export const SHADE = `
uniform vec3 u_foot;
${GRAIN}`
